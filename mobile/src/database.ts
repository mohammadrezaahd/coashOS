import * as SQLite from "expo-sqlite";
import type { TrainingCourse, WorkoutLog } from "./model";

let database: SQLite.SQLiteDatabase | null = null;
export async function getDatabase() {
  if (!database) {
    database = await SQLite.openDatabaseAsync("coachos.db");
    await database.execAsync(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS courses (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        data TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS workout_logs (
        id TEXT PRIMARY KEY NOT NULL,
        course_id TEXT NOT NULL,
        program_id TEXT NOT NULL,
        workout_date TEXT NOT NULL,
        data TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(course_id, program_id, workout_date)
      );
      CREATE INDEX IF NOT EXISTS idx_logs_course_date ON workout_logs(course_id, workout_date);
    `);
  }
  return database;
}
export async function listCourses(): Promise<TrainingCourse[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ data: string }>("SELECT data FROM courses ORDER BY updated_at DESC");
  return rows.map(row => JSON.parse(row.data) as TrainingCourse);
}
export async function saveCourse(course: TrainingCourse) {
  const db = await getDatabase();
  await db.runAsync(
    "INSERT INTO courses(id,title,data,updated_at) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,data=excluded.data,updated_at=excluded.updated_at",
    course.id, course.title, JSON.stringify(course), new Date().toISOString()
  );
}
export async function listLogs(courseId?: string): Promise<WorkoutLog[]> {
  const db = await getDatabase();
  const rows = courseId
    ? await db.getAllAsync<{ data: string }>("SELECT data FROM workout_logs WHERE course_id=? ORDER BY workout_date DESC", courseId)
    : await db.getAllAsync<{ data: string }>("SELECT data FROM workout_logs ORDER BY workout_date DESC");
  return rows.map(row => JSON.parse(row.data) as WorkoutLog);
}
export async function saveLog(log: WorkoutLog) {
  const db = await getDatabase();
  await db.runAsync(
    "INSERT INTO workout_logs(id,course_id,program_id,workout_date,data,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(course_id,program_id,workout_date) DO UPDATE SET data=excluded.data,updated_at=excluded.updated_at",
    log.id, log.courseId, log.programId, log.date, JSON.stringify(log), new Date().toISOString()
  );
}
