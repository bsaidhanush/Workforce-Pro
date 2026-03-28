import Database from 'better-sqlite3';
import path from 'path';
import bcrypt from 'bcryptjs';

const dbPath = process.env.DB_PATH || path.join(process.cwd(), 'database.sqlite');
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

export function initDb() {
  // Roles Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      permissions TEXT NOT NULL, -- JSON string of permissions
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Users Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role_id INTEGER,
      email TEXT,
      status TEXT CHECK(status IN ('Active', 'Inactive')) DEFAULT 'Active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (role_id) REFERENCES roles(id)
    )
  `);

  // Migration: Ensure 'status' and 'role_id' columns exist in 'users' table
  const userInfo = db.prepare("PRAGMA table_info(users)").all();
  if (!userInfo.some((col: any) => col.name === 'status')) {
    db.exec("ALTER TABLE users ADD COLUMN status TEXT CHECK(status IN ('Active', 'Inactive')) DEFAULT 'Active'");
  }
  if (!userInfo.some((col: any) => col.name === 'role_id')) {
    db.exec("ALTER TABLE users ADD COLUMN role_id INTEGER REFERENCES roles(id)");
  }

  // Contractors Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS contractors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contractor_name TEXT NOT NULL,
      contractor_code TEXT UNIQUE NOT NULL,
      phone TEXT,
      status TEXT CHECK(status IN ('Active', 'Inactive')) DEFAULT 'Active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Migration: Ensure 'status' column exists in 'contractors' table
  const contractorInfo = db.prepare("PRAGMA table_info(contractors)").all();
  if (!contractorInfo.some((col: any) => col.name === 'status')) {
    db.exec("ALTER TABLE contractors ADD COLUMN status TEXT CHECK(status IN ('Active', 'Inactive')) DEFAULT 'Active'");
  }

  // Sites Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS sites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      site_name TEXT NOT NULL,
      location TEXT,
      description TEXT,
      status TEXT CHECK(status IN ('Active', 'Inactive')) DEFAULT 'Active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Migration: Ensure 'description' and 'status' columns exist in 'sites' table
  const siteInfo = db.prepare("PRAGMA table_info(sites)").all();
  if (!siteInfo.some((col: any) => col.name === 'description')) {
    db.exec("ALTER TABLE sites ADD COLUMN description TEXT");
  }
  if (!siteInfo.some((col: any) => col.name === 'status')) {
    db.exec("ALTER TABLE sites ADD COLUMN status TEXT CHECK(status IN ('Active', 'Inactive')) DEFAULT 'Active'");
  }

  // Workers Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS workers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      worker_name TEXT NOT NULL,
      contractor_id INTEGER,
      site_id INTEGER,
      aadhar_number TEXT UNIQUE NOT NULL,
      employee_id TEXT UNIQUE,
      device_user_id TEXT UNIQUE,
      religion TEXT,
      state TEXT,
      work_activity TEXT,
      mobile_number TEXT,
      status TEXT CHECK(status IN ('Active', 'Inactive')) DEFAULT 'Active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (contractor_id) REFERENCES contractors(id),
      FOREIGN KEY (site_id) REFERENCES sites(id)
    )
  `);

  // Migration: Ensure 'updated_at', 'status', 'site_id', 'employee_id', and 'device_user_id' columns exist in 'workers' table
  const workerInfo = db.prepare("PRAGMA table_info(workers)").all();
  if (!workerInfo.some((col: any) => col.name === 'updated_at')) {
    db.exec("ALTER TABLE workers ADD COLUMN updated_at DATETIME DEFAULT CURRENT_TIMESTAMP");
  }
  if (!workerInfo.some((col: any) => col.name === 'status')) {
    db.exec("ALTER TABLE workers ADD COLUMN status TEXT CHECK(status IN ('Active', 'Inactive')) DEFAULT 'Active'");
  }
  if (!workerInfo.some((col: any) => col.name === 'site_id')) {
    db.exec("ALTER TABLE workers ADD COLUMN site_id INTEGER REFERENCES sites(id)");
  }
  if (!workerInfo.some((col: any) => col.name === 'employee_id')) {
    db.exec("ALTER TABLE workers ADD COLUMN employee_id TEXT");
  }
  if (!workerInfo.some((col: any) => col.name === 'device_user_id')) {
    db.exec("ALTER TABLE workers ADD COLUMN device_user_id TEXT");
  }

  // Attendance Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      worker_id INTEGER NOT NULL,
      contractor_id INTEGER,
      site_id INTEGER,
      device_ip TEXT,
      timestamp DATETIME,
      type TEXT, -- Check-in, Check-out
      entry_time DATETIME,
      exit_time DATETIME,
      status TEXT CHECK(status IN ('Inside', 'Exited', 'Absent')) DEFAULT 'Inside',
      date TEXT NOT NULL, -- YYYY-MM-DD
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (worker_id) REFERENCES workers(id),
      FOREIGN KEY (contractor_id) REFERENCES contractors(id),
      FOREIGN KEY (site_id) REFERENCES sites(id)
    )
  `);

  // Migration: Ensure 'date', 'contractor_id', 'site_id', 'status', 'device_ip', 'timestamp', and 'type' columns exist in 'attendance' table
  const attendanceInfo = db.prepare("PRAGMA table_info(attendance)").all();
  if (!attendanceInfo.some((col: any) => col.name === 'date')) {
    db.exec("ALTER TABLE attendance ADD COLUMN date TEXT NOT NULL DEFAULT '2026-03-26'");
  }
  if (!attendanceInfo.some((col: any) => col.name === 'contractor_id')) {
    db.exec("ALTER TABLE attendance ADD COLUMN contractor_id INTEGER");
  }
  if (!attendanceInfo.some((col: any) => col.name === 'site_id')) {
    db.exec("ALTER TABLE attendance ADD COLUMN site_id INTEGER");
  }
  if (!attendanceInfo.some((col: any) => col.name === 'status')) {
    db.exec("ALTER TABLE attendance ADD COLUMN status TEXT CHECK(status IN ('Inside', 'Exited', 'Absent')) DEFAULT 'Inside'");
  }
  if (!attendanceInfo.some((col: any) => col.name === 'device_ip')) {
    db.exec("ALTER TABLE attendance ADD COLUMN device_ip TEXT");
  }
  if (!attendanceInfo.some((col: any) => col.name === 'timestamp')) {
    db.exec("ALTER TABLE attendance ADD COLUMN timestamp DATETIME");
  }
  if (!attendanceInfo.some((col: any) => col.name === 'type')) {
    db.exec("ALTER TABLE attendance ADD COLUMN type TEXT");
  }

  // Devices Table
  const deviceInfo = db.prepare("PRAGMA table_info(devices)").all();
  const hasOldName = deviceInfo.some((col: any) => col.name === 'name' && col.notnull === 1);
  
  if (hasOldName) {
    console.log('Old devices table detected. Dropping and recreating to fix schema...');
    db.exec("DROP TABLE devices");
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS devices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      device_id TEXT UNIQUE,
      device_name TEXT NOT NULL,
      device_ip TEXT UNIQUE NOT NULL,
      port INTEGER DEFAULT 4370,
      location TEXT,
      status TEXT CHECK(status IN ('Online', 'Offline')) DEFAULT 'Offline',
      api_token TEXT,
      last_sync DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Migration: Ensure all required columns exist in 'devices' table (for future updates)
  const updatedDeviceInfo = db.prepare("PRAGMA table_info(devices)").all();
  if (!updatedDeviceInfo.some((col: any) => col.name === 'device_id')) {
    db.exec("ALTER TABLE devices ADD COLUMN device_id TEXT");
  }
  if (!updatedDeviceInfo.some((col: any) => col.name === 'api_token')) {
    db.exec("ALTER TABLE devices ADD COLUMN api_token TEXT");
  }
  if (!updatedDeviceInfo.some((col: any) => col.name === 'device_name')) {
    db.exec("ALTER TABLE devices ADD COLUMN device_name TEXT");
  }
  if (!updatedDeviceInfo.some((col: any) => col.name === 'device_ip')) {
    db.exec("ALTER TABLE devices ADD COLUMN device_ip TEXT");
  }
  if (!updatedDeviceInfo.some((col: any) => col.name === 'port')) {
    db.exec("ALTER TABLE devices ADD COLUMN port INTEGER DEFAULT 4370");
  }
  if (!updatedDeviceInfo.some((col: any) => col.name === 'last_sync')) {
    db.exec("ALTER TABLE devices ADD COLUMN last_sync DATETIME");
  }

  // Logs Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL,
      description TEXT,
      user_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Notifications Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT CHECK(type IN ('info', 'success', 'warning', 'error')) DEFAULT 'info',
      is_read INTEGER DEFAULT 0,
      user_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Settings Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Seed Settings
  const defaultSettings = [
    { key: 'system_name', value: 'Yellowspot Workforce Management' },
    { key: 'timezone', value: 'Asia/Kolkata' },
    { key: 'language', value: 'en-US' },
    { key: 'date_format', value: 'DD/MM/YYYY' },
    { key: 'auto_checkout', value: 'true' },
    { key: 'mobile_checkin', value: 'false' },
    { key: 'mock_mode', value: 'false' }
  ];

  const checkSetting = db.prepare('SELECT * FROM settings WHERE key = ?');
  const insertSetting = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');

  defaultSettings.forEach(setting => {
    if (!checkSetting.get(setting.key)) {
      insertSetting.run(setting.key, setting.value);
    }
  });

  // Seed Roles
  const roles = ['Admin', 'Supervisor', 'Operator'];
  const checkRole = db.prepare('SELECT * FROM roles WHERE name = ?');
  const insertRole = db.prepare('INSERT INTO roles (name, permissions) VALUES (?, ?)');
  
  roles.forEach(role => {
    if (!checkRole.get(role)) {
      insertRole.run(role, JSON.stringify(['all']));
    }
  });

  // Seed Admin User
  const admin = db.prepare('SELECT * FROM users WHERE username = ?').get('admin');
  const adminRole: any = db.prepare('SELECT id FROM roles WHERE name = ?').get('Admin');
  const hashedPassword = bcrypt.hashSync('admin123', 10);

  if (!adminRole) {
    console.error('CRITICAL: Admin role not found in database!');
    return;
  }

  console.log(`Admin Role ID found: ${adminRole.id}`);

  if (!admin) {
    console.log('Seeding admin user...');
    db.prepare('INSERT INTO users (username, password, role_id, status) VALUES (?, ?, ?, ?)').run('admin', hashedPassword, adminRole.id, 'Active');
  } else {
    console.log('Updating existing admin user...');
    // Force update to ensure correct password and status for existing admin
    db.prepare('UPDATE users SET password = ?, role_id = ?, status = ? WHERE username = ?').run(hashedPassword, adminRole.id, 'Active', 'admin');
  }
  console.log('Admin user seeded/updated successfully.');
}

export default db;
