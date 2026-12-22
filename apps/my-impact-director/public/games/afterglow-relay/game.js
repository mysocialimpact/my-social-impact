'use strict';
(() => {
const $=id=>document.getElementById(id),canvas=$('world'),ctx=canvas.getContext('2d');
ctx.imageSmoothingEnabled=false;
const W=400,H=320,clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),pad=n=>String(n).padStart(6,'0');
const icons={
 sound:'<path d="M2 9h4l5-4v14l-5-4H2z"/><path d="M15 8q4 4 0 8m3-11q7 7 0 14"/>',
 mute:'<path d="M2 9h4l5-4v14l-5-4H2z"/><path d="m15 9 6 6m0-6-6 6"/>',
 expand:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
 exit:'<path d="M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6"/>',
 play:'<path d="M5 2v20l16-10z" fill="currentColor" stroke="none"/>',
 score:'<path d="M5 6h14v5a7 7 0 0 1-14 0zM5 8H2v3q0 4 4 4m13-7h3v3q0 4-4 4m-6 3v4m-4 0h8"/>',
 pad:'<path d="M7 6h10q3 0 4 5l1 5q0 4-3 2l-3-3H8l-3 3q-3 2-3-2l1-5q1-5 4-5zM7 9v5m-2-3h4m7-1h1m1 3h1"/>',
 spark:'<path d="m12 1 3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="currentColor" stroke="none"/>',
 pause:'<path d="M6 4h4v16H6zm8 0h4v16h-4z" fill="currentColor" stroke="none"/>'};
function icon(el,name){el.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" stroke-linejoin="round">'+icons[name]+'</svg>'}
document.querySelectorAll('[data-i]').forEach(el=>icon(el,el.dataset.i));
const keys=new Set(),stars=Array.from({length:29},(_,i)=>({x:(i*137+11)%400,y:(i*67+29)%273}));
const back=[Art.backdrop(true,0),...Array.from({length:3},(_,i)=>Art.backdrop(false,i+1))];
const R=(x,y,w,h,color)=>Art.rect(ctx,x,y,w,h,color);
const controls=$('screen'),cover=$('cover'),quickSound=$('quickSound');
const reducedMotion=matchMedia('(prefers-reduced-motion:reduce)').matches;
const embedded=window!==window.parent || new URLSearchParams(location.search).has('embed');
document.body.classList.toggle('embedded',embedded);
let mode='title',run,ship,foes,shots,hostile,drops,particles,relays,links,floaters,tracker=null;
let drawnMode='',last=0,clock=0,acc=0,soundOn=true,best=0,ac=null,master=null,expanded=false,cache='';
try{best=Math.max(0,Math.floor(Number(localStorage.getItem('afterglow.best'))||0));soundOn=localStorage.getItem('afterglow.sound')!=='off'}catch{}
function write(k,v){try{localStorage.setItem('afterglow.'+k,v)}catch{}}
let audioChange=Promise.resolve(),audioDesired=false;
function setAudioActive(value){audioDesired=value;if(!ac)return;master.gain.value=value ? .32 : 0;audioChange=audioChange.then(()=>audioDesired?ac.resume():ac.suspend()).catch(()=>{})}
function audioWake(){if(!soundOn||document.hidden)return;try{if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=.32;master.connect(ac.destination)}setAudioActive(true)}catch{}}
function silence(){setAudioActive(false)}
function tone(f,d,kind='triangle',vol=.13,end=f,delay=0){if(!soundOn||!ac||ac.state!=='running')return;const t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();o.type=kind;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(master);o.start(t);o.stop(t+d+.01);o.onended=()=>{o.disconnect();g.disconnect()}}
function chime(notes){notes.forEach((f,i)=>tone(f,.25,'sine',.24,f,i*.07))}
function soundUI(){[$('sound'),quickSound].forEach(b=>{b.setAttribute('aria-label',soundOn?'Mute sound':'Enable sound');b.setAttribute('aria-pressed',soundOn);icon(b.querySelector('i'),soundOn?'sound':'mute')});$('sound').querySelector('span').textContent=soundOn?'Sound on':'Sound off'}
function toggleSound(){soundOn=!soundOn;write('sound',soundOn?'on':'off');soundUI();if(mode==='play')controls.focus({preventScroll:true});if(soundOn){audioWake();tone(440,.1)}else silence()}
$('sound').onclick=quickSound.onclick=toggleSound;soundUI();
function reset(){run={t:0,act:1,score:0,hits:0,caught:0,kills:0,wave:0,spawn:.35,fire:0,beat:0,note:0,boss:false,notice:0,shake:0,flash:0,chain:0,chainTime:0,surplus:0,pulse:0};ship={x:200,y:242,hp:3,inv:2,tilt:0};foes=[];shots=[];hostile=[];drops=[];particles=[];links=[];floaters=[];relays=[48,147,250,351].map((x,i)=>({x,y:[283,298,286,294][i],power:0,cd:1+i*.37,glow:0}));cache=''}
function nlit(){return relays.filter(r=>r.power===4).length}
const shipIcon='<svg aria-hidden="true" viewBox="0 0 17 15"><path d="M8 0h1v2h1v4h2v2h2v2h2v3h-3v-1h-3v2H7v-2H4v1H1v-3h2V8h2V6h2V2h1z"/></svg>';
function updateUI(){const key=[mode,run.score,best,ship.hp,relays.map(r=>r.power),run.act,run.boss].join('|');if(cache===key)return;cache=key;$('microHud').hidden=mode!=='play';$('microHud').innerHTML='HULL '+ship.hp+' <b>◆ '+nlit()+'/4</b>';$('score').textContent=pad(run.score);$('best').textContent=pad(best);$('hull').innerHTML=Array.from({length:3},(_,i)=>'<span class="'+(i>=ship.hp?'lost':'')+'">'+shipIcon+'</span>').join('');$('hull').setAttribute('aria-label',ship.hp+' hull remaining');$('lit').textContent=nlit();document.querySelectorAll('.meter i').forEach((e,i)=>{let n=relays[i].power;e.classList.toggle('on',n===4);e.style.background=n&&n<4?'linear-gradient(90deg,#b78c62 '+n*25+'%,#3e3a48 '+n*25+'%)':''});$('hudStatus').textContent=mode==='title'?'READY':mode==='pause'?'PAUSED':mode==='play'?(run.boss?'STORM CORE':'SECTOR 0'+run.act):'RUN COMPLETE';$('hudRight').textContent=mode==='title'?'HI':'PTS';$('hudValue').textContent=pad(mode==='title'?best:run.score);$('railStatus').textContent=mode==='play'?'FLIGHT ACTIVE':mode==='pause'?'FLIGHT PAUSED':'SYSTEM ONLINE'}
function message(text,d=2.3){$('notice').textContent=text;run.notice=d;$('announce').textContent=text}
function clearInput(){keys.clear();tracker=null}
function show(next){mode=next;clearInput();cover.hidden=mode==='play';controls.classList.toggle('modal',!['title','play'].includes(mode));$('pause').hidden=mode!=='play';$('restart').hidden=mode!=='pause';$('notice').hidden=mode!=='play';if(mode!=='play'&&mode!=='title'){
 const done=mode!=='pause';let title=done?(mode==='win'?'DAYBREAK':'SIGNAL LOST'):'PAUSED';$('title').textContent=$('title').dataset.text=title;$('kicker').querySelector('span').textContent=done?'FLIGHT REPORT':'FLIGHT HOLD';$('subtitle').textContent=done?pad(run.score)+' points · '+nlit()+' of 4 relays lit\n'+(mode==='win'?'The rooftops carry the light into morning.':'Your next spark could wake another rooftop.'):'Your flight is suspended.';$('primary').querySelector('span').textContent=done?'PLAY AGAIN':'RESUME';$('keyhint').textContent=matchMedia('(pointer:coarse)').matches?'TAP TO CONTINUE':'PRESS ENTER';$('announce').textContent=title+'. '+$('subtitle').textContent;
 }updateUI()}
function start(){reset();show('play');controls.focus({preventScroll:true});audioWake();chime([261.6,329.6,392]);message('SECTOR 01  /  DUSKLINE',2.4)}
function pause(){if(mode!=='play')return;show('pause');silence()}
function resume(){show('play');controls.focus({preventScroll:true});audioWake()}
function activate(){if(mode==='pause')resume();else if(mode!=='play')start()}
function finish(win){if(mode!=='play')return;if(win)run.score+=2000+nlit()*500;if(run.score>best){best=run.score;write('best',best)}show(win?'win':'over');if(win)chime([330,392,494,659,784]);else tone(165,.6,'triangle',.22,55)}
$('primary').onclick=activate;$('restart').onclick=start;$('pause').onclick=pause;
function expandUI(){document.body.classList.toggle('expanded',expanded);for(let b of [$('expand'),$('quickExpand')]){icon(b.querySelector('i'),expanded?'exit':'expand');b.setAttribute('aria-label',expanded?'Exit expanded view':'Expand game')}$('expand').querySelector('span').textContent=expanded?'Collapse':'Expand'}
async function toggleExpand(){if(document.fullscreenElement){await document.exitFullscreen().catch(()=>{});return}expanded=!expanded;expandUI();if(expanded&&document.documentElement.requestFullscreen)try{await document.documentElement.requestFullscreen()}catch{/* Use the CSS expanded view if fullscreen is unavailable. */}}
document.addEventListener('fullscreenchange',()=>{expanded=!!document.fullscreenElement;expandUI()});$('expand').onclick=$('quickExpand').onclick=toggleExpand;
window.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey)return;const k=e.code;if(k==='Tab')return;const isButton=e.target.closest?.('button');if(isButton&&(k==='Enter'||k==='Space'))return;
 if(k==='Enter'&&mode!=='play'){e.preventDefault();if(!e.repeat)activate();return}
 if((k==='KeyP'||k==='Escape')&&!e.repeat){if(k==='Escape'&&expanded&&!document.fullscreenElement){expanded=false;expandUI()}if(mode==='play')pause();else if(mode==='pause')resume();e.preventDefault();return}
 if(k==='KeyM'&&!e.repeat){toggleSound();return}
 if(mode==='play'&&['ArrowLeft','ArrowUp','ArrowRight','ArrowDown','KeyW','KeyA','KeyS','KeyD','Space'].includes(k)){e.preventDefault();keys.add(k)}
});window.addEventListener('keyup',e=>keys.delete(e.code));
function point(e){let r=controls.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}}
controls.addEventListener('pointerdown',e=>{if(mode!=='play'||e.target.closest('button')||tracker)return;e.preventDefault();controls.focus({preventScroll:true});controls.setPointerCapture(e.pointerId);let p=point(e);tracker={id:e.pointerId,x:p.x,y:p.y,tx:ship.x,ty:ship.y};audioWake()});
controls.addEventListener('pointermove',e=>{if(!tracker||e.pointerId!==tracker.id)return;let p=point(e);tracker.tx=clamp(tracker.tx+(p.x-tracker.x)*1.35,9,391);tracker.ty=clamp(tracker.ty+(p.y-tracker.y)*1.35,32,279);tracker.x=p.x;tracker.y=p.y});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])controls.addEventListener(ev,e=>{if(tracker?.id===e.pointerId)tracker=null});
function inactive(){pause();clearInput();silence();last=0;acc=0}window.addEventListener('blur',inactive);window.addEventListener('pagehide',inactive);document.addEventListener('visibilitychange',()=>{if(document.hidden)inactive()});
if('IntersectionObserver' in window)new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)inactive()}).observe(controls);
function burst(x,y,count,col,force=50){for(let i=0;i<count;i++){let a=Math.random()*6.283,v=force*(.25+Math.random());particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.25+Math.random()*.48,c:col[i%col.length],s:i%5===0?2:1})}}
function label(x,y,text,col){floaters.push({x:clamp(x,35,365),y,text,col,life:1.1})}
function spawnWave(){
 const wave=run.wave++,act=run.act,dir=wave%2===0?1:-1,type=wave%5===3?'heavy':wave%3===2?'dart':'skiff',count=type==='heavy'?2:Math.min(5,2+act+(wave%2)),cx=wave===0?200:70+Math.random()*260;
 for(let i=0;i<count;i++){let x=clamp(cx+(i-(count-1)/2)*27,18,382);
 foes.push({x,y:wave===0?37+i%2*10:-15-i%2*12,base:x,type,t:-i*.22,dir,phase:i*.3,hp:type==='heavy'?3:1,fire:2+Math.random()*2,flash:0})}
}
function bolt(x,y,vx,vy,ally=false){shots.push({x,y,vx,vy,ally})}
function enemyBullet(e,offset=0,speed=47){let a=Math.atan2(ship.y-e.y,ship.x-e.x)+offset;hostile.push({x:e.x,y:e.y+5,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed})}
function spawnBoss(){run.boss=true;foes=[];hostile=[];foes.push({x:200,y:-24,type:'boss',hp:62,max:62,t:0,fire:1.8,flash:0});message('STORM CORE INBOUND',2.5);chime([196,185,165]);updateUI()}
function kill(e){run.kills++;run.chain=Math.min(8,run.chainTime>0?run.chain+1:1);run.chainTime=1.5;run.score+=(e.type==='heavy'?180:80)+run.chain*10;burst(e.x,e.y,e.type==='boss'?90:17,['#ffe1ae','#f99d70','#d47695','#a98bb6'],e.type==='boss'?94:46);run.shake=Math.max(run.shake,.08);tone(130,.13,'sawtooth',.11,34);if(e.type==='boss'){finish(true);return}
 drops.push({x:e.x,y:e.y,vy:30,t:0,phase:Math.random()*6});if(run.chain>=3)label(e.x,e.y-8,'CHAIN '+run.chain,'#ffcb9e')}
function hit(){if(ship.inv>0||mode!=='play')return;ship.hp--;run.hits++;ship.inv=2.7;run.shake=.36;run.flash=.13;burst(ship.x,ship.y,26,['#fff1b8','#fc8e79','#e9a084'],70);tone(147,.4,'sawtooth',.22,29);hostile=hostile.filter(b=>Math.hypot(b.x-ship.x,b.y-ship.y)>56);if(ship.hp<=0)finish(false);else label(ship.x,ship.y-12,'HULL HIT','#ffab9a');updateUI()}
function catchSpark(d){run.caught++;run.score+=65;let target=relays.filter(r=>r.power<4).sort((a,b)=>Math.abs(a.x-ship.x)-Math.abs(b.x-ship.x))[0];if(target){target.power++;target.glow=1;links.push({x:ship.x,y:ship.y,to:target,t:0});if(target.power===4){run.score+=500;ship.hp=Math.min(3,ship.hp+1);message('RELAY ONLINE  +500',1.4);chime([330,440,554,660]);burst(target.x,target.y-3,25,['#a6f0cf','#ffe6a8'],55)}else tone(400+target.power*90,.19,'sine',.21,750)}else{
 run.score+=80;run.surplus++;
 if(run.surplus%5===0){
  run.pulse=.8;run.score+=hostile.length*15;
  for(const b of hostile)burst(b.x,b.y,4,['#a9ead3','#ffdc9b'],23);
  hostile=[];for(const r of relays)r.glow=.8;chime([392,494,587,784]);message('CITY PULSE',1)
 }else tone(740,.14,'sine',.14,1120)
 }burst(d.x,d.y,7,['#fff6bc','#f4bd70'],25);updateUI()}
function tick(dt){
 if(mode!=='play')return;run.t+=dt;run.pulse=Math.max(0,run.pulse-dt);run.chainTime-=dt;run.shake=Math.max(0,run.shake-dt);run.flash=Math.max(0,run.flash-dt);run.fire-=dt;if(run.notice>0&&(run.notice-=dt)<=0)$('notice').textContent='';
 const act=Math.min(3,1+Math.floor(run.t/47));if(act!==run.act){run.act=act;ship.hp=Math.min(3,ship.hp+1);ship.inv=2;hostile=[];message(act===2?'SECTOR 02  /  NIGHT MARKET':'SECTOR 03  /  SUNSPIRE',3);chime([294,370,440]);updateUI()}
 if(run.t>=132&&!run.boss)spawnBoss();else if(!run.boss&&(run.spawn-=dt)<=0){spawnWave();run.spawn=(run.act===1?4.2:run.act===2?3.4:3.0)+(Math.random()-.5)*.55}
 let dx=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA')),dy=Number(keys.has('ArrowDown')||keys.has('KeyS'))-Number(keys.has('ArrowUp')||keys.has('KeyW'));if(dx&&dy){dx*=.707;dy*=.707}
 const oldX=ship.x;ship.x=clamp(ship.x+dx*150*dt,9,391);ship.y=clamp(ship.y+dy*150*dt,32,279);
 if(tracker){ship.x+=clamp(tracker.tx-ship.x,-245*dt,245*dt);ship.y+=clamp(tracker.ty-ship.y,-245*dt,245*dt)}
 ship.tilt=clamp((ship.x-oldX)*.5,-1,1);ship.inv-=dt;
 if((keys.has('Space')||tracker)&&run.fire<=0){bolt(ship.x,ship.y-10,0,-237);run.fire=.16;tone(520,.06,'triangle',.075,195)}
 const active=foes.filter(e=>e.y>8&&e.y<260);
 for(let r of relays){r.glow=Math.max(0,r.glow-dt);if(r.power<4||(r.cd-=dt)>0||!active.length)continue;const e=active.reduce((a,b)=>Math.abs(a.x-r.x)<Math.abs(b.x-r.x)?a:b);let dx=e.x-r.x,dy=e.y-r.y,len=Math.hypot(dx,dy);bolt(r.x,r.y-7,dx/len*181,dy/len*181,true);r.cd=1.6;r.glow=.25}
 for(let e of foes){e.t+=dt;e.flash-=dt;if(e.t<0)continue;
 if(e.type==='boss'){e.x=200+132*Math.sin(e.t*.51);e.y=Math.min(63,-22+e.t*23)+Math.sin(e.t*1.2)*7;if((e.fire-=dt)<=0&&e.y>24){for(let i=-2;i<=2;i++)enemyBullet(e,i*.19,58);e.fire=1.45}}
 else{const speed=e.type==='dart'?28:e.type==='heavy'?12:17;e.y+=speed*dt*(1+.16*(act-1));e.x=clamp(e.base+e.dir*(e.type==='dart'?44:27)*Math.sin(e.t*(e.type==='dart'?1.5:.85)+e.phase),10,390);
 if((e.fire-=dt)<0&&e.y>25&&e.y<ship.y-18&&hostile.length<22){enemyBullet(e,0,39+act*5);if(e.type==='heavy')enemyBullet(e,e.dir*.23,43);e.fire=4.6-act*.38+Math.random()*1.4}}
 if(Math.hypot(e.x-ship.x,e.y-ship.y)<(e.type==='boss'?23:11))hit();if(mode!=='play')return
 }
 for(let b of shots){b.x+=b.vx*dt;b.y+=b.vy*dt;for(let e of foes){if(e.hp<=0||e.y<2)continue;const boss=e.type==='boss';if(Math.abs(e.x-b.x)<(boss?25:9)&&Math.abs(e.y-b.y)<(boss?14:7)){e.hp--;e.flash=.09;b.dead=true;burst(b.x,b.y,4,['#ffe2af','#ff9a71'],27);if(e.hp<=0)kill(e);if(mode!=='play')return;break}}}
 foes=foes.filter(e=>e.hp>0&&e.y<314);shots=shots.filter(b=>!b.dead&&b.y>-10&&b.y<320&&b.x>-8&&b.x<408);
 for(let b of hostile){b.x+=b.vx*dt;b.y+=b.vy*dt;if(Math.hypot(b.x-ship.x,b.y-ship.y)<6){b.dead=true;hit();if(mode!=='play')return}}hostile=hostile.filter(b=>!b.dead&&b.y<320&&b.y>-5&&b.x>-5&&b.x<405);
 for(let d of drops){d.t+=dt;let dist=Math.hypot(d.x-ship.x,d.y-ship.y);if(dist<27){const step=Math.min(dist,110*dt);d.x+=(ship.x-d.x)/Math.max(1,dist)*step;d.y+=(ship.y-d.y)/Math.max(1,dist)*step}else{d.y+=d.vy*dt;d.x+=Math.cos(d.t*3+d.phase)*8*dt}if(dist<8){d.dead=true;catchSpark(d)}}
 drops=drops.filter(d=>!d.dead&&d.y<319);for(let p of particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=24*dt}particles=particles.filter(p=>p.life>0);for(let f of floaters){f.y-=dt*11;f.life-=dt}floaters=floaters.filter(f=>f.life>0);for(let l of links)l.t+=dt*2.4;links=links.filter(l=>l.t<1);
 if(mode!=='play')return;
 if((run.beat-=dt)<=0){const scale=[130.81,0,196,0,164.81,196,0,246.94,110,0,164.81,0,146.83,0,196,0];let f=scale[run.note%16];if(f)tone(f,.3,'triangle',.047);if(run.note%4===0)tone(58,.12,'sine',.20,34);if(nlit()>0&&run.note%2===1)tone([392,494,440,330][Math.floor(run.note/2)%4],.22,'sine',.025*nlit());run.note++;run.beat=run.boss ? .23 : .285}updateUI()
}
function render(){
 ctx.save();if(mode==='play'&&!reducedMotion&&run.shake>0)ctx.translate(Math.round(Math.sin(clock*100)*run.shake*5),0);ctx.drawImage(back[mode==='title'||mode==='win'?0:run.act],0,0);
 for(let i=0;i<stars.length;i++){let s=stars[i];ctx.globalAlpha=(Math.sin(clock*1.5+i)+1)*.3;R(s.x,s.y,1,1,'#ffeac4')}ctx.globalAlpha=1;
 if(mode==='win'){for(let r of relays){if(r.power===4){for(let j=0;j<11;j++){R(r.x-5+(j%3)*4,266+Math.floor(j/3)*5,2,3,'#fff2ab')}}}Art.ship(ctx,200,179,1.35,clock);ctx.restore();return}
 if(mode==='title'){
  let y=184+(reducedMotion?0:Math.sin(clock*1.6)*2);
  // Exhaust trails are stepped pixels in the air over the old skyline.
  for(let i=0;i<24;i++){let a=(i*.173+clock*.52)%1;ctx.globalAlpha=(1-a)*.72;let x=200+(i%2?12:-12)+Math.sin(i*23)*a*7;R(x,y+23+a*39,1+(i%3===0),2,'#ffd394')}ctx.globalAlpha=1;
  Art.ship(ctx,200,y,2.2,clock);ctx.restore();return
 }
 for(let i=0;i<4;i++){let r=relays[i],lit=r.power===4;R(r.x-10,r.y,20,320-r.y,'#242337');R(r.x-10,r.y,20,2,'#68536a');R(r.x-6,r.y-4,12,4,'#3d344a');R(r.x-1,r.y-12,2,9,lit?'#9bdec7':'#776378');R(r.x-2,r.y-13,4,2,lit?'#ebf7bb':r.power?'#f6b783':'#bba0ac');
 for(let j=0;j<4;j++){R(r.x-7+j*4,r.y+5,2,3,j<r.power?'#b8f1c4':'#574453');for(let k=0;k<4;k++)R(r.x-7+j*4,r.y+12+k*6,2,2,lit?'#edbd7f':'#4e3d50')}
 if(lit||r.glow){let a=ctx.createRadialGradient(r.x,r.y,1,r.x,r.y,21);a.addColorStop(0,'#b8edba3a');a.addColorStop(1,'#b8edba00');ctx.fillStyle=a;ctx.fillRect(r.x-21,r.y-21,42,42)}}
 if(run.pulse>0&&!reducedMotion){const y=320*(run.pulse/.8);ctx.globalAlpha=.5*run.pulse/.8;R(0,y,400,1,'#c4f6cf');R(0,y+2,400,4,'#71c6b9');ctx.globalAlpha=1}
 for(let l of links){let t=l.t,x=l.x+(l.to.x-l.x)*t,y=l.y+(l.to.y-12-l.y)*t-Math.sin(t*Math.PI)*18;Art.spark(ctx,x,y,0,.7)}
 for(let e of foes){if(e.t<0)continue;Art.drone(ctx,e.x,e.y,e.type,clock+e.phase||clock);if(e.flash>0)R(e.x-2,e.y,4,3,'#ffffcc');if(e.type==='boss'){R(e.x-22,e.y-20,44,2,'#4a3548');R(e.x-22,e.y-20,Math.ceil(44*e.hp/e.max),2,'#f9a8a0')}}
 for(let b of shots){if(b.ally){Art.line(ctx,b.x,b.y,b.x-b.vx*.025,b.y-b.vy*.025,'#9ae0cc');R(b.x,b.y,2,2,'#e8f9bf')}else{R(b.x-1,b.y+1,3,7,'#ca805c');R(b.x,b.y,1,6,'#fff1b6')}}
 for(let b of hostile){R(b.x-2,b.y-1,5,3,'#bd536e');R(b.x-1,b.y-2,3,5,'#f38797');R(b.x,b.y-1,1,2,'#ffdfc3')}
 for(let d of drops)Art.spark(ctx,d.x,d.y,clock);
 if(ship.hp>0&&(ship.inv<=0||Math.floor(clock*12)%2))Art.ship(ctx,ship.x,ship.y,.8,clock,ship.tilt);
 for(let p of particles){ctx.globalAlpha=Math.min(1,p.life*3);R(p.x,p.y,p.s,p.s,p.c)}ctx.globalAlpha=1;
 ctx.textAlign='center';ctx.font='bold 7px monospace';for(let f of floaters){ctx.globalAlpha=Math.min(1,f.life*3);ctx.fillStyle=f.col;ctx.fillText(f.text,Math.round(f.x),Math.round(f.y))}ctx.globalAlpha=1;
 if(run.flash>0&&!reducedMotion){ctx.fillStyle='rgba(255,158,137,'+run.flash*1.5+')';ctx.fillRect(0,0,W,H)}ctx.restore()
}
function frame(ms){const dt=last?Math.min((ms-last)/1000,.08):0;last=ms;if(!document.hidden&&(mode==='play'||mode==='title'))clock+=dt;if(mode==='play'){acc+=dt;while(acc>=1/60){tick(1/60);acc-=1/60}}else acc=0;if(!document.hidden&&(mode==='play'||mode==='title'||mode!==drawnMode)){render();drawnMode=mode}requestAnimationFrame(frame)}
if(matchMedia('(pointer:coarse)').matches){$('keyhint').textContent='DRAG TO FLY + FIRE';$('keyhint').classList.add('touchhint')}else if(embedded){$('keyhint').textContent='ARROWS TO FLY · SPACE TO FIRE'}
reset();updateUI();requestAnimationFrame(frame);
})();
