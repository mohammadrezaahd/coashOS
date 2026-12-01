export type TargetMetricKey = "repetitions" | "external-load" | "step-count" | "duration" | "distance" | "rpe";
export type TargetMetricUnit = "count" | "kg" | "lb" | "steps" | "seconds" | "minutes" | "meters" | "kilometers" | "score";
export interface TargetMetric { key: TargetMetricKey; value: number; unit: TargetMetricUnit }
export interface TrainingSet { id: string; reps: number; weight: number; unit: "kg" | "lb"; targets?: TargetMetric[] }
export interface TrainingExercise {
  id: string; title: string; equipment: string; notes: string; restSeconds: number;
  durationSeconds?: number; mediaUrl?: string; targets?: TargetMetric[]; equipmentItems?: string[];
  sets: TrainingSet[];
}
export type TrainingBlock =
  | { id: string; kind: "exercise"; exercise: TrainingExercise }
  | { id: string; kind: "superset"; title: string; rounds: number; exercises: TrainingExercise[] };
export interface TrainingSection { id: string; title: string; blocks: TrainingBlock[] }
export interface TrainingProgram { id: string; title: string; notes: string; sections: TrainingSection[] }
export interface WeeklyScheduleAssignment { weekday: number; programId: string | null }
export interface TrainingCourse {
  revision?: number; id: string; title: string; traineeId: string; status: "Draft" | "Active" | "Upcoming" | "Completed";
  goal: string; description: string; startDate: string; durationWeeks: number; progress: number;
  programs: TrainingProgram[]; milestones: { id: string; title: string; week: number }[];
  weeklySchedule?: WeeklyScheduleAssignment[];
}
export interface LoggedSet {
  key: string; exerciseId: string; exerciseTitle: string; setNumber: number;
  planned: { reps: number; weight: number; unit: "kg" | "lb"; targets?: TargetMetric[] };
  actual: { reps: number | null; weight: number | null; unit: "kg" | "lb"; rpe: number | null };
  completed: boolean;
}
export interface WorkoutLog {
  id: string; courseId: string; programId: string; date: string; durationMinutes: number | null;
  bodyWeightKg: number | null; notes: string; sets: LoggedSet[]; updatedAt: string;
}
export const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
export const makeExercise = (): TrainingExercise => ({
  id: uid(), title: "New exercise", equipment: "", notes: "", restSeconds: 60,
  sets: [{ id: uid(), reps: 10, weight: 0, unit: "kg" }]
});
export const makeProgram = (index: number): TrainingProgram => ({
  id: uid(), title: `Day ${index + 1}`, notes: "",
  sections: [{ id: uid(), title: "Main workout", blocks: [] }]
});
export const flattenExercises = (program: TrainingProgram) =>
  program.sections.flatMap(section => section.blocks.flatMap(block =>
    block.kind === "exercise" ? [block.exercise] : block.exercises
  ));
export const plannedLogSets = (program: TrainingProgram): LoggedSet[] =>
  program.sections.flatMap(section => section.blocks.flatMap(block =>
    (block.kind === "exercise" ? [block.exercise] : block.exercises).flatMap(exercise => {
      const sets = block.kind === "superset"
        ? Array.from({ length: block.rounds }, (_, i) => ({ ...exercise.sets[0], id: `round-${i + 1}` }))
        : exercise.sets;
      return sets.map((set, index) => ({
        key: `${exercise.id}:${set.id}`, exerciseId: exercise.id, exerciseTitle: exercise.title,
        setNumber: index + 1, planned: { reps: set.reps, weight: set.weight, unit: set.unit, targets: set.targets ?? exercise.targets },
        actual: { reps: null, weight: null, unit: set.unit, rpe: null }, completed: false
      }));
    })
  ));
