import { ARCHIPELAGO_END, HZ, RADIUS } from './config.js'
import { active, at, distance, flood } from './grid.js'
import { carveChambers } from './passes.js'
import { branches } from './fairness.js'

export const PLATE_COOLDOWN=5*HZ, WARNING=18, SPIKES=32, STUN=5*HZ
// Top and bottom dividers for the fifteen shifting chambers.
const dividers=[[10,10],[8,12],[14,8],[6,10],[12,14],[8,6],[12,8],[6,14],[10,6],[14,12],[8,10],[10,14],[12,6],[14,6],[10,12]]

export function setWalls(m,flipped){
 const temple=m.temple
 temple.flipped=flipped
 temple.gates.forEach((id,i)=>m.cells[id].raised=(i<2)!==flipped)
}

export function carveTemple(m,carve,rand,pick){
 const {w}=m
 const [north,south]=dividers[(m.n-ARCHIPELAGO_END)/2-1]
 carveChambers(m,carve,rand,pick,north,south)
 const odd=(lo,hi)=>lo+2*Math.floor(rand()*((hi-lo)/2+1))
 // One tile per threshold, with permanent floor on each side. One state
 // connects east to west, the other connects north to south.
 const gates=[odd(1,5)*w+north,odd(7,11)*w+south,
  6*w+odd(1,Math.min(north,south)-1),6*w+odd(Math.max(north,south)+1,w-2)]
 for(const id of gates)Object.assign(carve(id),{gate:true,object:'wall',required:false})
 m.temple={gates,plates:[],changedAt:null}
 setWalls(m,rand()<.5)
}

export function prepareTemple(m,pick){
 const {spec,cells,w,start,end}=m
 const {plates,gates}=m.temple??={gates:[],plates:[],changedAt:null,flipped:false}
 const floor=cells.filter(c=>c.required)
 m.total=floor.length
 if(gates.length){
   // A passage can disappear while someone is being chased. Check retreat
   // lengths with each bank of doors closed before placing the switches.
   const initial=m.temple.flipped
   for(const state of [true,false]){
     setWalls(m,state)
     if(branches(m).some(b=>b.length>5))return
   }
   setWalls(m,initial)
 }
 const free=c=>c.required&&!c.object&&distance(c,cells[start])>=3&&distance(c,cells[end])>=2&&!c.edges.some(j=>cells[j].gate)
 const count=spec.shifting||m.n>130?4:3
 for(let k=0;k<count;k++){
   const c=pick(floor.filter(c=>free(c)&&(!spec.shifting||c.region===k)&&
     c.edges.filter(j=>cells[j].required).length>=2&&plates.every(p=>distance(c,cells[p.id])>=3.5)))
   if(!c)return
   c.object='plate'
   plates.push({id:c.i,targets:[],last:null,held:false})
 }
 for(const plate of plates){
   const from=cells[plate.id]
   const pairs=[]
   for(const c of floor){
     if(!free(c)||distance(c,from)<5||(gates.length&&c.region===from.region))continue
     for(const d of [1,w]){
       const next=cells[c.i+d]
       if(free(next)&&distance(next,from)>=5)pairs.push([c.i,next.i])
     }
   }
   if(!pairs.length)return
   plate.targets=pick(pairs)
   for(const id of plate.targets)cells[id].object='trap'
 }
 for(const [k,kind] of spec.enemies.entries()){
   const choices=floor.filter(c=>free(c)&&distance(c,cells[start])>7&&m.spawns.every(s=>distance(c,cells[s.id])>4))
   const spawn=pick(choices.filter(c=>c.region===[1,0,3][k]))??pick(choices)
   if(!spawn)return
   m.spawns.push({kind,id:spawn.i})
 }
 return m
}

export function validTemple(m){
 const {cells,temple,start,end,spec}=m
 if(!temple||!cells[start]?.safe||!cells[end]?.exit||m.spawns.length!==spec.enemies.length)return false
 const {gates,plates}=temple
 if(gates.length!==(spec.shifting?4:0)||plates.length<3||cells.filter(c=>c.required).length!==m.total)return false
 const pieces=[...plates.flatMap(p=>[p.id,...p.targets]),...m.spawns.map(s=>s.id)]
 if(new Set(pieces).size!==pieces.length||pieces.some(i=>!cells[i]?.required))return false
 if(plates.some(p=>p.targets.length!==2||p.targets.some(i=>distance(cells[p.id],cells[i])<5)))return false
 if(cells.some(c=>c.wall===c.walkable||c.required!==(c.walkable&&!c.gate&&!c.exit&&!c.safe)))return false
 if(gates.some(i=>!cells[i].gate||cells[i].edges.filter(j=>cells[j].required).length!==2))return false
 if(!spec.shifting)return flood(m,start,'player',true).size===m.total+2&&branches(m).every(b=>b.length<=5)
 // Each chamber must be navigable on its own, even if its pressure plate
 // is avoided. This gives a solo player control over every switch.
 const closed={...m,cells:cells.map(c=>c.gate?{...c,raised:true}:c.object==='plate'?{...c,walkable:false}:c)}
 for(let k=0;k<4;k++){
   const region=cells.filter(c=>c.required&&c.region===k&&c.object!=='plate')
   if(region.length<12||cells[plates[k].id].region!==k)return false
   const reach=flood(closed,region[0].i,'beetle')
   if(reach.size!==region.length||region.some(c=>!reach.has(c.i)))return false
 }
 return true
}

function raiseWalls(g){
 const {map:m,tick}=g,t=m.temple
 setWalls(m,!t.flipped)
 t.changedAt=tick
 m.revision++
 for(const a of g.actors){
   if((!active(a)&&!a.stun)||a.god)continue
   const here=at(m,a)
   const closing=t.gates.find(id=>{
     const c=m.cells[id]
     return c.raised && Math.hypot(Math.max(0,Math.abs(c.x-a.x)-.5),Math.max(0,Math.abs(c.y-a.y)-.5))<RADIUS
   })
   if(closing==null)continue
   const gate=m.cells[closing]
   // An actor can straddle the edge of a newly solid tile. Keep a dry
   // neighbour on its own side, and send an occupant back to its entry.
   const back=here.i!==closing?here: m.cells[a.lastFloor]
   const dest=back?.walkable&&!back.gate&&gate.edges.includes(back.i)?back:m.cells[gate.edges.find(j=>m.cells[j].required)]
   Object.assign(a,{x:dest.x,y:dest.y,vx:0,vy:0,next:-1,plan:null,wait:0,sprint:null,ambushUntil:0,shifted:tick})
   if(a.kind!=='player'&&!a.stun)a.state='walking'
 }
 g.emit('shake',m.cells[t.gates[0]])
}

export function rememberFloor(m,a){
 const c=at(m,a)
 if(!c.gate&&c.walkable)a.lastFloor=c.i
}

export function triggerPlates(g){
 const m=g.map,{plates,gates}=m.temple
 let pressed=false
 // Sample all five actors together. Simultaneous footfalls cause a single
 // inversion, while every triggered plate fires its own remote spikes.
 for(const p of plates){
   const occupied=g.actors.some(a=>active(a)&&!a.god&&at(m,a).i===p.id)
   if(occupied&&!p.held&&(p.last==null||g.tick-p.last>=PLATE_COOLDOWN)){
     p.last=g.tick
     pressed=true
     g.emit('alert',m.cells[p.id])
   }
   p.held=occupied
 }
 if(pressed&&gates.length)raiseWalls(g)
 for(const p of plates){
   if(p.last==null)continue
   const age=g.tick-p.last
   if(age<WARNING||age>=WARNING+SPIKES)continue
   for(const a of g.actors){
     if(!active(a)||a.shifted===g.tick||!p.targets.includes(at(m,a).i))continue
     if(a.kind==='player')g.catchPlayer(a)
     else{
       Object.assign(a,{stun:STUN,state:'stunned',speed:0,plan:null,next:at(m,a).i,wait:0,sprint:null,ambushUntil:0,alertUntil:0})
       g.emit('bump',a)
     }
   }
 }
}
