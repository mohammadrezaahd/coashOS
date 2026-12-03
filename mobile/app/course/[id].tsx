import { useCallback, useState } from "react";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Alert, Pressable, Text, View } from "react-native";
import { Action, Card, Field, Heading, Muted, Screen, SectionTitle, palette } from "@/components/ui";
import type { Course } from "@/domain/types";
import { courseRepository, logRepository } from "@/storage/repositories";
import type { WorkoutLog } from "@/domain/types";
const days=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
export default function CourseDetailsScreen(){
 const {id}=useLocalSearchParams<{id:string}>();const [course,setCourse]=useState<Course|null>(null);const [logs,setLogs]=useState<WorkoutLog[]>([]);
 const refresh=useCallback(()=>{courseRepository.get(id).then(setCourse);logRepository.forCourse(id).then(setLogs);},[id]);
 useFocusEffect(useCallback(()=>{refresh();},[refresh]));
 if(!course)return <Screen><Muted>Loading training plan…</Muted></Screen>;
 const assign=(weekday:number)=>{const current=course.weeklySchedule.find(x=>x.weekday===weekday)?.programId??null;const options=[null,...course.programs.map(p=>p.id)];const value=options[(options.indexOf(current)+1)%options.length];const next={...course,weeklySchedule:course.weeklySchedule.map(x=>x.weekday===weekday?{...x,programId:value}:x)};setCourse(next);courseRepository.save(next);};
 return <Screen><Heading title={course.title} subtitle={course.goal||"Training plan"} right={<Action title="Back" secondary onPress={()=>router.back()}/>} />
  <Action title="Edit course builder" secondary onPress={()=>router.push(`/course/new?id=${course.id}`)}/>
  <Card><Text style={{color:palette.text,fontSize:18,fontWeight:"800"}}>{course.durationValue} {course.durationUnit.toLowerCase()}s</Text><Muted>Started {course.startDate} · {course.status}</Muted>{course.description?<Muted>{course.description}</Muted>:null}<Muted>{logs.length} sessions logged</Muted></Card>
  <SectionTitle>Training days</SectionTitle>
  {course.programs.map((program,index)=><Card key={program.id}><Text style={{color:palette.primary,fontWeight:"800"}}>DAY {index+1}</Text><Text style={{color:palette.text,fontSize:18,fontWeight:"800"}}>{program.title}</Text>{program.notes?<Muted>{program.notes}</Muted>:null}
    {program.sections.map(section=><View key={section.id} style={{gap:7}}><Text style={{color:palette.text,fontWeight:"700"}}>{section.title}</Text>{section.blocks.map(block=><View key={block.id} style={{paddingLeft:8}}>{block.kind==="exercise"?<Text style={{color:palette.muted}}>• {block.exercise.title} · {block.exercise.sets.length} sets</Text>:<><Text style={{color:palette.muted}}>↳ {block.title} · {block.rounds} rounds</Text>{block.exercises.map(ex=><Text key={ex.id} style={{color:palette.muted}}>  • {ex.title}</Text>)}</>}</View>)}</View>)}
    <Action title="Start / edit workout log" onPress={()=>router.push(`/workout/${course.id}/${program.id}`)}/>
  </Card>)}
  <Card><SectionTitle>Weekly schedule</SectionTitle><Muted>Tap each day to cycle its assigned program.</Muted>{days.map((day,index)=>{const id=course.weeklySchedule.find(x=>x.weekday===index)?.programId;const title=course.programs.find(p=>p.id===id)?.title??"Rest day";return <Pressable key={day} onPress={()=>assign(index)} style={{flexDirection:"row",justifyContent:"space-between",paddingVertical:11,borderBottomWidth:1,borderBottomColor:palette.border}}><Text style={{color:palette.text,fontWeight:"700"}}>{day}</Text><Text style={{color:id?palette.primary:palette.muted}}>{title}  ›</Text></Pressable>;})}</Card>
  <SectionTitle>Milestone check-ins</SectionTitle>{course.milestones.map(m=><Card key={m.id}><Text style={{color:palette.text,fontWeight:"700"}}>{m.title}</Text><Muted>{m.offset} {m.unit.toLowerCase()} · self-review</Muted><Field label="Progress notes" value={m.reviewNotes??""} onChangeText={value=>{const next={...course,milestones:course.milestones.map(item=>item.id===m.id?{...item,reviewNotes:value}:item)};setCourse(next);courseRepository.save(next);}} multiline/><Text style={{color:palette.muted,fontSize:12}}>{m.completedAt?"Check-in saved":"Notes are saved on this device as you type."}</Text></Card>)}
  <Action title="Delete plan" secondary onPress={()=>Alert.alert("Delete training plan?","This will also remove its workout logs.",[{text:"Cancel",style:"cancel"},{text:"Delete",style:"destructive",onPress:async()=>{await courseRepository.remove(course.id);router.replace("/(tabs)/courses");}}])}/>
 </Screen>;
}