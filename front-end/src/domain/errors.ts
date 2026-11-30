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

export class CategoryNotFoundError extends InventoryError {
  constructor() {
    super('That category no longer exists.');
    this.name = 'CategoryNotFoundError';
  }
}

export class InvalidCategoryReferenceError extends InventoryError {
  constructor() {
    super('That category does not exist.');
    this.name = 'InvalidCategoryReferenceError';
  }
}

export class DuplicateCategoryError extends InventoryError {
  constructor() {
    super('A category with this name already exists.');
    this.name = 'DuplicateCategoryError';
  }
}

export class InsufficientStockError extends InventoryError {
  constructor() {
    super('Not enough stock available to consume that amount.');
    this.name = 'InsufficientStockError';
  }
}
