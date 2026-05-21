import Database from "better-sqlite3";
import { readFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

const DB_PATH = process.env.SQLITE_PATH ?? join(process.cwd(), "data", "app.db");
const SCHEMA_PATH = join(process.cwd(), "src", "lib", "db", "schema.sql");

type GlobalWithDb = typeof globalThis & { __sqliteDb?: Database.Database };
const g = globalThis as GlobalWithDb;

export function getDb(): Database.Database {
  if (g.__sqliteDb) return g.__sqliteDb;

  mkdirSync(dirname(DB_PATH), { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(readFileSync(SCHEMA_PATH, "utf8"));

  g.__sqliteDb = db;
  return db;
}
