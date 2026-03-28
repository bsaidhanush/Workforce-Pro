import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'database.sqlite');
const db = new Database(dbPath);

const users = db.prepare('SELECT id, username, status, role_id FROM users').all();
console.log('Users in DB:', JSON.stringify(users, null, 2));

const roles = db.prepare('SELECT id, name FROM roles').all();
console.log('Roles in DB:', JSON.stringify(roles, null, 2));
