import ZKLib from 'node-zklib';
import db from '../db.ts';
import { Server } from 'socket.io';
import { createNotification } from './notificationService.ts';

interface DeviceConnection {
  instance: any;
  ip: string;
  port: number;
  status: 'Online' | 'Offline';
}

const activeConnections: Map<number, DeviceConnection> = new Map();

export async function initBiometricService(io: Server) {
  console.log('Initializing Biometric Service...');
  
  // Initial sync and connection for all active devices
  const devices: any[] = db.prepare("SELECT * FROM devices").all();
  
  for (const device of devices) {
    connectToDevice(device, io);
  }

  // Monitoring loop: Ping every 30 seconds
  setInterval(() => {
    monitorDevices(io);
  }, 30000);
}

export async function connectToDevice(device: any, io: Server) {
  const { id, device_ip, port } = device;
  
  if (activeConnections.has(id)) {
    const conn = activeConnections.get(id);
    if (conn?.status === 'Online') return;
  }

  const mockMode = db.prepare("SELECT value FROM settings WHERE key = 'mock_mode'").get() as any;
  const isMock = mockMode?.value === 'true';

  if (isMock) {
    console.log(`[MOCK] Connecting to device ${device_ip}...`);
    activeConnections.set(id, {
      instance: {
        getAttendance: async () => ({ data: [] }),
        getRealTimeLogs: () => {},
        getTime: async () => new Date().toISOString(),
        setUser: async () => true,
        disconnect: async () => true
      },
      ip: device_ip,
      port: port || 4370,
      status: 'Online'
    });
    db.prepare("UPDATE devices SET status = 'Online', last_sync = CURRENT_TIMESTAMP WHERE id = ?").run(id);
    io.emit('deviceOnline', { id, ip: device_ip });
    return;
  }

  const zkInstance = new ZKLib(device_ip, port || 4370, 10000, 4000);
  
  try {
    console.log(`Connecting to device ${device_ip}...`);
    await zkInstance.createSocket();
    console.log(`Connected to device ${device_ip}`);
    
    activeConnections.set(id, {
      instance: zkInstance,
      ip: device_ip,
      port: port || 4370,
      status: 'Online'
    });

    db.prepare("UPDATE devices SET status = 'Online', last_sync = CURRENT_TIMESTAMP WHERE id = ?").run(id);
    db.prepare("INSERT INTO logs (event_type, description) VALUES (?, ?)").run('DEVICE_CONNECT', `Successfully connected to device ${device_ip}`);
    io.emit('deviceOnline', { id, ip: device_ip });
    createNotification(io, 'Device Online', `Successfully connected to device ${device_ip} (${device.device_name || 'Main Device'})`, 'success');

    // Fetch initial logs
    await processLogs(zkInstance, device_ip, io);

    // Real-time events listener
    zkInstance.getRealTimeLogs((data: any) => {
      console.log(`Real-time log from ${device_ip}:`, data);
      handleAttendanceRecord(data, device_ip, io);
    });

  } catch (err: any) {
    let errorMsg = err.message || String(err);
    if (errorMsg.includes('ETIMEDOUT')) {
      errorMsg = 'Connection timed out. Ensure the device is reachable from this server (check VPN/Network).';
    } else if (errorMsg.includes('ZKError')) {
      errorMsg = 'Biometric device protocol error. Check device compatibility.';
    }

    console.error(`Failed to connect to device ${device_ip}:`, err);
    activeConnections.set(id, {
      instance: zkInstance,
      ip: device_ip,
      port: port || 4370,
      status: 'Offline'
    });
    db.prepare("UPDATE devices SET status = 'Offline' WHERE id = ?").run(id);
    db.prepare("INSERT INTO logs (event_type, description) VALUES (?, ?)").run('DEVICE_ERROR', `Failed to connect to device ${device_ip}: ${errorMsg}`);
    io.emit('deviceOffline', { id, ip: device_ip });
    createNotification(io, 'Device Offline', `Failed to connect to device ${device_ip}: ${errorMsg}`, 'error');
  }
}

export async function processLogs(zkInstance: any, deviceIp: string, io: Server) {
  try {
    // Skip if mock instance
    if (zkInstance.getAttendance.toString().includes('mock')) return 0;
    
    const logs = await zkInstance.getAttendance();
    console.log(`Fetched ${logs.data.length} logs from ${deviceIp}`);
    for (const log of logs.data) {
      await handleAttendanceRecord(log, deviceIp, io);
    }
    return logs.data.length;
  } catch (err) {
    console.error(`Error processing logs from ${deviceIp}:`, err);
    throw err;
  }
}

async function handleAttendanceRecord(record: any, deviceIp: string, io: Server) {
  const { deviceUserId, timestamp } = record;
  // deviceUserId in zklib is usually the user ID on the machine
  
  // 1. Identify worker
  const worker: any = db.prepare(`
    SELECT id, contractor_id, site_id, worker_name 
    FROM workers 
    WHERE device_user_id = ? OR employee_id = ? OR aadhar_number = ?
  `).get(deviceUserId, deviceUserId, deviceUserId);

  if (!worker) {
    console.warn(`Worker with ID ${deviceUserId} not found in database.`);
    return;
  }

  const date = new Date(timestamp).toISOString().split('T')[0];
  const formattedTimestamp = new Date(timestamp).toISOString().replace('T', ' ').split('.')[0];

  // 2. Prevent duplicates (check if this exact timestamp for this worker already exists)
  const existing = db.prepare("SELECT id FROM attendance WHERE worker_id = ? AND timestamp = ?").get(worker.id, formattedTimestamp);
  if (existing) return;

  // 3. Determine Check-in/Check-out
  // Simple logic: First scan of the day is IN, subsequent is OUT, or toggle
  const lastRecord: any = db.prepare(`
    SELECT type FROM attendance 
    WHERE worker_id = ? AND date = ? 
    ORDER BY timestamp DESC LIMIT 1
  `).get(worker.id, date);

  const type = (!lastRecord || lastRecord.type === 'Check-out') ? 'Check-in' : 'Check-out';
  const status = type === 'Check-in' ? 'Inside' : 'Exited';

  // 4. Save to database
  try {
    if (type === 'Check-in') {
      db.prepare(`
        INSERT INTO attendance (worker_id, contractor_id, site_id, device_ip, timestamp, type, status, date, entry_time)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(worker.id, worker.contractor_id, worker.site_id, deviceIp, formattedTimestamp, type, status, date, formattedTimestamp);
      
      io.emit('attendanceMarked', { 
        worker_id: worker.id, 
        worker_name: worker.worker_name,
        type: 'IN',
        timestamp: formattedTimestamp 
      });
      createNotification(io, 'Worker Check-in', `${worker.worker_name} checked in at ${deviceIp}`, 'info');
    } else {
      // Find the corresponding Check-in to update exit_time if needed, 
      // but the user wants a log-based system too.
      // Let's update the latest 'Inside' record for this worker today.
      const openRecord: any = db.prepare(`
        SELECT id FROM attendance 
        WHERE worker_id = ? AND date = ? AND status = 'Inside' 
        ORDER BY entry_time DESC LIMIT 1
      `).get(worker.id, date);

      if (openRecord) {
        db.prepare(`
          UPDATE attendance SET exit_time = ?, status = 'Exited', timestamp = ?, type = ?
          WHERE id = ?
        `).run(formattedTimestamp, formattedTimestamp, type, openRecord.id);
      } else {
        // Fallback: just insert a new record if no open record found
        db.prepare(`
          INSERT INTO attendance (worker_id, contractor_id, site_id, device_ip, timestamp, type, status, date, exit_time)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(worker.id, worker.contractor_id, worker.site_id, deviceIp, formattedTimestamp, type, status, date, formattedTimestamp);
      }

      io.emit('workerCheckedOut', { 
        worker_id: worker.id, 
        worker_name: worker.worker_name, 
        timestamp: formattedTimestamp 
      });
      createNotification(io, 'Worker Check-out', `${worker.worker_name} checked out at ${deviceIp}`, 'info');
    }
  } catch (err) {
    console.error('Failed to save attendance:', err);
  }
}

export async function syncWorkerToDevice(deviceId: number, worker: any) {
  const conn = activeConnections.get(deviceId);
  if (!conn || conn.status === 'Offline') {
    throw new Error('Device is offline or not connected');
  }

  try {
    // uid, userid, name, password, role, cardno
    // We use worker.id as internal uid, and device_user_id as the display ID on device
    const uid = worker.id;
    const userid = worker.device_user_id || worker.id.toString();
    const name = worker.worker_name;
    
    await conn.instance.setUser(uid, userid, name, '', 0, '');
    console.log(`Synced worker ${name} to device ${conn.ip}`);
    return true;
  } catch (err) {
    console.error(`Failed to sync worker to device ${conn.ip}:`, err);
    throw err;
  }
}

export function getDeviceInstance(deviceId: number) {
  return activeConnections.get(deviceId);
}

export async function testDeviceConnection(device: any) {
  const { device_ip, port } = device;
  
  const mockMode = db.prepare("SELECT value FROM settings WHERE key = 'mock_mode'").get() as any;
  if (mockMode?.value === 'true') return true;

  const zkInstance = new ZKLib(device_ip, port || 4370, 5000, 2000); // Shorter timeout for test
  try {
    await zkInstance.createSocket();
    await zkInstance.getTime();
    await zkInstance.disconnect();
    return true;
  } catch (err: any) {
    let errorMsg = err.message || String(err);
    if (errorMsg.includes('ETIMEDOUT')) {
      errorMsg = 'Connection timed out. Ensure the device is reachable from this server.';
    }
    console.error(`Test connection failed for ${device_ip}:`, err);
    throw new Error(errorMsg);
  }
}

async function monitorDevices(io: Server) {
  const devices: any[] = db.prepare("SELECT * FROM devices").all();
  for (const device of devices) {
    const conn = activeConnections.get(device.id);
    if (!conn || conn.status === 'Offline') {
      // Attempt reconnection
      connectToDevice(device, io);
    } else {
      // Ping check (zklib doesn't have a direct ping, but we can try to get time)
      try {
        await conn.instance.getTime();
        db.prepare("UPDATE devices SET status = 'Online', last_sync = CURRENT_TIMESTAMP WHERE id = ?").run(device.id);
      } catch (err) {
        console.error(`Device ${device.device_ip} is unresponsive:`, err);
        conn.status = 'Offline';
        db.prepare("UPDATE devices SET status = 'Offline' WHERE id = ?").run(device.id);
        io.emit('deviceOffline', { id: device.id, ip: device.device_ip });
        createNotification(io, 'Device Offline', `Device ${device.device_ip} (${device.device_name || 'Main Device'}) is unresponsive`, 'error');
      }
    }
  }
}
