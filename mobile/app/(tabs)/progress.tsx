import { useCallback, useMemo, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Text, View } from "react-native";
import { Card, Heading, Muted, Screen, palette } from "@/components/ui";
import { logRepository } from "@/storage/repositories";
import type { WorkoutLog } from "@/domain/types";
import { comparePerformance } from "@/domain/workout";
const toKg=(value:number,unit:"kg"|"lb")=>unit==="lb"?value*0.45359237:value;
export default function ProgressScreen() {
  const [logs,setLogs]=useState<WorkoutLog[]>([]);
  useFocusEffect(useCallback(()=>{logRepository.all().then(setLogs);},[]));
  const completed=logs.flatMap(log=>log.sets.filter(s=>s.completed));
  const heaviest=completed.filter(s=>s.actual.weight!==null).sort((a,b)=>toKg(a.actual.weight!,a.actual.unit)-toKg(b.actual.weight!,b.actual.unit)).at(-1);
  const mostReps=completed.map(s=>s.actual.reps).filter((v):v is number=>v!==null).sort((a,b)=>a-b).at(-1);
  const trends=useMemo(()=>{
    const records=new Map<string,{title:string;date:string;reps:number|null;weight:number|null;unit:"kg"|"lb"}[]>();
    for(const log of [...logs].sort((a,b)=>a.date.localeCompare(b.date))){
      const grouped=new Map<string,typeof log.sets>();
      for(const set of log.sets.filter(x=>x.completed)){const list=grouped.get(set.exerciseId)??[];list.push(set);grouped.set(set.exerciseId,list);}
      for(const [id,sets] of grouped){
        const reps=sets.map(s=>s.actual.reps).filter((x):x is number=>x!==null);
        const load=sets.filter(s=>s.actual.weight!==null).sort((a,b)=>(a.actual.weight??0)-(b.actual.weight??0)).at(-1);
        const list=records.get(id)??[];
        list.push({title:sets[0].title,date:log.date,reps:reps.length?Math.max(...reps):null,weight:load?.actual.weight===null||load?.actual.weight===undefined?null:toKg(load.actual.weight,load.actual.unit),unit:"kg"});
        records.set(id,list);
      }
    }
    return [...records.values()].filter(items=>items.length>1).map(items=>({title:items[0].title,first:items[0],last:items[items.length-1]}));
  },[logs]);
  return <Screen><Heading title="Progress" subtitle="Your training consistency and recorded performance." />
    <View style={{flexDirection:"row",gap:10}}><Card style={{flex:1}}><Text style={{color:palette.text,fontSize:26,fontWeight:"800"}}>{logs.length}</Text><Muted>Sessions</Muted></Card><Card style={{flex:1}}><Text style={{color:palette.text,fontSize:26,fontWeight:"800"}}>{completed.length}</Text><Muted>Sets completed</Muted></Card></View>
    <Card><Muted>PERSONAL BESTS RECORDED</Muted><Text style={{color:palette.text,fontSize:22,fontWeight:"800"}}>{heaviest?heaviest.actual.weight+" "+heaviest.actual.unit:"—"}</Text><Muted>Highest entered load</Muted><Text style={{color:palette.text,fontSize:22,fontWeight:"800"}}>{mostReps??"—"}</Text><Muted>Highest entered reps in one set</Muted></Card>
    <Card><Text style={{color:palette.text,fontWeight:"700"}}>Exercise progression</Text>{trends.map(item=>{const reps=comparePerformance(item.first.reps,item.last.reps,"reps");const load=comparePerformance(item.first.weight,item.last.weight,"load");return <View key={item.title} style={{paddingVertical:10,borderBottomWidth:1,borderBottomColor:palette.border,gap:4}}><Text style={{color:palette.text,fontWeight:"700"}}>{item.title}</Text><Muted>{item.first.date} → {item.last.date}</Muted><Text style={{color:reps==="improved"?palette.success:palette.muted}}>Reps: {item.first.reps??"—"} → {item.last.reps??"—"} · {reps}</Text><Text style={{color:load==="improved"?palette.success:palette.muted}}>Load: {item.first.weight??"—"} {item.first.unit} → {item.last.weight??"—"} {item.last.unit} · {load}</Text></View>})}{trends.length===0?<Muted>Log the same exercise in more than one session to see how your performance changes.</Muted>:null}</Card>
    <Card><Text style={{color:palette.text,fontWeight:"700"}}>Recent activity</Text>{logs.slice(0,12).map(log=><View key={log.id} style={{paddingVertical:8,borderBottomWidth:1,borderBottomColor:palette.border}}><Text style={{color:palette.text}}>{log.date}</Text><Muted>{log.sets.filter(s=>s.completed).length} / {log.sets.length} sets completed</Muted></View>)}{logs.length===0?<Muted>Save your first workout to start tracking progress.</Muted>:null}</Card>
  </Screen>;
}