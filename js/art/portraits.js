/* portraits.js - parametric grim painterly pixel portraits, 96x112 */
(function(){ 'use strict';
const SS=window.SS=window.SS||{}; SS.art=SS.art||{};
const W=96,H=112,TAU=Math.PI*2,cache={};
function mk(){const c=document.createElement('canvas');c.width=W;c.height=H;return c;}
function rng(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return()=>{h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489909);h^=h>>>16;return (h>>>0)/4294967296;};}
function sh(c,k){const n=parseInt(c.slice(1),16),f=v=>Math.max(0,Math.min(255,Math.round(v*k)));return '#'+((1<<24)|(f(n>>16)<<16)|(f((n>>8)&255)<<8)|f(n&255)).toString(16).slice(1);}
const SKIN={pale:'#d0b0a0',fair:'#c09070',tan:'#a87450',dark:'#74482e',steel:'#b0bccc'};
const F={
vanguard:{skin:'fair',hair:'#1f1a18',style:'short',beard:'stubble',armor:'plate',cloth:'#3c4a72',scar:1,brow:1,bg:'#1c3450'},mender:{race:'deepborn',skin:'dark',fem:1,hair:'#b9b4a6',style:'bun',cloth:'#3f6a62',age:2,mood:1,bg:'#1c4038'},weaver:{fem:0,skin:'pale',hair:'#ff5aaa',style:'long',cloth:'#33335c',jewel:'#46e6f5',mark:'#46e6f5',bg:'#40204a'},ghost:{race:'roofkin',skin:'tan',hair:'#4fe0ff',style:'curly',hood:'#2a2c38',cloth:'#22242e',visor:'#ffb640',mood:1,bg:'#2c2a44'},marksman:{synth:1,fem:1,skin:'steel',hair:'#e8e4f0',style:'long',cloth:'#5a3040',brow:1,bg:'#2a3450'},
miss_amber:{synth:1,fem:1,skin:'fair',hair:'#a5602c',style:'bun',cloth:'#b8923c',mood:1,bg:'#5a3a1c'},wick:{synth:1,kid:1,skin:'pale',hair:'#6a4a34',style:'short',cloth:'#c86a3a',bg:'#5a4020'},kid_a:{synth:1,kid:1,skin:'steel',hair:'#4fe0ff',style:'short',cloth:'#5a6aa0'},kid_b:{synth:1,kid:1,fem:1,skin:'fair',hair:'#ff8ac0',style:'curly',cloth:'#5aa088',mood:1},kid_c:{synth:1,kid:1,skin:'tan',hair:'#1f1a18',style:'short',cloth:'#c8ccd4',mood:1},crow_kid:{kid:1,skin:'tan',hair:'#4a3322',style:'curly',cloth:'#33333c',mood:1},
kestrel:{fem:1,skin:'dark',hair:'#8c8e98',style:'short',cloth:'#5a4a32',armor:'leather',scar:1,age:2,wide:1.1,bg:'#4a3420'},bao:{fem:1,skin:'fair',hair:'#4a4448',style:'bun',cloth:'#a03448',apron:'#d8ccb8',mood:1,age:2,wide:1.14,bg:'#5a2c1c'},mateo:{skin:'tan',hair:'#d0ccc4',style:'balding',beard:'full',cloth:'#5a5248',age:3,mood:-1,sad:1},osei:{skin:'dark',hair:'#1a1614',style:'short',cloth:'#c8d8dc',age:1,visor:'#5cffa0',bg:'#1c4438'},grist:{race:'deepborn',skin:'tan',hair:'#a5542c',style:'bald',beard:'long',cloth:'#4a4650',apron:'#3a3038',scar:1,bg:'#5c2c14'},loop:{fem:1,skin:'fair',hair:'#5cffa0',style:'long',cloth:'#3a2c5a',visor:'#ff4aaa',mark:'#46e6f5',bg:'#3a1c50'},
pell:{fem:1,skin:'fair',hair:'#7a5030',style:'long',cloth:'#6a4a5a',mood:1},dot:{race:'roofkin',kid:1,fem:1,skin:'dark',hair:'#ff5aaa',style:'curly',cloth:'#4a6a7a',visor:'#ff4aaa'},old_man:{skin:'fair',hair:'#c8c4bc',style:'balding',beard:'stache',cloth:'#3a4a68',age:3},dockhand:{skin:'dark',hair:'#1f1a18',style:'short',beard:'full',cloth:'#7a6438',age:1},seamstress:{fem:1,skin:'fair',hair:'#a5542c',style:'bun',cloth:'#7a4a6a',age:1},clerk:{skin:'pale',hair:'#2a2430',style:'short',cloth:'#c8ccd8',visor:'#46e6f5',mood:-1},
sable:{fem:1,skin:'dark',hair:'#a86aff',style:'long',cloth:'#3a4a46',armor:'leather',mood:1,bg:'#34204a'},vale:{fem:1,skin:'pale',hair:'#a8a4a0',style:'bun',cloth:'#5a6a62',age:3,sad:1,mood:-1,bg:'#4a4020'},
dace:{skin:'tan',hair:'#4a4448',style:'short',beard:'stubble',cloth:'#3a4256',armor:'plate',age:2,brow:1,bg:'#24344a'},trooper:{skin:'fair',helm:'#c4ccd8',cloth:'#3a4256',armor:'plate',visor:'#ff5a4a',bg:'#24344a'},
jackdaw:{skin:'pale',hair:'#2a2420',style:'long',beard:'stache',cloth:'#5a3a5a',armor:'leather',mood:1,bg:'#2c2438'},jackdaw_mate:{skin:'tan',hood:'#2a2a34',style:'short',cloth:'#3a3440',visor:'#ffb640'},saint_gate:{skin:'tan',hood:'#5a2c1e',style:'bald',cloth:'#5a3424',wide:1.14,tattoo:'#1c1412',bg:'#5c2410'},josephine:{fem:1,skin:'tan',hair:'#d8d4cc',style:'long',cloth:'#7a2a1c',crown:1,age:3,brow:1,bg:'#6a2c10'},
rook:{fem:1,skin:'fair',hair:'#e8e8f0',style:'bun',cloth:'#2a2c44',armor:'plate',age:2,brow:1,jewel:'#ffc04a',bg:'#5a4a20'},aureate:{helm:'#d8a83c',skin:'tan',cloth:'#4a4458',armor:'plate',visor:'#fff0c0',bg:'#5a4a20'}
};
F.sable_npc=F.sable; const ROBOT={tally:'tally',tally_npc:'tally',orison:'orison',orison_npc:'orison',mirror_voice:'meridian'};
F.queue=F.dockhand; F.old_tram=F.old_man; F.local=F.seamstress;
function paint(id){
  const R=rng(id);let f=F[id];if(ROBOT[id])return robot(ROBOT[id]);
  if(!f){const fem=R()<.45,P=a=>a[(R()*a.length)|0];f={fem,skin:P(['fair','pale','tan','dark']),hair:P(['#4a3428','#1f1a20','#ff5aaa','#4fe0ff','#b9b4a6']),style:P(fem?['long','bun','curly']:['short','balding','curly','bald']),beard:fem?null:P([null,'stubble','full','stache']),cloth:P(['#46304f','#2f4a5a','#5a4a3a','#3a3f50']),age:(R()*4)|0,mood:P([-1,0,1])};}
  const c=mk(),g=c.getContext('2d',{willReadFrequently:true});g.lineCap='round';g.lineJoin='round';
  const P=(s,col)=>{g.fillStyle=col;g.fill(new Path2D(s));},L=(s,col,w)=>{g.strokeStyle=col;g.lineWidth=w||1;g.stroke(new Path2D(s));},E=(x,y,a,b,col,r)=>{g.fillStyle=col;g.beginPath();g.ellipse(x,y,a,b||a,r||0,0,TAU);g.fill();};
  const lay=(s,col)=>{const gr=g.createLinearGradient(22,20,78,70);gr.addColorStop(0,sh(col,1.22));gr.addColorStop(.42,col);gr.addColorStop(.72,sh(col,.58));gr.addColorStop(1,sh(col,.3));P(s,gr);};
  // backdrop
  const bg=f.bg||'#26304a',gr=g.createRadialGradient(30,36,6,46,54,80);gr.addColorStop(0,sh(bg,1.45));gr.addColorStop(.5,sh(bg,.75));gr.addColorStop(1,'#0c0a0a');g.fillStyle=gr;g.fillRect(0,0,W,H);
  for(let i=0;i<46;i++){g.globalAlpha=.1;g.fillStyle=R()<.5?'#000000':sh(bg,2);const x=R()*W,y=R()*H;g.save();g.translate(x,y);g.rotate(-.7+R()*.5);g.fillRect(-9,-2,18+R()*12,2+R()*4);g.restore();}g.globalAlpha=1;
  const race=f.race||'human';
  {g.save();g.translate(47,50);g.scale(1.14,1.14);g.translate(-46,-50);person();g.restore();}
  finish();return c;

  function person(){
    const gob=false,bug=false,dw=race==='deepborn',elf=false,half=race==='roofkin';
    const sk=f.skinc||SKIN[f.skin||(dw?'tan':'fair')],age=f.age||0,mood=f.mood||0;
    const wd=(f.wide||1)*(dw?1.16:bug?1.22:gob?1.12:elf?.92:1)*(f.fem?.92:1),cy=(f.kid||half?58:gob?60:dw?56:52),hw=20*wd,hh=(f.kid?23:dw?25:gob?21:bug?27:27),x=46;
    const top=cy-hh,ch=cy+hh,l=x-hw,r=x+hw,dk=sh(sk,.42),md=sh(sk,.68),hi=sh(sk,1.28);
    const hc=f.hair||'#2c2018',cl=f.cloth;
    // back hair / hood back
    if(f.hood)lay(`M${x} ${top-15} Q${l-17} ${top-8} ${l-14} ${cy+10} L${l-20} 112 L${r+22} 112 L${r+14} ${cy+10} Q${r+17} ${top-8} ${x} ${top-15}Z`,f.hood);
    else if(f.style==='long')lay(`M${x} ${top-7} Q${l-10} ${top-3} ${l-7} ${cy+10} Q${l-12} ${cy+36} ${l-6} ${ch+14} L${r+8} ${ch+14} Q${r+12} ${cy+30} ${r+7} ${cy+6} Q${r+9} ${top-3} ${x} ${top-7}Z`,sh(hc,.7));
    else if(f.style==='bun'){E(x+10,top-6,9,8,sh(hc,.75));E(x+7,top-8,4,3,hc);}
    // ears
    if(gob){lay(`M${l+3} ${cy-6} L${l-24} ${cy-18} Q${l-14} ${cy+8} ${l+4} ${cy+8}Z`,sk);P(`M${l+1} ${cy-3} L${l-16} ${cy-13} Q${l-9} ${cy+3} ${l+2} ${cy+4}Z`,'#7a4a3c');P(`M${r-3} ${cy-6} L${r+24} ${cy-16} Q${r+14} ${cy+8} ${r-4} ${cy+8}Z`,dk);}
    else if(bug){E(l-1,cy-14,8,10,sk,-.5);E(l-1,cy-13,4,6,'#4a2a20',-.5);E(r+1,cy-14,8,10,dk,.5);}
    // shoulders + neck
    const sw=(f.fem?34:40)*Math.min(1.15,wd)*(f.kid||half||gob?.84:1),sy=ch+7;
    P(`M${x-9*wd} ${cy+10} L${x+9*wd} ${cy+10} L${x+11*wd} ${sy+10} L${x-11*wd} ${sy+10}Z`,md);P(`M${x-8} ${ch-4} L${x+11} ${ch-6} L${x+11*wd} ${sy+10} L${x} ${sy+10}Z`,dk);
    lay(`M${x-10*wd} ${sy} Q${x-sw*.8} ${sy+3} ${x-sw} ${sy+18} L${x-sw-4} 113 L${x+sw+4} 113 L${x+sw} ${sy+18} Q${x+sw*.8} ${sy+3} ${x+10*wd} ${sy} L${x} ${sy+13}Z`,bug&&!f.crown?sk:cl);
    for(let i=0;i<9;i++){const q=x-sw+i*sw/4.2;L(`M${q} ${sy+16+R()*4} Q${q+2} ${sy+26} ${q-2+R()*6} 112`,sh(cl,i%2?.5:1.3),1.2);}
    L(`M${x-10*wd} ${sy} L${x} ${sy+13} L${x+10*wd} ${sy}`,sh(cl,1.5),2);
    if(f.apron)lay(`M${x-15} ${sy+12} L${x+15} ${sy+12} L${x+19} 113 L${x-19} 113Z`,f.apron);
    if(f.armor==='chain')for(let yy=sy+13;yy<112;yy+=3.4)for(let xx=x-sw+4;xx<x+sw-2;xx+=4)L(`M${xx} ${yy} q1.8 2.2 3.4 0`,sh('#8a929a',xx>x+4?.55:1),1.1);
    if(f.armor==='plate'){lay(`M${x-sw-4} 113 Q${x-sw-6} ${sy+4} ${x-sw*.55} ${sy+3} Q${x-sw*.3} ${sy+14} ${x-sw*.36} 113Z`,'#98a2ac');P(`M${x+sw+4} 113 Q${x+sw+6} ${sy+4} ${x+sw*.55} ${sy+3} Q${x+sw*.3} ${sy+14} ${x+sw*.36} 113Z`,'#4a525c');L(`M${x-sw} ${sy+14} Q${x-sw*.7} ${sy+7} ${x-sw*.45} ${sy+13}`,'#d8e0e8',1.6);L(`M${x-12} ${sy+1} L${x} ${sy+12} L${x+12} ${sy+1}`,'#98a2ac',4);}
    if(f.armor==='leather'){L(`M${x-sw+6} ${sy+9} L${x+12} 112`,'#4a2c1a',6);L(`M${x-sw+6} ${sy+8} L${x+12} 111`,'#8a5c36',1.6);E(x-sw*.35,sy+21,3,3,'#a8a08c');}
    if(bug)for(let i=0;i<60;i++){const q=x-sw+R()*sw*2,y=sy+6+R()*34;L(`M${q} ${y} l${-2+R()*4} 6`,sh(sk,q>x+4?.4:R()<.4?1.3:.65),1.3);}
    if(bug&&!f.crown)L(`M${x-sw+4} ${sy+8} L${x+20} 112`,'#2e1c14',7);
    if(f.jewel){L(`M${x-9} ${sy+4} L${x} ${sy+20} L${x+9} ${sy+4}`,'#a88438',1.4);E(x,sy+21,3.6,3.6,'#8c6420');E(x,sy+21,2.2,2.2,f.jewel);}
    // human/elf ears
    if(elf){lay(`M${l+2} ${cy-3} L${l-10} ${cy-17} Q${l-6} ${cy+4} ${l+3} ${cy+8}Z`,sk);P(`M${r-2} ${cy-3} L${r+9} ${cy-17} Q${r+6} ${cy+4} ${r-3} ${cy+8}Z`,dk);}else if(!gob&&!bug){E(l,cy+2,3.6,6,md);E(r,cy+2,3.4,6,dk);}
    // head
    const jw=f.fem||elf?.52:gob?.4:.7;
    const head=`M${x} ${top} Q${l-1} ${top} ${l} ${cy-4} Q${l} ${cy+hh*.5} ${x-hw*jw} ${ch-5} Q${x} ${ch+4} ${x+hw*jw} ${ch-5} Q${r} ${cy+hh*.5} ${r} ${cy-4} Q${r+1} ${top} ${x} ${top}Z`;
    lay(head,sk);g.save();g.clip(new Path2D(head));
    g.globalAlpha=.5;P(`M${x+hw*.5} ${top} Q${x+hw*.35} ${cy} ${x+hw*.2} ${ch+4} L${r+4} ${ch+4} L${r+4} ${top}Z`,dk);
    P(`M${l} ${cy+6} Q${l+hw*.35} ${cy+10} ${x-hw*.42} ${ch} L${l-3} ${ch}Z`,md);g.globalAlpha=.35;E(x-hw*.45,cy+5,5*wd,3.4,f.fem||f.kid||half?'#d87058':hi);E(x-5,top+hh*.42,9,5,hi);g.globalAlpha=1;
    // eyes
    const ey=cy-1,ex=8.4*wd,big=f.kid?1.25:gob?1.3:f.fem?1.1:.95;
    for(const k of[-1,1]){const px=x+k*ex;g.globalAlpha=.62;E(px,ey-.4,6.2*wd,4.6,dk);g.globalAlpha=1;
      E(px,ey,3.9*big,2.2*big,f.glow?'#1c0c10':gob||bug?'#e0c040':k<0?'#dcd4c0':'#a09888');E(px-.5,ey,1.7*big,2*big,f.glow||(gob||bug?'#801c10':elf?'#3c7a68':'#3c2c20'));if(!f.glow)E(px-.4,ey,.8,1,'#0c0808');E(px-1.4,ey-1,.7,.7,'#ffffff');
      L(`M${px-4.4*big} ${ey-.4} Q${px} ${ey-3.6*big} ${px+4.4*big} ${ey-.2}`,'#1c100c',1.5);
      const a=f.sad?-2.4:f.brow?2.6:mood<0?-1.2:.4,by=ey-6.4;L(`M${px-k*4.6} ${by+a} Q${px} ${by-1.6} ${px+k*5.6} ${by-a*.4}`,f.ghost?'#8cb0b8':gob||bug?dk:sh(f.style==='bald'?'#4a3828':hc,.62),f.fem?1.5:2.6);
      if(age>1){L(`M${px-3} ${ey+4.6} Q${px} ${ey+6} ${px+4} ${ey+4.2}`,md,1);L(`M${px+k*6} ${ey} l${k*3} ${-1.4}`,md,1);L(`M${px+k*6} ${ey+2} l${k*3} 1`,md,1);}}
    if(f.glow){g.globalAlpha=.28;E(x-ex,ey,6,5,f.glow);E(x+ex,ey,6,5,f.glow);g.globalAlpha=1;}
    if(age>1)for(let i=0;i<age;i++)L(`M${x-9} ${top+10+i*3} Q${x-1} ${top+8.6+i*3} ${x+8} ${top+10.4+i*3}`,md,1);
    // nose
    const ny=cy+(gob?9:9.5),nw=(dw?5.4:gob?4:bug?7:f.fem?2.8:3.8);
    if(bug){E(x,ny-1,nw+3,7,sh(sk,1.12));E(x,ny-4,nw-1,3.6,'#2a1814');E(x-2,ny-5,1.6,1,'#6a4c44');}
    else{P(`M${x-1} ${cy-3} Q${x+1} ${cy+4} ${x+nw} ${ny} Q${x+1} ${ny+3} ${x-1} ${ny}Z`,dk);P(`M${x-1.6} ${cy-3} Q${x-2} ${cy+4} ${x-nw} ${ny-.4} Q${x-1} ${ny+2} ${x+.8} ${ny}Z`,hi);if(gob)P(`M${x-4} ${cy+2} L${x-7} ${ny+4} L${x+4} ${ny+2}Z`,sk);E(x-nw*.5,ny+1.2,1.1,.8,'#2a1410');E(x+nw*.55,ny+1.2,1.1,.8,'#1c0c0a');}
    // mouth
    const my=cy+hh*.64+(bug?3:0),mw=gob?10:bug?11:f.fem?5:6.6*wd,mq=mood>0?2.6:mood<0||f.brow?-2:0;
    if(gob||bug){P(`M${x-mw} ${my-1} Q${x} ${my+3-mq} ${x+mw} ${my-1} Q${x} ${my+7} ${x-mw} ${my-1}Z`,'#280c0c');for(let i=0;i<5;i++)P(`M${x-mw+3+i*mw*.36} ${my+.6} l2.4 0 l-1.2 3.4z`,'#e0d4a4');if(bug){P(`M${x-8} ${my+4} l3 0 l-1.8 -7.5z`,'#e8dcb4');P(`M${x+5} ${my+4} l3 0 l-1.2 -7.5z`,'#b8a880');}}
    else{if(f.fem)P(`M${x-mw} ${my} Q${x-2} ${my-2.6} ${x} ${my-1.4} Q${x+2} ${my-2.6} ${x+mw} ${my} Q${x} ${my+4.4} ${x-mw} ${my}Z`,f.ghost?'#5c8088':'#8c3c38');L(`M${x-mw} ${my-mq*.4} Q${x} ${my+mq} ${x+mw} ${my-mq*.4}`,'#34140f',1.6);L(`M${x-3} ${my+4.4} L${x+3} ${my+4.4}`,md,1.3);}
    if(age>0){L(`M${x-nw-2} ${ny} Q${x-nw-5} ${ny+4} ${x-mw-2} ${my+1}`,md,1);L(`M${x+nw+2} ${ny} Q${x+nw+5} ${ny+4} ${x+mw+2} ${my+1}`,dk,1);}
    if(f.scar){L(`M${x-ex-5} ${ey-11} L${x-ex+3} ${ey+10}`,sh(sk,.6),2.2);L(`M${x-ex-5.6} ${ey-11} L${x-ex+2.4} ${ey+10}`,'#d89880',1);}
    if(f.tattoo){g.globalAlpha=.7;L(`M${x} ${top+2} L${x} ${top+15} M${x-8} ${top+5} Q${x} ${top+15} ${x+8} ${top+5}`,f.tattoo,1.8);L(`M${x-ex-3} ${ey+5} l1 9 M${x+ex+3} ${ey+5} l-1 9`,f.tattoo,1.7);g.globalAlpha=1;}
    if(f.synth){L(`M${x-ex} ${ey+5} L${x-ex} ${cy+hh*.62} L${x-ex+5} ${ch-3} M${x+ex} ${ey+5} L${x+ex} ${cy+hh*.62} L${x+ex-5} ${ch-3}`,sh(sk,.55),1.2);L(`M${x-4} ${top+8} L${x+4} ${top+8}`,sh(sk,.6),1);E(l+4,cy-9,2.4,2.4,'#103038');E(l+4,cy-9,1.4,1.4,f.kid?'#ffc85a':'#46e6f5');}
    if(f.mark){L(`M${x-ex-4} ${ey+7} l5 3 l4 -1 M${x+ex+4} ${ey+7} l-5 3 l-4 -1`,f.mark,1.4);}
    if(f.beard==='stubble'){g.globalAlpha=.55;for(let i=0;i<130;i++){const a=x-hw+R()*hw*2,b=cy+hh*.35+R()*hh*.7;if(Math.abs(a-x)<mw&&Math.abs(b-my)<2)continue;g.fillStyle=sh(hc,.6);g.fillRect(a|0,b|0,1,1);}g.globalAlpha=1;}
    if(gob||bug)for(let i=0;i<(bug?70:22);i++){const a=x-hw+R()*hw*2,b=top+R()*hh*2;if(Math.abs(b-ey)<6||Math.abs(a-x)<11&&b>cy)continue;if(bug)L(`M${a} ${b} l${(a-x)*.12} 4.5`,sh(sk,R()<.4?1.3:.55),1.1);else E(a,b,1.1,.9,md);}
    g.restore();
    const strands=(n,fn,col)=>{for(let i=0;i<n;i++){const t=i/(n-1);L(fn(t,R()),sh(col,(t>.62?.48:t<.35?1.35:1)*(.8+R()*.45)),1.3);}};
    // beards
    if(f.beard==='full'||f.beard==='long'){const len=f.beard==='long'?(dw?30:26):8;
      lay(`M${l} ${cy+3} Q${l+4} ${cy+10} ${x-mw-2} ${my-4} Q${x} ${my-8} ${x+mw+2} ${my-4} Q${r-4} ${cy+10} ${r} ${cy+3} Q${r+3} ${ch} ${x+hw*.5} ${ch+len*.7} Q${x} ${ch+len*1.25} ${x-hw*.5} ${ch+len*.7} Q${l-3} ${ch} ${l} ${cy+3}Z`,hc);
      P(`M${x-mw*.8} ${my-.6} Q${x} ${my-2.6} ${x+mw*.8} ${my-.6} Q${x} ${my+3} ${x-mw*.8} ${my-.6}Z`,'#30140f');
      strands(26,(t,q)=>{const a=l+2+t*(hw*2-4);return `M${a} ${my+3+q*3-Math.abs(t-.5)*14} Q${a+(x-a)*.1} ${ch+2} ${x+(a-x)*.6} ${ch+len*(1-Math.abs(t-.5))*.95}`;},hc);
      L(`M${x} ${my-4} Q${x-8} ${my-5} ${x-mw-5} ${my+3}`,sh(hc,1.25),2.6);L(`M${x} ${my-4} Q${x+8} ${my-5} ${x+mw+5} ${my+3}`,sh(hc,.7),2.6);
      if(dw){for(const k of[-1,1]){L(`M${x+k*7} ${ch+4} L${x+k*6} ${ch+22}`,sh(hc,k<0?1.15:.6),4.5);E(x+k*6,ch+18,3,2,'#c89c44');}}}
    if(f.beard==='stache'||f.beard==='chops'){L(`M${x} ${my-4} Q${x-7} ${my-6} ${x-mw-4} ${my+1}`,sh(hc,1.15),3.6);L(`M${x} ${my-4} Q${x+7} ${my-6} ${x+mw+4} ${my+1}`,sh(hc,.65),3.6);if(f.beard==='chops'){lay(`M${l-1} ${cy-6} L${l+5} ${cy-2} L${l+9} ${ch-7} Q${l-1} ${ch-6} ${l-1} ${cy-6}Z`,hc);P(`M${r+1} ${cy-6} L${r-5} ${cy-2} L${r-9} ${ch-7} Q${r+1} ${ch-6} ${r+1} ${cy-6}Z`,sh(hc,.45));}}
    // hair
    const st=f.style;
    if(st==='short'||st==='bun'){lay(`M${l-2} ${cy-3} Q${l-5} ${top-7} ${x} ${top-7} Q${r+5} ${top-7} ${r+2} ${cy-3} L${r-2} ${cy-8} Q${r-3} ${top+9} ${x+5} ${top+7} Q${x-8} ${top+5} ${l+4} ${top+13} L${l+1} ${cy-6}Z`,hc);strands(20,(t,q)=>{const a=l-1+t*(hw*2+2);return `M${x+(a-x)*.35} ${top-6+q*2} Q${a} ${top-3} ${a} ${top+7+Math.abs(t-.5)*13}`;},hc);}
    if(st==='long'){lay(`M${x-2} ${top-6} Q${l-7} ${top-5} ${l-6} ${cy+4} Q${l-8} ${ch-4} ${l-3} ${ch+12} L${l+5} ${ch+8} Q${l} ${cy+8} ${l+3} ${cy-8} Q${x-10} ${top+7} ${x-2} ${top+4} Q${x+10} ${top+7} ${r-3} ${cy-8} Q${r} ${cy+8} ${r-4} ${ch+8} L${r+5} ${ch+12} Q${r+8} ${ch-4} ${r+6} ${cy+4} Q${r+7} ${top-5} ${x-2} ${top-6}Z`,hc);
      strands(9,(t)=>`M${x-3-t*2} ${top-5} Q${l-7+t*8} ${top+1} ${l-5+t*7} ${cy+2} Q${l-7+t*7} ${ch-6} ${l-3+t*7} ${ch+9}`,hc);for(let i=0;i<8;i++)L(`M${x+i*.6} ${top-5} Q${r+6-i} ${top+1} ${r+5-i*.9} ${cy+2} Q${r+6-i} ${ch-6} ${r+3-i} ${ch+9}`,sh(hc,i%2?.4:.65),1.3);}
    if(st==='curly')for(let i=0;i<46;i++){const a=Math.PI*(1.02+R()*.96),q=.93+R()*.28,cx=x+Math.cos(a)*(hw+2)*q,yy=cy-6+Math.sin(a)*(hh-2)*q;E(cx,yy,4.4,4,sh(hc,cx>x+8?.5:.85+R()*.3));L(`M${cx-2} ${yy} q2 -3 4 0`,sh(hc,cx>x+8?.7:1.4),1);}
    if(st==='balding'){lay(`M${l-2} ${cy+4} Q${l-6} ${cy-14} ${l+3} ${top+8} L${l+4} ${cy-6}Z`,hc);P(`M${r+2} ${cy+4} Q${r+6} ${cy-14} ${r-3} ${top+8} L${r-4} ${cy-6}Z`,sh(hc,.5));L(`M${x-8} ${top+2} Q${x} ${top-3} ${x+9} ${top+2}`,sh(hc,.8),1.2);}
    if(st==='bald'||st==='balding'){g.globalAlpha=.4;E(x-6,top+6,6,3,'#fff0dc',-.3);g.globalAlpha=1;}
    if(f.hood){const o=`M${x} ${top-15} Q${l-17} ${top-8} ${l-13} ${cy+12} Q${l-10} ${ch+4} ${x-8} ${sy+16} L${x-4} ${sy+9} Q${l-3} ${ch-4} ${l-1} ${cy} Q${l} ${top+1} ${x} ${top-1} Q${r} ${top+1} ${r+1} ${cy} Q${r+3} ${ch-4} ${x+4} ${sy+9} L${x+8} ${sy+16} Q${r+10} ${ch+4} ${r+13} ${cy+12} Q${r+17} ${top-8} ${x} ${top-15}Z`;
      g.globalAlpha=.5;P(`M${l} ${cy-6} Q${l} ${top} ${x} ${top-1} Q${r} ${top} ${r} ${cy-6} Q${r-4} ${top+13} ${x} ${top+12} Q${l+4} ${top+13} ${l} ${cy-6}Z`,'#0c0808');g.globalAlpha=1;
      if(f.beard==='long'){g.save();g.beginPath();g.rect(0,0,W,ch-4);g.clip();}lay(o,f.hood);L(`M${l-7} ${cy+8} Q${l-10} ${top-3} ${x-3} ${top-10}`,sh(f.hood,1.4),1.6);L(`M${r+7} ${cy+8} Q${r+9} ${top-2} ${x+6} ${top-9}`,sh(f.hood,.4),1.8);L(`M${l-1} ${cy} Q${l} ${top+1} ${x} ${top-1} Q${r} ${top+1} ${r+1} ${cy}`,sh(f.hood,.4),1.8);if(f.beard==='long')g.restore();}
    if(f.helm){lay(`M${l-4} ${cy-4} Q${l-6} ${top-10} ${x} ${top-11} Q${r+6} ${top-10} ${r+4} ${cy-4} L${r+4} ${cy+12} L${r-3} ${cy+8} L${r-3} ${cy-7} L${x+2.4} ${cy-8} L${x+2} ${cy+5} L${x-2} ${cy+5} L${x-2.4} ${cy-8} L${l+3} ${cy-7} L${l+3} ${cy+8} L${l-4} ${cy+12}Z`,f.helm);L(`M${l-3} ${cy-8} L${r+3} ${cy-8}`,sh(f.helm,.5),2);L(`M${l+4} ${top+6} Q${x-10} ${top-6} ${x-3} ${top-7}`,'#dce4ea',1.8);}
    if(f.visor){const vy=cy-1;P(`M${l-2} ${vy-5} L${r+2} ${vy-5} L${r+1} ${vy+4} L${x+4} ${vy+6} L${x} ${vy+4} L${x-4} ${vy+6} L${l-1} ${vy+4}Z`,'#14161f');g.globalAlpha=.85;P(`M${l+1} ${vy-3} L${r-1} ${vy-3} L${r-2} ${vy+2} L${x+4} ${vy+4} L${x} ${vy+2} L${x-4} ${vy+4} L${l+2} ${vy+2}Z`,f.visor);g.globalAlpha=1;L(`M${l+4} ${vy-2} L${x-3} ${vy-2}`,'#ffffff',1.6);}
    if(f.crown){P(`M${l+1} ${top+7} L${l-2} ${top-10} L${l+9} ${top-2} L${x-6} ${top-14} L${x+2} ${top-3} L${x+13} ${top-13} L${r-6} ${top-1} L${r+3} ${top-9} L${r-1} ${top+7} Q${x} ${top+1} ${l+1} ${top+7}Z`,'#8c6828');L(`M${l+1} ${top+6} Q${x} ${top} ${r-1} ${top+6}`,'#d8ac4a',2);E(x-1,top+1,2.6,2.6,'#b82c28');}
  }
  function robot(k){const c=mk(),g=c.getContext('2d'),col={tally:'#5a4a1c',orison:'#1c2c5a',meridian:'#5a4a1c'}[k],gr=g.createRadialGradient(48,50,6,48,56,80);gr.addColorStop(0,sh(col,1.5));gr.addColorStop(1,'#0a0b10');g.fillStyle=gr;g.fillRect(0,0,W,H);
    const s=SS.art.mon[k]({id:k},0).c,q=k==='tally'?3.4:k==='orison'?1.7:1.1;g.imageSmoothingEnabled=false;g.drawImage(s,48-s.width*q/2+(k==='tally'?8:0),k==='tally'?-8:k==='orison'?2:8,s.width*q,s.height*q);g.strokeStyle='#14110f';g.lineWidth=2;g.strokeRect(1,1,W-2,H-2);return c;}
  function finish(){const im=g.getImageData(0,0,W,H),d=im.data;for(let y=0;y<H;y++)for(let xx=0;xx<W;xx++){const p=(y*W+xx)*4,v=1-.62*Math.pow(Math.hypot((xx-42)/66,(y-48)/76),2.6),n=(R()-.5)*9+((xx+y)%2?2.5:-2.5);
      const lu=d[p]*.3+d[p+1]*.59+d[p+2]*.11;
      for(let j=0;j<3;j++){let q=(d[p+j]*.9+lu*.1)*Math.max(.12,v)*(j===2?1.05:j===0?1:.98)+n;d[p+j]=Math.max(6,Math.min(255,Math.round(q/7)*7));}d[p+3]=255;}
    g.putImageData(im,0,0);g.strokeStyle='#14110f';g.lineWidth=2;g.strokeRect(1,1,W-2,H-2);}
}
SS.art.portrait=function(id){id=String(id||'unknown');return cache[id]||(cache[id]=paint(id));};
SS.art._portraitIds=Object.keys(F);
})();
