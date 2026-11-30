import { ZodError } from 'zod';

import { InvalidInputError } from '../../domain/errors';
import type { Location } from '../../domain/location';
import { locationSchema, uuidSchema } from '../../domain/schemas';
import { DatabaseError } from '../errors';
import type { SqlClient } from '../sql-client';

const locationOrder = 'ORDER BY created_at ASC, id ASC';

type LocationRow = {
  id: string;
  name: string;
  created_at: string;
};

export type LocationRepository = {
  create(location: Location): Promise<Location>;
  findById(id: string): Promise<Location | null>;
  findAll(): Promise<Location[]>;
  update(location: Location): Promise<Location | null>;
  delete(id: string): Promise<boolean>;
};

function requireUuid(id: string): string {
  const parsed = uuidSchema.safeParse(id);
  if (!parsed.success) {
    throw new InvalidInputError('Enter a valid identifier.', { cause: parsed.error });
  }
  return parsed.data;
}

function mapLocation(row: LocationRow): Location {
  const parsed = locationSchema.safeParse({
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
  });
  if (!parsed.success) {
    throw new DatabaseError('Stored location data is invalid.', { cause: parsed.error });
  }
  return parsed.data;
}

async function guard<T>(message: string, action: () => Promise<T>): Promise<T> {
  try {
    return await action();
  } catch (error) {
    if (error instanceof InvalidInputError || error instanceof DatabaseError) {
      throw error;
    }
    if (error instanceof ZodError) {
      throw new InvalidInputError('Enter a valid location.', { cause: error });
    }
    throw new DatabaseError(message, { cause: error });
  }
}

export function createLocationRepository(db: SqlClient): LocationRepository {
  return {
    async create(location) {
      return guard('Could not save the location.', async () => {
        const parsed = locationSchema.parse(location);
        await db.runAsync(
          'INSERT INTO locations (id, name, created_at) VALUES (?, ?, ?)',
          parsed.id,
          parsed.name,
          parsed.createdAt,
        );
        const stored = await findRow(db, parsed.id);
        if (!stored) {
          throw new DatabaseError('Could not read the location after saving it.');
        }
        return stored;
      });
    },
    findById(id) {
      return guard('Could not read the location.', () => findRow(db, requireUuid(id)));
    },
    findAll() {
      return guard('Could not list locations.', async () => {
        const rows = await db.getAllAsync<LocationRow>(
          `SELECT id, name, created_at FROM locations ${locationOrder}`,
        );
        return rows.map(mapLocation);
      });
    },
    async update(location) {
      return guard('Could not update the location.', async () => {
        const parsed = locationSchema.parse(location);
        const result = await db.runAsync(
          'UPDATE locations SET name = ? WHERE id = ?',
          parsed.name,
          parsed.id,
        );
        if (result.changes === 0) {
          return null;
        }
        return findRow(db, parsed.id);
      });
    },
    async delete(id) {
      const locationId = requireUuid(id);
      return guard('Could not delete the location.', async () => {
        const result = await db.runAsync('DELETE FROM locations WHERE id = ?', locationId);
        return result.changes > 0;
      });
    },
  };
}

async function findRow(db: SqlClient, id: string): Promise<Location | null> {
  const row = await db.getFirstAsync<LocationRow>(
    'SELECT id, name, created_at FROM locations WHERE id = ?',
    id,
  );
  return row ? mapLocation(row) : null;
}
