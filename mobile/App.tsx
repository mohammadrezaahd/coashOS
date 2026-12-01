import React, { useEffect, useMemo, useState } from "react";
import {
  Alert, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput,
  TouchableOpacity, View
} from "react-native";
import { getDatabase, listCourses, listLogs, saveCourse, saveLog } from "./src/database";
import {
  flattenExercises, makeExercise, makeProgram, plannedLogSets, uid,
  type LoggedSet, type TrainingCourse, type TrainingExercise, type TrainingProgram, type WorkoutLog
} from "./src/model";

type Tab = "plan" | "week" | "log" | "progress";
const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
};
const shortDate = (date: string) => new Date(date + "T12:00:00").toLocaleDateString();
const blankCourse = (): TrainingCourse => ({
  id: uid(), title: "My training plan", traineeId: "local-user", status: "Active",
  goal: "", description: "", startDate: today(), durationWeeks: 8, progress: 0,
  programs: [makeProgram(0)], milestones: [], weeklySchedule: []
});
export default function App() {
  const [ready, setReady] = useState(false);
  const [courses, setCourses] = useState<TrainingCourse[]>([]);
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [tab, setTab] = useState<Tab>("plan");
  const [courseId, setCourseId] = useState("");
  const [programId, setProgramId] = useState("");
  const [selectedLog, setSelectedLog] = useState<WorkoutLog | null>(null);
  const [draftSets, setDraftSets] = useState<LoggedSet[]>([]);
  const [logNotes, setLogNotes] = useState("");
  const [logMinutes, setLogMinutes] = useState("");
  const [editingCourse, setEditingCourse] = useState(false);

  const course = courses.find(c => c.id === courseId) ?? courses[0];
  const program = course?.programs.find(p => p.id === programId) ?? course?.programs[0];
  const allExercises = useMemo(() => course?.programs.flatMap(flattenExercises) ?? [], [course]);
  const activeLog = logs.find(l => l.courseId === course?.id && l.programId === program?.id && l.date === today());

  async function refresh() {
    await getDatabase();
    const [nextCourses, nextLogs] = await Promise.all([listCourses(), listLogs()]);
    setCourses(nextCourses);
    setLogs(nextLogs);
    if (!courseId && nextCourses[0]) setCourseId(nextCourses[0].id);
    setReady(true);
  }
  useEffect(() => { refresh().catch(error => Alert.alert("Database error", String(error))); }, []);

  async function persistCourse(next: TrainingCourse) {
    await saveCourse(next);
    setCourses(current => current.some(c => c.id === next.id) ? current.map(c => c.id === next.id ? next : c) : [next, ...current]);
    setCourseId(next.id);
  }
  async function createCourse() {
    const next = blankCourse();
    await persistCourse(next);
    setProgramId(next.programs[0].id);
    setEditingCourse(true);
    setTab("plan");
  }
  async function addDay() {
    if (!course) return;
    const next = { ...course, programs: [...course.programs, makeProgram(course.programs.length)] };
    await persistCourse(next);
    setProgramId(next.programs[next.programs.length - 1].id);
  }
  async function addSection() {
    if (!course || !program) return;
    const updated = { ...program, sections: [...program.sections, { id: uid(), title: `Section ${program.sections.length + 1}`, blocks: [] }] };
    await persistCourse({ ...course, programs: course.programs.map(p => p.id === program.id ? updated : p) });
  }
  async function addExercise() {
    if (!course || !program) return;
    const section = program.sections[program.sections.length - 1];
    if (!section) { await addSection(); return; }
    const exercise = makeExercise();
    const updated = { ...program, sections: program.sections.map(s => s.id === section.id ? { ...s, blocks: [...s.blocks, { id: uid(), kind: "exercise" as const, exercise }] } : s) };
    await persistCourse({ ...course, programs: course.programs.map(p => p.id === program.id ? updated : p) });
  }
  async function updateExercise(exerciseId: string, patch: Partial<TrainingExercise>) {
    if (!course || !program) return;
    const updated = { ...program, sections: program.sections.map(section => ({ ...section, blocks: section.blocks.map(block => block.kind === "exercise"
      ? block.exercise.id === exerciseId ? { ...block, exercise: { ...block.exercise, ...patch } } : block
      : { ...block, exercises: block.exercises.map(ex => ex.id === exerciseId ? { ...ex, ...patch } : ex) }
    ) })) };
    await persistCourse({ ...course, programs: course.programs.map(p => p.id === program.id ? updated : p) });
  }
  async function updateExerciseSet(exerciseId: string, setId: string, patch: { reps?: number; weight?: number }) {
    if (!course || !program) return;
    const exercise = flattenExercises(program).find(e => e.id === exerciseId);
    if (!exercise) return;
    await updateExercise(exerciseId, { sets: exercise.sets.map(s => s.id === setId ? { ...s, ...patch } : s) });
  }
  async function addSet(exerciseId: string) {
    if (!program) return;
    const exercise = flattenExercises(program).find(e => e.id === exerciseId);
    if (!exercise) return;
    const last = exercise.sets[exercise.sets.length - 1];
    await updateExercise(exerciseId, { sets: [...exercise.sets, { ...last, id: uid() }] });
  }
  async function addSuperset() {
    if (!course || !program) return;
    const section = program.sections[program.sections.length - 1];
    if (!section) { await addSection(); return; }
    const block = { id: uid(), kind: "superset" as const, title: "Superset", rounds: 3, exercises: [makeExercise(), makeExercise()] };
    const updated = { ...program, sections: program.sections.map(s => s.id === section.id ? { ...s, blocks: [...s.blocks, block] } : s) };
    await persistCourse({ ...course, programs: course.programs.map(p => p.id === program.id ? updated : p) });
  }
  async function assignDay(weekday: number, id: string | null) {
    if (!course) return;
    const current = course.weeklySchedule ?? [];
    const next = [...current.filter(a => a.weekday !== weekday), { weekday, programId: id }];
    await persistCourse({ ...course, weeklySchedule: next });
  }
  async function beginLog() {
    if (!course || !program) return;
    const existing = activeLog;
    setSelectedLog(existing ?? null);
    setDraftSets(existing?.sets ?? plannedLogSets(program));
    setLogNotes(existing?.notes ?? "");
    setLogMinutes(existing?.durationMinutes?.toString() ?? "");
    setTab("log");
  }
  async function commitLog() {
    if (!course || !program) return;
    const log: WorkoutLog = {
      id: activeLog?.id ?? uid(), courseId: course.id, programId: program.id, date: today(),
      durationMinutes: logMinutes ? Number(logMinutes) : null, bodyWeightKg: activeLog?.bodyWeightKg ?? null,
      notes: logNotes, sets: draftSets, updatedAt: new Date().toISOString()
    };
    await saveLog(log);
    setLogs(current => [log, ...current.filter(item => !(item.courseId === log.courseId && item.programId === log.programId && item.date === log.date))]);
    Alert.alert("Saved offline", "Your workout log is stored on this device.");
    setTab("week");
  }
  if (!ready) return <SafeAreaView style={styles.center}><Text style={styles.muted}>Opening your local training space…</Text></SafeAreaView>;

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <View><Text style={styles.brand}>COACHOS</Text><Text style={styles.headerTitle}>Your training, on your terms.</Text></View>
        <View style={styles.offline}><View style={styles.dot}/><Text style={styles.offlineText}>OFFLINE</Text></View>
      </View>
      <View style={styles.tabs}>
        {([["plan","Plan"],["week","Week"],["log","Log"],["progress","Progress"]] as [Tab,string][]).map(([id,label]) =>
          <TouchableOpacity key={id} onPress={() => id === "log" ? beginLog() : setTab(id)} style={[styles.tab, tab === id && styles.tabActive]}><Text style={[styles.tabText,tab === id && styles.tabTextActive]}>{label}</Text></TouchableOpacity>
        )}
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {!course && <View style={styles.empty}><Text style={styles.cardTitle}>Start with your own plan</Text><Text style={styles.muted}>Create a training plan. Everything stays on this phone.</Text><Action title="Create my first plan" onPress={createCourse}/></View>}

        {course && tab === "plan" && <>
          <SectionTitle title="Training plan" subtitle="Keep the original CoachOS hierarchy: course → days → sections → blocks → exercises → sets."/>
          <Card>
            <Text style={styles.cardTitle}>My plans</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {courses.map(item=><TouchableOpacity key={item.id} onPress={()=>{setCourseId(item.id);setProgramId(item.programs[0]?.id??"");}} style={[styles.dayPill,item.id===course.id&&styles.dayPillActive]}><Text style={styles.dayPillText}>{item.title}</Text></TouchableOpacity>)}
            </ScrollView>
            <Action title="＋ Create another plan" onPress={createCourse} secondary/>
          </Card>
          <Card>
            {editingCourse ? <TextInput value={course.title} onChangeText={title => persistCourse({ ...course, title })} style={styles.input} placeholder="Plan title"/> : <Text style={styles.cardTitle}>{course.title}</Text>}
            <Text style={styles.muted}>{course.goal || "Add a goal to describe this training cycle."}</Text>
            <Action title={editingCourse ? "Finish editing title" : "Edit plan title"} onPress={() => setEditingCourse(!editingCourse)} secondary/>
          </Card>
          <SectionTitle title="Training days" subtitle={`${course.programs.length} days in this plan`}/>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayStrip}>
            {course.programs.map((p,index)=><TouchableOpacity key={p.id} onPress={()=>setProgramId(p.id)} style={[styles.dayPill,program?.id===p.id&&styles.dayPillActive]}><Text style={[styles.dayPillText,program?.id===p.id&&styles.dayPillTextActive]}>{p.title || `Day ${index+1}`}</Text></TouchableOpacity>)}
            <TouchableOpacity onPress={addDay} style={styles.addDay}><Text style={styles.addDayText}>＋ Day</Text></TouchableOpacity>
          </ScrollView>
          {program && <>
            <Card>
              <TextInput value={program.title} onChangeText={title => persistCourse({ ...course, programs: course.programs.map(p => p.id===program.id?{...p,title}:p) })} style={styles.input} placeholder="Training day title"/>
              {program.sections.map(section=><View key={section.id} style={styles.sectionBlock}>
                <TextInput value={section.title} onChangeText={title=>persistCourse({ ...course, programs: course.programs.map(p => p.id===program.id ? { ...p, sections: p.sections.map(s=>s.id===section.id?{...s,title}:s) } : p) })} style={styles.smallInput} placeholder="Section title"/>
                {section.blocks.map(block => <View key={block.id}>
                  {block.kind==="superset"&&<Text style={styles.sectionHeading}>SUPERSET · {block.rounds} ROUNDS</Text>}
                  {(block.kind==="exercise"? [block.exercise] : block.exercises).map(ex=><View key={ex.id} style={styles.exercise}>
                  <TextInput value={ex.title} onChangeText={title=>updateExercise(ex.id,{title})} style={styles.input} placeholder="Exercise name"/>
                  <TextInput value={ex.equipment} onChangeText={equipment=>updateExercise(ex.id,{equipment})} style={styles.smallInput} placeholder="Equipment"/>
                  <Text style={styles.muted}>{ex.restSeconds}s rest · {ex.sets.length} sets</Text>
                  {ex.sets.map((set,i)=><View key={set.id} style={styles.setRow}>
                    <Text style={styles.muted}>Set {i+1}</Text>
                    <TextInput keyboardType="numeric" value={String(set.reps)} onChangeText={v=>updateExerciseSet(ex.id,set.id,{reps:Number(v)||0})} style={styles.numberInput}/>
                    <Text style={styles.muted}>reps</Text>
                    <TextInput keyboardType="numeric" value={String(set.weight)} onChangeText={v=>updateExerciseSet(ex.id,set.id,{weight:Number(v)||0})} style={styles.numberInput}/>
                    <Text style={styles.muted}>{set.unit}</Text>
                  </View>)}
                  <TouchableOpacity onPress={()=>addSet(ex.id)}><Text style={styles.addDayText}>＋ Add set</Text></TouchableOpacity>
                </View>)}
                </View>)}
              </View>)}
              <Action title="＋ Add section" onPress={addSection} secondary/>
              <Action title="＋ Add exercise" onPress={addExercise}/>
              <Action title="＋ Add superset (2 exercises)" onPress={addSuperset} secondary/>
            </Card>
          </>}
        </>}

        {course && tab === "week" && <>
          <SectionTitle title="Weekly schedule" subtitle="Assign each weekday to one of your training days. Unassigned days are rest days."/>
          <Card>
            {weekdays.map((day,index)=>{
              const assigned=course.weeklySchedule?.find(a=>a.weekday===index)?.programId??"";
              return <View key={day} style={styles.scheduleRow}><View style={{flex:1}}><Text style={styles.bodyText}>{day}</Text><Text style={styles.muted}>{assigned?course.programs.find(p=>p.id===assigned)?.title:"Rest day"}</Text></View><ScrollView horizontal showsHorizontalScrollIndicator={false}><TouchableOpacity onPress={()=>assignDay(index,null)} style={[styles.assignPill,!assigned&&styles.assignSelected]}><Text style={styles.assignText}>Rest</Text></TouchableOpacity>{course.programs.map(p=><TouchableOpacity key={p.id} onPress={()=>assignDay(index,p.id)} style={[styles.assignPill,assigned===p.id&&styles.assignSelected]}><Text style={styles.assignText}>{p.title}</Text></TouchableOpacity>)}</ScrollView></View>;
            })}
          </Card>
          <SectionTitle title="Recent sessions" subtitle="Your saved daily logs"/>
          {logs.filter(l=>l.courseId===course.id).slice(0,12).map(log=><Card key={log.id}><Text style={styles.cardTitle}>{shortDate(log.date)}</Text><Text style={styles.muted}>{course.programs.find(p=>p.id===log.programId)?.title} · {log.sets.filter(s=>s.completed).length}/{log.sets.length} sets completed</Text></Card>)}
        </>}

        {course && tab === "log" && <>
          <SectionTitle title="Daily workout log" subtitle={`${program?.title ?? "Choose a training day"} · ${today()}`}/>
          {!program ? <Text style={styles.muted}>Create a training day first.</Text> : <>
            <Card>
              <Text style={styles.cardTitle}>Choose workout</Text>
              <ScrollView horizontal>{course.programs.map(p=><TouchableOpacity key={p.id} onPress={()=>{setProgramId(p.id);setDraftSets(plannedLogSets(p));}} style={[styles.dayPill,program.id===p.id&&styles.dayPillActive]}><Text style={styles.dayPillText}>{p.title}</Text></TouchableOpacity>)}</ScrollView>
            </Card>
            {draftSets.map((set,index)=><Card key={set.key}>
              <View style={styles.logSetHead}><Text style={styles.cardTitle}>{set.exerciseTitle}</Text><TouchableOpacity onPress={()=>setDraftSets(v=>v.map((s,i)=>i===index?{...s,completed:!s.completed}:s))}><Text style={[styles.check,set.completed&&styles.checkDone]}>{set.completed?"✓ Done":"○ Mark done"}</Text></TouchableOpacity></View>
              <Text style={styles.muted}>Target: {set.planned.reps} reps · {set.planned.weight} {set.planned.unit}</Text>
              <View style={styles.setRow}><Text style={styles.muted}>Actual reps</Text><TextInput keyboardType="numeric" value={set.actual.reps?.toString()??""} onChangeText={v=>setDraftSets(old=>old.map((s,i)=>i===index?{...s,actual:{...s.actual,reps:v===""?null:Number(v)}}:s))} style={styles.numberInput}/><Text style={styles.muted}>Weight</Text><TextInput keyboardType="numeric" value={set.actual.weight?.toString()??""} onChangeText={v=>setDraftSets(old=>old.map((s,i)=>i===index?{...s,actual:{...s.actual,weight:v===""?null:Number(v)}}:s))} style={styles.numberInput}/><Text style={styles.muted}>{set.actual.unit}</Text></View>
            </Card>)}
            <Card><Text style={styles.cardTitle}>Session details</Text><TextInput value={logMinutes} onChangeText={setLogMinutes} keyboardType="numeric" placeholder="Duration in minutes" style={styles.input}/><TextInput value={logNotes} onChangeText={setLogNotes} placeholder="Notes, substitutions, how it felt…" multiline style={[styles.input,{minHeight:80}]}/><Action title="Save workout locally" onPress={commitLog}/></Card>
          </>}
        </>}

        {course && tab === "progress" && <>
          <SectionTitle title="Progress" subtitle="Compare your best logged performance for each exercise over time."/>
          {allExercises.map(exercise=>{
            const history=logs.filter(l=>l.courseId===course.id).flatMap(l=>l.sets.filter(s=>s.exerciseId===exercise.id&&s.completed&&s.actual.weight!==null).map(s=>({date:l.date,weight:s.actual.weight??0,reps:s.actual.reps??0}))).sort((a,b)=>a.date.localeCompare(b.date));
            const best=history.reduce((max,item)=>Math.max(max,item.weight),0);
            return <Card key={exercise.id}><Text style={styles.cardTitle}>{exercise.title}</Text><Text style={styles.muted}>{history.length} logged sets · best {best} kg</Text><View style={styles.chart}>{history.slice(-8).map((item,i)=>{const height=best>0?Math.max(8,item.weight/best*86):8;return <View key={i} style={styles.chartColumn}><View style={[styles.chartBar,{height}]}/><Text style={styles.chartLabel}>{item.weight}</Text></View>})}</View>{history.length>1&&<Text style={styles.muted}>Change: {(history[history.length-1].weight-history[0].weight).toFixed(1)} kg since first recorded set</Text>}</Card>;
          })}
          {!allExercises.length&&<Card><Text style={styles.muted}>Add exercises to your plan to start tracking progress.</Text></Card>}
        </>}
      </ScrollView>
      <View style={styles.footer}><Text style={styles.footerText}>All training data is stored locally on this device.</Text></View>
    </SafeAreaView>
  );
}
function SectionTitle({title,subtitle}:{title:string;subtitle:string}) { return <View style={styles.sectionTitle}><Text style={styles.heading}>{title}</Text><Text style={styles.muted}>{subtitle}</Text></View>; }
function Card({children}:{children:React.ReactNode}) { return <View style={styles.card}>{children}</View>; }
function Action({title,onPress,secondary=false}:{title:string;onPress:()=>void;secondary?:boolean}) { return <TouchableOpacity onPress={onPress} style={[styles.action,secondary&&styles.actionSecondary]}><Text style={[styles.actionText,secondary&&styles.actionTextSecondary]}>{title}</Text></TouchableOpacity>; }
const styles=StyleSheet.create({
 safe:{flex:1,backgroundColor:"#0b1017"},center:{flex:1,backgroundColor:"#0b1017",alignItems:"center",justifyContent:"center"},header:{paddingHorizontal:20,paddingTop:14,paddingBottom:18,flexDirection:"row",justifyContent:"space-between",alignItems:"center"},brand:{color:"#8ca7ff",fontSize:12,fontWeight:"800",letterSpacing:2},headerTitle:{color:"#f4f6fb",fontSize:20,fontWeight:"700",marginTop:5},offline:{flexDirection:"row",alignItems:"center",gap:6,backgroundColor:"#14291f",paddingHorizontal:10,paddingVertical:7,borderRadius:20},dot:{width:7,height:7,borderRadius:4,backgroundColor:"#4ade80"},offlineText:{color:"#86efac",fontSize:10,fontWeight:"800"},tabs:{flexDirection:"row",marginHorizontal:16,backgroundColor:"#141d29",borderRadius:12,padding:4},tab:{flex:1,alignItems:"center",paddingVertical:11,borderRadius:9},tabActive:{backgroundColor:"#293d63"},tabText:{color:"#94a3b8",fontWeight:"600",fontSize:12},tabTextActive:{color:"#fff"},content:{padding:16,paddingBottom:30,gap:12},sectionTitle:{marginTop:8,marginBottom:4,gap:4},heading:{color:"#f4f6fb",fontSize:22,fontWeight:"800"},muted:{color:"#91a0b5",fontSize:12,lineHeight:18},bodyText:{color:"#e5eaf2",fontSize:14,fontWeight:"600"},card:{backgroundColor:"#151e2a",borderColor:"#263447",borderWidth:1,borderRadius:16,padding:15,gap:10},cardTitle:{color:"#f4f6fb",fontSize:16,fontWeight:"700"},input:{backgroundColor:"#0e1621",color:"#f4f6fb",borderColor:"#304056",borderWidth:1,borderRadius:9,paddingHorizontal:12,paddingVertical:10,fontSize:14},smallInput:{backgroundColor:"#0e1621",color:"#dce4f2",borderColor:"#304056",borderWidth:1,borderRadius:8,padding:8,fontSize:12},numberInput:{minWidth:52,textAlign:"center",backgroundColor:"#0e1621",color:"#fff",borderColor:"#304056",borderWidth:1,borderRadius:8,padding:7},dayStrip:{gap:8,paddingVertical:4},dayPill:{paddingHorizontal:15,paddingVertical:10,borderRadius:20,backgroundColor:"#1b293b",marginRight:6},dayPillActive:{backgroundColor:"#3b5f9b"},dayPillText:{color:"#c8d3e4",fontSize:12,fontWeight:"700"},dayPillTextActive:{color:"#fff"},addDay:{paddingHorizontal:14,paddingVertical:10,borderRadius:20,borderWidth:1,borderColor:"#536b91"},addDayText:{color:"#a9c2f4",fontWeight:"700"},sectionBlock:{marginTop:8,gap:8},sectionHeading:{color:"#a9c2f4",fontSize:14,fontWeight:"800"},exercise:{backgroundColor:"#101925",padding:10,borderRadius:12,gap:8,marginTop:6},setRow:{flexDirection:"row",alignItems:"center",gap:7,flexWrap:"wrap"},action:{backgroundColor:"#7195e8",padding:13,borderRadius:10,alignItems:"center",marginTop:5},actionSecondary:{backgroundColor:"#1d2b40",borderWidth:1,borderColor:"#405778"},actionText:{color:"#09111d",fontWeight:"800",fontSize:13},actionTextSecondary:{color:"#c3d6fa"},scheduleRow:{paddingVertical:10,borderBottomWidth:1,borderBottomColor:"#273548",gap:8},assignPill:{paddingHorizontal:10,paddingVertical:7,borderRadius:18,backgroundColor:"#243247",marginLeft:5},assignSelected:{backgroundColor:"#3d5d8e"},assignText:{color:"#dce7f8",fontSize:10,fontWeight:"700"},logSetHead:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",gap:8},check:{color:"#a9c2f4",fontSize:11,fontWeight:"700"},checkDone:{color:"#6ee7a1"},chart:{height:110,flexDirection:"row",alignItems:"flex-end",gap:9,paddingTop:10},chartColumn:{flex:1,alignItems:"center",justifyContent:"flex-end",gap:4},chartBar:{width:"70%",backgroundColor:"#7195e8",borderRadius:5,minHeight:8},chartLabel:{fontSize:9,color:"#9eacc0"},empty:{flex:1,justifyContent:"center",gap:12,padding:22},footer:{paddingVertical:9,alignItems:"center",borderTopWidth:1,borderTopColor:"#263447"},footerText:{color:"#66758a",fontSize:10}
});
