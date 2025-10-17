import Database from 'better-sqlite3'
import { join } from 'node:path'
import { existsSync, mkdirSync } from 'node:fs'
import { app } from 'electron'

let db

export function initDb() {
  const userData = app.getPath('userData')
  const dir = join(userData, 'data')
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  const dbPath = join(dir, 'accounts-dashboard.db')
  console.log('Database path:', dbPath)
  db = new Database(dbPath)

  try {
    db.exec(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS accounts (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          phone TEXT,
          notes TEXT,
          price_group_id INTEGER,
          created_at TEXT DEFAULT (datetime('now')),
          FOREIGN KEY(price_group_id) REFERENCES price_groups(id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS price_groups (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL UNIQUE,
          description TEXT,
          created_at TEXT DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS packages (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          price REAL NOT NULL DEFAULT 0,
          price_group_id INTEGER NOT NULL,
          created_at TEXT DEFAULT (datetime('now')),
          FOREIGN KEY(price_group_id) REFERENCES price_groups(id) ON DELETE CASCADE,
          UNIQUE(name, price_group_id)
        );

        CREATE TABLE IF NOT EXISTS entries (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          account_id INTEGER NOT NULL,
          date TEXT NOT NULL,
          amount REAL NOT NULL DEFAULT 0,
          description TEXT,
          package_id INTEGER,
          FOREIGN KEY(account_id) REFERENCES accounts(id) ON DELETE CASCADE,
          FOREIGN KEY(package_id) REFERENCES packages(id) ON DELETE SET NULL
        );
      `)

    // Check if tables were created correctly
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all()
    console.log('Database tables:', tables.map(t => t.name))

    // Check entries table schema
    const entriesSchema = db.prepare("PRAGMA table_info(entries)").all()
    console.log('Entries table schema:', entriesSchema)

    // Migration: Add package_id column if it doesn't exist
    const hasPackageId = entriesSchema.some(col => col.name === 'package_id')
    if (!hasPackageId) {
      console.log('Adding missing package_id column to entries table...')
      db.exec(`ALTER TABLE entries ADD COLUMN package_id INTEGER;`)
      console.log('✅ package_id column added successfully')
    } else {
      console.log('✅ package_id column already exists')
    }

    // Migration: Update accounts table schema
    const accountsSchema = db.prepare("PRAGMA table_info(accounts)").all()
    const hasPhone = accountsSchema.some(col => col.name === 'phone')
    const hasPriceGroupId = accountsSchema.some(col => col.name === 'price_group_id')

    if (!hasPhone || !hasPriceGroupId) {
      console.log('Migrating accounts table schema...')

      // Create new accounts table
      db.exec(`
                CREATE TABLE IF NOT EXISTS accounts_new (
                  id INTEGER PRIMARY KEY AUTOINCREMENT,
                  name TEXT NOT NULL,
                  phone TEXT,
                  notes TEXT,
                  price_group_id INTEGER,
                  created_at TEXT DEFAULT (datetime('now')),
                  FOREIGN KEY(price_group_id) REFERENCES price_groups(id) ON DELETE SET NULL
                );
                
                INSERT INTO accounts_new (id, name, phone, notes, created_at)
                SELECT id, name, email as phone, notes, created_at FROM accounts;
                
                DROP TABLE accounts;
                ALTER TABLE accounts_new RENAME TO accounts;
            `)
      console.log('✅ Accounts table migrated successfully')
    }

    // Migration: Update packages table schema  
    const packagesSchema = db.prepare("PRAGMA table_info(packages)").all()
    const packageHasPriceGroupId = packagesSchema.some(col => col.name === 'price_group_id')

    if (!packageHasPriceGroupId) {
      console.log('Migrating packages table schema...')

      // Create default price group for existing packages
      db.exec(`
                INSERT OR IGNORE INTO price_groups (name, description) 
                VALUES ('Default', 'Default price group for existing packages');
            `)

      const defaultGroupId = db.prepare("SELECT id FROM price_groups WHERE name = 'Default'").get()?.id

      // Create new packages table
      db.exec(`
                CREATE TABLE IF NOT EXISTS packages_new (
                  id INTEGER PRIMARY KEY AUTOINCREMENT,
                  name TEXT NOT NULL,
                  price REAL NOT NULL DEFAULT 0,
                  price_group_id INTEGER NOT NULL,
                  created_at TEXT DEFAULT (datetime('now')),
                  FOREIGN KEY(price_group_id) REFERENCES price_groups(id) ON DELETE CASCADE,
                  UNIQUE(name, price_group_id)
                );
                
                INSERT INTO packages_new (id, name, price, price_group_id, created_at)
                SELECT id, name, price, ${defaultGroupId}, created_at FROM packages;
                
                DROP TABLE packages;
                ALTER TABLE packages_new RENAME TO packages;
            `)
      console.log('✅ Packages table migrated successfully')
    }

  } catch (error) {
    console.error('Database initialization error:', error)
    throw error
  }

  return db
}

export function getDb() {
  if (!db) throw new Error('DB not initialized')
  return db
}