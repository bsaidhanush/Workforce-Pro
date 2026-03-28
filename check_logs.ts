import Database from 'better-sqlite3';
import path from 'path';

const dbPath = process.env.DB_PATH || path.join(process.cwd(), 'database.sqlite');
const db = new Database(dbPath);

const logs = db.prepare("SELECT * FROM logs ORDER BY created_at DESC LIMIT 20").all();
console.log('Recent logs:', JSON.stringify(logs, null, 2));
