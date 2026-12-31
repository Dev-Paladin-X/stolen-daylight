/* The party on screen: hosting, joining, the pool of heroes, rolling one, companions' portraits, the turn order and death saves. */
(function(){ 'use strict'; const SS=window.SS, ui=SS.ui, PT=SS.party, N=SS.net; if(typeof document==='undefined') return;
const el=SS.el, esc=s=>ui.esc(s); const btn=(t,f,c)=>{ const b=el('button','btn '+(c||''),t); b.onclick=f; return b; };
const web=()=>/^https?:$/.test(location.protocol), link=()=>location.origin+location.pathname+'#join='+N.code;
const clear=()=>{ if(ui.panelOpen) ui.openPanel(null); (ui._modals||[]).slice().forEach(m=>m.close()); };
const box=(title,o)=>{ const m=ui.modal(o&&o.cls||'',o), p=el('div','panel narr pt-box','<div class="panel-title">'+title+'</div>'); m.el.appendChild(p); m.p=p; m.acts=el('div','acts'); return m; };
const DIFF={easy:['Easy','Fewer and weaker enemies.'],normal:['Normal','A fair fight for the heroes who show up.'],hard:['Hard','Expect somebody to fall.']};

/* ---------- the pool: up to five heroes, see heroes.js ---------- */
const H=SS.heroes, POOL=H.MAX;
const cls=id=>SS.DATA.classes.find(c=>c.id===id)||{}, kin=id=>(SS.DATA.species.find(s=>s.id===id)||{}).name||'';
const asHero=h=>{ if(h.best) return Object.assign({kind:'player',id:'player',sprite:'player'},h.best); const c=cls(h.classId), t=h.opt?PT.tidyHero(h.opt,h.classId):{}, equip={}; for(const k in c.equip) equip[k]={id:c.equip[k]}; return {kind:'player',id:'player',sprite:'player',classId:h.classId,equip,look:h.look||t.look,species:h.species||t.species||c.race}; };
/* o: {title, note, pick(hero), mine:[heroes already in that game], host: pid the host is playing, limit: the host's level, cancel}; without pick it is for looking after them */
ui.heroes=function(o){ o=o||{}; const back=()=>{ m.close(); if(o.cancel) o.cancel(); }, m=ui.modal('screen',{onEsc:back}), p=el('div','panel cc hpool'); m.el.appendChild(p); let sure=null, chosen=false;
  const choose=(h,old)=>{ if(chosen) return; chosen=true; setTimeout(()=>chosen=false,1500); o.pick(h,old); };
  const card=(h,sub,go,off)=>{ const d=el('div','hp-c'), b=el(go?'button':'div','hp-b'), a=asHero(h), f=el('div','portrait'), c=face(a); if(c){ f.append(a.look?ui.cv(c,c.width*2,c.height*2):ui.cv(c)); if(a.look) f.classList.add('own'); } b.append(f,el('div','','<b>'+esc(h.name)+'</b><small>'+esc((kin(a.species)+' '+(cls(h.classId).title||cls(h.classId).name||'')).trim())+'</small>'+(sub?'<small class="gold">'+sub+'</small>':''))); if(go){ b.disabled=!!off; b.onclick=go; } d.append(b); return d; };
  function draw(){ p.innerHTML=''; p.append(el('div','panel-title',o.title||'My heroes')); if(o.note) p.append(el('div','cc-note',o.note)); const l=H.list(), here=(o.mine||[]).filter(h=>!l.some(q=>q.pid===h.pid));
    if(here.length){ p.append(el('h4','','Already in this game')); const g=el('div','hp-g'); here.forEach(h=>g.append(card(h,'Level '+(+h.level||1)+', go on playing',()=>choose(h)))); p.append(g,el('h4','','My heroes')); }
    const g=el('div','hp-g'); l.forEach(h=>{ const old=(o.mine||[]).find(q=>q.pid===h.pid), busy=o.host===h.pid, f=H.fit(h,o.limit), lv=h.best?h.best.level:1, past=H.levels(h), sub=busy?'Being played by the host':'Level '+lv+(f.echo?', joins at level '+f.level:old?', already in this game':'');
      const c=card(h,sub,o.pick?()=>choose(h,old):null,busy); if(past.length) c.querySelector('small.gold').title='Also kept as they were at level '+past.join(', ');
      c.append(btn(sure===h.pid?'Remove for good?':'Remove',()=>{ if(sure!==h.pid) sure=h.pid; else{ sure=null; H.keep(H.list().filter(q=>q.pid!==h.pid)); } draw(); },'cc-rnd')); g.append(c); });
    if(l.length<POOL) g.append(btn('Create a hero',create,'hp-n')); p.append(g);
    p.append(el('p','dimtxt',(l.length?l.length+' of '+POOL+' places used. ':'Create a hero first. You can keep up to five. ')+(l.length>=POOL?'Remove one to make room for another. ':'')+'Heroes keep everything they gain, alone or in a party.'+(o.limit?' Nobody joins above the host\'s level, which is '+(+o.limit||1)+'. A hero who is higher joins as they were at that level, and stays safe here.':''))); const ft=el('div','foot'); ft.append(btn('Back',back)); p.append(ft); }
  function create(){ const open=(ui._modals||[]).slice(); ui.heroMaker({title:'Create a hero',begin:'Save hero',done:(classId,name,opt)=>{ const l=H.list(); if(l.length<POOL) H.keep(l.concat({pid:H.id(),classId,name:PT.cleanName(name),opt:opt||null})); (ui._modals||[]).slice().forEach(x=>{ if(!open.includes(x)) x.close(); }); draw(); }}); }
  draw(); };

/* ---------- host ---------- */
ui.host=function(alone){ const m=box('Host a game'); let diff='normal', solo=!!alone; const body=el('div'); m.p.append(body,m.acts); m.acts.append(btn('Back',()=>m.close()));
  function draw(){ body.innerHTML=''; const w=el('div','pt-row'); w.append(btn('With friends',()=>{ solo=false; draw(); },solo?'':'active'),btn('On my own',()=>{ solo=true; draw(); },solo?'active':'')); body.append(w);
    let old=false; try{ old=solo?ui.solo.saved():SS.engine.hasSave('party'); }catch(e){}
    body.append(el('p','',solo?'You and the rain, and nobody to carry you home.':'Up to four people, each on their own computer, tablet or phone. The game runs on yours, and you get a code to give to the others. They can join at any time, and appear next to you.'));
    if(!solo){ const r=el('div','pt-row'); for(const k in DIFF) r.append(btn(DIFF[k][0],()=>{ diff=k; draw(); },k===diff?'active':'')); body.append(r,el('p','dimtxt',DIFF[diff][1]+' Fights grow and shrink with the number and level of the heroes in them.')); }
    const a=el('div','pt-row pt-sec'); if(old) a.append(btn(solo?'Continue':'Continue the last party',()=>solo?ui.solo.load():start({resume:true})));
    a.append(btn('New game',()=>ui.heroes({title:'Choose your hero',pick:h=>{ const v=H.enter(h.pid); if(!v) return; if(solo) ui.solo.start(v.classId,v.name,v.opt); else start({classId:v.classId,name:v.name,opt:v.opt,diff}); }}))); body.append(a);
    if(old) body.append(el('p','dimtxt',solo?'A new game takes over the automatic save.':'A new game replaces the last party.')); } draw(); };
function start(o){ const go=()=>{ clear(); let ok=false; try{ ok=N.host(o); }catch(e){ console.error(e); } if(!ok){ ui.title(); return ui.toast('The game could not start.'); } ui.hud.update(); ui.invite(); }; if(o.resume) go(); else ui.intro(go); }
ui.invite=function(){ const G=SS.G; if(!G||!G.online) return; const m=box('Invite your friends'); m.isInvite=true; const p=m.p, code=N.code||''; p.append(el('p','','They choose <b>Join a game</b> on the title screen and type this code:'),el('div','pt-code',esc(code)));
  const copy=(t,s)=>{ const done=()=>ui.toast(s+' copied'); if(navigator.clipboard) navigator.clipboard.writeText(t).then(done,()=>pick()); else pick(); }; const pick=()=>{ const r=document.createRange(); r.selectNodeContents(p.querySelector('.pt-code')); const s=getSelection(); s.removeAllRanges(); s.addRange(r); };
  const r=el('div','pt-row'); r.append(btn('Copy code',()=>copy(code,'Code'))); if(web()) r.append(btn('Copy link',()=>copy(link(),'Link'))); p.append(r);
  m.state=el('p','dimtxt'); p.append(m.state); p.append(el('p','dimtxt',SS.replica?'The game runs on the host\'s device.':'The game runs on this device. If you close this window, or your phone goes to sleep, it stops for everyone, and you can pick it up again later with the same code.'),m.acts); m.acts.append(btn('Play',()=>m.close())); word(); };
let state=''; const WORDS={connecting:'Opening the door...',ready:'Ready. Friends can join now, or at any time later.',offline:'The service that introduces players cannot be reached. Trying again...',taken:'This code is still in use, perhaps by another window of yours. Trying again...'};
function word(){ const m=(ui._modals||[]).find(m=>m.isInvite); if(m) m.state.textContent=SS.replica?'':WORDS[state]||''; }

/* ---------- join ---------- */
ui.join=function(){ const m=box('Join a game'), r=el('div','pt-row'), i=el('input','name'); i.placeholder='Code'; i.maxLength=80; try{ i.value=localStorage.getItem('daylight_code')||''; }catch(e){} i.setAttribute('aria-label','Invitation code'); const go=()=>ui.joinParty(i.value.replace(/^.*join=/,'')); i.onkeydown=e=>{ if(e.key==='Enter') go(); };
  r.append(i,btn('Join',go)); m.p.append(el('p','','Type the code the host gave you. Then you choose one of your heroes, and appear next to the host.'),r,m.acts); m.acts.append(btn('Back',()=>m.close())); i.focus(); };
let wait=null; const shut=()=>{ if(wait){ const w=wait; wait=null; w.close(); } };
function waiting(t){ if(wait&&!wait.closed){ wait.msg.innerHTML=t; return; } const m=wait=box('Joining',{noEsc:true}); m.msg=el('p','',t); m.p.append(m.msg,m.acts); m.acts.append(btn('Cancel',()=>{ N.leave(); shut(); if(!SS.G) ui.title(); })); }
ui.joinParty=function(code){ code=String(code||'').toLowerCase().replace(/[^a-z0-9]/g,''); if(!code) return ui.toast('Type the code from the invitation.'); waiting('Looking for the host...'); N.join(code).catch(e=>{ shut(); if(e==='Cancelled.') return; N.leave(); ui.toast(typeof e==='string'?esc(e):'Could not connect.'); }); };
ui.netStatus=function(s,d){
  if(N.role==='host'){ state=s; word(); if(s==='offline'&&!((ui._modals||[]).some(m=>m.isInvite))) ui.toast('New players cannot join for the moment.'); return; }
  if(s==='pick'){ shut(); const who=d.heroes.map(h=>'<b>'+esc(h.name)+'</b> ('+esc(h.classId)+', level '+(+h.level||1)+')').join(', ');
    ui.heroes({title:'Choose your hero',note:'Already there: '+who,mine:d.mine||[],host:d.host,cancel:()=>{ N.leave(); ui.title(); },limit:d.limit,pick:(h,old)=>{ waiting('Taking your place...');
      if(h.uid){ const run=h.run||H.id(); return N.takeHero(h.uid,{pid:h.pid||H.id(),run}); } // from before heroes were kept, or made elsewhere
      const f=H.fit(h,d.limit); if(old&&!h.best){ const run=old.run||H.id(); H.claim(h.pid,run); return N.takeHero(old.uid,{run}); } if(old&&old.run&&old.run===f.run&&old.level===f.level) return N.takeHero(old.uid);
      const v=H.enter(h.pid,d.limit); N.sendHero(v.classId,v.name,v.opt); }}); }
  else if(s==='playing'){ try{ localStorage.setItem('daylight_code',N.code); }catch(e){} clear(); wait=null; ui.hud.update(); ui.toast('You have joined the party.'); }
  else if(s==='lost'){ waiting('The connection to the host dropped. Trying to get back in for the next few minutes...'); }
  else if(s==='refused'||s==='gone'){ shut(); SS.G=null; ui.title(); const m=box('The party'); m.p.append(el('p','',s==='gone'?'The host could not be reached again. Your hero is safe in the host\'s game, so you can rejoin with the same code.':esc(d||'The host turned you away.')),m.acts); m.acts.append(btn('Close',()=>m.close())); } };
addEventListener('hashchange',()=>byLink()); function byLink(){ const m=/join=([a-z0-9]+)/i.exec(location.hash); if(!m) return; try{ history.replaceState(null,'',location.pathname+location.search); }catch(e){} if(SS.G&&SS.G.player) return ui.toast('Leave this game first, then open the link again.'); ui.joinParty(m[1]); } ui.byLink=byLink;

/* ---------- make a hero ---------- */
const BEST={vanguard:['str','con','dex','wis','cha','int'],mender:['wis','str','con','cha','dex','int'],weaver:['int','dex','con','wis','cha','str'],ghost:['dex','con','wis','cha','int','str'],marksman:['dex','wis','con','str','cha','int']};
const SKIN=['#f0cba8','#d8a983','#c49a76','#a87b58','#8a6044','#5f3f2c'],HAIR=['#1f1a22','#4a3322','#8a5030','#c9a35c','#e4e0ea','#8a9aa8','#e0408a','#28b8c8','#6a4ad0','#4ab870'],CLOTH=['#8a3440','#3a4c80','#4a6250','#6b5c44','#6a3a6a','#2c7078','#34363f'],STYLE=[['Short',{}],['Long',{long:1}],['Tied up',{bun:1}],['Bald',{bald:1}],['Curly',{curly:1}]],BEARD=[['None',0],['Short',1],['Full',4],['Long',9]];
/* One rule: the six scores are the player's. They move only when the player swaps two, rolls, or asks for the class's best order.
   Class, people, male or female, skills and looks leave them alone; a people's bonus is shown beside a score, never mixed into it. */
ui.heroMaker=function(o){ const back=()=>{ m.close(); if(o.cancel) o.cancel(); }, m=ui.modal('screen',{onEsc:back}), p=el('div','panel cc hm'); m.el.appendChild(p); const C=SS.DATA.classes, S=SS.DATA.species, ATT=SS.srd.ATTRS;
  let cls=SS.pick(C), sp=SS.pick(S), fem=SS.chance(50), rolled=false, at={}, pick=null, skills=cls.skills.slice(), about=null, own=false, look, typed=false;
  const suit=set=>{ const s=set.slice().sort((a,b)=>b-a); BEST[cls.id].forEach((k,i)=>at[k]=s[i]); }, suits=()=>BEST[cls.id].every((k,i,l)=>!i||at[l[i-1]]>=at[k]);
  const hairdo=()=>fem?SS.pick([1,2,4]):SS.pick([0,0,4]), dress=()=>{ look=SS.srd.look(sp.id); look.style=look.style===3&&!fem?3:hairdo(); own=false; };
  suit(SS.srd.ARRAY); dress();
  const nm=el('input','name'); nm.maxLength=22; nm.placeholder='Your hero\'s name'; nm.setAttribute('aria-label','Hero name'); nm.oninput=()=>typed=!!nm.value.trim(); const rename=()=>{ nm.value=SS.srd.name(sp.id); typed=false; }; rename();
  const opt=()=>({base:Object.assign({},at),species:sp.id,skills:skills.slice(),look:Object.assign({skin:look.skin,hair:look.hair,shirt:look.shirt,visor:look.visor,arm:look.arm,fem:fem?1:0,beard:fem?0:BEARD[look.beard][1]},STYLE[look.style][1])});
  const g=el('div','hm-g'), pv=el('div','hm-a-pv'), who=el('div','hm-a-cls'), sc=el('div','hm-a-att'), lk=el('div','hm-a-look'), pic=el('div','hm-pv'), sex=el('div','hm-p hm-sex'), nr=el('div','hm-name'), ft=el('div','foot'); g.append(pv,who,sc,lk);
  nr.append(nm,btn('Random',rename)); pv.append(pic,sex,nr);
  ft.append(btn('Back',back)); if(ui.charCreate) ft.append(btn('Ready-made heroes',()=>ui.charCreate(o),'hm-ready'));
  ft.append(btn(o.begin||'Begin',()=>{ const n=nm.value.trim(); if(!n){ ui.toast('Give your hero a name.'); return nm.focus(); } if(!skills.length) return ui.toast('Choose at least one skill.'); o.done(cls.id,n,opt()); },'hm-go'));
  p.append(el('div','panel-title',o.title||'Create a hero'),g,ft);
  function draw(){ sex.innerHTML=who.innerHTML=sc.innerHTML=lk.innerHTML=pic.innerHTML='';
    [['Male',false],['Female',true]].forEach(([t,v])=>{ const b=btn(t,()=>{ if(fem===v) return; fem=v; if(!own) look.style=hairdo(); draw(); },fem===v?'active':''); b.setAttribute('aria-pressed',fem===v); sex.append(b); });
    const eq={}; for(const k in cls.equip) eq[k]={id:cls.equip[k]}; const a=ui.art('actor',{kind:'player',id:'player',sprite:'player',classId:cls.id,equip:eq,look:PT.tidyHero(opt(),cls.id).look},0); if(a&&a.c) pic.append(ui.cv(a.c,a.c.width*3.4,a.c.height*3.4));
    who.append(el('h4','','Class')); const cr=el('div','hm-p'); C.forEach(k=>cr.append(btn(esc(k.title||k.name),()=>{ if(cls===k) return; cls=k; skills=k.skills.slice(); about=null; draw(); },k===cls?'active':''))); who.append(cr,el('p','dimtxt',cls.desc||''));
    who.append(el('h4','','People')); const sr=el('div','hm-p'); S.forEach(k=>sr.append(btn(k.name,()=>{ if(sp===k) return; const same=sp.sk.includes(look.skin)&&k.sk===sp.sk; sp=k; if(!same) look.skin=SS.pick(k.sk); if(!typed) rename(); draw(); },k===sp?'active':''))); who.append(sr,el('p','dimtxt',sp.desc));
    sc.append(el('h4','','Attributes')); ATT.forEach(k=>{ const [n,d]=SS.srd.NAMES[k], b=sp.attrs[k]||0, row=el('button','hm-at'+(pick===k?' sel':''),'<span>'+n+'</span><b>'+at[k]+'</b><i>'+(b?'+'+b:'')+'</i>'); ui.tip(row,'<b>'+n+'</b><br>'+d+(b?'<div class="gold">+'+b+' for being '+esc(sp.name)+', so '+(at[k]+b)+' in play</div>':'')); row.onclick=()=>{ ui.tooltip.hide(); if(pick&&pick!==k){ const t=at[k]; at[k]=at[pick]; at[pick]=t; pick=null; } else pick=pick?null:k; draw(); }; sc.append(row); });
    sc.append(el('p','dimtxt',pick?'Now choose the one to swap <b>'+SS.srd.NAMES[pick][0]+'</b> with.':'Choose two to swap them. The + is what your people add.'+(rolled?'':' The set is 15, 14, 13, 12, 10, 8.')));
    const ar=el('div','pt-row'), best=btn('Best for '+esc(cls.title||cls.name),()=>{ suit(ATT.map(k=>at[k])); pick=null; draw(); }); best.disabled=suits(); ar.append(best,btn(rolled?'Roll again':'Roll the dice',()=>{ rolled=true; deal(SS.srd.rollSet()); })); if(rolled) ar.append(btn('Standard scores',()=>{ rolled=false; deal(SS.srd.ARRAY); })); sc.append(ar);
    sc.append(el('h4','','First skills ('+skills.length+' of 3)')); const si=el('div','icons'); PT.firstSkills(cls).forEach(id=>{ const e=el('button','slot'+(skills.includes(id)?' hm-on':'')), k=ui.art('skillIcon',id), d=SS.DATA.skills[id]||{}; e.setAttribute('aria-label',d.name||id); if(k) e.append(ui.cv(k)); if(!ui.phone()) ui.tip(e,()=>ui.skillTip(id)); e.onclick=()=>{ ui.tooltip.hide(); about=id; const i=skills.indexOf(id); if(i>=0) skills.splice(i,1); else{ if(skills.length>=3) skills.shift(); skills.push(id); } draw(); }; si.append(e); }); sc.append(si);
    const q=about&&SS.DATA.skills[about]; sc.append(el('p','dimtxt hm-say',q?'<b>'+esc(q.name)+'</b>'+(skills.includes(about)?'':' (left out)')+'. '+(q.desc||''):skills.map(s=>esc((SS.DATA.skills[s]||{}).name||s)).join(', ')));
    const dots=(t,list,k)=>{ const d=el('div','hm-d','<span>'+t+'</span>'); list.forEach(v=>{ const b=el('button','hm-c'+(look[k]===v?' sel':'')); b.style.background=v; b.setAttribute('aria-label',t); b.onclick=()=>{ look[k]=v; own=true; draw(); }; d.append(b); }); lk.append(d); }, step=(t,list,k)=>{ const d=el('div','hm-d','<span>'+t+'</span>'); d.append(btn(list[look[k]][0],()=>{ look[k]=(look[k]+1)%list.length; own=true; draw(); })); lk.append(d); };
    lk.append(el('h4','','Looks')); dots('Skin',sp.sk,'skin'); dots('Hair',HAIR,'hair'); dots('Clothes',CLOTH,'shirt'); step('Hairstyle',STYLE,'style'); if(!fem) step('Beard',BEARD,'beard'); lk.append(btn('Random look',()=>{ dress(); draw(); })); }
  // a new set of six keeps the player's own order: the highest goes where the highest was
  function deal(set){ const s=set.slice().sort((a,b)=>b-a), by=ATT.slice().sort((a,b)=>at[b]-at[a]); by.forEach((k,i)=>at[k]=s[i]); pick=null; draw(); }
  draw(); };

/* ---------- in play: companions, turn order, death saves ---------- */
let R=null, last={}; const set=(k,v,f)=>{ if(last[k]!==v){ last[k]=v; f(); } };
function face(h){ if(h.look){ const a=ui.art('actor',Object.assign({},h,{dead:false,down:null}),0); return a&&a.c; } const c=SS.DATA.classes.find(c=>c.id===h.classId)||{}; return ui.art('portrait',c.portrait||h.classId); }
function build(){ R=el('div'); R.id='party'; document.getElementById('ui').append(R); R.f=el('div','pt-frames'); R.o=el('div','pt-order hidden'); R.append(R.f,R.o); R.s=el('div','pt-ds hidden'); R.append(R.s); }
// your own death saving throws; nobody else sees them
let fate={n:0,until:0,spin:0,roll:0}; const END={up:'A natural 20. You are back on your feet!',dead:'You slip away...',stable:'You hold on. Unconscious, but stable.'};
function saves(v){ const b=R.s; b.classList.toggle('hidden',!v); if(!v) return; const pip=(n,c)=>'<span class="'+c+'">'+[0,1,2].map(i=>'<i class="'+(i<n?'on':'')+'"></i>').join('')+'</span>', spin=Date.now()<fate.spin, r=fate.roll;
  const text=spin?'Rolling...':fate.until>Date.now()&&fate.end?END[fate.end]:v.stable?END.stable:!r?(fate.n?'You are struck while down.':'A companion can help you up.'):r===1?'A natural 1 counts as two failures.':r>=10?'You cling on.':'You are fading.';
  b.innerHTML='<h4>Death saving throws</h4><div class="d20'+(spin?' spin':r>=10?' good':r?' bad':'')+'">'+(spin?'?':r||'-')+'</div><div class="pips"><small>Saved</small>'+pip(v.s,'good')+pip(v.f,'bad')+'<small>Failed</small></div><p>'+text+'</p>'; }
SS.onView('deathsave',e=>{ const t=Date.now(); fate={n:fate.n+1,roll:+e.roll||0,s:+e.s||0,f:+e.f||0,end:e.end||null,stable:e.end==='stable',spin:e.roll?t+650:0,until:e.end?t+3600:0}; try{ SS.audio.sfx('panel'); }catch(x){} });
SS.onView('down',e=>{ if(SS.G&&e.actor===SS.G.player) fate={n:0,until:0,spin:0,roll:0}; });
function update(){ const G=SS.G, on=!!(G&&G.online&&G.player); if(!R){ if(!on) return; build(); } set('on',on,()=>R.classList.toggle('hidden',!on)); if(!on) return; const me=G.player, map=id=>((SS.DATA.maps[id]||{}).name)||'';
  const seats=G.party.filter(h=>!h.away), L=seats.filter(h=>h!==me).concat(G.party.filter(h=>h!==me&&h.away).slice(0,Math.max(0,PT.MAX-seats.length))); set('f',L.map(h=>[h.uid,h.level,Math.ceil(h.hp),Math.round(h.maxHp),h.at,!!h.away,!!h.down].join()).join('|')+me.at+seats.length,()=>{ R.f.innerHTML=''; for(const h of L){ const d=el('div','pt-h hit'+(h.away?' away':'')+(h.down?' down':'')), pt=el('div','portrait'), c=face(h); if(c){ const cv=h.look?ui.cv(c,c.width*2,c.height*2):ui.cv(c); if(h.look) pt.classList.add('own'); pt.append(cv); } pt.style.borderColor=PT.color(h); const w=el('div','','<b style="color:'+PT.color(h)+'">'+esc(h.name)+'</b><div class="bar hp"><i class="f" style="width:'+SS.clamp(h.hp/(h.maxHp||1)*100,0,100)+'%"></i><span>'+Math.max(0,Math.ceil(h.hp))+' / '+Math.round(h.maxHp)+'</span></div><small>'+(h.away?'Disconnected':h.down?'Down':h.at===me.at?'Level '+h.level:esc(map(h.at)))+'</small>'); d.append(pt,w); d.oncontextmenu=e=>{ e.preventDefault(); if(!ui.modalOpen()) SS.ops.run('give',h.uid); }; if(matchMedia('(pointer: coarse)').matches||ui.phone()) d.onclick=()=>{ if(!ui.modalOpen()) SS.ops.run('give',h.uid); }; else ui.tip(d,'Stand next to '+esc(h.name)+' and right-click them to hand things over'); R.f.append(d); }
    if(!SS.replica&&seats.length<PT.MAX) R.f.append(btn('Invite',()=>ui.invite(),'hit pt-inv')); });
  const d=me.down, now=Date.now(), show=d?{s:d.s,f:d.f,stable:d.stable}:now<fate.until?fate:null; set('s',show?[show.s,show.f,!!show.stable,show.end||'',fate.n,now<fate.spin].join():'',()=>saves(show));
  const f=PT.fight(); set('o',f?JSON.stringify(f)+!!me.wait:'',()=>{ R.o.classList.toggle('hidden',!f||f.order.filter(e=>e.h).length<2); if(!f) return; R.o.innerHTML='<span class="'+(me.wait?'dimtxt':'gold')+'">'+(me.down?'You are down':me.wait?'Waiting for others':'Your turn')+'</span>'; f.order.forEach(e=>{ const h=e.h&&G.party.find(p=>p.uid===e.h), s=el('span','pt-e'+(e.done?' done':'')+(h?'':e.ally?' ally':' foe'),h?esc(h.name):e.ally?'Allies':esc(e.m)+(e.n>1?' x'+e.n:'')); if(h) s.style.borderColor=PT.color(h); R.o.append(s); }); }); }
setInterval(()=>{ try{ update(); }catch(e){ console.error(e); } },150);
let lastTurn=0; SS.onView('yourturn',()=>{ if(Date.now()-lastTurn<900) return; lastTurn=Date.now(); try{ SS.audio.sfx('panel'); }catch(e){} });
SS.onView('down',e=>{ if(SS.G&&e.actor===SS.G.player) ui.toast('<span class="bad">You are down.</span> A companion can help you up.'); });
PT.hookUi();
})();
