import { pool } from './index.ts';
import { importPdfCommercialDataIfNeeded } from './importRealData.ts';

let seeded = false;
let schemaMigrated = false;

export async function ensureSchemaExtensions() {
  if (schemaMigrated) return;
  try {
    const check = await pool.query(
      "SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'store_settings'"
    );
    const existingCols = new Set(check.rows.map((r: { column_name: string }) => r.column_name));
    if (!existingCols.has('cash_balance')) {
      await pool.query(
        'ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS cash_balance numeric(12, 2) NOT NULL DEFAULT 0'
      );
    }
    if (!existingCols.has('theme_enabled')) {
      await pool.query(
        'ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS theme_enabled boolean NOT NULL DEFAULT false'
      );
    }
    if (!existingCols.has('theme_prompt')) {
      await pool.query(
        "ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS theme_prompt text NOT NULL DEFAULT ''"
      );
    }
    if (!existingCols.has('theme_config_json')) {
      await pool.query(
        "ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS theme_config_json text NOT NULL DEFAULT ''"
      );
    }
    schemaMigrated = true;
  } catch (error) {
    console.error('Error checking schema extensions:', error);
  }
}

export async function ensureInitialCatalogSeed() {
  await ensureSchemaExtensions();
  if (seeded) return;
  try {
    await importPdfCommercialDataIfNeeded();
    seeded = true;
  } catch (error) {
    console.error('Error seeding WH Store commercial database:', error);
  }
}
