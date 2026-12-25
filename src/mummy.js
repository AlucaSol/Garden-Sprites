import { ENEMIES,HZ,SPEED } from './config.js'
import { active,at,canCross,distance } from './grid.js'
const profile=ENEMIES.mummy

// A waiting mummy watches all four corridors, independently of the direction
// its body is facing. Scan by walking edges, including the current wall state.
export function sightLine(g,a){
 const m=g.map,here=at(m,a)
 let nearest=Infinity,dir=null
 for(const p of g.players){
   if(!active(p)||p.god)continue
   const c=at(m,p),dx=c.x-here.x,dy=c.y-here.y
   if((dx&&dy)||(!dx&&!dy))continue
   const length=Math.abs(dx)+Math.abs(dy)
   if(length>=nearest)continue
   const step=Math.sign(dx)+Math.sign(dy)*m.w
   let id=here.i
   while(id!==c.i&&canCross(m,id,id+step,'mummy'))id+=step
   if(id===c.i){nearest=length;dir={dx:Math.sign(dx),dy:Math.sign(dy)}}
 }
 return dir
}

export function ambush(g,a){
 const m=g.map,here=at(m,a)
 if(!a.sprint&&!a.ambushUntil){
   if(a.next!==-1||g.tick<(a.hideAfter||0)||here.gate||distance(a,here)>.001)return false
   const wall=here.edges.map(i=>m.cells[i]).find(c=>c.wall||c.raised)
   if(!wall||g.rand()>=profile.hideChance)return false
   a.ambushUntil=g.tick+Math.floor(profile.waitLimit*(.4+.6*g.rand()))
   a.angle=Math.atan2(here.x-wall.x,wall.y-here.y)
   a.state='waiting'
   a.plan=null
 }
 if(a.ambushUntil){
   const dir=sightLine(g,a)
   if(!dir&&g.tick<a.ambushUntil){
     a.speed=0
     return true
   }
   a.ambushUntil=0
   a.hideAfter=g.tick+5*HZ
   if(!dir)return false
   a.sprint={...dir,left:profile.run}
   a.angle=Math.atan2(dir.dx,-dir.dy)
   a.alertUntil=g.tick+16
   a.state='sprinting'
   g.emit('alert',a)
 }
 const {dx,dy,left}=a.sprint
 // Use actual distance, carrying fractional steps across cell boundaries.
 // Stop at the final reachable centre if the corridor ends during the dash.
 const ahead=(here.x-a.x)*dx+(here.y-a.y)*dy
 const limit=canCross(m,here.i,here.i+dx+dy*m.w,a.kind)?left:Math.max(0,ahead)
 const step=Math.min(SPEED/HZ,left,limit)
 a.x+=step*dx
 a.y+=step*dy
 a.gait+=step*6
 a.sprint.left-=step
 a.speed=SPEED
 if(Math.min(left,limit)-step<1e-6){
   a.sprint=null
   a.state='walking'
   a.speed=m.spec.speed*profile.speed
   a.next=at(m,a).i
 }
 return true
}
