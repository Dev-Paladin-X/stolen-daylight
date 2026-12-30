/* Turns SS.DATA.maps definitions into live map objects. */
(function(){ 'use strict'; const SS=window.SS;
SS.buildMap=function(id){
 const def=SS.DATA.maps[id]; if(!def) throw new Error('no map '+id);
 const w=def.w,h=def.h, base=def.base||(def.outdoors?'asphalt':'w_conc');
 const m={id,def,name:def.name,w,h,t:new Array(w*h).fill(base),seen:new Uint8Array(w*h),vis:new Uint8Array(w*h),props:[],doors:[],actors:[],items:[],traps:[],triggers:[],exits:[],spawns:{},lights:[],roofs:[],blood:[],dark:def.dark||0,outdoors:!!def.outdoors,ambient:def.ambient,level:def.level||1};
 const inb=(x,y)=>x>=0&&y>=0&&x<w&&y<h, T=SS.TERRAIN;
 const get=(x,y)=>inb(x,y)?m.t[y*w+x]:'void', set=(x,y,t)=>{x|=0;y|=0; if(inb(x,y)) m.t[y*w+x]=t;};
 const isW=t=>T[t]&&T[t].wall, walk=(x,y)=>inb(x,y)&&T[get(x,y)]&&T[get(x,y)].walk;
 const cells=p=>{const d=SS.PROPS[p.id]||{w:1,h:1},o=[];for(let i=0;i<d.w;i++)for(let j=0;j<d.h;j++)o.push([p.x+i,p.y-j]);return o;};
 const occ=new Set(); const key=(x,y)=>y*w+x;
 let pi=0;
 const mobs=[],npcs=[];
 const b={map:m,w,h,get,
  set, fill(x,y,W,H,t){for(let j=y;j<y+H;j++)for(let i=x;i<x+W;i++)set(i,j,t);return b;},
  noise(x,y,W,H,t,den,seed){den=den==null?.3:den;seed=seed||7;for(let j=y;j<y+H;j++)for(let i=x;i<x+W;i++){ if(!inb(i,j)||isW(get(i,j))||!walk(i,j))continue; const f=(a,b2,s)=>{const X=i/s,Y=j/s,x0=Math.floor(X),y0=Math.floor(Y),u=X-x0,v=Y-y0,q=SS.hash; return (q(x0,y0,seed+a)*(1-u)+q(x0+1,y0,seed+a)*u)*(1-v)+(q(x0,y0+1,seed+a)*(1-u)+q(x0+1,y0+1,seed+a)*u)*v;}; if(f(0,0,4)*.7+f(9,0,1.7)*.3<.5+(den-.5)*.8) set(i,j,t);}return b;},
  room(x,y,W,H,fl,wa){fl=fl||'concrete';wa=wa||'w_conc';b.fill(x,y,W,H,wa);b.fill(x+1,y+1,W-2,H-2,fl);return b;},
  cave(x,y,W,H,fl,seed){fl=fl||'concrete';seed=seed||3;const cx=x+W/2,cy=y+H/2;for(let j=y;j<y+H;j++)for(let i=x;i<x+W;i++){const dx=(i+.5-cx)/(W/2),dy=(j+.5-cy)/(H/2),a=Math.atan2(dy,dx),r=Math.sqrt(dx*dx+dy*dy);const wob=.9+.12*Math.sin(a*3+seed)+.08*Math.sin(a*5+seed*2.3)+(SS.hash(i,j,seed)-.5)*.12; if(r<wob)set(i,j,fl);}return b;},
  path(pts,t,wd){wd=wd||2;for(let k=0;k<pts.length-1;k++){let [ax,ay]=pts[k],[bx,by]=pts[k+1];const n=Math.max(Math.abs(bx-ax),Math.abs(by-ay),1)*2;for(let s=0;s<=n;s++){const X=ax+(bx-ax)*s/n,Y=ay+(by-ay)*s/n,o=Math.floor((wd-1)/2);for(let i=0;i<wd;i++)for(let j=0;j<wd;j++)set(Math.round(X)-o+i,Math.round(Y)-o+j,t);}}return b;},
  building(x,y,W,H,o){o=o||{};b.room(x,y,W,H,o.floor||'tiles',o.wall||'w_shop');if(o.door)b.door(o.door[0],o.door[1],o.doorOpts||{});m.roofs.push({x,y,w:W,h:H,roof:o.roof||'tar',name:o.name||''});return b;},
  prop(pid,x,y,o){o=o||{};const p=Object.assign({},o,{uid:'p'+id+(pi),idx:pi++,id:pid,x:x|0,y:y|0,flip:!!o.flip,opened:false});const d=SS.PROPS[pid];if(!d){(m.warn=m.warn||[]).push('unknown prop '+pid);return b;}p.w=d.w;p.h=d.h;p.items=(o.items||[]).slice();m.props.push(p);cells(p).forEach(c=>occ.add(key(c[0],c[1])));return b;},
  scatter(ids,x,y,W,H,n,seed){ids=[].concat(ids);const r=SS.rng((seed||1)*7919+x*31+y);let k=0,tr=0;while(k<n&&tr++<n*12){const X=x+Math.floor(r()*W),Y=y+Math.floor(r()*H),pid=ids[Math.floor(r()*ids.length)],d=SS.PROPS[pid];if(!d)continue;let ok=true;for(let i=0;i<d.w&&ok;i++)for(let j=0;j<d.h&&ok;j++){const cx=X+i,cy=Y-j;if(!walk(cx,cy)||occ.has(key(cx,cy))||/track|bridge|carpet|neon/.test(get(cx,cy)))ok=false;if(ok&&/^(wood|tiles|plate)$/.test(get(cx,cy))&&/tree|bush|grass|flower|mushroom/.test(pid))ok=false;}
    if(ok&&d.block){for(const q of m.doors)if(Math.abs(q.x-X)<=1&&Math.abs(q.y-Y)<=1)ok=false;for(const s in m.spawns)if(Math.abs(m.spawns[s].x-X)<=1&&Math.abs(m.spawns[s].y-Y)<=1)ok=false;}
    if(ok){b.prop(pid,X,Y,{scattered:true,flip:r()<.5});k++;}}return b;},
  door(x,y,o){o=o||{};let f=null;for(const [a,c] of [[0,1],[0,-1],[1,0],[-1,0]]){if(walk(x+a,y+c)){f=get(x+a,y+c);if(f==='wood'||f==='tiles'||f==='concrete'||f==='plate')break;}}set(x,y,f||'concrete');m.doors.push({x,y,open:false,locked:o.locked||0,key:o.key||null,secret:!!o.secret,kind:o.kind||'slide'});return b;},
  mob(mid,x,y,o){mobs.push([mid,x,y,o||{}]);return b;}, npc(nid,x,y,o){npcs.push([nid,x,y,o||{}]);return b;},
  item(iid,x,y,q){m.items.push({x,y,id:iid,qty:q||1});return b;},
  trap(x,y,o){o=o||{};m.traps.push(Object.assign({x,y,kind:'pit',dc:12,dmg:12,hidden:true,sprung:false},o));return b;},
  trigger(x,y,W,H,o){m.triggers.push(Object.assign({x,y,w:W,h:H,once:true,done:false,idx:m.triggers.length},o));return b;},
  exit(x,y,W,H,o){m.exits.push(Object.assign({x,y,w:W,h:H},o));return b;},
  spawn(n,x,y){m.spawns[n]={x,y};return b;}, light(x,y,r,c){m.lights.push({x,y,r,color:c||'#9fd8ff'});return b;}
 };
 def.build(b);
 // drop scattered blockers from spawns, doors and exits
 const clear=new Set();Object.values(m.spawns).forEach(s=>clear.add(key(s.x,s.y)));m.doors.forEach(s=>clear.add(key(s.x,s.y)));mobs.concat(npcs).forEach(s=>clear.add(key(s[1],s[2])));
 m.props=m.props.filter(p=>{const d=SS.PROPS[p.id];if(!d.block)return true;const hit=cells(p).some(c=>clear.has(key(c[0],c[1])));if(hit)(m.warn=m.warn||[]).push('blocker '+p.id+' at '+p.x+','+p.y+' on spawn/door/actor');return !hit;});
 const blocked=new Set();m.props.forEach(p=>{if(SS.PROPS[p.id].block)cells(p).forEach(c=>blocked.add(key(c[0],c[1])));});
 const used=new Set();
 const free=(x,y)=>{for(let r=0;r<8;r++)for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;const X=x+i,Y=y+j;if(walk(X,Y)&&!blocked.has(key(X,Y))&&!used.has(key(X,Y))){if(r)(m.warn=m.warn||[]).push('actor moved from '+x+','+y+' to '+X+','+Y);used.add(key(X,Y));return[X,Y];}}return[x,y];};
 for(const [mid,x,y,o] of mobs){ if(!SS.makeMob)continue; if(!SS.DATA.monsters[mid]){(m.warn=m.warn||[]).push('unknown mob '+mid);continue;} const [X,Y]=free(x,y);const a=SS.makeMob(mid,X,Y,o);if(a){a.home={x:X,y:Y};m.actors.push(a);} }
 for(const [nid,x,y,o] of npcs){const [X,Y]=free(x,y);m.actors.push(SS.makeNpc(nid,X,Y,o));}
 if(SS.inv&&SS.inv.make) m.items=m.items.map(i=>({x:i.x,y:i.y,it:SS.inv.make(i.id,i.qty)}));
 return m;
};
SS.makeNpc=function(id,x,y,o){o=o||{};const D=SS.DATA.dialogues[o.dialogue||id];
 const p={};['head','torso','larm','rarm','lleg','rleg'].forEach(k=>p[k]={hp:30,max:30});
 return {uid:SS.uid(),kind:'npc',id,name:o.name||(D&&D.name)||id,sprite:o.sprite||id,x,y,dir:SS.rnd()<.5?1:-1,faction:o.faction||'neutral',level:o.level||2,xp:0,attrs:{str:11,dex:11,con:11,int:11,wis:11,cha:11},hp:60,maxHp:60,en:50,maxEn:50,stats:{},base:{acc:75,dodge:8,crit:5,prot:3,blockPower:0,resist:{},dmg:{slash:[8,12]},vision:8},parts:p,statuses:[],cds:{},skills:[],equip:{},inv:[],gold:0,tag:o.tag||null,ai:{state:'idle'},wander:o.wander||0,home:{x,y},dialogue:o.dialogue||id};};
/* reachability check used by tools/check.js */
SS.checkMap=function(id){const m=SS.buildMap(id),out=(m.warn||[]).slice(),w=m.w,s=m.spawns.start;if(!s)return['no start spawn'];
 const bl=new Set();m.props.forEach(p=>{const d=SS.PROPS[p.id];if(d.block)for(let i=0;i<d.w;i++)for(let j=0;j<d.h;j++)bl.add((p.y-j)*w+p.x+i);});
 const ok=(x,y)=>x>=0&&y>=0&&x<w&&y<m.h&&SS.TERRAIN[m.t[y*w+x]]&&SS.TERRAIN[m.t[y*w+x]].walk&&!bl.has(y*w+x);
 m.t.forEach((t,i)=>{if(!SS.TERRAIN[t])out.push('bad terrain '+t);});
 const seen=new Set([s.y*w+s.x]),q=[[s.x,s.y]];if(!ok(s.x,s.y))out.push('start blocked');while(q.length){const[x,y]=q.pop();for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const X=x+i,Y=y+j;if(!ok(X,Y)||seen.has(Y*w+X))continue;if(i&&j&&(!ok(X,y)||!ok(x,Y)))continue;seen.add(Y*w+X);q.push([X,Y]);}}
 const near=(x,y)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)if(seen.has((y+j)*w+x+i))return true;return false;};
 m.actors.forEach(a=>{if(!near(a.x,a.y))out.push('unreachable '+a.id+' '+a.x+','+a.y);});
 m.exits.forEach(e=>{let r=false;for(let i=0;i<e.w;i++)for(let j=0;j<e.h;j++)if(seen.has((e.y+j)*w+e.x+i))r=true;if(!r)out.push('unreachable exit '+e.to+' '+e.x+','+e.y);});
 m.props.forEach(p=>{const d=SS.PROPS[p.id];if(d.container){let r=false;for(let i=0;i<d.w;i++)for(let j=0;j<d.h;j++)if(near(p.x+i,p.y-j))r=true;if(!r)out.push('unreachable container '+p.id+' '+p.x+','+p.y);}});
 for(const n in m.spawns){const z=m.spawns[n];if(!seen.has(z.y*w+z.x))out.push('unreachable spawn '+n);}
 return out;};
SS.dumpMap=function(id){const m=SS.buildMap(id),g=[];const C={grass:'.',dirt:':',mud:'~',ash:'`',tiles:'_',wood:'-',rubble:';',carpet:'"',shallow:'%',bridge:'H',water:'W',void:' ',chasm:'X',slag:'S',asphalt:'.',paving:',',concrete:'.',plate:'-',grate:'=',neon:'*',track:'T',w_glass:'|'};
 for(let y=0;y<m.h;y++){g.push([]);for(let x=0;x<m.w;x++){const t=m.t[y*m.w+x];g[y].push(C[t]||'#');}}
 const put=(x,y,c)=>{if(g[y]&&g[y][x]!=null)g[y][x]=c;};m.props.forEach(p=>{const d=SS.PROPS[p.id];for(let i=0;i<d.w;i++)for(let j=0;j<d.h;j++)put(p.x+i,p.y-j,d.container?'c':d.block?'o':"'");});
 m.doors.forEach(d=>put(d.x,d.y,'+'));m.actors.forEach(a=>put(a.x,a.y,a.kind==='npc'?'N':'M'));m.exits.forEach(e=>{for(let i=0;i<e.w;i++)for(let j=0;j<e.h;j++)put(e.x+i,e.y+j,'>');});for(const n in m.spawns)put(m.spawns[n].x,m.spawns[n].y,'@');
 return g.map(r=>r.join('')).join('\n');};
})();
