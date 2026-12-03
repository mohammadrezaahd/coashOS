import test from "node:test";
import assert from "node:assert/strict";
import { buildPlannedSets, checklistStatus, comparePerformance, weekdayIndex } from "../src/domain/workout";
import type { Program } from "../src/domain/types";
const program: Program = { id:"p",title:"Power",notes:"",sections:[{id:"s",title:"Main",notes:"",blocks:[
 {id:"e",kind:"exercise",exercise:{id:"ex",title:"Jump",equipment:"",notes:"",restSeconds:60,fieldSelection:{reps:true,weight:true,description:false,equipment:false,duration:false},sets:[{id:"a",reps:5,weight:10,unit:"kg"},{id:"b",reps:4,weight:12,unit:"kg"}]}},
 {id:"g",kind:"superset",title:"Pair",rounds:3,exercises:[
  {id:"x",title:"A",equipment:"",notes:"",restSeconds:30,fieldSelection:{reps:true,weight:true,description:false,equipment:false,duration:false},sets:[{id:"x1",reps:8,weight:0,unit:"kg"}]},
  {id:"y",title:"B",equipment:"",notes:"",restSeconds:30,fieldSelection:{reps:true,weight:true,description:false,equipment:false,duration:false},sets:[{id:"y1",reps:10,weight:0,unit:"kg"}]}
 ]}
]}]};
test("planned workout expands normal sets and superset rounds",()=>{const sets=buildPlannedSets(program);assert.equal(sets.length,8);assert.deepEqual(sets.slice(0,2).map(s=>s.planned.reps),[5,4]);assert.equal(sets.filter(s=>s.title==="A").length,3);assert.equal(sets.filter(s=>s.title==="B").length,3);});
test("weekday index uses Sunday as zero",()=>{assert.equal(weekdayIndex("2026-12-06"),0);assert.equal(weekdayIndex("2026-12-07"),1);});
test("checklist state distinguishes partial and complete sessions",()=>{assert.equal(checklistStatus([]),"not-started");assert.equal(checklistStatus([{completed:true},{completed:false}]),"in-progress");assert.equal(checklistStatus([{completed:true},{completed:true}]),"completed");});
test("performance compares load/reps upwards and RPE downwards",()=>{assert.equal(comparePerformance(20,22,"load"),"improved");assert.equal(comparePerformance(10,8,"reps"),"regressed");assert.equal(comparePerformance(7,6,"rpe"),"improved");assert.equal(comparePerformance(null,6,"rpe"),"unavailable");});