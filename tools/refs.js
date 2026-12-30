/* node tools/refs.js : checks that every item, skill, enemy, conversation and picture that the data names really exists. */
const SS=require('./check.js'); const D=SS.DATA.dialogues,items=SS.DATA.items; let n=0; const bad=(...a)=>{ n++; console.log(...a); };
for(const id in SS.DATA.maps){ const m=SS.buildMap(id);
  for(const a of m.actors){ if((a.kind==='npc'||a.faction==='neutral')&&!D[a.dialogue||a.id]) bad('no dialogue',id,a.id,a.dialogue); for(const i of a.inv) if(!items[i.id]) bad('carried',i.id); }
  for(const p of m.props){ for(const i of p.items) if(!items[i.id]) bad('item',i.id); if(p.loot&&!SS.DATA.loot[p.loot]) bad('loot',p.loot); if(p.key&&!items[p.key]) bad('key',p.key); }
  for(const d of m.doors) if(d.key&&!items[d.key]) bad('door key',d.key);
  for(const e of m.exits) if(e.to!=='world'&&(!SS.DATA.maps[e.to]||(e.at&&!SS.buildMap(e.to).spawns[e.at]))) bad('exit',id,e.to,e.at); }
for(const id in D){ for(const k in D[id].nodes) for(const o of D[id].nodes[k].opts) if(typeof o.to==='string'&&o.to[0]!=='@'&&!D[id].nodes[o.to]) bad('conversation',id,k,o.to);
  for(const i of (D[id].shop||{items:[]}).items) if(!items[i]) bad('shop',id,i); }
for(const c of SS.DATA.classes){ for(const i of Object.values(c.equip).concat(c.items.map(x=>x.id))) if(!items[i]) bad('class item',i); for(const t of c.trees) if(!SS.DATA.trees.find(x=>x.id===t)) bad('tree',t); for(const s of c.skills) if(!SS.DATA.skills[s]) bad('skill',s); }
for(const s in SS.DATA.skills) if(!SS.DATA.skills[s].passive&&!SS.skills.effects[s]) bad('no effect',s);
for(const q in SS.DATA.quests) for(const i of SS.DATA.quests[q].items) if(!items[i.id]) bad('reward',i.id);
for(const k in SS.DATA.monsters){ const l=SS.DATA.monsters[k].loot; if(l&&!SS.DATA.loot[l]) bad('enemy loot',k,l); }
for(const t in SS.DATA.loot) for(const e of (SS.DATA.loot[t].items||[]).concat(SS.DATA.loot[t].always||[])) if(!items[e[0]]) bad('loot item',t,e[0]);
for(const i in items) if(items[i].use&&items[i].use.cast&&!SS.DATA.skills[items[i].use.cast]) bad('cast',i);
console.log(n?n+' problems':'all references are good'); process.exitCode=n?1:0;
