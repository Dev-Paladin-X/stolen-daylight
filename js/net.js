/* Playing together. One player's browser runs the whole game (the host). Everyone else's shows a copy of what their own
   hero can see and sends back what they would like to do. Messages go straight from browser to browser over WebRTC; a public
   PeerJS server only introduces the two, and never sees the game. */
(function(){ 'use strict'; const SS=window.SS, PT=SS.party;
const N=SS.net={PROTO:4,role:null,status:'',code:null}; const E=()=>SS.engine;
const PIECE=12000;
const note=(t,d)=>{ N.status=t; if(SS.ui&&SS.ui.netStatus) SS.ui.netStatus(t,d); };
const rid=(n,abc)=>{ const a=new Uint8Array(n); (globalThis.crypto||{getRandomValues:x=>x.forEach((_,i)=>x[i]=Math.random()*256)}).getRandomValues(a); return Array.from(a,b=>abc[b%abc.length]).join(''); };
N.newCode=()=>rid(8,'abcdefghjkmnpqrstuvwxyz23456789');
N.owner=()=>{ try{ let t=localStorage.getItem('daylight_owner'); if(!t) localStorage.setItem('daylight_owner',t=rid(20,'abcdefghijklmnopqrstuvwxyz0123456789')); return t; }catch(e){ return N._own||(N._own=rid(20,'abcdefghijklmnopqrstuvwxyz0123456789')); } };

/* ---------- finding each other ---------- */
const BROKER='wss://0.peerjs.com/peerjs?key=peerjs&version=1.5.4', PRE='stolendaylight-';
const ICE={iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}]};
// on(message) gets everything but heartbeats; the socket is reopened until close()
function broker(id,on){ const token=rid(12,'abcdefghijklmnopqrstuvwxyz0123456789'); let ws=null,beat=null,shut=false,wait=1000; const b={open:false,
    send(o){ if(ws&&ws.readyState===1) ws.send(JSON.stringify(o)); }, close(){ shut=true; clearInterval(beat); if(ws) ws.close(); }};
  (function go(){ if(shut) return; ws=new WebSocket(BROKER+'&id='+id+'&token='+token);
    ws.onmessage=e=>{ let m; try{ m=JSON.parse(e.data); }catch(x){ return; } if(m.type==='OPEN'){ b.open=true; wait=1000; } on(m,b); };
    ws.onopen=()=>{ clearInterval(beat); beat=setInterval(()=>b.send({type:'HEARTBEAT'}),5000); };
    ws.onclose=()=>{ b.open=false; clearInterval(beat); if(!shut){ on({type:'DOWN'},b); setTimeout(go,wait=Math.min(20000,wait*1.7)); } }; })();
  return b; }
/* a conn is {send(text), close(), onmsg, onclose, load()} */
function wrap(pc,dc){ const c={onmsg:null,onclose:null,send(t){ if(dc.readyState==='open'){ try{ dc.send(t); }catch(e){ c.close(); } } },load:()=>dc.bufferedAmount||0,close(){ if(c.shut) return; c.shut=true; try{ dc.close(); pc.close(); }catch(e){} if(c.onclose) c.onclose(); }};
  dc.onmessage=e=>{ if(typeof e.data==='string'&&c.onmsg) c.onmsg(e.data); }; dc.onclose=()=>c.close(); pc.onconnectionstatechange=()=>{ if(pc.connectionState==='failed'||pc.connectionState==='closed') c.close(); }; return c; }
function listen(code,on){ const peers=new Map();
  return broker(PRE+code,async(m,b)=>{ if(m.type==='OPEN') return note('ready'); if(m.type==='DOWN') return note('offline'); if(m.type==='ID-TAKEN') return note('taken');
    try{ const cid=m.payload&&m.payload.connectionId, key=m.src+'|'+cid;
      if(m.type==='OFFER'&&m.payload&&m.payload.sdp&&peers.size<24){ const pc=new RTCPeerConnection(ICE), q={pc,wait:[]}; peers.set(key,q); setTimeout(()=>{ peers.delete(key); if(pc.connectionState!=='connected') pc.close(); },45000);
        pc.onicecandidate=e=>{ if(e.candidate) b.send({type:'CANDIDATE',dst:m.src,payload:{candidate:e.candidate,type:'data',connectionId:cid}}); };
        pc.ondatachannel=e=>{ const dc=e.channel; const go=()=>on(wrap(pc,dc)); if(dc.readyState==='open') go(); else dc.onopen=go; };
        await pc.setRemoteDescription(m.payload.sdp); await pc.setLocalDescription(await pc.createAnswer()); b.send({type:'ANSWER',dst:m.src,payload:{sdp:pc.localDescription,type:'data',connectionId:cid}}); q.set=true; for(const c of q.wait) await pc.addIceCandidate(c); }
      else if(m.type==='CANDIDATE'&&m.payload&&peers.has(key)){ const q=peers.get(key); if(q.set) await q.pc.addIceCandidate(m.payload.candidate); else q.wait.push(m.payload.candidate); } }catch(e){ console.warn('introduction failed',e); } }); }
function dial(code){ return new Promise((ok,no)=>{ const cid='dc_'+rid(10,'abcdefghijklmnopqrstuvwxyz0123456789'), dst=PRE+code, pc=new RTCPeerConnection(ICE), dc=pc.createDataChannel(cid,{ordered:true}), wait=[], out=[]; let set=false,sent=false,done=false;
    const end=(f,v)=>{ if(done) return; done=true; clearTimeout(t); f(v); setTimeout(()=>b.close(),f===ok?8000:0); if(f===no) pc.close(); }, t=setTimeout(()=>end(no,'No answer. The host may be offline, or a firewall is in the way.'),25000);
    dc.onopen=()=>end(ok,wrap(pc,dc));
    pc.onicecandidate=e=>{ if(e.candidate){ const m={type:'CANDIDATE',dst,payload:{candidate:e.candidate,type:'data',connectionId:cid}}; if(sent) b.send(m); else out.push(m); } };
    const b=broker('g'+rid(16,'abcdefghijklmnopqrstuvwxyz0123456789'),async m=>{ try{
      if(m.type==='OPEN'&&!sent){ await pc.setLocalDescription(await pc.createOffer()); b.send({type:'OFFER',dst,payload:{sdp:pc.localDescription,type:'data',connectionId:cid,label:cid,reliable:true,serialization:'raw'}}); sent=true; out.forEach(b.send); }
      else if(m.type==='ANSWER'&&m.payload){ await pc.setRemoteDescription(m.payload.sdp); set=true; for(const c of wait) await pc.addIceCandidate(c); }
      else if(m.type==='CANDIDATE'&&m.payload){ if(set) await pc.addIceCandidate(m.payload.candidate); else wait.push(m.payload.candidate); }
      else if(m.type==='EXPIRE'||m.type==='LEAVE') end(no,'Nobody is hosting with that code right now.'); }catch(e){ console.warn(e); } }); }); }

/* ---------- time ---------- */
// browsers slow the timers of a tab nobody is looking at; a worker's keep running, and the host's game must too
let clock=null; const T0={later:SS.later,unlater:SS.unlater};
function steady(on){ if(!on){ if(clock) clock.terminate(); clock=null; SS.later=T0.later; SS.unlater=T0.unlater; return; }
  if(clock||typeof Worker==='undefined'||typeof document==='undefined') return; try{ clock=new Worker(URL.createObjectURL(new Blob(['onmessage=e=>setTimeout(()=>postMessage(e.data[0]),e.data[1])']))); }catch(e){ return; }
  const jobs=new Map(); let n=0; clock.onmessage=e=>{ const f=jobs.get(e.data); jobs.delete(e.data); if(f) f(); }; SS.later=(f,ms)=>{ jobs.set(++n,f); clock.postMessage([n,ms]); return n; }; SS.unlater=t=>jobs.delete(t); }

/* ---------- host ---------- */
const clients=N.clients=new Set(); let phone=null, saver=0;
const send=(c,o)=>post(c,JSON.stringify(o));
function post(c,s){ if(s.length<=PIECE) return c.conn.send(s); const id=rid(4,'abcdefghijklmnopqrstuvwxyz'), n=Math.ceil(s.length/PIECE); for(let i=0;i<n;i++) c.conn.send('~'+id+'|'+i+'|'+n+'|'+s.slice(i*PIECE,(i+1)*PIECE)); }
// start or continue the shared game; true when it is running
N.host=o=>{ N.leave(); SS.replica=false; PT.hookUi&&SS.ui&&PT.hookUi();
  if(o.resume){ if(!E().load('party')) return false; const G=SS.G; G.online=true; for(const h of G.party) h.away=h!==G.party[0]; for(const id in G.mapStates) PT.empty(G.mapStates[id]); }
  else E().newGame(o.classId,PT.cleanName(o.name),Object.assign({},o.opt,{owner:N.owner()}),{online:true,diff:o.diff||'normal',code:N.newCode()});
  const G=SS.G; if(!G||!G.map) return false; PT.local=G.party[0]; G.party[0].away=false; N.role='host'; N.code=G.code=G.code||N.newCode(); N.game=G; steady(true); tick(G); if(o.offline) return true; note('connecting'); phone=listen(G.code,N.accept); return true; };
function tick(G){ if(N.role!=='host'||N.game!==G) return; if(SS.G!==G) return N.leave(); try{ PT.clock(); flush(); if(Date.now()-saver>60000){ saver=Date.now(); E().save('auto'); } for(const c of clients) if(Date.now()-c.heard>25000) c.conn.close(); }catch(e){ console.error(e); } SS.later(()=>tick(G),50); }
N.accept=conn=>{ const c={conn,hero:null,sent:{},out:[],heard:Date.now(),spent:0,at:Date.now(),ln:0}; if(clients.size>=12) return conn.close(); clients.add(c);
  conn.onmsg=s=>{ c.heard=Date.now(); if(s.length>(c.hero?6000:60000)||s[0]==='~') return; const t=Date.now(); c.spent=Math.max(0,c.spent-(t-c.at)*.04); c.at=t; if(++c.spent>90) return; let m; try{ m=JSON.parse(s); }catch(e){ return; } if(m&&typeof m==='object') try{ hear(c,m); }catch(e){ console.error('guest',e); } };
  conn.onclose=()=>{ clients.delete(c); const h=c.hero; c.hero=null; if(h&&N.role==='host'&&h._c===c){ h._c=null; PT.tell('<b>'+h.name+'</b> has left for now.'); PT.away(h); } }; };
function hear(c,m){ const G=SS.G; if(!G||N.role!=='host') return;
  if(m.t==='ping') return send(c,{t:'pong'});
  if(m.t==='hello'){ if(m.v!==N.PROTO) return bye(c,'The host is running a different version of the game. Both of you should reload the page.'); if(typeof m.owner!=='string'||m.owner.length<10||m.owner.length>40) return; c.owner=m.owner; c.pids=(Array.isArray(m.pids)?m.pids:[]).filter(PT.isPid).slice(0,5);
    const mine=ours(c), h=m.back&&mine.find(h=>h.uid===m.back); if(h) return sit(c,h);
    if(PT.free()<1&&!mine.some(h=>!h.away)) return bye(c,mine.length?taken(mine[0]):FULL);
    const host=G.party[0]; return send(c,{t:'pick',heroes:PT.active().map(h=>({name:h.name,classId:h.classId,level:h.level})),limit:host.level,mine:mine.map(h=>({uid:h.uid,pid:h.pid||null,run:h.run||null,name:h.name,classId:h.classId,level:h.level,look:h.look,species:h.species})),host:c.pids.includes(host.pid)?host.pid:null,diff:G.diff}); }
  if(m.t==='hero'&&c.owner&&!c.hero){ const o=m.opt&&typeof m.opt==='object'?m.opt:{}, old=ours(c).find(h=>m.uid?h.uid===m.uid:PT.isPid(o.pid)&&h.pid===o.pid);
    if(m.uid){ if(!old) return; if(!old.pid&&PT.isPid(o.pid)) old.pid=o.pid; if(!old.run&&PT.isPid(o.run)) old.run=o.run; return sit(c,old); }
    if(o.snap&&!(o.snap.level<=G.party[0].level)) return bye(c,'That hero is above the host\'s level. Choose the hero again and an earlier version will join.');
    const opt=Object.assign({},o,{owner:c.owner,max:G.party[0].level}); if(old){ if(old.away&&PT.free()<1) return bye(c,taken(old)); if(old._c){ const q=old._c; old._c=null; q.hero=null; bye(q,'You joined again from another window.'); PT.away(old); } if(!old.away) PT.away(old); return seat(c,SS.heroes.swap(G,G.party.indexOf(old),E().makeHero(old.classId,old.name,opt))); }
    if(PT.isPid(o.pid)&&G.party[0].pid===o.pid) return bye(c,'That hero is already being played by the host.');
    if(PT.free()<1) return bye(c,FULL); if(G.party.length>=24) return bye(c,'Too many heroes have come and gone in this game.'); const C=SS.DATA.classes.find(k=>k.id===m.classId); if(!C) return;
    let n=PT.cleanName(m.name); while(G.party.some(h=>h.name===n)) n=n.slice(0,18)+' II'; const h=E().makeHero(C.id,n,opt); h.away=true; h.log=[]; PT.add(h); PT.tell('<b>'+n+'</b> joins the party.'); return seat(c,h); }
  if(m.t==='do'&&c.hero&&typeof m.n==='string'&&Object.prototype.hasOwnProperty.call(DO,m.n)&&Array.isArray(m.a)){ const h=c.hero; PT.dirty=true; PT.as(h,()=>{ DO[m.n](...m.a); h.tgt=null; }); } }
const FULL='This party already has four players. You can join when somebody leaves.';
const taken=h=>'Somebody has taken your place at the table. <b>'+h.name+'</b> is kept as you left them, and you can rejoin with the same code when a place is free.';
// the heroes in this game that belong to whoever is calling
const ours=c=>SS.G.party.filter((h,i)=>i&&(h.owner===c.owner||h.pid&&c.pids.includes(h.pid)));
const sit=(c,h)=>h.away&&PT.free()<1?bye(c,taken(h)):seat(c,h);
function bye(c,why){ send(c,{t:'no',why}); setTimeout(()=>c.conn.close(),400); }
function seat(c,h){ if(h._c&&h._c!==c){ const o=h._c; h._c=null; o.hero=null; bye(o,'You joined again from another window.'); }
  c.hero=h; h._c=c; c.sent={}; c.out=[]; c.ln=Math.max(0,(h._ln||0)-30); send(c,{t:'in',uid:h.uid});
  h._send=(k,e,d)=>{ if(c.out.length<400) c.out.push([k,e,mini(k==='e'||k==='d'&&e==='show'||k==='u'&&e==='roadEvent'?(k==='e'?d:d.slice(0,1)):k==='u'&&(e==='container'||e==='trade'||e==='give'||e==='worldMap')?[]:d)]); };
  if(h.away){ PT.back(h); h._send=h._send||null; } PT.dirty=true; }
/* what a guest may ask for */
const int=v=>typeof v==='number'&&isFinite(v)?Math.round(v):0, SLOT={head:1,amulet:1,back:1,main:1,chest:1,off:1,hands:1,waist:1,ring:1,feet:1}, OP=new Set(SS.ops.names());
const DO={
  click:(x,y)=>E().playerClick(int(x),int(y)), move:(x,y)=>{ E().stop(); E().playerMove(Math.sign(int(x)),Math.sign(int(y))); }, wait:()=>E().playerWait(), stop:()=>E().stop(), rest:()=>SS.survival.rest(), search:()=>E().search(),
  skill:(id,x,y)=>{ if(SS.G.player.skills.includes(id)) E().useSkill(id,int(x),int(y)); },
  op:(n,...a)=>{ if(!OP.has(n)) return; const s=a[0]; if(s&&typeof s==='object'&&!Array.isArray(s)){ if(!['inv','equip','cont','shop','ground'].includes(s.t)||(s.t==='equip'&&!SLOT[s.slot])) return; }
    if(n==='toPackAt'){ a[2]=int(a[2]); a[3]=int(a[3]); }
    if(n==='hotbar'){ a[0]=int(a[0]); const v=a[1]; a[1]=typeof v==='string'?(SS.G.player.skills.includes(v)?v:null):v&&typeof v==='object'&&typeof v.item==='string'&&SS.DATA.items[v.item]?{item:v.item}:null; }
    if(n==='swapHot'||n==='choose'||n==='roadChoice') a=a.map(int); if(n==='sleep') a=[8]; if(n==='letters') a=[[].concat(a[0]||[]).filter(i=>typeof i==='string').slice(0,20)]; SS.ops.run(n,...a); }
};

/* ---------- what each guest is shown ---------- */
const HIDE={log:1,tgt:1,owner:1,ai:1,base:1};
const slim=a=>{ const o={uid:a.uid,kind:a.kind,id:a.id,name:a.name,sprite:a.sprite,x:a.x,y:a.y,dir:a.dir,hp:Math.ceil(a.hp),maxHp:Math.round(a.maxHp),faction:a.faction,level:a.level};
  if(a.size) o.size=a.size; if(a.dead) o.dead=true; if(a.dialogue) o.dialogue=a.dialogue; if(a.ai) o.ai={state:a.ai.state}; if(a.machine) o.machine=true; if(a.look) o.look=a.look; o.statuses=(a.statuses||[]).map(s=>({id:s.id,turns:s.turns}));
  if(a.kind==='player'){ o.classId=a.classId; o.at=a.at; o.away=!!a.away; o.down=a.down?{}:null; o.wait=!!a.wait; }
  o.equip={}; for(const k in a.equip||{}) if(a.equip[k]) o.equip[k]={id:a.equip[k].id}; return o; };
const mini=d=>JSON.parse(JSON.stringify(d===undefined?null:d,(k,v)=>k!==''&&k[0]==='_'?undefined:v&&typeof v==='object'&&v.uid&&(v.kind==='mob'||v.kind==='npc'||v.kind==='player')?{$a:v.uid,x:v.x,y:v.y,id:v.id,kind:v.kind,name:v.name,sprite:v.sprite,faction:v.faction}:v));
const bits=a=>{ let s=''; for(let i=0;i<a.length;i+=6){ let b=0; for(let j=0;j<6;j++) if(a[i+j]) b|=1<<j; s+=String.fromCharCode(48+b); } return s; };
// tame() below has turned every < into &lt; on the way in
const unbits=(s,n)=>{ s=s.replace(/&lt;/g,'<'); const a=new Uint8Array(n); for(let i=0;i<n;i++) a[i]=(s.charCodeAt(i/6|0)-48)>>(i%6)&1; return a; };
const clip=(k,v)=>k[0]==='_'||typeof v==='function'?undefined:v;
const str=v=>JSON.stringify(v===undefined?null:v,clip);
let shared=null; // per map and flush, so four players cost little more than one
const world=m=>shared[m.id]||(shared[m.id]={t:str(E().rle(m.t)),props:m.props.map(p=>[p,str(E().packProp(p))]),doors:str(m.doors),items:str(m.items),lights:str(m.lights),blood:str((m.blood||[]).slice(-60)),traps:str(m.traps.filter(t=>!t.hidden)),seen:str(bits(m.seen))});
function view(h){ const G=SS.G,m=G.map,o={}, w=world(m); for(const k in h) if(k[0]!=='_'&&!HIDE[k]) o['h.'+k]=str(h[k]);
  o.world=str({minutes:G.minutes,flags:G.flags,quests:G.quests,letters:G.letters||[],diff:G.diff});
  o.party=str(G.party.map(slim)); o.fight=str(PT.fight()); const s=SS.ops.side(); o.side=s?str({t:s.t,o:{id:s.o.id,name:s.o.name,dialogue:s.o.dialogue},list:s.list}):'null';
  o.map=str(m.id); for(const k of ['t','doors','items','lights','blood','traps','seen']) o['m.'+k]=w[k]; o['m.vis']=str(bits(m.vis));
  o.props=str(w.props.map(p=>p[0].bi!=null?p[0].bi:p[0].uid).join()); const ids=[]; for(const a of m.actors){ const i=a.y*m.w+a.x; if(a.dead?!m.seen[i]:!m.vis[i]) continue; ids.push(a.uid); o['a.'+a.uid]=str(slim(a)); } o.acts=str(ids); return [o,w]; }
function flush(){ const t=Date.now(); if(!clients.size) return; if(!PT.dirty&&t-(flush.t||0)<800) return; PT.dirty=false; flush.t=t; shared={};
  for(const c of clients){ const h=c.hero; if(!h||c.conn.load&&c.conn.load()>600000) continue; PT.as(h,()=>{ const [o,w]=view(h), was=c.sent, part=[]; let all=false;
      if(o.map!==was.map){ for(const k in was) if(/^(m\.|a\.|p\.|acts|props)/.test(k)) delete was[k]; all=true; }
      if(all||o.props!==was.props){ part.push('"all":['+w.props.map(p=>p[1]).join()+']'); w.props.forEach((p,i)=>was['p.'+i]=p[1]); }
      else{ const d=[]; w.props.forEach((p,i)=>{ if(was['p.'+i]!==p[1]){ was['p.'+i]=p[1]; d.push('['+i+','+p[1]+']'); } }); if(d.length) part.push('"some":['+d.join()+']'); }
      for(const k in o) if(was[k]!==o[k]){ was[k]=o[k]; part.push(JSON.stringify(k)+':'+o[k]); }
      for(const k in was) if(k.startsWith('h.')&&!(k in o)){ delete was[k]; part.push(JSON.stringify(k)+':null'); }
      for(const k in was) if(k.startsWith('a.')&&!(k in o)) delete was[k];
      const n=(h._ln||0)-c.ln, log=n>0?(h.log||[]).slice(-Math.min(n,60)):[]; c.ln=h._ln||0; const ev=c.out; c.out=[];
      if(part.length||ev.length||log.length) post(c,'{"t":"s","p":{'+part.join()+'},"l":'+JSON.stringify(log)+',"e":'+JSON.stringify(ev)+'}'); }); } }
N.flush=flush;

/* ---------- guest ---------- */
let link=null, pieces={}, me=null, kept=null, beat=null, over=false;
// text from the host may carry the game's own few tags and nothing else
const tame=s=>s.indexOf('<')<0?s:s.replace(/<(?!\/?(?:b|i|br|span|p|small|em)(?:\s+class=["']?[\w -]*["']?)?\s*\/?>)/gi,'&lt;');
const safeParse=s=>JSON.parse(s,(k,v)=>k==='__proto__'?undefined:typeof v==='string'?tame(v):v);
N.ask=(n,a)=>{ if(link) link.send(JSON.stringify({t:'do',n,a})); return true; };
N.join=async(code,ui)=>{ N.leave(); over=false; N.role='guest'; N.code=code=String(code||'').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,16); N._ui=ui; if(!code) throw 'Type the code from the invitation.'; const c=await dial(code); if(over||N.role!=='guest'){ c.close(); throw 'Cancelled.'; } N.use(c); };
N.use=conn=>{ N.role='guest'; link=conn; pieces={}; let heard=Date.now(); conn.onmsg=s=>{ heard=Date.now(); if(s[0]==='~'){ const m=/^~(\w+)\|(\d+)\|(\d+)\|/.exec(s); if(!m||+m[3]>400) return; const q=pieces[m[1]]||(pieces[m[1]]=[]); q[+m[2]]=s.slice(m[0].length); if(q.filter(x=>x!=null).length<+m[3]) return; delete pieces[m[1]]; s=q.join(''); } let m; try{ m=safeParse(s); }catch(e){ return; } try{ fromHost(m); }catch(e){ console.error('host message',e); } };
  conn.onclose=()=>{ if(link!==conn) return; link=null; clearInterval(beat); if(!over) lost(); }; clearInterval(beat); beat=setInterval(()=>{ conn.send('{"t":"ping"}'); if(Date.now()-heard>25000) conn.close(); },5000);
  conn.send(JSON.stringify({t:'hello',v:N.PROTO,owner:N.owner(),back:me,pids:SS.heroes.list().map(h=>h.pid)})); };
N.sendHero=(classId,name,opt)=>{ if(link) link.send(JSON.stringify({t:'hero',classId,name,opt})); };
// go on with a hero already in the host's game
N.takeHero=(uid,opt)=>{ if(link) link.send(JSON.stringify({t:'hero',uid,opt})); };
async function lost(){ note('lost'); const t=Date.now(); while(Date.now()-t<300000&&!over&&!link){ try{ const c=await dial(N.code); if(over){ c.close(); return; } N.use(c); note('back'); return; }catch(e){ await new Promise(r=>setTimeout(r,2500)); } } if(!over&&!link){ N.leave(); note('gone'); } }
function fromHost(m){ if(m.t==='no'){ over=true; N.leave(); return note('refused',m.why); } if(m.t==='pick') return note('pick',m); if(m.t==='in'){ me=m.uid; return begin(); } if(m.t==='s') return apply(m); }
/* the guest's engine keeps its eyes (paths, sight, tooltips) and swaps its hands for requests */
function begin(){ if(!kept){ kept=[]; const put=(o,k,f)=>{ kept.push([o,k,o[k]]); o[k]=f; }, e=E(); SS.replica=true;
    put(e,'playerClick',(x,y)=>{ const G=SS.G,s=G.targeting; if(s){ G.targeting=null; const c=SS.skills.canUse(G.player,s,e.actorAt(x,y)||{x,y}); if(!c.ok){ G.targeting=s; return SS.ui.toast(c.why||'Cannot do that'); } return N.ask('skill',[s,x,y]); } N.ask('click',[x,y]); }); put(e,'playerMove',(x,y)=>N.ask('move',[x,y])); put(e,'playerWait',()=>N.ask('wait',[]));
    put(e,'stop',()=>{}); put(e,'search',()=>N.ask('search',[])); put(e,'useSkill',(id,x,y)=>N.ask('skill',[id,x,y])); put(e,'save',()=>false); put(e,'load',()=>false); put(SS.survival,'rest',()=>N.ask('rest',[])); put(SS.survival,'stopRest',()=>N.ask('stop',[])); }
  SS.G=null; N.fresh=true; note('in'); }
function apply(m){ const p=m.p; let G=SS.G; if(!kept) return; const first=!G;
  if(!G){ if(!p.party||!p.map) return; const hero={uid:me}; G=PT.wrap({party:[hero],mapStates:{},online:true,over:false}); G.targeting=null; hero.log=[]; }
  const h=G._f; for(const k in p) if(k.startsWith('h.')) h[k.slice(2)]=p[k]; if(p.world) Object.assign(G,p.world);
  if(p.party){ G.party=p.party.map(o=>{ if(o.uid===me){ h.color=0; return h; } const was=G.party.find(x=>x.uid===o.uid); return was?Object.assign(was,o):o; }); }
  if('fight' in p) G._fight=p.fight; if('side' in p){ const s=p.side; h._cont=s&&s.t==='cont'?Object.assign(s.o,{items:s.list}):null; h._shop=s&&s.t==='shop'?s.o:null; h._stock=s?s.list:null; h._give=s&&s.t==='give'?s:null; }
  let M=p.map?null:G.map; if(p.map){ const b=SS.buildMap(p.map); M=E().prep(Object.assign(b,{actors:[],items:[],traps:[],triggers:[]})); M.base=b.props.slice(); G.mapStates={}; G.map=M; }
  const revive=a=>{ const o=E().unpackProp(a), b=M.base[o.bi]; if(b) for(const k in b) if(typeof b[k]==='function') o[k]=b[k]; if(Array.isArray(a)) o.uid=b?b.uid:o.uid; return o; };
  if(p.all) M.props=p.all.map(revive); if(p.some) for(const [i,a] of p.some){ const o=revive(a), w=M.props[i]; if(w){ for(const k in w) if(!(k in o)) delete w[k]; Object.assign(w,o); } }
  const n=M.w*M.h; if(p['m.t']){ M.t=E().unrle(p['m.t']); if(SS.render) SS.render.invalidate(); } for(const k of ['doors','items','lights','blood','traps']) if(p['m.'+k]){ if(k==='doors'&&M.doors.length===p['m.doors'].length) p['m.doors'].forEach((d,i)=>{ for(const q in M.doors[i]) if(!(q in d)) delete M.doors[i][q]; Object.assign(M.doors[i],d); }); else M[k]=p['m.'+k]; }
  if(p['m.seen']) M.seen=unbits(p['m.seen'],n);
  const by=new Map(M.actors.map(a=>[a.uid,a])); for(const k in p) if(k.startsWith('a.')){ const a=p[k], w=by.get(a.uid); if(w){ for(const q of ['dead','dialogue','size']) if(!(q in a)) delete w[q]; Object.assign(w,a); } else by.set(a.uid,a); } if(p.acts) M.actors=p.acts.map(u=>by.get(u)).filter(Boolean);
  if(first) SS.G=G; if(p['m.vis']) M.vis=unbits(p['m.vis'],M.w*M.h); // sight belongs to the hero in SS.G, so not before it is there
  for(const l of m.l){ h.log.push(l); h._ln=(h._ln||0)+1; } if(h.log.length>200) h.log.splice(0,h.log.length-200);
  if(first){ note('playing'); SS.show('mapchange',{id:M.id}); }
  const act=d=>{ if(!d||typeof d!=='object') return d; if(d.$a) return G.party.find(x=>x.uid===d.$a)||by.get(d.$a)||Object.assign(d,{uid:d.$a,hp:1,maxHp:1,statuses:[]}); for(const k in d) d[k]=act(d[k]); return d; };
  for(const [k,e,raw] of m.e){ const d=act(raw); try{ if(k==='e') SS.show(e,d||{}); else{ const o=k==='u'?SS.ui:k==='d'?SS.ui.dialogue:k==='r'?SS.render:SS.audio; if(WIN[k].includes(e)&&o&&o[e]) o[e](...(Array.isArray(d)?d:[])); } }catch(x){ console.error('show',e,x); } }
  SS.show('sync',{}); }
const WIN={u:['toast','narrator','locationTitle','worldMap','container','trade','give','roadEvent','sleepFade','closeSide'],d:['show','close'],r:['shake'],s:['sfx']};

/* ---------- parting ---------- */
/* quiet: the window went away, so guests keep knocking until it is back */
N.leave=quiet=>{ if(N.role) try{ SS.heroes.sync(); }catch(e){} over=true; if(N.role==='host'){ if(SS.G===N.game&&SS.G) try{ E().save('auto'); }catch(e){} for(const c of [...clients]){ if(!quiet) try{ send(c,{t:'no',why:'The host has ended the session. Your hero is kept in their game, and the same code works when they open it again.'}); }catch(e){} const k=c.conn; if(quiet) k.close(); else setTimeout(()=>k.close(),300); } clients.clear(); if(phone) phone.close(); phone=null; steady(false); N.game=null; }
  if(link){ const l=link; link=null; l.close(); } clearInterval(beat); if(kept){ for(const [o,k,f] of kept) o[k]=f; kept=null; SS.G=null; } SS.replica=false; me=null; N.role=null; };
if(typeof addEventListener==='function') addEventListener('pagehide',()=>{ if(N.role) N.leave(true); });
})();
