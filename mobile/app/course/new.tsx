import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Alert, Pressable, Text, View } from "react-native";
import { Action, Card, Field, Heading, Label, Muted, Screen, SectionTitle, palette } from "@/components/ui";
import { newCourse, newExercise, newProgram, newSection, newSet, uid } from "@/domain/factories";
import type { Course, Exercise, MetricKey, MetricUnit, Program, Section, TargetMetric } from "@/domain/types";
import { courseRepository } from "@/storage/repositories";
const week=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
function move<T>(items:T[],index:number,delta:number){const target=index+delta;if(target<0||target>=items.length)return items;const next=[...items];[next[index],next[target]]=[next[target],next[index]];return next;}
export default function NewCourseScreen(){
 const { id } = useLocalSearchParams<{ id?: string }>();
 const [course,setCourse]=useState<Course>(newCourse()); const [saving,setSaving]=useState(false);
 useEffect(()=>{ if(id) courseRepository.get(id).then(saved=>{if(saved)setCourse(saved);}); },[id]);
 const patch=(value:Partial<Course>)=>setCourse(c=>({...c,...value}));
 const updateProgram=(id:string,fn:(p:Program)=>Program)=>patch({programs:course.programs.map(p=>p.id===id?fn(p):p)});
 const updateSection=(pid:string,sid:string,fn:(s:Section)=>Section)=>updateProgram(pid,p=>({...p,sections:p.sections.map(s=>s.id===sid?fn(s):s)}));
 const updateExercise=(pid:string,sid:string,bid:string,exerciseId:string,fn:(e:Exercise)=>Exercise)=>updateSection(pid,sid,s=>({...s,blocks:s.blocks.map(b=>b.id!==bid?b:b.kind==="exercise"?{...b,exercise:fn(b.exercise)}:{...b,exercises:b.exercises.map(e=>e.id===exerciseId?fn(e):e)})}));
 const addExercise=(pid:string,sid:string)=>updateSection(pid,sid,s=>({...s,blocks:[...s.blocks,{id:uid(),kind:"exercise",exercise:newExercise()}]}));
 const addGroup=(pid:string,sid:string)=>updateSection(pid,sid,s=>({...s,blocks:[...s.blocks,{id:uid(),kind:"superset",title:"Superset",rounds:3,exercises:[newExercise("Exercise A"),newExercise("Exercise B")]}]}));
 const save=async()=>{if(!course.title.trim()){Alert.alert("Course title required","Add a name before saving.");return;}if(!course.programs.length){Alert.alert("Add a training day","A course needs at least one program.");return;}
 if(course.programs.some(p=>!p.sections.length)){Alert.alert("Add a section","Each training day needs at least one section.");return;}
 if(course.programs.some(p=>p.sections.some(s=>s.blocks.some(b=>b.kind==="exercise"?!b.exercise.title.trim()||!b.exercise.sets.length:b.exercises.length<2||b.exercises.some(e=>!e.title.trim()||!e.sets.length))))){Alert.alert("Review your exercises","Every exercise needs a name and at least one set. Supersets need at least two exercises.");return;}
 setSaving(true);try{await courseRepository.save(course);router.replace(`/course/${course.id}`);}catch(e){Alert.alert("Could not save",e instanceof Error?e.message:"Try again.");}finally{setSaving(false);}};
 return <Screen>
  <Heading title="Build a plan" subtitle="Create your course and its training days." right={<Action title="Cancel" secondary onPress={()=>router.back()}/>} />
  <Card><Field label="Course title" value={course.title} onChangeText={v=>patch({title:v})} placeholder="e.g. Strength foundation" />
   <Field label="Primary goal" value={course.goal} onChangeText={v=>patch({goal:v})} placeholder="Strength, conditioning, mobility…" />
   <Field label="Description" value={course.description} onChangeText={v=>patch({description:v})} multiline />
   <Field label={`Course duration (${course.durationUnit.toLowerCase()}s)`} value={String(course.durationValue)} onChangeText={v=>{const value=Math.max(1,Number(v)||1);patch({durationValue:value,durationWeeks:Math.max(1,Math.ceil(course.durationUnit==="DAY"?value/7:course.durationUnit==="MONTH"?value*4.345:value))});}} keyboardType="numeric" />
   <View style={{flexDirection:"row",gap:6}}>{(["DAY","WEEK","MONTH"] as const).map(unit=><View key={unit} style={{flex:1}}><Action title={unit} secondary={course.durationUnit!==unit} onPress={()=>patch({durationUnit:unit,durationWeeks:Math.max(1,Math.ceil(course.durationValue===(0)?1:unit==="DAY"?course.durationValue/7:unit==="MONTH"?course.durationValue*4.345:course.durationValue))})}/></View>)}</View>
   <Field label="Start date (YYYY-MM-DD)" value={course.startDate} onChangeText={v=>patch({startDate:v})} />
  </Card>
  <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}><SectionTitle>Training days</SectionTitle><Action title="+ Add day" secondary onPress={()=>patch({programs:[...course.programs,newProgram(course.programs.length+1)]})}/></View>
  {course.programs.map((program,pi)=><Card key={program.id}>
   <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}><Text style={{color:palette.primary,fontWeight:"800"}}>DAY {pi+1}</Text><View style={{flexDirection:"row",gap:6}}><Action title="↑" secondary onPress={()=>patch({programs:move(course.programs,pi,-1)})}/><Action title="↓" secondary onPress={()=>patch({programs:move(course.programs,pi,1)})}/><Action title="×" secondary onPress={()=>patch({programs:course.programs.filter(p=>p.id!==program.id)})}/></View></View>
   <Field label="Day / program name" value={program.title} onChangeText={v=>updateProgram(program.id,p=>({...p,title:v}))}/>
   <Field label="Day notes" value={program.notes} onChangeText={v=>updateProgram(program.id,p=>({...p,notes:v}))} multiline/>
   {program.sections.map((section,si)=><View key={section.id} style={{gap:10,padding:12,borderRadius:12,backgroundColor:palette.surfaceAlt}}>
    <View style={{flexDirection:"row",justifyContent:"space-between"}}><Label>SECTION {si+1}</Label><View style={{flexDirection:"row",gap:6}}><Action title="↑" secondary onPress={()=>updateProgram(program.id,p=>({...p,sections:move(p.sections,si,-1)}))}/><Action title="↓" secondary onPress={()=>updateProgram(program.id,p=>({...p,sections:move(p.sections,si,1)}))}/><Action title="×" secondary onPress={()=>updateProgram(program.id,p=>({...p,sections:p.sections.filter(s=>s.id!==section.id)}))}/></View></View>
    <Field label="Section title" value={section.title} onChangeText={v=>updateSection(program.id,section.id,s=>({...s,title:v}))}/>
    <Field label="Section notes" value={section.notes} onChangeText={v=>updateSection(program.id,section.id,s=>({...s,notes:v}))}/>
    {section.blocks.map((block,bi)=><View key={block.id} style={{padding:10,borderWidth:1,borderColor:palette.border,borderRadius:10,gap:9}}>
      <View style={{flexDirection:"row",justifyContent:"space-between"}}><Label>{block.kind==="exercise"?"EXERCISE":"SUPERSET"}</Label><View style={{flexDirection:"row",gap:6}}><Action title="↑" secondary onPress={()=>updateSection(program.id,section.id,s=>({...s,blocks:move(s.blocks,bi,-1)}))}/><Action title="↓" secondary onPress={()=>updateSection(program.id,section.id,s=>({...s,blocks:move(s.blocks,bi,1)}))}/><Action title="×" secondary onPress={()=>updateSection(program.id,section.id,s=>({...s,blocks:s.blocks.filter(b=>b.id!==block.id)}))}/></View></View>
      {block.kind==="exercise"?<ExerciseEditor exercise={block.exercise} onChange={e=>updateExercise(program.id,section.id,block.id,e.id,()=>e)} />:<>
       <Field label="Superset name" value={block.title} onChangeText={v=>updateSection(program.id,section.id,s=>({...s,blocks:s.blocks.map(b=>b.id===block.id&&b.kind==="superset"?{...b,title:v}:b)}))}/>
       <Field label="Rounds" value={String(block.rounds)} keyboardType="numeric" onChangeText={v=>updateSection(program.id,section.id,s=>({...s,blocks:s.blocks.map(b=>b.id===block.id&&b.kind==="superset"?{...b,rounds:Math.max(1,Number(v)||1)}:b)}))}/>
       {block.exercises.map(ex=><View key={ex.id} style={{gap:8,padding:8,borderRadius:8,backgroundColor:palette.surface}}><ExerciseEditor exercise={ex} onChange={e=>updateExercise(program.id,section.id,block.id,e.id,()=>e)}/><Action title="Remove exercise" secondary disabled={block.exercises.length<=2} onPress={()=>updateSection(program.id,section.id,s=>({...s,blocks:s.blocks.map(b=>b.id===block.id&&b.kind==="superset"?{...b,exercises:b.exercises.filter(x=>x.id!==ex.id)}:b)}))}/></View>)}
       <Action title="+ Add exercise to superset" secondary onPress={()=>updateSection(program.id,section.id,s=>({...s,blocks:s.blocks.map(b=>b.id===block.id&&b.kind==="superset"?{...b,exercises:[...b.exercises,newExercise()]}:b)}))}/>
      </>}
    </View>)}
    <View style={{flexDirection:"row",gap:8}}><View style={{flex:1}}><Action title="+ Exercise" secondary onPress={()=>addExercise(program.id,section.id)}/></View><View style={{flex:1}}><Action title="+ Superset" secondary onPress={()=>addGroup(program.id,section.id)}/></View></View>
   </View>)}
   <Action title="+ Add section" secondary onPress={()=>updateProgram(program.id,p=>({...p,sections:[...p.sections,newSection(p.sections.length+1)]}))}/>
  </Card>)}
  <Card><SectionTitle>Weekly schedule</SectionTitle><Muted>Tap a day to cycle through your training days, or leave it as a rest day.</Muted>
   {week.map((day,index)=>{const assigned=course.weeklySchedule.find(x=>x.weekday===index)?.programId??null;const current=course.programs.find(p=>p.id===assigned);const next=()=>{const ids=[null,...course.programs.map(p=>p.id)];const i=ids.indexOf(assigned);const value=ids[(i+1)%ids.length];patch({weeklySchedule:course.weeklySchedule.map(x=>x.weekday===index?{...x,programId:value}:x)});};return <Pressable key={day} onPress={next} style={{flexDirection:"row",justifyContent:"space-between",paddingVertical:10,borderBottomWidth:1,borderBottomColor:palette.border}}><Text style={{color:palette.text,fontWeight:"700"}}>{day}</Text><Text style={{color:current?palette.primary:palette.muted}}>{current?.title??"Rest day"}  · tap to change</Text></Pressable>;})}
  </Card>
  <Card><SectionTitle>Milestones</SectionTitle>{course.milestones.map(m=><View key={m.id} style={{flexDirection:"row",gap:8,alignItems:"center"}}><View style={{flex:1}}><Field label="Milestone title" value={m.title} onChangeText={v=>patch({milestones:course.milestones.map(x=>x.id===m.id?{...x,title:v}:x)})}/></View><View style={{width:75}}><Field label="Offset" value={String(m.offset)} keyboardType="numeric" onChangeText={v=>{const offset=Math.max(1,Number(v)||1);patch({milestones:course.milestones.map(x=>x.id===m.id?{...x,offset,week:Math.max(1,Math.ceil(x.unit==="DAY"?offset/7:x.unit==="MONTH"?offset*4.345:offset)}:x)})}}/></View>
   <View style={{width:82}}><Label>Unit</Label><View style={{flexDirection:"row",gap:2}}>{(["DAY","WEEK","MONTH"] as const).map(unit=><Pressable key={unit} onPress={()=>patch({milestones:course.milestones.map(x=>x.id===m.id?{...x,unit,week:Math.max(1,Math.ceil(unit==="DAY"?x.offset/7:unit==="MONTH"?x.offset*4.345:x.offset)}:x)})} style={{padding:5,backgroundColor:m.unit===unit?palette.primarySoft:palette.surfaceAlt,borderRadius:6}}><Text style={{fontSize:9,color:m.unit===unit?palette.primary:palette.muted}}>{unit[0]}</Text></Pressable>)}</View></View><Action title="×" secondary onPress={()=>patch({milestones:course.milestones.filter(x=>x.id!==m.id)})}/></View>)}<Action title="+ Add milestone" secondary onPress={()=>patch({milestones:[...course.milestones,{id:uid(),title:"Progress check",week:course.durationWeeks,offset:course.durationValue,unit:course.durationUnit}]})}/></Card>
  <Action title={saving?"Saving…":"Save training plan"} disabled={saving} onPress={save}/>
 </Screen>;
}
const metricOptions:{key:MetricKey;unit:MetricUnit}[]=[
 {key:"repetitions",unit:"count"},{key:"external-load",unit:"kg"},{key:"step-count",unit:"steps"},
 {key:"duration",unit:"seconds"},{key:"distance",unit:"meters"},{key:"rpe",unit:"score"}
];
function ExerciseEditor({exercise,onChange}:{exercise:Exercise;onChange:(e:Exercise)=>void}){
 const toggle=(key:keyof Exercise["fieldSelection"])=>{
  const enabled=!exercise.fieldSelection[key];
  onChange({
   ...exercise,
   fieldSelection:{...exercise.fieldSelection,[key]:enabled},
   ...(key==="description"&&!enabled?{notes:""}:{}),
   ...(key==="equipment"&&!enabled?{equipment:""}:{}),
   ...(key==="duration"&&!enabled?{durationSeconds:undefined}:{}),
   ...(key==="reps"&&!enabled?{sets:exercise.sets.map(set=>({...set,reps:0}))}:{}),
   ...(key==="weight"&&!enabled?{sets:exercise.sets.map(set=>({...set,weight:0}))}:{})
  });
 };
 return <View style={{gap:9}}>
  <Field label="Exercise name" value={exercise.title} onChangeText={v=>onChange({...exercise,title:v})}/>
  <Label>CONFIGURE FIELDS</Label>
  <View style={{flexDirection:"row",flexWrap:"wrap",gap:6}}>
   {([["reps","Reps"],["weight","Weight"],["description","Notes"],["equipment","Equipment"],["duration","Duration"]] as const).map(([key,label])=><Pressable key={key} onPress={()=>toggle(key)} style={{paddingHorizontal:10,paddingVertical:8,borderRadius:9,backgroundColor:exercise.fieldSelection[key]?palette.primarySoft:palette.surfaceAlt,borderWidth:1,borderColor:exercise.fieldSelection[key]?palette.primary:palette.border}}><Text style={{color:exercise.fieldSelection[key]?palette.primary:palette.muted,fontWeight:"700",fontSize:12}}>{exercise.fieldSelection[key]?"✓ ":""}{label}</Text></Pressable>)}
  </View>
  {exercise.fieldSelection.equipment?<Field label="Equipment" value={exercise.equipment} onChangeText={v=>onChange({...exercise,equipment:v})}/>:null}
  {exercise.fieldSelection.description?<Field label="Exercise notes / instructions" value={exercise.notes} onChangeText={v=>onChange({...exercise,notes:v})} multiline/>:null}
  <View style={{flexDirection:"row",gap:8}}>
   <View style={{flex:1}}><Field label="Rest (sec)" value={String(exercise.restSeconds)} keyboardType="numeric" onChangeText={v=>onChange({...exercise,restSeconds:Math.max(0,Number(v)||0)})}/></View>
   {exercise.fieldSelection.duration?<View style={{flex:1}}><Field label="Duration (sec)" value={String(exercise.durationSeconds??"")} keyboardType="numeric" onChangeText={v=>onChange({...exercise,durationSeconds:v?Number(v):undefined})}/></View>:null}
  </View>
  <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}><Label>SETS</Label><Action title="+ Add set" secondary onPress={()=>onChange({...exercise,sets:[...exercise.sets,newSet(exercise.sets.length+1)]})}/></View>
  {exercise.sets.map((set,index)=><View key={set.id} style={{gap:6}}>
   <View style={{flexDirection:"row",gap:8,alignItems:"flex-end"}}>
    {exercise.fieldSelection.reps?<View style={{flex:1}}><Field label={`Set ${index+1} · reps`} value={String(set.reps)} keyboardType="numeric" onChangeText={v=>onChange({...exercise,sets:exercise.sets.map(x=>x.id===set.id?{...x,reps:Math.max(0,Number(v)||0)}:x)})}/></View>:null}
    {exercise.fieldSelection.weight?<View style={{flex:1}}><Field label={`Load (${set.unit})`} value={String(set.weight)} keyboardType="decimal-pad" onChangeText={v=>onChange({...exercise,sets:exercise.sets.map(x=>x.id===set.id?{...x,weight:Math.max(0,Number(v)||0)}:x)})}/></View>:null}
    <Action title="×" secondary disabled={exercise.sets.length<=1} onPress={()=>onChange({...exercise,sets:exercise.sets.filter(x=>x.id!==set.id)})}/>
   </View>
   {exercise.fieldSelection.weight?<View style={{flexDirection:"row",gap:6}}>{(["kg","lb"] as const).map(unit=><Pressable key={unit} onPress={()=>onChange({...exercise,sets:exercise.sets.map(x=>x.id===set.id?{...x,unit}:x)})} style={{paddingHorizontal:12,paddingVertical:6,borderRadius:8,backgroundColor:set.unit===unit?palette.primarySoft:palette.surfaceAlt,borderWidth:1,borderColor:set.unit===unit?palette.primary:palette.border}}><Text style={{color:set.unit===unit?palette.primary:palette.muted,fontWeight:"700"}}>{unit}</Text></Pressable>)}</View>:null}
  </View>)}
  <View style={{gap:8,paddingTop:8,borderTopWidth:1,borderTopColor:palette.border}}>
   <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}><Label>ADDITIONAL TARGETS</Label><Action title="+ Add target" secondary disabled={(exercise.targets?.length??0)>=metricOptions.length} onPress={()=>{const option=metricOptions.find(x=>!exercise.targets?.some(t=>t.key===x.key));if(option){const target:TargetMetric={...option,value:0};onChange({...exercise,targets:[...(exercise.targets??[]),target]});}}}/></View>
   {(exercise.targets??[]).map(target=><View key={target.key} style={{flexDirection:"row",gap:8,alignItems:"flex-end"}}><View style={{flex:1}}><Field label={`${target.key} (${target.unit})`} value={String(target.value)} keyboardType="decimal-pad" onChangeText={v=>onChange({...exercise,targets:exercise.targets?.map(t=>t.key===target.key?{...t,value:Number(v)||0}:t)})}/></View><Action title="×" secondary onPress={()=>onChange({...exercise,targets:exercise.targets?.filter(t=>t.key!==target.key)})}/></View>)}
  </View>
 </View>;
}