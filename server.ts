import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import db, { initDb } from './db.ts';
import { initBiometricService, syncWorkerToDevice, connectToDevice, getDeviceInstance, processLogs, testDeviceConnection } from './services/biometricService.ts';
import { createNotification } from './services/notificationService.ts';

declare global {
  namespace Express {
    interface Request {
      user?: any;
    }
  }
}

const JWT_SECRET = process.env.JWT_SECRET || 'yellowspot-secret-key-2026';

// Helper for logging
function logEvent(eventType: string, description: string, userId?: number) {
  try {
    db.prepare('INSERT INTO logs (event_type, description, user_id) VALUES (?, ?, ?)').run(eventType, description, userId || null);
  } catch (err) {
    console.error('Logging failed:', err);
  }
}

async function startServer() {
  try {
    initDb();
    console.log('Database initialized.');
    
    // Seed initial biometric device
    const initialDevice = db.prepare("SELECT * FROM devices WHERE device_ip = ?").get('192.168.1.224');
    if (!initialDevice) {
      db.prepare(`
        INSERT INTO devices (device_id, device_name, device_ip, port, location, status)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run('DEVICE-001', 'Main Biometric Device', '192.168.1.224', 4370, 'Main Entrance', 'Offline');
      console.log('Seeded initial biometric device.');
    }
  } catch (err) {
    console.error('Failed to initialize database:', err);
  }

  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: { origin: '*' }
  });

  app.use(cors());
  app.use(express.json());

  // Socket.io connection
  io.on('connection', (socket) => {
    console.log('A user connected');
    
    socket.on('join', (userId) => {
      socket.join(`user_${userId}`);
      console.log(`User ${userId} joined their private room`);
    });

    socket.on('disconnect', () => {
      console.log('User disconnected');
    });
  });

  // Initialize Biometric Service
  initBiometricService(io);

  // Auth Middleware
  const authenticateToken = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.sendStatus(401);

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) return res.sendStatus(403);
      req.user = user;
      next();
    });
  };

  // RBAC Middleware
  const authorize = (permissions: string[]) => {
    return (req: any, res: any, next: any) => {
      const user: any = db.prepare(`
        SELECT r.permissions 
        FROM users u 
        JOIN roles r ON u.role_id = r.id 
        WHERE u.id = ?
      `).get(req.user.id);

      if (!user) return res.status(403).json({ message: 'User not found' });
      
      const userPerms = JSON.parse(user.permissions);
      if (userPerms.includes('all')) return next();
      
      const hasPerm = permissions.some(p => userPerms.includes(p));
      if (!hasPerm) return res.status(403).json({ message: 'Insufficient permissions' });
      
      next();
    };
  };

  // --- API Routes ---

  // Auth
  app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body;
    console.log(`Login attempt for user: ${username}`);
    const user: any = db.prepare(`
      SELECT u.*, r.name as role_name 
      FROM users u 
      JOIN roles r ON u.role_id = r.id 
      WHERE LOWER(u.username) = LOWER(?) AND u.status = 'Active'
    `).get(username);

    if (!user) {
      console.log(`User ${username} not found or inactive`);
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!bcrypt.compareSync(password, user.password)) {
      console.log(`Invalid password for user ${username}`);
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user.id, username: user.username, role: user.role_name }, JWT_SECRET);
    logEvent('LOGIN', `User ${username} logged in`, user.id);
    res.json({ token, user: { id: user.id, username: user.username, role: user.role_name } });
  });

  // Dashboard Stats
  app.get('/api/dashboard/stats', authenticateToken, (req, res) => {
    const today = new Date().toISOString().split('T')[0];
    
    const totalWorkersToday = db.prepare("SELECT COUNT(DISTINCT worker_id) as count FROM attendance WHERE date = ?").get(today);
    const workersInside = db.prepare("SELECT COUNT(*) as count FROM attendance WHERE status = 'Inside' AND date = ?").get(today);
    const workersExited = db.prepare("SELECT COUNT(*) as count FROM attendance WHERE status = 'Exited' AND date = ?").get(today);
    const activeContractors = db.prepare("SELECT COUNT(*) as count FROM contractors WHERE status = 'Active'").get();
    const activeSites = db.prepare("SELECT COUNT(*) as count FROM sites WHERE status = 'Active'").get();
    const devicesOnline = db.prepare("SELECT COUNT(*) as count FROM devices WHERE status = 'Online'").get();
    const totalWorkersCount = db.prepare("SELECT COUNT(*) as count FROM workers WHERE status = 'Active'").get();
    
    const recentAttendance = db.prepare(`
      SELECT a.*, w.worker_name, w.aadhar_number, c.contractor_name, s.site_name
      FROM attendance a
      JOIN workers w ON a.worker_id = w.id
      LEFT JOIN contractors c ON a.contractor_id = c.id
      LEFT JOIN sites s ON a.site_id = s.id
      ORDER BY a.created_at DESC LIMIT 10
    `).all();

    res.json({
      totalWorkersToday: (totalWorkersToday as any).count,
      workersInside: (workersInside as any).count,
      workersExited: (workersExited as any).count,
      activeContractors: (activeContractors as any).count,
      activeSites: (activeSites as any).count,
      devicesOnline: (devicesOnline as any).count,
      totalWorkersCount: (totalWorkersCount as any).count,
      recentAttendance
    });
  });

  // Contractors
  app.get('/api/contractors', authenticateToken, (req, res) => {
    const contractors = db.prepare('SELECT * FROM contractors').all();
    res.json(contractors);
  });

  app.post('/api/contractors', authenticateToken, authorize(['contractors.write']), (req, res) => {
    const { contractor_name, contractor_code, phone } = req.body;
    const result = db.prepare(`
      INSERT INTO contractors (contractor_name, contractor_code, phone)
      VALUES (?, ?, ?)
    `).run(contractor_name, contractor_code, phone);
    
    io.emit('contractorAdded', { id: result.lastInsertRowid });
    logEvent('CONTRACTOR_CREATE', `Created contractor ${contractor_name}`, req.user.id);
    res.json({ id: result.lastInsertRowid });
  });

  app.put('/api/contractors/:id', authenticateToken, authorize(['contractors.write']), (req, res) => {
    const { id } = req.params;
    const { contractor_name, contractor_code, phone, status } = req.body;
    
    const oldStatus: any = db.prepare('SELECT status FROM contractors WHERE id = ?').get(id);
    db.prepare(`
      UPDATE contractors 
      SET contractor_name = ?, contractor_code = ?, phone = ?, status = ?
      WHERE id = ?
    `).run(contractor_name, contractor_code, phone, status, id);

    if (oldStatus.status !== status) {
      if (status === 'Active') {
        io.emit('contractorActivated', { id });
        createNotification(io, 'Contractor Activated', `Contractor ${contractor_name} has been activated`, 'success');
      } else {
        io.emit('contractorDeactivated', { id });
        createNotification(io, 'Contractor Deactivated', `Contractor ${contractor_name} has been deactivated`, 'warning');
      }
    }

    logEvent('CONTRACTOR_UPDATE', `Updated contractor ${contractor_name}`, req.user.id);
    res.json({ success: true });
  });

  // Workers
  app.get('/api/workers', authenticateToken, (req, res) => {
    const workers = db.prepare(`
      SELECT w.*, c.contractor_name, s.site_name 
      FROM workers w
      LEFT JOIN contractors c ON w.contractor_id = c.id
      LEFT JOIN sites s ON w.site_id = s.id
    `).all();
    res.json(workers);
  });

  app.post('/api/workers', authenticateToken, authorize(['workers.write']), (req, res) => {
    const { worker_name, contractor_id, site_id, aadhar_number, employee_id, device_user_id, religion, state, work_activity, mobile_number } = req.body;
    
    const contractor: any = db.prepare('SELECT status FROM contractors WHERE id = ?').get(contractor_id);
    if (contractor?.status === 'Inactive') {
      return res.status(400).json({ message: 'Cannot assign worker to inactive contractor' });
    }

    const result = db.prepare(`
      INSERT INTO workers (worker_name, contractor_id, site_id, aadhar_number, employee_id, device_user_id, religion, state, work_activity, mobile_number)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(worker_name, contractor_id, site_id, aadhar_number, employee_id, device_user_id, religion, state, work_activity, mobile_number);

    io.emit('workerAdded', { id: result.lastInsertRowid });
    logEvent('WORKER_CREATE', `Created worker ${worker_name}`, req.user.id);
    res.json({ id: result.lastInsertRowid });
  });

  app.put('/api/workers/:id', authenticateToken, authorize(['workers.write']), (req, res) => {
    const { id } = req.params;
    const { worker_name, contractor_id, site_id, aadhar_number, employee_id, device_user_id, religion, state, work_activity, mobile_number, status } = req.body;
    
    db.prepare(`
      UPDATE workers 
      SET worker_name = ?, contractor_id = ?, site_id = ?, aadhar_number = ?, employee_id = ?, device_user_id = ?, religion = ?, state = ?, work_activity = ?, mobile_number = ?, status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(worker_name, contractor_id, site_id, aadhar_number, employee_id, device_user_id, religion, state, work_activity, mobile_number, status, id);

    io.emit('workerUpdated', { id });
    logEvent('WORKER_UPDATE', `Updated worker ${worker_name}`, req.user.id);
    res.json({ success: true });
  });

  // Sites
  app.get('/api/sites', authenticateToken, (req, res) => {
    const sites = db.prepare('SELECT * FROM sites').all();
    res.json(sites);
  });

  app.post('/api/sites', authenticateToken, authorize(['sites.write']), (req, res) => {
    const { site_name, location, description } = req.body;
    const result = db.prepare(`
      INSERT INTO sites (site_name, location, description)
      VALUES (?, ?, ?)
    `).run(site_name, location, description);
    
    logEvent('SITE_CREATE', `Created site ${site_name}`, req.user.id);
    res.json({ id: result.lastInsertRowid });
  });

  app.put('/api/sites/:id', authenticateToken, authorize(['sites.write']), (req, res) => {
    const { id } = req.params;
    const { site_name, location, description, status } = req.body;
    db.prepare(`
      UPDATE sites 
      SET site_name = ?, location = ?, description = ?, status = ?
      WHERE id = ?
    `).run(site_name, location, description, status, id);
    
    io.emit('siteUpdated', { id, site_name, status });
    res.json({ success: true });
  });

  app.delete('/api/sites/:id', authenticateToken, authorize(['admin']), (req, res) => {
    const { id } = req.params;
    try {
      // Check if site has workers
      const workersCount: any = db.prepare('SELECT COUNT(*) as count FROM workers WHERE site_id = ?').get(id);
      if (workersCount.count > 0) {
        return res.status(400).json({ message: 'Cannot delete site with assigned workers. Please reassign them first.' });
      }

      db.prepare('DELETE FROM sites WHERE id = ?').run(id);
      io.emit('siteDeleted', { id });
      logEvent('SITE_DELETE', `Deleted site ID ${id}`, req.user.id);
      res.json({ success: true });
    } catch (err: any) {
      console.error('Error deleting site:', err);
      res.status(500).json({ message: err.message });
    }
  });

  // Attendance
  app.get('/api/attendance/inside', authenticateToken, (req, res) => {
    const workers = db.prepare(`
      SELECT a.*, w.worker_name, w.aadhar_number, c.contractor_name, s.site_name
      FROM attendance a
      JOIN workers w ON a.worker_id = w.id
      LEFT JOIN contractors c ON a.contractor_id = c.id
      LEFT JOIN sites s ON a.site_id = s.id
      WHERE a.status = 'Inside'
      ORDER BY a.entry_time DESC
    `).all();
    res.json(workers);
  });

  app.get('/api/attendance', authenticateToken, (req, res) => {
    const { date } = req.query;
    const queryDate = date || new Date().toISOString().split('T')[0];
    const attendance = db.prepare(`
      SELECT a.*, w.worker_name, c.contractor_name, s.site_name
      FROM attendance a
      JOIN workers w ON a.worker_id = w.id
      LEFT JOIN contractors c ON a.contractor_id = c.id
      LEFT JOIN sites s ON a.site_id = s.id
      WHERE a.date = ?
    `).all(queryDate);
    res.json(attendance);
  });

  // Biometric Attendance API
  app.post('/api/biometric/attendance', (req, res) => {
    const { aadhar_number, timestamp, type } = req.body;
    const date = timestamp.split(' ')[0];
    
    const worker: any = db.prepare('SELECT id, worker_name, contractor_id, site_id FROM workers WHERE aadhar_number = ? AND status = "Active"').get(aadhar_number);
    if (!worker) return res.status(404).json({ message: 'Active worker not found' });

    if (type === 'IN') {
      const existing = db.prepare('SELECT id FROM attendance WHERE worker_id = ? AND date = ? AND status = "Inside"').get(worker.id, date);
      if (existing) return res.status(400).json({ message: 'Worker already inside' });

      db.prepare(`
        INSERT INTO attendance (worker_id, contractor_id, site_id, entry_time, date, status, type)
        VALUES (?, ?, ?, ?, ?, 'Inside', 'Check-in')
      `).run(worker.id, worker.contractor_id, worker.site_id, timestamp, date);
      
      io.emit('attendanceMarked', { 
        worker_id: worker.id, 
        worker_name: worker.worker_name,
        type: 'Check-in',
        timestamp
      });
    } else if (type === 'OUT') {
      const record: any = db.prepare('SELECT id FROM attendance WHERE worker_id = ? AND date = ? AND status = "Inside" ORDER BY entry_time DESC LIMIT 1').get(worker.id, date);
      if (!record) return res.status(400).json({ message: 'No active entry record found' });

      db.prepare(`
        UPDATE attendance SET exit_time = ?, status = 'Exited', type = 'Check-out' WHERE id = ?
      `).run(timestamp, record.id);
      
      io.emit('workerCheckedOut', { 
        worker_id: worker.id,
        worker_name: worker.worker_name,
        type: 'Check-out',
        timestamp
      });
    }

    res.json({ success: true });
  });

  // Devices
  app.get('/api/biometric/devices', authenticateToken, (req, res) => {
    const devices = db.prepare('SELECT * FROM devices').all();
    res.json(devices);
  });

  app.post('/api/biometric/devices', authenticateToken, authorize(['admin']), (req, res) => {
    const { device_id, device_name, device_ip, port, location } = req.body;
    const api_token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    try {
      const result = db.prepare(`
        INSERT INTO devices (device_id, device_name, device_ip, port, location, status, api_token)
        VALUES (?, ?, ?, ?, ?, 'Offline', ?)
      `).run(device_id, device_name, device_ip, port || 4370, location, api_token);
      
      logEvent('DEVICE_CREATE', `Registered device ${device_name} (${device_ip})`, req.user.id);
      res.json({ id: result.lastInsertRowid, api_token });
    } catch (err: any) {
      console.error('Error registering device:', err);
      res.status(400).json({ message: err.message });
    }
  });

  app.put('/api/biometric/devices/:id', authenticateToken, authorize(['admin']), (req, res) => {
    const { id } = req.params;
    const { device_id, device_name, device_ip, port, location, status } = req.body;
    try {
      db.prepare(`
        UPDATE devices 
        SET device_id = ?, device_name = ?, device_ip = ?, port = ?, location = ?, status = ?, last_sync = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(device_id, device_name, device_ip, port || 4370, location, status, id);
      
      if (status === 'Online') io.emit('deviceOnline', { id });
      else if (status === 'Disabled') io.emit('deviceOffline', { id });
      else io.emit('deviceOffline', { id });
      
      logEvent('DEVICE_UPDATE', `Updated device ${device_name} (${device_ip})`, req.user.id);
      res.json({ success: true });
    } catch (err: any) {
      console.error('Error updating device:', err);
      res.status(400).json({ message: err.message });
    }
  });

  app.delete('/api/biometric/devices/:id', authenticateToken, authorize(['admin']), (req, res) => {
    const { id } = req.params;
    try {
      const device = db.prepare('SELECT device_name FROM devices WHERE id = ?').get(id) as any;
      if (!device) return res.status(404).json({ message: 'Device not found' });

      db.prepare('DELETE FROM devices WHERE id = ?').run(id);
      
      logEvent('DEVICE_DELETE', `Deleted device ${device.device_name}`, req.user.id);
      res.json({ success: true });
    } catch (err: any) {
      console.error('Error deleting device:', err);
      res.status(400).json({ message: err.message });
    }
  });

  app.post('/api/biometric/devices/:id/test', authenticateToken, authorize(['admin']), async (req, res) => {
    const { id } = req.params;
    const device: any = db.prepare('SELECT * FROM devices WHERE id = ?').get(id);
    if (!device) return res.status(404).json({ message: 'Device not found' });
    
    try {
      await testDeviceConnection(device);
      res.json({ success: true, message: 'Connection successful!' });
    } catch (err: any) {
      console.error('Error testing device connection:', err);
      res.status(500).json({ message: `Connection failed: ${err.message}` });
    }
  });

  app.post('/api/biometric/devices/:id/connect', authenticateToken, authorize(['admin']), async (req, res) => {
    const { id } = req.params;
    const device: any = db.prepare('SELECT * FROM devices WHERE id = ?').get(id);
    if (!device) return res.status(404).json({ message: 'Device not found' });
    
    try {
      await connectToDevice(device, io);
      res.json({ success: true });
    } catch (err: any) {
      console.error('Error connecting to device:', err);
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/biometric/devices/:id/sync-logs', authenticateToken, authorize(['admin']), async (req, res) => {
    const { id } = req.params;
    const conn = getDeviceInstance(Number(id));
    if (!conn || conn.status === 'Offline') {
      return res.status(400).json({ message: 'Device is offline or not connected' });
    }
    
    try {
      const count = await processLogs(conn.instance, conn.ip, io);
      res.json({ success: true, logsProcessed: count });
    } catch (err: any) {
      console.error('Error syncing logs:', err);
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/biometric/sync-worker', authenticateToken, authorize(['workers.write']), async (req, res) => {
    const { worker_id, device_id } = req.body;
    
    const worker: any = db.prepare('SELECT * FROM workers WHERE id = ?').get(worker_id);
    if (!worker) return res.status(404).json({ message: 'Worker not found' });
    
    try {
      await syncWorkerToDevice(device_id, worker);
      logEvent('WORKER_SYNC', `Synced worker ${worker.worker_name} to device ID ${device_id}`, req.user.id);
      res.json({ success: true });
    } catch (err: any) {
      console.error('Error syncing worker to device:', err);
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/biometric/bulk-sync', authenticateToken, authorize(['workers.write']), async (req, res) => {
    const { worker_ids } = req.body;
    
    if (!Array.isArray(worker_ids) || worker_ids.length === 0) {
      return res.status(400).json({ message: 'No workers selected' });
    }

    const onlineDevices: any[] = db.prepare('SELECT * FROM devices WHERE status = ?').all('Online');
    if (onlineDevices.length === 0) {
      return res.status(400).json({ message: 'No online biometric devices found' });
    }

    const results = {
      totalWorkers: worker_ids.length,
      totalDevices: onlineDevices.length,
      successCount: 0,
      failCount: 0,
      errors: [] as string[]
    };

    for (const worker_id of worker_ids) {
      const worker: any = db.prepare('SELECT * FROM workers WHERE id = ?').get(worker_id);
      if (!worker) {
        results.failCount++;
        results.errors.push(`Worker ID ${worker_id} not found`);
        continue;
      }

      for (const device of onlineDevices) {
        try {
          await syncWorkerToDevice(device.id, worker);
          results.successCount++;
        } catch (err: any) {
          results.failCount++;
          results.errors.push(`Failed to sync ${worker.worker_name} to ${device.device_name || device.device_ip}: ${err.message}`);
        }
      }
    }

    logEvent('BULK_WORKER_SYNC', `Bulk sync initiated for ${worker_ids.length} workers to ${onlineDevices.length} devices`, req.user.id);
    res.json(results);
  });

  // Admin: Users & Roles
  app.get('/api/admin/users', authenticateToken, authorize(['admin']), (req, res) => {
    const users = db.prepare(`
      SELECT u.id, u.username, u.email, u.status, r.name as role_name, u.role_id
      FROM users u
      JOIN roles r ON u.role_id = r.id
    `).all();
    res.json(users);
  });

  app.post('/api/admin/users', authenticateToken, authorize(['admin']), (req, res) => {
    const { username, email, password, role_id } = req.body;
    try {
      const hashedPassword = bcrypt.hashSync(password, 10);
      db.prepare('INSERT INTO users (username, email, password, role_id, status) VALUES (?, ?, ?, ?, ?)')
        .run(username, email, hashedPassword, role_id, 'Active');
      res.json({ success: true });
    } catch (err: any) {
      console.error('Error creating user:', err);
      res.status(500).json({ message: err.message });
    }
  });

  app.delete('/api/admin/users/:id', authenticateToken, authorize(['admin']), (req, res) => {
    const { id } = req.params;
    try {
      // Prevent deleting self
      if (parseInt(id) === req.user.id) {
        return res.status(400).json({ message: 'Cannot delete your own account' });
      }
      db.prepare('DELETE FROM users WHERE id = ?').run(id);
      res.json({ success: true });
    } catch (err: any) {
      console.error('Error deleting user:', err);
      res.status(500).json({ message: err.message });
    }
  });

  app.get('/api/admin/roles', authenticateToken, authorize(['admin']), (req, res) => {
    const roles = db.prepare('SELECT * FROM roles').all();
    res.json(roles);
  });

  // Reports
  app.get('/api/reports/attendance', authenticateToken, (req, res) => {
    const { startDate, endDate, siteId, contractorId } = req.query;
    let query = `
      SELECT a.*, w.worker_name, c.contractor_name, s.site_name
      FROM attendance a
      JOIN workers w ON a.worker_id = w.id
      LEFT JOIN contractors c ON a.contractor_id = c.id
      LEFT JOIN sites s ON a.site_id = s.id
      WHERE a.date BETWEEN ? AND ?
    `;
    const params: any[] = [startDate, endDate];
    
    if (siteId) { query += ' AND a.site_id = ?'; params.push(siteId); }
    if (contractorId) { query += ' AND a.contractor_id = ?'; params.push(contractorId); }
    
    const data = db.prepare(query).all(...params);
    res.json(data);
  });

  // Notifications
  app.get('/api/notifications', authenticateToken, (req, res) => {
    const notifications = db.prepare(`
      SELECT * FROM notifications 
      WHERE user_id = ? OR user_id IS NULL 
      ORDER BY created_at DESC 
      LIMIT 50
    `).all(req.user.id);
    res.json(notifications);
  });

  app.post('/api/notifications/:id/read', authenticateToken, (req, res) => {
    const { id } = req.params;
    db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND (user_id = ? OR user_id IS NULL)').run(id, req.user.id);
    res.json({ success: true });
  });

  app.post('/api/notifications/read-all', authenticateToken, (req, res) => {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ? OR user_id IS NULL').run(req.user.id);
    res.json({ success: true });
  });

  // Settings
  app.get('/api/settings', authenticateToken, (req, res) => {
    const settings = db.prepare('SELECT * FROM settings').all();
    const settingsObj = settings.reduce((acc: any, curr: any) => {
      acc[curr.key] = curr.value;
      return acc;
    }, {});
    res.json(settingsObj);
  });

  app.post('/api/settings', authenticateToken, authorize(['admin']), (req, res) => {
    const settings = req.body;
    try {
      const updateSetting = db.prepare('INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)');
      Object.entries(settings).forEach(([key, value]) => {
        updateSetting.run(key, String(value));
      });
      res.json({ success: true });
    } catch (err: any) {
      console.error('Error updating settings:', err);
      res.status(500).json({ message: err.message });
    }
  });

  // Database Maintenance
  app.post('/api/database/clear-logs', authenticateToken, authorize(['admin']), (req, res) => {
    try {
      db.prepare('DELETE FROM logs WHERE timestamp < datetime("now", "-30 days")').run();
      logEvent('DB_MAINTENANCE', 'Cleared logs older than 30 days', req.user.id);
      res.json({ success: true, message: 'Logs cleared successfully' });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/database/backup', authenticateToken, authorize(['admin']), (req, res) => {
    // Mock backup
    logEvent('DB_MAINTENANCE', 'Manual database backup initiated', req.user.id);
    res.json({ success: true, message: 'Backup created successfully (Mock)' });
  });

  // Profile / Security
  app.post('/api/profile/change-password', authenticateToken, async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    try {
      const user: any = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
      const validPassword = await bcrypt.compare(currentPassword, user.password);
      if (!validPassword) return res.status(400).json({ message: 'Invalid current password' });

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hashedPassword, req.user.id);
      
      logEvent('SECURITY_UPDATE', 'Changed user password', req.user.id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/profile/update', authenticateToken, async (req, res) => {
    const { email, phone, currentPassword, newPassword } = req.body;
    try {
      const user: any = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
      
      if (newPassword) {
        if (!currentPassword || !bcrypt.compareSync(currentPassword, user.password)) {
          return res.status(400).json({ message: 'Invalid current password' });
        }
        const hashedNewPassword = bcrypt.hashSync(newPassword, 10);
        db.prepare('UPDATE users SET email = ?, password = ? WHERE id = ?').run(email, hashedNewPassword, req.user.id);
      } else {
        db.prepare('UPDATE users SET email = ? WHERE id = ?').run(email, req.user.id);
      }
      
      logEvent('PROFILE_UPDATE', `User ${user.username} updated their profile`, req.user.id);
      res.json({ success: true });
    } catch (err: any) {
      console.error('Error updating profile:', err);
      res.status(500).json({ message: err.message });
    }
  });

  app.get('/api/attendance/inside', authenticateToken, (req, res) => {
    const today = new Date().toISOString().split('T')[0];
    const workers = db.prepare(`
      SELECT a.*, w.worker_name, w.aadhar_number, c.contractor_name, s.site_name
      FROM attendance a
      JOIN workers w ON a.worker_id = w.id
      LEFT JOIN contractors c ON a.contractor_id = c.id
      LEFT JOIN sites s ON a.site_id = s.id
      WHERE a.status = 'Inside' AND a.date = ?
      ORDER BY a.entry_time DESC
    `).all(today);
    res.json(workers);
  });

  // Global error handler
  app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    console.error('Unhandled Error:', err);
    res.status(500).json({
      error: 'Internal Server Error',
      message: process.env.NODE_ENV === 'development' ? err.message : 'An unexpected error occurred'
    });
  });

  // Vite middleware
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => res.sendFile(path.join(distPath, 'index.html')));
  }

  httpServer.listen(3000, '0.0.0.0', () => {
    console.log('Server running on http://localhost:3000');
  });
}

startServer();
