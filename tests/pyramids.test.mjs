import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { HZ,SPEED,SCORE,ENEMIES,LEVEL_COUNT } from '../src/config.js'
import { Game } from '../src/game.js'
import { generate } from '../src/levels.js'
import { active,at,canCross,flood,distance } from '../src/grid.js'
import { blocked,chase } from '../src/motion.js'
import { PLATE_COOLDOWN,WARNING,SPIKES,STUN,triggerPlates,setWalls,rememberFloor } from '../src/pyramids.js'
import { sightLine } from '../src/mummy.js'
import { Replica,snapshot } from '../src/network.js'
import { results, levelGrid, restoreProgress } from '../src/ui.js'

const place=(a,c)=>Object.assign(a,{x:c.x,y:c.y,vx:0,vy:0,next:-1})
const advance=(g,n)=>{while(n-->0)g.step()}
function noEnemies(g){g.chasers=[];g.actors=g.players}

test('Pyramids unlock after 120 including on older completed saves',()=>{
 assert.equal(LEVEL_COUNT,180)
 assert.match(levelGrid(120, 120), /Pyramids/)
 assert.match(levelGrid(121,121),/The First Seal/)
 assert.match(levelGrid(121, 121), /title="Twin Chambers[^>]+disabled/)
 assert.match(results(new Game(120,2),{},false),/Enter Pyramids/)
 for(const key of ['solo120','duo120']){
  assert.equal(restoreProgress({worlds:4,unlocked:120,best:{[key]:{score:55,time:44}}},false).unlocked,121)
 }
 assert.equal(restoreProgress({worlds:4,unlocked:120,best:{}},false).unlocked,120)
})

test('30 unique tombs have remote pairs of spikes and half have four linked stone doors',()=>{
 const mazes=new Set()
 for(let n=121;n<=150;n++){
  const m=generate(n),{cells,temple}=m
  mazes.add(cells.map(c=>c.wall?'#':c.gate?'|':'.').join(''))
  assert.ok(!m.logs&&!m.log&&!m.water)
  assert.ok(temple.plates.length>=3)
  assert.ok(m.spawns.some(s=>s.kind==='mummy')&&m.spawns.some(s=>s.kind==='beetle'))
  for(const p of temple.plates){
    assert.equal(p.targets.length,2)
    assert.ok(p.targets.every(id=>distance(cells[id],cells[p.id])>=5))
    assert.ok(cells[p.targets[0]].edges.includes(p.targets[1]))
  }
  assert.equal(temple.gates.length,n%2===0?4:0)
  if(!temple.gates.length)continue
  for(const b of [true,false]){
   setWalls(m,b)
   assert.equal(temple.gates.filter(id=>cells[id].raised).length,2)
   for(const plate of temple.plates){
    for(const kind of ['player','mummy','beetle']){
      const access=flood(m,plate.id,kind)
      const reachable=temple.plates.filter(p=>access.has(p.id))
      assert.equal(reachable.length,2)
      const here=cells[plate.id].region,other=cells[reachable.find(p=>p!==plate).id].region
      assert.equal(here^other,b?1:2)
    }
   }
  }
 }
 assert.equal(mazes.size,30)
})

test('both gardeners and enemies activate spikes, with warning, cooldown and release before rearming',()=>{
 const g=new Game(122,2),{map:m}=g,[a,b]=g.players,plate=m.temple.plates[0]
 noEnemies(g)
 place(a,m.cells[plate.id]);place(b,m.cells[plate.targets[0]])
 g.step()
 const before=b.score
 assert.equal(plate.last,1)
 advance(g,WARNING-1)
 assert.equal(b.dead,0)
 g.step()
 assert.equal(b.dead,HZ)
 assert.equal(b.score,before+SCORE.catch)
 assert.equal(b.catches,1)
 advance(g,HZ)
 assert.equal(at(m,b).i,m.start)
 place(a,a.home);g.step();place(a,m.cells[plate.id]);g.step()
 assert.equal(plate.last,1)
 advance(g,PLATE_COOLDOWN)
 assert.equal(m.revision,1)
 place(a,a.home);g.step();place(a,m.cells[plate.id]);g.step()
 assert.equal(m.revision,2)
 const h=new Game(121),p=h.map.temple.plates[0]
 place(h.chasers[0],h.map.cells[p.id]);h.step()
 assert.equal(p.last,h.tick)
})

test('spike hits disable both enemy kinds for exactly five seconds without a second hit',()=>{
 const g=new Game(121,2),{map:m}=g,p=m.temple.plates[0]
 place(g.players[0],m.cells[p.id])
 g.step()
 advance(g,WARNING-1)
 g.chasers.forEach((a,i)=>place(a,m.cells[p.targets[i]]))
 g.step()
 assert.equal(STUN,5*HZ)
 const positions=g.chasers.map(a=>[a.x,a.y])
 assert.ok(g.chasers.every(a=>!active(a)&&a.stun===STUN&&a.speed===0))
 advance(g,SPIKES+1)
 place(g.players[1],m.cells[p.targets[0]])
 advance(g,STUN-SPIKES-2)
 assert.deepEqual(g.chasers.map(a=>[a.x,a.y]),positions)
 assert.equal(g.players[1].catches,0)
 g.step()
 assert.ok(g.chasers.every(active))
 advance(g,25)
 assert.ok(g.chasers.every((a,i)=>a.x!==positions[i][0]||a.y!==positions[i][1]))
})

test('any switch flips every gate once, returning all occupants to their own approach without damage',()=>{
 for(const flipped of [true,false])for(let index=0;index<4;index++){
   const g=new Game(122,2),{map:m}=g,{cells,temple}=m
   setWalls(m,flipped)
   const before=temple.gates.map(i=>cells[i].raised)
   const gate=cells[temple.gates.find(i=>!cells[i].raised)]
   const banks=gate.edges.map(i=>cells[i]).filter(c=>c.required)
   const actors=[g.players[1],g.chasers[1]]
   for(const [k,a] of actors.entries()){
     place(a,banks[k]);rememberFloor(m,a)
     place(a,gate)
   }
   place(g.players[0],cells[temple.plates[index].id])
   place(g.chasers[0],cells[temple.plates[(index+1)%4].id])
   g.tick++;triggerPlates(g)
   assert.equal(m.revision,1)
   assert.deepEqual(temple.gates.map(i=>cells[i].raised),before.map(x=>!x))
   for(const [k,a] of actors.entries()){
     assert.equal(at(m,a),banks[k])
     assert.ok(active(a)&&!a.stun&&!a.catches)
     assert.ok(blocked(g,a,gate.x,gate.y))
     assert.ok(!canCross(m,banks[k].i,gate.i,a.kind))
   }
 }
})

test('mummy sight is cardinal and blocked by stone and by raised gates',()=>{
 const g=new Game(122),m=g.map,a=g.chasers[1],p=g.players[0]
 const gate=m.cells[m.temple.gates[0]],banks=gate.edges.map(j=>m.cells[j]).filter(c=>c.required)
 place(a,banks[0]);place(p,banks[1])
 setWalls(m,false)
 assert.equal(sightLine(g,a),null)
 setWalls(m,true)
 assert.ok(sightLine(g,a))
 for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
   const origin={x:10,y:6}
   place(a,origin)
   for(let k=0;k<=5;k++)Object.assign(m.cells[(6+dy*k)*m.w+10+dx*k],{walkable:true,wall:false,raised:false})
   place(p,{x:10+dx*5,y:6+dy*5})
   assert.deepEqual(sightLine(g,a),{dx,dy})
   Object.assign(m.cells[at(m,a).i+dx+dy*m.w],{walkable:false,wall:true})
   assert.equal(sightLine(g,a),null)
 }
 place(p,{x:11,y:7});assert.equal(sightLine(g,a),null)
})

test('mummies wait at a wall for at most ten seconds and dash exactly six tiles at gardener speed',()=>{
 const g=new Game(121),m=g.map,a=g.chasers[1],p=g.players[0]
 const origin={x:2,y:1}
 for(let x=1;x<=14;x++)Object.assign(m.cells[m.w+x],{walkable:true,wall:false})
 place(a,origin);g.rand=()=>0
 chase(g,a)
 assert.equal(a.state,'waiting')
 assert.ok(a.ambushUntil<=10*HZ)
 g.tick=a.ambushUntil
 chase(g,a)
 assert.notEqual(a.state,'waiting')
 place(a,origin);a.hideAfter=0;chase(g,a)
 place(p,{x:12,y:1})
 g.tick++
 chase(g,a)
 assert.equal(a.state,'sprinting')
 assert.ok(Math.abs(a.x-origin.x-SPEED/HZ)<1e-7)
 for(let k=0;k<50&&a.sprint;k++){g.tick++;chase(g,a)}
 assert.ok(Math.abs(a.x-origin.x-6)<1e-6)
 assert.equal(a.speed,m.spec.speed*ENEMIES.mummy.speed)
})

test('joining clients reconstruct linked walls, traps, cooldowns, daze and mummy states',()=>{
 const g=new Game(150,2),{map:m}=g,p=m.temple.plates[0]
 const replica=new Replica()
 place(g.players[0],m.cells[p.id])
 g.step()
 advance(g,WARNING-1)
 place(g.chasers[0],m.cells[p.targets[0]])
 g.step()
 const packet=JSON.parse(JSON.stringify({...snapshot(g,1,false),seq:1}))
 assert.ok(replica.accept(packet))
 const guest=replica.game
 assert.deepEqual(guest.map.temple,m.temple)
 assert.deepEqual(guest.map.temple.gates.map(i=>guest.map.cells[i].raised),m.temple.gates.map(i=>m.cells[i].raised))
 assert.equal(guest.chasers[0].stun,STUN)
 assert.equal(guest.chasers[1].state,g.chasers[1].state)
 packet.temple.stun[0]=999
 assert.ok(!replica.accept({...packet,seq:2}))
})

// Plan through both wall arrangements. A solo player can wait for a plate
// to rearm or for spikes to retract before taking the next step.
function nextStep(m,from){
 const {cells,temple}=m
 const queue=[{i:from,flipped:temple.flipped}]
 const visited=new Set()
 for(const {i,flipped,first} of queue){
   const id=i+(flipped?cells.length:0)
   if(visited.has(id))continue
   visited.add(id)
   const c=cells[i]
   if((c.required&&!c.grown)||c.exit)return cells[first]
   for(const j of c.edges){
     const dest=cells[j]
     if(!dest.walkable||(dest.exit&&!m.open))continue
     if(dest.gate&&(temple.gates.indexOf(j)<2)!==flipped)continue
     queue.push({i:j,flipped:dest.object==='plate'&&!flipped||dest.object!=='plate'&&flipped,first:first??j})
   }
 }
}
test('a solo player completes all 30 levels through real movement, plate flips and timed spikes',()=>{
 for(let n=121;n<=150;n++){
   const g=new Game(n),m=g.map,p=g.players[0]
   noEnemies(g)
   for(let k=0;k<900&&!g.finished;k++){
     if(g.bloom&&!m.open){advance(g,55);continue}
     const target=nextStep(m,at(m,p).i)
     assert.ok(target,'level '+n+' at '+g.progress+'%')
     for(const plate of m.temple.plates){
       if(plate.last==null)continue
       const delay=target.i===plate.id?PLATE_COOLDOWN:plate.targets.includes(target.i)?WARNING+SPIKES:0
       advance(g,Math.max(0,delay-(g.tick-plate.last)))
     }
     for(let j=0;j<24&&distance(target,p)>.1&&!g.finished;j++){
       const norm=Math.max(.25,distance(target,p))
       g.step([[(target.x-p.x)/norm,(target.y-p.y)/norm]])
     }
     assert.equal(at(m,p),target)
   }
   assert.ok(g.finished,'level '+n)
   assert.equal(p.catches,0)
   assert.equal(g.progress,100)
 }
})

test('Egyptian enemies and mechanisms have their own SVGs',async()=>{
 const root=new URL('../assets/pyramids/',import.meta.url)
 const art=JSON.parse(await readFile(new URL('manifest.json',root),'utf8'))
 for(const key of ['chaser.beetle.body','chaser.mummy.body','effect.dazed','wall.rising','plate.0','trap.spikes'])assert.ok(art[key])
 assert.ok(!art['character.gardener.one.body'])
 for(const item of Object.values(art))assert.match(await readFile(new URL(item.src,root),'utf8'),/^<svg/)
})
