const {chromium}=require(process.env.LOCALAPPDATA+'/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
 try{
 const ctx=await browser.newContext({viewport:{width:1280,height:800}});
 const wait=ms=>new Promise(r=>setTimeout(r,ms))
 async function tab(){let p=await ctx.newPage();p.setDefaultTimeout(7000);p.on('console',m=>{if(m.type()!=='debug')console.log('console',m.type(),m.text().slice(0,118))});p.on('pageerror',e=>console.error('ERROR',e));await p.goto('http://127.0.0.1:8080');await p.waitForSelector('[data-cmd=local]');await p.evaluate(async()=>{const {Renderer}=await import('./src/render.js');const render=Renderer.prototype.render;Renderer.prototype.render=function(...args){window.renderer=this;window.game=args[0];window.framesDrawn=(window.framesDrawn||0)+1;return render.apply(this,args)}});return p}
 const page=await tab(),click=(cmd,p=page)=>p.locator('[data-cmd="'+cmd+'"]').click(), shot=async(name,p=page)=>{await wait(100);await p.screenshot({path:'.'+name+'.png'})}
 const start=async(n,mode='duo')=>{await page.evaluate(n=>localStorage.setItem('garden.sprites.1',JSON.stringify({worlds:5,unlocked:150,selected:n,best:{}})),n);const p=await tab();await click('local',p);await click(mode,p);await p.waitForFunction(n=>window.game?.map?.n===n,n);await p.evaluate(()=>game.countdown=0);return p}
 const p=await start(150);await wait(900);await shot("pyr",p);const q=await start(91,'solo');await wait(400);await shot('pirates',q);await click('debug');await click('levels');await page.click('[data-cmd=world][data-value="121"]');await shot('list')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
