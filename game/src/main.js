// PETALPOST KART GRAND TOUR — 20 circuits x 2 directions = 40 layouts,
// 16 racers, 12 items, 9 surfaces, 8 weathers, 4 cups, 144 medals.
// Original kart racer set in Bramblewick Vale: drift through petal gates
// to grow your Bloom Chain, bank petals at the finish line each lap, and
// deliver the morning seed-post before the other fifteen couriers.
import { CIRCUITS, CUPS, RACERS, ITEMS, FEATS, POINTS, CLASSES,
         surfaceById, weatherById } from './data.js';
import { buildTrack, pointAt, nearest, rng } from './track.js';
import { ensureAudio, engineSound, sfx, toggleMute } from './audio.js';

const cv = document.getElementById('game'), g = cv.getContext('2d');
const W = 1280, H = 720;
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const fmtT = s => { if(!isFinite(s)) return '--:--.-';
  const m=Math.floor(s/60), r=s-m*60; return m+':'+r.toFixed(1).padStart(4,'0'); };

// ---- persistent progress: medals, feats, unlocks -------------------------
let save = { medals:{}, feats:{}, best:{} };
try { save = Object.assign(save, JSON.parse(localStorage.getItem('petalpost')||'{}')); } catch(e){}
const persist = () => { try{ localStorage.setItem('petalpost', JSON.stringify(save)); }catch(e){} };
const medalCount = () => Object.values(save.medals).reduce((a,b)=>a+b,0)
  + Object.keys(save.feats).length;

// ---- selection state ------------------------------------------------------
const sel = { mode:'cup', cup:0, circuit:0, racer:0, cls:1, reverse:false,
              weather:null, laps:null, screen:'menu', tab:'race' };
let buttons = [];
let race = null, demo = null, lastTs = 0, menuT = 0;

function makeKart(racer, slot, isPlayer){
  return { racer, slot, isPlayer, x:0,y:0, angle:0, vx:0,vy:0, speed:0,
    prog:0, idx:0, lat:0, lap:1, finished:false, finishTime:0,
    item:null, shield:0, boost:0, ghost:0, magnet:0, double:0, sun:0,
    wobble:0, slow:0, chain:1, petals:0, banked:0, itemsUsed:0,
    lapStart:0, bestLap:Infinity, lastLap:0, cleanLap:true, scrapes:0,
    aiLat:(slot%4-1.5)*26, aiSkill:.9+((slot*37)%10)/55, trail:[] };
}

function setupRace(circuitIdx, opts={}){
  const circuit = CIRCUITS[circuitIdx];
  const reverse = opts.reverse ?? sel.reverse;
  const track = buildTrack(circuit, reverse);
  const weather = weatherById(opts.weather || sel.weather || circuit.weather);
  const surface = surfaceById(circuit.surface);
  const cls = CLASSES[sel.cls];
  const order = RACERS.map(r=>r.idx).filter(i=>i!==sel.racer);
  const rand = rng(circuit.seed*31 + (reverse?7:3));
  for (let i=order.length-1;i>0;i--){ const j=Math.floor(rand()*(i+1));
    [order[i],order[j]]=[order[j],order[i]]; }
  const grid = [sel.racer, ...order];
  // Player starts mid-grid in cups, at the back in the finale: earning
  // first place is the game, and "last to first" is a real feat.
  const playerSlot = opts.playerSlot ?? (circuitIdx===19 ? 15 : 7);
  const slots = grid.slice(); slots.splice(0,1); slots.splice(playerSlot,0,sel.racer);
  const karts = slots.map((ri,slot)=>{
    const k = makeKart(RACERS[ri], slot, ri===sel.racer);
    const row = Math.floor(slot/2), col = slot%2;
    const at = -14 - row*17, lat = col? 34 : -34;
    const p = pointAt(track, at, lat);
    k.x=p.x; k.y=p.y; k.angle=Math.atan2(p.ty,p.tx);
    k.prog=at; k.idx=((Math.round(at)%track.N)+track.N)%track.N; k.lat=lat;
    return k;
  });
  race = { circuit, track, weather, surface, cls, reverse, karts,
    player: karts.find(k=>k.isPlayer), state:'count', count:3.999,
    time:0, laps: opts.laps || sel.laps || circuit.laps, msg:'', msgT:0,
    slicks:[], particles:[], cupRace: opts.cupRace ?? -1,
    cupPoints: opts.cupPoints || null, results:null, demo:!!opts.demo,
    startedLast: playerSlot===15, order:[...karts] };
  return race;
}

function raceOrder(){
  return [...race.karts].sort((a,b)=>
    (b.finished?1e9-b.finishTime:b.prog) - (a.finished?1e9-a.finishTime:a.prog));
}
function say(msg, t=2.4){ race.msg=msg; race.msgT=t; }

// ---- items ----------------------------------------------------------------
function giveItem(k){
  const pos = raceOrder().indexOf(k)+1;
  const pool = pos<=3 ? ['boost','shield','honey','repair','magnet','double']
    : pos<=8 ? ITEMS.map(i=>i.id)
    : ['sunbeam','gust','spring','boost','bell','cloud','ghost','double'];
  k.item = pool[Math.floor(Math.random()*pool.length)];
  if (k.isPlayer){ sfx.item(); say('Got '+ITEMS.find(i=>i.id===k.item).name+' — press E'); }
}
function useItem(k){
  if (!k.item || k.finished) return;
  const id=k.item; k.item=null; k.itemsUsed++;
  const order=raceOrder(), pos=order.indexOf(k);
  if (id==='boost') k.boost=Math.max(k.boost,1.6);
  if (id==='gust') k.boost=Math.max(k.boost,3.0);
  if (id==='spring'){ k.boost=Math.max(k.boost,1.1); k.vx+=Math.cos(k.angle)*260; k.vy+=Math.sin(k.angle)*260; }
  if (id==='shield') k.shield=9;
  if (id==='magnet') k.magnet=9;
  if (id==='double') k.double=14;
  if (id==='ghost') k.ghost=5;
  if (id==='sunbeam'){ k.sun=5; k.boost=Math.max(k.boost,2.6); }
  if (id==='repair'){ k.wobble=0; k.slow=0; k.boost=Math.max(k.boost,.8); }
  if (id==='honey') race.slicks.push({x:k.x-Math.cos(k.angle)*34,
    y:k.y-Math.sin(k.angle)*34, owner:k, t:22});
  if (id==='cloud' && order[pos-1]) hitKart(order[pos-1],'rain cloud');
  if (id==='bell') for (const o of race.karts)
    if (o!==k && Math.hypot(o.x-k.x,o.y-k.y)<230) hitKart(o,'hand bell');
  if (k.isPlayer){ sfx.use(); }
}
function hitKart(k, what){
  if (k.shield>0 || k.sun>0 || k.ghost>0){ k.shield=0;
    if (k.isPlayer) say('Leaf Shield blocked the '+what+'!'); return; }
  k.wobble=Math.max(k.wobble,1.1); k.slow=Math.max(k.slow,1.4);
  if (k.isPlayer){ sfx.bump(); say('Wobbled by a '+what+'!'); }
}

// ---- simulation -----------------------------------------------------------
const keys={};
addEventListener('keydown',e=>{ keys[e.key.toLowerCase()]=true;
  if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(e.key.toLowerCase())) e.preventDefault();
  ensureAudio();
  if (e.key.toLowerCase()==='m') say(toggleMute()?'Muted':'Sound on');
  if (race && race.state==='race' && (e.key.toLowerCase()==='e' || e.key==='Control')) useItem(race.player);
  if (e.key==='Escape' && race && !race.demo){ race=null; sel.screen='menu'; setupDemo(); }
  if (e.key.toLowerCase()==='p' && race) race.paused=!race.paused;
});
addEventListener('keyup',e=>{ keys[e.key.toLowerCase()]=false; });
cv.addEventListener('pointerdown',e=>{
  ensureAudio();
  const r=cv.getBoundingClientRect();
  const x=(e.clientX-r.left)*W/r.width, y=(e.clientY-r.top)*H/r.height;
  for (const b of buttons) if (x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h){ sfx.click(); b.fn(); return; }
});

function stepKart(k, dt, input){
  const tr=race.track, surf=race.surface, wth=race.weather;
  const near=nearest(tr,k.x,k.y,k.idx);
  let dIdx=near.idx-k.idx;
  if (dIdx> tr.N/2) dIdx-=tr.N; if (dIdx<-tr.N/2) dIdx+=tr.N;
  const prevProg=k.prog;
  k.prog+=dIdx; k.idx=near.idx; k.lat=near.lat;
  const offRoad=Math.abs(near.lat)>tr.roadHalf;
  const grip=surf.grip*wth.grip*(0.82+k.racer.grip*0.035);
  const top=(330+k.racer.speed*13)*race.cls.speed*(k.boost>0?1.42:1)
    *(offRoad? surf.off : 1)*(k.slow>0?.55:1);
  const fwd={x:Math.cos(k.angle),y:Math.sin(k.angle)};
  const fSpeed=k.vx*fwd.x+k.vy*fwd.y;
  if (input.throttle) { k.vx+=fwd.x*(150+k.racer.accel*22)*dt; k.vy+=fwd.y*(150+k.racer.accel*22)*dt; }
  if (input.brake) { k.vx-=fwd.x*300*dt; k.vy-=fwd.y*300*dt; }
  const steer=input.steer*(input.drift?1.75:1.12)*(k.wobble>0?.45:1);
  k.angle+=steer*dt*clamp(Math.abs(fSpeed)/190,0,1.25)*Math.sign(fSpeed||1)*grip;
  if (k.wobble>0) k.angle+=Math.sin(race.time*17+k.slot)*1.5*dt;
  // Grip: kill lateral velocity, less while drifting (that is the drift).
  const latV={x:-fwd.y,y:fwd.x};
  const lSpeed=k.vx*latV.x+k.vy*latV.y;
  const kill=clamp((input.drift?1.7:7.5)*grip*dt,0,1);
  k.vx-=latV.x*lSpeed*kill; k.vy-=latV.y*lSpeed*kill;
  const drag=offRoad?1.15:.22;
  k.vx*=Math.exp(-drag*dt); k.vy*=Math.exp(-drag*dt);
  const sp=Math.hypot(k.vx,k.vy);
  if (sp>top){ k.vx*=top/sp; k.vy*=top/sp; }
  k.speed=sp; k.drifting=!!input.drift && Math.abs(input.steer)>0 && sp>150;
  k.x+=k.vx*dt; k.y+=k.vy*dt;
  for (const t of ['boost','shield','ghost','magnet','double','sun','wobble','slow'])
    if (k[t]>0) k[t]-=dt;
  // Lap / finish / banking petals at the line.
  const lapNow=Math.floor(k.prog/tr.N)+1;
  if (lapNow>k.lap && prevProg>=0){
    const lapTime=race.time-k.lapStart; k.lastLap=lapTime;
    if (lapTime>8) k.bestLap=Math.min(k.bestLap,lapTime);
    k.lapStart=race.time;
    if (k.petals>0){ const banked=k.petals*k.chain; k.banked+=banked;
      if (k.isPlayer){ k.boost=Math.max(k.boost,clamp(banked/38,.4,2.6));
        sfx.bank(banked); say('Banked '+banked+' petals (chain x'+k.chain+') — boost!'); }
      k.petals=0; }
    k.chain=1;
    if (lapNow>race.laps && !k.finished){ k.finished=true; k.finishTime=race.time;
      if (k.isPlayer) finishRace(); }
    else if (k.isPlayer){ sfx.lap();
      say(lapNow===race.laps?'Final lap — deliver that post!':'Lap '+lapNow+' of '+race.laps); }
    k.cleanLap=true;
  }
  k.lap=Math.min(lapNow, race.laps);
  if (offRoad && sp>210 && k.isPlayer){ k.cleanLap=false; }
}

function aiInput(k){
  const tr=race.track;
  const look=14+ k.speed*.055;
  const wob=Math.sin(race.time*.5+k.slot*1.7)*20;
  const target=pointAt(tr, k.prog+look, clamp(k.aiLat+wob,-52,52));
  const want=Math.atan2(target.y-k.y,target.x-k.x);
  let da=want-k.angle; while(da>Math.PI)da-=2*Math.PI; while(da<-Math.PI)da+=2*Math.PI;
  const ahead=pointAt(tr,k.prog+34,0);
  const playerProg=race.player.prog;
  const rubber=clamp(1+(playerProg-k.prog)/2600,.9,1.1);
  const cornerSpeed=clamp(1.18-ahead.curve*1.5,.52,1.05);
  const desired=race.cls.ai*k.aiSkill*rubber*cornerSpeed;
  return { throttle: k.speed < 430*desired, brake: Math.abs(da)>.85 && k.speed>260,
    steer: clamp(da*1.9,-1,1), drift: Math.abs(da)>.5 && k.speed>240 };
}
function playerInput(){
  if (race.demo || SHOT) return aiInput(race.player);
  return { throttle: keys['w']||keys['arrowup'],
    brake: keys['s']||keys['arrowdown'],
    steer: (keys['a']||keys['arrowleft']?-1:0)+(keys['d']||keys['arrowright']?1:0),
    drift: keys[' ']||keys['shift'] };
}

function stepRace(dt){
  if (!race || race.paused) return;
  if (race.state==='count'){
    const before=Math.ceil(race.count);
    race.count-=dt;
    const after=Math.ceil(race.count);
    if (after!==before && after>=0) sfx.count(after===0);
    if (race.count<=0){ race.state='race'; race.karts.forEach(k=>k.lapStart=0);
      say('GO! Drift the petal gates, bank at the line!',2.6); }
    return;
  }
  if (race.state!=='race') return;
  race.time+=dt; if (race.msgT>0) race.msgT-=dt;
  for (const k of race.karts){
    if (k.finished){ // victory lap cruise
      stepKart(k,dt,{throttle:k.speed<190,brake:false,steer:aiInput(k).steer,drift:false});
      continue;
    }
    stepKart(k,dt, k.isPlayer?playerInput():aiInput(k));
    if (!k.isPlayer && k.item && Math.random()<dt*.25) useItem(k);
  }
  // Soft kart-to-kart contact (weight matters, nobody flies off).
  for (let i=0;i<race.karts.length;i++) for (let j=i+1;j<race.karts.length;j++){
    const a=race.karts[i], b=race.karts[j];
    if (a.ghost>0||b.ghost>0) continue;
    const dx=b.x-a.x, dy=b.y-a.y, d=Math.hypot(dx,dy);
    if (d>0 && d<40){ const push=(40-d)/2, ux=dx/d, uy=dy/d;
      const wa=a.racer.weight, wb=b.racer.weight;
      a.x-=ux*push*wb/(wa+wb)*2; a.y-=uy*push*wb/(wa+wb)*2;
      b.x+=ux*push*wa/(wa+wb)*2; b.y+=uy*push*wa/(wa+wb)*2;
      if ((a.isPlayer||b.isPlayer) && Math.abs(a.speed-b.speed)>130){
        sfx.bump(); race.player.cleanLap=false; race.player.scrapes++; }
    }
  }
  const tr=race.track, p=race.player;
  // Item boxes, petals, gates, slicks.
  for (const box of tr.boxes){ if (box.taken>0){ box.taken-=dt; continue; }
    for (const k of race.karts){ if (k.item) continue;
      const bp=pointAt(tr,box.at,box.lat);
      if (Math.hypot(k.x-bp.x,k.y-bp.y)<34){ box.taken=6; giveItem(k); break; } } }
  for (const pet of tr.petals){ if (pet.taken>0){ pet.taken-=dt; continue; }
    const pp=pointAt(tr,pet.at,pet.lat);
    const reach=p.magnet>0?130:36;
    if (Math.hypot(p.x-pp.x,p.y-pp.y)<reach){ pet.taken=9;
      p.petals+= p.double>0?2:1; sfx.petal(p.chain); } }
  for (const gate of tr.gates){
    const gp=pointAt(tr,gate.at,gate.lat);
    if (Math.hypot(p.x-gp.x,p.y-gp.y)<52 && race.time-gate.hit>4){
      gate.hit=race.time;
      if (p.drifting){ p.chain=Math.min(5,p.chain+1); p.petals+=3;
        sfx.gate(p.chain); say('Bloom gate while drifting — chain x'+p.chain+'!'); }
      else { p.petals+=2; say('Petal gate +2 (drift through for chain)'); }
    } }
  for (const s of race.slicks){ s.t-=dt;
    for (const k of race.karts) if (k!==s.owner && Math.hypot(k.x-s.x,k.y-s.y)<30)
      { hitKart(k,'honey slick'); s.t=0; } }
  race.slicks=race.slicks.filter(s=>s.t>0);
  // Drift petal trail + boost flames as particles.
  for (const k of race.karts){
    if (k.drifting || k.boost>0) race.particles.push({
      x:k.x-Math.cos(k.angle)*22, y:k.y-Math.sin(k.angle)*22,
      vx:-k.vx*.25+(Math.random()-.5)*40, vy:-k.vy*.25+(Math.random()-.5)*40,
      t:.7, c:k.boost>0?'#ffb84f':k.racer.color, r:k.boost>0?7:5 });
    k.trail.push({x:k.x,y:k.y}); if (k.trail.length>14) k.trail.shift();
  }
  for (const pt of race.particles){ pt.x+=pt.vx*dt; pt.y+=pt.vy*dt; pt.t-=dt; }
  race.particles=race.particles.filter(pt=>pt.t>0).slice(-420);
  race.order=raceOrder();
  if (race.karts.every(k=>k.finished) && race.state==='race') finishRace();
  engineSound(clamp(p.speed/460,0,1), p.drifting, !race.demo);
}

// ---- results, medals, cup flow -------------------------------------------
function finishRace(){
  if (race.state==='done') return;
  race.state='done';
  const order=raceOrder(), p=race.player, pos=order.indexOf(p)+1;
  // Project unfinished rivals by progress so the tower is complete.
  race.results=order.map((k,i)=>({ kart:k, pos:i+1,
    time:k.finished?k.finishTime:race.time+(race.laps*race.track.N-k.prog)/Math.max(60,k.speed)*14,
    points:POINTS[i] }));
  if (race.demo) return;
  const key=race.circuit.idx+(race.reverse?'R':'');
  const medal=pos===1?3:pos<=3?2:pos<=8?1:0;
  if (medal>(save.medals[key]||0)) save.medals[key]=medal;
  const feats=[];
  const award=(i,cond)=>{ if(cond && !save.feats[i]){ save.feats[i]=1; feats.push(FEATS[i]); } };
  award(0,true); award(1,p.chain>=3||p.banked>=30); award(2,p.banked>=75);
  award(3,p.banked>=50); award(4,pos===1 && race.results[1] && race.results[1].time-race.results[0].time<2);
  award(5,p.scrapes===0); award(6,race.startedLast&&pos===1);
  award(7,p.itemsUsed>=5); award(8,race.reverse&&pos===1);
  award(9,race.weather.id==='drizzle'&&pos===1);
  if (race.cupPoints){ for (const r of race.results)
      race.cupPoints[r.kart.racer.idx]=(race.cupPoints[r.kart.racer.idx]||0)+r.points;
    if (race.cupRace===4){ const champ=Object.entries(race.cupPoints)
        .sort((a,b)=>b[1]-a[1])[0];
      award(10, +champ[0]===sel.racer);
      award(11, +champ[0]===sel.racer && race.circuit.cup===3);
      const ck='cup'+race.circuit.cup;
      const cupMedal=+champ[0]===sel.racer?3:2;
      if (cupMedal>(save.medals[ck]||0)) save.medals[ck]=cupMedal; } }
  const bt=save.best[key]; if (!bt || p.bestLap<bt) save.best[key]=p.bestLap;
  persist();
  race.newFeats=feats; race.playerPos=pos;
  sfx.finish(pos<=3);
  sel.screen='results';
}
function startCup(cupIdx){
  sel.cup=cupIdx;
  const pts={}; RACERS.forEach(r=>pts[r.idx]=0);
  setupRace(CUPS[cupIdx].circuits[0],{cupRace:0,cupPoints:pts});
  sel.screen='race';
}
function nextCupRace(){
  const n=race.cupRace+1;
  if (n>4){ race=null; sel.screen='menu'; setupDemo(); return; }
  setupRace(CUPS[sel.cup].circuits[n],{cupRace:n,cupPoints:race.cupPoints});
  sel.screen='race';
}
function setupDemo(){
  const keep=race;
  setupRace(sel.circuit,{demo:true});
  race.state='race'; race.count=0;
  for (let i=0;i<60*14;i++) stepRace(1/60);
  demo=race; race=keep && !keep.demo ? keep : demo;
  if (sel.screen==='menu') race=demo;
}

// ---- drawing helpers ------------------------------------------------------
function rr(x,y,w,h,r){ g.beginPath(); g.moveTo(x+r,y);
  g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r);
  g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath(); }
function panel(x,y,w,h,fill='rgba(24,32,28,.88)'){
  g.fillStyle=fill; rr(x,y,w,h,14); g.fill();
  g.strokeStyle='rgba(255,240,200,.35)'; g.lineWidth=2; g.stroke(); }
function text(s,x,y,size=20,color='#fff8e7',align='left',weight=700){
  g.fillStyle=color; g.font=weight+' '+size+'px system-ui, sans-serif';
  g.textAlign=align; g.textBaseline='middle'; g.fillText(s,x,y); }
function button(x,y,w,h,label,fn,opts={}){
  buttons.push({x,y,w,h,fn});
  g.fillStyle=opts.active?'#e84f6f':(opts.fill||'rgba(255,248,231,.92)');
  rr(x,y,w,h,10); g.fill();
  if (opts.active){ g.strokeStyle='#fff3c4'; g.lineWidth=3; g.stroke(); }
  text(label,x+w/2,y+h/2,opts.size||17,opts.active?'#ffffff':'#2c3a30','center',800);
}

function drawKart(k, cam){
  const x=k.x-cam.x, y=k.y-cam.y;
  g.save(); g.translate(x,y); g.rotate(k.angle);
  if (k.ghost>0) g.globalAlpha=.45;
  g.fillStyle='rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(3,6,30,17,0,0,7); g.fill();
  g.fillStyle='#22262e';
  for (const [wx,wy] of [[16,-17],[16,17],[-17,-17],[-17,17]]){
    rr(wx-8,wy-5,16,10,4); g.fill(); }
  g.fillStyle=k.racer.color; rr(-26,-15,52,30,11); g.fill();
  g.fillStyle='rgba(255,255,255,.85)'; rr(8,-11,17,22,7); g.fill();      // nose
  g.fillStyle=k.racer.color; rr(-30,-19,9,38,4); g.fill();               // spoiler
  g.fillStyle='#2c3a30'; rr(-13,-10,20,20,7); g.fill();                  // seat
  g.beginPath(); g.arc(-3,0,10.5,0,7); g.fillStyle=k.racer.color; g.fill(); // helmet
  g.beginPath(); g.arc(-3,0,10.5,-.7,.7); g.fillStyle='#fff8e7'; g.fill();
  g.fillStyle='#2c3a30'; g.font='900 12px system-ui'; g.textAlign='center';
  g.fillText(String(k.racer.idx+1),17,1);
  if (k.shield>0||k.sun>0){ g.strokeStyle=k.sun>0?'#ffd94f':'#8fe08a';
    g.lineWidth=3.5; g.beginPath(); g.arc(0,0,38,0,7); g.stroke(); }
  g.restore();
  if (k.isPlayer){ text('▼ YOU',x,y-46,15,'#ffffff','center',900); }
  else if (Math.hypot(x-W/2,y-H/2)<430)
    text(k.racer.name.split(' ')[0],x,y-38,12,'rgba(255,248,231,.9)','center',700);
}

function drawWorld(){
  const tr=race.track, p=race.player;
  const look=clamp(p.speed*.32,0,120);
  const cam={ x:p.x+Math.cos(p.angle)*look-W/2, y:p.y+Math.sin(p.angle)*look-H/2 };
  const surf=race.surface;
  // Garden ground with mowing bands.
  g.fillStyle='#69a85e'; g.fillRect(0,0,W,H);
  g.fillStyle='rgba(255,255,255,.05)';
  for (let i=-2;i<12;i++){ const bx=((i*180 - cam.x*.999)%2160+2160)%2160-360;
    g.fillRect(bx,0,90,H); }
  const path=(width,style,dash)=>{ g.beginPath();
    tr.pts.forEach((pt,i)=>{ const x=pt.x-cam.x,y=pt.y-cam.y;
      i?g.lineTo(x,y):g.moveTo(x,y); }); g.closePath();
    g.lineWidth=width; g.strokeStyle=style; g.setLineDash(dash||[]);
    g.lineJoin='round'; g.stroke(); g.setLineDash([]); };
  path(tr.roadHalf*2+26,'#e8dcc0');            // shoulder
  path(tr.roadHalf*2,surf.road);               // road surface
  path(tr.roadHalf*2-8,'rgba(255,255,255,.06)');
  path(5,'rgba(255,248,231,.75)',[26,30]);     // centre dashes
  // Start/finish checker band + gantry.
  const s0=pointAt(tr,0,-tr.roadHalf), s1=pointAt(tr,0,tr.roadHalf);
  for (let i=0;i<10;i++){ const a=pointAt(tr,-2,-tr.roadHalf+i*15.6),
      b=pointAt(tr,2,-tr.roadHalf+i*15.6);
    g.strokeStyle=i%2?'#22262e':'#fff8e7'; g.lineWidth=15;
    g.beginPath(); g.moveTo(a.x-cam.x,a.y-cam.y); g.lineTo(b.x-cam.x,b.y-cam.y); g.stroke(); }
  g.strokeStyle='#7a4a2c'; g.lineWidth=9;
  g.beginPath(); g.moveTo(s0.x-cam.x,s0.y-cam.y-6); g.lineTo(s1.x-cam.x,s1.y-cam.y-6); g.stroke();
  const mid=pointAt(tr,0,0);
  text('🌸 PETALPOST 🌸',mid.x-cam.x,mid.y-cam.y-34,20,'#ffffff','center',900);
  // Decor (trees, houses, lanterns, hedges, flower beds).
  for (const d of tr.decor){ const x=d.x-cam.x,y=d.y-cam.y;
    if (x<-90||x>W+90||y<-90||y>H+90) continue;
    if (d.kind==='tree'){ g.fillStyle='#5d4028'; g.fillRect(x-4,y,8,16*d.s);
      g.fillStyle=d.hue<.3?'#f2a7c3':'#3f7f4a';
      g.beginPath(); g.arc(x,y-12*d.s,24*d.s,0,7); g.fill();
      g.fillStyle='rgba(255,255,255,.25)'; g.beginPath(); g.arc(x-8*d.s,y-20*d.s,10*d.s,0,7); g.fill(); }
    else if (d.kind==='house'){ g.fillStyle='#f3e2c2'; rr(x-26*d.s,y-16*d.s,52*d.s,36*d.s,4); g.fill();
      g.fillStyle='#b0503c'; g.beginPath(); g.moveTo(x-32*d.s,y-14*d.s);
      g.lineTo(x,y-38*d.s); g.lineTo(x+32*d.s,y-14*d.s); g.closePath(); g.fill();
      g.fillStyle='#7a4a2c'; g.fillRect(x-6*d.s,y+2*d.s,12*d.s,18*d.s); }
    else if (d.kind==='lamp'){ g.strokeStyle='#4a3a28'; g.lineWidth=4;
      g.beginPath(); g.moveTo(x,y+14); g.lineTo(x,y-22*d.s); g.stroke();
      g.fillStyle='#ffd94f'; g.beginPath(); g.arc(x,y-28*d.s,9*d.s,0,7); g.fill();
      g.fillStyle='rgba(255,217,79,.25)'; g.beginPath(); g.arc(x,y-28*d.s,20*d.s,0,7); g.fill(); }
    else if (d.kind==='hedge'){ g.fillStyle='#35683e'; rr(x-30*d.s,y-13*d.s,60*d.s,26*d.s,13*d.s); g.fill(); }
    else if (d.kind==='flowers'){ for(let i=0;i<7;i++){ g.fillStyle=
        ['#f28bb4','#ffd94f','#ffffff','#c49ae8'][i%4];
        g.beginPath(); g.arc(x+Math.sin(i*2.4)*22*d.s,y+Math.cos(i*1.9)*13*d.s,5,0,7); g.fill(); } }
    else { g.fillStyle='#8a6844'; g.fillRect(x-3,y-16,6,30);
      g.fillStyle='#fff3c4'; rr(x-20,y-30,40,17,4); g.fill(); }
  }
  // Petal gates, petals, item boxes, honey slicks.
  for (const gate of tr.gates){ const gp=pointAt(tr,gate.at,gate.lat);
    const x=gp.x-cam.x,y=gp.y-cam.y; if(x<-80||x>W+80||y<-80||y>H+80) continue;
    g.strokeStyle='#f28bb4'; g.lineWidth=6;
    g.beginPath(); g.arc(x,y,42,0,7); g.stroke();
    for(let i=0;i<8;i++){ const a=i/8*Math.PI*2+menuT;
      g.fillStyle='#ffd3e4'; g.beginPath();
      g.ellipse(x+Math.cos(a)*42,y+Math.sin(a)*42,9,5,a,0,7); g.fill(); } }
  for (const pet of tr.petals){ if (pet.taken>0) continue;
    const pp=pointAt(tr,pet.at,pet.lat), x=pp.x-cam.x,y=pp.y-cam.y;
    if(x<-30||x>W+30||y<-30||y>H+30) continue;
    g.fillStyle='#ffb7d1'; g.beginPath();
    g.ellipse(x,y,8,4.5,menuT*2+pet.at,0,7); g.fill(); }
  for (const box of tr.boxes){ if (box.taken>0) continue;
    const bp=pointAt(tr,box.at,box.lat), x=bp.x-cam.x,y=bp.y-cam.y;
    if(x<-40||x>W+40||y<-40||y>H+40) continue;
    const bob=Math.sin(menuT*4+box.at)*4;
    g.fillStyle='rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x,y+16,17,6,0,0,7); g.fill();
    g.fillStyle='#8a5adf'; rr(x-17,y-17+bob,34,34,8); g.fill();
    g.strokeStyle='#ffe9a8'; g.lineWidth=3; g.stroke();
    text('?',x,y+bob,24,'#ffffff','center',900); }
  for (const s of race.slicks){ g.fillStyle='rgba(240,170,40,.75)';
    g.beginPath(); g.ellipse(s.x-cam.x,s.y-cam.y,26,17,0,0,7); g.fill(); }
  for (const pt of race.particles){ g.globalAlpha=clamp(pt.t,0,1);
    g.fillStyle=pt.c; g.beginPath(); g.arc(pt.x-cam.x,pt.y-cam.y,pt.r,0,7); g.fill(); }
  g.globalAlpha=1;
  [...race.karts].sort((a,b)=>a.y-b.y).forEach(k=>drawKart(k,cam));
  // Weather tint + particles.
  g.fillStyle=race.weather.tint; g.fillRect(0,0,W,H);
  const kind=race.weather.particle;
  if (kind!=='none'){ const r=rng(99);
    for (let i=0;i<70;i++){ const x=(r()*W + menuT*(kind==='rain'?60:26))%W,
        y=(r()*H + menuT*(kind==='rain'?520:kind==='snow'?70:36))%H;
      g.fillStyle=kind==='rain'?'rgba(190,220,255,.7)':kind==='firefly'?'rgba(255,230,130,.9)'
        :kind==='petal'?'rgba(255,190,215,.85)':'rgba(255,255,255,.75)';
      g.beginPath(); g.arc(x,y,kind==='rain'?2:3.4,0,7); g.fill(); } }
  return cam;
}

function drawMinimap(x,y,w,h){
  panel(x,y,w,h,'rgba(24,32,28,.78)');
  const pts=race.track.pts;
  let minX=1e9,maxX=-1e9,minY=1e9,maxY=-1e9;
  for (const p of pts){ minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);
    minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y); }
  const sc=Math.min((w-22)/(maxX-minX),(h-22)/(maxY-minY));
  const mx=v=>x+w/2+(v-(minX+maxX)/2)*sc, my=v=>y+h/2+(v-(minY+maxY)/2)*sc;
  g.beginPath(); pts.forEach((p,i)=>i?g.lineTo(mx(p.x),my(p.y)):g.moveTo(mx(p.x),my(p.y)));
  g.closePath(); g.strokeStyle='rgba(255,248,231,.9)'; g.lineWidth=5; g.stroke();
  for (const k of race.karts){ g.fillStyle=k.isPlayer?'#ffffff':k.racer.color;
    g.beginPath(); g.arc(mx(k.x),my(k.y),k.isPlayer?5:3.4,0,7); g.fill(); }
}

function drawHUD(){
  const p=race.player, order=race.order||raceOrder();
  const pos=order.indexOf(p)+1;
  panel(18,16,318,118);
  text(race.circuit.name+(race.reverse?' (Reverse)':''),34,40,19,'#ffe9a8');
  text(race.surface.name+' · '+race.weather.name+' · '+race.cls.name,34,66,14,'#d8e8d0','left',600);
  text('LAP '+p.lap+'/'+race.laps+'   TIME '+fmtT(race.time),34,94,19);
  text('Best '+fmtT(p.bestLap)+'   Last '+fmtT(p.lastLap||NaN),34,118,14,'#bcd8b0','left',600);
  // Position tower.
  panel(18,146,228,286);
  text('POSITION '+pos+'/16',32,168,20,'#ffe9a8');
  order.slice(0,10).forEach((k,i)=>{
    const y=196+i*23;
    if (k.isPlayer){ g.fillStyle='rgba(232,79,111,.55)'; rr(26,y-11,212,22,6); g.fill(); }
    g.fillStyle=k.racer.color; g.beginPath(); g.arc(44,y,7,0,7); g.fill();
    text((i+1)+'. '+k.racer.name,58,y,14.5,'#fff8e7','left',k.isPlayer?900:600);
    if (k.finished) text('🏁',224,y,13,'#fff','right'); });
  // Bloom chain + petals + item.
  panel(W-336,16,318,118);
  text('🌸 BLOOM CHAIN x'+p.chain, W-320,42,22, p.chain>=4?'#ffd94f':'#ffb7d1');
  text('Petals carried '+p.petals+' · banked '+p.banked, W-320,72,16);
  text('Bank at the line: '+(p.petals*p.chain)+' pts + boost', W-320,98,14,'#bcd8b0','left',600);
  for(let i=0;i<5;i++){ g.fillStyle=i<p.chain?'#f28bb4':'rgba(255,255,255,.18)';
    g.beginPath(); g.arc(W-150+i*26,116,8,0,7); g.fill(); }
  panel(W-336,146,150,104);
  text('ITEM [E]',W-261,168,14,'#ffe9a8','center',800);
  if (p.item){ const it=ITEMS.find(i=>i.id===p.item);
    text(it.icon,W-261,202,40,'#fff','center');
    text(it.name,W-261,232,13.5,'#fff8e7','center',700); }
  else text('— drive through ? —',W-261,206,13,'#9fb8a0','center',600);
  drawMinimap(W-176,146,158,150);
  // Speed + status chips.
  panel(W-336,H-104,318,86);
  text(Math.round(p.speed*.36)+' km/h',W-320,H-76,30,'#ffffff');
  const chips=[]; if(p.boost>0)chips.push('BOOST'); if(p.shield>0)chips.push('SHIELD');
  if(p.magnet>0)chips.push('MAGNET'); if(p.double>0)chips.push('DOUBLE');
  if(p.ghost>0)chips.push('GHOST'); if(p.sun>0)chips.push('SUNBEAM');
  if(p.drifting)chips.push('DRIFTING');
  text(chips.join(' · ')||'W/↑ drive · A D steer · SPACE drift · E item',
    W-320,H-38,13.5,'#ffe9a8','left',700);
  if (race.msgT>0){ panel(W/2-330,H-176,660,52,'rgba(90,30,55,.9)');
    text(race.msg,W/2,H-150,20,'#ffffff','center',800); }
  if (race.state==='count'){
    text(race.circuit.name,W/2,150,42,'#ffffff','center',900);
    text(race.circuit.blurb,W/2,192,20,'#ffe9a8','center',700);
    text('16 couriers · '+race.laps+' laps · '+race.surface.name+' · '+race.weather.name,
      W/2,224,18,'#ffffff','center',700);
    const n=Math.ceil(race.count);
    g.fillStyle='rgba(20,26,22,.45)'; g.beginPath(); g.arc(W/2,H/2,86,0,7); g.fill();
    text(n>0?String(n):'GO!',W/2,H/2,84,n===1?'#ffd94f':'#ffffff','center',900);
  }
  if (race.paused){ panel(W/2-220,H/2-90,440,180);
    text('PAUSED',W/2,H/2-44,36,'#fff','center',900);
    text('P resume · Esc quit to menu',W/2,H/2+6,18,'#ffe9a8','center');
    button(W/2-110,H/2+30,220,44,'Resume',()=>race.paused=false); }
}

// ---- menus ----------------------------------------------------------------
function drawMenu(){
  drawWorld();
  g.fillStyle='rgba(18,30,24,.55)'; g.fillRect(0,0,W,H);
  panel(56,34,1168,652,'rgba(22,34,28,.92)');
  text('🌸 PETALPOST KART GRAND TOUR 🌸',W/2,76,40,'#ffffff','center',900);
  text('20 circuits × 2 directions = 40 layouts · 16 racers · 12 items · 9 surfaces · 8 weathers · 144 medals',
    W/2,112,17.5,'#ffe9a8','center',800);
  text('Drift the petal gates to grow your Bloom Chain — bank petals at the finish line each lap.',
    W/2,138,15.5,'#d8e8d0','center',600);
  const tabs=[['race','🏁 Race'],['circuits','🗺 20 Circuits'],['racers','🧑 16 Racers'],
              ['items','🎒 12 Items'],['medals','🏅 144 Medals']];
  tabs.forEach(([id,label],i)=>button(120+i*212,158,196,42,label,
    ()=>sel.tab=id,{active:sel.tab===id,size:16}));
  if (sel.tab==='race') drawRaceTab();
  else if (sel.tab==='circuits') drawCircuitsTab();
  else if (sel.tab==='racers') drawRacersTab();
  else if (sel.tab==='items') drawItemsTab();
  else drawMedalsTab();
}
function drawRaceTab(){
  text('GRAND TOUR CUPS — 4 cups × 5 circuits, points every race',92,238,19,'#ffe9a8');
  CUPS.forEach((cup,i)=>{
    const x=92+i*278;
    button(x,258,262,86,'',()=>{ sel.mode='cup'; sel.cup=i; },{active:sel.mode==='cup'&&sel.cup===i});
    text('🏆 '+cup.name,x+131,284,19,sel.mode==='cup'&&sel.cup===i?'#fff':'#2c3a30','center',900);
    text(cup.blurb,x+131,310,13.5,sel.mode==='cup'&&sel.cup===i?'#ffe9a8':'#5a6a5c','center',600);
    text(cup.circuits.map(c=>CIRCUITS[c].name.split(' ')[0]).join(' · '),
      x+131,330,11.5,sel.mode==='cup'&&sel.cup===i?'#fff':'#5a6a5c','center',600);
  });
  text('SINGLE RACE / TIME TRIAL — pick any circuit in the Circuits tab',92,382,19,'#ffe9a8');
  const c=CIRCUITS[sel.circuit];
  panel(92,402,700,118,'rgba(255,248,231,.10)');
  text(c.name+(sel.reverse?' — Reverse':''),112,428,24,'#ffffff');
  text(c.blurb,112,458,15.5,'#d8e8d0','left',600);
  text(surfaceById(c.surface).name+' · '+weatherById(sel.weather||c.weather).name+
    ' · '+c.laps+' laps · Cup '+(c.cup+1),112,486,15,'#ffe9a8','left',700);
  button(812,402,180,52,sel.reverse?'⇄ Reverse: ON':'⇄ Reverse: OFF',
    ()=>{ sel.reverse=!sel.reverse; },{active:sel.reverse,size:15});
  button(1008,402,180,52,'🌦 Weather',()=>{
    const ids=[null,...['dawn','clear','petalfall','mist','drizzle','dusk','breeze','frostmorn']];
    sel.weather=ids[(ids.indexOf(sel.weather)+1)%ids.length];
  },{size:15});
  CLASSES.forEach((cl,i)=>button(812+i*128,466,120,52,cl.name.split(' ')[0],
    ()=>sel.cls=i,{active:sel.cls===i,size:16}));
  const me=RACERS[sel.racer];
  text('You: '+me.name+' — '+me.role+'   ·   Medals '+medalCount()+'/144',92,556,17,'#ffffff');
  button(92,584,340,64,'🏁 START '+(sel.mode==='cup'?CUPS[sel.cup].name.toUpperCase():'RACE'),()=>{
    if (sel.mode==='cup') startCup(sel.cup);
    else { setupRace(sel.circuit,{}); sel.screen='race'; }
  },{active:true,size:20});
  button(452,584,240,64,'⏱ Time Trial',()=>{
    setupRace(sel.circuit,{laps:3}); sel.screen='race';
    say('Time trial: chase your best lap '+fmtT(save.best[sel.circuit+(sel.reverse?'R':'')]||NaN));
  },{size:18});
  text('W/↑ accelerate · S/↓ brake · A D / ← → steer · SPACE drift · E use item · P pause · M mute',
    920,616,14.5,'#bcd8b0','center',600);
}
function drawCircuitsTab(){
  text('20 CIRCUITS × 2 DIRECTIONS = 40 LAYOUTS — click to select, ⇄ toggles reverse',92,232,18,'#ffe9a8');
  CIRCUITS.forEach((c,i)=>{
    const x=92+(i%5)*222, y=252+Math.floor(i/5)*96;
    const locked=medalCount()<c.unlock;
    button(x,y,210,84,'',()=>{ if(!locked){ sel.circuit=i; sel.mode='single'; } },
      {active:sel.circuit===i, fill:locked?'rgba(120,130,120,.75)':'rgba(255,248,231,.92)'});
    const dark=sel.circuit===i?'#ffffff':'#2c3a30';
    text((i+1)+'. '+c.name,x+105,y+22,13.5,dark,'center',900);
    text(surfaceById(c.surface).name,x+105,y+44,11.5,dark,'center',600);
    const m=(save.medals[i]||0)+(save.medals[i+'R']||0);
    text(locked?'🔒 '+c.unlock+' medals':'🏅 '+m+'/6 · '+c.laps+' laps'+(sel.reverse?' · REV':''),
      x+105,y+64,11.5,dark,'center',700);
  });
  button(92,644,300,44,'⇄ Reverse direction: '+(sel.reverse?'ON':'OFF'),
    ()=>sel.reverse=!sel.reverse,{active:sel.reverse,size:15});
  button(412,644,300,44,'🏁 Race selected circuit',()=>{
    setupRace(sel.circuit,{}); sel.screen='race'; },{active:true,size:16});
  text('Every circuit also runs backwards with its own medals: 40 layouts in all.',
    940,666,14,'#bcd8b0','center',600);
}
function drawRacersTab(){
  text('16 COURIERS OF BRAMBLEWICK VALE — speed / accel / grip / weight',92,232,18,'#ffe9a8');
  RACERS.forEach((r,i)=>{
    const x=92+(i%4)*278, y=252+Math.floor(i/4)*96;
    const locked=medalCount()<r.unlock;
    button(x,y,262,84,'',()=>{ if(!locked) sel.racer=i; },
      {active:sel.racer===i, fill:locked?'rgba(120,130,120,.75)':'rgba(255,248,231,.92)'});
    const dark=sel.racer===i?'#ffffff':'#2c3a30';
    g.fillStyle=r.color; g.beginPath(); g.arc(x+30,y+30,15,0,7); g.fill();
    text(r.name,x+54,y+24,16,dark,'left',900);
    text(locked?'🔒 unlock at '+r.unlock+' medals':r.role,x+54,y+46,11.5,dark,'left',600);
    text('SPD '+r.speed+'  ACC '+r.accel+'  GRP '+r.grip+'  WGT '+r.weight,
      x+131,y+68,12.5,dark,'center',800);
  });
}
function drawItemsTab(){
  text('12 ITEMS FROM THE ? POSTBOXES — trailing racers draw stronger post',92,232,18,'#ffe9a8');
  ITEMS.forEach((it,i)=>{
    const x=92+(i%4)*278, y=256+Math.floor(i/4)*118;
    panel(x,y,262,102,'rgba(255,248,231,.10)');
    text(it.icon,x+42,y+40,38,'#fff','center');
    text(it.name,x+78,y+30,16.5,'#ffffff','left',900);
    text(it.blurb,x+78,y+58,12.5,'#d8e8d0','left',600);
    text('press E to use',x+78,y+80,11.5,'#ffe9a8','left',600);
  });
  text('9 surfaces (asphalt → frostglass) and 8 weathers change grip every race — check the HUD.',
    W/2,648,15,'#bcd8b0','center',600);
}
function drawMedalsTab(){
  const total=medalCount();
  text('144 MEDALS: 120 circuit (20×2 directions×3) + 12 cup + 12 feats — you hold '+total,
    92,232,18,'#ffe9a8');
  g.fillStyle='rgba(255,255,255,.15)'; rr(92,252,1096,22,11); g.fill();
  g.fillStyle='#f2c14e'; rr(92,252,1096*total/144,22,11); g.fill();
  CUPS.forEach((cup,i)=>{ const x=92+i*278;
    panel(x,292,262,86,'rgba(255,248,231,.10)');
    text('🏆 '+cup.name,x+131,318,16,'#fff','center',900);
    text('🏅 '+(save.medals['cup'+i]||0)+'/3 cup medals',x+131,348,14,'#ffe9a8','center',700); });
  text('12 FEATS',92,412,18,'#ffe9a8');
  FEATS.forEach((f,i)=>{ const x=92+(i%3)*372, y=440+Math.floor(i/3)*52;
    text((save.feats[i]?'🏅 ':'○ ')+f,x,y,15.5,save.feats[i]?'#ffd94f':'#c8d8c4'); });
  text('Circuit medals: gold for 1st, silver top 3, bronze top 8 — in both directions.',
    W/2,660,14.5,'#bcd8b0','center',600);
}

function drawResults(){
  drawWorld();
  g.fillStyle='rgba(18,30,24,.62)'; g.fillRect(0,0,W,H);
  panel(190,44,900,632,'rgba(22,34,28,.94)');
  const pos=race.playerPos||1;
  text(pos===1?'🏆 FIRST DELIVERY!':pos<=3?'🥈 PODIUM FINISH':'🏁 RACE COMPLETE',
    W/2,92,38,'#ffffff','center',900);
  text(race.circuit.name+(race.reverse?' (Reverse)':'')+' · You finished '+pos+' of 16'+
    ' · banked '+race.player.banked+' petals · best lap '+fmtT(race.player.bestLap),
    W/2,132,17,'#ffe9a8','center',700);
  // Podium blocks for the top three.
  const heights=[118,86,64], cols=['#f2c14e','#c8d2dc','#d08a4e'];
  [1,0,2].forEach((rank,slot)=>{
    const r=race.results[rank]; if(!r) return;
    const x=W/2+(slot-1)*190-78, y=330-heights[rank];
    g.fillStyle=cols[rank]; rr(x,y,156,heights[rank],8); g.fill();
    g.fillStyle=r.kart.racer.color; g.beginPath(); g.arc(x+78,y-34,26,0,7); g.fill();
    text(String(rank+1),x+78,y-34,24,'#ffffff','center',900);
    text(r.kart.racer.name,x+78,y+26,15,'#2c3a30','center',900);
    text(fmtT(r.time),x+78,y+50,13.5,'#2c3a30','center',700);
  });
  race.results.slice(0,8).forEach((r,i)=>{
    const y=368+i*30;
    if (r.kart.isPlayer){ g.fillStyle='rgba(232,79,111,.5)'; rr(300,y-13,680,26,7); g.fill(); }
    text((i+1)+'. '+r.kart.racer.name,330,y,16,'#fff8e7','left',r.kart.isPlayer?900:600);
    text(fmtT(r.time)+'   +'+r.points+' pts',950,y,15,'#ffe9a8','right',700);
  });
  if (race.newFeats && race.newFeats.length)
    text('🏅 New feat: '+race.newFeats.join(' · '),W/2,622,16,'#ffd94f','center',800);
  if (race.cupRace>=0 && race.cupRace<4)
    button(W/2-330,632,320,48,'Next cup race ▶',nextCupRace,{active:true,size:18});
  else if (race.cupRace===4){
    const champ=Object.entries(race.cupPoints).sort((a,b)=>b[1]-a[1])[0];
    text('🏆 '+CUPS[sel.cup].name+' champion: '+RACERS[+champ[0]].name+' ('+champ[1]+' pts)',
      W/2,600,18,'#ffd94f','center',900);
    button(W/2-330,632,320,48,'Back to menu',()=>{ race=null; sel.screen='menu'; setupDemo(); },
      {active:true,size:18});
  } else button(W/2-330,632,320,48,'Race again',()=>{
      setupRace(race.circuit.idx,{}); sel.screen='race'; },{active:true,size:18});
  button(W/2+10,632,320,48,'Menu',()=>{ race=null; sel.screen='menu'; setupDemo(); },{size:18});
}

// ---- shot modes: deterministic real renders for screenshots ---------------
function setupShot(kind){
  if (kind==='cup'){ sel.screen='menu'; sel.tab='circuits'; setupDemo(); return; }
  if (kind==='start'){ setupRace(0,{playerSlot:7}); sel.screen='race';
    race.count=2.4; return; }
  if (kind==='play'){ setupRace(5,{playerSlot:5}); sel.screen='race';
    race.state='race'; race.count=0;
    for (let i=0;i<60*38;i++) stepRace(1/60);
    race.player.item='boost'; race.player.chain=4; race.player.petals=17;
    race.msg='Bloom gate while drifting — chain x4!'; race.msgT=99; return; }
  if (kind==='end'){ setupRace(19,{playerSlot:15}); sel.screen='race';
    race.state='race'; race.count=0;
    for (let i=0;i<60*58;i++) stepRace(1/60);
    race.player.banked=86; race.player.bestLap=27.4;
    race.karts.forEach((k,i)=>{ k.finished=true;
      k.finishTime=race.time+ (k.isPlayer?0:2.2+Math.abs(i-7)*1.7); k.prog=race.laps*race.track.N; });
    race.player.finishTime=race.time-3; race.state='race'; finishRace(); return; }
  sel.screen='menu'; setupDemo();
}

// ---- main loop --------------------------------------------------------------
let shotDrawn=false;
function frame(ts){
  requestAnimationFrame(frame);
  const dt=clamp((ts-lastTs)/1000,0,.05); lastTs=ts; menuT+=dt;
  buttons=[];
  if (SHOT && shotDrawn) return;
  if (sel.screen==='menu'){ if (demo){ race=demo; stepRace(dt); } drawMenu(); }
  else if (sel.screen==='race'){ stepRace(dt); drawWorld(); drawHUD(); }
  else if (sel.screen==='results'){ drawResults(); }
  if (SHOT) shotDrawn=true;
}
if (SHOT) setupShot(SHOT); else { sel.screen='menu'; setupDemo(); }
requestAnimationFrame(frame);
