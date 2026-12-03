import * as SQLite from "expo-sqlite";
let database: Promise<SQLite.SQLiteDatabase> | undefined;
export function getDatabase() {
  if (!database) database = SQLite.openDatabaseAsync("coachos.db");
  return database;
}
export async function initializeDatabase() {
  const db = await getDatabase();
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL, status TEXT NOT NULL,
      start_date TEXT NOT NULL, updated_at TEXT NOT NULL, data TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS workout_logs (
      id TEXT PRIMARY KEY NOT NULL, course_id TEXT NOT NULL, program_id TEXT NOT NULL,
      workout_date TEXT NOT NULL, updated_at TEXT NOT NULL, data TEXT NOT NULL,
      UNIQUE(course_id, program_id, workout_date),
      FOREIGN KEY(course_id) REFERENCES courses(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_logs_date ON workout_logs(workout_date);
    CREATE INDEX IF NOT EXISTS idx_logs_course ON workout_logs(course_id);
  `);
  const version = await db.getFirstAsync<{ value: string }>("SELECT value FROM app_meta WHERE key = 'schema_version'");
  if (!version) await db.runAsync("INSERT INTO app_meta(key, value) VALUES('schema_version', '1')");
  else if (Number(version.value) > 1) throw new Error("This database was created by a newer version of coachOS.");
}