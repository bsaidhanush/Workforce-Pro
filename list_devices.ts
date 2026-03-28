import Database from 'better-sqlite3';
import path from 'path';

const dbPath = process.env.DB_PATH || path.join(process.cwd(), 'database.sqlite');
const db = new Database(dbPath);

const devices = db.prepare("SELECT * FROM devices").all();
console.log('Devices in database:', JSON.stringify(devices, null, 2));
