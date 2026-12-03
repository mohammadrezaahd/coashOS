import type { LoggedSet, Program, WorkoutLog } from "./types";
export function buildPlannedSets(program: Program): LoggedSet[] {
  const result: LoggedSet[] = [];
  for (const section of program.sections) for (const block of section.blocks) {
    const exercises = block.kind === "exercise" ? [block.exercise] : block.exercises;
    for (const exercise of exercises) {
      const source = block.kind === "exercise" ? exercise.sets : Array.from({ length: block.rounds }, (_, i) => ({ ...exercise.sets[0], id: `round-${i + 1}` }));
      source.forEach((set, index) => {
        const targets = exercise.targets ?? set.targets ?? [];
        result.push({ key: `${exercise.id}:${set.id}`, exerciseId: exercise.id, title: exercise.title, setNumber: index + 1,
          planned: { reps: set.reps, weight: set.weight, unit: set.unit, restSeconds: exercise.restSeconds, durationSeconds: exercise.durationSeconds, targets },
          actual: { reps: null, weight: null, unit: set.unit, restSeconds: null, durationSeconds: null, targets: targets.map(target => ({ ...target, value: null })) }, completed: false });
      });
    }
  }
  return result;
}
export function weekdayIndex(date: string): number { return new Date(`${date}T12:00:00Z`).getUTCDay(); }
export function checklistStatus(sets: Pick<LoggedSet, "completed">[]): WorkoutLog["checklistStatus"] {
  if (sets.length > 0 && sets.every(set => set.completed)) return "completed";
  if (sets.some(set => set.completed)) return "in-progress";
  return "not-started";
}
export function comparePerformance(previous: number | null, current: number | null, metric: "load" | "reps" | "rpe") {
  if (previous === null || current === null) return "unavailable" as const;
  if (previous === current) return "unchanged" as const;
  if (metric === "rpe") return current < previous ? "improved" as const : "regressed" as const;
  return current > previous ? "improved" as const : "regressed" as const;
}