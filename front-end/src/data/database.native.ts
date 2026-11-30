import * as SQLite from 'expo-sqlite';

import type { SqlClient } from './sql-client';
import { DatabaseError } from './errors';
import { migrate } from './migrate';
import { DATABASE_NAME } from './migration-sql';

let database: SqlClient | null = null;
let initialization: Promise<SqlClient> | null = null;

export function isDatabaseSupported(): boolean {
  return true;
}

export function initializeDatabase(): Promise<SqlClient> {
  if (database) {
    return Promise.resolve(database);
  }

  if (!initialization) {
    initialization = openDatabase()
      .then((opened) => {
        database = opened;
        return opened;
      })
      .catch((error: unknown) => {
        initialization = null;
        database = null;
        throw error;
      });
  }

  return initialization;
}

async function openDatabase(): Promise<SqlClient> {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);

  try {
    await db.execAsync('PRAGMA foreign_keys = ON');
    const foreignKeys = await db.getFirstAsync<{ foreign_keys: number }>('PRAGMA foreign_keys');
    if (foreignKeys?.foreign_keys !== 1) {
      throw new DatabaseError('SQLite did not enable foreign key enforcement.');
    }

    await enableWal(db);
    await migrate(db);
    return db;
  } catch (error) {
    await db.closeAsync().catch(() => undefined);
    if (error instanceof DatabaseError) {
      throw error;
    }
    const message = error instanceof Error ? error.message : 'Database initialization failed.';
    throw new DatabaseError(message, { cause: error });
  }
}

async function enableWal(db: SQLite.SQLiteDatabase): Promise<void> {
  try {
    await db.getFirstAsync<{ journal_mode: string }>('PRAGMA journal_mode = WAL');
  } catch {
    // The file database stays in place when WAL is unavailable.
  }
}
