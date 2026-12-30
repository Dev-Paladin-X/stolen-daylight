/* icons.js - procedural pixel icons: items, skills, statuses, ui */
(function(){ 'use strict';
const SS=window.SS=window.SS||{}; SS.art=SS.art||{};
const TAU=Math.PI*2, cache={};
function mk(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function hex(h){const n=parseInt(h.slice(1),16);return [n>>16,(n>>8)&255,n&255];}
/* draw with AA, then snap to pixels: threshold alpha, posterize, bevel light from top-left, dark outline */
function pix(w,h,fn,o){
  o=o||{};const c=mk(w,h),g=c.getContext('2d',{willReadFrequently:true});g.lineCap='round';g.lineJoin='round';
  g.save();fn(g,w,h);g.restore();
  const im=g.getImageData(0,0,w,h),d=im.data,a=new Uint8Array(w*h);
  for(let i=0;i<w*h;i++)a[i]=d[i*4+3]>105?1:0;
  const at=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&a[y*w+x];
  const ol=hex(o.outline||'#14110f'),q=o.q||14;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,p=i*4;
    if(a[i]){let k=1;
      if(o.bevel!==0){if(!at(x-1,y)||!at(x,y-1))k=1.22;else if(!at(x+1,y)||!at(x,y+1))k=.68;
        k*=1+((SS.hash?SS.hash(x,y,7):((x*7+y*13)%10)/10)-.5)*.09;}
      for(let j=0;j<3;j++)d[p+j]=Math.min(255,Math.round(d[p+j]*k/q)*q);d[p+3]=255;
    }else if(o.outline!==null&&(at(x-1,y)||at(x+1,y)||at(x,y-1)||at(x,y+1))){d[p]=ol[0];d[p+1]=ol[1];d[p+2]=ol[2];d[p+3]=255;}
    else d[p+3]=0;}
  g.putImageData(im,0,0);return c;
}
/* primitives */
function poly(g,c,pts){g.fillStyle=c;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill();}
function circ(g,c,x,y,r,r2,rot){g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,r2||r,rot||0,0,TAU);g.fill();}
function rect(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h);}
function line(g,c,lw,pts){g.strokeStyle=c;g.lineWidth=lw;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();}
function arc(g,c,lw,x,y,r,a,b){g.strokeStyle=c;g.lineWidth=lw;g.beginPath();g.arc(x,y,r,a,b);g.stroke();}
function curve(g,c,lw,s){g.strokeStyle=c;g.lineWidth=lw;g.stroke(new Path2D(s));}
function path(g,c,s){g.fillStyle=c;g.fill(new Path2D(s));}
/* long object laid on the icon diagonal; local y -L/2 (tip) .. L/2 (butt) */
function along(g,W,H,fn){
  let th=W>=40?Math.atan2(W-10,H-10):(W<H?0:Math.PI/4); if(W<40&&H>W)th=.12;
  const L=Math.min((W-5)/Math.max(.01,Math.sin(th)),(H-5)/Math.cos(th));
  g.translate(W/2,H/2);g.rotate(th);fn(g,L);
}
const ST=['#d3d8dc','#8d969e','#5c646c'], WD=['#8a6238','#5e4024'], GD=['#d8ac4a','#8c6420'];
function sword(o){return (g,W,H)=>along(g,W,H,(g,L)=>{
  const s=Math.max(.8,Math.min(1.5,L/46)),bw=(o.bw||2.6)*s,hl=L*(o.hl||.24),top=-L/2,gy=L/2-hl,b=o.b||ST;
  if(o.curve){g.fillStyle=b[0];g.beginPath();g.moveTo(-bw,gy);g.quadraticCurveTo(-bw*2.2,top+L*.35,bw*2.2,top);g.quadraticCurveTo(bw*2.4,top+L*.4,bw,gy);g.fill();
    line(g,b[1],1.2*s,[[bw*.6,gy],[bw*.9,top+L*.35],[bw*2,top+3]]);}
  else{poly(g,b[0],[[-bw,gy],[-bw,top+bw*2.2],[0,top],[0,gy]]);poly(g,b[1],[[0,gy],[0,top],[bw,top+bw*2.2],[bw,gy]]);
    if(o.fuller)rect(g,b[2]||'#5c646c',-.6,top+L*.2,1.3,gy-top-L*.2);}
  if(o.rust){circ(g,'#8a4c28',-1,top+L*.3,1.8);circ(g,'#7a4020',1.4,top+L*.5,2);circ(g,'#9a5a30',-1.2,top+L*.62,1.4);}
  if(o.runes)for(let i=0;i<3;i++)rect(g,o.runes,-.8,top+L*(.24+i*.13),1.8,2.4);
  const G=o.g||GD,gw=(o.gw||6.5)*s;rect(g,G[0],-gw,gy-1,gw*2,2.6*s);rect(g,G[1],0,gy+.4,gw,1.4*s);
  if(o.basket)arc(g,G[0],1.5,0,gy+hl*.35,hl*.42,-.6,2.2);
  rect(g,o.grip||'#5a3420',-1.5*s,gy+1.5*s,3*s,hl-4*s);
  circ(g,G[0],0,L/2-1.6*s,2.4*s);if(o.gem)circ(g,o.gem,0,gy+.6,2*s);});}
function haft(g,L,s,c){rect(g,(c||WD)[0],-1.5*s,-L/2+2,3*s,L-3);rect(g,(c||WD)[1],.3*s,-L/2+2,1.3*s,L-3);}
function mace(o){return (g,W,H)=>along(g,W,H,(g,L)=>{const s=Math.max(.8,Math.min(1.5,L/46)),y=-L/2+7*s,b=o.b||ST;haft(g,L,s,o.wd);
  if(o.ham){const r=(o.r||8)*s;rect(g,b[1],-r,y-4.2*s,r*2,8.4*s);rect(g,b[0],-r,y-4.2*s,r*2,3*s);rect(g,b[2],-r*.35,y-4.2*s,r*.7,8.4*s);}
  else if(o.spike){for(let i=0;i<8;i++){const a=i*TAU/8;poly(g,b[0],[[Math.cos(a)*8.4*s,y+Math.sin(a)*8.4*s],[Math.cos(a+.5)*4*s,y+Math.sin(a+.5)*4*s],[Math.cos(a-.5)*4*s,y+Math.sin(a-.5)*4*s]]);}circ(g,b[1],0,y,5*s);circ(g,b[0],-1.4*s,y-1.4*s,1.8*s);}
  else{for(const x of[-5,-2,2,5])poly(g,x<0?b[0]:b[1],[[x*.4*s,y-7*s],[x*1.25*s,y-2*s],[x*1.25*s,y+2*s],[x*.4*s,y+6*s]]);rect(g,b[2],-1*s,y-7*s,2*s,13*s);circ(g,o.gem||b[0],0,y-6.4*s,2*s);}
  rect(g,'#3a2416',-1.7*s,L/2-10*s,3.4*s,8*s);circ(g,b[1],0,L/2-1.6,2*s);});}
function staff(o){return (g,W,H)=>along(g,W,H,(g,L)=>{haft(g,L,1.05,o.wd);const y=-L/2+6;
  if(o.orb){arc(g,(o.wd||WD)[0],2.2,0,y,4.6,.3,Math.PI*1.75);circ(g,o.orb[1],0,y,3.4);circ(g,o.orb[0],-1,y-1,1.6);}
  if(o.spider){for(const k of[-1,1])for(let i=0;i<3;i++)line(g,'#2a2430',1.4,[[0,y+i*2],[k*6,y-3+i*3],[k*7,y+2+i*3]]);circ(g,'#4a3c58',0,y+3,3.6,4.4);circ(g,'#c83030',0,y+2,1.2);}
  if(!o.orb&&!o.spider){rect(g,'#9a9488',-2,-L/2+1,4,4);rect(g,'#9a9488',-2,L/2-6,4,4);}
  rect(g,'#6a2c24',-1.8,-4,3.6,8);});}
/* clothes: works on any size through scale from 48x48 design */
function S(w,h,fn){return (g,W,H)=>{const k=Math.min(W/w,H/h);g.translate((W-w*k)/2,(H-h*k)/2);g.scale(k,k);fn(g);};}
const BODY='M15 6 L20 4 Q24 9 28 4 L33 6 L44 14 L40 25 L35 22 L35 43 Q24 47 13 43 L13 22 L8 25 L4 14Z';
function torso(c,x){return S(48,48,g=>{path(g,c[0],BODY);g.save();g.clip(new Path2D(BODY));g.globalAlpha=.45;rect(g,c[1],27,0,21,48);rect(g,c[1],13,37,22,9);g.globalAlpha=1;line(g,c[1],1.4,[[13,22],[12,13]]);line(g,c[1],1.4,[[35,22],[36,13]]);x&&x(g);g.restore();path(g,'#1e1814','M20 4 Q24 11 28 4 Q24 6 20 4Z');});}
function robe(c,t){return S(48,56,g=>{const s='M16 5 L24 9 L32 5 L42 13 L45 32 L38 33 L35 22 L40 52 Q24 56 8 52 L13 22 L10 33 L3 32 L6 13Z';path(g,c[0],s);g.save();g.clip(new Path2D(s));g.globalAlpha=.5;rect(g,c[1],27,0,22,56);g.globalAlpha=1;line(g,c[1],1.5,[[18,28],[14,52]]);line(g,c[1],1.5,[[30,28],[33,52]]);rect(g,t,22.4,8,3.4,46);rect(g,t,12,25,24,3.4);rect(g,t,6,50,36,2.6);g.restore();if(c[2]){poly(g,'#00000000',[[0,0]]);line(g,'#3a3026',1.6,[[12,46],[18,40]]);rect(g,'#7a6a4a',28,34,6,6);}});}
const rows=(g,c,st,fn)=>{for(let y=8;y<46;y+=st)for(let x=5;x<44;x+=st)fn(g,x+((y/st|0)%2)*st/2,y,c);};
function key(c){return S(24,24,g=>{g.translate(12,12);g.rotate(.7);arc(g,c[0],3,0,-6,3.8,0,TAU);rect(g,c[0],-1.4,-2,2.8,13);rect(g,c[1],1,5,4,2);rect(g,c[1],1,8.6,3.4,2);});}
function letter(c,open){return S(24,24,g=>{poly(g,'#d8c698',[[2,6],[21,4],[22,18],[3,20]]);line(g,'#9a8458',1.1,[[2,6],[12,13],[21,4]]);line(g,'#b8a474',1,[[3,20],[9,11.4]]);circ(g,c,12.4,13,3.2);circ(g,'#e8a090',11.6,12.2,1);});}
function gem(c){return S(24,24,g=>{poly(g,c[1],[[6,5],[18,5],[22,10],[12,21],[2,10]]);poly(g,c[0],[[6,5],[12,5],[8,10],[2,10]]);poly(g,c[2],[[8,10],[16,10],[12,21]]);poly(g,'#ffffff',[[7,6],[10,6],[7,9],[5,9]]);});}
const coin=(g,x,y,r)=>{circ(g,'#8c6420',x+.7,y+.8,r);circ(g,'#e6bc54',x,y,r);circ(g,'#b88a30',x,y,r*.5);};
/* guns: drawn level on wide icons, along the diagonal on tall ones */
function gun(o){return (g,W,H)=>{const tall=H>W*1.6,L=o.l;if(tall){g.translate(W/2,H/2);g.rotate(-1.42);}else{g.translate(W/2,H/2);g.rotate(-.42);}const k=(tall?H-8:Math.hypot(W,H)*.74)/L;g.scale(k,k);g.translate(-L/2,-4);const c=o.c,b=o.big||0;
  if(b){poly(g,c[1],[[0,3],[8,2],[8,7],[1,10]]);rect(g,c[2],0,3,1.4,7);}
  rect(g,c[0],b?7:2,1,b?16:12,5.4);rect(g,c[1],b?7:2,4.4,b?16:12,2);rect(g,c[2],b?23:13,2.2,L-(b?24:14),2.6);if(o.fat)rect(g,c[1],23,1.4,L-27,4.6);rect(g,c[1],L-2.4,1.6,2.4,3.8);
  poly(g,c[2],[[b?11:3,6],[b?15:7,6],[b?13:5,13],[b?9.6:1,13]]);if(o.mag)poly(g,c[1],[[b?17:9,6],[b?21:12,6],[b?20:12,14],[b?17:9.4,14]]);if(o.cyl){circ(g,c[1],10,4.4,3.4);circ(g,c[0],9.6,3.8,1.6);}
  if(o.sc){rect(g,'#2a2e3a',10,-3,11,3);rect(g,'#7ae8ff',20,-2.6,1.6,2.2);}rect(g,o.e||c[0],b?9:4,1.8,b?11:7,1.2);};}
const GM=['#6a7488','#454d5e','#2c323e'],GT=['#8a7058','#5c4838','#3a2e28'],GG=['#5a7a68','#3a5446','#26362e'];
const chip=(c,sym)=>S(24,24,g=>{for(let i=0;i<4;i++){rect(g,'#c8a24a',6+i*3.6,2,1.8,20);}rect(g,'#1c2230',4,5,16,14);rect(g,c[1],5.4,6.4,13.2,11.2);rect(g,c[2],7,8,10,8);sym?sym(g):rect(g,c[0],10,10,4,4);});
const tape=c=>S(48,48,g=>{rect(g,'#2a2e3a',4,11,40,27);rect(g,c[1],7,14,34,13);rect(g,'#e8e4d8',9,16,30,5);line(g,'#5a5e6a',1.4,[[11,18.6],[32,18.6]]);rect(g,'#14161e',11,24,26,9);for(const x of[17,31]){circ(g,'#c8ccd4',x,28.5,3.6);circ(g,'#14161e',x,28.5,1.6);}rect(g,c[0],7,35,34,1.6);c[2](g);});
const inj=(c,big)=>S(24,24,g=>{g.translate(12,12);g.rotate(.7);rect(g,'#c8d4dc',-1,-11,2,5);rect(g,'#8a94a6',-3.4,-6.4,6.8,2);rect(g,'#dfe8ee',big?-4.4:-3.2,-5,big?8.8:6.4,12);rect(g,c[0],big?-3.2:-2,-3,big?6.4:4,9);rect(g,c[1],0,-3,big?3.2:2,9);rect(g,'#5a6478',-4.4,7,8.8,2.2);});
const box=(c,sym,o)=>S(24,24,g=>{rect(g,c[1],3,6,18,14);rect(g,c[0],3,6,18,5);rect(g,c[2]||'#14161e',9,3.4,6,2.8);sym(g);});
const cross=(c,x,y,r)=>g=>{rect(g,c,x-r,y-1.4,r*2,2.8);rect(g,c,x-1.4,y-r,2.8,r*2);};
const card=(c,t)=>S(24,24,g=>{g.translate(12,12);g.rotate(-.25);rect(g,c[0],-9.6,-6.4,19,13);rect(g,c[1],-9.6,-3.6,19,3);rect(g,t,-7,1.6,5,3.4);rect(g,'#1c2230',1,1.6,7,1);rect(g,'#1c2230',1,3.8,5,1);});
const paper=(c,f)=>S(24,24,g=>{poly(g,'#d8dce4',[[4,3],[18,2],[20,21],[5,22]]);for(let y=7;y<19;y+=3)line(g,'#7a8294',1,[[7,y],[16,y-.6]]);rect(g,c,6,4,11,2);f&&f(g);});
const plateSuit=(c,t,x)=>torso(c,g=>{line(g,c[1],1.8,[[24,10],[24,34]]);curve(g,c[1],1.6,'M14 23 Q19 28 24 25 Q29 28 34 23');for(const y of[33,38])line(g,c[1],1.4,[[13,y],[35,y]]);circ(g,c[2],9,14,3.4);circ(g,c[2],39,14,3);rect(g,t,20,15,8,2.4);x&&x(g);});
const helm=(c,v,o)=>S(24,24,g=>{path(g,c[0],'M4 6 Q12 0 20 6 L21 17 L17 22 L7 22 L3 17Z');path(g,c[1],'M12 2 Q18 2 20 6 L21 17 L17 22 L12 22Z');rect(g,'#10131c',4,9,16,5);rect(g,v,5,10.2,14,2.4);rect(g,'#ffffff',15,10.2,2.4,1.2);rect(g,'#10131c',9,17,6,1.4);if(o)rect(g,v,10,3,4,1.4);});
const IT={
scrap_blade:sword({rust:1,b:['#a09488','#776a5e','#544a42'],g:['#5a5048','#3a3430'],grip:'#3a3a44'}),duty_blade:sword({bw:3,hl:.28,g:['#5a6478','#3a4252'],grip:'#22252e'}),mono_blade:sword({fuller:1,b:['#e8f4ff','#a8b8c8','#46e6f5'],g:['#46505f','#2a303c'],grip:'#22252e',gem:'#46e6f5'}),
hook_blade:sword({curve:1,g:['#5a6478','#3a4252'],grip:'#3a2c2a'}),duelling_edge:sword({bw:1.5,basket:1,gw:5,g:['#c8a24a','#8a6a2a'],grip:'#22252e'}),heat_blade:sword({b:['#ffc070','#ff7a2a','#fff0c0'],fuller:1,g:['#4a4048','#2c2630'],grip:'#22252e'}),ember_edge:sword({b:['#ffe8a0','#ffa030','#ffffff'],fuller:1,runes:'#ff5a2a',g:['#8a3a24','#5a2418'],gw:8,gem:'#ff8a3a',grip:'#22252e'}),
great_cleaver:sword({bw:4.4,fuller:1,gw:8,hl:.27,g:['#5a6478','#3a4252'],grip:'#3a2c2a'}),knife:sword({bw:2.8,hl:.36,gw:4,g:['#46505f','#2a303c'],grip:'#22252e'}),ghost_knife:sword({bw:2.2,hl:.36,gw:4,b:['#c8ffff','#5ad8f0','#ffffff'],fuller:1,g:['#2a303c','#14161e'],grip:'#14161e',gem:'#46e6f5'}),
pipe:(g,W,H)=>along(g,W,H,(g,L)=>{rect(g,'#9a8a80',-2.4,-L/2+2,4.8,L-4);rect(g,'#5c5048',.4,-L/2+2,2,L-4);rect(g,'#b0a298',-4,-L/2+2,8,7);rect(g,'#6a5c54',.6,-L/2+2,3.4,7);rect(g,'#a04a3a',-2.6,L/2-14,5.2,10);}),
stun_baton:(g,W,H)=>along(g,W,H,(g,L)=>{rect(g,'#2a303c',-2.4,0,4.8,L/2-2);rect(g,'#46e6f5',-1.8,-L/2+4,3.6,L/2-4);rect(g,'#d8ffff',-1.8,-L/2+4,1.4,L/2-4);rect(g,'#5a6478',-3.6,-1,7.2,3);circ(g,'#ffffff',0,-L/2+4,2.6);line(g,'#46e6f5',1,[[-3,-L*.3],[-6,-L*.36],[-4,-L*.42]]);line(g,'#46e6f5',1,[[3,-L*.2],[6,-L*.26],[4,-L*.32]]);}),
impact_hammer:mace({ham:1,r:9,b:['#a8b4c4','#6a7486','#ffb640'],wd:['#4a5264','#2c323e']}),spike_mace:mace({spike:1,wd:['#4a5264','#2c323e']}),sunbeam:mace({b:['#fff0b0','#ffc048','#a8701c'],gem:'#ffffff',wd:['#dfe4ec','#8a94a6']}),pile_maul:mace({ham:1,r:12,b:['#9aa4b4','#5a6478','#d8a63c'],wd:['#4a5264','#2c323e']}),
shock_pike:(g,W,H)=>along(g,W,H,(g,L)=>{haft(g,L,.9,['#5a6478','#363d4a']);const y=-L/2;poly(g,'#d8ffff',[[0,y],[-4,y+10],[0,y+15]]);poly(g,'#46e6f5',[[0,y],[4,y+10],[0,y+15]]);rect(g,'#2a303c',-2.6,y+14,5.2,6);rect(g,'#46e6f5',-2.6,y+16,5.2,1.4);}),
signal_rod:staff({orb:['#ffd8f0','#ff4aaa'],wd:['#4a5264','#2c323e']}),mirror_rod:staff({orb:['#ffffff','#b8c8dc'],wd:['#c8ced8','#7c8698']}),orison_rod:staff({orb:['#e8f4ff','#5a9aff'],wd:['#33407a','#1e2650']}),
holdout:gun({l:20,c:GM}),service_pistol:gun({l:22,c:GM,mag:0,e:'#46e6f5'}),hand_cannon:gun({l:25,c:['#aab4c4','#6a7486','#434b5a'],cyl:1}),last_word:gun({l:26,c:['#f0c860','#a87c2c','#5a3a2c'],cyl:1,e:'#fff4c8'}),
scrap_smg:gun({l:24,c:GT,mag:1}),viper_smg:gun({l:25,c:GG,mag:1,e:'#5cffa0'}),carbine:gun({l:38,c:GM,big:1,mag:1,e:'#ffb640'}),longshot:gun({l:46,c:['#7a7a68','#54544a','#363630'],big:1,sc:1}),rail_rifle:gun({l:46,c:['#6a7a9a','#465070','#2c3450'],big:1,sc:1,fat:1,e:'#5ab0ff'}),daybreaker:gun({l:46,c:['#f0ece0','#b8b09c','#7a6a4a'],big:1,sc:1,fat:1,e:'#ffc83a'}),scattergun:gun({l:34,c:GT,big:1,fat:1}),breacher:gun({l:36,c:['#5a5666','#3a3744','#26242e'],big:1,fat:1,mag:1,e:'#ff5a4a'}),
riot_shield:S(48,48,g=>{path(g,'#5a6a78','M8 4 L40 4 L42 44 L6 44Z');path(g,'#a8ccd8','M11 7 L37 7 L39 41 L9 41Z');path(g,'#d8f0f8','M13 9 L22 9 L15 32 L12 32Z');rect(g,'#2a303c',10,30,28,6);rect(g,'#ffb640',13,32,22,2);}),ballistic_shield:S(48,72,g=>{path(g,'#363d4a','M8 6 L14 3 L34 3 L40 6 L42 66 L6 66Z');path(g,'#5a6478','M11 8 L37 8 L39 62 L9 62Z');rect(g,'#10131c',12,14,24,8);rect(g,'#7ac8e0',13.6,15.6,20.8,4.6);rect(g,'#d8a63c',10,44,28,3);for(const y of[28,56])for(const x of[13,34])circ(g,'#a8b4c4',x,y,1.6);}),
hardlight_shield:S(48,48,g=>{path(g,'#1a7a90','M24 3 L42 12 L40 34 L24 45 L8 34 L6 12Z');path(g,'#46e6f5','M24 7 L38 14 L36 32 L24 40 L12 32 L10 14Z');path(g,'#c8ffff','M24 11 L24 36 L14 30 L13 16Z');circ(g,'#2a303c',24,24,5);circ(g,'#ffffff',24,24,2);}),
rounds:S(24,48,g=>{for(const [x,y]of[[6,6],[13,6],[6,25],[13,25]]){rect(g,'#c8983a',x,y+6,5,11);rect(g,'#f0cc70',x,y+6,1.6,11);path(g,'#c8d0dc',`M${x} ${y+6} Q${x+2.5} ${y-4} ${x+5} ${y+6}Z`);}}),shells:S(24,48,g=>{for(const [x,y]of[[5,5],[13,5],[5,25],[13,25]]){rect(g,'#c8384a',x,y,6,13);rect(g,'#f07a80',x,y,1.8,13);rect(g,'#d8a848',x,y+12,6,5);}}),
thermal_wrap:robe(['#7a6e5c','#4c4438',1],'#a04a3a'),weave_coat:robe(['#3c4a84','#222c56'],'#46e6f5'),work_vest:torso(['#c89a3a','#8a6426'],g=>{rect(g,'#e8e4d8',12,22,24,3);rect(g,'#e8e4d8',12,30,24,3);line(g,'#4a3818',1.6,[[24,8],[24,45]]);}),street_jacket:torso(['#5a3450','#36203a'],g=>{line(g,'#c8ccd4',1.4,[[24,10],[24,45]]);poly(g,'#7a4a6e',[[18,5],[24,16],[15,14]]);poly(g,'#7a4a6e',[[30,5],[24,16],[33,14]]);rect(g,'#ff4aaa',13,34,22,1.6);}),
courier_rig:torso(['#4a5c56','#2e3c38'],g=>{line(g,'#1e2826',3,[[14,8],[34,40]]);rect(g,'#c8a24a',22,20,5,5);for(const [x,y]of[[14,30],[29,28],[14,38],[29,37]]){rect(g,'#2a3430',x,y,6,6);rect(g,'#6a7c76',x,y,6,1.6);}}),ballistic_vest:torso(['#54607a','#343c50'],g=>{rect(g,'#2a3042',14,14,20,26);for(let y=17;y<38;y+=6)for(let x=16;x<32;x+=6)rect(g,'#6a7894',x,y,4.4,4.4);}),
trooper_plate:plateSuit(['#c4ccd8','#7c8698','#eef2f8'],'#46a0f5'),exo_plate:plateSuit(['#8a94a6','#525c6e','#aab4c4'],'#ffb640',g=>{for(const x of[14,32])rect(g,'#2a303c',x,18,2.4,24);}),halo_suit:plateSuit(['#eef2f8','#a0aabc','#ffffff'],'#46e6f5',g=>{g.strokeStyle='#ffd870';g.lineWidth=2;g.beginPath();g.ellipse(24,21,5,2.4,0,0,TAU);g.stroke();}),
hood:S(24,24,g=>{path(g,'#4a4e5c','M12 2 Q22 5 21 21 L16 22 Q12 17 8 22 L3 21 Q2 6 12 2Z');path(g,'#12141c','M12 7 Q17 9 16 17 Q12 14 8 17 Q7 9 12 7Z');line(g,'#2e313c',1.2,[[18,8],[19,19]]);}),soft_cap:S(24,24,g=>{path(g,'#5a5266','M3 14 Q3 4 12 4 Q21 4 21 14Z');path(g,'#3a3444','M2 14 L22 14 L23 18 L12 17 L1 18Z');rect(g,'#ff4aaa',10,8,4,3);}),visor_helm:helm(['#5a667a','#3a4252'],'#46e6f5'),trooper_helm:helm(['#d8dee8','#8a94a6'],'#ff5a4a',1),
optic_band:S(24,24,g=>{curve(g,'#2a2e3a',4.6,'M2 11 Q12 17 22 11');rect(g,'#14161e',4,8.6,16,7);rect(g,'#ff4aaa',5.4,10,13,3.6);rect(g,'#ffffff',7,10,3,1.4);}),grip_gloves:S(24,24,g=>gloves(g,'#4a4e5e','#2a2e3a')),servo_gloves:S(24,24,g=>{gloves(g,'#a0aab8','#5a6478');rect(g,'#ffb640',2.4,17,8,1.8);rect(g,'#ffb640',13.6,17,8,1.8);circ(g,'#46e6f5',6.6,12,1.4);circ(g,'#46e6f5',17.6,12,1.4);}),
worn_boots:S(24,24,g=>boots(g,'#5e564c','#3c3630',1)),street_boots:S(24,24,g=>{boots(g,'#3c3e4c','#22232c');rect(g,'#ff4aaa',1.4,19.6,10.2,1.4);rect(g,'#ff4aaa',11.4,19.6,10.2,1.4);}),mag_boots:S(24,24,g=>{boots(g,'#98a2b2','#5a6478');for(const y of[8,12]){line(g,'#4a5262',1,[[4,y],[10,y]]);line(g,'#4a5262',1,[[14,y],[20,y]]);}rect(g,'#46a0f5',2,19.6,9,1.6);rect(g,'#46a0f5',12,19.6,9,1.6);}),spring_boots:S(24,24,g=>{boots(g,'#3f8a98','#255a66');for(const k of[2.4,12.6])for(let i=0;i<4;i++)rect(g,'#e8f0f4',k+i*2.2,20,1.2,3);rect(g,'#ffb640',3.6,4,6.8,2);rect(g,'#ffb640',13.6,4,6.8,2);}),
poncho:cape('#6a624e','#443e30'),magpie_coat:S(24,30,g=>{path(g,'#23252f','M8 3 L16 3 L20 8 L23 27 L18 24 L15 28 L12 24 L9 28 L6 24 L1 27 L4 8Z');for(const [x,y]of[[7,12],[12,10],[17,13],[8,18],[15,19],[11,22]])circ(g,['#c8a24a','#46e6f5','#c8ced8'][x%3],x,y,1.4);}),
belt:S(48,24,g=>{curve(g,'#3a3e4c',6.5,'M4 9 Q24 22 44 9');rect(g,'#8a94a6',19,11,10,9.6);rect(g,'#14161e',21.6,13.6,5,4.4);rect(g,'#5a5048',33,14,6,7);rect(g,'#5a5048',9,14,6,7);}),sun_pendant:amulet('#c8ced8','#ffc83a'),deflector_ring:ring('#8a94a6','#46e6f5'),ring_plain:ring('#d8ac4a',null),
noodles:S(24,24,g=>{path(g,'#c83a48','M2 11 L22 11 Q21 21 12 21.6 Q3 21 2 11Z');circ(g,'#e8d8a0',12,11,9.6,3.4);for(const x of[6,9,12,15])curve(g,'#b8923c',1,`M${x} 9 q2 2 4 1`);circ(g,'#fff4e0',16,10,2.4,1.6);circ(g,'#ffa030',16,10,1);line(g,'#8a5a3a',1.4,[[11,9],[21,1]]);line(g,'#8a5a3a',1.4,[[13,10],[23,3]]);}),algae_bar:S(24,24,g=>{g.translate(12,12);g.rotate(-.4);rect(g,'#2f8a5a',-9,-4,12,8.6);rect(g,'#c8ced8',2,-4.6,8,10);rect(g,'#5cc88a',-9,-4,12,2.6);}),orange:S(24,24,g=>{circ(g,'#e87a1c',12,13,8);circ(g,'#ffa23a',10,11,5);circ(g,'#ffd08a',9,9.6,1.8);path(g,'#4a9a4a','M12 5 Q16 1 19 4 Q16 7 12 5Z');}),jerky:S(24,24,g=>{for(const [x,r]of[[7,-.15],[12.5,.05],[18,.2]]){g.save();g.translate(x,12);g.rotate(r);rect(g,'#7a3424',-2.4,-9,4.8,18);rect(g,'#a8543a',-1.6,-8,1.4,15);g.restore();}line(g,'#46e6f5',1.8,[[3,6],[21,7]]);}),
dumplings:S(24,24,g=>{circ(g,'#5a4438',12,18,10,4);for(const [x,y]of[[7,14],[16,14],[11.6,10]]){circ(g,'#e8dcc4',x,y,4.6,3.8);line(g,'#b8a888',1,[[x-2,y-2],[x,y+1]]);line(g,'#b8a888',1,[[x+1,y-3],[x+1,y]]);}}),raw_protein:S(24,24,g=>{rect(g,'#c8ced8',3,7,18,13);rect(g,'#c85a6a',5,9,14,9);rect(g,'#e88a94',5,9,14,3);rect(g,'#ffffff',14,14,4,3);}),beer:S(24,24,g=>{rect(g,'#c89a3a',7,4,10,17);rect(g,'#f0c860',7,4,3,17);rect(g,'#c8ced8',7,3,10,2);rect(g,'#1c2230',7,10,10,5);rect(g,'#46e6f5',9,11.6,6,1.6);}),sake:S(24,48,g=>{path(g,'#dfe8f0','M10 6 L14 6 L14 17 Q19 20 19 26 L19 43 L5 43 L5 26 Q5 20 10 17Z');rect(g,'#c83a48',9.6,3,4.8,6);rect(g,'#c83a48',5,27,14,9);circ(g,'#ffffff',12,31.4,2.8);}),canteen:S(24,48,g=>{rect(g,'#2a303c',9,4,6,6);path(g,'#4a7a8a','M6 11 L18 11 Q20 13 20 16 L20 40 Q20 43 17 43 L7 43 Q4 43 4 40 L4 16 Q4 13 6 11Z');rect(g,'#8ac8d8',6.4,14,2.4,24);rect(g,'#d8a63c',4,24,16,2.4);}),
stim:inj(['#ff5a6a','#c02a40']),trauma_kit:box(['#e8ecf4','#a8b2c2','#5a6478'],cross('#e03a4a',12,14,4.4)),charge_cell:S(24,24,g=>{rect(g,'#8a94a6',9,2,6,3);rect(g,'#2a3450',6,5,12,17);rect(g,'#46a0f5',8,7,8,13);rect(g,'#c8ecff',8,7,2.6,13);poly(g,'#ffffff',[[13,8],[9.6,14],[12,14],[11,19],[14.8,12.6],[12.4,12.6]]);}),antidote:inj(['#7ae05a','#3c9030']),painkiller:S(24,24,g=>{rect(g,'#e8ecf4',7,3,10,4);rect(g,'#e88a3a',6,7,12,15);rect(g,'#ffb870',6,7,3,15);rect(g,'#e8ecf4',6,11,12,6);rect(g,'#a04aa0',8,13,8,2);}),second_heart:S(24,24,g=>{path(g,'#c83a4a','M12 21 Q2 13 4 8 Q7 4 12 8.6 Q17 4 20 8 Q22 13 12 21Z');rect(g,'#46e6f5',7,11,10,1.8);circ(g,'#e8ffff',12,12,2.6);for(const x of[4,20])rect(g,'#c8a24a',x-1,10,2,5);}),
bandage:S(24,24,g=>{circ(g,'#e4e8f0',10,12,7.6,8);circ(g,'#b0b8c8',10,12,4.6,5);circ(g,'#5a6070',10,12,1.8,2);poly(g,'#d0d6e2',[[12,16],[22,18],[21,22],[9,20]]);rect(g,'#e03a4a',15.6,17.6,3,3.4);}),splint:S(24,48,g=>{g.translate(12,24);g.rotate(.2);rect(g,'#c8ced8',-6,-19,4,38);rect(g,'#8a94a6',2,-19,4,38);for(const y of[-13,-1,11])rect(g,'#46a0f5',-7.4,y,14.8,3.4);}),burn_gel:S(24,24,g=>{path(g,'#c8d4dc','M8 6 L16 6 L19 21 L5 21Z');path(g,'#46c8d8','M7.6 11 L16.4 11 L17.8 18 L6.2 18Z');rect(g,'#5a6478',9.4,2,5.2,4);}),patch:S(24,24,g=>{g.translate(12,12);g.rotate(-.5);rect(g,'#d8b088',-10,-4.6,20,9.2);rect(g,'#8ad0a0',-4,-4.6,8,9.2);for(const x of[-2,0,2])for(const y of[-2,1.4])rect(g,'#3a7a50',x-.5,y,1,1);}),
glowrod:(g,W,H)=>along(g,W,H,(g,L)=>{rect(g,'#2a303c',-2.6,L/2-9,5.2,8);rect(g,'#5cffc8',-2.2,-L/2+3,4.4,L-13);rect(g,'#e8fff8',-1.4,-L/2+4,1.6,L-15);circ(g,'#5cffc8',0,-L/2+3,2.2);}),
bypass_chip:chip(['#5cffa0','#2a5a44','#1c3a2e']),chip_firestorm:chip(['#ff8a2a','#8a2c14','#4a1610'],g=>flame(g,12,13,.62)),chip_shutdown:chip(['#a86aff','#4a2c8a','#281850'],g=>{arc(g,'#c8a0ff',1.6,12,12.4,3,-1,4.1);rect(g,'#c8a0ff',11.2,8,1.6,4);}),chip_packets:chip(['#ff4aaa','#8a2460','#4a1434'],g=>{for(const [x,y]of[[8,9],[11,11.4],[14,13.6]])rect(g,'#ff9ad0',x,y,2.2,2.2);}),
tape_blades:tape(['#ff5a4a','#8a2c2a',()=>{}]),tape_signal:tape(['#46e6f5','#24406a',()=>{}]),
gold:S(24,24,g=>{for(const [x,y,c]of[[4,13,'#3a8a9a'],[6,9,'#46a8b8'],[8,5,'#5ac8d8']]){rect(g,c,x,y,13,6);rect(g,'#e8d8a0',x+1.6,y+1.6,3,2.8);rect(g,'#1c3a44',x+7,y+2.4,4,1.2);}}),chip_gold:chip(['#ffe08a','#c8983a','#8a6420']),
tin_robot:S(24,24,g=>{rect(g,'#c84a3a',7,10,10,8);rect(g,'#c8ced8',8,3,8,6);circ(g,'#46e6f5',10.4,6,1.1);circ(g,'#46e6f5',13.6,6,1.1);rect(g,'#8a94a6',4,11,3,5);rect(g,'#8a94a6',17,11,3,5);rect(g,'#8a94a6',8,18,3,4);rect(g,'#8a94a6',13,18,3,4);rect(g,'#ffc83a',10,12,4,3);line(g,'#8a94a6',1,[[12,3],[12,1]]);}),copper_coil:S(24,24,g=>{for(let y=5;y<20;y+=3){curve(g,'#e08a4a',2.2,`M5 ${y} Q12 ${y+4} 19 ${y}`);}rect(g,'#6a7486',10.6,2,2.8,20);}),sun_glass:gem(['#ffe8a0','#c8892a','#ffc850']),light_bond:S(24,24,g=>{rect(g,'#e8dcb0',2,6,20,13);rect(g,'#c8983a',3.6,7.6,16.8,9.8);rect(g,'#f8f0d0',5,9,14,7);burst(g,12,12.4,4,8,'#ffa82a',2);}),
drone_parts:S(48,48,g=>{circ(g,'#5a6478',20,26,12,10);circ(g,'#8a94a6',17,23,7,5);circ(g,'#14161e',22,27,5);circ(g,'#ff4a3c',22,27,2.6);line(g,'#c8ced8',2.4,[[28,18],[42,9]]);line(g,'#c8ced8',2.4,[[34,5],[46,14]]);curve(g,'#e08a4a',1.8,'M12 34 Q8 42 18 42');curve(g,'#46a0f5',1.8,'M26 35 Q30 44 38 38');circ(g,'#c8a24a',37,30,5);circ(g,'#5a4a24',37,30,2);}),toxin_sac:S(24,24,g=>{circ(g,'#5c9a3c',11,14,7,6.4);circ(g,'#9ce054',9,12.4,3.6,3);circ(g,'#e0ffa0',8,11,1.4);curve(g,'#8a94a6',2.4,'M15 10 Q20 8 19 3');}),
dog_tag:S(24,24,g=>{curve(g,'#8a94a6',1.2,'M4 2 Q8 9 12 8 Q17 8 20 2');rect(g,'#a8b2c2',7.4,8,9,13);rect(g,'#dfe6f0',7.4,8,3,13);line(g,'#5a6478',1,[[9.4,13],[14.4,13]]);line(g,'#5a6478',1,[[9.4,16],[13,16]]);}),halo_tag:S(24,24,g=>{curve(g,'#c8a24a',1.2,'M4 2 Q8 9 12 8 Q17 8 20 2');rect(g,'#e8ecf4',7,8,10,14);g.strokeStyle='#e8a82a';g.lineWidth=1.6;g.beginPath();g.ellipse(12,12,3.4,1.6,0,0,TAU);g.stroke();line(g,'#3a4256',1.2,[[9.4,17],[14.6,17]]);}),
relay_core:S(24,24,g=>{rect(g,'#5a6478',7,2,10,3);rect(g,'#5a6478',7,19,10,3);rect(g,'#1a5a70',6,5,12,14);rect(g,'#46e6f5',8,6,8,12);rect(g,'#e8ffff',10,7,3,10);for(const y of[9,14])rect(g,'#5a6478',6,y,12,1.2);}),oracle_drive:S(24,24,g=>{rect(g,'#33407a',4,5,16,14);rect(g,'#5a70c8',4,5,16,4);circ(g,'#14182c',12,14,4);circ(g,'#8ab8ff',12,14,2.4);rect(g,'#c8a24a',8,19,8,3);}),clinic_crate:S(48,48,g=>{rect(g,'#a8b2c2',4,10,40,32);rect(g,'#e8ecf4',6,12,36,9);rect(g,'#c8d0dc',6,22,36,18);cross('#e03a4a',24,31,7)(g);rect(g,'#5a6478',18,6,12,5);}),
music_box:S(24,24,g=>{rect(g,'#8a6428',3,9,16,12);rect(g,'#d8a848',3,9,16,3.6);rect(g,'#5a3c14',5,14,12,5);for(let x=6;x<16;x+=2)rect(g,'#f0d890',x,15+(x%3),1,2);line(g,'#c8ced8',1.8,[[19,15],[22,15]]);line(g,'#c8ced8',1.8,[[22,15],[22,9]]);circ(g,'#c83a48',22,8,1.6);}),magpie_token:S(24,24,g=>{circ(g,'#8a94a6',12,12,8.6);burst(g,12,12,9.6,12,'#8a94a6',8);circ(g,'#3a3e4c',12,12,6.6);path(g,'#e8ecf4','M8 14 Q9 8 13 8 L17 10 L14 11 Q15 15 11 16Z');circ(g,'#ffb640',13,10,.9);}),lost_notes:S(24,24,g=>{rect(g,'#33407a',4,3,16,18);rect(g,'#8ab8ff',5.6,4.6,12.8,14.8);circ(g,'#1c2450',9,15.6,2.4);circ(g,'#1c2450',15,14,2.4);line(g,'#1c2450',1.6,[[11,15],[11,8]]);line(g,'#1c2450',1.6,[[17,14],[17,6.6]]);line(g,'#1c2450',2,[[11,8],[17,6.6]]);}),
key_saints:S(24,24,g=>{rect(g,'#e8d8b0',10.4,8,3.4,14);path(g,'#e05a1c','M12 1 Q16 5 15 8 L9 8 Q8 5 12 1Z');rect(g,'#c8a24a',7,11,10,2.4);rect(g,'#c8a24a',10.8,9,2.6,9);}),key_yard:card(['#d8a63c','#5a4418'],'#e8ecf4'),key_spire:card(['#eef2f8','#c8983a'],'#46e6f5'),key_rook:key(['#e0b850','#8a6428']),
firing_schedule:S(48,24,g=>{rect(g,'#d8dce4',3,3,42,18);rect(g,'#c83a48',3,3,42,4);for(let y=10;y<20;y+=3.4)for(let x=6;x<42;x+=9)rect(g,x<14&&y<12?'#c83a48':'#6a7284',x,y,6.6,1.6);}),squad_photo:S(24,24,g=>{g.translate(12,12);g.rotate(-.12);rect(g,'#f0ece0',-9,-9,18,19);rect(g,'#7ac8e0',-7.4,-7.4,14.8,12);rect(g,'#e8d090',-7.4,1,14.8,3.6);for(const x of[-5,-2.5,0,2.5,5]){circ(g,'#5a3a2c',x,-2,1.1);rect(g,'#c84a5a',x-1,-1,2,3.6);}}),truck_manifest:paper('#d8a63c'),vale_letter:letter('#46a0c8'),
};
function gloves(g,a,b){for(const k of[0,11.2]){path(g,a,`M${2.6+k} 21 L${2.4+k} 9 Q${3+k} 3 ${5+k} 4 Q${8+k} 1.6 ${9.4+k} 5 L${9.6+k} 21Z`);line(g,b,1,[[5+k,4.6],[5+k,10]]);line(g,b,1,[[7.3+k,4],[7.3+k,10]]);rect(g,b,2.4+k,16,7.4,1.6);}}
function boots(g,a,b,w){for(const k of[0,10]){path(g,a,`M${3.6+k} 3 L${10.4+k} 3 L${10.4+k} 16 L${11.6+k} 21 L${1.4+k} 21 Q${1+k} 17 ${4+k} 15Z`);rect(g,b,1.4+k,19.4,10.2,2);rect(g,b,3.6+k,6,6.8,1.4);if(w)rect(g,'#a89468',5+k,11,3,3);}}
function cape(a,b){return S(24,30,g=>{path(g,a,'M8 3 L16 3 L20 8 L23 27 Q18 25 16 28 Q12 25 8 28 Q5 25 1 27 L4 8Z');for(const s of['M8 8 Q6 18 6 26','M12 8 L12 26','M16 8 Q18 18 18 26'])curve(g,b,1.7,s);circ(g,'#d8ac4a',12,4.4,2);path(g,b,'M8 3 Q12 7 16 3 L15 2 L9 2Z');});}
function amulet(c,j){return S(24,24,g=>{curve(g,c,1.6,'M4 3 Q4 13 12 15 Q20 13 20 3');circ(g,c,12,17,4.6);circ(g,j,12,17,2.8);circ(g,'#ffffff',11,16,1);});}
function ring(c,j){return S(24,24,g=>{arc(g,c,3.2,12,14,6,0,TAU);if(j){poly(g,j,[[12,2],[16,6],[12,10],[8,6]]);poly(g,'#ffffff',[[12,3],[13,5],[10.6,6]]);}});}
const unknown=S(24,24,g=>{path(g,'#4a5264','M8 7 Q3 12 4 18 Q5 22 12 22 Q19 22 20 18 Q21 12 16 7Z');path(g,'#6a7486','M7 3 L17 3 L15 7 L9 7Z');rect(g,'#46e6f5',8,6.6,8,2);});
SS.art.itemIcon=function(id){
  const d=(SS.DATA&&SS.DATA.items&&SS.DATA.items[id])||{},w=(d.w||1)*24,h=(d.h||1)*24,k='i'+id+w+'x'+h;
  if(cache[k])return cache[k];let fn=IT[id];
  return cache[k]=pix(w,h,fn||unknown);
};

/* ---------- skills ---------- */
const HOT=['#fff4d8','#ffb04a','#e0581c'];
const BG={blades:['#8c2038','#260a18'],hammers:['#7c3a20','#260e0c'],knives:['#6c1848','#200a1c'],pikes:['#84501a','#28140a'],sidearms:['#5c5a2a','#1a1c10'],rifles:['#3c5a4a','#0e1c18'],shields:['#3a4a6a','#10141e'],heavy:['#8a2414','#2a0a0a'],
 assault:['#94641c','#2c1a08'],mobility:['#2a6a5a','#0a1e1c'],fieldcraft:['#3c5c30','#101c10'],plating:['#4c5670','#141822'],thermal:['#a83c10','#30100a'],intrusion:['#7a2a90','#200e38'],voltage:['#1c6ca0','#081a34'],nanites:['#1c8a7a','#082a2c']};
function slash(g,x,y,r,a,b,w){const n=14,o=[],i=[];for(let k=0;k<=n;k++){const t=k/n,an=a+(b-a)*t,ww=w*Math.sin(Math.PI*Math.min(1,t*.86+.07));o.push([x+Math.cos(an)*r,y+Math.sin(an)*r]);i.unshift([x+Math.cos(an)*(r-ww),y+Math.sin(an)*(r-ww)]);}
  poly(g,HOT[2],o.concat(i));poly(g,HOT[1],o.concat(i.map(p=>[(p[0]*.7+x*0)+(o[0][0]*0)+.3*(x+(p[0]-x)*r/Math.max(1,Math.hypot(p[0]-x,p[1]-y))),p[1]*.7+.3*(y+(p[1]-y)*r/Math.max(1,Math.hypot(p[0]-x,p[1]-y)))])));g.strokeStyle=HOT[0];g.lineWidth=1.6;g.beginPath();g.arc(x,y,r-.8,a+.12*(b-a),b-.1*(b-a));g.stroke();}
function flame(g,x,y,s){g.save();g.translate(x,y);g.scale(s,s);path(g,'#c83c10','M0 8 Q-8 7 -7 0 Q-6 -4 -3 -6 Q-3 -3 -1 -3 Q-2 -9 3 -12 Q2 -7 5 -4 Q8 0 6 4 Q5 8 0 8Z');path(g,'#ff9430','M0 8 Q-5 7 -4 2 Q-2 1 -2 -1 Q1 -3 2 -6 Q2 -2 4 0 Q5 7 0 8Z');path(g,'#fff0b0','M0 8 Q-3 6 -1 3 Q1 2 1 0 Q4 6 0 8Z');g.restore();}
function bolt(g,pts,w){line(g,'#3c80e0',w+2.4,pts);line(g,'#9cd8ff',w+.6,pts);line(g,'#ffffff',Math.max(.8,w-.8),pts);}
function blade(g,x1,y1,x2,y2,w,c){const a=Math.atan2(y2-y1,x2-x1),nx=-Math.sin(a)*w,ny=Math.cos(a)*w,bx=x2-Math.cos(a)*w*2.4,by=y2-Math.sin(a)*w*2.4;poly(g,(c||HOT)[0],[[x1+nx,y1+ny],[bx+nx,by+ny],[x2,y2],[x1,y1]]);poly(g,(c||['','#c8b8a0'])[1],[[x1-nx,y1-ny],[bx-nx,by-ny],[x2,y2],[x1,y1]]);const hx=x1-Math.cos(a)*5,hy=y1-Math.sin(a)*5;line(g,'#7a4a24',2.4,[[x1,y1],[hx,hy]]);line(g,'#ffb04a',2,[[x1+nx*2.2,y1+ny*2.2],[x1-nx*2.2,y1-ny*2.2]]);}
function shd(g,x,y,s,a,b){g.save();g.translate(x,y);g.scale(s,s);path(g,a,'M-8 -9 Q0 -12 8 -9 L8 0 Q7 8 0 12 Q-7 8 -8 0Z');path(g,b,'M0 -10.6 Q4 -10.6 8 -9 L8 0 Q7 8 0 12Z');g.restore();}
function burst(g,x,y,r,n,c,r2){const p=[];for(let i=0;i<n*2;i++){const a=i*Math.PI/n-.3,q=i%2?(r2||r*.45):r*(i%4?.85:1);p.push([x+Math.cos(a)*q,y+Math.sin(a)*q]);}poly(g,c,p);}
function man(g,x,y,s,c){g.save();g.translate(x,y);g.scale(s,s);circ(g,c,0,-9,3.2);line(g,c,4.6,[[0,-4],[0,2]]);line(g,c,2.6,[[0,2],[-4,10]]);line(g,c,2.6,[[0,2],[4,10]]);line(g,c,2.4,[[0,-4],[-6,1]]);line(g,c,2.4,[[0,-4],[6,-1]]);g.restore();}
function skull(g,x,y,s,c){g.save();g.translate(x,y);g.scale(s,s);circ(g,c,0,-2,7,6.6);rect(g,c,-4,2,8,6);circ(g,'#1c0c0c',-2.8,-1,1.9);circ(g,'#1c0c0c',2.8,-1,1.9);rect(g,'#1c0c0c',-.7,1.6,1.4,2);for(const k of[-2,0,2])rect(g,'#5a3a30',k-.4,5,.8,3);g.restore();}
const arrow=(g,x1,y1,x2,y2,c)=>{line(g,c||'#c89858',2,[[x1,y1],[x2,y2]]);const a=Math.atan2(y2-y1,x2-x1),f=(r,t)=>[x2+Math.cos(a+t)*r,y2+Math.sin(a+t)*r];poly(g,'#fff4d8',[f(3.4,0),f(4.6,2.5),f(4.6,-2.5)]);line(g,'#e0581c',2,[[x1,y1],[x1+Math.cos(a+2.5)*4,y1+Math.sin(a+2.5)*4]]);line(g,'#e0581c',2,[[x1,y1],[x1+Math.cos(a-2.5)*4,y1+Math.sin(a-2.5)*4]]);};
const orb=(g,x,y,r,c)=>{circ(g,c[2],x,y,r);circ(g,c[1],x,y,r*.7);circ(g,c[0],x-r*.15,y-r*.15,r*.38);};
const VI=['#ffffff','#c8a0ff','#7a40d8'],GO=['#fffbe0','#ffd860','#d08c20'];
const SK={
cleaving_strike:['swords',g=>{slash(g,9,24,19,-1.9,.35,8);blade(g,8,25,21,11,2);}],
onslaught:['swords',g=>{slash(g,4,12,20,-.6,.9,5);slash(g,2,18,22,-.75,.6,5);slash(g,0,25,20,-.9,.25,5);}],
riposte:['swords',g=>{blade(g,7,26,25,6,2);blade(g,25,26,9,8,1.7,['#c0a890','#806a58']);burst(g,16,16,6,5,'#ffd070',2);}],
hack_apart:['axes',g=>{g.save();g.translate(19,16);g.rotate(.7);rect(g,'#8a5a30',-1.5,-10,3,22);path(g,'#fff4d8','M-1 -10 Q-8 -12 -11 -5 Q-10 1 -1 -2Z');path(g,'#ffb04a','M1 -10 Q8 -12 11 -5 Q10 1 1 -2Z');g.restore();line(g,'#e02818',2.4,[[4,27],[13,20]]);line(g,'#e02818',2,[[9,29],[15,24]]);}],
brutal_swing:['axes',g=>{slash(g,16,17,13,-3.6,1.3,7);g.save();g.translate(16,17);g.rotate(2.3);rect(g,'#8a5a30',-1.4,-9,2.8,16);path(g,'#fff4d8','M0 -11 Q-9 -12 -9 -3 Q-4 -5 0 -4Z');g.restore();}],
skull_crack:['maces',g=>{skull(g,15,20,1.05,'#f0e4cc');line(g,'#8c1c10',1.4,[[15,12],[17,16],[14,18]]);burst(g,20,8,7.5,6,'#ff9430',3);burst(g,20,8,4,6,'#fff4d8',2);}],
shockwave:['maces',g=>{for(const [r,c]of[[13,'#c8481c'],[9.4,'#ff9430'],[5.8,'#fff4d8']]){g.strokeStyle=c;g.lineWidth=2.4;g.beginPath();g.ellipse(16,23,r,r*.42,0,0,TAU);g.stroke();}rect(g,'#8a5a30',14.6,8,2.8,14);rect(g,'#fff4d8',10,14,12,7);rect(g,'#c8a888',16,14,6,7);line(g,'#ffb04a',1.6,[[7,14],[4,8]]);line(g,'#ffb04a',1.6,[[25,14],[28,8]]);}],
backstab:['daggers',g=>{man(g,12,18,1.05,'#30101c');blade(g,26,8,13,18,2);burst(g,13,18,4.4,5,'#e02828',1.6);}],
poison_blade:['daggers',g=>{blade(g,9,24,24,7,2.6,['#c8f08c','#5ca038']);circ(g,'#8ce048',21,19,2.4,3);circ(g,'#8ce048',16,25,2,2.6);circ(g,'#8ce048',25,25,1.6,2);}],
lunge:['spears',g=>{poly(g,'#c8481c',[[2,28],[20,8],[23,13]]);poly(g,'#ff9430',[[6,26],[22,8],[24,11]]);blade(g,14,19,28,4,2.6);}],
impale:['spears',g=>{man(g,17,16,1.1,'#3c1410');line(g,'#a87040',2.6,[[2,25],[24,11]]);poly(g,'#fff4d8',[[29,7.6],[21,9.6],[24.6,14.4]]);burst(g,17,15.6,5,6,'#e02818',2);}],
aimed_shot:['ranged',g=>{arc(g,'#e0581c',2,18,14,9.4,0,TAU);arc(g,'#ffb04a',1.6,18,14,4.6,0,TAU);line(g,'#e0581c',1.4,[[18,1],[18,7]]);line(g,'#e0581c',1.4,[[24,14],[30,14]]);arrow(g,4,28,17,15);}],
pinning_shot:['ranged',g=>{path(g,'#7a5230','M11 5 L18 5 L18 17 L26 21 L26 25 L10 25Z');arrow(g,27,3,15,21);line(g,'#ffb04a',1.6,[[7,28],[27,28]]);}],
volley:['ranged',g=>{arrow(g,8,4,5,20);arrow(g,16,3,14,25);arrow(g,25,4,23,20);line(g,'#ff9430',1.4,[[3,28],[27,28]]);}],
shield_bash:['shields',g=>{shd(g,12,17,1.05,'#fff0d0','#c89858');burst(g,24,13,7,6,'#ff9430',3);burst(g,24,13,4,6,'#fff4d8',1.6);}],
raise_shield:['shields',g=>{shd(g,16,16,1.2,'#e8dcc0','#a88c64');rect(g,'#c8481c',14.6,6,2.8,20);rect(g,'#c8481c',8,12,16,2.8);}],
whirlwind:['twohand',g=>{slash(g,16,16,14,-2.8,-.2,6);slash(g,16,16,14,.35,2.95,6);burst(g,16,16,5,4,'#fff4d8',1.8);}],
mighty_kick:['twohand',g=>{path(g,'#fff0d0','M4 6 L12 3 L18 15 L27 15 Q29 20 26 21 L13 22Z');path(g,'#c08850','M9 4.4 L12 3 L18 15 L27 15 L28 18 L15 18Z');burst(g,26,24,5,6,'#ff9430',2);line(g,'#ff9430',1.6,[[3,16],[8,23]]);line(g,'#ff9430',1.6,[[3,22],[7,27]]);}],
war_cry:['warfare',g=>{path(g,'#fff0d0','M4 25 Q2 8 12 6 Q18 6 18 11 L21 14 L18 16 L13 18 L18 21 L16 25Z');circ(g,'#4a2808',12,11.4,1.4);for(const r of[5,9])arc(g,r===5?'#ffd070':'#ff9430',2,18,18,r,-.7,.7);}],
seize_initiative:['warfare',g=>{poly(g,'#ff9430',[[4,8],[14,16],[4,24]]);poly(g,'#ffd070',[[11,8],[21,16],[11,24]]);poly(g,'#fff4d8',[[18,8],[28,16],[18,24]]);}],
dash:['athletics',g=>{for(const [y,l]of[[9,9],[16,7],[23,10]])line(g,'#e8f0b0',1.7,[[2,y],[2+l,y]]);g.save();g.translate(19,16);g.rotate(.3);man(g,0,0,1.15,'#fff8dc');g.restore();}],
disengage:['athletics',g=>{man(g,22,17,1.05,'#fff8dc');curve(g,'#c8e070',2.8,'M17 24 Q9 27 7 15');poly(g,'#c8e070',[[7,7],[2.6,15],[11.4,15]]);}],
adrenaline:['athletics',g=>{path(g,'#e03428','M16 27 Q3 17 5 10 Q8 4 13 7 Q16 9 16 11 Q16 9 19 7 Q24 4 27 10 Q29 17 16 27Z');line(g,'#ffffff',1.9,[[4,16],[11,16],[14,10],[18,21],[20,16],[28,16]]);}],
first_aid:['survival',g=>{rect(g,'#f0e8d4',6,9,20,17);rect(g,'#b8a88c',6,20,20,6);arc(g,'#f0e8d4',2,16,9,4,Math.PI,TAU);rect(g,'#d02c24',14,11,4,12);rect(g,'#d02c24',10,15,12,4);}],
make_camp:['survival',g=>{poly(g,'#c8b078',[[12,6],[24,24],[2,24]]);poly(g,'#8a744a',[[12,6],[24,24],[14,24]]);poly(g,'#1c1408',[[12,13],[16,24],[8,24]]);flame(g,24,21,.75);}],
keen_eye:['survival',g=>{path(g,'#fff4d8','M4 16 Q16 5 28 16 Q16 27 4 16Z');circ(g,'#6c9a30',16,16,5.4);circ(g,'#101008',16,16,2.6);circ(g,'#ffffff',14,14,1.3);},1],
iron_skin:['armored',g=>{path(g,'#c4ccd6','M9 8 L14 6 Q16 9 18 6 L23 8 L27 13 L24 17 L22 16 L22 25 Q16 28 10 25 L10 16 L8 17 L5 13Z');path(g,'#7c8694','M16 9 L18 6 L23 8 L27 13 L24 17 L22 16 L22 25 L16 27Z');line(g,'#4c5462',1.4,[[10,19],[22,19]]);line(g,'#4c5462',1.4,[[10,22.6],[22,22.6]]);},1],
fire_bolt:['pyromancy',g=>{poly(g,'#c83c10',[[2,30],[16,8],[25,17]]);poly(g,'#ff9430',[[7,26],[18,10],[24,15]]);orb(g,21,11,6.6,['#ffffff','#ffd860','#ff8020']);}],
fire_barrage:['pyromancy',g=>{for(const [x,y,s]of[[9,9,1],[21,8,.9],[16,20,1.25]]){poly(g,'#c83c10',[[x-8*s,y+9*s],[x-3*s,y-3*s],[x+3*s,y+3*s]]);orb(g,x,y,4.4*s,['#ffffff','#ffd860','#ff8020']);}}],
ring_of_fire:['pyromancy',g=>{for(let i=0;i<8;i++){const a=i*TAU/8;flame(g,16+Math.cos(a)*10.4,17+Math.sin(a)*9,.58);}circ(g,'#fff4d8',16,17,2.6);}],
magic_missile:['arcane',g=>{for(const [x,y]of[[24,6],[26,15],[17,5]]){line(g,'#7a40d8',3.4,[[x-13,y+14],[x,y]]);line(g,'#c8a0ff',1.6,[[x-9,y+10],[x,y]]);orb(g,x,y,3.8,VI);}}],
sleep_spell:['arcane',g=>{path(g,'#e8dcff','M20 5 Q8 6 8 17 Q9 27 21 26 Q13 23 13 16 Q13 8 20 5Z');line(g,'#c8a0ff',1.9,[[19,11],[25,11],[19,17],[25,17]]);line(g,'#c8a0ff',1.4,[[23,20],[27,20],[23,24],[27,24]]);}],
seal_of_shield:['arcane',g=>{arc(g,'#7a40d8',2,16,16,13,0,TAU);shd(g,16,16,.95,'#d8c0ff','#8c5ce0');burst(g,16,15,5,4,'#ffffff',1.6);}],
misty_step:['arcane',g=>{man(g,9,17,1,'#5c3ca8');man(g,23,17,1.05,'#f4ecff');for(const [x,y]of[[13,25],[17,27],[21,28],[27,27]])circ(g,'#b090f0',x,y,2.6,1.7);line(g,'#c8a0ff',1.6,[[13,12],[17,12]]);}],
jolt:['electromancy',g=>bolt(g,[[22,3],[12,15],[19,16],[9,29]],2.4)],
chain_lightning:['electromancy',g=>{bolt(g,[[3,6],[10,10],[9,15],[17,14]],1.6);bolt(g,[[17,14],[21,8],[28,7]],1.4);bolt(g,[[17,14],[17,21],[23,22],[25,28]],1.5);orb(g,17,14,3.4,['#ffffff','#9cd8ff','#3c80e0']);}],
cure_wounds:['divine',g=>{path(g,'#fff0c0','M5 23 Q8 16 16 19 L24 15 Q29 14 27 18 L18 26 L8 27Z');rect(g,'#7ce060',14,3,4,12);rect(g,'#7ce060',10,7,12,4);}],
sacred_flame:['divine',g=>{poly(g,'#fff0a0',[[12,0],[20,0],[22,20],[10,20]]);g.save();g.translate(16,19);g.scale(1.25,1.25);path(g,'#e09c20','M0 8 Q-8 7 -7 0 Q-3 -3 0 -12 Q4 -4 7 0 Q8 7 0 8Z');path(g,'#fff8d0','M0 8 Q-5 7 -3 1 Q0 -1 1 -6 Q5 7 0 8Z');g.restore();}],
bless:['divine',g=>{for(let i=0;i<8;i++){const a=i*TAU/8;line(g,'#ffd860',2,[[16+Math.cos(a)*9,16+Math.sin(a)*9],[16+Math.cos(a)*13.4,16+Math.sin(a)*13.4]]);}orb(g,16,16,7,GO);rect(g,'#b87818',15,11,2.2,10);rect(g,'#b87818',12.4,13.4,7.4,2.2);}],
turn_undead:['divine',g=>{skull(g,10,21,.85,'#a8b0a0');rect(g,'#fff4c0',20,4,4,20);rect(g,'#fff4c0',15.6,8.6,12.8,4);line(g,'#ffd860',1.6,[[15,17],[12,12]]);line(g,'#ffd860',1.6,[[17,3],[14,1]]);line(g,'#ffd860',1.6,[[27,17],[30,20]]);}]
};
const bone=(g,x1,y1,x2,y2)=>{line(g,'#f0e4cc',3.2,[[x1,y1],[x2,y2]]);for(const [x,y]of[[x1,y1],[x2,y2]]){circ(g,'#f0e4cc',x-1.6,y+1,2.2);circ(g,'#f0e4cc',x+1.6,y-1,2.2);}};
const EX={
blade_mastery:g=>{blade(g,16,24,16,3,2.6);arc(g,'#ff9430',2,16,15,10,-.6,1.2);arc(g,'#ff9430',2,16,15,10,1.9,3.7);},
duelist:g=>{blade(g,8,25,25,6,1.5);arc(g,'#ffb04a',2,9.6,23.4,4,0,TAU);},
woodsman:g=>{circ(g,'#8a5a30',13,22,8,5);circ(g,'#d8a868',13,21,5.4,3);line(g,'#8a5a30',2.6,[[27,5],[15,19]]);path(g,'#fff4d8','M13 10 L21 17 Q17 23 12 21 Q9 16 13 10Z');},
butcher:g=>{path(g,'#fff4d8','M6 7 L23 7 L23 17 L6 17Z');rect(g,'#c8b8a0',6,14,17,3);circ(g,'#e02818',10,16,2.6);line(g,'#8a5a30',3,[[22,16],[25,26]]);},
heavy_hand:g=>{path(g,'#fff0d0','M7 13 Q7 8 11 9 Q14 6 17 9 Q21 7 24 11 L24 19 Q22 24 20 24 L20 28 L10 28 L10 23 Q7 20 7 13Z');for(const x of[11,15.4,19.6])line(g,'#a87040',1.4,[[x,10],[x,15]]);},
bonebreaker:g=>{bone(g,6,24,13,18);bone(g,19,13,26,7);burst(g,16,16,5,6,'#ff9430',2);},
light_fingers:g=>{path(g,'#fff0d0','M9 27 L8 14 L11 14 L11 6 L14 6 L15 13 L16 4 L19 4 L19 13 L21 6 L24 7 L22 20 L20 27Z');coin(g,24,23,4);},
vital_points:g=>{man(g,16,17,1.2,'#e8d8c0');circ(g,'#f02818',16,6,2);circ(g,'#f02818',16,14,2.4);circ(g,'#f02818',12,24,1.8);},
measured_distance:g=>{line(g,'#ffb04a',1.8,[[5,25],[27,25]]);for(const x of[5,12,20,27])line(g,'#ffb04a',1.6,[[x,22],[x,28]]);line(g,'#a87040',2.4,[[4,17],[22,12]]);poly(g,'#fff4d8',[[29,10],[20,9],[22,15.4]]);},
steady_aim:g=>{arc(g,'#ffb04a',2,16,16,9,0,TAU);for(const [a,b]of[[16,3],[16,29],[3,16],[29,16]])line(g,'#fff4d8',2,[[a,b],[16+(a-16)*.45,16+(b-16)*.45]]);circ(g,'#e02818',16,16,2.4);},
bodkin_points:g=>{poly(g,'#fff4d8',[[16,2],[20,15],[16,18]]);poly(g,'#c8b8a0',[[16,2],[12,15],[16,18]]);rect(g,'#a87040',14.8,17,2.6,12);},
shield_wall:g=>{shd(g,9,17,.75,'#c8a878','#8a6840');shd(g,23,17,.75,'#c8a878','#8a6840');shd(g,16,17,.95,'#fff0d0','#b8946c');},
follow_through:g=>{slash(g,14,20,14,-2.4,.7,7);poly(g,'#fff4d8',[[27,28],[21,24],[28,20]]);},
veteran:g=>{poly(g,'#c02820',[[10,4],[22,4],[19,15],[13,15]]);burst(g,16,20,8,5,'#ffd070',3.6);},
unbreakable:g=>{shd(g,16,16,1.05,'#ffd070','#b87c28');man(g,16,17,.7,'#3c2008');},
nimble:g=>{path(g,'#fff8dc','M9 7 L16 7 L16 18 L25 21 L25 25 L9 25Z');for(const y of[8,12,16])line(g,'#c8e070',2,[[8,y+2],[2.6,y]]);},
endurance:g=>{path(g,'#fff0d0','M15 5 L17 5 L17 14 Q19 9 23 10 Q28 17 26 25 Q20 27 17 21 L15 21 Q12 27 6 25 Q4 17 9 10 Q13 9 15 14Z');},
hardy:g=>{path(g,'#8cc858','M16 4 Q28 10 24 20 Q20 26 16 26 Q12 26 8 20 Q4 10 16 4Z');line(g,'#e8f8c0',1.8,[[16,8],[16,29]]);line(g,'#e8f8c0',1.4,[[16,18],[21,13]]);line(g,'#e8f8c0',1.4,[[16,21],[11,16]]);},
fitted_plates:g=>{for(let i=0;i<4;i++){rect(g,'#c4ccd6',7+i,6+i*5.4,18-i*2,4.6);rect(g,'#7c8694',16,6+i*5.4,9-i,4.6);}},
juggernaut:g=>{path(g,'#c4ccd6','M7 8 Q16 2 25 8 L25 25 Q16 30 7 25Z');rect(g,'#14161e',9,13,14,3);rect(g,'#7c8694',15,16,2,12);path(g,'#fff4d8','M7 10 Q2 9 2 3 Q5 6 9 7Z');path(g,'#fff4d8','M25 10 Q30 9 30 3 Q27 6 23 7Z');},
ember_heart:g=>{path(g,'#e03c18','M16 28 Q3 18 5 11 Q9 5 16 11 Q23 5 27 11 Q29 18 16 28Z');flame(g,16,19,.85);},
focused_mind:g=>{circ(g,'#d8c0ff',16,14,8,8);path(g,'#d8c0ff','M10 19 L20 19 L20 27 L10 27Z');burst(g,16,13,6,4,'#7a40d8',2);circ(g,'#ffffff',16,13,1.6);},
static_charge:g=>{orb(g,16,16,6,['#ffffff','#9cd8ff','#3c80e0']);bolt(g,[[20,12],[23,9],[22,6],[26,4]],1);bolt(g,[[12,12],[8,11],[7,6]],1);bolt(g,[[12,20],[9,22],[10,27]],1);bolt(g,[[20,20],[24,21],[27,26]],1);},
devotion:g=>{path(g,'#fff0c0','M15 6 L15 26 L9 28 L8 20Z');path(g,'#d8b070','M17 6 L17 26 L23 28 L24 20Z');for(const a of[-2.4,-1.57,-.74])line(g,'#ffd860',1.8,[[16+Math.cos(a)*11,14+Math.sin(a)*10],[16+Math.cos(a)*14,14+Math.sin(a)*13]]);}
};
for(const k in EX)SK[k]=[{blade_mastery:'swords',duelist:'swords',woodsman:'axes',butcher:'axes',heavy_hand:'maces',bonebreaker:'maces',light_fingers:'daggers',vital_points:'daggers',measured_distance:'spears',steady_aim:'ranged',bodkin_points:'ranged',shield_wall:'shields',follow_through:'twohand',veteran:'warfare',unbreakable:'warfare',nimble:'athletics',endurance:'athletics',hardy:'survival',fitted_plates:'armored',juggernaut:'armored',ember_heart:'pyromancy',focused_mind:'arcane',static_charge:'electromancy',devotion:'divine'}[k],EX[k],1];
const AL={'arc_cut': 'cleaving_strike', 'flurry': 'onslaught', 'edge_training': 'blade_mastery', 'double_tap': '#twin', 'spray': '#spray', 'gunplay': '#pistol', 'quick_hands': 'light_fingers', 'suppress': '#spray', 'breach_blast': '#cone', 'hollow_points': 'bodkin_points', 'skull_ringer': 'skull_crack', 'breaker': 'bonebreaker', 'toxin_edge': 'poison_blade', 'servo_kick': 'mighty_kick', 'whirl': 'whirlwind', 'rally_cry': 'war_cry', 'hard_shell': 'iron_skin', 'heat_spike': 'fire_bolt', 'firestorm': 'fire_barrage', 'heat_bloom': 'ring_of_fire', 'heat_sink': 'ember_heart', 'packet_storm': 'magic_missile', 'shutdown': 'sleep_spell', 'firewall': 'seal_of_shield', 'blink': 'misty_step', 'arc_jolt': 'jolt', 'chain_arc': 'chain_lightning', 'mend': 'cure_wounds', 'emp_lance': 'sacred_flame', 'overclock': 'bless', 'emp_burst': 'turn_undead', 'swarm_bond': 'devotion'};
const muzz=(g,x,y,r)=>{burst(g,x,y,r,6,'#ff9430',r*.45);burst(g,x,y,r*.6,6,'#fff4d8',r*.25);};
const shot={twin:g=>{for(const y of[10,20]){line(g,'#ffb04a',2,[[4,y+3],[20,y]]);poly(g,'#fff4d8',[[28,y-2],[20,y-2.4],[20,y+2.4]]);}muzz(g,6,24,5);},spray:g=>{muzz(g,6,24,6);for(const [x,y]of[[27,5],[29,11],[28,18],[24,24],[21,4]])line(g,'#ffd070',2,[[x-7,y+(24-y)*.32],[x,y]]);},pistol:g=>{poly(g,'#fff0d0',[[5,9],[26,9],[26,15],[15,15],[13,26],[7,26],[9,15],[5,15]]);rect(g,'#c8a878',5,13,21,2);muzz(g,28,11,4);},cone:g=>{poly(g,'#c8481c',[[5,27],[13,3],[30,18]]);poly(g,'#ff9430',[[7,25],[15,8],[26,18]]);poly(g,'#fff4d8',[[8,24],[15,14],[19,18]]);}};
SS.art.skillIcon=function(id){const k='s'+id;if(cache[k])return cache[k];
  const def=SS.DATA&&SS.DATA.skills&&SS.DATA.skills[id],q=AL[id]||id,e=[(def&&def.tree)||'blades',q[0]==='#'?shot[q.slice(1)]:(SK[q]||[0,g=>burst(g,16,16,12,5,HOT[1],5)])[1],def&&def.passive];
  const pal=BG[e[0]]||BG.blades,pas=e[2]||(def&&def.passive);
  const c=mk(32,32),g=c.getContext('2d',{willReadFrequently:true});const gr=g.createRadialGradient(14,13,2,16,16,22);gr.addColorStop(0,pal[0]);gr.addColorStop(1,pal[1]);g.fillStyle=gr;g.fillRect(0,0,32,32);
  g.lineCap='round';for(let i=0;i<7;i++){const h=(i*37+id.length*13)%32;g.strokeStyle=i%2?'rgba(0,0,0,.16)':'rgba(130,220,255,.09)';g.lineWidth=3;g.beginPath();g.moveTo(h-8,32);g.lineTo(h+10,0);g.stroke();}
  const im=g.getImageData(0,0,32,32),d=im.data;for(let i=0;i<d.length;i+=4){for(let j=0;j<3;j++)d[i+j]=Math.round(d[i+j]/10)*10;}g.putImageData(im,0,0);
  const gl=pix(32,32,g=>{if(pas){g.translate(16,16);g.scale(.8,.8);g.translate(-16,-16);}e[1](g);},{bevel:0,outline:pal[1]});g.drawImage(gl,0,0);
  if(pas){for(let y=0;y<32;y++)for(let x=0;x<32;x++){const r=Math.hypot(x-15.5,y-15.5);if(r>15.8)g.clearRect(x,y,1,1);else if(r>14.6){g.fillStyle='#14110f';g.fillRect(x,y,1,1);}else if(r>13){g.fillStyle=x+y<31?'#7ad8e8':'#2a6a80';g.fillRect(x,y,1,1);}}}
  else{g.fillStyle='#14110f';g.fillRect(0,0,32,1);g.fillRect(0,31,32,1);g.fillRect(0,0,1,32);g.fillRect(31,0,1,32);g.fillStyle='rgba(255,220,180,.22)';g.fillRect(1,1,30,1);g.fillRect(1,1,1,30);g.fillStyle='rgba(0,0,0,.4)';g.fillRect(1,30,30,1);g.fillRect(30,1,1,30);}
  return cache[k]=c;};

/* ---------- statuses ---------- */
const face=(g,c,m)=>{circ(g,c,12,12,7.6);rect(g,'#14110f',8,9,2.2,2.6);rect(g,'#14110f',14,9,2.2,2.6);curve(g,'#14110f',1.6,m>0?'M8 14 Q12 18.6 16 14':'M8 17 Q12 12.6 16 17');};
const body=(g,p)=>{const n='#9a8478',r='#ff4a2c';circ(g,p==='head'?r:n,12,5.6,3.2);rect(g,p==='torso'?r:n,8.6,9.4,6.8,6.6);line(g,p==='arm'?r:n,2.4,[[7,10.4],[5.4,16]]);line(g,n,2.4,[[17,10.4],[18.6,16]]);line(g,p==='leg'?r:n,2.8,[[10,17],[9.4,21]]);line(g,n,2.8,[[14,17],[14.6,21]]);};
const drop=(g,c,x,y,s)=>path(g,c,`M${x} ${y-7*s} Q${x+6*s} ${y+1*s} ${x+4*s} ${y+4*s} Q${x} ${y+8*s} ${x-4*s} ${y+4*s} Q${x-6*s} ${y+1*s} ${x} ${y-7*s}Z`);
const STT={ // [good?, draw]
bleed:[0,g=>{drop(g,'#f03028',10,12,1);drop(g,'#ff6a50',17,16,.6);}],stun:[0,g=>{burst(g,12,12,9,5,'#ffb838',4);burst(g,12,12,4.5,5,'#fff4d0',2);}],daze:[0,g=>{curve(g,'#ffa040',2.2,'M12 12 Q14 9 16 12 Q16 17 11 17 Q6 16 6.6 10 Q9 4.6 15 5.6 Q20 8 19.6 14');}],
immobilize:[0,g=>{for(const y of[7,12,17]){g.strokeStyle='#e8904c';g.lineWidth=2;g.beginPath();g.ellipse(12,y,3,2.8,y===12?1.2:0,0,TAU);g.stroke();}rect(g,'#e8904c',5,19,14,2);}],stagger:[0,g=>{g.translate(12,12);g.rotate(.5);man(g,0,0,.8,'#ff9a48');}],
poison:[0,g=>{drop(g,'#a8c830',12,11,1.15);circ(g,'#243008',10,13,1.4);circ(g,'#243008',14,13,1.4);rect(g,'#243008',10,16,4,1.4);}],burn:[0,g=>flame(g,12,14,.95)],sleep:[0,g=>{line(g,'#ffb070',2.2,[[5,12],[12,12],[5,19],[12,19]]);line(g,'#ffb070',1.8,[[14,5],[19,5],[14,10],[19,10]]);}],
confusion:[0,g=>{curve(g,'#ff9040',2.8,'M8 8 Q8 4.6 12 4.6 Q16.6 5 16 9 Q15 11.4 12 12.6 L12 14.6');circ(g,'#ff9040',12,18.6,1.8);}],fear:[0,g=>{circ(g,'#f0885c',12,11,7,8);circ(g,'#1c0808',9,9.4,1.8,2.4);circ(g,'#1c0808',15,9.4,1.8,2.4);circ(g,'#1c0808',12,15.4,2.2,3);}],
blind:[0,g=>{path(g,'#ff9a48','M3 12 Q12 4 21 12 Q12 20 3 12Z');circ(g,'#3a1408',12,12,3);line(g,'#f03028',2.6,[[5,19],[19,5]]);}],net:[0,g=>{for(let i=0;i<4;i++){const a=i*Math.PI/4;line(g,'#e8c8a8',1.2,[[12-Math.cos(a)*9,12-Math.sin(a)*9],[12+Math.cos(a)*9,12+Math.sin(a)*9]]);}for(const r of[4,7.6]){const p=[];for(let i=0;i<=8;i++)p.push([12+Math.cos(i*TAU/8)*r,12+Math.sin(i*TAU/8)*r]);line(g,'#e8c8a8',1.1,p);}}],
overclocked:[1,g=>{orb(g,12,12,4,['#ffffff','#d0f890','#78c040']);for(let i=0;i<8;i++){const a=i*TAU/8;line(g,'#a8e068',1.6,[[12+Math.cos(a)*6.4,12+Math.sin(a)*6.4],[12+Math.cos(a)*9,12+Math.sin(a)*9]]);}}],
shielded:[1,g=>{shd(g,12,12,.72,'#b8f0b0','#58a860');arc(g,'#78d080',1.3,12,12,9.4,0,TAU);}],warcry:[1,g=>{poly(g,'#98d858',[[4,10],[10,10],[16,5],[16,19],[10,14],[4,14]]);arc(g,'#d0f890',1.8,15,12,5,-.8,.8);}],
initiative:[1,g=>{poly(g,'#78c040',[[4,6],[11,12],[4,18]]);poly(g,'#c0f080',[[11,6],[19,12],[11,18]]);}],riposte:[1,g=>{line(g,'#d0f8a0',2.4,[[5,19],[18,5]]);line(g,'#70b048',2.4,[[19,19],[6,5]]);line(g,'#e8d080',2,[[4,15],[9,20]]);line(g,'#e8d080',2,[[20,15],[15,20]]);}],
raised_shield:[1,g=>{shd(g,12,12,.85,'#b0e078','#609840');rect(g,'#305820',11,5,2,14);rect(g,'#305820',7,9.6,10,2);}],adrenaline:[1,g=>{path(g,'#80d050','M12 20 Q2 13 4 8 Q7 4 12 8.6 Q17 4 20 8 Q22 13 12 20Z');line(g,'#ffffff',1.5,[[4,12],[9,12],[11,8],[13,15],[15,12],[20,12]]);}],
drunk:[0,g=>{rect(g,'#e8a040',6,8,9,12);arc(g,'#e8a040',2,15,14,3.6,-1.5,1.5);circ(g,'#fff0d0',8,7,2.6);circ(g,'#fff0d0',12.6,6.6,2.8);}],resting:[1,g=>{poly(g,'#90c868',[[11,5],[20,19],[2,19]]);poly(g,'#1c3010',[[11,11],[14.6,19],[7.4,19]]);circ(g,'#d8f8b0',19,6,2);}],
well_fed:[1,g=>{circ(g,'#90d058',9,9,5.6,4.6,.7);line(g,'#e0f8c0',2.6,[[13,13],[18,18]]);circ(g,'#e0f8c0',19,17,1.6);circ(g,'#e0f8c0',17,19,1.6);}],toxin_edge:[1,g=>{blade(g,7,18,18,5,1.9,['#d8f8a0','#70b840']);drop(g,'#90e048',17,17,.55);}],
hunger:[0,g=>{path(g,'#f08c40','M10 4 L13 4 L13 9 Q19 9 18.6 14 Q18 20 12 20 Q6 20 6 15 L9 15 Q10 17 12 16 Q14 14 11 13 Q9 11 10 4Z');}],thirst:[0,g=>{drop(g,'#ff9448',12,12,1.15);line(g,'#4a1808',1.7,[[12,8],[10,12],[14,14],[12,18]]);}],
pain:[0,g=>{poly(g,'#ff4830',[[14,3],[5,13],[11,13],[9,21],[19,10],[13,10]]);}],fatigue:[0,g=>{path(g,'#f0a058','M4 11 Q12 18 20 11 L20 13 Q12 21 4 13Z');for(const x of[7,12,17])line(g,'#f0a058',1.4,[[x,15],[x+(x-12)*.2,19.6]]);line(g,'#f0a058',1.7,[[9,4],[14,4],[9,8.6],[14,8.6]]);}],
intox:[0,g=>{path(g,'#e88838','M10 4 L14 4 L14 9 L19 18 Q18 21 12 21 Q6 21 5 18 L10 9Z');path(g,'#8c2c10','M8.4 14 L15.6 14 L17.4 18 Q12 20 6.6 18Z');}],morale_good:[1,g=>face(g,'#90d058',1)],morale_bad:[0,g=>face(g,'#f08040',-1)],
sanity_bad:[0,g=>{circ(g,'#e87848',11,10,6.8,6.2);rect(g,'#e87848',8,14,6,6);curve(g,'#3a0c10',1.5,'M11 11 Q13 9 14 11 Q13 14 9.6 13 Q7 10 10 7.4 Q14 6 16 9');}],
injury_head:[0,g=>body(g,'head')],injury_torso:[0,g=>body(g,'torso')],injury_arm:[0,g=>body(g,'arm')],injury_leg:[0,g=>body(g,'leg')]
};
SS.art.statusIcon=function(id){const k='t'+id;if(cache[k])return cache[k];
  id=({morale:'morale_bad',sanity:'sanity_bad',fatigued:'fatigue',intoxication:'intox'})[id]||id;let e=STT[id];if(!e&&/^injury/.test(id))e=STT[/head/.test(id)?'injury_head':/torso/.test(id)?'injury_torso':/arm/.test(id)?'injury_arm':'injury_leg'];
  if(!e)e=[/good|bless|buff/.test(id||''),g=>burst(g,12,12,8,4,/good|bless|buff/.test(id||'')?'#90d058':'#f08040',3)];
  const c=mk(24,24),g=c.getContext('2d'),A=e[0]?['#2c4020','#16200f','#6c9848']:['#4a1c14','#200c0a','#a84c2c'];
  g.fillStyle='#14110f';g.fillRect(1,0,22,24);g.fillRect(0,1,24,22);g.fillStyle=A[2];g.fillRect(1,1,22,22);g.fillStyle=A[1];g.fillRect(2,2,20,20);g.fillStyle=A[0];g.fillRect(2,2,20,10);g.fillRect(4,12,16,4);
  g.drawImage(pix(24,24,g=>{g.translate(12,12);g.scale(.86,.86);g.translate(-12,-12);e[1](g);},{outline:A[1]}),0,0);return cache[k]=c;};

/* ---------- ui ---------- */
const U='#cfc4e4',V='#8d82a8',D='#2a2733';
const UI={
inventory:g=>{path(g,V,'M5 10 Q5 5 12 5 Q19 5 19 10 L20 21 L4 21Z');arc(g,U,1.8,12,5,2.6,Math.PI,TAU);path(g,U,'M5 9 Q5 5 12 5 Q19 5 19 9 L18 13 L6 13Z');rect(g,D,10.4,11,3.2,4);rect(g,U,7,16,10,3.4);},
character:g=>{circ(g,U,12,7.4,4.2);path(g,V,'M3.6 21 Q4 13 12 13 Q20 13 20.4 21Z');path(g,U,'M9 13.4 L12 18 L15 13.4Z');},
skills:g=>{burst(g,12,12,9.6,4,V,3);burst(g,12,12,6,4,U,2.4);circ(g,D,12,12,1.4);},
journal:g=>{poly(g,V,[[4,4],[17,3],[20,19],[7,21]]);poly(g,U,[[4,4],[16,3],[18.4,17.6],[6,19]]);line(g,D,1.2,[[8,8],[14.4,7.4]]);line(g,D,1.2,[[8.4,11.4],[15,10.8]]);line(g,D,1.2,[[9,14.8],[13,14.4]]);},
map:g=>{poly(g,U,[[3,6],[9,4],[15,6],[21,4],[21,18],[15,20],[9,18],[3,20]]);poly(g,V,[[9,4],[15,6],[15,20],[9,18]]);line(g,D,1.3,[[5,15],[9,11],[14,13]]);line(g,D,1.5,[[16,8],[19,11]]);line(g,D,1.5,[[19,8],[16,11]]);},
rest:g=>{poly(g,V,[[12,4],[22,20],[2,20]]);poly(g,U,[[12,4],[14,20],[2,20]]);poly(g,D,[[12,11],[15.6,20],[8.4,20]]);},
settings:g=>{for(let i=0;i<8;i++){const a=i*TAU/8;line(g,V,3.4,[[12,12],[12+Math.cos(a)*8,12+Math.sin(a)*8]]);}circ(g,U,12,12,6.2);circ(g,D,12,12,2.6);},
wait:g=>{poly(g,U,[[6,4],[18,4],[12,12]]);poly(g,V,[[12,12],[18,20],[6,20]]);rect(g,U,4.6,2.6,14.8,2.6);rect(g,U,4.6,19,14.8,2.6);},
search:g=>{line(g,V,3.4,[[14,14],[20,20]]);arc(g,U,2.6,10,10,5.6,0,TAU);},
close:g=>{line(g,U,3,[[6,6],[18,18]]);line(g,V,3,[[18,6],[6,18]]);},
coin:g=>{circ(g,V,12.6,12.6,8);circ(g,U,12,12,8);circ(g,V,12,12,5.6);rect(g,U,11,8.6,2.2,7);}
};
SS.art.uiIcon=function(n){const k='u'+n;return cache[k]||(cache[k]=pix(24,24,g=>(UI[n]||(g=>burst(g,12,12,8,4,U,4)))(g)));};
SS.art._pix=pix;SS.art._iconIds={items:Object.keys(IT),skills:Object.keys(SK),statuses:Object.keys(STT),ui:Object.keys(UI)};
})();
