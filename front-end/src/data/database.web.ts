import { DatabaseError } from './errors';
import type { SqlClient } from './sql-client';

const unavailable =
  'The on-device database is unavailable in the browser. Hagty does not use an in-memory database.';

export function isDatabaseSupported(): boolean {
  return false;
}

export function initializeDatabase(): Promise<SqlClient> {
  return Promise.reject(new DatabaseError(unavailable));
}
