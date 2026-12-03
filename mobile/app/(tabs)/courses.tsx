import { useCallback, useState } from "react";
import { useFocusEffect, router } from "expo-router";
import { Text } from "react-native";
import { Action, Card, Heading, Muted, Screen, palette } from "@/components/ui";
import { courseRepository } from "@/storage/repositories";
import type { Course } from "@/domain/types";
export default function CoursesScreen() {
  const [courses,setCourses]=useState<Course[]>([]);
  useFocusEffect(useCallback(()=>{courseRepository.all().then(setCourses);},[]));
  return <Screen><Heading title="Training plans" subtitle="Create and manage your programs." right={<Action title="＋ New" onPress={()=>router.push("/course/new")} />} />
    {courses.length===0 ? <Card><Text style={{color:palette.text,fontWeight:"700"}}>Your library is empty</Text><Muted>Build a course with days, sections, exercises, supersets and milestones.</Muted><Action title="Create first plan" onPress={()=>router.push("/course/new")} /></Card> : courses.map(c=><Card key={c.id}>
      <Text style={{color:palette.text,fontSize:18,fontWeight:"800"}}>{c.title}</Text><Muted>{c.goal || "No goal added"}</Muted><Muted>{c.programs.length} days · {c.durationValue} {c.durationUnit.toLowerCase()}s · {c.status}</Muted>
      <Action title="Manage plan" secondary onPress={()=>router.push(`/course/${c.id}`)} />
    </Card>)}
  </Screen>;
}