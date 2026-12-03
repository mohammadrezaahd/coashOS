import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Text, View } from "react-native";
import { Card, Heading, Muted, Screen, palette } from "@/components/ui";
import { courseRepository, logRepository } from "@/storage/repositories";
import type { Course, WorkoutLog } from "@/domain/types";
const days=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
export default function CalendarScreen() {
  const [courses,setCourses]=useState<Course[]>([]); const [logs,setLogs]=useState<WorkoutLog[]>([]);
  useFocusEffect(useCallback(()=>{courseRepository.all().then(setCourses);logRepository.all().then(setLogs);},[]));
  const today=new Date(); const start=new Date(today); start.setDate(today.getDate()-today.getDay());
  const dates=Array.from({length:7},(_,i)=>{const d=new Date(start);d.setDate(start.getDate()+i);return d;});
  return <Screen><Heading title="This week" subtitle="Your weekly schedule and completed training." />
    {dates.map(date=>{const key=date.toISOString().slice(0,10);const weekday=date.getDay();const assigned=courses.flatMap(course=>course.weeklySchedule.filter(x=>x.weekday===weekday&&x.programId).map(x=>({course,program:course.programs.find(p=>p.id===x.programId)}))).filter(x=>x.program);const done=logs.some(l=>l.date===key);
      return <Card key={key} style={date.toDateString()===today.toDateString()?{borderColor:palette.primary}:undefined}>
        <View style={{flexDirection:"row",justifyContent:"space-between"}}><Text style={{color:palette.text,fontWeight:"800"}}>{days[weekday]} · {date.getDate()}</Text><Muted>{done?"Logged":assigned.length?"Scheduled":"Rest day"}</Muted></View>
        {assigned.length?assigned.map(x=><Text key={x.course.id+x.program!.id} style={{color:palette.text}}>{x.program!.title} · {x.course.title}</Text>):<Muted>{done?"Session recorded":"Recovery / no workout planned"}</Muted>}
      </Card>;
    })}
  </Screen>;
}