import { useCallback, useState } from "react";
import { useFocusEffect, router } from "expo-router";
import { Text, View } from "react-native";
import { Action, Card, Heading, Muted, Screen, SectionTitle, palette } from "@/components/ui";
import { courseRepository, logRepository } from "@/storage/repositories";
import type { Course, WorkoutLog } from "@/domain/types";
export default function HomeScreen() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const refresh = useCallback(() => { courseRepository.all().then(setCourses); logRepository.all().then(setLogs); }, []);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  const active = courses.filter(c => c.status === "Active");
  return <Screen>
    <Heading title="coachOS" subtitle="Your training, organized." />
    <Card style={{ backgroundColor: palette.surfaceAlt }}>
      <Muted>YOUR TRAINING OVERVIEW</Muted>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <View><Text style={{ color: palette.text, fontSize: 28, fontWeight: "800" }}>{active.length}</Text><Muted>Active plans</Muted></View>
        <View><Text style={{ color: palette.text, fontSize: 28, fontWeight: "800" }}>{logs.length}</Text><Muted>Sessions logged</Muted></View>
        <View><Text style={{ color: palette.text, fontSize: 28, fontWeight: "800" }}>{logs.reduce((n,l)=>n+l.sets.filter(s=>s.completed).length,0)}</Text><Muted>Sets done</Muted></View>
      </View>
    </Card>
    <Action title="+  Build a training plan" onPress={() => router.push("/course/new")} />
    <SectionTitle>Active plans</SectionTitle>
    {active.length === 0 ? <Card><Text style={{ color: palette.text, fontWeight: "700" }}>No training plan yet</Text><Muted>Create your first plan. It will be saved locally and available offline.</Muted></Card> : active.map(course => <Card key={course.id}>
      <Text style={{ color: palette.text, fontSize: 18, fontWeight: "800" }}>{course.title}</Text>
      <Muted>{course.goal || "Goal not set"} · {course.durationValue} {course.durationUnit.toLowerCase()}s</Muted>
      <Muted>{course.programs.length} training days · {course.milestones.length} milestones</Muted>
      <Action title="Open plan" secondary onPress={() => router.push(`/course/${course.id}`)} />
    </Card>)}
    <SectionTitle>Recent sessions</SectionTitle>
    {logs.slice(0,3).map(log => <Card key={log.id}><Text style={{ color: palette.text, fontWeight: "700" }}>{log.date}</Text><Muted>{log.sets.filter(s=>s.completed).length} completed sets</Muted></Card>)}
    {logs.length === 0 ? <Muted>Your completed sessions will appear here.</Muted> : null}
  </Screen>;
}