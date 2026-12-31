/* Boot, main loop, keyboard and mouse input. */
(function(){ 'use strict'; const SS=window.SS; if(typeof document==='undefined') return;
let last=0, errs=0; const held={};
const inGame=()=>SS.G&&SS.G.player&&!SS.G.over;
const modal=()=>SS.ui.modalOpen&&SS.ui.modalOpen();
const safe=(f,l)=>{try{return f();}catch(e){if(errs++<30)console.error(l||'',e);}};
function loop(t){ const dt=Math.min(.05,(t-last)/1000||0.016); last=t;
  if(SS.G&&SS.G.map){ safe(()=>SS.fx&&SS.fx.update(dt),'fx'); safe(()=>SS.render.draw(dt),'render'); }
  requestAnimationFrame(loop); }
const DIR={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],KeyW:[0,-1],KeyS:[0,1],KeyA:[-1,0],KeyD:[1,0],Numpad8:[0,-1],Numpad2:[0,1],Numpad4:[-1,0],Numpad6:[1,0],Numpad7:[-1,-1],Numpad9:[1,-1],Numpad1:[-1,1],Numpad3:[1,1]};
let lastStep=0;
function step(tap){ let dx=0,dy=0; for(const k in DIR) if(held[k]||k===tap){dx+=DIR[k][0];dy+=DIR[k][1];} dx=Math.sign(dx);dy=Math.sign(dy);
  if((dx||dy)&&inGame()&&!modal()&&performance.now()-lastStep>125){lastStep=performance.now();safe(()=>{SS.engine.stop&&SS.engine.stop();SS.engine.playerMove(dx,dy);hud();},'move');} }
const hud=()=>safe(()=>SS.ui.hud.update(),'hud');
function hot(i){const h=SS.G.player.hotbar[i];if(!h)return;safe(()=>SS.ui.hud.useSlot(i),'hotbar');hud();}
const PANEL={KeyI:'inventory',KeyC:'character',KeyK:'skills',KeyJ:'journal',KeyM:'map',KeyO:'settings'};
addEventListener('keydown',e=>{ if(/INPUT|TEXTAREA/.test(e.target.tagName))return; safe(()=>SS.audio&&SS.audio.unlock());
  if(!inGame())return; const open=modal();
  if(PANEL[e.code]&&(!open||SS.ui.panelOpen)){e.preventDefault();safe(()=>SS.ui.openPanel(SS.ui.panelOpen===PANEL[e.code]?null:PANEL[e.code]));return;}
  if(e.code==='Escape'&&!open){ if(SS.G.targeting)SS.engine.cancelTarget(); else if(SS.engine.busy&&SS.engine.stop)SS.engine.stop(); else SS.ui.openPanel('settings'); hud(); return;}
  if(open)return;
  if(DIR[e.code]&&!e.metaKey&&!e.ctrlKey){e.preventDefault();const was=held[e.code];held[e.code]=true;if(!was)setTimeout(()=>step(e.code),35);return;}
  if(/^Digit\d$/.test(e.code)){hot((+e.code[5]+9)%10);return;}
  if(e.code==='Space'||e.code==='Numpad5'){e.preventDefault();safe(()=>SS.engine.playerWait());hud();}
  if(e.code==='KeyR'){safe(()=>SS.survival.rest());hud();}
  if(e.code==='KeyF'){safe(()=>SS.engine.search&&SS.engine.search());hud();}
  if(e.code==='F5'){e.preventDefault();safe(()=>{SS.ui.toast(SS.engine.save('quick')?'Game saved':'The host\'s computer keeps the save.');});}
});
addEventListener('keyup',e=>{held[e.code]=false;}); addEventListener('blur',()=>{for(const k in held)held[k]=false;});
setInterval(()=>step(),30);
function boot(){ const c=document.getElementById('game'), ui=document.getElementById('ui');
  safe(()=>SS.render.init(c),'render.init'); safe(()=>SS.render.setZoom(1.5)); safe(()=>SS.ui.hud.init(ui),'hud.init');
  let hk='';
  c.addEventListener('mousemove',e=>{if(!SS.G||!SS.G.map)return;const h=SS.render.screenToTile(e.clientX,e.clientY);SS.render.hover=h;const k=h+'|'+SS.G.turn;if(k!==hk){hk=k;safe(()=>{SS.render.previewPath=(!modal()&&!SS.G.targeting&&!SS.engine.busy&&SS.G.map.seen[h[1]*SS.G.map.w+h[0]])?SS.engine.path(SS.G.player.x,SS.G.player.y,h[0],h[1],{adjacent:!SS.engine.walkable(h[0],h[1])}):null;});hud();}});
  c.addEventListener('mousedown',e=>{safe(()=>SS.audio&&SS.audio.unlock());if(!inGame()||modal())return;const h=SS.render.screenToTile(e.clientX,e.clientY);SS.render.previewPath=null;if(e.button===0&&SS.ui.heroTap&&safe(()=>SS.ui.heroTap(e.clientX,e.clientY)))return;
    if(e.button===0)safe(()=>SS.engine.playerClick(h[0],h[1]),'click'); else if(e.button===2){const a=!SS.G.targeting&&SS.G.online&&SS.engine.visible(h[0],h[1])&&SS.engine.actorAt(h[0],h[1]);if(a&&a.kind==='player'&&a.uid!==SS.G.player.uid)safe(()=>SS.ops.run('give',a.uid),'give');else if(SS.G.targeting)SS.engine.cancelTarget();else if(SS.engine.stop)SS.engine.stop();}hud();});
  let pinch=0; const gap=e=>Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
  c.addEventListener('touchstart',e=>{pinch=e.touches.length===2?gap(e):0;},{passive:true});
  c.addEventListener('touchmove',e=>{e.preventDefault();if(e.touches.length!==2||!pinch)return;const g=gap(e);if(Math.abs(g-pinch)<30)return;safe(()=>SS.render.setZoom(SS.render.zoom+(g>pinch?.25:-.25)));pinch=g;},{passive:false});
  c.addEventListener('contextmenu',e=>e.preventDefault());
  c.addEventListener('wheel',e=>{e.preventDefault();safe(()=>SS.render.setZoom(SS.render.zoom+(e.deltaY<0?.25:-.25)));},{passive:false});
  ['turn','mapchange','heal','damage','status','levelup','equip','pickup','quest','useItem','sync'].forEach(ev=>SS.onView(ev,()=>{clearTimeout(boot.t);boot.t=setTimeout(hud,10);}));
  requestAnimationFrame(loop); safe(()=>SS.ui.title(),'title'); safe(()=>SS.ui.byLink&&SS.ui.byLink());
}
if(document.readyState==='loading')addEventListener('DOMContentLoaded',boot);else boot();
})();
