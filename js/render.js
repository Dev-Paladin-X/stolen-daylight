(function(){ 'use strict'; const SS=window.SS;
const T=32, CH=8, CPX=T*CH;
const now=()=>performance.now();
let cv,ctx,W=0,H=0,dpr=1,S=2,ox=0,oy=0,cam=null,curMap=null,last=0,time=0,dt=0;
let zoomNow=1.5,shakeAmt=0,chunks=new Map(),wallC=[],anims=new Map(),fog=null,fogRoof=null,roofA=[],statics=null,staticsN=-1;
let light,lctx,fogC,fctx,fogImg,vig,scr,sctx,range=null,rangeKey='',pathKey='',autoPath=null;
const lightSpr={},roofC=new WeakMap(),propA=new WeakMap();
function mk(w,h){const c=document.createElement('canvas');c.width=Math.max(1,w|0);c.height=Math.max(1,h|0);return c;}
const FALL={grass:'#2a463a',dirt:'#3b3430',mud:'#2b2829',ash:'#3b3a3f',tiles:'#4b525d',wood:'#48362b',rubble:'#383a3f',carpet:'#431c38',shallow:'#24474e',bridge:'#38404a',water:'#102d37',asphalt:'#242730',paving:'#3d414c',concrete:'#46484f',plate:'#38404a',grate:'#22262f',neon:'#2a2840',track:'#2e2e33',slag:'#c8420f',void:'#050507',chasm:'#08080c',
 w_conc:'#5a6070',w_brick:'#6a484a',w_metal:'#56626f',w_shop:'#4c4760',w_glass:'#2a5260',w_ruin:'#56585e',w_white:'#a8b0bc'};
const WALLISH=t=>!!t&&t[0]==='w'&&t[1]==='_';
const FLAT={rug:1,puddle:1,manhole:1,blood:1,bones:1,bedroll:1,cable:1,stairs_down:1,hatch:1,hatch_open:1,flowers:1,mushrooms:1,drawing:1};
const fb={};
function fallback(key,color,w,h){return fb[key]||(fb[key]=(()=>{const c=mk(w,h),g=c.getContext('2d');g.fillStyle='#14110f';g.fillRect(0,0,w,h);g.fillStyle=color;g.fillRect(1,1,w-2,h-2);g.fillStyle='rgba(255,255,255,.12)';g.fillRect(1,1,w-2,Math.min(8,h/3));return c;})());}
function art(fn,a,b,c,d){try{const f=SS.art&&SS.art[fn];if(f){const r=f.call(SS.art,a,b,c,d);if(r)return r;}}catch(e){}return null;}
const okc=c=>c&&c.width>0&&c.height>0;
function sprite(r,key,color,w,h){ // -> {c,ox,oy}
  if(r&&okc(r.c))return r;
  if(okc(r))return{c:r,ox:(T-r.width)/2,oy:T-r.height};
  return{c:fallback(key,color,w,h),ox:(T-w)/2,oy:T-h};
}
const R=SS.render={zoom:1.5,hover:null,previewPath:undefined,canvas:null,
 init(c){cv=c;R.canvas=c;ctx=c.getContext('2d',{alpha:false});light=mk(2,2);lctx=light.getContext('2d');fogC=mk(2,2);fctx=fogC.getContext('2d');scr=mk(192,192);sctx=scr.getContext('2d');resize();window.addEventListener('resize',resize);},
 setZoom(z){R.zoom=SS.clamp?SS.clamp(z,1.5,3):Math.max(1.5,Math.min(3,z));},
 shake(n){shakeAmt=Math.min(14,Math.max(shakeAmt,n||4));},
 screenToTile(px,py){return[Math.floor((px*dpr-ox)/S/T),Math.floor((py*dpr-oy)/S/T)];},
 worldToScreen(wx,wy){return[(wx*S+ox)/dpr,(wy*S+oy)/dpr];},
 actorPos(a){const n=a&&anims.get(a.uid);return n?[n.x,n.y]:a?[a.x,a.y]:[0,0];},
 view(){return{x0:-ox/S,y0:-oy/S,x1:(W-ox)/S,y1:(H-oy)/S,S,dpr,W,H,ox,oy};},
 invalidate(){chunks.clear();wallC=[];},
 draw
};
function resize(){if(!cv)return;dpr=Math.min(2,window.devicePixelRatio||1);W=cv.width=Math.round(innerWidth*dpr);H=cv.height=Math.round(innerHeight*dpr);cv.style.width=innerWidth+'px';cv.style.height=innerHeight+'px';vig=null;}

/* ---------- animation ---------- */
function anim(a){let n=anims.get(a.uid);if(!n){n={x:a.x,y:a.y,sx:a.x,sy:a.y,tx:a.x,ty:a.y,t:1,flash:0,lunge:0,dx:0,dy:0,alert:0,st:a.ai&&a.ai.state,ph:Math.random()*6,hop:0};anims.set(a.uid,n);}return n;}
function stepAnim(a){const n=anim(a);
  if(a.x!==n.tx||a.y!==n.ty){const d=Math.max(Math.abs(a.x-n.x),Math.abs(a.y-n.y));n.sx=n.x;n.sy=n.y;n.tx=a.x;n.ty=a.y;n.t=0;n.dur=d>8?.001:d>1.8?.2:.15;}
  if(n.t<1){n.t=Math.min(1,n.t+dt/n.dur);const e=n.t*(2-n.t)*.45+n.t*.55;n.x=n.sx+(n.tx-n.sx)*e;n.y=n.sy+(n.ty-n.sy)*e;n.hop=Math.sin(n.t*Math.PI)*3;}else{n.x=n.tx;n.y=n.ty;n.hop=0;}
  if(n.flash>0)n.flash-=dt;if(n.lunge>0)n.lunge-=dt;if(n.alert>0)n.alert-=dt;
  const st=a.ai&&a.ai.state;if(st!==n.st){if(st==='alert'&&a.faction==='hostile')n.alert=1.8;n.st=st;}
  return n;}
SS.onView('attack',e=>{if(!e||!e.att||!e.def)return;const n=anim(e.att),dx=e.def.x-e.att.x,dy=e.def.y-e.att.y,l=Math.hypot(dx,dy)||1;n.lunge=.24;n.dx=dx/l*(e.ranged?-3:13);n.dy=dy/l*(e.ranged?-3:13);if(e.crit)R.shake(6);});
SS.onView('damage',e=>{if(!e||!e.actor)return;anim(e.actor).flash=.22;if(SS.G&&e.actor===SS.G.player)R.shake(Math.min(9,2+(e.amount||0)/5));});
SS.onView('spotted',e=>{if(e&&e.actor)anim(e.actor).alert=1.8;});
SS.onView('mapchange',()=>{curMap=null;});
SS.onView('door',()=>R.invalidate());

/* ---------- floor chunks ---------- */
function floorTile(t,x,y,m){const c=art('floor',t,x,y,m);return okc(c)?c:fallback('f'+t,FALL[t]||'#333',T,T);}
function chunk(cx,cy,m){const k=cx+cy*4096;let c=chunks.get(k);if(c)return c;
  c=mk(CPX,CPX);const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.fillStyle='#0b0a0c';g.fillRect(0,0,CPX,CPX);
  for(let j=0;j<CH;j++)for(let i=0;i<CH;i++){const x=cx*CH+i,y=cy*CH+j;if(x>=m.w||y>=m.h)continue;const t=m.t[y*m.w+x];if(!t||WALLISH(t))continue;
    g.drawImage(floorTile(t,x,y,m),i*T,j*T,T,T);
  }
  chunks.set(k,c);return c;}
function wallCanvas(m,x,y,t){const i=y*m.w+x;let c=wallC[i];if(c)return c;c=art('wall',t,x,y,m);if(!okc(c))c=fallback('w'+t,FALL[t]||'#555',T,42);return wallC[i]=lower(m,x,y,c);}
// a wall with open floor to its north is shortened so it never hides whoever stands there
const lowC=new WeakMap();
function lower(m,x,y,c){const LH=T+3;if(c.height<=LH||y<1||WALLISH(m.t[(y-1)*m.w+x])||m.t[(y-1)*m.w+x]==='void')return c;let o=lowC.get(c);if(o)return o;o=mk(c.width,LH);const g=o.getContext('2d'),w=c.width;g.drawImage(c,0,0,w,11,0,0,w,11);g.drawImage(c,0,c.height-(LH-11),w,LH-11,0,11,w,LH-11);lowC.set(c,o);return o;}
function nearWall(m,x,y){for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const t=m.t[(y+b)*m.w+x+a];if(WALLISH(t))return t;}return'w_conc';}

/* ---------- main draw ---------- */
function world(){ctx.setTransform(S,0,0,S,ox,oy);ctx.imageSmoothingEnabled=false;}
function safe(f){try{f();}catch(e){R.lastError=e;}ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';}
function tint(s,color,a){const c=s.c;if(scr.width<c.width||scr.height<c.height){scr.width=Math.max(scr.width,c.width);scr.height=Math.max(scr.height,c.height);}
  sctx.globalCompositeOperation='source-over';sctx.globalAlpha=1;sctx.clearRect(0,0,scr.width,scr.height);sctx.drawImage(c,0,0);sctx.globalCompositeOperation='source-atop';sctx.globalAlpha=a;sctx.fillStyle=color;sctx.fillRect(0,0,c.width,c.height);return scr;}
function draw(){
  if(!ctx)return;const n=now();dt=Math.min(.05,Math.max(0,(n-last)/1000));last=n;time+=dt;
  if(cv.width!==Math.round(innerWidth*Math.min(2,window.devicePixelRatio||1))||cv.height!==Math.round(innerHeight*dpr))resize();
  const G=SS.G;ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle='#050508';ctx.fillRect(0,0,W,H);
  if(!G||!G.map||!G.player)return;const m=G.map,p=G.player;
  if(m!==curMap){curMap=m;R.invalidate();anims.clear();cam=null;fog=new Float32Array(m.w*m.h).fill(1);roofA=(m.roofs||[]).map(()=>1);statics=null;range=null;rangeKey='';pathKey='';autoPath=null;}
  for(const id of [p])stepAnim(id);
  const pn=anim(p);zoomNow+=(R.zoom-zoomNow)*Math.min(1,dt*10);if(Math.abs(R.zoom-zoomNow)<.005)zoomNow=R.zoom;S=zoomNow*dpr;
  const tx=(pn.x+.5)*T,ty=(pn.y+.3)*T;if(!cam)cam={x:tx,y:ty};const k=1-Math.exp(-dt*7);cam.x+=(tx-cam.x)*k;cam.y+=(ty-cam.y)*k;
  let sx=0,sy=0;if(shakeAmt>.1){sx=(Math.random()-.5)*shakeAmt*dpr*1.4;sy=(Math.random()-.5)*shakeAmt*dpr*1.4;shakeAmt*=Math.exp(-dt*9);}else shakeAmt=0;
  ox=Math.round(W/2-cam.x*S+sx);oy=Math.round(H/2-cam.y*S+sy);
  const x0=Math.max(0,Math.floor(-ox/S/T)),y0=Math.max(0,Math.floor(-oy/S/T)),x1=Math.min(m.w-1,Math.floor((W-ox)/S/T)),y1=Math.min(m.h-1,Math.floor((H-oy)/S/T));
  const V={x0,y0,x1,y1};
  try{if(SS.fx)SS.fx.update(dt);}catch(e){R.lastError=e;}
  safe(()=>updateFog(m,p,V));
  // floor (snapped so no seams)
  ctx.imageSmoothingEnabled=false;
  safe(()=>{for(let cy=y0>>3;cy<=y1>>3;cy++)for(let cx=x0>>3;cx<=x1>>3;cx++){const X=Math.round(ox+cx*CPX*S),Y=Math.round(oy+cy*CPX*S);ctx.drawImage(chunk(cx,cy,m),X,Y,Math.round(ox+(cx+1)*CPX*S)-X,Math.round(oy+(cy+1)*CPX*S)-Y);}});
  world();safe(()=>water(m,V));safe(()=>blood(m,V));safe(()=>flats(m,V));safe(()=>items(m,V));safe(()=>overlays(G,m,p,V));
  safe(()=>sorted(G,m,p,V));
  world();safe(()=>{if(SS.fx)SS.fx.drawWorld(ctx,0);});
  safe(()=>lighting(G,m,p,V));safe(()=>drawFog(m,V));
  world();safe(()=>neon(m,V));world();safe(()=>{if(SS.fx)SS.fx.drawWorld(ctx,1);}); // glowing particles stay bright in the dark
  world();safe(()=>cursor(G,m,p));safe(()=>heads(G,m,p,V));
  ctx.setTransform(1,0,0,1,0,0);safe(vignette);
  safe(()=>{if(SS.fx)SS.fx.drawTop(ctx);});ctx.setTransform(1,0,0,1,0,0);
}
const vis=(m,x,y)=>x>=0&&y>=0&&x<m.w&&y<m.h&&!!m.vis[y*m.w+x],seen=(m,x,y)=>x>=0&&y>=0&&x<m.w&&y<m.h&&!!m.seen[y*m.w+x];
function water(m,V){ctx.fillStyle='rgba(170,205,215,.16)';for(let y=V.y0;y<=V.y1;y++)for(let x=V.x0;x<=V.x1;x++){const t=m.t[y*m.w+x];if(t!=='water'&&t!=='shallow'&&t!=='slag')continue;ctx.fillStyle=t==='slag'?'rgba(255,220,120,.5)':'rgba(170,205,215,.16)';
  for(let i=0;i<2;i++){const h=SS.hash(x,y,i+3),ph=(time*.35+h*3)%1;ctx.globalAlpha=Math.sin(ph*Math.PI);ctx.fillRect(Math.round(x*T+h*20+ph*5),Math.round(y*T+SS.hash(x,y,i+9)*28),5+h*5,1);}}ctx.globalAlpha=1;}
function blood(m,V){for(const b of m.blood||[]){if(b.x<V.x0-1||b.x>V.x1+1||b.y<V.y0-1||b.y>V.y1+1||!seen(m,b.x,b.y))continue;const z0=Math.min(1.5,+b.s||1),s=Math.floor(z0*997),n=3+Math.floor(z0*7);
  for(let i=0;i<n;i++){const a=SS.hash(b.x+i*3,b.y,s+i)*6.28,r=SS.hash(b.x,b.y+i*5,s+i)*12,z=1+Math.floor(SS.hash(i,b.x+b.y,s)*(i<3?6:3));ctx.fillStyle=i&1?b.oil?'rgba(12,14,20,.8)':'rgba(74,14,14,.75)':b.oil?'rgba(24,30,40,.75)':'rgba(98,18,16,.7)';ctx.fillRect(Math.round(b.x*T+16+Math.cos(a)*r-z/2),Math.round(b.y*T+18+Math.sin(a)*r*.7-z/2),z+1,z);}}}
function propSprite(p){const d=SS.PROPS&&SS.PROPS[p.id]||{},w=(p.w||d.w||1)*T;let r=art('prop',p.id,p.uid,p,Math.floor(time*7+(p.x||0)*1.7)&3);if(r&&okc(r.c))return r;if(okc(r))return{c:r,ox:(w-r.width)/2,oy:T-r.height};return{c:fallback('p'+p.id+w,d.light?'#c98a3a':p.id&&p.id.startsWith('tree')?'#33432a':'#6a563e',w-4,p.id&&p.id.startsWith('tree')?70:28),ox:2,oy:p.id&&p.id.startsWith('tree')?-40:2};}
function propSeen(m,p){const w=p.w||1,h=p.h||1;for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(seen(m,p.x+i,p.y-j))return true;return false;}
function inView(p,V,mx,my){return p.x<=V.x1+2&&p.x+(p.w||1)>=V.x0-2&&p.y>=V.y0-1&&p.y-(p.h||1)<=V.y1+(my||4);}
function hovered(p){const h=R.hover;return h&&h[0]>=p.x&&h[0]<p.x+(p.w||1)&&h[1]<=p.y&&h[1]>p.y-(p.h||1);}
const NATURE=/^(tree_|bush|flowers|grass_tall|mushroom|trash)/;
// nature props get a stable per-tile offset, mirror and size so rows do not look planted on a grid
function place(p){const s=propSprite(p);if(!NATURE.test(p.id))return{c:s.c,X:p.x*T+s.ox,Y:p.y*T+s.oy+0,w:s.c.width,h:s.c.height,f:false};
  const jx=Math.round((SS.hash(p.x,p.y,31)-.5)*14),jy=Math.round((SS.hash(p.x,p.y,32)-.5)*10),k=.88+SS.hash(p.x,p.y,33)*.24,f=SS.hash(p.x,p.y,34)>.5,w=Math.round(s.c.width*k),h=Math.round(s.c.height*k),px=16,py=28;
  const ax=f?s.c.width-(px-s.ox):px-s.ox;return{c:/^(tree_[^d]|bush)/.test(p.id)?crown(s.c,Math.floor(SS.hash(p.x,p.y,35)*3)):s.c,X:p.x*T+px+jx-Math.round(ax*k),Y:p.y*T+py+jy-Math.round((py-s.oy)*k),w,h,f};}
// three tones per crown, with a dark halo and shaded underside so neighbouring trees read apart
const crownC=new WeakMap();
function crown(c,i){let a=crownC.get(c);if(!a)crownC.set(c,a=[]);if(a[i])return a[i];const w=c.width,h=c.height,t=mk(w,h),g=t.getContext('2d');g.drawImage(c,0,0);g.globalCompositeOperation='source-atop';
  const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'rgba(205,215,130,.13)');q.addColorStop(.3,'rgba(205,215,130,.02)');q.addColorStop(.65,'rgba(8,12,14,.3)');q.addColorStop(1,'rgba(8,12,14,0)');g.fillStyle=q;g.fillRect(0,0,w,h);
  g.fillStyle=['rgba(10,18,20,.26)','rgba(0,0,0,0)','rgba(170,180,90,.07)'][i];g.fillRect(0,0,w,h);
  const s=mk(w,h),k=s.getContext('2d');k.drawImage(c,0,0);k.globalCompositeOperation='source-in';k.fillStyle='#070a08';k.fillRect(0,0,w,h);
  const o=mk(w,h),m=o.getContext('2d');m.globalAlpha=.3;for(const[x,y]of[[-3,0],[3,0],[0,-3],[0,3],[2,5]])m.drawImage(s,x,y);m.globalAlpha=1;m.drawImage(t,0,0);return a[i]=o;}
function blit(q){if(q.f){ctx.save();ctx.translate(q.X+q.w,q.Y);ctx.scale(-1,1);ctx.drawImage(q.c,0,0,q.w,q.h);ctx.restore();}else ctx.drawImage(q.c,q.X,q.Y,q.w,q.h);}
function drawProp(p,alpha){const s=place(p);ctx.globalAlpha=alpha;blit(s);
  if(alpha===1&&hovered(p)){const d=SS.PROPS&&SS.PROPS[p.id]||{};if(d.container||p.onUse||p.text||p.flag){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.28;blit(s);ctx.globalCompositeOperation='source-over';}}ctx.globalAlpha=1;}
function flats(m,V){for(const p of m.props||[])if(FLAT[p.id]&&inView(p,V)&&propSeen(m,p))drawProp(p,1);}
const iconC={};
function items(m,V){for(const g of m.items||[]){if(g.x<V.x0||g.x>V.x1||g.y<V.y0||g.y>V.y1||!seen(m,g.x,g.y))continue;const id=(g.it&&g.it.id)||g.id;let c=iconC[id];if(!c){c=art('itemIcon',id);if(!okc(c))c=fallback('item','#b59b5a',16,16);iconC[id]=c;}
  const k=Math.min(20/c.width,20/c.height,1),w=c.width*k,h=c.height*k,X=g.x*T+16,Y=g.y*T+18;ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(X,Y+h/2,w/2,3,0,0,7);ctx.fill();ctx.drawImage(c,X-w/2,Y-h/2,w,h);
  const ph=(time*.6+SS.hash(g.x,g.y,2))%1;if(ph<.35){const a=Math.sin(ph/.35*Math.PI),q=X-6+SS.hash(g.x,g.y,Math.floor(time*.6))*12,z=Y-6;ctx.globalAlpha=a;ctx.fillStyle='#fff4c8';ctx.fillRect(q-2,z,5,1);ctx.fillRect(q,z-2,1,5);ctx.globalAlpha=1;}}}

function sorted(G,m,p,V){const L=[];const pn=anim(p),px=(pn.x+.5)*T,py=(pn.y+.35)*T;
  for(let y=V.y0;y<=Math.min(m.h-1,V.y1+1);y++)for(let x=V.x0;x<=V.x1;x++){const t=m.t[y*m.w+x];if(WALLISH(t)&&(seen(m,x,y)||fogRoof[y*m.w+x]))L.push({k:y,f:()=>{const c=wallCanvas(m,x,y,t);ctx.drawImage(c,x*T+(T-c.width)/2,(y+1)*T-c.height);}});}
  for(const d of m.doors||[]){if(d.x<V.x0||d.x>V.x1||d.y<V.y0||d.y>V.y1+1||!(seen(m,d.x,d.y)||fogRoof[d.y*m.w+d.x]))continue;L.push({k:d.y+.05,f:()=>{let c;if(d.secret&&!d.open&&!d.found)c=wallCanvas(m,d.x,d.y,nearWall(m,d.x,d.y));else{c=art('door',d,m);if(c&&c.c)c=c.c;if(!okc(c))c=fallback(d.open?'do':'dc',d.open?'#2a1d12':'#6b4a2a',d.open?8:T,38);c=lower(m,d.x,d.y,c);}ctx.drawImage(c,d.x*T+(T-c.width)/2,(d.y+1)*T-c.height);}});}
  for(const q of m.props||[]){if(FLAT[q.id]||!inView(q,V)||!propSeen(m,q))continue;L.push({k:q.y+.1+(NATURE.test(q.id)?(SS.hash(q.x,q.y,32)-.5)*.18:0),f:()=>{let a=1;if(q.y>pn.y+.2){const s=place(q);if(s.h>44&&px>s.X+4&&px<s.X+s.w-4&&py>s.Y+2&&py<s.Y+s.h)a=.45;}
    let o=propA.get(q);o=o===undefined?a:o+(a-o)*Math.min(1,dt*9);propA.set(q,o);drawProp(q,o>.98?1:o);}});}
  const acts=(m.actors||[]).concat(SS.party.heroes());for(const a of acts){const n=a===p?pn:stepAnim(a);if(a!==p&&(a.dead?!seen(m,a.x,a.y):!vis(m,a.x,a.y)))continue;if(n.x<V.x0-2||n.x>V.x1+2||n.y<V.y0-2||n.y>V.y1+3)continue;L.push({k:n.y+(a.dead?.02:.2),f:()=>actor(a,n,p)});}
  (m.roofs||[]).forEach((r,i)=>{if(r.x>V.x1+1||r.x+r.w<V.x0-1||r.y>V.y1+3||r.y+r.h<V.y0-1)return;if(!r._seen)return;
    let c=roofC.get(r);if(!c){c=art('roof',r.roof,r.w,r.h);if(c&&c.c)c=c.c;if(!okc(c))c=fallback('r'+r.roof+r.w+'x'+r.h,r.roof==='tin'?'#4a5664':r.roof==='neon'?'#2c263e':'#2e313c',r.w*T+8,r.h*T);roofC.set(r,c);}
    const X=r.x*T+(c.ox!==undefined?c.ox:(r.w*T-c.width)/2),Y=r.y*T+(c.oy!==undefined?c.oy:(r.h-1)*T+4-c.height);const inside=r._in,cover=!inside&&px>X&&px<X+c.width&&py>Y&&py<Y+c.height&&pn.y<r.y+r.h;
    const ta=inside?0:cover?.45:1;roofA[i]=(roofA[i]===undefined?1:roofA[i])+(ta-(roofA[i]===undefined?1:roofA[i]))*Math.min(1,dt*7);if(roofA[i]<.02)return;
    L.push({k:r.y+r.h-1+.15,f:()=>{ctx.globalAlpha=roofA[i]>.98?1:roofA[i];ctx.drawImage(c,X,Y);for(const d of SS.engine.roofDoors(m,r))entrance(m,r,d,X,Y);ctx.globalAlpha=1;}});});
  L.sort((a,b)=>a.k-b.k);for(const d of L){try{d.f();}catch(e){R.lastError=e;ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';}}
}
// A roof hides doors in the north, west and east walls: cut the doorway out of it and light the way in.
function entrance(m,r,d){const base=ctx.globalAlpha,x=d.x*T,y=d.y*T,dx=d.x===r.x?-1:d.x===r.x+r.w-1?1:0,dy=dx?0:-1,col=d.locked?'255,90,80':'90,240,215';
  const L=x-(dx<0?9:3),W=T+(dx?12:6),U=y-(dx?16:26),H=y+T-U+(dx?3:0);
  ctx.fillStyle='#070b12';ctx.fillRect(L-2,U-2,W+4,H+4);ctx.fillStyle='#1c2736';ctx.fillRect(L,U,W,H);
  let c=art('door',{...d,x:d.x,y:d.y},m);if(c&&c.c)c=c.c;if(okc(c))ctx.drawImage(c,x+(T-c.width)/2,y+T-c.height);
  ctx.strokeStyle='rgb('+col+')';ctx.lineWidth=2;ctx.strokeRect(L,U,W,H);
  ctx.globalCompositeOperation='lighter';const ox=x+16+dx*T*.9,oy=y+16+dy*T*.9,g=ctx.createRadialGradient(ox,oy,2,ox,oy,44);g.addColorStop(0,'rgba('+col+',.38)');g.addColorStop(1,'rgba('+col+',0)');ctx.fillStyle=g;ctx.fillRect(ox-44,oy-44,88,88);
  // chevrons on the ground outside, running toward the door
  ctx.strokeStyle='rgb('+col+')';ctx.lineWidth=3;for(let i=0;i<3;i++){const q=14+i*11,cx=dx?(dx<0?L:L+W)+dx*q:x+16,cy=dx?y+16:U-q;ctx.globalAlpha=base*(.3+.6*Math.max(0,Math.sin(time*4+i*1.1)));ctx.beginPath();
    if(dx){ctx.moveTo(cx+dx*3,cy-7);ctx.lineTo(cx-dx*3,cy);ctx.lineTo(cx+dx*3,cy+7);}else{ctx.moveTo(cx-7,cy-3);ctx.lineTo(cx,cy+3);ctx.lineTo(cx+7,cy-3);}ctx.stroke();}
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=base;}
function ringColor(a,p){return a===p?'rgba(235,235,225,':a.kind==='player'?'rgba(120,190,235,':a.faction==='hostile'?'rgba(205,50,40,':a.faction==='ally'?'rgba(90,190,90,':'rgba(200,180,110,';}
function actor(a,n,p){let X=n.x*T,Y=n.y*T-n.hop,frame=0;const big=(a.id&&/^(walker|press_rig|mirror_eye|meridian)$/.test(a.id))?2:1;
  if(a.dead||a.down)frame=3;else if(n.lunge>0){frame=2;const l=Math.sin(Math.min(1,(.24-n.lunge)/.24)*Math.PI);X+=n.dx*l;Y+=n.dy*l;}else frame=(Math.floor(time*1.7+n.ph)&1);
  if(n.flash>0&&!a.dead)X+=Math.sin(n.flash*70)*2;
  if(!a.dead){const h=R.hover&&R.hover[0]===a.x&&R.hover[1]===a.y;ctx.fillStyle='rgba(0,0,0,.38)';ctx.beginPath();ctx.ellipse(n.x*T+16,n.y*T+28,11*big,4.5*big,0,0,7);ctx.fill();ctx.strokeStyle=ringColor(a,p)+(h?.95:.38)+')';ctx.lineWidth=h?1.5:1;ctx.beginPath();ctx.ellipse(n.x*T+16,n.y*T+28,12*big,5*big,0,0,7);ctx.stroke();}
  const s=sprite(art('actor',a,frame),'a'+(a===p?'p':a.faction),a===p?'#8a8fa8':a.faction==='hostile'?'#8a3a32':'#6f7f58',22,a.dead?12:36);
  X=Math.round((X+s.ox)*S)/S;Y=Math.round((Y+s.oy)*S)/S;
  ctx.drawImage(s.c,X,Y);if(n.flash>0){const f=tint(s,n.flash>.12?'#ffffff':'#c02018',Math.min(.8,n.flash*4));ctx.drawImage(f,0,0,s.c.width,s.c.height,X,Y,s.c.width,s.c.height);}
  n.top=Y+pad(s.c);}
const padC=new WeakMap();
function pad(c){let v=padC.get(c);if(v!==undefined)return v;v=0;try{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let i=3;i<d.length;i+=4)if(d[i]>40){v=Math.floor(i/4/c.width);break;}}catch(e){}padC.set(c,v);return v;}

/* ---------- overlays ---------- */
function overlays(G,m,p,V){const h=R.hover,tg=G.targeting;
  if(tg){const id=typeof tg==='string'?tg:tg.id,def=SS.DATA.skills&&SS.DATA.skills[id]||{};const key=id+p.x+','+p.y+','+G.turn;
    if(key!==rangeKey){rangeKey=key;range=[];let r=def.range;if(r===undefined)r=1;const st=p.stats||{};if(def.weapon&&(st.range||0)>r)r=st.range;for(let y=p.y-r;y<=p.y+r;y++)for(let x=p.x-r;x<=p.x+r;x++){if(!vis(m,x,y)||WALLISH(m.t[y*m.w+x])||(x===p.x&&y===p.y&&r))continue;range.push([x,y]);}}
    ctx.fillStyle='rgba(150,175,225,.13)';ctx.strokeStyle='rgba(180,200,240,.28)';ctx.lineWidth=.5;for(const[x,y]of range){ctx.fillRect(x*T+1,y*T+1,T-2,T-2);ctx.strokeRect(x*T+1.5,y*T+1.5,T-3,T-3);}
    if(h){let ts=null;try{ts=SS.skills.tiles(p,id,h[0],h[1]);}catch(e){}const inR=range.some(q=>q[0]===h[0]&&q[1]===h[1])||!def.range;ctx.fillStyle=inR?`rgba(220,70,45,${.28+.08*Math.sin(time*6)})`:'rgba(120,120,120,.2)';for(const q of ts||[h])ctx.fillRect(q[0]*T+1,q[1]*T+1,T-2,T-2);}
    return;}
  if(!h)return;let path=R.previewPath;
  if(path===undefined){const key=h+'|'+p.x+','+p.y+'|'+G.turn;if(key!==pathKey){pathKey=key;autoPath=null;if(seen(m,h[0],h[1]))try{autoPath=SS.engine.path(p.x,p.y,h[0],h[1],{adjacent:true});}catch(e){}}path=autoPath;}
  if(!path||!path.length||(SS.engine&&SS.engine.busy))return;let lx=p.x*T+16,ly=p.y*T+18;
  for(const q of path){const x=q[0]*T+16,y=q[1]*T+18;for(let i=1;i<=3;i++){const X=lx+(x-lx)*i/3,Y=ly+(y-ly)*i/3,z=i===3?3:2;ctx.fillStyle='rgba(0,0,0,.45)';ctx.fillRect(Math.round(X-z/2),Math.round(Y-z/2)+1,z,z);ctx.fillStyle=i===3?'rgba(245,242,230,.9)':'rgba(235,232,220,.55)';ctx.fillRect(Math.round(X-z/2),Math.round(Y-z/2),z,z);}lx=x;ly=y;}
}
function cursor(G,m,p){const h=R.hover;if(!h||h[0]<0||h[1]<0||h[0]>=m.w||h[1]>=m.h)return;const a=(m.actors||[]).concat(SS.party.heroes()).find(a=>a!==p&&!a.dead&&a.x===h[0]&&a.y===h[1]&&vis(m,a.x,a.y));
  const col=a&&a.faction==='hostile'?'#e0392c':a?'#e8d48a':seen(m,h[0],h[1])?'#f2efe4':'#77757c';const e=1+Math.sin(time*5)*.8,x=h[0]*T-e+1,y=h[1]*T-e+1,w=T+2*e-2,l=7;
  for(const[c,o]of[['rgba(0,0,0,.6)',1],[col,0]]){ctx.fillStyle=c;const X=x+o,Y=y+o;ctx.fillRect(X,Y,l,2);ctx.fillRect(X,Y,2,l);ctx.fillRect(X+w-l,Y,l,2);ctx.fillRect(X+w-2,Y,2,l);ctx.fillRect(X,Y+w-2,l,2);ctx.fillRect(X,Y+w-l,2,l);ctx.fillRect(X+w-l,Y+w-2,l,2);ctx.fillRect(X+w-2,Y+w-l,2,l);}}
function heads(G,m,p,V){for(const a of (m.actors||[]).concat(SS.party.heroes().filter(h=>h!==p))){if(a.dead||!vis(m,a.x,a.y))continue;const n=anim(a),X=n.x*T+16,top=(n.top===undefined?n.y*T-10:n.top)-5,hv=R.hover&&R.hover[0]===a.x&&R.hover[1]===a.y;
    if(a.maxHp&&(a.hp<a.maxHp&&a.faction!=='neutral'||hv&&a.faction==='hostile')){const w=26;ctx.fillStyle='#0d0a0a';ctx.fillRect(X-w/2-1,top-1,w+2,5);ctx.fillStyle='#3a1512';ctx.fillRect(X-w/2,top,w,3);ctx.fillStyle=a.faction==='hostile'?'#c23327':'#5f9a45';ctx.fillRect(X-w/2,top,Math.max(1,w*Math.max(0,a.hp)/a.maxHp),3);ctx.fillStyle='rgba(255,255,255,.2)';ctx.fillRect(X-w/2,top,Math.max(1,w*Math.max(0,a.hp)/a.maxHp),1);}
    if(a.kind==='player'){ctx.font='bold 8px ui-monospace,Menlo,Consolas,monospace';ctx.textAlign='center';ctx.lineWidth=2.5;ctx.strokeStyle='rgba(10,8,12,.85)';ctx.strokeText(a.name,X,top-4);ctx.fillStyle=SS.party.color(a);ctx.fillText(a.name,X,top-4);if(a.down){ctx.fillStyle='#f0b52c';ctx.fillRect(X-1.5,top-22,3,7);ctx.fillRect(X-1.5,top-13.5,3,3);}}
    if(n.alert>0){const b=Math.min(1,(1.8-n.alert)*8),yy=top-12*b-2;ctx.globalAlpha=Math.min(1,n.alert*3);ctx.fillStyle='#14110f';ctx.fillRect(X-3,yy-1,6,12);ctx.fillStyle='#f0b52c';ctx.fillRect(X-1.5,yy,3,6);ctx.fillRect(X-1.5,yy+7.5,3,2.5);ctx.globalAlpha=1;}
    else if(a.ai&&a.ai.state==='sleep'){ctx.font='bold 8px ui-monospace,Menlo,Consolas,monospace';ctx.fillStyle='#b9c4dd';for(let i=0;i<2;i++){const ph=(time*.5+i*.5+n.ph)%1;ctx.globalAlpha=Math.sin(ph*Math.PI)*.9;ctx.fillText('z',X+5+ph*7,top-ph*12);}ctx.globalAlpha=1;}}}

/* ---------- lighting ---------- */
function lspr(col){let c=lightSpr[col];if(c)return c;c=mk(128,128);const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.86)');r.addColorStop(.55,'rgba(255,255,255,.46)');r.addColorStop(.8,'rgba(255,255,255,.14)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128);g.globalCompositeOperation='source-in';g.fillStyle='#ffb060';g.fillStyle=col;g.fillRect(0,0,128,128);return lightSpr[col]=c;}
// no sun gets through the Canopy: the brightest hour is a dirty dusk
function night(min){const h=((min||0)/60)%24,k=Math.max(0,Math.cos((h-13)/24*6.2832));return 1-.2*k;}
R.night=()=>SS.G?night(SS.G.minutes):0;
function lighting(G,m,p,V){let d=m.dark||0,nt=0;if(m.outdoors){nt=night(G.minutes);d=Math.max(d,nt*(m.ambient==='street'?.62:.76));}const dusk=0;
  const mix=(a,b)=>Math.round(a+(b-a)*d);const am=m.outdoors?[mix(255,40),mix(252,50),mix(243,92)]:[mix(250,60),mix(248,63),mix(250,86)];am[2]=Math.round(am[2]*(1-dusk*.25));am[1]=Math.round(am[1]*(1-dusk*.08));
  const LQ=4,lw=Math.ceil(W/S/LQ)+2,lh=Math.ceil(H/S/LQ)+2;if(light.width!==lw||light.height!==lh){light.width=lw;light.height=lh;}
  const wx=-ox/S,wy=-oy/S;lctx.setTransform(1,0,0,1,0,0);lctx.globalCompositeOperation='source-over';lctx.globalAlpha=1;lctx.fillStyle=`rgb(${am})`;lctx.fillRect(0,0,lw,lh);lctx.globalCompositeOperation='lighter';
  if(!statics||staticsN!==(m.props||[]).length){staticsN=(m.props||[]).length;statics=[];for(const q of m.props||[]){const D=SS.PROPS&&SS.PROPS[q.id];if(D&&D.light)statics.push({x:q.x+(q.w||1)/2,y:q.y+1-(q.h||1)/2-.2,r:D.light.r||4,color:D.light.color||'#ffb060',f:1,q});}}
  const encl=!m.outdoors||(m.dark||0)>=.25,day=encl?Math.max(.8,d):Math.max(.12,d),glow=[];const add=(l,a)=>{const r=l.r*T*1.25,X=l.x*T,Y=l.y*T;if(X+r<wx||Y+r<wy||X-r>wx+W/S||Y-r>wy+H/S)return;let fl=1;if(l.f){const s=l.x*7.3+l.y*3.1;fl=.9+.06*Math.sin(time*7+s)+.05*Math.sin(time*13.7+s*2);}const R2=r*(.96+.06*(fl-.9)*8);lctx.globalAlpha=Math.max(0,Math.min(1,a*fl));lctx.drawImage(lspr(l.color),(X-R2-wx)/LQ,(Y-R2-wy)/LQ,2*R2/LQ,2*R2/LQ);if(l.f||l.g){const q=R2*.7;lctx.globalAlpha*=.6;lctx.drawImage(lspr(l.color),(X-q-wx)/LQ,(Y-q-wy)/LQ,2*q/LQ,2*q/LQ);}if(l.f||l.g||l.p&&encl)glow.push([l,R2*(l.p?.7:.62),a*fl]);};
  
  for(const l of statics){if(l.q&&(l.q.off||l.q.lit===false))continue;const tx=Math.floor(l.x),ty=Math.floor(l.y);if(!seen(m,tx,Math.min(m.h-1,l.q?l.q.y:ty)))continue;add(l,.95*Math.min(1,day*1.3));}
  for(const l of m.lights||[])if(seen(m,l.x,l.y))add({x:l.x+.5,y:l.y+.5,r:l.r||4,color:l.color||'#ffb060',f:1},.95*Math.min(1,day*1.3));
  if(d>.05)for(const p of SS.party.heroes()){if(p!==G.player&&!vis(m,p.x,p.y))continue;const n=anim(p);let lr=0;for(const k in p.equip||{}){const it=p.equip[k];try{const D=it&&SS.inv.def(it);if(D&&D.light)lr=Math.max(lr,D.light);}catch(e){}}if(p.light)lr=Math.max(lr,typeof p.light==='number'?p.light:p.light.r||7);
    add({x:n.x+.5,y:n.y+.4,r:Math.max(7.5,lr+1.5),color:lr?'#ffbe78':'#e0a870',f:lr?1:0,p:1},(lr?1:.85)*Math.min(1,encl?1:d*1.2));}
  let tl=[];try{tl=SS.fx.lights()||[];}catch(e){}for(const l of tl)add({x:l.x,y:l.y,r:l.r,color:l.color||'#ffb060',g:1},(l.a===undefined?1:l.a)*Math.max(.35,d));
  ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=true;ctx.globalCompositeOperation='multiply';ctx.drawImage(light,0,0,lw,lh,0,0,lw*LQ*S,lh*LQ*S);
  ctx.globalCompositeOperation='lighter';world();ctx.imageSmoothingEnabled=true;for(const[l,r,a]of glow){ctx.globalAlpha=Math.min(.42,a*(l.p?.2:l.g?.34:.4)*Math.max(encl?.9:.4,d));ctx.drawImage(lspr(l.color),l.x*T-r,l.y*T-r,2*r,2*r);}
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';}

/* ---------- neon ---------- : the brightest pixels of lit things are drawn again over the dark, so signs and screens really shine */
const emC=new WeakMap();
function emissive(c){let o=emC.get(c);if(o)return o;const w=c.width,h=c.height,g=c.getContext('2d').getImageData(0,0,w,h),d=g.data;let n=0;for(let i=0;i<d.length;i+=4){const a=Math.max(d[i],d[i+1],d[i+2]),b=Math.min(d[i],d[i+1],d[i+2]);if(d[i+3]<200||a<185||a-b<55&&a<238)d[i+3]=0;else n++;}
  o=mk(w,h);if(n)o.getContext('2d').putImageData(g,0,0);o.none=!n;emC.set(c,o);return o;}
const LITWALL={w_shop:1,w_white:1};
function neon(m,V){const G=SS.G,d=Math.max(m.dark||0,m.outdoors?night(G.minutes)*.82:0);if(d<.08)return;const a=Math.min(.95,d*1.3);
  for(let y=V.y0;y<=Math.min(m.h-1,V.y1+1);y++)for(let x=V.x0;x<=V.x1;x++){const t=m.t[y*m.w+x];if(!LITWALL[t]||!vis(m,x,y)&&fogRoof[y*m.w+x]!==2)continue;const e=emissive(wallCanvas(m,x,y,t));if(e.none)continue;ctx.globalAlpha=a*.8;ctx.drawImage(e,x*T+(T-e.width)/2,(y+1)*T-e.height);}
  for(const q of m.props||[]){const D=SS.PROPS[q.id]||{};if(!D.light||q.lit===false||q.off||!inView(q,V))continue;let s=false;for(let i=0;i<(q.w||1)&&!s;i++)for(let j=0;j<(q.h||1)&&!s;j++)s=vis(m,q.x+i,q.y-j);if(!s)continue;const p=place(q),e=emissive(p.c);if(e.none)continue;
    const h=SS.hash(q.x,q.y,9),fl=/^(sign_|billboard|strip)/.test(q.id)&&h>.75&&Math.sin(time*23+h*90)*Math.sin(time*7.1+h*40)>.72?.35:1;ctx.globalAlpha=a*fl;blit({c:e,X:p.X,Y:p.Y,w:p.w,h:p.h,f:p.f});}
  ctx.globalAlpha=1;}

/* ---------- fog ---------- */
function updateFog(m,p,V){const w=m.w,k=Math.min(1,dt*6);
  if(!fogRoof||fogRoof.length!==w*m.h)fogRoof=new Uint8Array(w*m.h);fogRoof.fill(0);
  for(const r of m.roofs||[]){r._in=p.x>=r.x&&p.x<r.x+r.w&&p.y>=r.y&&p.y<r.y+r.h;let s=false,v=false;for(let x=r.x-1;x<=r.x+r.w;x++)for(let y=r.y-1;y<=r.y+r.h;y++){if(x>r.x&&x<r.x+r.w-1&&y>r.y&&y<r.y+r.h-1)continue;if(seen(m,x,y))s=true;if(vis(m,x,y))v=true;}r._seen=s;
    if(!r._in&&s)for(let y=Math.max(0,r.y-1);y<Math.min(m.h,r.y+r.h);y++)for(let x=Math.max(0,r.x);x<Math.min(w,r.x+r.w);x++)fogRoof[y*w+x]=v?2:1;}
  for(let y=Math.max(0,V.y0-2);y<=Math.min(m.h-1,V.y1+2);y++)for(let x=Math.max(0,V.x0-2);x<=Math.min(w-1,V.x1+2);x++){const i=y*w+x,f=fogRoof[i],t=m.vis[i]||f===2?0:m.seen[i]||f===1?.56:1;fog[i]+=(t-fog[i])*k;}}
function drawFog(m,V){const Q=3,fx=V.x0-2,fy=V.y0-2,nx=V.x1-V.x0+5,ny=V.y1-V.y0+5,w=nx*Q,h=ny*Q;if(fogC.width!==w||fogC.height!==h||!fogImg){fogC.width=w;fogC.height=h;fogImg=fctx.createImageData(w,h);}
  const D=fogImg.data,at=(x,y)=>x<0||y<0||x>=m.w||y>=m.h?1:fog[y*m.w+x];let i=0;
  for(let y=0;y<h;y++){const wy=fy+(y+.5)/Q-.5,iy=Math.floor(wy),ty=wy-iy;for(let x=0;x<w;x++){const wx=fx+(x+.5)/Q-.5,ix=Math.floor(wx),tx=wx-ix;
    const a=at(ix,iy),b=at(ix+1,iy),c=at(ix,iy+1),d=at(ix+1,iy+1);let v=(a+(b-a)*tx)*(1-ty)+(c+(d-c)*tx)*ty;
    if(a!==b||a!==c||a!==d){const e=Math.max(a,b,c,d)-Math.min(a,b,c,d);v+=(SS.hash(fx*Q+x,fy*Q+y,77)-.5)*.42*e;}
    v=v<0?0:v>1?1:v;const u=v>.56?(v-.56)/.44:0;D[i]=17-12*u;D[i+1]=22-17*u;D[i+2]=38-30*u;D[i+3]=v*255;i+=4;}}
  fctx.putImageData(fogImg,0,0);world();ctx.imageSmoothingEnabled=true;ctx.drawImage(fogC,fx*T,fy*T,nx*T,ny*T);
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#050508';const L=ox+fx*T*S,Tp=oy+fy*T*S,Rr=L+nx*T*S,B=Tp+ny*T*S;if(L>0)ctx.fillRect(0,0,L+1,H);if(Tp>0)ctx.fillRect(0,0,W,Tp+1);if(Rr<W)ctx.fillRect(Rr-1,0,W-Rr+1,H);if(B<H)ctx.fillRect(0,B-1,W,H-B+1);}
function vignette(){if(!vig){vig=mk(256,160);const g=vig.getContext('2d');g.scale(256/160,1);const r=g.createRadialGradient(80,80,48,80,80,118);r.addColorStop(0,'rgba(4,4,8,0)');r.addColorStop(1,'rgba(4,4,8,.72)');g.fillStyle=r;g.fillRect(0,0,160,160);}ctx.imageSmoothingEnabled=true;ctx.globalAlpha=SS.G&&SS.G.map&&SS.G.map.outdoors?.55:1;ctx.drawImage(vig,0,0,W,H);ctx.globalAlpha=1;
  const p=SS.G&&SS.G.player;if(p&&p.maxHp&&p.hp/p.maxHp<.3&&p.hp>0){ctx.globalAlpha=(.3-p.hp/p.maxHp)*(1.6+.5*Math.sin(time*4));ctx.strokeStyle='#7a0f0c';ctx.lineWidth=26*dpr;ctx.strokeRect(0,0,W,H);ctx.globalAlpha=1;}}
})();
