(function(){ 'use strict';
const SS=window.SS; SS.ui=SS.ui||{};
const UI=SS.ui; UI.panelOpen=null;
const CELL=36, GW=10, GH=6, CW=8, CH=8;
let layer=null, cur=null, drag=null, selSkill=null, selTree=null, selLetter=null, invTab=null, queued=false, tip=null;

/* ---------- helpers ---------- */
const el=(t,c,h)=>{const e=document.createElement(t); if(c)e.className=c; if(h!=null)e.innerHTML=h; return e;};
const P=()=>SS.G&&SS.G.player;
const def=it=>(SS.DATA.items&&SS.DATA.items[it.id])||{id:it.id,name:it.id,type:'misc',w:1,h:1,price:1};
const esc=s=>String(s==null?'':s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const cap=s=>String(s||'').replace(/_/g,' ').replace(/^./,c=>c.toUpperCase());
const sfx=n=>{try{SS.audio&&SS.audio.sfx(n);}catch(e){}};
const toast=t=>{ if(UI.toast)UI.toast(t); else SS.log&&SS.log(t); };
function btn(label,fn,cls){const b=el('button','btn '+(cls||''),label); b.type='button'; b.onclick=e=>{e.stopPropagation(); if(b.disabled)return; sfx('click'); fn(e);}; return b;}
function clone(src,w,h){const c=el('canvas','pp-px'); if(src&&src.width){c.width=src.width;c.height=src.height;c.getContext('2d').drawImage(src,0,0);} if(w){c.style.width=w+'px';c.style.height=h+'px';} return c;}
function art(kind,id,w,h){try{return clone(SS.art[kind](id),w,h);}catch(e){const c=el('div','pp-noicon',esc(cap(id).slice(0,8))); c.style.width=w+'px';c.style.height=h+'px';return c;}}
function showTip(html,x,y){
  if(UI.tooltip&&UI.tooltip.show){UI.tooltip.show(html,x,y);return;}
  if(!tip){tip=el('div','tooltip pp-tip');document.body.appendChild(tip);}
  tip.innerHTML=html;tip.style.display='block';
  const r=tip.getBoundingClientRect(); tip.style.left=Math.max(4,Math.min(x+16,innerWidth-r.width-6))+'px'; tip.style.top=Math.max(4,Math.min(y+12,innerHeight-r.height-6))+'px';
}
function hideTip(){ if(UI.tooltip&&UI.tooltip.hide)UI.tooltip.hide(); if(tip)tip.style.display='none'; }
function tipOn(e,fn){e.addEventListener('pointermove',ev=>{if(ev.pointerType==='touch')return;if(!drag||!drag.on)showTip(fn(),ev.clientX,ev.clientY);}); e.addEventListener('pointerleave',hideTip);}
function recalc(){try{SS.combat.calcStats(P());}catch(e){}}

const O=SS.ops, slotOf=O.slotOf, run=O.run;
// containers and shops keep their own layout in cx/cy so it never clashes with pack coordinates
function layout(list){const placed=[];let H=CH;list.forEach(it=>{const d=def(it);for(let y=0;y<60;y++)for(let x=0;x<=CW-(d.w||1);x++){
    if(!placed.some(o=>x<o.x+o.w&&o.x<x+(d.w||1)&&y<o.y+o.h&&o.y<y+(d.h||1))){placed.push({it,x,y,w:d.w||1,h:d.h||1});H=Math.max(H,y+(d.h||1));return;}}});return {placed,H};}
const sideName=()=>{const s=O.side();return s?s.o.name||cap(s.o.id||(s.t==='shop'?'Merchant':'Container')):'';};
/* changes to belongings all go through SS.ops, by the item's uid */
const mine=src=>src.t==='inv'||src.t==='equip';
const go=(name,src,it,...a)=>{run(name,src,it.uid,...a);refresh();};
function quick(src,it,ev){const d=def(it);if(src.t==='theirs')return;
  if(src.t==='shop')return go('buy',src,it,!!(ev&&ev.shiftKey));
  if(src.t==='cont'||src.t==='ground')return go('toPack',src,it);
  if(src.t==='equip')return go(cur==='give'?'toHero':'unequip',src,it);
  if(cur==='trade')return go('sell',src,it);
  if(cur==='container')return go('toCont',src,it);
  if(cur==='give')return go('toHero',src,it);
  if(slotOf(it))return go('equip',src,it);
  if(LETTERS[it.id]||d.text){selLetter=it.id;invTab='letters';UI.openPanel('journal');return;}
  if(d.type==='consumable'||d.use){sfx('click');go('use',src,it);}}

/* ---------- item tooltip ---------- */
const RAR={common:'#c9c2b2',uncommon:'#7fae6a',rare:'#6f9fd8',unique:'#d79a4a'};
const LBL={accuracy:'Accuracy',crit:'Crit chance',critMul:'Crit damage',fumble:'Fumble chance',dodge:'Dodge',block:'Block chance',blockPower:'Block power',prot:'Protection',armorPen:'Armor penetration',counter:'Counter chance',vision:'Vision',stealth:'Stealth',magicPower:'Signal power',hpRegen:'Health regen',enRegen:'Energy regen',bleedRes:'Bleed resistance',stunRes:'Control resistance',painRes:'Pain resistance',moveRes:'Move resistance',dmgMul:'Weapon damage',bleedChance:'Bleed chance',stunChance:'Stun chance',dazeChance:'Daze chance',knockChance:'Knockback chance',str:'Strength',dex:'Dexterity',wis:'Wisdom',con:'Constitution',int:'Intelligence',cha:'Charisma',maxHp:'Max health',maxEn:'Max energy'};
const FLAT=/^(prot|vision|blockPower|hpRegen|enRegen|str|dex|con|int|wis|cha|maxHp|maxEn|range|stealth)$/;
const lbl=k=>LBL[k]||(/^resist_/.test(k)?cap(k.slice(7))+' resistance':cap(k));
const fmt=(k,v)=>(v>0?'+':'')+(Math.round(v*10)/10)+(FLAT.test(k)?'':'%');
const LOWGOOD={fumble:1};
function avg(d){let s=0;for(const k in d.dmg||{})s+=(d.dmg[k][0]+d.dmg[k][1])/2;return s;}
function body(it){const d=def(it);let h='<div class="pp-tname" style="color:'+(RAR[d.rarity]||RAR.common)+'">'+esc(d.name)+(it.qty>1?' x'+it.qty:'')+'</div>';
  h+='<div class="pp-tsub">'+cap(d.rarity||'common')+' '+(d.twoHand?'two-handed ':'')+esc((d.wclass||d.slot&&d.type==='armor'?(d.wclass||d.slot+' armor'):d.slot==='off'&&d.light?'light, held in the off hand':d.type)||'')+'</div>';
  for(const k in d.dmg||{})h+='<div class="pp-trow"><span>'+cap(k)+' damage</span><b>'+d.dmg[k][0]+'-'+d.dmg[k][1]+'</b></div>';
  if(d.ranged)h+='<div class="pp-trow"><span>Range</span><b>'+d.ranged+'</b></div>';
  if(d.prot)h+='<div class="pp-trow"><span>Protection</span><b>'+d.prot+'</b></div>';
  if(d.dur)h+='<div class="pp-trow"><span>Durability</span><b>'+Math.round(it.dur!=null?it.dur:d.dur)+'/'+d.dur+'</b></div>';
  for(const k in d.stats||{}){const v=d.stats[k];if(typeof v==='number'&&v)h+='<div class="pp-trow"><span>'+lbl(k)+'</span><b class="'+((v>0)!==!!LOWGOOD[k]?'pp-up':'pp-dn')+'">'+fmt(k,v)+'</b></div>';}
  const U={hp:'Health',en:'Energy',hunger:'Hunger',thirst:'Thirst',pain:'Pain',intox:'Intoxication',morale:'Morale',sanity:'Sanity',fatigue:'Fatigue',xp:'Experience',heal_parts:'Mends body parts'};
  for(const k in d.use||{}){const v=d.use[k];if(k==='cure')h+='<div class="pp-trow"><span>Cures</span><b class=pp-up>'+[].concat(v).map(cap).join(', ')+'</b></div>';
    else if(k==='cast')h+='<div class="pp-trow"><span>Casts</span><b>'+esc(((SS.DATA.skills||{})[v]||{}).name||cap(v))+'</b></div>';
    else if(typeof v==='number'){const bad=/hunger|thirst|pain|intox|fatigue/.test(k);h+='<div class="pp-trow"><span>'+(U[k]||cap(k))+'</span><b class="'+((v>0)!==bad?'pp-up':'pp-dn')+'">'+(v>0?'+':'')+v+'</b></div>';}}
  if(it.charges!=null)h+='<div class="pp-trow"><span>Charges</span><b>'+it.charges+'</b></div>';
  return h;}
/* what putting this on would change: a two-handed weapon also costs you the off hand, and the other way round */
function swaps(it){const q=P().equip||{},s=slotOf(it),d=def(it),out=[];if(!s)return out;if(q[s])out.push(q[s]);
  if(s==='main'&&d.twoHand&&q.off)out.push(q.off);if(s==='off'&&q.main&&def(q.main).twoHand)out.push(q.main);return out;}
function changes(it){const old=swaps(it),up=[],dn=[],s=slotOf(it),d=def(it),F=old.map(def),n1=v=>Math.round(v*10)/10;
  const row=(name,a,b,v,k)=>{if(v)((v>0)!==!!LOWGOOD[k]?up:dn).push({name,a,b,v:n1(v)});};
  const sum=(l,f)=>l.reduce((t,x)=>t+(+f(x)||0),0), dm=l=>{let lo=0,hi=0;for(const x of l)for(const k in x.dmg||{}){lo+=x.dmg[k][0];hi+=x.dmg[k][1];}return [lo,hi];};
  const A=dm(F),B=dm([d]);if(A[0]+A[1]||B[0]+B[1])row('Damage',A[1]?A.join('-'):'none',B[1]?B.join('-'):'none',(B[0]+B[1]-A[0]-A[1])/2);
  const num=(name,f,k)=>{const a=n1(sum(F,f)),b=n1(f(d)||0);row(name,k&&!FLAT.test(k)?a+'%':a,k&&!FLAT.test(k)?b+'%':b,b-a,k);};
  if(d.ranged||F.some(x=>x.ranged)){const a=Math.max(0,...F.map(x=>x.ranged||0)),b=d.ranged||0;row('Range',a||'melee',b||'melee',b-a);}
  num('Protection',x=>x.prot);num('Light',x=>x.light);
  new Set([d].concat(F).flatMap(x=>Object.keys(x.stats||{}))).forEach(k=>num(lbl(k),x=>(x.stats||{})[k],k));
  if(s!=='main'&&s!=='off'||old.length===1&&slotOf(old[0])===s){const a=Math.round(sum(old,x=>x.dur!=null?x.dur:def(x).dur)),b=Math.round(it.dur!=null?it.dur:d.dur||0);if(a&&b&&!d.light)row('Condition',a,b,b-a);}
  // skills that need a certain kind of weapon in hand
  const m=P().equip&&P().equip.main,was=m&&def(m).wclass,now=s==='main'?d.wclass:s==='off'&&m&&def(m).twoHand?null:was;
  const sh=P().equip&&P().equip.off,hadS=!!sh&&def(sh).type==='shield',hasS=s==='off'?d.type==='shield':hadS&&!old.includes(sh);
  if(hadS!==hasS)for(const id of P().skills||[]){const k=SS.DATA.skills[id]||{};if(k.shield)(hasS?up:dn).push({name:esc(k.name),word:hasS?'can be used':'cannot be used'});}
  if(was!==now)for(const id of P().skills||[]){const k=SS.DATA.skills[id]||{};if(!k.weapon)continue;const x=k.weapon.includes(was),y=k.weapon.includes(now);if(x!==y)(y?up:dn).push({name:esc(k.name),word:y?'can be used':'cannot be used'});}
  return {old,up,dn};}
function compare(it){const s=slotOf(it);if(!s)return '';const {old,up,dn}=changes(it),nm=SLOTN[s]||cap(s);
  if(!old.length)return '<div class="pp-tcmp"><div class="pp-tsub">Goes in: '+nm+'. Nothing is worn there now.</div></div>';
  const list=(t,c,l)=>l.length?'<div class="pp-cmp"><h5 class="'+c+'">'+t+'</h5>'+l.map(r=>'<div class="pp-trow"><span>'+r.name+'</span><b class="'+c+'">'+(r.word||'<i>'+r.a+' &rarr;</i> '+r.b+' ('+(r.v>0?'+':'')+r.v+')')+'</b></div>').join('')+'</div>':'';
  return '<div class="pp-tcmp"><div class="pp-tsub">Replaces <b>'+old.map(o=>esc(def(o).name)).join('</b> and <b>')+'</b></div><div class="pp-cmps">'+(list('&#9650; Better','pp-up',up)+list('&#9660; Worse','pp-dn',dn)||'<div class="pp-tsub">No difference</div>')+'</div></div>';}
const SLOTN={main:'main hand',off:'off hand',chest:'chest',head:'head',back:'back',hands:'hands',feet:'feet',waist:'waist',ring:'ring',amulet:'amulet'};

/* ---------- the card of the selected item ---------- */
let sel=null;
function locate(uid){const p=P();if(!p||!uid)return null;for(const s in p.equip||{})if(p.equip[s]&&p.equip[s].uid===uid)return {src:{t:'equip',slot:s},it:p.equip[s]};
  let it=(p.inv||[]).find(i=>i.uid===uid);if(it)return {src:{t:'inv'},it};
  const sd=SIDE[cur]&&O.side();if(sd&&(it=(sd.list||[]).find(i=>i.uid===uid)))return {src:{t:{shop:'shop',give:'theirs'}[sd.t]||'cont'},it};
  const g=O.ground().find(g=>g.it.uid===uid);return g?{src:{t:'ground'},it:g.it}:null;}
function select(it){sel=it&&it.uid;hideTip();sfx('click');drawCard();}
function actions(src,it){const d=def(it),L=[],a=(t,f,c)=>L.push([t,f,c]),wear=slotOf(it),read=LETTERS[it.id]||d.text;
  const put=()=>a('Equip',()=>go('equip',src,it),'pp-main');
  if(src.t==='theirs')return L;
  if(src.t==='shop'){a('Buy one, '+O.unit(it,true),()=>go('buy',src,it,false),'pp-main');if((it.qty||1)>1)a('Buy all, '+O.unit(it,true)*it.qty,()=>go('buy',src,it,true));return L;}
  if(src.t==='cont'||src.t==='ground'){a(src.t==='cont'?'Take':'Pick up',()=>go('toPack',src,it),'pp-main');if(wear)put();return L;}
  if(cur==='trade'&&O.wants(it))a('Sell, '+O.unit(it,false)*(it.qty||1),()=>go('sell',src,it));
  if(cur==='container')a('Store',()=>go('toCont',src,it));
  if(cur==='give')a('Hand over',()=>go('toHero',src,it));
  if(src.t==='equip'){a('Take off',()=>go('unequip',src,it));return L;}
  if(wear)put();else if(read)a('Read',()=>{selLetter=it.id;invTab='letters';UI.openPanel('journal');},'pp-main');
  else if(d.type==='consumable'||d.use){a('Use',()=>go('use',src,it),'pp-main');
    const hb=P().hotbar||[],i=hb.findIndex(x=>!x);if(i>=0&&d.type==='consumable'&&!hb.some(x=>x&&x.item===it.id))a(UI.phone&&UI.phone()?'Fight button':'Put on bar',()=>{run('hotbar',i,{item:it.id});hudUp();refresh();});}
  if(cur==='inventory')a('Drop',()=>go('toGround',src,it));
  return L;}
function drawCard(){if(!layer)return;const c=layer.querySelector('.pp-card');if(!c)return;const f=locate(sel);if(!f)sel=null;else c.classList.toggle('pp-fromworn',f.src.t==='equip'||!!SIDE[cur]&&f.src.t!=='inv');
  layer.querySelectorAll('.pp-item').forEach(e=>e.classList.toggle('pp-picked',!!sel&&e.dataset.uid===String(sel)));
  c.innerHTML='';c.classList.toggle('pp-empty',!f);
  if(!f){c.appendChild(el('div','pp-dim','Select an item to see its card.'));return;}
  const {src,it}=f,d=def(it),top=el('div','pp-cardtop'),k=Math.min(64/((d.w||1)*CELL),76/((d.h||1)*CELL),1.6),ic=el('div','pp-cardicon pp-r-'+(d.rarity||'common'));
  ic.appendChild(art('itemIcon',it.id,(d.w||1)*CELL*k,(d.h||1)*CELL*k));top.append(ic,el('div','pp-cardinfo',body(it)));
  const x=btn('&times;',()=>{sel=null;drawCard();},'pp-close');x.setAttribute('aria-label','Close card');
  const pr=src.t==='shop'?'Costs '+O.unit(it,true)+' creds':cur==='trade'&&mine(src)?(O.wants(it)?'Sells for '+O.unit(it,false)*(it.qty||1)+' creds':'This merchant does not want it'):'Worth '+(d.price||0)+' creds';
  const scr=el('div','pp-cardscroll');scr.append(top,el('div','pp-cardtext',(d.desc?'<div class="pp-tdesc">'+esc(d.desc)+'</div>':'')+'<div class="pp-tgold">'+(src.t==='equip'?'Equipped. ':'')+pr+'</div>'));
  if(src.t!=='equip'&&src.t!=='theirs'){const h=compare(it);if(h)scr.appendChild(el('div','',h));}
  if(c.classList.contains('pp-slide')&&scr.children.length>2){const inf=top.lastChild,rest=el('div','pp-cardrest');while(inf.children.length>2)rest.appendChild(inf.children[2]);scr.insertBefore(scr.lastChild,scr.children[1]);scr.insertBefore(rest,scr.children[2]);} // on a phone, better and worse come first
  const ac=el('div','pp-cardacts');actions(src,it).forEach(([t,fn,cl])=>ac.appendChild(btn(t,fn,cl)));
  c.append(x,scr,ac);}
/* beside the panels when there is room, under them when there is not, and over them on a small screen */
function placeCard(){const c=el('div','panel pp-panel pp-card');let w=0,h=0;layer.querySelectorAll('.pp-panel').forEach(p=>{w+=p.offsetWidth+10;h=Math.max(h,p.offsetHeight);});
  const side=w+300<=layer.clientWidth-8,under=!side&&h+230<=layer.clientHeight;
  c.classList.add(side?'pp-beside':under?'pp-under':'pp-over');if(side)c.style.height=h+'px';else if(under)c.style.height=Math.min(360,layer.clientHeight-h-14)+'px';layer.classList.toggle('pp-wrap',under);layer.appendChild(c);drawCard();}
function itemTip(src,it){const d=def(it),p=P();let h='<div class="pp-tipbody">'+body(it);
  if(d.desc)h+='<div class="pp-tdesc">'+esc(d.desc)+'</div>';
  const pr=src.t==='shop'?'Costs '+O.unit(it,true):cur==='trade'?(O.wants(it)?'Sells for '+O.unit(it,false)*(it.qty||1):'Unwanted here'):'Worth '+(d.price||0);
  h+='<div class="pp-trow pp-tgold"><span>'+pr+'</span></div>';
  const s=slotOf(it);if(src.t!=='equip'&&src.t!=='theirs')h+=compare(it);
  const hint=src.t==='theirs'?'In their pack':cur==='give'&&mine(src)?'Right-click: hand over':{shop:'Right-click: buy one (Shift: all)',cont:'Right-click: take',ground:'Right-click: pick up',equip:'Right-click: take off'}[src.t]||(cur==='trade'?'Right-click: sell':cur==='container'?'Right-click: store':s?'Right-click: equip':(LETTERS[it.id]||d.text)?'Right-click: read':d.use?'Right-click: use':'Drag to move');
  return h+'<div class="pp-thint">'+hint+'</div></div>';}

/* ---------- drag and drop ---------- */
function itemEl(src,it,px,py,fit){const d=def(it),w=(d.w||1)*CELL,h=(d.h||1)*CELL,e=el('div','pp-item pp-r-'+(d.rarity||'common'));e.dataset.uid=it.uid;
  let iw=w,ih=h;if(fit){const k=Math.min(fit[0]/w,fit[1]/h,1);iw=w*k;ih=h*k;}
  e.style.width=(fit?fit[0]:w)+'px';e.style.height=(fit?fit[1]:h)+'px';if(!fit){e.style.left=px+'px';e.style.top=py+'px';}
  e.appendChild(art('itemIcon',it.id,iw,ih));
  if((it.qty||1)>1)e.appendChild(el('span','pp-qty',it.qty));
  if(d.dur&&it.dur!=null&&it.dur<d.dur*.35)e.classList.add('pp-worn');
  if(src.t==='shop'&&O.unit(it,true)>(P().gold||0))e.classList.add('pp-poor');
  if(drag&&drag.it===it)e.classList.add('pp-dragging');
  e.addEventListener('pointermove',ev=>{if(ev.pointerType==='touch'||drag&&drag.on||String(sel)===e.dataset.uid)return;showTip(itemTip(src,it),ev.clientX,ev.clientY);});e.addEventListener('pointerleave',hideTip);
  if(src.t==='theirs')e.addEventListener('click',()=>select(it));
  e.addEventListener('contextmenu',ev=>{ev.preventDefault();ev.stopPropagation();hideTip();quick(src,it,ev);});
  e.addEventListener('pointerdown',ev=>{if(ev.button!==0||src.t==='theirs')return;ev.preventDefault();const r=e.getBoundingClientRect();
    startDrag(ev,{it,src,w,h,gx:fit?w/2:ev.clientX-r.left,gy:fit?h/2:ev.clientY-r.top,node:e,ghost:()=>art('itemIcon',it.id,w,h)});});
  e.addEventListener('dblclick',ev=>quick(src,it,ev));
  return e;}
function startDrag(ev,o){drag=Object.assign(o,{sx:ev.clientX,sy:ev.clientY,on:false,slack:ev.pointerType==='touch'?12:5});}
function gridCell(g,x,y){const r=g.getBoundingClientRect();return [Math.round((x-drag.gx-r.left)/CELL),Math.round((y-drag.gy-r.top)/CELL)];}
function clearMarks(){layer.querySelectorAll('.pp-ok,.pp-no').forEach(e=>e.classList.remove('pp-ok','pp-no'));const m=layer.querySelector('.pp-mark');if(m)m.remove();}
function onMove(ev){if(!drag)return;
  if(!drag.on){if(Math.hypot(ev.clientX-drag.sx,ev.clientY-drag.sy)<drag.slack)return;drag.on=true;hideTip();drag.g=el('div','pp-ghost');drag.g.appendChild(drag.ghost());document.body.appendChild(drag.g);drag.node&&drag.node.classList.add('pp-dragging');}
  drag.g.style.left=(ev.clientX-drag.gx)+'px';drag.g.style.top=(ev.clientY-drag.gy)+'px';
  clearMarks();const t=document.elementFromPoint(ev.clientX,ev.clientY);if(!t||!drag.it)return;
  const s=t.closest('[data-slot]'),g=t.closest('[data-grid="inv"]');
  if(s)s.classList.add(slotOf(drag.it)===s.dataset.slot?'pp-ok':'pp-no');
  else if(g){const c=gridCell(g,ev.clientX,ev.clientY),m=el('div','pp-mark '+(O.fits(P().inv,GW,GH,drag.it,c[0],c[1])?'pp-mok':'pp-mno'));
    m.style.cssText='left:'+c[0]*CELL+'px;top:'+c[1]*CELL+'px;width:'+drag.w+'px;height:'+drag.h+'px';g.appendChild(m);}}
function onUp(ev){if(!drag)return;const d=drag;if(!d.on){drag=null;if(d.it)select(d.it);return;}
  const t=document.elementFromPoint(ev.clientX,ev.clientY);
  let cell=null;const g=t&&t.closest('[data-grid="inv"]');if(g)cell=gridCell(g,ev.clientX,ev.clientY);
  endDrag();
  const hb=t&&t.closest('[data-hotbar]');
  if(hb){const i=+hb.dataset.hotbar;if(d.skill)assign(i,d.skill);else if(d.src.t==='inv'&&def(d.it).type==='consumable'){run('hotbar',i,{item:d.it.id});hudUp();sfx('click');}refresh();return;}
  if(!d.it){refresh();return;}
  const s=t&&t.closest('[data-slot]'),o=t&&t.closest('[data-grid]');
  if(s){if(slotOf(d.it)===s.dataset.slot)go('equip',d.src,d.it);else sfx('error');}
  else if(cell)go('toPackAt',d.src,d.it,Math.max(0,Math.min(GW-(def(d.it).w||1),cell[0])),Math.max(0,Math.min(GH-(def(d.it).h||1),cell[1])));
  else if(o&&o.dataset.grid==='cont')go('toCont',d.src,d.it);
  else if(o&&o.dataset.grid==='give'){if(mine(d.src))go('toHero',d.src,d.it);}
  else if(o&&o.dataset.grid==='shop'){if(d.src.t!=='shop')go('sell',d.src,d.it);}
  else if((o&&o.dataset.grid==='ground')||!t||!t.closest('.pp-panel'))go('toGround',d.src,d.it);
  refresh();}
function endDrag(){if(!drag)return;if(drag.g)drag.g.remove();if(drag.node)drag.node.classList.remove('pp-dragging');drag=null;if(layer)clearMarks();}
function hudUp(){try{UI.hud&&UI.hud.update();}catch(e){}}

/* ---------- panel frame ---------- */
const SIDE={container:1,trade:1,give:1};
function ensure(){if(layer)return;layer=el('div','pp-layer');layer.id='panels';(document.getElementById('ui')||document.body).appendChild(layer);
  window.addEventListener('keydown',e=>{if(e.code==='Escape'&&cur&&!(UI._modals&&UI._modals.length)){e.preventDefault();e.stopImmediatePropagation();UI.openPanel(null);}},true);
  window.addEventListener('pointermove',onMove);window.addEventListener('pointerup',onUp);window.addEventListener('pointercancel',endDrag);window.addEventListener('blur',endDrag);
  layer.addEventListener('contextmenu',e=>e.preventDefault());
  ['pointerdown','mousedown','click','wheel','dblclick'].forEach(n=>layer.addEventListener(n,e=>e.stopPropagation()));}
function frame(title,cls){const p=el('div','panel pp-panel '+(cls||''));const t=el('div','panel-title pp-title',esc(title));const x=btn('&times;',()=>UI.openPanel(null),'pp-close');x.title='Close';p.append(t,x);const b=el('div','pp-body');p.appendChild(b);layer.appendChild(p);return b;}
function render(){if(!layer||!cur)return;
  const keep={};layer.querySelectorAll('[data-scroll]').forEach(e=>keep[e.dataset.scroll]=e.scrollTop);
  hideTip();layer.innerHTML='';
  layer.classList.toggle('pp-two',SIDE[cur]===1);
  if(!P()&&cur!=='settings'){UI.openPanel(null);return;}
  if(P()&&!SS.replica)recalc();
  if(SIDE[cur]&&!O.side()){UI.openPanel(null);return;}
  const small=!!(UI.phone&&UI.phone());layer.classList.toggle('pp-phone',small);if(small&&(cur==='inventory'||SIDE[cur]))drawBag();else ({inventory:drawInv,character:drawChar,skills:drawSkills,journal:drawJournal,map:drawMap,settings:drawSettings,container:()=>{drawSide();drawInv();},trade:()=>{drawSide();drawInv();},give:()=>{drawSide();drawInv();}})[cur]();
  layer.classList.remove('pp-wrap');if(small)layer.dataset.at=cur;if(!small&&(cur==='inventory'||SIDE[cur]))placeCard();
  layer.querySelectorAll('[data-scroll]').forEach(e=>{if(keep[e.dataset.scroll])e.scrollTop=keep[e.dataset.scroll];});}
function refresh(){hudUp();if(!cur||queued)return;queued=true;requestAnimationFrame(()=>{queued=false;if(drag&&drag.on)return;render();});}
UI.openPanel=function(name){ensure();endDrag();hideTip();
  if(name===cur&&!SIDE[name])name=null;
  if(name&&!/^(inventory|character|skills|journal|map|settings|container|trade|give)$/.test(name))return;
  const was=cur;cur=name||null;if(cur!==was)sel=null;UI.panelOpen=cur;
  if(SIDE[was]&&cur!==was&&P()&&!SIDE[cur])run('closeSide');
  if(cur){sfx('panel');render();}else{layer.innerHTML='';if(was)sfx('click');hudUp();}
};
UI.container=function(){ensure();if(cur!=='container')UI.openPanel('container');};
UI.trade=function(){ensure();if(cur!=='trade')UI.openPanel('trade');};
UI.give=function(){ensure();if(cur!=='give')UI.openPanel('give');};
UI.closeSide=()=>{if(SIDE[cur])UI.openPanel(null);};

/* ---------- inventory ---------- */
const SLOTS=[['head',1,2],['amulet',2,1],['back',0,1],['main',2,3],['chest',2,3],['off',2,3],['hands',2,2],['waist',2,1],['ring',1,1],['feet',2,2]];
function grid(kind,W,H){const g=el('div','pp-grid');g.dataset.grid=kind;g.style.width=W*CELL+'px';g.style.height=H*CELL+'px';g.style.backgroundSize=CELL+'px '+CELL+'px';return g;}
function drawInv(){const p=P(),b=frame('Inventory','pp-inv');const doll=el('div','pp-doll');
  SLOTS.forEach(([s])=>{const c=el('div','slot pp-slot pp-s-'+s);c.dataset.slot=s;const it=p.equip&&p.equip[s];
    const m=p.equip&&p.equip.main;
    if(it){const big=/main|off|chest/.test(s);c.appendChild(itemEl({t:'equip',slot:s},it,0,0,big?[64,100]:/head|hands|feet|back/.test(s)?[60,60]:[42,42]));}
    else if(s==='off'&&m&&def(m).twoHand){const g=itemEl({t:'equip',slot:'main'},m,0,0,[64,100]);g.classList.add('pp-dragging');c.appendChild(g);}
    else c.appendChild(el('span','pp-slotname',{main:'Main hand',off:'Off hand'}[s]||cap(s)));
    doll.appendChild(c);});
  const hero=el('div','pp-hero');try{const a=SS.art.actor(p,0);hero.appendChild(clone(a.c,a.c.width*2.4,a.c.height*2.4));}catch(e){}doll.appendChild(hero);
  const right=el('div','pp-right');const g=grid('inv',GW,GH);
  if(p.inv.some(i=>i.x==null||i.x<0))run('tidy');p.inv.forEach(it=>{if(it.x!=null)g.appendChild(itemEl({t:'inv'},it,it.x*CELL,it.y*CELL));});
  right.appendChild(g);
  const gr=el('div','pp-ground');gr.dataset.grid='ground';gr.appendChild(el('span','pp-dim','On the ground'));
  const list=el('div','pp-groundlist');O.ground().forEach(o=>list.appendChild(itemEl({t:'ground'},o.it,0,0,[CELL,CELL])));
  if(!list.children.length)list.appendChild(el('span','pp-dim','Drop items here'));gr.appendChild(list);right.appendChild(gr);
  const f=el('div','pp-foot');f.appendChild(el('span','pp-gold','<i></i>'+(p.gold||0)+' creds'));
  const st=p.stats||{};f.appendChild(el('span','pp-dim','Protection '+Math.round(st.prot||0)));
  f.appendChild(btn('Sort',()=>{run('sort');refresh();}));
  right.appendChild(f);b.append(doll,right);}
function drawGive(sd){const b=frame('Give to '+(sd.o.name||''),'pp-side pp-give'),g=grid('give',GW,GH);sd.list.forEach(it=>{if(it.x!=null)g.appendChild(itemEl({t:'theirs'},it,it.x*CELL,it.y*CELL));});b.appendChild(g);
  const f=el('div','pp-foot');f.appendChild(el('span','pp-dim','Select something of yours and choose Hand over, or drag it here. It has to fit in this pack.'));b.appendChild(f);}
function drawSide(){const sd=O.side(),shop=sd.t==='shop',list=sd.list;if(sd.t==='give')return drawGive(sd);
  const b=frame(sideName(),'pp-side');
  const L=layout(list),wrap=el('div','pp-scroll');wrap.dataset.scroll='side';const g=grid(shop?'shop':'cont',CW,L.H);
  L.placed.forEach(o=>g.appendChild(itemEl({t:shop?'shop':'cont'},o.it,o.x*CELL,o.y*CELL)));wrap.appendChild(g);b.appendChild(wrap);
  const f=el('div','pp-foot');
  if(shop)f.appendChild(el('span','pp-dim','Select an item to buy or sell it, or drag it across'));
  else{f.appendChild(btn('Take all',()=>{run('takeAll');refresh();}));if(!list.length)f.appendChild(el('span','pp-dim','Empty'));}
  b.appendChild(f);}

/* ---------- on a phone: plain lists that fill the screen; tap a thing and its card slides up ---------- */
function cell(src,it){const d=def(it),e=el('button','pp-item pp-cell pp-r-'+(d.rarity||'common')),k=Math.min(42/((d.w||1)*CELL),42/((d.h||1)*CELL),1);e.type='button';e.dataset.uid=it.uid;e.setAttribute('aria-label',d.name||it.id);e.appendChild(art('itemIcon',it.id,(d.w||1)*CELL*k,(d.h||1)*CELL*k));
  if((it.qty||1)>1)e.appendChild(el('span','pp-qty',it.qty));if(d.dur&&it.dur!=null&&it.dur<d.dur*.35)e.classList.add('pp-worn');if(src.t==='shop'&&O.unit(it,true)>(P().gold||0))e.classList.add('pp-poor');e.onclick=()=>select(it);return e;}
function cells(title,src,list,key,extra){const s=el('section','pp-sec'),h=el('div','pp-sech','<b>'+esc(title)+'</b>');if(extra)h.append(...[].concat(extra));const g=el('div','pp-cells');g.dataset.scroll=key;list.forEach(it=>g.appendChild(cell(src,it)));if(!list.length)g.appendChild(el('span','pp-dim','Nothing here'));s.append(h,g);return s;}
function drawBag(){const p=P(),sd=SIDE[cur]&&O.side(),b=frame(sd?sd.t==='give'?'Give to '+(sd.o.name||''):sideName():'Bag','pp-bag'+(sd?' pp-duo':''));
  if(sd){const t={shop:'shop',give:'theirs'}[sd.t]||'cont';b.appendChild(cells(sd.t==='give'?'Their bag':sd.t==='shop'?'For sale':'Inside',{t},sd.list,'side',t==='cont'&&sd.list.length?btn('Take all',()=>{run('takeAll');refresh();}):null));}
  else{const w=el('section','pp-sec pp-wornsec'),g=el('div','pp-wornrow');SLOTS.map(s=>s[0]).sort((a,c)=>ORDER.indexOf(a)-ORDER.indexOf(c)).forEach(s=>{const it=p.equip&&p.equip[s],m=p.equip&&p.equip.main;if(it)g.appendChild(cell({t:'equip',slot:s},it));else if(s==='off'&&m&&def(m).twoHand){const c=cell({t:'equip',slot:'main'},m);c.classList.add('pp-dragging');g.appendChild(c);}else g.appendChild(el('div','pp-cell pp-none',{main:'Main hand',off:'Off hand'}[s]||cap(s)));});
    w.append(el('div','pp-sech','<b>Worn</b><span class="pp-dim">Protection '+Math.round((p.stats||{}).prot||0)+'</span>'),g);b.appendChild(w);}
  if(p.inv.some(i=>i.x==null||i.x<0))run('tidy');const used=p.inv.reduce((n,i)=>n+(def(i).w||1)*(def(i).h||1),0);
  const right=el('div','pp-mine');right.appendChild(cells('Your bag',{t:'inv'},p.inv.slice().sort((a,c)=>(a.y-c.y)||(a.x-c.x)),'inv',[el('span','pp-dim',used+' of '+GW*GH+' spaces'),btn('Sort',()=>{run('sort');refresh();}),el('span','pp-gold','<i></i>'+(p.gold||0))]));
  const gr=O.ground();if(!sd&&gr.length)right.appendChild(cells('On the ground',{t:'ground'},gr.map(o=>o.it),'ground'));b.appendChild(right);
  layer.appendChild(el('div','panel pp-panel pp-card pp-slide'));drawCard();}
const ORDER=['head','chest','main','off','feet','back','hands','waist','ring','amulet'];
UI.redraw=()=>{if(cur&&!(drag&&drag.on))render();};
if(typeof document!=='undefined')addEventListener('resize',()=>{if(cur&&cur!=='settings')refresh();});

/* ---------- character ---------- */
const ATTR=SS.srd.ATTRS.map(k=>[k].concat(SS.srd.NAMES[k]));
const GROUPS=[['Offence',['dmgMul','accuracy','crit','critMul','fumble','armorPen','counter','bleedChance','stunChance']],['Defence',['prot','dodge','block','blockPower','bleedRes','stunRes','moveRes','painRes']],['Utility',['magicPower','hpRegen','enRegen','vision','stealth']],['Resistances',['resist_slash','resist_pierce','resist_blunt','resist_fire','resist_shock','resist_poison','resist_arcane','resist_unholy']]];
const PARTS={head:'<circle cx="60" cy="24" r="17"/>',torso:'<path d="M40 45 H80 L84 60 L77 108 H43 L36 60Z"/>',rarm:'<path d="M37 47 L25 54 L15 104 L25 107 L36 72Z"/>',larm:'<path d="M83 47 L95 54 L105 104 L95 107 L84 72Z"/>',rleg:'<path d="M43 111 H59 L56 186 H42Z"/>',lleg:'<path d="M61 111 H77 L78 186 H64Z"/>'};
const PN={head:'Head',torso:'Torso',larm:'Left arm',rarm:'Right arm',lleg:'Left leg',rleg:'Right leg'};
const INJ=['Healthy','Light injury','Serious injury','Crippling injury'];
function bar(name,v,max,col,good){v=Math.max(0,v||0);const k=Math.min(100,v/(max||1)*100);const r=el('div','pp-vital','<span>'+name+'</span><div class="pp-bar"><i style="width:'+k+'%;background:'+col+'"></i></div><b>'+Math.round(v)+(max!==100?'/'+Math.round(max):'%')+'</b>');
  if(good!=null&&(good?k<30:k>70))r.classList.add('pp-warn');return r;}
function drawChar(){const p=P(),s=p.stats||{},b=frame('Character','pp-char');
  const A=el('div','pp-col'),cls=(SS.DATA.classes||{})[p.classId]||{};let next=0;try{next=SS.combat.xpNext(p.level);}catch(e){next=Math.round(100*Math.pow(p.level||1,1.35));}
  A.appendChild(el('div','pp-name',esc(p.name)+'<small>Level '+(p.level||1)+' '+esc(cls.name||cap(p.classId))+'</small>'));
  A.appendChild(bar('Experience',p.xp,next,'#a98a45'));
  A.appendChild(el('h4','','Attributes'+(p.statPts>0?' <em>'+p.statPts+' to spend</em>':'')));
  ATTR.forEach(([k,n,d])=>{const r=el('div','pp-attr','<span>'+n+'</span><b>'+((p.attrs||{})[k]||0)+'</b>');tipOn(r,()=>'<div class="pp-tname">'+n+'</div><div class="pp-tdesc">'+d+'</div>');
    if(p.statPts>0)r.appendChild(btn('+',()=>{run('attr',k);refresh();},'pp-plus'));A.appendChild(r);});
  A.appendChild(el('h4','','Condition'));
  A.append(bar('Health',p.hp,p.maxHp,'#9c2f2a',true),bar('Energy',p.en,p.maxEn,'#3d679c',true),bar('Hunger',p.hunger,100,'#a5763a',false),bar('Thirst',p.thirst,100,'#4d86a0',false),bar('Pain',p.pain,100,'#a13c3c',false),bar('Fatigue',p.fatigue,100,'#7c7466',false),bar('Intoxication',p.intox,100,'#7d8f3c',false),bar('Morale',p.morale,100,'#b59a4c',true),bar('Sanity',p.sanity,100,'#7d69a6',true));
  const B=el('div','pp-col pp-bodycol');B.appendChild(el('h4','','Body'));
  const sv=el('div','pp-sil');let h='<svg viewBox="0 0 120 192">';const rows=[];
  for(const k in PARTS){const q=(p.parts||{})[k]||{hp:1,max:1},f=SS.clamp(q.hp/(q.max||1),0,1);let inj=0;try{inj=SS.combat.injury(p,k)||0;}catch(e){}
    h+='<g data-part="'+k+'" fill="hsl('+Math.round(f*85)+','+Math.round(50-f*22)+'%,'+Math.round(27+f*9)+'%)">'+PARTS[k]+'</g>';rows.push([k,f,inj]);}
  sv.innerHTML=h+'</svg>';B.appendChild(sv);
  rows.forEach(([k,f,inj])=>{B.appendChild(el('div','pp-stat'+(inj?' pp-warn':''),'<span>'+PN[k]+'</span><b>'+Math.round(f*100)+'%'+(inj?' '+INJ[Math.min(3,inj)]:'')+'</b>'));
    const g=sv.querySelector('[data-part="'+k+'"]');tipOn(g,()=>'<div class="pp-tname">'+PN[k]+'</div><div class="pp-tsub">Condition '+Math.round(f*100)+'%. '+INJ[Math.min(3,inj)]+'</div><div class="pp-tdesc">Use a splint or salve, or rest, to mend injuries.</div>');});
  const C=el('div','pp-col');const wd=s.weaponDmg||{};C.appendChild(el('h4','','Weapon'));
  Object.keys(wd).forEach(k=>C.appendChild(el('div','pp-stat','<span>'+cap(k)+' damage</span><b>'+Math.round(wd[k][0])+'-'+Math.round(wd[k][1])+'</b>')));
  GROUPS.forEach(([n,ks])=>{C.appendChild(el('h4','',n));ks.forEach(k=>{const v=s[k]||0;C.appendChild(el('div','pp-stat','<span>'+lbl(k)+'</span><b>'+(Math.round(v*10)/10)+(FLAT.test(k)?'':'%')+'</b>'));});});
  const E=[];try{(SS.survival.effects()||[]).forEach(e=>E.push(e));}catch(e){}
  if(E.length){C.appendChild(el('h4','','Effects'));E.forEach(e=>{const r=el('div','pp-stat '+(e.kind==='bad'?'pp-warn':''),'<span>'+esc(e.name)+'</span><b>'+(e.turns>0&&e.turns<9999?e.turns+' turns':'')+'</b>');tipOn(r,()=>'<div class="pp-tname">'+esc(e.name)+'</div><div class="pp-tdesc">'+esc(e.desc)+'</div>');C.appendChild(r);});}
  C.classList.add('pp-scrollcol');C.dataset.scroll='stats';b.append(A,B,C);}

/* ---------- skills ---------- */
function assign(i,id){run('hotbar',i,id);sfx('click');hudUp();}
function treesOf(){const S=SS.DATA.skills||{},T=SS.DATA.trees||{},out={};Object.keys(S).forEach(id=>{const t=S[id].tree||'other';(out[t]=out[t]||[]).push(S[id]);if(!S[id].id)S[id].id=id;});
  const meta=t=>(Array.isArray(T)?T.find(x=>x.id===t):T[t])||{};const order=(Array.isArray(T)?T.map(x=>x.id):Object.keys(T)).filter(t=>out[t]);
  Object.keys(out).forEach(t=>{if(!order.includes(t))order.push(t);});return order.map(t=>({id:t,name:meta(t).name||cap(t),desc:meta(t).desc||'',skills:out[t]}));}
function skillTip(k){const p=P();let h='<div class="pp-tname">'+esc(k.name)+'</div><div class="pp-tsub">'+(k.passive?'Passive':'Energy '+(k.energy||0)+' &nbsp; Cooldown '+(k.cd||0)+(k.range>1?' &nbsp; Range '+k.range:''))+'</div><div class="pp-tdesc">'+esc(k.desc)+'</div>';
  if(k.weapon)h+='<div class="pp-tsub">Needs: '+[].concat(k.weapon).map(cap).join(', ')+'</div>';
  const r=(k.req||[]).filter(q=>!p.skills.includes(q));if(r.length)h+='<div class="pp-dn">Requires '+r.map(q=>esc((SS.DATA.skills[q]||{}).name||cap(q))).join(', ')+'</div>';return h;}
function drawSkills(){const p=P(),b=frame('Skills','pp-skills'),ts=treesOf();if(!ts.length)return;
  if(!ts.some(t=>t.id===selTree)){const f=ts.find(t=>t.skills.some(s=>p.skills.includes(s.id)));selTree=(f||ts[0]).id;}
  const tabs=el('div','pp-tabs');tabs.dataset.scroll='tabs';ts.forEach(t=>{const n=t.skills.filter(s=>p.skills.includes(s.id)).length;tabs.appendChild(btn(esc(t.name)+'<small>'+n+'/'+t.skills.length+'</small>',()=>{selTree=t.id;selSkill=null;render();},'pp-tab'+(t.id===selTree?' pp-sel':'')));});
  const T=ts.find(t=>t.id===selTree),main=el('div','pp-treewrap');main.appendChild(el('div','pp-treehead','<b>'+esc(T.name)+'</b><span class="'+(p.skillPts>0?'pp-up':'pp-dim')+'">Skill points: '+(p.skillPts||0)+'</span>'));
  const W=UI.phone&&UI.phone()?Math.min(420,innerWidth-(innerWidth>innerHeight?210:28)):420,H=270,tree=el('div','pp-tree');const pos={},tiers=[...new Set(T.skills.map(s=>s.tier||1))].sort();
  tiers.forEach((t,i)=>{const r=T.skills.filter(s=>(s.tier||1)===t);r.forEach((s,j)=>pos[s.id]=[W*(j+1)/(r.length+1),45+i*88]);});
  let sv='<svg width="'+W+'" height="'+H+'">';T.skills.forEach(s=>(s.req||[]).forEach(q=>{if(pos[q]){const a=pos[q],c=pos[s.id],m=(a[1]+c[1])/2;sv+='<path d="M'+a[0]+' '+a[1]+' V'+m+' H'+c[0]+' V'+c[1]+'" class="'+(p.skills.includes(q)?'pp-lit':'')+'"/>';}}));
  tree.style.width=W+'px';tree.innerHTML=sv+'</svg>';
  T.skills.forEach(s=>{const has=p.skills.includes(s.id);let can=false;try{can=!has&&SS.skills.canLearn(s.id);if(can&&typeof can==='object')can=can.ok;}catch(e){}
    const n=el('div','slot pp-node'+(has?' pp-has':can?' pp-can':' pp-lock')+(s.passive?' pp-passive':'')+(selSkill===s.id?' pp-sel':''));n.style.left=pos[s.id][0]-24+'px';n.style.top=pos[s.id][1]-24+'px';n.appendChild(art('skillIcon',s.icon&&s.icon!==s.id?s.icon:s.id,44,44));
    tipOn(n,()=>skillTip(s));n.onclick=()=>{selSkill=s.id;sfx('click');render();};
    if(has&&!s.passive)n.addEventListener('pointerdown',ev=>{if(ev.button)return;ev.preventDefault();startDrag(ev,{skill:s.id,gx:22,gy:22,w:44,h:44,ghost:()=>art('skillIcon',s.id,44,44)});});
    tree.appendChild(n);});
  main.appendChild(tree);
  const info=el('div','pp-info'),k=selSkill&&SS.DATA.skills[selSkill];
  if(k){info.innerHTML=skillTip(k);if(!p.skills.includes(k.id)){let ok=false;try{ok=SS.skills.canLearn(k.id);if(ok&&typeof ok==='object')ok=ok.ok;}catch(e){}
      const l=btn('Learn',()=>{run('learn',k.id);refresh();});l.disabled=!ok;info.appendChild(l);}
    else if(!k.passive)info.appendChild(el('div','pp-dim',UI.phone&&UI.phone()?'Tap a place below to make it a fight button. Tap it again to take it off.':'Drag to the hotbar, or click a slot below.'));}
  else info.appendChild(el('div','pp-dim',esc(T.desc)||'Select a skill to see what it does.'));
  main.appendChild(info);
  const hb=el('div','pp-hot');for(let i=0;i<10;i++){const h=p.hotbar&&p.hotbar[i],c=el('div','slot pp-hslot');c.dataset.hotbar=i;if(h)c.appendChild(typeof h==='string'?art('skillIcon',h,32,32):art('itemIcon',h.item,32,32));c.appendChild(el('i','',(i+1)%10));
    c.onclick=()=>{if(selSkill&&p.skills.includes(selSkill)&&!SS.DATA.skills[selSkill].passive){assign(i,h===selSkill?null:selSkill);render();}};
    c.oncontextmenu=e=>{e.preventDefault();run('hotbar',i,null);hudUp();refresh();};hb.appendChild(c);}
  main.appendChild(hb);b.append(tabs,main);}

/* ---------- journal ---------- */
const LETTERS={
 truck_manifest:'HELION CONCORD, NIGHT FREIGHT\n\nCar 1: glass. Car 2: glass. Car 3: "assorted, nine units, small". Car 4: glass.\n\nDestination: the Glasshouse. Return load: none.\n\nUnder "handling" somebody has typed: keep warm, keep quiet, do not learn the names.',
 firing_schedule:'DAYBREAK, FOCUS PROGRAMME\n\nForty districts, one line each. Date, hour, minutes of exposure, expected residual population.\n\nThe last column is a zero, forty times. Lantern Row is on the first page. Each line is signed off by T. Rook, in a very steady hand.',
 squad_photo:'Five people on a beach, squinting. Somebody has a crab. Everybody is laughing at whoever is holding the camera.\n\nOn the back, in the same neat printing as the batch labels: MEMORY 7, SHORELINE. APPROVED FOR ALL UNITS.',
 vale_letter:'If you are reading this then you came, and I was right about you, which I have not been about much.\n\nI wrote the beach. I had never seen one either. I wanted you to have somewhere to come back to. Everything you did after you opened your eyes is yours. I only ever wrote the first page.\n\nI. Vale',
 lost_notes:'A melody in somebody\'s own notation, with crossings-out. It stops four bars from the end.'};
function drawJournal(){const p=P(),G=SS.G,b=frame('Journal','pp-journal'),tab=invTab||'active';
  const tabs=el('div','pp-tabs pp-htabs');[['active','Active'],['done','Completed'],['letters','Letters']].forEach(([k,n])=>tabs.appendChild(btn(n,()=>{invTab=k;render();},'pp-tab'+(k===tab?' pp-sel':''))));b.appendChild(tabs);
  const c=el('div','pp-page');c.dataset.scroll='page';b.appendChild(c);
  if(tab==='active'){let a=[];try{a=SS.quest.active()||[];}catch(e){}a.forEach(q=>c.appendChild(el('div','pp-quest','<b>'+esc(q.name)+'</b><p>'+esc(q.text)+'</p>')));if(!a.length)c.appendChild(el('p','pp-dim','No tasks at hand.'));}
  else if(tab==='done'){let n=0;Object.keys(SS.DATA.quests||{}).forEach(id=>{let s=-1;try{s=SS.quest.stage(id);}catch(e){}if(s===99){n++;const q=SS.DATA.quests[id];c.appendChild(el('div','pp-quest pp-done','<b>'+esc(q.name)+'</b><p>'+esc(q.done||q.desc||'Completed.')+'</p>'));}});if(!n)c.appendChild(el('p','pp-dim','Nothing completed yet.'));}
  else{const have=p.inv.filter(i=>LETTERS[i.id]||(def(i).text)).map(i=>i.id);if(have.some(i=>!(G.letters||[]).includes(i)))run('letters',have);const letters=[...new Set((G.letters||[]).concat(have))];
    if(!letters.length)c.appendChild(el('p','pp-dim','You have found nothing to read yet.'));
    letters.forEach(id=>{const d=def({id}),open=selLetter===id;const q=el('div','pp-quest pp-letter'+(open?' pp-open':''),'<b>'+esc(d.name)+'</b>'+(open?'<div class="pp-paper">'+esc(d.text||LETTERS[id]).replace(/\n/g,'<br>')+'</div>':''));q.onclick=()=>{selLetter=open?null:id;sfx('page');render();};c.appendChild(q);});}}

/* ---------- area map ---------- */
const TC={grass:'#4c5a35',forest:'#37432a',dirt:'#5b4936',road:'#7a6547',mud:'#4a3c2c',ash:'#57534e',stone:'#565a63',tiles:'#62666f',wood:'#6d5236',cave:'#4d4a48',rubble:'#5a554f',carpet:'#6b3434',shallow:'#466a78',bridge:'#7b5d3c',water:'#2c4c60',void:'#0b0a0c',chasm:'#0b0a0c'};
function drawMap(){const G=SS.G,m=G.map,p=P(),b=frame(m.name||'Map','pp-map');const S=UI.phone&&UI.phone()?Math.max(3,Math.floor(Math.min((innerWidth-24)/m.w,(innerHeight-100)/m.h,10))):Math.max(4,Math.floor(Math.min((innerWidth-120)/m.w,(innerHeight-260)/m.h,10)));
  const c=el('canvas','pp-px');c.width=m.w*S;c.height=m.h*S;const x=c.getContext('2d');x.fillStyle='#0d0b0e';x.fillRect(0,0,c.width,c.height);const seen=(X,Y)=>m.seen[Y*m.w+X];
  for(let Y=0;Y<m.h;Y++)for(let X=0;X<m.w;X++)if(seen(X,Y)){const t=m.t[Y*m.w+X];x.fillStyle=TC[t]||(/^w_/.test(t)?'#24212a':'#444');x.fillRect(X*S,Y*S,S,S);}
  (m.props||[]).forEach(o=>{if(!seen(o.x,o.y))return;x.fillStyle=/tree|bush/.test(o.id)?'#29351f':(SS.PROPS[o.id]||{}).container?'#c09a4a':(SS.PROPS[o.id]||{}).block?'#332c28':null;if(x.fillStyle&&(/tree|bush/.test(o.id)||(SS.PROPS[o.id]||{}).block||(SS.PROPS[o.id]||{}).container))x.fillRect(o.x*S+1,o.y*S+1,S-2,S-2);});
  (m.doors||[]).forEach(o=>{if(!o.secret&&seen(o.x,o.y)){x.fillStyle='#b07b3e';x.fillRect(o.x*S,o.y*S,S,S);}});
  (m.exits||[]).forEach(o=>{if(seen(o.x,o.y)){x.fillStyle='#e6d9a8';x.fillRect(o.x*S,o.y*S,(o.w||1)*S,(o.h||1)*S);}});
  (m.actors||[]).forEach(a=>{if(a.dead||!m.vis[a.y*m.w+a.x])return;x.fillStyle=a.faction==='hostile'?'#d0463c':'#77b26a';x.fillRect(a.x*S,a.y*S,S,S);});
  for(const h of SS.party.heroes())if(h!==p){x.fillStyle=SS.party.color(h);x.fillRect(h.x*S-1,h.y*S-1,S+2,S+2);}
  x.fillStyle='#fff';x.fillRect(p.x*S-1,p.y*S-1,S+2,S+2);
  b.appendChild(c);b.appendChild(el('div','pp-legend','<i style="background:#fff"></i>You <i style="background:#e6d9a8"></i>Exit <i style="background:#b07b3e"></i>Door <i style="background:#c09a4a"></i>Container <i style="background:#77b26a"></i>Friend <i style="background:#d0463c"></i>Foe'));}

/* ---------- settings ---------- */
function drawSettings(){const b=frame('Settings','pp-set'),A=SS.audio||{};
  const slider=(n,v,min,max,st,fn,f)=>{const r=el('label','pp-slider','<span>'+n+'</span>'),i=el('input');i.type='range';i.min=min;i.max=max;i.step=st;i.value=v;const o=el('b','',f(v));i.oninput=()=>{o.textContent=f(+i.value);fn(+i.value);};r.append(i,o);b.appendChild(r);};
  const pc=v=>Math.round(v*100)+'%';
  slider('Music',A.musicVol!=null?A.musicVol:.6,0,1,.05,v=>A.setVolume&&A.setVolume(v,A.sfxVol),pc);
  slider('Sound effects',A.sfxVol!=null?A.sfxVol:.8,0,1,.05,v=>{if(A.setVolume)A.setVolume(A.musicVol,v);sfx('click');},pc);
  if(SS.render)slider('Zoom',SS.render.zoom||2,1,4,.5,v=>SS.render.setZoom&&SS.render.setZoom(v),v=>v+'x');
  const g=el('div','pp-btns');
  if(P()){g.appendChild(btn('Save game',()=>{if(SS.engine.inCombat&&SS.engine.inCombat()){toast('You cannot save during combat.');return;}if(SS.replica){toast('The host\'s computer keeps the save.');return;}const r=SS.engine.save();toast(r===false?'The game could not be saved.':'Game saved.');}));
    const l=btn('Load game',()=>{UI.openPanel(null);SS.engine.load();});try{l.disabled=SS.G.online||!SS.engine.hasSave();}catch(e){}g.appendChild(l);}
  g.appendChild(btn('Resume',()=>UI.openPanel(null)));
  if(P()){let armed=false;const q=btn('Quit to title',()=>{if(!armed){armed=true;q.innerHTML=SS.replica?'Leave the party?':SS.G.online?'The game ends for everyone. Quit?':'Unsaved progress is lost. Quit?';return;}UI.openPanel(null);if(SS.net)SS.net.leave();UI.title&&UI.title();});g.appendChild(q);}
  if(P()&&SS.G.online&&UI.invite)g.prepend(btn('Invite friends',()=>{UI.openPanel(null);UI.invite();}));
  b.appendChild(g);}

/* ---------- live refresh ---------- */
if(SS.on){['turn','equip','useItem','pickup','gold','levelup','quest','heal','status','sync'].forEach(e=>SS.onView(e,()=>{if(cur&&cur!=='settings')refresh();}));
  ['mapchange','gameover','ending'].forEach(e=>SS.onView(e,()=>{if(cur)UI.openPanel(null);}));}
})();
