import { INITIAL_MIGRATION_SQL, MIGRATION_V2_SQL, MIGRATION_V3_SQL, planMigration } from './migration-sql';

export type Queryable = {
  getFirstAsync<T>(source: string, ...params: readonly (string | number | null)[]): Promise<T | null>;
  execAsync(source: string): Promise<void>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
};

type VersionRow = {
  user_version: number;
};

const MIGRATIONS: readonly { version: number; sql: string }[] = [
  { version: 1, sql: INITIAL_MIGRATION_SQL },
  { version: 2, sql: MIGRATION_V2_SQL },
  { version: 3, sql: MIGRATION_V3_SQL },
];

export async function migrate(db: Queryable): Promise<void> {
  const row = await db.getFirstAsync<VersionRow>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  const plan = planMigration(current);

  if (plan === 'current') {
    return;
  }

  for (const step of MIGRATIONS) {
    if (step.version <= current) {
      continue;
    }
    await db.withTransactionAsync(async () => {
      await db.execAsync(step.sql);
      await db.execAsync(`PRAGMA user_version = ${step.version}`);
    });
  }
}
