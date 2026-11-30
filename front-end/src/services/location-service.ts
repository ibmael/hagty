import type { LocationRepository } from '../data/repositories/location-repository';
import { LocationNotFoundError } from '../domain/errors';
import type { Location } from '../domain/location';
import { createLocationInputSchema, updateLocationInputSchema } from '../domain/schemas';
import { nowUtc } from '../domain/time';

import { parseInput, parseUuid } from './input';

export type LocationService = {
  createLocation(input: unknown): Promise<Location>;
  getLocation(id: string): Promise<Location>;
  listLocations(): Promise<Location[]>;
  updateLocation(id: string, input: unknown): Promise<Location>;
  deleteLocation(id: string): Promise<void>;
};

type LocationServiceDependencies = {
  locations: LocationRepository;
  createId: () => string;
  now?: () => string;
};

export function createLocationService(dependencies: LocationServiceDependencies): LocationService {
  const { locations, createId } = dependencies;
  const now = dependencies.now ?? nowUtc;

  return {
    async createLocation(input) {
      const parsed = parseInput(createLocationInputSchema, input);
      return locations.create({
        id: createId(),
        name: parsed.name,
        createdAt: now(),
      });
    },
    async getLocation(id) {
      const location = await locations.findById(parseUuid(id));
      if (!location) {
        throw new LocationNotFoundError();
      }
      return location;
    },
    listLocations() {
      return locations.findAll();
    },
    async updateLocation(id, input) {
      const locationId = parseUuid(id);
      const existing = await locations.findById(locationId);
      if (!existing) {
        throw new LocationNotFoundError();
      }
      const parsed = parseInput(updateLocationInputSchema, input);
      const saved = await locations.update({
        id: existing.id,
        name: parsed.name,
        createdAt: existing.createdAt,
      });
      if (!saved) {
        throw new LocationNotFoundError();
      }
      return saved;
    },
    async deleteLocation(id) {
      const deleted = await locations.delete(parseUuid(id));
      if (!deleted) {
        throw new LocationNotFoundError();
      }
    },
  };
}
