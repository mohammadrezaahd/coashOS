import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { Action, Card, Heading, Muted, Screen, palette } from "@/components/ui";
import { courseRepository, logRepository } from "@/storage/repositories";
import type { Course, WorkoutLog } from "@/domain/types";
import { localDateString } from "@/domain/date";
const days=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
export default function CalendarScreen() {
  const [courses,setCourses]=useState<Course[]>([]);
  const [logs,setLogs]=useState<WorkoutLog[]>([]);
  const [weekOffset,setWeekOffset]=useState(0);
  useFocusEffect(useCallback(()=>{courseRepository.all().then(setCourses);logRepository.all().then(setLogs);},[]));
  const today=new Date(); const start=new Date(today); start.setHours(12,0,0,0); start.setDate(today.getDate()-today.getDay()+weekOffset*7);
  const dates=Array.from({length:7},(_,i)=>{const d=new Date(start);d.setDate(start.getDate()+i);return d;});
  const label=dates[0].toLocaleDateString(undefined,{month:"short",day:"numeric"})+" – "+dates[6].toLocaleDateString(undefined,{month:"short",day:"numeric"});
  return <Screen><Heading title="Training calendar" subtitle="Your weekly schedule and daily workout logs." />
    <View style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between"}}><Action title="‹ Previous" secondary onPress={()=>setWeekOffset(x=>x-1)}/><Text style={{color:palette.text,fontWeight:"800"}}>{label}</Text><Action title="Next ›" secondary onPress={()=>setWeekOffset(x=>x+1)}/></View>
    {dates.map(date=>{const key=localDateString(date);const weekday=date.getDay();const assigned=courses.flatMap(course=>course.weeklySchedule.filter(x=>x.weekday===weekday&&x.programId).map(x=>({course,program:course.programs.find(p=>p.id===x.programId)}))).filter(x=>x.program);const dayLogs=logs.filter(l=>l.date===key);
      return <Card key={key} style={date.toDateString()===today.toDateString()?{borderColor:palette.primary}:undefined}>
        <View style={{flexDirection:"row",justifyContent:"space-between"}}><Text style={{color:palette.text,fontWeight:"800"}}>{days[weekday]} · {date.toLocaleDateString(undefined,{month:"short",day:"numeric"})}</Text><Muted>{dayLogs.length?"Logged":assigned.length?"Scheduled":"Rest day"}</Muted></View>
        {assigned.length?assigned.map(x=>{const log=dayLogs.find(l=>l.courseId===x.course.id&&l.programId===x.program!.id);return <Pressable key={x.course.id+x.program!.id} onPress={()=>router.push(`/workout/${x.course.id}/${x.program!.id}`)} style={{paddingTop:10,gap:3}}><Text style={{color:palette.text,fontWeight:"700"}}>{x.program!.title}</Text><Muted>{x.course.title} · {log?log.sets.filter(s=>s.completed).length+" sets completed":"Tap to log workout"}</Muted></Pressable>;}):<Muted>{dayLogs.length?"Session recorded":"Recovery / no workout planned"}</Muted>}
        {dayLogs.filter(log=>!assigned.some(x=>x.course.id===log.courseId&&x.program!.id===log.programId)).map(log=><Muted key={log.id}>Additional log · {log.sets.filter(s=>s.completed).length} sets completed</Muted>)}
      </Card>;
    })}
  </Screen>;
}