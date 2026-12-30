/* Draws what SS.talk says and hands back the chosen answer. */
(function(){ 'use strict';
const SS=window.SS; const ui=SS.ui=SS.ui||{}; const dlg=ui.dialogue={};
let cur=null, view=null;
dlg.open=(npc,node)=>SS.talk.start(npc,node);
dlg.close=()=>{ if(cur){ const c=cur; cur=null; c.close(); } };
const leave=()=>{ SS.ops.run('closeTalk'); dlg.close(); }, pick=i=>SS.ops.run('choose',i);
dlg.show=function(v){ view=v; if(cur&&cur.closed) cur=null;
  if(!cur){ const m=cur=ui.modal('dlg-m',{onEsc:leave,onKey:e=>{ const n=/^[1-9]$/.test(e.key)?+e.key:0; if(n&&view.opts[n-1]!=null){ pick(n-1); return true; } return !!n; },onClose:()=>{ if(cur===m) cur=null; if(ui.hud) ui.hud.update(); }}); }
  cur.el.innerHTML=''; const box=SS.el('div','panel dlg'); cur.el.appendChild(box);
  const who=SS.el('div','who'),pt=SS.el('div','portrait'),c=ui.art('portrait',v.portrait); if(c) pt.appendChild(ui.cv(c)); who.append(pt,SS.el('div','',ui.esc(v.name)));
  const right=SS.el('div'),list=SS.el('div'); right.append(SS.el('div','say',v.text),list); box.append(who,right);
  v.opts.forEach((t,i)=>{ const b=SS.el('button','opt','<i>'+(i+1)+'.</i>'+t); b.onclick=()=>pick(i); list.appendChild(b); }); if(ui.hud) ui.hud.update(); };
ui.sleepFade=function(h){ const m=ui.modal('screen',{noEsc:true}); m.el.innerHTML='<div class="narr" style="text-align:center"><p>You sleep.</p></div>';
  setTimeout(()=>{ SS.ops.run('sleep',h); m.close(); if(ui.hud) ui.hud.update(); ui.toast('You slept for '+h+' hours.'); },1100); };
})();
