import "dotenv/config";
import { readFile } from "node:fs/promises";
import pg from "pg";

const { Client } = pg;
const connectionString = process.env.SUPABASE_DB_URL;
if (!connectionString) throw new Error("SUPABASE_DB_URL is required. Copy .env.example to .env.local and configure it locally.");

const client = new Client({ connectionString, ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  await client.query("create table if not exists public._agri_skillhub_migrations (id text primary key, applied_at timestamptz not null default now())");
  const migrationId = "001_agri_skillhub";
  const { rows } = await client.query("select id from public._agri_skillhub_migrations where id = $1", [migrationId]);
  if (rows.length === 0) {
    const sql = await readFile(new URL("../supabase/migrations/001_agri_skillhub.sql", import.meta.url), "utf8");
    await client.query("begin");
    await client.query(sql);
    await client.query("insert into public._agri_skillhub_migrations (id) values ($1)", [migrationId]);
    await client.query("commit");
    console.log(`Applied ${migrationId}`);
  } else {
    console.log(`${migrationId} already applied`);
  }
} catch (error) {
  await client.query("rollback").catch(() => undefined);
  console.error(error);
  process.exitCode = 1;
} finally {
  await client.end();
}
