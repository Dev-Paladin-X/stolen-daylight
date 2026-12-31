(function(){ 'use strict';
const SS=window.SS; const ui=SS.ui=SS.ui||{}; const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;};
const esc=s=>ui.esc(s); const hud=()=>{try{ui.hud.update();}catch(e){}};
const btn=(t,f,c)=>{const b=el('button','btn '+(c||''),t);b.onclick=f;return b;};
const paras=t=>(Array.isArray(t)?t:String(t==null?'':t).split(/\n\n+/)).map(p=>typeof p==='string'?p:p.text||'');

/* ---------- animated backdrop: Veyra Low in the rain, and one hour of somebody else's sunlight ---------- */
function backdrop(m){ const c=el('canvas','bg'); m.el.appendChild(c); const W=560; let H=315,g=null,L=null,signs=[],wins=[]; const drops=[],cars=[];
  for(let i=0;i<130;i++)drops.push({x:SS.hash(i,3,1)*W,y:SS.hash(i,4,1),v:260+SS.hash(i,5,1)*200,l:4+SS.hash(i,6,1)*8});
  for(let i=0;i<9;i++)cars.push({x:SS.hash(i,7,1)*W,y:.3+SS.hash(i,8,1)*.3,v:(i&1?1:-1)*(10+SS.hash(i,9,1)*26),c:i&1?'#ff5a6a':'#c8f0ff'});
  function build(){ H=Math.max(200,Math.round(W*innerHeight/Math.max(1,innerWidth))); c.width=W;c.height=H; g=c.getContext('2d'); L=document.createElement('canvas');L.width=W;L.height=H; const x=L.getContext('2d'),h=SS.hash; signs=[];wins=[];
    const s=x.createLinearGradient(0,0,0,H); s.addColorStop(0,'#0a0d18');s.addColorStop(.3,'#151a2e');s.addColorStop(.62,'#3a2348');s.addColorStop(.78,'#1c1830');s.addColorStop(1,'#07080f'); x.fillStyle=s;x.fillRect(0,0,W,H);
    /* the Canopy */ for(let i=0;i<240;i++){const y=h(i,2,7)*H*.26;x.fillStyle=h(i,1,7)<.5?'rgba(10,12,22,.5)':'rgba(70,64,96,.16)';x.fillRect(h(i,3,7)*W-40|0,y|0,40+h(i,4,7)*90|0,2+h(i,5,7)*5|0);}
    const row=(base,amp,col,seed,wmin,wmax,lit,cols)=>{let X=-6,i=0;while(X<W){const w=wmin+h(i,seed,1)*(wmax-wmin)|0,t=H*base-h(i,seed,2)*H*amp|0;x.fillStyle=col;x.fillRect(X,t,w,H-t);if(h(i,seed,3)<.5)x.fillRect(X+w*.4|0,t-6-h(i,seed,4)*16|0,1,24);if(h(i,seed,5)<.3)x.fillRect(X+3,t-5,w*.5|0,6);
      for(let a=X+2;a<X+w-2;a+=3)for(let b=t+3;b<H*.93;b+=4)if(h(a,b,seed)<lit){x.fillStyle=cols[h(a,b,seed+1)*cols.length|0];x.fillRect(a,b,h(a,b,seed+2)<.2?2:1,1);if(h(a,b,seed+3)<.02)wins.push([a,b]);}
      X+=w+(h(i,seed,6)<.3?2:0);i++;}};
    row(.62,.3,'#1b1c33',11,12,30,.07,['#4a4a78','#5a5080','#3f5a88']);
    /* the Spire */ const sx=W*.76|0;x.fillStyle='#22243e';for(let y=0;y<H*.8;y++){const w=5+y/(H*.8)*15;x.fillRect(sx-w/2|0,y,Math.ceil(w),1);}x.fillStyle='#8a90c0';x.fillRect(sx,0,1,H*.7);x.fillStyle='#ffd88a';for(let y=6;y<H*.7;y+=7)x.fillRect(sx-2,y,1,2);
    row(.7,.26,'#12142a',12,18,40,.1,['#ffc870','#5ad8f0','#d85aa8','#6a6a9a','#6a6a9a']);
    row(.84,.3,'#0a0c1a',13,30,62,.075,['#ffb050','#ffe0a0','#46c8e0','#4a4a70','#4a4a70']);
    const N=['#ff4aaa','#46e6f5','#ffb640','#ff5a4a','#7a6aff'];for(let i=0;i<15;i++){const a=h(i,41,1)*W|0,b=H*(.52+h(i,42,1)*.26)|0,v=h(i,43,1)<.6;signs.push({x:a,y:b,w:v?5:18+h(i,44,1)*12|0,h:v?16+h(i,45,1)*22|0:6,v,c:N[i%5],s:i});}
    x.fillStyle='#070912';x.fillRect(0,H*.9|0,W,H);x.fillStyle='#161a2c';x.fillRect(0,H*.9|0,W,1);
    /* near rooftop, and somebody on it */ x.fillStyle='#04050a';x.fillRect(0,H*.88|0,W*.24|0,H);x.fillRect(W*.03|0,H*.8|0,20,30);x.fillRect(W*.17|0,H*.74|0,1,50);x.fillRect(W*.165|0,H*.76|0,8,1);
    const p=W*.205|0,q=H*.88|0;x.fillRect(p-3,q-14,7,11);x.fillRect(p-2,q-19,5,5);x.fillRect(p-3,q-4,3,5);x.fillRect(p+1,q-4,3,5);x.fillRect(p+3,q-12,9,2);x.fillStyle='#46e6f5';x.fillRect(p+1,q-17,2,1); }
  build(); const rs=()=>build(); addEventListener('resize',rs); let t0=0;
  (function f(t){ if(m.closed){removeEventListener('resize',rs);return;} requestAnimationFrame(f); if(!t||t-t0<40)return; const dt=Math.min(.1,(t-t0)/1000);t0=t; g.globalCompositeOperation='source-over'; g.drawImage(L,0,0);
    for(const o of cars){o.x+=o.v*dt;if(o.x>W+9)o.x=-9;if(o.x<-9)o.x=W+9;g.fillStyle=o.c;g.fillRect(o.x|0,o.y*H|0,2,1);g.globalAlpha=.3;g.fillRect(o.x-Math.sign(o.v)*6|0,o.y*H|0,6,1);g.globalAlpha=1;}
    g.globalCompositeOperation='lighter'; /* the beam: it wanders, and stops on people who paid */
    const bx=W*(.42+Math.sin(t/9000)*.16),k=.8+Math.sin(t/700)*.06,bg=g.createLinearGradient(0,0,0,H*.9);bg.addColorStop(0,'rgba(255,226,150,'+.5*k+')');bg.addColorStop(1,'rgba(255,190,90,'+.1*k+')');g.fillStyle=bg;g.beginPath();g.moveTo(W*.5-9,0);g.lineTo(W*.5+9,0);g.lineTo(bx+34,H*.9);g.lineTo(bx-34,H*.9);g.fill();
    const q=g.createRadialGradient(bx,H*.9,2,bx,H*.9,90);q.addColorStop(0,'rgba(255,205,110,'+.42*k+')');q.addColorStop(1,'rgba(255,180,80,0)');g.fillStyle=q;g.fillRect(0,H*.6,W,H*.4);
    for(const o of signs){const on=!(o.s%4===1&&Math.sin(t/60+o.s*9)>.72);if(!on)continue;const r=g.createRadialGradient(o.x+o.w/2,o.y+o.h/2,1,o.x+o.w/2,o.y+o.h/2,30);r.addColorStop(0,o.c+'55');r.addColorStop(1,o.c+'00');g.fillStyle=r;g.fillRect(o.x-30,o.y-30,o.w+60,o.h+60);
      g.fillStyle=o.c;if(o.v)for(let y=0;y<o.h;y+=4){g.fillRect(o.x+(y&4?1:0),o.y+y,3,1);g.fillRect(o.x+1,o.y+y+1,2,1);}else for(let a=0;a<o.w;a+=4){g.fillRect(o.x+a,o.y,2,4);g.fillRect(o.x+a,o.y+(a&4?0:3),3,1);}
      g.globalAlpha=.22;g.fillRect(o.x,H*.9+(H*.9-o.y)*.12|0,o.w,H*.07|0);g.globalAlpha=1;}
    g.globalCompositeOperation='source-over';g.fillStyle='rgba(160,200,230,.32)';for(const d of drops){d.y+=d.v*dt/H;d.x-=26*dt;if(d.y>1){d.y=-.05;d.x=Math.random()*(W+30);}g.fillRect(d.x|0,d.y*H|0,1,d.l|0);}
  })(0); }

/* ---------- title ---------- */
function clearAll(){ if(ui.openPanel&&ui.panelOpen)try{ui.openPanel(null);}catch(e){} (ui._modals||[]).slice().forEach(m=>m.close()); }
const saved=()=>{try{return !!SS.engine.hasSave();}catch(e){return false;}};
ui.solo={saved:()=>saved(),load:()=>doLoad(),start:(id,n,opt)=>ui.intro(()=>{ clearAll(); try{ SS.engine.newGame(id,SS.party.cleanName(n),opt); if(!SS.G||!SS.G.map)SS.engine.loadMap('relay','start'); }catch(e){console.error(e);ui.title();ui.toast('The game could not start.');return;} hud(); })};
function doLoad(){ let ok=false; try{ok=SS.engine.load();}catch(e){console.error(e);} if(ok===false||!SS.G){ui.toast('That save could not be loaded.');return false;} clearAll(); hud(); return true; }
ui.title=function(){ if(SS.net)SS.net.leave(); clearAll(); const m=ui.modal('screen',{noEsc:true}); backdrop(m); const b=el('div','title-box','<h1>Stolen Daylight</h1><h2>They sell the sun by the hour. Take it back.</h2>'); m.el.appendChild(b);
  b.append(btn('Host a game',()=>ui.host()),btn('Join a game',()=>ui.join()),btn('My heroes',()=>ui.heroes()),btn('How to play',ui.howTo)); try{SS.audio.music('title');}catch(e){} };
ui.howTo=function(){ const m=ui.modal(); const p=el('div','panel narr','<div class="panel-title">How to play</div>'+
  '<p>The world moves only when you do. Every step, shot and swallow is a turn, and your enemies take theirs after it.</p>'+
  '<p><b>Move and act:</b> click a tile, or use <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>. Click enemies to attack, people to talk, lockers and doors to open.</p>'+
  '<p><b>On a phone:</b> tap where you want to go, and tap people, doors and enemies. Tap your hero for the menu. When an enemy is near, attack and skill buttons appear by your thumbs.</p>'+
  '<p><b>Skills:</b> <kbd>1</kbd> to <kbd>0</kbd>, then click a target. They cost energy and need time to recover. Drag skills and medicine onto the bar.</p>'+
  '<p><b>Keys:</b> <kbd>Space</kbd> wait, <kbd>R</kbd> rest, <kbd>F</kbd> search, <kbd>I</kbd> inventory, <kbd>C</kbd> character, <kbd>K</kbd> skills, <kbd>J</kbd> journal, <kbd>F5</kbd> save. The wheel zooms.</p>'+
  '<p><b>Together:</b> up to four people can share a world: one chooses <b>Host a game</b>, the others <b>Join a game</b> with the code. Make your heroes first under <b>My heroes</b>. They keep everything they gain, alone or together, but nobody can be above the host\'s level. Whoever joins appears next to the host. Go where you like; turns are only taken in order when you are in or near a fight. A fallen companion can be helped up by clicking them. If you fall, you roll death saving throws: three of 10 or more and you hold on, three below and you are carried back to safety. Right-click a companion standing next to you to hand things over.</p>'+
  '<p><b>Survive:</b> eat, drink and sleep. Bandage bleeding at once. Wounded limbs lower your health until treated. Fight from doorways, keep walls between you and rifles, and leave when it goes badly. Machines do not bleed, but they hate voltage.</p>'+
  '<p class="dimtxt"><small>This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.</small></p>');
  const a=el('div','acts'); a.appendChild(btn('Close',()=>m.close())); p.appendChild(a); m.el.appendChild(p); };

/* ---------- character creation ---------- */
/* the five who come ready-made; o as for ui.heroMaker: {begin, done(classId,name)} */
ui.charCreate=function(o){ o=o||{}; const raw=SS.DATA.classes||[]; const list=Array.isArray(raw)?raw:Object.keys(raw).map(k=>Object.assign({id:k},raw[k])); if(!list.length)return ui.toast('No heroes are available.');
  const back=()=>m.close(); const m=ui.modal('screen',{onEsc:back}); backdrop(m); const p=el('div','panel cc'); m.el.appendChild(p); p.appendChild(el('div','panel-title','Ready-made heroes')); if(o.note)p.appendChild(el('div','cc-note',o.note)); const row=el('div','cc-row'),body=el('div','cc-body'); p.append(row,body);
  let sel=list[0],typed=false; const nm=el('input','name'); nm.maxLength=22; nm.setAttribute('aria-label','Hero name'); nm.oninput=()=>{typed=true;}; const heroName=c=>c.heroName||c.defaultName||c.name;
  const cards=list.map(c=>{const b=el('button','cc-h'); const pt=el('div','portrait'),cv=ui.art('portrait',c.portrait||c.id); if(cv)pt.appendChild(ui.cv(cv)); b.append(pt,el('div','',esc(c.title||c.name))); b.onclick=()=>{sel=c;draw();}; row.appendChild(b); return b;});
  const A={}; SS.srd.ATTRS.forEach(k=>A[k]=SS.srd.NAMES[k][0]);
  function draw(){ cards.forEach((b,i)=>b.classList.toggle('sel',list[i]===sel)); if(!typed)nm.value=heroName(sel); body.innerHTML=''; const c=sel;
    const d=el('div','','<h4>'+esc(c.title||c.name)+'</h4><p>'+(c.desc||'')+'</p>'+(c.trees?'<p class="dimtxt">Trained in: '+[].concat(c.trees).map(t=>{const q=Array.isArray(SS.DATA.trees)?SS.DATA.trees.find(z=>z.id===t):SS.DATA.trees[t];return esc(q&&q.name||t);}).join(', ')+'</p>':'')+(c.trait||c.perk?'<p class="sk">'+(typeof(c.trait||c.perk)==='string'?c.trait||c.perk:esc((c.trait||c.perk).name)+': '+((c.trait||c.perk).desc||''))+'</p>':''));
    const at=el('div','','<h4>Attributes</h4>'+Object.keys(A).map(k=>'<div class="att"><span>'+A[k]+'</span><b>'+((c.attrs||{})[k]||10)+'</b></div>').join(''));
    const g=el('div','','<h4>Skills</h4>'); const si=el('div','icons'); (c.skills||[]).forEach(s=>{const e=el('div','slot'),k=ui.art('skillIcon',s);if(k)e.appendChild(ui.cv(k));ui.tip(e,()=>ui.skillTip(s));si.appendChild(e);}); g.append(si,el('h4','','Gear')); const gi=el('div','icons');
    const gear=[],push=v=>{ if(!v)return; if(typeof v==='string')gear.push({id:v,qty:1}); else if(Array.isArray(v)){ if(typeof v[0]==='string'&&typeof v[1]==='number')gear.push({id:v[0],qty:v[1]}); else v.forEach(push);} else if(v.id)gear.push({id:v.id,qty:v.qty||1}); else Object.keys(v).forEach(k=>typeof v[k]==='number'?gear.push({id:k,qty:v[k]}):push(v[k])); }; push(c.equip);push(c.gear);push(c.items);push(c.inv);
    gear.forEach(o=>{const i=SS.DATA.items[o.id]; if(!i)return; const e=el('div','slot'),k=ui.art('itemIcon',o.id);if(k)e.appendChild(ui.cv(k));if(o.qty>1){const q=el('span','',o.qty);q.style.cssText='position:absolute;right:2px;bottom:-1px;font-size:11px';e.appendChild(q);}ui.tip(e,'<h4>'+esc(i.name)+'</h4>'+(i.desc||''));gi.appendChild(e);}); g.appendChild(gi); body.append(d,at,g); }
  const ft=el('div','foot'); const l=el('label','','Name &nbsp;'); l.appendChild(nm); const done=o.done||ui.solo.start; const go=()=>done(sel.id,nm.value.trim()||heroName(sel));
  nm.onkeydown=e=>{if(e.key==='Enter')go();}; ft.append(btn('Back',back)); l.appendChild(btn('Random',()=>{typed=true;nm.value=SS.srd.name(sel.race);},'cc-rnd')); ft.append(l,btn(o.begin||'Begin',go)); p.appendChild(ft); draw(); };
function pages(title,arr,last,done){ let i=0; const m=ui.modal('screen',{onEsc:()=>fin(),onKey:e=>{if(e.key==='Enter'||e.key===' '){next();return true;}}}); backdrop(m); const p=el('div','panel narr'); m.el.appendChild(p); const fin=()=>{m.close();done&&done();}; const next=()=>{i++;if(i>=arr.length)fin();else draw();};
  function draw(){ p.innerHTML='<div class="panel-title">'+title+'</div><p>'+arr[i]+'</p>'; const a=el('div','acts'); a.appendChild(btn(i<arr.length-1?'Continue':last,next)); p.appendChild(a);} if(arr.length)draw();else fin(); }
ui.intro=function(done){ pages('Forty-Two',paras(SS.DATA.intro),'Go in',done); };

/* ---------- narrator (queued) ---------- */
/* texts that arrive while a box is open join that box instead of stacking new ones */
let nBox=null;
ui.narrator=function(title,text,done){ const ps=paras(text).filter(Boolean); if(!ps.length)return done&&done();
  if(nBox&&!nBox.m.closed){ if(typeof done==='function')nBox.done.push(done); if(nBox.seen.has(ps.join()))return; nBox.seen.add(ps.join());
    if(nBox.n+ps.length>4){ ps.forEach(t=>SS.log&&SS.log(t)); return; } nBox.n+=ps.length; if(title&&title!==nBox.title)nBox.body.appendChild(el('p','sk',title)); ps.forEach(t=>nBox.body.appendChild(el('p','',t))); return; }
  if(SS.engine&&SS.engine.stop)try{SS.engine.stop();}catch(e){}
  const b=nBox={title,n:ps.length,done:typeof done==='function'?[done]:[],seen:new Set([ps.join()])};
  const m=b.m=ui.modal('',{onKey:e=>{if(e.key==='Enter'||e.key===' '){m.close();return true;}},onClose:()=>{if(nBox===b)nBox=null;b.done.forEach(f=>f());hud();}});
  const p=el('div','panel narr',title?'<div class="panel-title">'+title+'</div>':''); b.body=el('div','',ps.map(t=>'<p>'+t+'</p>').join('')); const a=el('div','acts'); a.appendChild(btn('Continue',()=>m.close())); p.append(b.body,a); m.el.appendChild(p); };

/* ---------- death / ending ---------- */
ui.death=function(){ clearAll(); const G=SS.G,m=ui.modal('death',{noEsc:true}); m.el.append(el('h1','','Signal lost'),el('p','dimtxt',G?esc(G.player.name)+' fell at '+esc(G.map&&G.map.name||'the street')+', level '+G.player.level+', on turn '+G.turn+'.':''));
  if(saved())m.el.appendChild(btn('Load last save',doLoad)); m.el.appendChild(btn('New game',()=>{SS.G=null;ui.title();ui.host(true);hud();})); m.el.appendChild(btn('Main menu',()=>{SS.G=null;ui.title();hud();})); };
ui.ending=function(){ clearAll(); pages('Epilogue',paras(SS.DATA.epilogue(SS.G)),'Good morning',()=>{ const G=SS.G,m=ui.modal('screen',{noEsc:true}); backdrop(m); const b=el('div','title-box','<h1>Daylight</h1><h2>'+(G?esc(G.player.name)+', level '+G.player.level+', '+'day '+(Math.floor((G.minutes||0)/1440)+1):'')+'</h2>'); b.append(btn('Keep exploring',()=>{m.close();hud();}),btn('Main menu',()=>{SS.G=null;ui.title();hud();})); m.el.appendChild(b); }); };

/* ---------- world map ---------- */
const WW=1000,WH=700;
function cityMap(x,W){ const H=SS.hash; x.fillStyle='#070c18';x.fillRect(0,0,WW,WH); x.strokeStyle='rgba(70,230,245,.06)';x.lineWidth=1;for(let i=0;i<=WW;i+=25){x.beginPath();x.moveTo(i+.5,0);x.lineTo(i+.5,WH);x.stroke();}for(let i=0;i<=WH;i+=25){x.beginPath();x.moveTo(0,i+.5);x.lineTo(WW,i+.5);x.stroke();}
  const near=(px,py,d)=>W.nodes.some(n=>Math.hypot(n.x-px,n.y+10-py)<d), river=y=>90+Math.sin(y/90)*34+(y>420?(y-420)*1.9:0);
  for(let a=0;a<WW;a+=22)for(let b=0;b<WH;b+=20){const h=H(a,b,3);if(h<.2||near(a+8,b+8,46)||a<river(b)+18)continue;const w=8+H(a,b,4)*11,d=7+H(a,b,5)*10,z=H(a,b,6),up=2+z*z*13;x.fillStyle='#0c1628';x.fillRect(a,b-up,w,d+up);x.fillStyle=z>.86?'#1f4258':'#13243a';x.fillRect(a,b-up,w,d);x.strokeStyle='rgba(70,200,230,'+(.1+z*.24)+')';x.strokeRect(a+.5,b-up+.5,w-1,d-1);if(H(a,b,7)<.13){x.fillStyle=['#ff4aaa','#ffb640','#46e6f5'][H(a,b,8)*3|0];x.globalAlpha=.75;x.fillRect(a+2,b-up+2,2,2);x.globalAlpha=1;}}
  x.fillStyle='#0a1c30';x.beginPath();x.moveTo(0,0);for(let y=0;y<=WH;y+=10)x.lineTo(river(y),y);x.lineTo(0,WH);x.fill();x.strokeStyle='rgba(70,230,245,.5)';x.lineWidth=1.6;x.beginPath();for(let y=0;y<=WH;y+=10)y?x.lineTo(river(y),y):x.moveTo(river(y),y);x.stroke();
  x.strokeStyle='rgba(70,230,245,.13)';x.lineWidth=1;for(let i=0;i<60;i++){const b=H(i,1,9)*WH,a=H(i,2,9)*(river(b)-26);x.beginPath();x.moveTo(a,b);x.lineTo(a+12,b);x.stroke();}
  const g=x.createRadialGradient(560,120,10,560,120,190);g.addColorStop(0,'rgba(255,220,140,.34)');g.addColorStop(1,'rgba(255,200,110,0)');x.fillStyle=g;x.fillRect(340,0,440,330);
  const v=x.createRadialGradient(WW/2,WH/2,300,WW/2,WH/2,660);v.addColorStop(0,'rgba(4,6,14,0)');v.addColorStop(1,'rgba(4,6,14,.8)');x.fillStyle=v;x.fillRect(0,0,WW,WH);
  x.textAlign='left';x.fillStyle='rgba(122,232,245,.75)';x.font='600 26px '+MF;x.fillText('VEYRA LOW',34,52);x.font='13px '+MF;x.fillStyle='rgba(122,232,245,.45)';x.fillText('street level. No sun for sixty-one years.',34,72);x.save();x.translate(46,560);x.rotate(-1.57);x.fillText('THE OLD HARBOUR',0,0);x.restore();
  x.strokeStyle='rgba(70,230,245,.55)';x.lineWidth=2;for(const [a,b,p,q]of[[14,14,1,1],[WW-14,14,-1,1],[14,WH-14,1,-1],[WW-14,WH-14,-1,-1]]){x.beginPath();x.moveTo(a+p*40,b);x.lineTo(a,b);x.lineTo(a,b+q*40);x.stroke();}}
const MF='"Avenir Next Condensed","Arial Narrow","Roboto Condensed",Arial,sans-serif';
function glyph(x,n,col){ x.save();x.translate(n.x,n.y);x.fillStyle='#070c18';x.strokeStyle=col;x.lineWidth=2;x.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3+Math.PI/6;x.lineTo(Math.cos(a)*23,Math.sin(a)*23);}x.closePath();x.fill();x.shadowColor=col;x.shadowBlur=10;x.stroke();x.shadowBlur=0;x.fillStyle=col;const r=(a,b,w,h)=>x.fillRect(a,b,w,h),P=q=>{x.beginPath();q.forEach((k,i)=>i?x.lineTo(k[0],k[1]):x.moveTo(k[0],k[1]));x.closePath();x.fill();},A=(a,b,q,s,e)=>{x.beginPath();x.arc(a,b,q,s,e);x.stroke();}; switch(n.icon){
  case 'relay':P([[-7,12],[0,-6],[7,12],[3,12],[0,3],[-3,12]]);r(-2,-9,4,4);A(0,-7,8,-2.4,-.7);A(0,-7,12,-2.2,-.9);break; case 'drain':A(0,1,10,0,7);r(-9,3,18,2);r(-5,-7,2,14);r(3,-7,2,14);break; case 'town':P([[-9,-5],[-6,-9],[6,-9],[9,-5],[9,5],[6,9],[-6,9],[-9,5]]);x.fillStyle='#070c18';r(-9,-2,18,1.5);r(-9,2,18,1.5);break;
  case 'foundry':P([[-11,10],[-11,-3],[-4,2],[-4,-3],[3,2],[3,-11],[7,-11],[8,10]]);break; case 'archive':for(let i=0;i<4;i++)r(-9,-10+i*5.4,18,3.6);break; case 'yards':r(-7,-10,14,15);P([[-9,11],[-5,5],[5,5],[9,11],[6,11],[3,7],[-3,7],[-6,11]]);x.fillStyle='#070c18';r(-4,-7,8,5);break;
  case 'garden':P([[0,-12],[8,-2],[4,-2],[9,6],[-9,6],[-4,-2],[-8,-2]]);r(-1.5,6,3,6);break; case 'spire':P([[0,-17],[5,12],[-5,12]]);r(-11,-8,22,2);break; default:A(0,0,8,0,7);} x.restore(); }
const nodeOf=id=>SS.ops.nodeOf(id), route=(a,b)=>SS.ops.route(a,b);
ui.worldMap=function(){ const G=SS.G; if(!G)return; if((ui._modals||[]).some(m=>m.isWorld))return; if(SS.engine.stop)try{SS.engine.stop();}catch(e){} const W=SS.DATA.world,here=nodeOf(G.mapId); let hov=null,go=null,trav=null,wait=false;
  const m=ui.modal('',{onEsc:()=>{if(!trav)m.close();}}); m.isWorld=true; const p=el('div','panel wm'); const c=el('canvas'); c.width=WW;c.height=WH; const ft=el('div','foot'),info=el('div'),bs=el('div'); p.append(c,ft); ft.append(info,bs); m.el.appendChild(p); const base=document.createElement('canvas');base.width=WW;base.height=WH;cityMap(base.getContext('2d'),W); const x=c.getContext('2d'); const open=n=>SS.ops.known(n);
  const line=(pts,col,w,ds)=>{x.strokeStyle=col;x.lineWidth=w;x.setLineDash(ds);x.beginPath();pts.forEach((q,i)=>i?x.lineTo(q.x,q.y):x.moveTo(q.x,q.y));x.stroke();x.setLineDash([]);};
  function draw(){ x.drawImage(base,0,0); const by={};W.nodes.forEach(n=>by[n.id]=n); for(const r of W.roads||[]){const a=by[r[0]],b=by[r[1]];if(a&&b&&open(a)&&open(b))line([a,b],'rgba(70,230,245,.4)',2,[2,7]);} if(go)line(route(here,go).pts,'#ff4aaa',3.5,[11,7]);
    for(const n of W.nodes){if(!open(n))continue;const hot=n===hov||n===go;if(hot){x.fillStyle='rgba(255,74,170,.25)';x.beginPath();x.arc(n.x,n.y,34,0,7);x.fill();}glyph(x,n,hot?'#ff7ac0':'#46e6f5');x.font='600 '+(ui.phone()?32:18)+'px '+MF;x.textAlign='center';x.lineWidth=4;x.strokeStyle='rgba(5,9,18,.92)';x.strokeText(n.name,n.x,n.y+(ui.phone()?52:43));x.fillStyle=hot?'#ffd0e8':'#d8f4f8';x.fillText(n.name,n.x,n.y+(ui.phone()?52:43));}
    const q=trav?trav.pos:{x:here.x,y:here.y-24}; x.fillStyle='#ffb640';x.strokeStyle='#201000';x.lineWidth=2;x.beginPath();x.moveTo(q.x,q.y);x.lineTo(q.x-8,q.y-17);x.arc(q.x,q.y-20,8.5,Math.PI,0);x.closePath();x.fill();x.stroke(); }
  function foot(){ const n=go||hov; info.innerHTML=trav?'Travelling to '+esc(go.name)+'...':n?'<b>'+esc(n.name)+'</b> <span class="gold">'+(n===here?'You are here':route(here,n).h+' hours')+'</span><br><span class="dimtxt">'+(n.desc||'')+'</span>':'<span class="dimtxt">Choose a destination. Walking the city makes you hungry and tired.</span>'; bs.innerHTML=''; if(trav)return; bs.style.whiteSpace='nowrap'; if(go)bs.append(btn(go===here?'Enter':'Travel',start),' '); bs.append(btn('Close',()=>m.close())); }
  const at=e=>{const r=c.getBoundingClientRect(),a=(e.clientX-r.left)*WW/r.width,b=(e.clientY-r.top)*WH/r.height,d=n=>Math.hypot(n.x-a,n.y-b);return W.nodes.filter(n=>open(n)&&d(n)<Math.max(32,24*WW/r.width)).sort((p,q)=>d(p)-d(q))[0]||null;};
  c.onmousemove=e=>{if(trav)return;const n=at(e);if(n!==hov){hov=n;draw();foot();}}; c.onclick=e=>{if(trav)return;go=at(e);draw();foot();}; c.ondblclick=()=>{if(go&&!trav)start();};
  function arrive(){ m.close(); SS.ops.run('arrive'); hud(); }
  function start(){ if(trav||wait)return; if(go===here){ m.close(); SS.ops.run('setOut',go.id); hud(); return; } wait=true; setTimeout(()=>{wait=false;},1500); SS.ops.run('setOut',go.id); }
  // the rules answer with what happens on the way; then the marker sets off
  m.setOut=e=>{ if(trav)return; const r=route(here,go); let L=0;const seg=r.pts.slice(1).map((q,i)=>{const a=r.pts[i],l=Math.hypot(q.x-a.x,q.y-a.y);L+=l;return{a,q,l};}); trav={pos:{x:here.x,y:here.y}};foot(); let evd=!e,paused=false,k=0,l0=0;
    (function f(t){ if(m.closed)return; requestAnimationFrame(f); if(paused){l0=t;return;} const dt=l0?Math.min(.05,(t-l0)/1000):0;l0=t; k=Math.min(1,k+dt/1.9); let d=k*L; for(const s of seg){if(d<=s.l||s===seg[seg.length-1]){const z=Math.min(1,d/(s.l||1));trav.pos={x:s.a.x+(s.q.x-s.a.x)*z,y:s.a.y+(s.q.y-s.a.y)*z};break;}d-=s.l;} draw();
      if(!evd&&k>.5){evd=true;paused=true;event(e,()=>{paused=false;l0=0;});return;} if(k>=1){paused=true;arrive();} })(0); };
  draw();foot(); };
function event(e,done){ let fin=false; const m=ui.modal('',{noEsc:true,onKey:ev=>{const n=+ev.key;if(n&&bs[n-1]){bs[n-1].click();return true;}if(fin&&(ev.key==='Escape'||ev.key==='Enter')){bs[0].click();return true;}}}); let bs=[]; const p=el('div','panel narr'); m.el.appendChild(p);
  const page=(txt,ch)=>{p.innerHTML='<div class="panel-title">'+esc(e.title||'On the way')+'</div><p>'+txt+'</p>';const a=el('div','acts');bs=ch.map(q=>{const b=btn(q.t,q.f);b.style.width='100%';a.appendChild(b);return b;});p.appendChild(a);}; const end=()=>{evBox=null;m.close();hud();done();}; const last=t=>{fin=true;page(t,[{t:'Continue',f:end}]);};
  evBox={m,result:t=>t?last(t):end()}; const ch=e.choices||[]; if(!ch.length)return last(e.text||''); page(e.text||'',ch.map((t,i)=>({t,f:()=>{bs.forEach(b=>b.disabled=true);SS.ops.run('roadChoice',i);}}))); }
let evBox=null;
ui.roadEvent=d=>{ if('result' in d){ if(evBox&&!evBox.m.closed)evBox.result(d.result); return; } const m=(ui._modals||[]).find(m=>m.isWorld); if(m)m.setOut(d.event); };
})();
/* end-of-game events (gameover can be emitted by both combat and engine) */
(function(){ const SS=window.SS; if(!SS.on)return; let dt=null,et=null;
SS.onView('gameover',()=>{ if(dt)return; dt=setTimeout(()=>{dt=null; if(SS.G&&SS.G.player&&(SS.G.over||SS.G.player.dead))SS.ui.death();},1300); });
SS.onView('ending',()=>{ if(et)return; et=setTimeout(()=>{et=null; if(SS.G&&!SS.G.over)SS.ui.ending();},500); });
})();
