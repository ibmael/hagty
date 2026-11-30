import type { SQLiteDatabase } from 'expo-sqlite';

import type { Location } from '@/src/domain/location';
import { locationSchema, uuidSchema } from '@/src/domain/schemas';

import { initializeDatabase } from '../database';

type LocationRow = {
  id: string;
  name: string;
  created_at: string;
};

export type LocationRepository = {
  findById(id: string): Promise<Location | null>;
  findAll(): Promise<Location[]>;
};

function mapLocation(row: LocationRow): Location {
  return locationSchema.parse({
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
  });
}

export function createLocationRepository(db: SQLiteDatabase): LocationRepository {
  return {
    async findById(id) {
      const locationId = uuidSchema.parse(id);
      const row = await db.getFirstAsync<LocationRow>(
        'SELECT id, name, created_at FROM locations WHERE id = ?',
        locationId,
      );
      return row ? mapLocation(row) : null;
    },
    async findAll() {
      const rows = await db.getAllAsync<LocationRow>(
        'SELECT id, name, created_at FROM locations ORDER BY created_at ASC, id ASC',
      );
      return rows.map(mapLocation);
    },
  };
}

export async function getLocationRepository(): Promise<LocationRepository> {
  return createLocationRepository(await initializeDatabase());
}
