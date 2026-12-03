import { getDatabase } from "./database";
import type { Course, WorkoutLog } from "@/domain/types";

export const courseRepository = {
  async all(): Promise<Course[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{ data: string }>("SELECT data FROM courses ORDER BY updated_at DESC");
    return rows.map(row => JSON.parse(row.data) as Course);
  },
  async get(id: string): Promise<Course | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ data: string }>("SELECT data FROM courses WHERE id = ?", id);
    return row ? JSON.parse(row.data) as Course : null;
  },
  async save(course: Course) {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO courses(id,title,status,start_date,updated_at,data) VALUES(?,?,?,?,?,?)
       ON CONFLICT(id) DO UPDATE SET title=excluded.title,status=excluded.status,
       start_date=excluded.start_date,updated_at=excluded.updated_at,data=excluded.data`,
      course.id, course.title, course.status, course.startDate, new Date().toISOString(), JSON.stringify(course)
    );
  },
  async remove(id: string) {
    const db = await getDatabase();
    await db.runAsync("DELETE FROM courses WHERE id = ?", id);
  }
};

export const logRepository = {
  async all(): Promise<WorkoutLog[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{ data: string }>("SELECT data FROM workout_logs ORDER BY workout_date DESC");
    return rows.map(row => JSON.parse(row.data) as WorkoutLog);
  },
  async forCourse(courseId: string): Promise<WorkoutLog[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{ data: string }>("SELECT data FROM workout_logs WHERE course_id = ? ORDER BY workout_date DESC", courseId);
    return rows.map(row => JSON.parse(row.data) as WorkoutLog);
  },
  async save(log: WorkoutLog) {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO workout_logs(id,course_id,program_id,workout_date,updated_at,data) VALUES(?,?,?,?,?,?)
       ON CONFLICT(course_id,program_id,workout_date) DO UPDATE SET id=excluded.id,
       updated_at=excluded.updated_at,data=excluded.data`,
      log.id, log.courseId, log.programId, log.date, log.updatedAt, JSON.stringify(log)
    );
  }
};