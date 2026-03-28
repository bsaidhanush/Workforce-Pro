import { Server } from 'socket.io';
import db from '../db.ts';

export function createNotification(io: Server, title: string, message: string, type: 'info' | 'success' | 'warning' | 'error' = 'info', userId?: number) {
  try {
    const result = db.prepare('INSERT INTO notifications (title, message, type, user_id) VALUES (?, ?, ?, ?)').run(title, message, type, userId || null);
    const notificationId = result.lastInsertRowid;
    const notification = db.prepare('SELECT * FROM notifications WHERE id = ?').get(notificationId);
    
    if (userId) {
      io.to(`user_${userId}`).emit('notification', notification);
    } else {
      io.emit('notification', notification);
    }
    return notification;
  } catch (err) {
    console.error('Failed to create notification:', err);
    return null;
  }
}
