(function(){ 'use strict';
const SS=window.SS;
let ctx=null, master, mus, sfxG, amb, verb, noiseBuf, timer=null, ambient=null, wanted=null, nextT=0, step=0, drones=[], drumLvl=0, phrase=[], lastSfx={};
const A=SS.audio={muted:false,musicVol:.6,sfxVol:.8};
const R=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.floor(Math.random()*a.length)];
const mtof=m=>440*Math.pow(2,(m-69)/12);
/* root midi, scale, seconds per sixteenth, lead density, chord roots by scale degree, wind level/freq, beat 0..1, random ambience */
const M={
 title:{root:45,sc:[0,2,3,5,7,8,10],t:.15,den:.42,ch:[0,5,2,6],wind:.03,wf:400,beat:.5,extra:['thunder']},
 school:{root:48,sc:[0,2,3,5,7,8,10],t:.16,den:.3,ch:[0,3,5,4],wind:.03,wf:300,beat:.25,extra:['siren','thunder','servo']},
 drain:{root:41,sc:[0,1,3,5,7,8,10],t:.2,den:.16,ch:[0,0,1,0],wind:.04,wf:180,beat:.12,extra:['drip','drip','drip','rumble']},
 street:{root:45,sc:[0,2,3,5,7,9,10],t:.145,den:.48,ch:[0,3,6,4],wind:.03,wf:600,beat:.75,extra:['horn','siren','fly','chatter']},
 factory:{root:40,sc:[0,1,3,5,6,8,10],t:.15,den:.2,ch:[0,0,1,3],wind:.05,wf:160,beat:.7,extra:['clank','clank','rumble','steam']},
 archive:{root:50,sc:[0,2,4,6,7,9,11],t:.19,den:.34,ch:[0,1,4,2],wind:.02,wf:800,beat:0,extra:['data','data','servo']},
 yard:{root:43,sc:[0,2,3,5,7,8,10],t:.15,den:.28,ch:[0,5,3,4],wind:.07,wf:380,beat:.5,extra:['clank','horn','steam']},
 garden:{root:48,sc:[0,2,4,7,9],t:.21,den:.46,ch:[0,2,3,1],wind:.02,wf:900,beat:0,extra:['bird','bird','drip']},
 spire:{root:42,sc:[0,2,3,5,7,8,11],t:.14,den:.36,ch:[0,5,3,4],wind:.05,wf:320,beat:.6,extra:['servo','data','thunder']}
};
function init(){
  const AC=window.AudioContext||window.webkitAudioContext; if(!AC)return false;
  ctx=new AC(); master=ctx.createGain(); const comp=ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
  mus=ctx.createGain(); sfxG=ctx.createGain(); amb=ctx.createGain(); mus.connect(master); sfxG.connect(master); amb.connect(mus);
  noiseBuf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate); const d=noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  verb=ctx.createConvolver(); const L=ctx.sampleRate*2.4,ir=ctx.createBuffer(2,L,ctx.sampleRate);
  for(let c=0;c<2;c++){const b=ir.getChannelData(c);for(let i=0;i<L;i++)b[i]=(Math.random()*2-1)*Math.pow(1-i/L,3.2);}
  verb.buffer=ir; const vg=ctx.createGain(); vg.gain.value=.35; verb.connect(vg); vg.connect(master); applyVol(); return true;
}
function applyVol(){ if(!ctx)return; const t=ctx.currentTime; master.gain.setTargetAtTime(A.muted?0:.9,t,.05); mus.gain.setTargetAtTime(A.musicVol*.7,t,.05); sfxG.gain.setTargetAtTime(A.sfxVol*.8,t,.05); }
A.setVolume=function(m,s){ if(m!=null)A.musicVol=Math.max(0,Math.min(1,m)); if(s!=null)A.sfxVol=Math.max(0,Math.min(1,s)); applyVol(); };
A.setMuted=function(v){A.muted=v===undefined?!A.muted:!!v;applyVol();return A.muted;};
A.unlock=function(){ if(!ctx&&!init())return; if(ctx.state==='suspended')ctx.resume(); if(!timer){nextT=ctx.currentTime+.2;timer=setInterval(tick,120);} if(wanted&&wanted!==ambient)startMusic(wanted); };
A.music=function(a){ wanted=a?(M[a]?a:'street'):null; if(ctx&&wanted!==ambient){ if(wanted)startMusic(wanted); else stopMusic(); } };

/* ---------- building blocks ---------- */
function env(g,t,a,p,d){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);}
function tone(f,o){o=o||{};const t=(o.t||ctx.currentTime),n=ctx.createOscillator(),g=ctx.createGain(),d=o.d||.2;n.type=o.w||'sine';n.frequency.setValueAtTime(f,t);if(o.to)n.frequency.exponentialRampToValueAtTime(Math.max(20,o.to),t+(o.a||.004)+d);
  env(g,t,o.a||.004,o.v||.2,d);n.connect(g);let out=g;if(o.lp){const l=ctx.createBiquadFilter();l.type='lowpass';l.frequency.value=o.lp;g.connect(l);out=l;}
  out.connect(o.out||sfxG);if(o.rev){const s=ctx.createGain();s.gain.value=o.rev*(o.out===amb||o.out===mus?A.musicVol:A.sfxVol);out.connect(s);s.connect(verb);}
  n.start(t);n.stop(t+(o.a||.004)+d+.05);}
function noise(o){const t=o.t||ctx.currentTime,s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),d=o.d||.2;s.buffer=noiseBuf;f.type=o.ft||'bandpass';f.Q.value=o.q||1;f.frequency.setValueAtTime(o.f||1000,t);if(o.to)f.frequency.exponentialRampToValueAtTime(Math.max(30,o.to),t+(o.a||.003)+d);
  env(g,t,o.a||.003,o.v||.3,d);s.connect(f);f.connect(g);g.connect(o.out||sfxG);if(o.rev){const v=ctx.createGain();v.gain.value=o.rev*(o.out===amb||o.out===mus?A.musicVol:A.sfxVol);g.connect(v);v.connect(verb);}
  s.start(t,Math.random());s.stop(t+(o.a||.003)+d+.05);}
/* ---------- music ---------- */
function stopMusic(){const t=ctx.currentTime;drones.forEach(d=>{d.g.gain.cancelScheduledValues(t);d.g.gain.setTargetAtTime(0,t,.7);d.n.forEach(n=>{try{n.stop(t+4);}catch(e){}});});drones=[];ambient=null;}
function startMusic(a){stopMusic();ambient=a;const c=M[a],t=ctx.currentTime;step=0;phrase=[];
  const w=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),lfo=ctx.createOscillator(),lg=ctx.createGain();w.buffer=noiseBuf;w.loop=true;f.type='bandpass';f.Q.value=.7;f.frequency.value=c.wf;lfo.frequency.value=.09;lg.gain.value=c.wf*.45;lfo.connect(lg);lg.connect(f.frequency);
  w.connect(f);f.connect(g);g.connect(amb);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(c.wind*2,t+3);w.start(t);lfo.start(t);drones.push({g,n:[w,lfo]});
  const o=ctx.createOscillator(),l=ctx.createBiquadFilter(),dg=ctx.createGain();o.type='sawtooth';o.frequency.value=mtof(c.root-12);l.type='lowpass';l.frequency.value=180;o.connect(l);l.connect(dg);dg.connect(mus);dg.gain.setValueAtTime(0,t);dg.gain.linearRampToValueAtTime(.06,t+4);o.start(t);drones.push({g:dg,n:[o]});}
const deg=(c,d)=>{const n=c.sc.length;return c.root+12*Math.floor(d/n)+c.sc[((d%n)+n)%n];};
function pad(c,ch,t,len,v){[0,2,4].forEach((k,i)=>{const f=mtof(deg(c,ch+k)+12);for(const e of[.996,1.004])tone(f*e,{t,w:'sawtooth',lp:560+i*90,a:len*.35,d:len*.8,v:v*.5,out:mus,rev:.5});});}
function lead(m,t,v){tone(mtof(m),{t,w:'square',lp:1500,a:.006,d:.32,v:v*.5,out:mus,rev:.7});tone(mtof(m)*1.006,{t:t+.02,w:'sawtooth',lp:1900,a:.01,d:.26,v:v*.35,out:mus,rev:.5});}
function kick(t,v){tone(130,{t,to:38,d:.2,v,out:mus});} function snare(t,v){noise({t,f:1800,q:.6,d:.13,v:v*.8,out:mus,rev:.5});tone(190,{t,to:120,d:.08,v:v*.5,out:mus});} function hat(t,v,o){noise({t,f:8500,ft:'highpass',d:o?.11:.03,v,out:mus});}
function makePhrase(c){const p=[];let d=pick([0,2,4]);for(let i=0;i<16;i++){if(i%2===0&&Math.random()<c.den){d=Math.max(-1,Math.min(8,d+pick([-2,-1,1,1,2])));p.push(d);}else p.push(null);}return p;}
function tick(){ if(!ctx||ctx.state!=='running')return; const now=ctx.currentTime;
  if(!ambient){nextT=now+.1;return;} if(nextT<now-.5)nextT=now+.05; const c=M[ambient]; let fight=false;
  try{fight=!!(SS.G&&!SS.G.over&&SS.engine.inCombat());}catch(e){}
  drumLvl+=((fight?1:0)-drumLvl)*.12;
  while(nextT<now+.3){const st=fight?.118:c.t,i=step%16,bar=Math.floor(step/16),ch=c.ch[Math.floor(bar/2)%c.ch.length],sec=bar%16,t=nextT,quiet=!fight&&sec>11,b=Math.max(quiet?0:c.beat,drumLvl);
    if(i===0&&(bar%4===0||!phrase.length))phrase=makePhrase(c);
    if(i===0&&bar%2===0)pad(c,ch,t,st*32,.05);
    if(b>.1&&(sec>1||fight)){const pat=[0,null,0,0,null,0,null,7,0,null,0,0,null,4,0,null][i];if(pat!=null)tone(mtof(deg(c,ch+(pat===7?c.sc.length:pat))-12),{t,w:'sawtooth',lp:fight?760:420,d:st*1.6,v:.2*(.5+b*.5),out:mus});}
    else if(i%8===0)tone(mtof(deg(c,ch)-12),{t,w:'triangle',d:st*7,v:.16,out:mus});
    if(!quiet&&sec>3||fight){const d=phrase[i];if(d!=null)lead(deg(c,ch+d)+12+(fight?0:12*(ambient==='archive'||ambient==='garden'?1:0)),t+R(0,.008),.085);}
    else if(i%4===2)lead(deg(c,ch+[0,2,4,7][(i>>2)])+24,t,.028);
    if(b>.2){const four=b>.55;if(four?i%4===0:i===0||i===10)kick(t,.5*b);if(i===4||i===12)snare(t,.26*b);if(i%2===0&&b>.45)hat(t,.05*b,i%8===6);if(fight&&i%2)hat(t,.03,0);}
    if(!fight&&Math.random()<.02)extra(pick(c.extra),t);
    nextT+=st;step++;}
}
function extra(k,t){const o=amb;
  if(k==='bird'){const f=R(2300,4200),n=2+Math.floor(R(0,4));for(let i=0;i<n;i++)tone(f*R(.95,1.08),{t:t+i*R(.09,.15),to:f*R(.75,1.25),d:.07,v:.035,out:o,rev:.4});}
  else if(k==='drip'){const f=R(900,1700);tone(f,{t,to:f*1.6,d:.07,v:.1,out:o,rev:1});}
  else if(k==='rumble')noise({t,f:90,ft:'lowpass',a:1,d:2.5,v:.35,out:o});
  else if(k==='thunder')noise({t,f:140,to:50,ft:'lowpass',a:.3,d:3.2,v:.4,out:o,rev:.8});
  else if(k==='siren')for(let i=0;i<4;i++)tone(i%2?620:830,{t:t+i*.42,w:'triangle',a:.05,d:.36,v:.016,lp:1200,out:o,rev:1});
  else if(k==='horn')tone(196,{t,w:'sawtooth',to:190,a:.05,d:.5,v:.02,lp:600,out:o,rev:1});
  else if(k==='fly')noise({t,f:300,to:120,a:1.2,d:1.8,v:.1,q:2,out:o,rev:.5});
  else if(k==='chatter')for(let i=0;i<6;i++)tone(R(160,300),{t:t+i*R(.09,.16),w:'sawtooth',d:.08,v:.008,lp:800,out:o,rev:.8});
  else if(k==='clank')[310,742,1190].forEach(f=>tone(f*R(.9,1.1),{t,w:'triangle',d:.4,v:.025,out:o,rev:1}));
  else if(k==='steam')noise({t,f:4200,a:.08,d:.9,v:.03,out:o,rev:.4});
  else if(k==='data')for(let i=0;i<7;i++)tone(pick([880,1175,1320,1760,2349]),{t:t+i*.07,w:'sine',d:.05,v:.016,out:o,rev:.7});
  else if(k==='servo')tone(R(180,260),{t,w:'sawtooth',to:R(380,520),a:.08,d:.35,v:.014,lp:1400,out:o,rev:.7});}

/* ---------- effects ---------- */
const metal=(v)=>[1240,1875,2690,3370].forEach((f,i)=>tone(f*R(.96,1.04),{w:'triangle',d:.22-.03*i,v:v/(i+1.5),rev:.25}));
const growl=(f,d,v)=>{for(let i=0;i<5;i++)tone(f*R(.85,1.15),{t:ctx.currentTime+i*d/5,w:'sawtooth',to:f*.75,a:.03,d:d/4,v,lp:650,rev:.2});noise({f:380,d,a:.08,v:v*.7});};
const chime=(ns,gap,v,w)=>ns.forEach((m,i)=>tone(mtof(m),{t:ctx.currentTime+i*gap,w:w||'triangle',d:.55,v,rev:.6}));
const F={
 swing(){noise({f:700,to:2300,a:.03,d:.13,v:.3,q:1.5});},
 hit(){noise({f:900,ft:'lowpass',d:.1,v:.6});tone(150,{to:60,d:.13,v:.45});},
 crit(){F.hit();metal(.12);tone(90,{to:35,d:.35,v:.6});},
 blunt(){tone(110,{to:45,d:.2,v:.6});noise({f:500,ft:'lowpass',d:.12,v:.5});},
 block(){metal(.24);noise({f:3000,d:.04,v:.2});},
 gun(){noise({f:2600,to:500,ft:'lowpass',d:.13,v:.55,rev:.25});tone(210,{to:55,d:.09,v:.4});},
 shotgun(){noise({f:1700,to:240,ft:'lowpass',d:.28,v:.75,rev:.4});tone(120,{to:36,d:.2,v:.6});noise({t:ctx.currentTime+.3,f:2400,d:.04,v:.16});},
 beam(){tone(1400,{w:'sawtooth',to:140,d:.45,v:.2,lp:3000,rev:.5});tone(70,{to:30,d:.6,v:.5});noise({f:3000,to:400,d:.4,v:.3,rev:.4});},
 step(t){const s={slab:[620,.08],plate:[1500,.09],grate:[2100,.1],asphalt:[640,.07],paving:[700,.08],concrete:[620,.08],grass:[1500,.05],shallow:[1100,.14],wood:[330,.13],carpet:[300,.04],rubble:[1900,.09]}[t]||[600,.08];noise({f:s[0]*R(.85,1.15),d:t==='shallow'?.16:.05,v:s[1]*1.6,q:t==='grate'||t==='plate'?4:1});if(t==='grate'||t==='plate')tone(R(420,520),{w:'triangle',d:.05,v:.02});},
 door(){noise({f:900,to:2600,a:.05,d:.22,v:.18});tone(120,{w:'sawtooth',to:210,a:.03,d:.2,v:.08,lp:800});tone(70,{t:ctx.currentTime+.22,to:45,d:.1,v:.35});},
 chest(){noise({f:1500,d:.03,v:.3});tone(130,{w:'sawtooth',to:210,a:.05,d:.28,v:.05,lp:800});},
 coins(){[1320,1760].forEach((f,i)=>tone(f,{t:ctx.currentTime+i*.07,w:'square',d:.07,v:.05,lp:4000}));},
 potion(){noise({f:5000,to:2600,a:.02,d:.2,v:.14});tone(300,{t:ctx.currentTime+.12,to:620,d:.2,v:.12,rev:.3});},
 eat(){for(let i=0;i<3;i++)noise({t:ctx.currentTime+i*.13,f:1300,d:.06,v:.2});},
 fire(){noise({f:350,to:1500,a:.05,d:.55,v:.55,q:.6,rev:.3});tone(85,{to:40,d:.4,v:.35});},
 lightning(){for(let i=0;i<5;i++)noise({t:ctx.currentTime+i*R(.025,.05),f:R(2500,6000),d:.05,v:.4});tone(70,{w:'sawtooth',to:35,d:.5,v:.25,lp:500,rev:.5});},
 magic(){[0,7,12,19].forEach((n,i)=>tone(mtof(64+n),{t:ctx.currentTime+i*.04,to:mtof(66+n),d:.45,v:.1,rev:.7}));},
 holy(){chime([67,71,74,79],.07,.11,'sine');},
 heal(){chime([72,76,79],.08,.1,'sine');},
 ice(){for(let i=0;i<5;i++)tone(R(2400,5200),{t:ctx.currentTime+i*.03,d:.2,v:.05,rev:.5});},
 poison(){noise({f:900,to:260,d:.4,v:.25});tone(190,{to:90,d:.3,v:.15});},
 buff(){tone(196,{w:'sawtooth',to:294,a:.05,d:.4,v:.1,lp:1100,rev:.4});tone(294,{w:'triangle',to:392,a:.05,d:.4,v:.1,rev:.4});},
 beast(){growl(105,.75,.17);}, robot(){for(let i=0;i<4;i++)tone(pick([220,330,440,660]),{t:ctx.currentTime+i*.07,w:'square',d:.06,v:.05,lp:1800,rev:.2});}, heavy(){growl(48,1.1,.26);noise({f:240,to:110,a:.1,d:1,v:.4,rev:.6});},
 alert(){tone(330,{w:'sawtooth',to:349,d:.25,v:.08,lp:1300,rev:.4});tone(233,{w:'sawtooth',d:.3,v:.09,lp:900});},
 levelup(){chime([62,65,69,74,77],.11,.17);}, learn(){chime([69,74,81],.08,.12);}, quest(){chime([62,69,74],.13,.13);},
 click(){tone(620,{w:'triangle',to:420,d:.035,v:.1});}, panel(){noise({f:1300,to:700,a:.02,d:.1,v:.12});}, page(){noise({f:2600,to:1500,a:.04,d:.16,v:.12});},
 pickup(){noise({f:1100,d:.05,v:.16});tone(380,{to:500,d:.05,v:.06});}, drop(){tone(150,{to:80,d:.08,v:.25});}, equip(){noise({f:2100,d:.06,v:.18});metal(.05);},
 error(){tone(150,{w:'square',d:.09,v:.05,lp:700});},
 trap(){metal(.2);F.blunt();}, death(){tone(180,{w:'sawtooth',to:60,a:.02,d:.45,v:.16,lp:800,rev:.2});noise({t:ctx.currentTime+.25,f:260,ft:'lowpass',d:.2,v:.5});},
 gameover(){[50,49,45,38].forEach((m,i)=>{tone(mtof(m),{t:ctx.currentTime+i*.6,w:'sawtooth',a:.05,d:1.5,v:.16,lp:600,rev:.8});});},
 rest(){chime([57,62,64],.22,.09);}
};
const ALIAS={sword:'swing',miss:'swing',gold:'coins',drink:'potion',shock:'lightning',arcane:'magic',ui:'click',open:'chest',level:'levelup',level_up:'levelup',tracer:'gun',slash:'hit',pierce:'hit',shield:'block'};
A.sfx=function(n,arg){ if(!ctx||ctx.state!=='running'||A.muted)return; const f=F[n]?n:ALIAS[n]; if(!f)return; const t=ctx.currentTime; if(t-(lastSfx[f]||-1)<.045)return; lastSfx[f]=t; F[f](arg); };

/* ---------- events ---------- */
const s=(n,a)=>{try{A.sfx(n,a);}catch(e){}};
const near=o=>{const p=SS.G&&SS.G.player;return !o||!p||o===p||Math.max(Math.abs(o.x-p.x),Math.abs(o.y-p.y))<14;};
if(SS.on){
 SS.onView('attack',e=>{if(!near(e.def))return;if(!e.ranged)s('swing');setTimeout(()=>{if(e.block)s('block');else if(e.hit)s(e.crit?'crit':'hit');},e.ranged?160:90);});
 SS.onView('damage',e=>{if(!near(e.actor))return;if(e.type==='fire')s('fire');else if(e.type==='shock')s('lightning');else if(e.type==='blunt')s('blunt');});
 SS.onView('heal',e=>{if(e.amount>4&&near(e.actor))s('heal');});
 SS.onView('death',e=>{if(near(e.actor))s('death');});
 SS.onView('skill',e=>{if(!near(e.actor))return;s({fire:'fire',arcane:'magic',shock:'lightning',holy:'holy',ice:'ice',poison:'poison',buff:'buff',slash:'swing',pierce:'swing',blunt:'blunt'}[e.fx]||'swing');});
 SS.onView('projectile',e=>s({tracer:'gun',pellets:'shotgun',beam:'beam',fire:'fire',arcane:'magic',shock:'lightning',poison:'poison',net:'swing',rock:'swing'}[e.kind]||'gun'));
 SS.onView('step',e=>s('step',e&&e.terr)); SS.onView('door',()=>s('door')); SS.onView('open',()=>s('chest')); SS.onView('pickup',()=>s('pickup')); SS.onView('equip',()=>s('equip')); SS.onView('gold',()=>s('coins'));
 SS.onView('useItem',e=>{const d=(SS.DATA.items||{})[e.it&&e.it.id]||{};s(d.type==='food'||/noodles|algae|orange|jerky|dumplings|protein/.test(d.id||'')?'eat':/^chip_|^tape_/.test(d.id||'')?'robot':/bandage|splint|patch/.test(d.id||'')?'equip':'potion');});
 SS.onView('spotted',e=>{const d=(SS.DATA.monsters||{})[e.actor&&e.actor.id]||{};s(d.boss||d.huge||(d.hp||0)>=130?'heavy':d.machine?'robot':d.beast?'beast':'alert');});
 SS.onView('trap',()=>s('trap')); SS.onView('levelup',()=>s('levelup')); SS.onView('quest',()=>s('quest')); SS.onView('rest',e=>{if(e&&e.on)s('rest');}); SS.onView('gameover',()=>s('gameover'));
 SS.onView('mapchange',()=>{const m=SS.G&&SS.G.map;if(m)A.music(m.ambient||'street');});
}
if(typeof document!=='undefined'&&document.addEventListener){const u=()=>A.unlock();document.addEventListener('pointerdown',u);document.addEventListener('keydown',u);}
})();
