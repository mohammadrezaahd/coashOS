import type { Course, Exercise, Program, Section, TrainingSet } from "./types";
import { todayLocal } from "./date";
export const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
export function newSet(order = 1): TrainingSet { return { id: uid(), reps: 10, weight: 20, unit: "kg" }; }
export function newExercise(title = "New exercise"): Exercise {
  return { id: uid(), title, equipment: "", notes: "", restSeconds: 90, fieldSelection: { reps: true, weight: true, description: false, equipment: false, duration: false }, sets: [newSet()] };
}
export function newSection(order = 1): Section { return { id: uid(), title: `Section ${order}`, notes: "", blocks: [{ id: uid(), kind: "exercise", exercise: newExercise() }] }; }
export function newProgram(order = 1): Program { return { id: uid(), title: `Day ${order}`, notes: "", sections: [newSection()] }; }
export function newCourse(): Course {
  const program = newProgram();
  return { id: uid(), title: "", goal: "", description: "", startDate: todayLocal(), durationWeeks: 8, durationValue: 8, durationUnit: "WEEK", status: "Active", programs: [program], milestones: [{ id: uid(), title: "Week 4 check-in", week: 4, offset: 4, unit: "WEEK" }, { id: uid(), title: "Week 8 check-in", week: 8, offset: 8, unit: "WEEK" }], weeklySchedule: Array.from({ length: 7 }, (_, weekday) => ({ weekday, programId: null })) };
}