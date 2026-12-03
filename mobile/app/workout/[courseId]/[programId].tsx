import { useCallback, useMemo, useState } from "react";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Alert, Pressable, Text, View } from "react-native";
import { Action, Card, Field, Heading, Label, Muted, Screen, SectionTitle, palette } from "@/components/ui";
import type { Course, Exercise, LoggedSet, Program, WorkoutLog } from "@/domain/types";
import { courseRepository, logRepository } from "@/storage/repositories";
import { uid } from "@/domain/factories";
function planned(program:Program):LoggedSet[]{
 const result:LoggedSet[]=[];
 for(const section of program.sections)for(const block of section.blocks){
  const exercises=block.kind==="exercise"?[block.exercise]:block.exercises;
  for(const exercise of exercises){const source=block.kind==="exercise"?exercise.sets:Array.from({length:block.rounds},(_,i)=>({...exercise.sets[0],id:`round-${i+1}`}));
   source.forEach((set,index)=>{const targets=exercise.targets??set.targets??[];result.push({key:`${exercise.id}:${set.id}`,exerciseId:exercise.id,title:exercise.title,setNumber:index+1,planned:{reps:set.reps,weight:set.weight,unit:set.unit,restSeconds:exercise.restSeconds,durationSeconds:exercise.durationSeconds,targets},actual:{reps:null,weight:null,unit:set.unit,restSeconds:null,durationSeconds:null,targets:targets.map(t=>({...t,value:null}))},completed:false});});
  }
 }
 return result;
}
export default function WorkoutScreen(){
 const {courseId,programId}=useLocalSearchParams<{courseId:string;programId:string}>();
 const [course,setCourse]=useState<Course|null>(null);const [program,setProgram]=useState<Program|null>(null);const [logs,setLogs]=useState<WorkoutLog[]>([]);
 const [date,setDate]=useState(new Date().toISOString().slice(0,10));const [sets,setSets]=useState<LoggedSet[]>([]);
 const [weight,setWeight]=useState("");const [minutes,setMinutes]=useState("");const [notes,setNotes]=useState("");
 const refresh=useCallback(async()=>{const c=await courseRepository.get(courseId);setCourse(c);const p=c?.programs.find(x=>x.id===programId)??null;setProgram(p);const all=await logRepository.forCourse(courseId);setLogs(all);const old=all.find(x=>x.programId===programId&&x.date===date);setSets(old?.sets??(p?planned(p):[]));setWeight(old?.weightKg?.toString()??"");setMinutes(old?.durationMinutes?.toString()??"");setNotes(old?.notes??"");},[courseId,programId,date]);
 useFocusEffect(useCallback(()=>{refresh();},[refresh]));
 const update=(index:number,patch:Partial<LoggedSet>)=>setSets(old=>old.map((s,i)=>i===index?{...s,...patch}:s));
 const existing=logs.find(x=>x.programId===programId&&x.date===date);
 const completed=sets.filter(s=>s.completed).length;
 const save=async()=>{if(!course||!program)return;const log:WorkoutLog={id:existing?.id??uid(),courseId,programId,date,weightKg:weight===""?null:Number(weight),durationMinutes:minutes===""?null:Number(minutes),notes,checklistStatus:sets.every(s=>s.completed)?"completed":completed?"in-progress":"not-started",sets,updatedAt:new Date().toISOString()};try{await logRepository.save(log);Alert.alert("Saved offline","Your workout log is stored on this device.");router.back();}catch(e){Alert.alert("Save failed",e instanceof Error?e.message:"Try again.");}};
 if(!course||!program)return <Screen><Muted>Loading workout…</Muted></Screen>;
 return <Screen><Heading title={program.title} subtitle={course.title}/><Card><Field label="Workout date (YYYY-MM-DD)" value={date} onChangeText={setDate}/><Muted>Choose a previous date to create or update that session's log.</Muted></Card>
 <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}><SectionTitle>Workout sets</SectionTitle><Text style={{color:palette.primary,fontWeight:"800"}}>{completed}/{sets.length} done</Text></View>
 {sets.map((s,index)=><Card key={s.key}>
  <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}><View style={{flex:1}}><Text style={{color:palette.text,fontWeight:"800",fontSize:16}}>{s.title}</Text><Muted>Set {s.setNumber}</Muted></View><Pressable onPress={()=>update(index,{completed:!s.completed})} style={{padding:9,borderRadius:9,backgroundColor:s.completed?palette.primarySoft:palette.surfaceAlt}}><Text style={{color:s.completed?palette.success:palette.muted,fontWeight:"800"}}>{s.completed?"✓ Done":"Mark done"}</Text></Pressable></View>
  <Muted>Target: {s.planned.reps} reps × {s.planned.weight} {s.planned.unit} · {s.planned.restSeconds}s rest{s.planned.durationSeconds? ` · ${s.planned.durationSeconds}s work`:""}</Muted>
  <View style={{flexDirection:"row",gap:8}}><View style={{flex:1}}><Field label="Actual reps" value={s.actual.reps?.toString()??""} keyboardType="numeric" onChangeText={v=>update(index,{actual:{...s.actual,reps:v===""?null:Number(v)}})}/></View><View style={{flex:1}}><Field label={`Actual load (${s.actual.unit})`} value={s.actual.weight?.toString()??""} keyboardType="decimal-pad" onChangeText={v=>update(index,{actual:{...s.actual,weight:v===""?null:Number(v)}})}/></View></View>
  <View style={{flexDirection:"row",gap:8}}><View style={{flex:1}}><Field label="Work (sec)" value={s.actual.durationSeconds?.toString()??""} keyboardType="numeric" onChangeText={v=>update(index,{actual:{...s.actual,durationSeconds:v===""?null:Number(v)}})}/></View><View style={{flex:1}}><Field label="Rest (sec)" value={s.actual.restSeconds?.toString()??""} keyboardType="numeric" onChangeText={v=>update(index,{actual:{...s.actual,restSeconds:v===""?null:Number(v)}})}/></View></View>
  {s.planned.targets?.map(target=>{const value=s.actual.targets?.find(t=>t.key===target.key)?.value??null;return <Field key={target.key} label={`Actual ${target.key} · target ${target.value} ${target.unit}`} value={value?.toString()??""} keyboardType="decimal-pad" onChangeText={v=>update(index,{actual:{...s.actual,targets:s.planned.targets!.map(t=>({...t,value:t.key===target.key?(v===""?null:Number(v)):(s.actual.targets?.find(x=>x.key===t.key)?.value??null)}))}})}/>;})}
 </Card>)}
 <Card><SectionTitle>Session check-in</SectionTitle><Field label="Body weight (kg, optional)" value={weight} onChangeText={setWeight} keyboardType="decimal-pad"/><Field label="Session duration (minutes)" value={minutes} onChangeText={setMinutes} keyboardType="numeric"/><Field label="Notes / substitutions / RPE" value={notes} onChangeText={setNotes} multiline/></Card>
 <Action title={existing?"Update daily log":"Save workout log"} onPress={save}/>
 </Screen>;
}