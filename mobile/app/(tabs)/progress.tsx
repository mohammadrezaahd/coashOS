import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Text, View } from "react-native";
import { Card, Heading, Muted, Screen, palette } from "@/components/ui";
import { logRepository } from "@/storage/repositories";
import type { WorkoutLog } from "@/domain/types";
export default function ProgressScreen() {
  const [logs,setLogs]=useState<WorkoutLog[]>([]);
  useFocusEffect(useCallback(()=>{logRepository.all().then(setLogs);},[]));
  const completed=logs.flatMap(log=>log.sets.filter(s=>s.completed));
  const weights=completed.map(s=>s.actual.weight).filter((v):v is number=>v!==null);
  const reps=completed.map(s=>s.actual.reps).filter((v):v is number=>v!==null);
  return <Screen><Heading title="Progress" subtitle="Your training consistency and recorded performance." />
    <View style={{flexDirection:"row",gap:10}}><Card style={{flex:1}}><Text style={{color:palette.text,fontSize:26,fontWeight:"800"}}>{logs.length}</Text><Muted>Sessions</Muted></Card><Card style={{flex:1}}><Text style={{color:palette.text,fontSize:26,fontWeight:"800"}}>{completed.length}</Text><Muted>Sets completed</Muted></Card></View>
    <Card><Muted>RECORDED PERFORMANCE</Muted><Text style={{color:palette.text,fontSize:18,fontWeight:"700"}}>{weights.length?Math.max(...weights)+" kg":"—"}</Text><Muted>Highest entered load</Muted><Text style={{color:palette.text,fontSize:18,fontWeight:"700"}}>{reps.length?Math.max(...reps)+" reps":"—"}</Text><Muted>Highest entered repetitions</Muted></Card>
    <Card><Text style={{color:palette.text,fontWeight:"700"}}>Recent activity</Text>{logs.slice(0,12).map(log=><View key={log.id} style={{paddingVertical:8,borderBottomWidth:1,borderBottomColor:palette.border}}><Text style={{color:palette.text}}>{log.date}</Text><Muted>{log.sets.filter(s=>s.completed).length} / {log.sets.length} sets completed</Muted></View>)}{logs.length===0?<Muted>Save your first workout to start tracking progress.</Muted>:null}</Card>
  </Screen>;
}