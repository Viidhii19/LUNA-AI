import { createDb } from 'database';
import path from 'path';
import fs from 'fs';

const dbDir = process.env.LUNA_DATA_DIR || path.resolve(__dirname, '../data');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = path.join(dbDir, 'luna.db');

export const db = createDb(dbPath);

// Quick schema creator helper (in lieu of run migrations command on setup for simplicity)
export async function initSchema() {
  const client = (db as any).session.client;
  
  // Create tables manually if not exist (ensures startup runs immediately without drizzle-kit push)
  await client.execute(`
    CREATE TABLE IF NOT EXISTS memories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      content TEXT NOT NULL,
      category TEXT DEFAULT 'fact',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);
  
  await client.execute(`
    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);
  
  await client.execute(`
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);
  
  await client.execute(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
  
  console.log('Database initialized successfully.');
}
