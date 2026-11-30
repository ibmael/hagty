import { INITIAL_MIGRATION_SQL, SCHEMA_VERSION, planMigration } from './migration-sql';

export type Queryable = {
  getFirstAsync<T>(source: string, ...params: readonly (string | number | null)[]): Promise<T | null>;
  execAsync(source: string): Promise<void>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
};

type VersionRow = {
  user_version: number;
};

export async function migrate(db: Queryable): Promise<void> {
  const row = await db.getFirstAsync<VersionRow>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  const plan = planMigration(current);

  if (plan === 'current') {
    return;
  }

  await db.withTransactionAsync(async () => {
    await db.execAsync(INITIAL_MIGRATION_SQL);
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  });
}
