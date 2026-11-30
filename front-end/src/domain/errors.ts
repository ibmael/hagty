export class InventoryError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'InventoryError';
  }
}

export class InvalidInputError extends InventoryError {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'InvalidInputError';
  }
}

export class ItemNotFoundError extends InventoryError {
  constructor() {
    super('That item no longer exists.');
    this.name = 'ItemNotFoundError';
  }
}

export class LocationNotFoundError extends InventoryError {
  constructor() {
    super('That location no longer exists.');
    this.name = 'LocationNotFoundError';
  }
}

export class InvalidLocationReferenceError extends InventoryError {
  constructor() {
    super('That location does not exist.');
    this.name = 'InvalidLocationReferenceError';
  }
}
