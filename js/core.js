/* Core namespace, RNG, events, canonical tables. */
(function(){ 'use strict';
if (typeof window==='undefined') globalThis.window=globalThis;
const SS=window.SS=window.SS||{};
SS.TILE=32;
SS.DATA=SS.DATA||{items:{},monsters:{},skills:{},trees:[],quests:{},dialogues:{},world:{nodes:[],roads:[]},maps:{},loot:{},classes:[]};
SS.G=null; SS.art=SS.art||{}; SS.ui=SS.ui||{};
/* Two kinds of listener. SS.on is for rules (AI, quests) and runs once, on the machine that runs the game.
   SS.onView is for presentation (pictures, sound, panels) and runs for every player who should notice the event. */
const H={}, V={};
const run=(L,e,d)=>{const l=L[e]; if(l) for(const f of l.slice()){ try{f(d);}catch(err){ if(SS.debug!==false) console.error('event '+e,err);} }};
SS.on=(e,f)=>{(H[e]=H[e]||[]).push(f);};
SS.onView=(e,f)=>{(V[e]=V[e]||[]).push(f);};
SS.off=(e,f)=>{for(const L of [H,V]) if(L[e])L[e]=L[e].filter(g=>g!==f);};
SS.show=(e,d)=>run(V,e,d||{});
SS.emit=(e,d)=>{ d=d||{}; if(!SS.replica) run(H,e,d); if(SS.party&&SS.party.route) SS.party.route(e,d); else run(V,e,d); };
/* timers go through here so that a host whose tab is in the background can keep time (see net.js) */
SS.later=(f,ms)=>setTimeout(f,ms); SS.unlater=t=>clearTimeout(t);
SS.rnd=()=>Math.random();
SS.ri=(a,b)=>a+Math.floor(SS.rnd()*(b-a+1));
SS.pick=a=>a[Math.floor(SS.rnd()*a.length)];
SS.chance=p=>SS.rnd()*100<p;
SS.clamp=(v,a,b)=>v<a?a:v>b?b:v;
SS.dist=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
let U=1; SS.uid=()=>'u'+(U++)+'_'+Math.floor(Math.random()*1e6).toString(36);
SS.hash=(x,y,s)=>{let h=(x|0)*374761393+(y|0)*668265263+((s||0)|0)*1274126177; h=Math.imul(h^(h>>>13),1274126177); h^=h>>>16; return (h>>>0)/4294967296;};
SS.rng=seed=>{let s=(seed||1)>>>0; return ()=>{s=(s+0x6D2B79F5)>>>0; let t=Math.imul(s^(s>>>15),1|s); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296;};};
SS.log=h=>{ if(SS.G){ const L=SS.G.log=SS.G.log||[]; L.push(h); if(L.length>200) L.splice(0,L.length-200); if(SS.G.player) SS.G.player._ln=(SS.G.player._ln||0)+1;} SS.emit('log',{html:h}); };
SS.el=(t,c,h)=>{const e=document.createElement(t); if(c)e.className=c; if(h!=null)e.innerHTML=h; return e;};
SS.canvas=(w,h)=>{const c=document.createElement('canvas'); c.width=w; c.height=h; return c;};
const T=SS.TERRAIN={};
'grass dirt mud ash tiles wood rubble carpet shallow bridge asphalt paving concrete plate grate neon track'.split(' ').forEach(i=>T[i]={walk:true,opaque:false,wall:false});
'water void chasm slag'.split(' ').forEach(i=>T[i]={walk:false,opaque:false,wall:false});
'w_conc w_brick w_metal w_shop w_glass w_ruin w_white'.split(' ').forEach(i=>T[i]={walk:false,opaque:i!=='w_glass',wall:true});
const P=SS.PROPS={};
const d=(ids,o)=>ids.split(' ').forEach(i=>P[i]=Object.assign({w:1,h:1,block:true,opaque:false,light:null,container:false},o));
// growing things
d('tree_oak tree_birch',{opaque:true}); d('tree_dead bush planter',{}); d('flowers grass_tall mushrooms vines',{block:false});
d('mushroom_glow',{block:false,light:{r:3,color:'#4fd8b0'}}); d('crystal',{light:{r:2.5,color:'#7ac8ff'}});
// street
d('streetlight',{light:{r:6,color:'#9fd8ff'}}); d('lamp_warm',{light:{r:6,color:'#ffb86a'}}); d('car',{w:3,h:2}); d('dumpster',{w:2,container:true}); d('vendor',{light:{r:3.5,color:'#4fe0ff'}});
d('barricade',{w:2}); d('fence bollard',{}); d('puddle vent manhole trash cable',{block:false}); d('billboard',{w:3,h:2,light:{r:5,color:'#ff4fa8'}}); d('holo',{block:false,light:{r:4,color:'#55e6ff'}}); d('bike',{w:2});
d('noodle_stall',{w:3,h:2,light:{r:5.5,color:'#ffb050'}}); d('market_stall',{w:2,h:2}); d('noticeboard',{light:{r:2.5,color:'#6ad8c0'}});
d('sign_pink',{block:false,light:{r:4.5,color:'#ff3f9f'}}); d('sign_cyan',{block:false,light:{r:4.5,color:'#3fe0ff'}}); d('sign_amber',{block:false,light:{r:4.5,color:'#ffb040'}}); d('sign_green',{block:false,light:{r:4.5,color:'#5dff9a'}});
d('lantern_red',{block:false,light:{r:4.5,color:'#ff6a4a'}}); d('string_lights',{block:false,light:{r:4,color:'#ffd07a'}});
// rooms
d('table desk couch',{w:2}); d('table_round chair stool bench counter',{}); d('bed med_bed',{h:2}); P.chair.block=P.stool.block=false;
d('bedroll rug blood bones drawing',{block:false}); P.rug.w=P.rug.h=2; d('rubble_pile cage pillar statue switchbox tap toy_box',{}); P.pillar.opaque=true;
d('strip_light',{block:false,light:{r:5.5,color:'#d8f0ff'}}); d('emergency_light',{block:false,light:{r:4.5,color:'#ff3a3a'}}); d('candle',{block:false,light:{r:3,color:'#ffc97a'}});
d('heater',{light:{r:5,color:'#ff9a4a'}}); d('fire_barrel',{light:{r:6,color:'#ff8a3a'}}); d('charger',{light:{r:3.5,color:'#6affc0'}});
// containers
d('crate barrel bags locker safe case footlocker',{container:true}); d('corpse',{container:true,block:false}); d('shelf weapon_rack data_rack',{container:true}); d('coffin_pod',{h:2,container:true});
// machines
d('terminal',{light:{r:3,color:'#55ffb0'}}); d('console',{w:2,light:{r:4,color:'#55c8ff'}}); d('server',{light:{r:2.5,color:'#5a9aff'}}); d('generator',{w:2,light:{r:3,color:'#ffd050'}}); d('pipes',{w:2}); d('tank',{h:2});
d('cradle',{light:{r:3,color:'#9ae8ff'}}); d('vat',{h:2,light:{r:4,color:'#6affb0'}}); d('furnace',{w:3,h:2,light:{r:7,color:'#ff7a2a'}}); d('ladle',{w:2,h:2,light:{r:4,color:'#ff8a30'}}); d('anvil press',{}); d('robot_arm',{h:2});
d('shipping',{w:3,h:2,opaque:true}); d('train_car',{w:6,h:3,opaque:true}); d('train_head',{w:5,h:3,opaque:true,light:{r:6,color:'#e8f4ff'}}); d('crane',{w:2,h:3}); d('shuttle',{w:4,h:3,light:{r:5,color:'#ffb060'}});
d('mirror',{w:4,h:4,light:{r:9,color:'#fff2c0'}}); d('pulpit',{light:{r:4,color:'#ff9040'}}); d('core',{h:2,light:{r:6,color:'#8ff0ff'}});
d('stairs_down stairs_up ladder hatch',{block:false}); d('hatch_open',{block:false});
})();
