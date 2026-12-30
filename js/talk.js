/* Conversations. The rules side: which node, which answers, what they do. ui/dialogue.js only shows the result. */
(function(){ 'use strict'; const SS=window.SS;
const P=()=>SS.G&&SS.G.player, val=v=>{ try{ return typeof v==='function'?v(SS.G):v; }catch(e){ return null; } };
const T=SS.talk={};
const box=()=>SS.ui&&SS.ui.dialogue;
T.close=()=>{ const p=P(); if(!p||!p._talk) return; p._talk=null; const b=box(); if(b&&b.close) b.close(); };
T.start=(npc,node)=>{ const p=P(); if(!npc||!p) return; T.close(); SS.engine.stop(); const id=npc.dialogue||npc.id, D=SS.DATA.dialogues[id]||SS.DATA.dialogues[npc.id];
  if(!D||!D.nodes){ if(SS.ui.toast) SS.ui.toast((npc.name||'They')+' has nothing to say.'); return; }
  p._talk={npc,id,D}; go(node||val(D.start)||Object.keys(D.nodes)[0]); };
function go(nid){ const p=P(),t=p._talk; if(!t) return; const n=t.D.nodes[nid]; if(!n) return T.close(); const text=val(n.text)||'';
  t.opts=(n.opts||[]).filter(o=>!o.if||val(o.if)); if(!t.opts.length) t.opts=[{t:'[Leave]',to:null}];
  const b=box(); if(b&&b.show) b.show({name:t.npc.name||t.D.name||t.id,portrait:t.D.portrait||t.npc.sprite||t.id,text,opts:t.opts.map(o=>val(o.t)||'...')}); }
T.choose=i=>{ const p=P(),t=p&&p._talk,o=t&&t.opts[i]; if(!o) return; if(o.do){ try{ o.do(SS.G); }catch(e){ console.error('dialogue',t.id,e); } } if(p._talk!==t) return;
  const to=typeof o.to==='function'?val(o.to):o.to;
  if(to==='@trade'){ T.close(); SS.ops.openShop(t.npc); if(SS.ui.trade) SS.ui.trade(t.npc); return; }
  if(to==='@rest'){ T.close(); p._bed=true; if(SS.ui.sleepFade) SS.ui.sleepFade(8); return; }
  if(to==null||to==='end'||to==='@end') return T.close();
  go(to); };
})();
