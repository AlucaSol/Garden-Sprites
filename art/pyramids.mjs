// Original vector masters. Rebuild with node art/pyramids.mjs.
import { writeFileSync, mkdirSync } from 'node:fs'
import { random } from '../src/levels.js'
const out = new URL('../assets/pyramids/', import.meta.url)
mkdirSync(out, { recursive: true })
const rand = random(27193),
  manifest = {}
const ink = '#20223b',
  white = '#fff9df',
  gold = '#ffcb4c'
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const P = (d, f, s = 'none', w = 3) => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`
const O = (x, y, r, h, f, s = 'none', w = 3) =>
  `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`
const G = (tr, body) => `<g transform="${tr}">${body}</g>`
const R = (x, y, w, h, r, f, s = 'none', t = 3) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${s}" stroke-width="${t}"/>`
const pair = (b) => b + G('translate(100 0) scale(-1 1)', b)
function asset(key, body) {
  const src = key.replaceAll('.', '-') + '.svg'
  manifest[key] = { src }
  writeFileSync(
    new URL(src, out),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="200" height="200" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`,
  )
}
const blue='#155989',aqua='#43ddd0',dark='#112f55',rust='#753b24'
const line=(d,s,w=3)=>P(d,'none',s,w)
const ankh=O(50,34,11,14,'none',gold,6)+line('M50 49V78M33 54H67',gold,6)
const reed=P('M50 80Q42 46 18 34Q46 29 50 58Q55 29 82 34Q57 47 50 80Z',aqua)+P('M50 51L41 31L50 16L59 31Z',gold)
const eye=P('M19 45Q50 14 81 45Q50 71 19 45Z',white)+O(50,43,11,11,dark)+line('M44 57V76M59 56Q79 78 81 64',gold,5)
const sun=rep(8,i=>G('rotate('+i*45+' 50 50)',line('M50 19V26',gold,5)))+O(50,50,16,16,'#ff703a',gold,4)
const glyphs=[ankh,reed,eye,sun]
asset('tile.lawn',R(0,0,100,100,0,'#211634')+O(18,40,1.4,1.4,'#ac7a55')+O(75,78,1,1,'#ffd390'))
asset('decor.star',P('M49 9L57 40L83 50L57 58L50 90L43 58L16 50L43 42Z',gold))
for(let i=0;i<4;i++){
 const suffix=i?'.'+i:''
 const dust=rep(10,()=>O(rand()*94+3,rand()*94+3,rand()*2+1,rand()*1.5+1,rand()<.5?'#ba743e61':'#fff5c589'))
 asset('tile.path.dirt'+suffix,R(0,0,100,100,0,'#e6ad63')+R(1,1,98,98,5,['#ffdc92','#ffda8a','#ffde97','#ffd68b'][i])+
 line('M7 5H91M4 8V90','#fff2b6',2)+dust+(i===2?line('M70 99L75 90L68 83L79 71M75 90L91 85','#d99c5d',2):''))
 asset('tile.path.grass'+suffix,R(0,0,100,100,0,'#4baf75')+R(1,1,98,98,7,'#80d578')+
 rep(6,()=>G(`translate(${4+rand()*88} ${5+rand()*88})`,P('M0 5L-6 -3L0 1L1 -9L5 0L11 -4L6 6',rand()>.5?'#4aba70':'#c1eb7b'))))
}
function block(f,light,edge){
 return R(1,1,98,98,10,'#603225',ink,3)+R(1,1,98,87,9,edge,rust,3)+R(5,4,90,76,6,f)+
 line('M7 75V12Q7 7 12 7H90',light,6)+line('M12 84H88L94 75V10','#74351f91',5)
}
for(const [i,shape] of ['corner','straight','end','junction'].entries()){
 const stone=block('#c77b3b','#ffce70','#914523')
 const relief=[
  line('M6 41H94M38 7V41M67 41V80','#8c462a',4)+line('M9 44H90M41 9V38M70 44V78','#eca057',3),
  line('M7 42H94M69 7V42M29 42V80','#8b4026',4)+line('M9 45H90M72 9V39M32 44V77','#efa960',3),
  R(19,12,62,61,6,'#a8562d','#e8a356',3)+line('M32 28H68M32 41H68M32 54H68','#efa955',5),
  P('M50 9L85 44L50 78L15 44Z','#87422c',gold,3)+P('M50 22L72 44L50 66L28 44Z','#d69146')
 ][i]
 asset('wall.hedge.'+shape,stone+relief)
}
asset('wall.rim',block('#17516a',gold,'#182944')+line('M7 22H94M6 64H94',gold,5)+rep(4,i=>R(11+i*21,28,14,30,2,i%2?'#ef8651':'#44ccd2',ink,2)))
asset('wall.seal',block('#bb6639',gold,'#915030')+
 P('M13 70L50 13L88 70Z','#f5ae45',rust,4)+P('M50 13L88 70H56Z','#80402a')+line('M42 28H58',white,4))
asset('decor.horizon',
 O(50,51,9.4,50,'#9b523d')+O(50,51,8,43,'#ec8644')+O(50,51,6.8,37,'#ffd26a')+
 P('M0 100L25 24L38 72L68 51L88 77L100 100Z','#62334a')+
 [ [21,53,15],[61,37,14],[40,9,20],[78,62,12] ].map(([x,y,w])=>
 P(`M${x-w} 100L${x} ${y}L${x+w} 100Z`,'#d47c45')+
 P(`M${x} ${y}L${x+w} 100H${x-1}Z`,'#723547')+
 P(`M${x} ${y}l${w*.17} ${(100-y)*.17}h${-w*.34}Z`,gold)
 ).join('')+P('M0 100Q12 81 34 91T67 87T100 100','#47223a'))
asset('decor.wings',pair(rep(8,i=>P(`M${3+i*5} ${16+i*3}l5 2 4 ${19+i*3} -5 -5Z`,i%2?gold:'#4cc9c8',ink,1.1)))+
 O(50,51,8,33,'#ed772b',gold,2)+O(50,51,4,18,gold))

asset('wall.rising',block('#206980',gold,dark)+R(11,11,78,62,4,'#153553',gold,3)+line('M25 57L50 40L75 57M25 39L50 22L75 39',aqua,7))
asset('wall.lowered',R(3,3,94,94,9,'#e6c07d','#1f706e',4)+line('M12 10H88M12 90H88','#0c8788',5)+line('M31 31L50 45L69 31M31 51L50 65L69 51','#076563',6))
asset('safe.thorns.closed',line('M12 50H88',dark,13)+line('M12 50H88',aqua,7)+pair(O(12,50,8,9,gold,ink,3)))
asset('exit.closed',block(blue,gold,ink)+G('translate(5 -1) scale(.9)',eye))
asset('exit.open',O(50,50,46,46,aqua,ink,4)+O(50,50,38,38,dark,gold,5)+P('M23 48L50 20L78 48H61V78H39V48Z',white))
for(const [key,f] of [['pink','#fc4c92'],['blue','#488cef'],['yellow','#ffb217']]){
 asset('decor.flower.'+key,rep(7,i=>G('rotate('+i*360/7+' 50 50)',P('M50 53Q20 30 50 2Q80 30 50 53Z',f,dark,3)))+O(50,50,13,13,white,gold,4))
}
// Polished scarab carapace seen directly from above, with six articulated legs drawn in-game.
asset('chaser.beetle.body',
 pair(line('M37 24Q18 11 36 4L34 13L43 21',ink,5))+
 O(50,24,21,17,'#163762',ink,4)+O(50,54,34,38,dark,ink,4)+
 pair(P('M48 40Q14 25 18 62Q23 86 47 90Z','#129886',ink,3)+
 P('M43 43Q20 37 23 60Q29 51 40 53Z','#5ee8c6')+
 line('M22 64Q29 78 46 80',blue,7))+
 P('M17 35Q24 13 50 15Q78 14 83 35Q53 54 17 35Z',blue,ink,4)+
 line('M21 35Q51 52 79 35M50 47V86',gold,4)+O(50,33,8,9,'#ee6237',gold,3))
// Outstretched arms, overlapping linen coils and a lapis collar. No frontal features.
const arm=R(5,9,17,54,9,'#e1bd86',ink,4)+O(13,13,9,9,white,ink,3)+
 [19,30,42,54].map(y=>line('M7 '+y+'l13 -3','#fff2cb',7)).join('')+R(4,23,19,9,2,blue,gold,2)
asset('chaser.mummy.body',
 O(50,64,36,29,'#d7ae77',ink,4)+pair(arm)+
 P('M17 56Q49 102 83 56L81 70Q52 108 19 70Z',blue,ink,4)+line('M24 70Q50 93 76 70',gold,4)+
 O(50,43,30,32,'#b38864',ink,4)+
 P('M23 36Q26 8 58 14Q74 19 77 39L69 65Q47 82 27 60Z','#ffe6b3')+
 line('M27 27Q48 33 72 22M23 39Q46 46 77 33M24 51Q50 60 76 46M29 62Q48 68 69 58','#aa7651',3)+
 P('M29 22Q45 43 76 53L70 63Q37 49 24 32Z',white,'#ae8048',2)+
 P('M22 43Q53 35 69 21L77 32Q46 51 23 55Z',white,'#ac7853',2)+O(50,80,6,6,aqua,gold,3))
asset('effect.dazed',P('M50 5L63 35L96 39L71 61L78 94L50 76L21 94L29 61L4 39L37 35Z','#ffef65','#7c3926',7)+P('M51 21L55 42L36 46L46 38Z',white))
for(const [i,color] of ['#a03329','#096860','#643384','#1c498b'].entries()){
 asset('plate.'+i,O(50,55,45,42,'#602c23',ink,4)+O(50,46,44,42,color,gold,5)+O(50,46,36,34,'none','#fff8c799',2)+glyphs[i])
 asset('trap.'+i,R(6,9,88,82,9,'#61362a',ink,3)+R(10,13,80,74,5,color,gold,3)+
 pair([28,50,72].map(y=>O(23,y,7,7,ink,'#ffcf85',2)).join(''))+G('translate(21 20) scale(.58)',glyphs[i]))
}
asset('trap.spikes',rep(2,j=>rep(3,i=>G(`translate(${6+i*29} ${4+j*40})`,P('M0 40L13 0L26 40Z','#c3dce3',ink,3)+P('M4 37L13 6L12 37Z',white)))))
writeFileSync(new URL('manifest.json',out),JSON.stringify(manifest,null,2)+'\n')
