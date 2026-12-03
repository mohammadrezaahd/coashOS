export type MetricKey = "repetitions" | "external-load" | "step-count" | "duration" | "distance" | "rpe";
export type MetricUnit = "count" | "kg" | "lb" | "steps" | "seconds" | "minutes" | "meters" | "kilometers" | "score";
export interface TargetMetric { key: MetricKey; value: number; unit: MetricUnit }
export interface TrainingSet { id: string; reps: number; weight: number; unit: "kg" | "lb"; targets?: TargetMetric[] }
export interface Exercise {
  id: string; title: string; equipment: string; notes: string; restSeconds: number;
  durationSeconds?: number; targets?: TargetMetric[];
  fieldSelection: { reps: boolean; weight: boolean; description: boolean; equipment: boolean; duration: boolean };
  sets: TrainingSet[];
}
export type Block =
  | { id: string; kind: "exercise"; exercise: Exercise }
  | { id: string; kind: "superset"; title: string; rounds: number; exercises: Exercise[] };
export interface Section { id: string; title: string; notes: string; blocks: Block[] }
export interface Program { id: string; title: string; notes: string; sections: Section[] }
export type CourseDurationUnit = "DAY" | "WEEK" | "MONTH";
export interface Milestone { id: string; title: string; week: number; offset: number; unit: CourseDurationUnit; reviewNotes?: string; completedAt?: string }
export interface Course {
  id: string; title: string; goal: string; description: string; startDate: string;
  durationWeeks: number; durationValue: number; durationUnit: CourseDurationUnit; status: "Draft" | "Active" | "Completed";
  programs: Program[]; milestones: Milestone[]; weeklySchedule: { weekday: number; programId: string | null }[];
}
export interface LoggedSet {
  key: string; exerciseId: string; title: string; setNumber: number;
  planned: { reps: number; weight: number; unit: "kg" | "lb"; restSeconds: number; durationSeconds?: number; targets?: TargetMetric[] };
  actual: { reps: number | null; weight: number | null; unit: "kg" | "lb"; restSeconds: number | null; durationSeconds: number | null; targets?: { key: MetricKey; value: number | null; unit: MetricUnit }[] };
  completed: boolean;
}
export interface WorkoutLog {
  id: string; courseId: string; programId: string; date: string;
  weightKg: number | null; durationMinutes: number | null; notes: string;
  checklistStatus: "not-started" | "in-progress" | "completed";
  sets: LoggedSet[]; updatedAt: string;
}