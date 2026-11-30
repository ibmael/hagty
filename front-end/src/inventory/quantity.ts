export function parseQuantityInput(value: string): number {
  const trimmed = value.trim();
  if (!/^(?:\d+|\d+\.\d+|\.\d+)$/.test(trimmed)) {
    return Number.NaN;
  }
  return Number(trimmed);
}
