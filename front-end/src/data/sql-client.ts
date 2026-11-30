export type SqlBind = string | number | null;

export type SqlClient = {
  getFirstAsync<T>(source: string, ...params: SqlBind[]): Promise<T | null>;
  getAllAsync<T>(source: string, ...params: SqlBind[]): Promise<T[]>;
  runAsync(source: string, ...params: SqlBind[]): Promise<{ changes: number }>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
};
