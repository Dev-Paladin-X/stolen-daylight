(function(){ 'use strict'; const SS=window.SS;
const T=32,MAX=900,rnd=Math.random,rr=(a,b)=>a+rnd()*(b-a),TAU=6.2832;
let P=[],N=[],B=[],J=[],L=[],Q=[],last=-1,t=0,amb=0,map=null;
const C={fire:['#fff0a8','#ffb13b','#f0651e','#a82a12'],arcane:['#ffe0f8','#ff8ae0','#d83ab8','#6a2aa0'],shock:['#ffffff','#bfe6ff','#6fb4ff','#3a6fd0'],holy:['#f0ffff','#a8fff0','#3ad8c8','#1a7a8a'],slash:['#ffffff','#e6e6ea','#a8acb8'],blunt:['#e8dcc0','#b09a78','#6a5a48'],pierce:['#ffffff','#d8dce4','#98a0b0'],ice:['#ffffff','#c8f0ff','#7ac0e8'],poison:['#d8f08a','#8ec040','#4a7a24'],buff:['#e0ffff','#7ae8f0','#ffb8e0'],spark:['#ffffff','#ffe08a','#ff9a3a'],oil:['#2a303c','#14181f','#3a4454'],net:['#f0f0ee','#c8c8c8','#909090'],rock:['#a09a90','#6a655e','#45413c'],blood:['#a01c16','#7a1210','#520c0c'],dust:['#8a7c66','#6a5e4c','#544a3c']};
const GUN={tracer:1,pellets:1,beam:1};
const LC={fire:'#ff9038',arcane:'#ff5ac8',shock:'#80c0ff',holy:'#5af0e0',ice:'#a0e0ff',poison:'#90d040',tracer:'#ffd070',pellets:'#ffb050',beam:'#ffe8a0'};
const pick=a=>a[Math.floor(rnd()*a.length)];
const cx=x=>x*T+16,cy=y=>y*T+12;
function add(o){if(P.length>=MAX)return;o.l=o.life=o.life||.6;o.vx=o.vx||0;o.vy=o.vy||0;o.g=o.g||0;o.s=o.s||2;P.push(o);}
function burst(x,y,pal,n,sp,o){o=o||{};for(let i=0;i<n;i++){const a=rr(0,TAU),v=rr(.2,1)*sp;add({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.8-(o.up||0),g:o.g||0,life:rr(.5,1)*(o.life||.6),s:rr(1,o.s||3),c:pick(pal),add:o.add,dr:o.dr||2});}}
function flash(x,y,r,color,life,a){L.push({x:x/T,y:y/T,r,color,life,l:life,a0:a||1});}
function num(a,text,color,size,big){if(!a)return;const near=N.filter(n=>n.uid===a.uid&&n.l>n.life-.35).length;N.push({uid:a.uid,x:cx(a.x)+rr(-5,5),y:a.y*T-10-near*9,text,color,size,l:1.1,life:1.1,big});if(N.length>60)N.shift();}
function later(d,f){Q.push({d,f});}
const vis=(x,y)=>{const G=SS.G;if(!G||!G.map)return false;const m=G.map;return x>=0&&y>=0&&x<m.w&&y<m.h&&!!m.vis[y*m.w+x];};
const seenA=a=>a&&(SS.G&&a===SS.G.player||vis(a.x,a.y));
function decal(){} // combat.js owns map.blood
const MACHINE=a=>!!((SS.DATA.monsters&&SS.DATA.monsters[a.id]||{}).machine||a.species==='synth'||a.race==='synth');
SS.onView('damage',e=>{const a=e&&e.actor;if(!a||!seenA(a))return;const n=Math.round(e.amount||0),x=cx(a.x),y=cy(a.y);
  num(a,String(n)+(e.crit?'!':''),e.crit?'#ffd23a':a===(SS.G&&SS.G.player)?'#ff7a68':'#ffffff',e.crit?25:17,e.crit);
  const ty=e.type;if(ty&&C[ty]&&LC[ty])burst(x,y,C[ty],8,60,{add:1,life:.5,up:15});
  else if(ty==='arcane'||ty==='unholy')burst(x,y,C.arcane,8,60,{add:1});
  else if(MACHINE(a)){burst(x,y,C.spark,Math.min(16,6+n*.4),130,{g:240,up:50,life:.4,add:1,s:2});burst(x,y,C.oil,5,60,{g:240,up:30});}
  else{burst(x,y,C.blood,Math.min(22,6+n*.6),95,{g:260,up:45,life:.55});if(e.crit||rnd()<.3)decal(a.x,a.y);}});
SS.onView('miss',e=>{if(e&&seenA(e.actor))num(e.actor,'miss','#b8b8b8',14);});
SS.onView('heal',e=>{if(!e||!seenA(e.actor)||!(e.amount>=1))return;num(e.actor,'+'+Math.round(e.amount),'#7fd65a',17);for(let i=0;i<8;i++)add({x:cx(e.actor.x)+rr(-10,10),y:cy(e.actor.y)+rr(0,14),vy:rr(-35,-15),life:rr(.5,1),s:2,c:pick(['#b8f090','#7fd65a','#4a9a3a']),add:1});});
SS.onView('attack',e=>{if(!e||!e.att||!e.def||!seenA(e.def))return;const x=cx(e.def.x),y=cy(e.def.y),a=Math.atan2(e.def.y-e.att.y,e.def.x-e.att.x);
  if(e.block){num(e.def,'block','#a8c4e8',14);burst(x,y,['#fff6c8','#ffd070','#e09030'],10,130,{g:200,add:1,life:.35,s:2});}
  if(!e.ranged)add({k:'arc',x:x-Math.cos(a)*6,y:y-Math.sin(a)*6,a,r:15,life:.18,c:e.hit?'#ffffff':'#9a9aa4',s:e.crit?4:2.5});});
SS.onView('death',e=>{const a=e&&e.actor;if(!a||!seenA(a))return;const x=cx(a.x),y=cy(a.y)+8;if(MACHINE(a)){burst(x,y,C.spark,26,170,{g:240,up:60,life:.6,add:1});burst(x,y,C.oil,12,90,{g:240,up:40});flash(x,y,4,'#ffb050',.35);}else{decal(a.x,a.y);burst(x,y,C.blood,22,110,{g:240,up:55,life:.7});}burst(x,y+6,C.dust,12,40,{life:.8,s:4});});
SS.onView('status',e=>{const a=e&&e.actor;if(!seenA(a))return;const x=cx(a.x),y=cy(a.y),s=e.id;if(s==='burn')burst(x,y,C.fire,12,45,{add:1,up:30});else if(s==='poison')burst(x,y,C.poison,10,35,{up:15});else if(s==='stun'||s==='daze')for(let i=0;i<5;i++)add({k:'orb',x,y:y-24,a:i*TAU/5,r:10,life:1,s:2,c:'#ffe27a'});else if(s==='net')burst(x,y,C.net,16,50,{dr:5});else if(s==='sleep')num(a,'zzz','#a8b8e8',14);else if(s==='overclocked')burst(x,y,C.holy,12,40,{add:1,up:25});});
SS.onView('levelup',()=>{const p=SS.G&&SS.G.player;if(!p)return;const x=cx(p.x),y=cy(p.y);for(let i=0;i<50;i++)add({x:x+rr(-14,14),y:y+rr(0,18),vy:rr(-110,-30),life:rr(.6,1.4),s:rr(1,3),c:pick(C.holy),add:1});add({k:'ring',x,y:y+10,r:44,life:.7,c:'#a8fff0',s:3});flash(x,y,7,'#5af0e0',1.1);num(p,'Level up!','#7af0f0',22,1);});
SS.onView('trap',e=>{if(!e)return;const x=cx(e.x),y=cy(e.y);burst(x,y,e.kind==='poison'?C.poison:C.dust,24,70,{life:.9,s:4});if(e.kind==='rubble')burst(x,y,C.rock,20,120,{g:260,up:70,s:5});shake(6);});
SS.onView('door',e=>{const d=e&&e.door;if(d&&vis(d.x,d.y))burst(cx(d.x),cy(d.y)+12,C.dust,6,25,{life:.7});});
SS.onView('gold',e=>{const p=SS.G&&SS.G.player;if(p&&e&&e.n)num(p,(e.n>0?'+':'')+e.n+' creds','#ffc850',14);});
SS.onView('pickup',()=>{const p=SS.G&&SS.G.player;if(p)burst(cx(p.x),cy(p.y)+10,C.holy,5,30,{add:1,life:.4,s:2});});
SS.onView('move',e=>{if(e&&seenA(e.actor)&&rnd()<.6)for(let i=0;i<3;i++)add({x:cx(e.fx)+rr(-6,6),y:e.fy*T+28,vx:rr(-8,8),vy:rr(-9,-2),life:rr(.3,.55),s:rr(1,3),c:pick(C.dust),al:.45});});
SS.onView('shout',e=>{if(!e||!e.actor||!e.text||!seenA(e.actor))return;B=B.filter(b=>b.a!==e.actor);const text=String(e.text).replace(/<[^>]*>/g,'');const life=Math.min(5,1.8+text.length*.045);B.push({a:e.actor,text,l:life,life});if(B.length>8)B.shift();});
SS.onView('mapchange',()=>{P=[];N=[];B=[];J=[];L=[];Q=[];});
SS.onView('projectile',e=>{if(!e)return;const x0=cx(e.fx),y0=cy(e.fy),x1=cx(e.tx),y1=cy(e.ty),d=Math.hypot(x1-x0,y1-y0);if(e.kind==='shock'){bolt(x0,y0,x1,y1);impact('shock',x1,y1);return;}if(!vis(e.fx,e.fy)&&!vis(e.tx,e.ty))return;const an=Math.atan2(y1-y0,x1-x0);if(GUN[e.kind]){flash(x0+Math.cos(an)*14,y0+Math.sin(an)*14,e.kind==='beam'?6:3.5,LC[e.kind],.12);for(let i=0;i<5;i++)add({x:x0+Math.cos(an)*14,y:y0+Math.sin(an)*14,vx:Math.cos(an+rr(-.5,.5))*rr(40,150),vy:Math.sin(an+rr(-.5,.5))*rr(40,150),life:.14,s:3,c:pick(C.spark),add:1});add({x:x0,y:y0,vx:-Math.sin(an)*50,vy:-60,g:300,life:.5,s:2,c:'#d8a848'});}if(e.kind==='beam'){add({k:'ray',x:x0,y:y0,x1,y1,life:.4,s:9,c:'#ffe8a0'});flash(x1,y1,6,'#ffe8a0',.4);burst(x1,y1,C.spark,18,140,{add:1,life:.5});shake(4);return;}if(e.kind==='pellets'){for(let i=-2;i<3;i++){const q=an+i*.09,D=d*rr(.85,1.05);J.push({x0,y0,x1:x0+Math.cos(q)*D,y1:y0+Math.sin(q)*D,k:'tracer',t:0,d:Math.max(.05,d/900),a:q,h:0});}shake(3);return;}J.push({x0,y0,x1,y1,k:e.kind||'tracer',t:0,d:Math.max(.06,d/(e.kind==='tracer'?1000:e.kind==='rock'?380:440)),a:Math.atan2(y1-y0,x1-x0),h:Math.min(26,d*.1)*(e.kind==='rock'||e.kind==='net'?2:0)});});
function shake(n){if(SS.render&&SS.render.shake)SS.render.shake(n);}
function bolt(x0,y0,x1,y1){const pts=[[x0,y0]],n=Math.max(3,Math.floor(Math.hypot(x1-x0,y1-y0)/14));for(let i=1;i<n;i++)pts.push([x0+(x1-x0)*i/n+rr(-8,8),y0+(y1-y0)*i/n+rr(-8,8)]);pts.push([x1,y1]);add({k:'bolt',pts,x:x0,y:y0,life:.32,c:'#bfe6ff'});flash((x0+x1)/2,(y0+y1)/2,6,'#80c0ff',.35);}
function impact(k,x,y){if(k==='tracer'||k==='pierce')burst(x,y,C.spark,5,90,{life:.2,s:2,add:1});else if(k==='fire')boom(x,y,.7);else if(k==='rock')burst(x,y,C.rock,12,90,{g:240,up:40,s:4});else if(k==='net')burst(x,y,C.net,16,55,{dr:5});else{burst(x,y,C[k]||C.arcane,16,85,{add:k!=='poison',life:.5});if(LC[k])flash(x,y,4,LC[k],.35);}}
function boom(x,y,z){burst(x,y,C.fire,Math.round(26*z),120*z,{add:1,up:22,life:.7,s:5});for(let i=0;i<6*z;i++)add({x:x+rr(-8,8),y:y+rr(-8,8),vx:rr(-14,14),vy:rr(-34,-12),life:rr(.8,1.5),s:rr(4,8),c:'#2a2624',al:.45});flash(x,y,5.5*z+1,'#ff9038',.5);}
SS.onView('skill',e=>{if(!e||!e.actor)return;const a=e.actor,fx=e.fx||'slash',x0=cx(a.x),y0=cy(a.y),x1=cx(e.tx===undefined?a.x:e.tx),y1=cy(e.ty===undefined?a.y:e.ty);
  let ts=e.tiles&&e.tiles.length?e.tiles:[[e.tx===undefined?a.x:e.tx,e.ty===undefined?a.y:e.ty]];if(!seenA(a)&&!ts.some(q=>vis(q[0],q[1])))return;ts=ts.slice(0,40);
  const D=q=>Math.min(.4,Math.hypot(cx(q[0])-x0,cy(q[1])-y0)/600);
  if(fx==='fire'){for(const q of ts)later(D(q),()=>boom(cx(q[0]),cy(q[1]),ts.length>1?.7:.9));if(ts.length>3)later(.15,()=>shake(8));}
  else if(fx==='shock'){let px=x0,py=y0;for(const q of ts){const X=cx(q[0]),Y=cy(q[1]);bolt(px,py,X,Y);burst(X,Y,C.shock,10,100,{add:1,life:.35});if(e.id==='chain_arc'){px=X;py=Y;}}shake(3);}
  else if(fx==='holy'){for(const q of ts){const X=cx(q[0]),Y=cy(q[1])+12;add({k:'beam',x:X,y:Y,life:.65,c:'#a8fff0',s:12});for(let i=0;i<10;i++)add({x:X+rr(-11,11),y:Y+rr(-6,4),vy:rr(-70,-20),life:rr(.5,1),s:rr(1,3),c:pick(C.holy),add:1});}flash(x1,y1,5,'#5af0e0',.7);}
  else if(fx==='arcane'||fx==='ice'||fx==='poison'){const pal=C[fx];for(const q of ts)later(D(q),()=>{const X=cx(q[0]),Y=cy(q[1]);burst(X,Y,pal,ts.length>5?8:18,75,{add:fx!=='poison',life:.7});if(ts.length<6)add({k:'ring',x:X,y:Y+8,r:22,life:.4,c:pal[1],s:2});});flash(x1,y1,5,LC[fx],.6);for(let i=0;i<8;i++)add({k:'orb',x:x0,y:y0,a:i*TAU/8,r:16,life:.45,s:2,c:pal[1]});}
  else if(fx==='buff'){add({k:'ring',x:x0,y:y0+14,r:30,life:.55,c:'#a8f4ff',s:2});for(let i=0;i<18;i++)add({x:x0+rr(-13,13),y:y0+rr(0,16),vy:rr(-60,-18),life:rr(.5,1),s:rr(1,3),c:pick(C.buff),add:1});flash(x0,y0,3.5,'#8af0ff',.5,.6);}
  else{for(const q of ts){const X=cx(q[0]),Y=cy(q[1]),an=Math.atan2(Y-y0,X-x0);if(fx==='blunt'){add({k:'ring',x:X,y:Y+8,r:20,life:.3,c:'#e8dcc0',s:3});burst(X,Y+10,C.dust,8,70,{life:.5,s:4});}else if(fx==='pierce')add({k:'line',x:X,y:Y,a:an,r:20,life:.2,c:'#ffffff',s:2});else add({k:'arc',x:X-Math.cos(an)*6,y:Y-Math.sin(an)*6,a:an,r:19,life:.25,c:'#ffffff',s:4});}if(fx==='blunt')shake(5);}
});
/* ambience */
const dry=(m,X,Y)=>(m.roofs||[]).some(r=>r._in&&X>=r.x*T&&X<(r.x+r.w)*T&&Y>=r.y*T&&Y<(r.y+r.h)*T);
function ambient(dt,G){const m=G.map,v=SS.render.view&&SS.render.view();if(!v)return;const w=v.x1-v.x0,h=v.y1-v.y0;
  if(m!==map){map=m;F.weather='clear';}
  const wet=m.outdoors&&m.ambient!=='garden';F.weather=wet&&SS.hash(Math.floor((G.minutes||0)/140),m.w*7+m.h,21)>.22?'rain':'clear';
  amb+=dt;while(amb>.05){amb-=.05;
    if(m.outdoors){
      if(m.ambient==='garden'){if(rnd()<.25)add({k:'mote',x:rr(v.x0,v.x1),y:rr(v.y0,v.y1),vx:rr(-7,7),vy:rr(-8,3),life:rr(2,5),s:rr(1,2.2),c:pick(['#ffe8a0','#c8f090']),add:1,ph:rnd()*6});}
      else if(rnd()<.04)add({k:'leaf',x:rr(v.x0,v.x1+60),y:v.y0+rr(-10,h*.6),vx:rr(-26,-9),vy:rr(12,24),life:rr(4,7),s:rr(2,3.4),c:pick(['#6a6e7c','#8a8478','#54586a']),ph:rnd()*6});
      if(F.weather==='rain')for(let i=0;i<9;i++){const X=rr(v.x0-20,v.x1+60),Y=rr(v.y0-40,v.y1);if(dry(m,X-20,Y+60)||dry(m,X,Y))continue;add({k:'rain',x:X,y:Y,vx:-60,vy:460,life:rr(.15,.4),s:1,c:'#8ab8d8'});if(rnd()<.4)add({x:X-20,y:Y+60,vy:-12,life:.14,s:2,c:'#a8d0e8',al:.45});}}
    else{const k={factory:.4,yard:.2}[m.ambient];if(k&&rnd()<k)add({x:rr(v.x0,v.x1),y:rr(v.y0,v.y1),vx:rr(-8,8),vy:rr(-26,-8),life:rr(1,3),s:rr(1,2),c:pick(C.fire),add:1,al:.7});
      if(rnd()<.25)add({k:'mote',x:rr(v.x0,v.x1),y:rr(v.y0,v.y1),vx:rr(-5,5),vy:rr(-5,3),life:rr(3,6),s:rr(.7,1.5),c:m.ambient==='archive'?'#8ab8ff':m.ambient==='spire'?'#ffe8c0':'#9aa8b8',al:.35,ph:rnd()*6});}
    for(const p of m.props||[]){const c=p.id==='campfire'||p.id==='fireplace'||p.id==='brazier'||p.id==='forge',tt=p.id==='torch';if(!c&&!tt)continue;const X=(p.x+(p.w||1)/2)*T,Y=p.y*T+(tt?6:12);if(X<v.x0-20||X>v.x1+20||Y<v.y0-20||Y>v.y1+40||!vis(p.x,p.y))continue;
      if(rnd()<(c?.32:.09))add({x:X+rr(-5,5),y:Y,vx:rr(-6,6),vy:rr(-42,-18),life:rr(.5,1.3),s:rr(1,2),c:pick(C.fire),add:1});
      if(p.id==='campfire'&&rnd()<.16)add({x:X+rr(-3,3),y:Y-10,vx:rr(-3,9),vy:rr(-20,-12),life:rr(1.5,2.8),s:rr(3,6),c:'#5a5652',al:.26,gr:3});}
  }}
const F=SS.fx={weather:'clear',
 update(){const n=performance.now();if(last<0)last=n;const e=n-last;if(e<3)return;last=n;const dt=Math.min(.05,e/1000);t+=dt;const G=SS.G;if(!G||!G.map)return;
  for(let i=Q.length-1;i>=0;i--){Q[i].d-=dt;if(Q[i].d<=0){const f=Q[i].f;Q.splice(i,1);f();}}
  try{ambient(dt,G);}catch(e){}
  let j=0;for(const p of P){p.l-=dt;if(p.l<=0)continue;const k=p.dr?Math.exp(-p.dr*dt):1;p.vx*=k;p.vy=p.vy*k+p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.gr)p.s+=p.gr*dt;if(p.ph!==undefined){p.x+=Math.sin(t*2+p.ph)*dt*9;}P[j++]=p;}P.length=j;
  for(const q of J){q.t+=dt/q.d;const X=q.x0+(q.x1-q.x0)*q.t,Y=q.y0+(q.y1-q.y0)*q.t;q.x=X;q.y=Y-Math.sin(Math.min(1,q.t)*Math.PI)*q.h;if(q.k!=='tracer'&&q.k!=='rock')for(let i=0;i<2;i++)add({x:q.x+rr(-3,3),y:q.y+rr(-3,3),vx:rr(-12,12),vy:rr(-12,12),life:rr(.2,.45),s:rr(1,4),c:pick(C[q.k]||C.arcane),add:q.k!=='net'&&q.k!=='poison'});if(q.t>=1)impact(q.k,q.x1,q.y1);}J=J.filter(q=>q.t<1);
  for(const a of[N,B,L])for(const o of a)o.l-=dt;N=N.filter(o=>o.l>0);B=B.filter(o=>o.l>0&&!o.a.dead);L=L.filter(o=>o.l>0);},
 lights(){const o=L.map(l=>({x:l.x,y:l.y,r:l.r,color:l.color,a:l.a0*l.l/l.life}));for(const q of J)if(LC[q.k]&&q.x)o.push({x:q.x/T,y:q.y/T,r:3.5,color:LC[q.k],a:.9});return o;},
 drawWorld(c,only){for(let pass=0;pass<2;pass++){if(only!==undefined&&only!==pass)continue;c.globalCompositeOperation=pass?'lighter':'source-over';for(const p of P){const ad=p.add||p.k==='arc'||p.k==='bolt'||p.k==='beam'||p.k==='ray'||p.k==='orb';if(!!ad!==!!pass)continue;const f=p.l/p.life;c.globalAlpha=Math.min(1,f*2)*(p.al||1);c.fillStyle=c.strokeStyle=p.c;
    switch(p.k){
     case'arc':{const pr=1-f;c.lineWidth=p.s*f+.5;c.beginPath();c.arc(p.x,p.y,p.r,p.a-1.2+pr*.5,p.a-1.2+Math.min(2.4,pr*4));c.stroke();break;}
     case'line':c.lineWidth=p.s;c.beginPath();c.moveTo(p.x-Math.cos(p.a)*p.r,p.y-Math.sin(p.a)*p.r);c.lineTo(p.x+Math.cos(p.a)*p.r*(1-f),p.y+Math.sin(p.a)*p.r*(1-f));c.stroke();break;
     case'ring':c.lineWidth=p.s*f+.4;c.beginPath();c.ellipse(p.x,p.y,p.r*(1-f*f),p.r*(1-f*f)*.55,0,0,7);c.stroke();break;
     case'orb':{const a=p.a+(1-f)*7;c.fillRect(p.x+Math.cos(a)*p.r-1,p.y+Math.sin(a)*p.r*.45-1,p.s,p.s);break;}
     case'bolt':if(rnd()<.15)break;for(const[w,k]of[[5,'#3a6fd0'],[2.5,'#8fcaff'],[1,'#ffffff']]){c.lineWidth=w*f+.4;c.strokeStyle=k;c.beginPath();p.pts.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke();}break;
     case'beam':{const w=p.s*Math.sin(Math.min(1,f)*1.57);c.globalAlpha=f*.35;c.fillRect(p.x-w,p.y-150,w*2,150);c.globalAlpha=f*.6;c.fillRect(p.x-w*.45,p.y-150,w*.9,150);break;}
     case'ray':{const w=p.s*f;for(const[k,cl]of[[1,'#ffb040'],[.5,'#ffe8a0'],[.2,'#ffffff']]){c.globalAlpha=f*(k===1?.4:.9);c.strokeStyle=cl;c.lineWidth=w*k+.5;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x1,p.y1);c.stroke();}break;}
     case'rain':c.globalAlpha=.32;c.lineWidth=.7;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x+1.8,p.y-11);c.stroke();break;
     case'leaf':{const w=p.s*(.4+.6*Math.abs(Math.sin(t*4+p.ph)));c.fillRect(p.x,p.y,w+.6,p.s*.7);break;}
     case'mote':c.globalAlpha=Math.sin(f*Math.PI)*(p.al||.9);c.fillRect(p.x,p.y,p.s,p.s);break;
     default:{const s=Math.max(.6,p.s*(p.gr?1:.4+.6*f));c.fillRect(p.x-s/2,p.y-s/2,s,s);}
    }}}
  c.globalAlpha=1;c.globalCompositeOperation='source-over';
  for(const q of J){if(q.x===undefined||(only!==undefined&&only!==(LC[q.k]?1:0)))continue;c.save();c.translate(q.x,q.y);if(q.k==='tracer'){c.rotate(q.a);c.fillStyle='rgba(255,170,70,.45)';c.fillRect(-22,-1.5,24,3);c.fillStyle='#fff4c8';c.fillRect(-9,-.8,11,1.6);}
   else if(q.k==='rock'){c.rotate(q.t*9);c.fillStyle='#14110f';c.fillRect(-5,-5,10,10);c.fillStyle='#77716a';c.fillRect(-4,-4,8,8);}
   else{const pal=C[q.k]||C.arcane;c.fillStyle=pal[2];c.beginPath();c.arc(0,0,6,0,7);c.fill();c.fillStyle=pal[1];c.beginPath();c.arc(0,0,4,0,7);c.fill();c.fillStyle=pal[0];c.beginPath();c.arc(0,0,2,0,7);c.fill();}c.restore();}},
 drawTop(c){const v=SS.render.view();c.setTransform(v.dpr,0,0,v.dpr,0,0);c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  for(const n of N){const f=1-n.l/n.life,[x,y]=SS.render.worldToScreen(n.x,n.y-f*24),pop=f<.12?1.5-f*4:1;c.globalAlpha=Math.min(1,n.l*3);c.font=`bold ${Math.round(n.size*pop)}px ui-monospace,Menlo,Consolas,monospace`;c.lineWidth=4;c.strokeStyle='rgba(12,8,8,.9)';c.strokeText(n.text,x,y);c.fillStyle=n.color;c.fillText(n.text,x,y);}
  c.font="12px ui-monospace,Menlo,Consolas,monospace";
  for(const b of B){if(!seenA(b.a))continue;const p=SS.render.actorPos(b.a),[x,y0]=SS.render.worldToScreen(p[0]*T+16,p[1]*T-18);if(!b.lines){b.lines=[];let s='';for(const w of b.text.split(/\s+/)){if(s&&c.measureText(s+' '+w).width>190){b.lines.push(s);s=w;}else s=s?s+' '+w:w;}if(s)b.lines.push(s);b.w=Math.max(...b.lines.map(l=>c.measureText(l).width));}
    const h=b.lines.length*16+8,w=b.w+18,y=y0-h-4;c.globalAlpha=Math.min(1,b.l*3,(b.life-b.l)*8);c.fillStyle='rgba(8,12,22,.88)';c.fillRect(x-w/2,y,w,h);c.strokeStyle='#2f8a9a';c.lineWidth=1;c.strokeRect(x-w/2+.5,y+.5,w-1,h-1);c.fillStyle='rgba(8,12,22,.88)';c.beginPath();c.moveTo(x-5,y+h);c.lineTo(x+5,y+h);c.lineTo(x,y+h+6);c.fill();c.fillStyle='#dff0f4';b.lines.forEach((l,i)=>c.fillText(l,x,y+12+i*16));}
  c.globalAlpha=1;}
};
})();
