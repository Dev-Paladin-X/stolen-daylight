(function(){ 'use strict';
const SS=window.SS=window.SS||{}; const A=SS.art=SS.art||{}; A.mon=A.mon||{};
// ---------- pixel painter ----------
const hx=c=>typeof c==='number'?c:parseInt(c.slice(1),16);
const mul=(c,f)=>{c=hx(c);const k=s=>Math.max(0,Math.min(255,Math.round(((c>>s)&255)*f+(f>1?(f-1)*22:0))));return (k(16)<<16)|(k(8)<<8)|k(0);};
const ramp=c=>Array.isArray(c)?c.map(hx):[mul(c,.62),hx(c),mul(c,1.28)];
const OUT=0x14110f;
class Px{
  constructor(w,h){this.w=w;this.h=h;this.b=new Int32Array(w*h).fill(-1);this.t=null;}
  set(x,y,c){x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=this.w||y>=this.h)return;(this.t||this.b)[y*this.w+x]=hx(c);}
  part(fn,o){const p=this.t;this.t=new Int32Array(this.w*this.h).fill(-1);fn();const t=this.t,w=this.w,h=this.h,b=this.b;this.t=p;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(t[i]>=0)continue;
      if((x&&t[i-1]>=0)||(x<w-1&&t[i+1]>=0)||(y&&t[i-w]>=0)||(y<h-1&&t[i+w]>=0))b[i]=b[i]<0||b[i]===OUT?OUT:(o===0?b[i]:mul(b[i],.45));}
    for(let i=0;i<t.length;i++)if(t[i]>=0)b[i]=t[i];return this;}
  ell(cx,cy,rx,ry,c){const r=ramp(c);for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++){const dx=(x-cx)/(rx+.2),dy=(y-cy)/(ry+.2);if(dx*dx+dy*dy>1)continue;
      const v=-dx*.55-dy*.75;this.set(x,y,v>.38?r[2]:v<-.32?r[0]:r[1]);}}
  poly(pts,c){const r=ramp(c);let y0=1e9,y1=-1e9,x0=1e9,x1=-1e9;for(const p of pts){y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);}
    for(let y=Math.round(y0);y<=y1;y++){const xs=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];const yy=y+.01;if((a[1]<=yy)!==(b[1]<=yy))xs.push(a[0]+(yy-a[1])*(b[0]-a[0])/(b[1]-a[1]));}
      xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2){const l=Math.round(xs[i]),e=Math.round(xs[i+1]);for(let x=l;x<=e;x++){const f=(x-l)/Math.max(1,e-l);this.set(x,y,f<.28?r[2]:f>.72?r[0]:r[1]);}}}}
  line(x0,y0,x1,y1,c,t){t=t||1;const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)*1.5));const r=ramp(c),o=(t-1)/2,px=Math.abs(x1-x0)<Math.abs(y1-y0);
    for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*i/n;for(let k=0;k<t;k++){const cc=t===1?r[1]:k===0?r[2]:k===t-1?r[0]:r[1];px?this.set(x-o+k,y,cc):this.set(x,y-o+k,cc);
      if(t>2)px?this.set(x-o+k,y+1,cc):this.set(x+1,y-o+k,cc);}}}
  dots(x,y,w,h,c,step,off){for(let j=0;j<h;j++)for(let i=0;i<w;i++){const X=Math.round(x+i),Y=Math.round(y+j),q=(this.t||this.b)[Y*this.w+X];if(q>=0&&q!==OUT&&(X+(Y&1?off||1:0))%step===0)this.set(X,Y,c?c:mul(q,.72));}}
  lie(){const q=new Px(this.h,this.w);for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++)q.b[(this.w-1-x)*q.w+y]=this.b[y*this.w+x];return q;}
  flip(){const q=new Px(this.w,this.h);for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++)q.b[(this.h-1-y)*q.w+x]=this.b[y*this.w+x];return q;}
  bounds(){let a=1e9,b=-1,c=1e9,d=-1;for(let i=0;i<this.b.length;i++)if(this.b[i]>=0){const x=i%this.w,y=(i/this.w)|0;a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y);}return [a,c,b,d];}
  canvas(o){o=o||{};const c=document.createElement('canvas');c.width=this.w;c.height=this.h;const g=c.getContext('2d'),im=g.createImageData(this.w,this.h),d=im.data;
    for(let i=0;i<this.b.length;i++){const v=this.b[i];if(v<0)continue;let r=v>>16,G=v>>8&255,b=v&255;if(o.dead){const m=(r+G+b)/3;r=(r*.6+m*.25);G=(G*.6+m*.25);b=(b*.6+m*.25);}
      const y=(i/this.w)|0;d[i*4]=r;d[i*4+1]=G;d[i*4+2]=b;d[i*4+3]=255*(o.alpha||1)*(o.fade?Math.max(0,Math.min(1,(this.h-y)/o.fade)):1);}
    g.putImageData(im,0,0);if(o.glow){g.globalCompositeOperation='destination-over';const [x,y,r,col]=o.glow,gr=g.createRadialGradient(x,y,1,x,y,r);gr.addColorStop(0,col);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,c.width,c.height);}
    return c;}
}
// corpse: laid sprite over a blood pool, centred on the tile
function corpse(p,o){o=o||{};const q=o.flip?p.flip():p.lie(),B=q.bounds(),bw=B[2]-B[0]+1,bh=B[3]-B[1]+1,w=(bw+12)&~1,h=bh+8,r=new Px(w,h);
  if(o.blood!==null){const bc=o.blood||'#4e1210';r.ell(w/2-2,h*.62,bw*.42,Math.min(9,bh*.38),[mul(bc,.75),bc,mul(bc,1.15)]);r.ell(w*.3,h*.72,bw*.2,4,[mul(bc,.75),bc,bc]);r.ell(w*.86,h*.6,3,1.5,bc);r.ell(w*.1,h*.85,2,1,bc);}
  for(let y=0;y<bh;y++)for(let x=0;x<bw;x++){const v=q.b[(y+B[1])*q.w+x+B[0]];if(v>=0)r.set(x+6,y+4,v);}
  return {c:r.canvas({dead:!o.keep,alpha:o.alpha}),ox:16-w/2,oy:Math.round(30-h+Math.max(0,(h-26)/4))};}
const fin=(p,cx,base,o)=>({c:p.canvas(o),ox:16-cx,oy:28-base});
A.px={Px,ramp,mul,corpse,fin,OUT};
// ---------- gear looks ----------
const CH={thermal_wrap:['robe','#5c5648','#7a4a3a'],weave_coat:['robe','#2f3a66','#46e6f5'],work_vest:['padded','#7a6438','#4a3c24'],street_jacket:['leather','#4a2c44','#ff4aaa'],courier_rig:['studded','#3a4a46','#c8a24a'],
 ballistic_vest:['chain','#4a5464','#2c3240'],trooper_plate:['scale','#aab2c0','#3a4256'],exo_plate:['plate','#7c8698','#ffb640'],halo_suit:['plate','#e4e8f0','#46e6f5']};
const HD={hood:['hood','#33363f'],soft_cap:['cap','#4a4456'],visor_helm:['helm','#4c5668','#46e6f5'],trooper_helm:['great','#c4ccd8','#ff5a4a'],optic_band:['band','#2a2e3a','#ff4aaa'],halo_helm:['great','#f0f4fa','#46e6f5'],gold_helm:['great','#d8a83c','#fff0c0'],bird_mask:['bird','#2a2a34','#ffb640'],saint_hood:['hood','#5a2c1e'],crown:['crown','#d8a83c'],hardhat:['cap','#d8a63c']};
const CL={poncho:'#5a5240',magpie_coat:'#22242e'};
const FT={worn_boots:'#4a4238',street_boots:'#2c2c36',mag_boots:'#6a7486',spring_boots:'#3a7a86'};
const HN={grip_gloves:'#2e2e38',servo_gloves:'#8a94a6'};
const W={scrap_blade:['sword',14,'#8f7a68'],duty_blade:['sword',14,'#b8c2ce'],mono_blade:['sword',18,'#c8d8e4',2,'#46505f'],hook_blade:['scim',15,'#b4bcc8'],duelling_edge:['sword',17,'#d8e0ea',1],heat_blade:['sword',18,'#ff8a3a',2,'#4a4048'],ember_edge:['sword',20,'#ffc04a',3,'#5a2a20'],great_cleaver:['sword',24,'#a8b2c0',4,'#4a5060'],
 knife:['sword',8,'#c0c8d2'],ghost_knife:['sword',10,'#8af0ff',1],pipe:['mace',14,'#8a7a70',1.6],stun_baton:['baton',15,'#46e6f5'],impact_hammer:['ham',15,'#8a94a6',3],spike_mace:['star',15,'#949cac',3],sunbeam:['mace',16,'#ffe08a',3],pile_maul:['ham',22,'#7a8496',5],
 shock_pike:['spear',28,'#7ae8ff'],signal_rod:['orb',24,'#ff4aaa'],mirror_rod:['orb',25,'#dfe8f4'],orison_rod:['orb',28,'#7ab0ff'],furnace_rod:['orb',28,'#ff8a3a'],
 holdout:['gun',6,'#4a5060'],service_pistol:['gun',8,'#5a6272'],hand_cannon:['gun',10,'#8a94a6',3],last_word:['gun',11,'#d8b04a',3],scrap_smg:['gun',11,'#6e5c50',2,1],viper_smg:['gun',12,'#3e5a4e',2,1],carbine:['gun',18,'#4a5264',3,2],longshot:['gun',24,'#5c5a4e',2,3],rail_rifle:['gun',24,'#56607a',3,3,'#7ab0ff'],daybreaker:['gun',25,'#e4e0d0',3,3,'#ffd860'],scattergun:['gun',17,'#6a4a38',3,2],breacher:['gun',19,'#4c4a56',4,2],burner:['gun',18,'#8a4a2a',4,2,'#ff8a2a'],claw:['none',0]};
const LONG=/^(carbine|longshot|rail_rifle|daybreaker|scattergun|breacher|burner)$/;
function weapon(p,id,x,y,atk,s){const w=W[id];if(!w||w[0]==='none')return;const k=w[0],L=w[1]*s,col=w[2];let a=atk?-.12:-1.22;const pole=k==='spear'||k==='staff'||k==='orb';
  if(pole&&!atk)a=-1.5;const cx=Math.cos(a),sy=Math.sin(a),at=(d,o)=>[x+cx*d-sy*(o||0),y+sy*d+cx*(o||0)];const wood='#3a404e';
  p.part(()=>{
   if(k==='sword'||k==='scim'){const e=at(L),b=at(3);p.line(...at(-3),...at(1),'#23252e',2);p.line(...b,...e,col,w[3]||2);
     if(k==='scim'){p.line(...at(L*.55,-1),...at(L,-2.5),col,2);}
     const g=w[4]||'#5a6272';p.line(...at(2,-2.5),...at(2,2.5),g,L>20?2:1);p.set(...at(-4),g);}
   else if(pole){p.line(...at(-L*.38),...at(L*.6),wood,2);if(k==='spear'){p.line(...at(L*.6),...at(L*.6+6),col,3);p.line(...at(L*.6+6),...at(L*.6+9),'#d4dade',1);}
     if(k==='orb'){const q=at(L*.6+2);p.ell(q[0],q[1],2.8,2.8,col);p.set(q[0]-1,q[1]-1,'#ffffff');}
     if(k==='staff'){p.line(...at(L*.52),...at(L*.6),'#8f8a78',2);}}
   else if(k==='gun'){ // held low, brought level to fire
     const t=w[3]||2,big=w[4]||0,b=atk?0:big>1?-.62:.55,c2=Math.cos(b),s2=Math.sin(b),g=(d,o)=>[x+c2*d-s2*(o||0),y-1+s2*d+c2*(o||0)],bk=big>1?-7:big?-3:0;
     p.line(...g(bk),...g(L*.55),col,t+1);p.line(...g(L*.5),...g(L),mul(col,.8),big>2?1:2);p.line(...g(1,1),...g(0,4),mul(col,.55),2);if(big)p.line(...g(L*.32,1),...g(L*.28,big>1?5:6),mul(col,.45),2);
     if(big>1)p.line(...g(bk-2,0),...g(bk-2,3),mul(col,.7),3);if(big>2){p.line(...g(1,-3),...g(7,-3),'#22252e',2);p.set(...g(7,-3),0x7ae8ff);}
     p.line(...g(2,-1),...g(L*.5,-1),w[5]||mul(col,1.45),1);
     if(atk){const m=g(L+2),fc=w[5]?[w[5],w[5],'#ffffff']:['#ff8a2a','#ffd060','#fff6d0'];p.ell(m[0],m[1],3,2,fc);p.set(m[0]+4,m[1],fc[1]);p.set(m[0]+1,m[1]-3,fc[1]);p.set(m[0]+1,m[1]+3,fc[1]);}}
   else if(k==='baton'){p.line(...at(-3),...at(5),'#23252e',3);p.line(...at(5),...at(L),col,2);p.set(...at(L+1),'#ffffff');p.set(...at(L*.7,2),col);}
   else{p.line(...at(-4),...at(L),wood,2);const r=(w[3]||3),q=at(L-2);
     if(k==='mace'){p.ell(q[0],q[1],r,r,col);p.set(...at(L+r-1),mul(col,1.4));}
     if(k==='star'){p.ell(q[0],q[1],r,r,col);for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]])p.set(q[0]+u*(r+1),q[1]+v*(r+1),'#d0d5da');}
     if(k==='ham'){p.line(...at(L-2,-r-1),...at(L-2,r+1),col,r>4?6:4);}
     if(k==='pick'){p.line(...at(L-3,-7),...at(L,0),col,2);p.line(...at(L,0),...at(L-3,7),col,2);}
     if(k==='axe'||k==='axe2'){p.poly([at(L-1,1),at(L+2,r+1),at(L-r-2,r+1),at(L-5,1)],col);p.line(...at(L+2,r+1),...at(L-r-2,r+1),'#d5dbe0',1);
       if(k==='axe2'){p.poly([at(L-1,-1),at(L+2,-r-1),at(L-r-2,-r-1),at(L-5,-1)],col);}}
   }});
}
// ---------- humanoid ----------
const RC={human:{},tuned:{tw:-1},deepborn:{leg:-4,tw:2,s:.95,ears:'n'},roofkin:{leg:-3,tw:-1,s:.82,ears:'n'},synth:{},child:{leg:-4,tw:-2,s:.74,ears:'n'},big:{tw:3,leg:0,s:1.25,ears:'n'}};
A.humanoid=function(L,eq,frame){
  const R=Object.assign({},RC[L.race||'human'],L.build||{}),s=(R.s||1),W0=Math.round(52*s)+(frame===2?44:frame===3?20:6)&~1,H0=Math.round(56*s)+8,p=new Px(W0,H0),cx=W0/2,base=H0-4;
  const atk=frame===2,br=frame===1?1:0,ln=atk?2:0,leg=(11+(R.leg||0))*s,tw=(6+(R.tw||0)*.6-(L.fem?.9:0))*s;
  const hip=base-leg,sh=hip-12*s+br,hy=sh-6*s,hcx=cx+1+ln,hr=7.6*(L.head||(L.race==='child'?1.14:1))*(s>1?s*.88:s>.9?1:.93);
  const skin=L.skin||'#c39a78',sk=ramp(skin),bone=L.bone;
  const ch=eq.chest&&CH[eq.chest]||(eq.chest?CH.street_jacket:null),kind=ch?ch[0]:'cloth',cc=(L.tint&&L.tint.chest)||(ch?ch[1]:L.bare?skin:L.shirt||'#77684f'),tr=(L.tint&&L.tint.trim)||(ch?ch[2]:'#40301f');
  const pants=L.pants||'#2c2f3c',boot=eq.feet?(FT[eq.feet]||'#2c2c36'):L.barefoot?skin:'#23242c',cloak=eq.back?((L.tint&&L.tint.back)||CL[eq.back]||CL.poncho):null;
  const robe=kind==='robe'||L.dress,slv=kind==='chain'||kind==='scale'||kind==='plate'?cc:L.bare?skin:(kind==='leather'||kind==='studded'||kind==='padded')?(L.shirt||'#8a7b60'):cc,glove=eq.hands?(HN[eq.hands]||'#2e2e38'):skin;
  const bx=cx+ln*.6;
  // cloak behind
  if(cloak)p.part(()=>{p.poly([[bx-tw+1,sh],[bx+tw-2,sh],[bx+tw,hip+6*s],[bx-tw-4*s,hip+7*s]],cloak);p.line(bx-tw-1,sh+5,bx-tw-3*s,hip+5*s,mul(cloak,.6));});
  if(L.wings)for(const d of [-1,1])p.part(()=>p.poly([[bx+d*2,sh],[bx+d*18*s,sh-8*s],[bx+d*20*s,sh+6*s],[bx+d*12*s,sh+12*s],[bx+d*3,hip]],mul(L.wings,d<0?1:.75)));
  // legs
  const lx=3.1*s+(R.tw>1?1:0),lw=Math.max(3,Math.round(4*s));
  if(!robe){for(const d of [-1,1]){const fx=bx+d*lx+(atk?d*2:0);p.part(()=>{p.line(bx+d*lx*.8,hip-1,fx,base-3,bone?skin:kind==='plate'?cc:pants,bone?2:lw);});
     p.part(()=>{p.ell(fx+1,base-1.6,lw*.75,2*s,boot);if(eq.feet&&!bone)p.line(fx,base-5*s,fx,base-3,boot,lw);});}}
  else p.part(()=>{p.ell(bx-2,base-1,3,1.5,boot);p.ell(bx+4,base-1,3,1.5,boot);});
  // off arm
  const oax=bx-tw-.5,oay=hip-1*s+br,aw=Math.max(3,Math.round((R.tw>1?4:3.4)*s));
  const two=eq.main&&(LONG.test(eq.main)||/great|maul|pike|_rod/.test(eq.main))&&!eq.off;
  if(!(two&&atk))p.part(()=>{p.line(oax+1,sh+3*s,oax-1,oay-2,bone?skin:slv,bone?2:aw);p.ell(oax-1,oay,1.7*s,1.7*s,glove);});
  // torso
  p.part(()=>{
    if(bone){p.line(bx,sh+1,bx,hip,skin,2);for(let i=0;i<4;i++)p.line(bx-tw+2+(i>2?2:0),sh+2+i*2.4*s,bx+tw-2-(i>2?2:0),sh+2+i*2.4*s,skin,1);p.line(bx-3,hip,bx+3,hip,skin,2);if(!ch&&!L.rags)return;if(!ch){p.line(bx-4,hip+1,bx+4,hip+1,'#4a4032',3);return;}}
    p.poly([[bx-tw+1.5,sh],[bx+tw-1.5,sh],[bx+tw,sh+3*s],...(L.fem?[[bx+tw-2*s,hip-4*s]]:[]),[bx+tw-(L.fem?0:1)+(R.tw>1?1:0),hip+1],[bx-tw+(L.fem?0:1)-(R.tw>1?1:0),hip+1],...(L.fem?[[bx-tw+2*s,hip-4*s]]:[]),[bx-tw,sh+3*s]],cc);
    if(robe)p.poly([[bx-tw+1,hip-2],[bx+tw-1,hip-2],[bx+tw+2.5*s,base-2],[bx-tw-2.5*s,base-2]],cc);
  });
  const x0=bx-tw,yy=sh,ww=tw*2+1,hh=hip-sh+1;
  if(ch||!bone){
    if(kind==='chain')p.dots(x0,yy+1,ww,hh,null,2,1);
    if(kind==='scale')for(let j=1;j<hh;j+=3)for(let i=0;i<ww;i++){const q=p.b[Math.round(yy+j)*p.w+Math.round(x0+i)];if(q>=0&&q!==OUT)p.set(x0+i,yy+j+((i+(j%2))%3===0?1:0),mul(q,.68));}
    if(kind==='padded')for(let i=2;i<ww-1;i+=3)p.line(x0+i,yy+2,x0+i,hip-1,mul(cc,.65));
    if(kind==='studded')for(let j=2;j<hh-3;j+=3)for(let i=2;i<ww-2;i+=3)p.set(x0+i,yy+j,tr);
    if(kind==='leather'){p.line(bx+1,sh+1,bx+1,hip-3,mul(cc,.55));p.line(x0+2,sh+1,bx+tw-3,hip-3,tr);}
    if(kind==='plate'){p.line(bx+1,sh+2,bx+1,hip-3,mul(cc,1.35));p.line(x0+2,hip-4,bx+tw-2,hip-4,mul(cc,.55));p.set(bx-2,sh+3,0xe6edf2);}
    if(robe){p.line(bx+2,sh+1,bx+2,base-3,tr);p.line(x0-1,base-3,bx+tw+1,base-3,tr);p.line(bx-3,hip+2,bx-4,base-4,mul(cc,.55));}
    if(kind==='cloth'&&!L.bare){p.line(bx+1,sh+1,bx+1,sh+5,mul(cc,.6));if(L.apron){p.poly([[bx-2,sh+4],[bx+4,sh+4],[bx+5,hip+5],[bx-3,hip+5]],L.apron);}}
    if(L.bare&&!ch){p.line(bx-2,sh+5*s,bx+3,sh+5*s,mul(skin,.7));p.line(bx+1,sh+6*s,bx+1,hip-3,mul(skin,.75));p.line(bx-tw+2,hip,bx+tw-2,hip,pants,3);}
    if(L.apron||!bone){p.line(x0+1,hip-1,bx+tw-1,hip-1,eq.waist?'#5a6272':'#1c1e26',2);p.set(bx+1,hip-1,'#8a94a6');}
    if(L.fur){p.part(()=>{for(let i=-tw;i<=tw;i+=2)p.line(bx+i,sh,bx+i+(i<0?-1:1),sh+3*s,L.fur,2);},0);}
    if(kind==='plate'||kind==='scale')for(const d of [-1,1])p.part(()=>p.ell(bx+d*(tw-.5),sh+2.5*s,2.8*s,2.6*s,kind==='plate'?cc:tr));
    if(eq.amulet)p.set(bx+2,sh+3,'#ffe08a');if(kind==='leather')p.line(bx-tw+1,hip-2,bx+tw-1,hip-2,tr,1);if(kind==='plate'&&tr!=='#5a4a34'){p.line(bx-1,sh+4,bx+3,sh+4,tr,1);p.set(bx+1,sh+3,tr);}if(eq.chest==='trooper_plate')p.line(bx-2,sh+4,bx+3,sh+4,L.badge||'#ff5a4a',1);if(L.core)p.part(()=>p.ell(bx+1,sh+5*s,2.2,2.2,L.core),0);
  }
  if(cloak)p.part(()=>{p.line(bx-tw+1,sh+.5,bx+tw-1,sh+.5,cloak,3);p.line(bx-tw,sh+2,bx-tw-1,hip+2,cloak,2);p.set(bx+3,sh+1,'#8a94a6');});
  // head
  const hd=eq.head?HD[eq.head]||HD.soft_cap:null,hk=hd&&hd[0],hc=hd&&((L.tint&&L.tint.head)||hd[1]);
  const hair=L.hair,H=hair&&ramp(hair);
  if(hair&&L.long)p.part(()=>{p.ell(hcx-5.5,hy+3.5,hr*.55,hr*1.05,hair);if(L.fem)p.ell(hcx-5.5,hy+8*s,hr*.5,hr*.95,hair);});
  const ear=R.ears;
  p.part(()=>{p.ell(hcx,hy,hr,hr*.95,skin);if(L.jaw)p.ell(hcx+2,hy+hr*.6,hr*.7,hr*.5,skin);});
  // face
  const ex=hcx+1,ey=Math.round(hy+1);
  if(bone){for(const e of [ex-1,ex+4]){p.set(e,ey,OUT);p.set(e+1,ey,OUT);p.set(e,ey+1,OUT);p.set(e+1,ey+1,OUT);p.set(e,ey,L.eye||0x2a1a14);}p.set(ex+2.6,ey+3,OUT);for(let i=-1;i<6;i+=2)p.set(ex+i,ey+5,OUT);p.line(ex-2,ey+4,ex+5,ey+4,mul(skin,.7));}
  else{const e2=Math.round(3+hr*.18);for(const e of [ex-1,ex-1+e2]){p.set(e,ey,OUT);p.set(e,ey+1,OUT);p.set(e+1,ey,L.eye||0xd8d4c8);p.set(e+1,ey+1,L.eye?OUT:0x4a3a30);p.set(e,ey-2,L.hair?mul(L.hair,.7):sk[0]);p.set(e+1,ey-2,L.hair?mul(L.hair,.7):sk[0]);}
    p.set(ex+2,ey+2,sk[0]);p.set(ex+2,ey+1,sk[2]);p.line(ex+(L.fem?.6:0),ey+4,ex+(L.fem?2.4:3),ey+4,L.fem?'#b8485e':mul(skin,.5));if(L.fem){p.set(ex-2,ey-1,OUT);p.set(ex-1,ey-1,OUT);p.set(ex-1+e2,ey-1,OUT);p.set(ex+e2,ey-1,OUT);p.set(ex+1+e2,ey-1,OUT);}
    if(L.fangs){p.ell(ex+3,ey+2,1.5,1.2,sk);p.set(ex,ey+5,0xe8e0c4);p.set(ex+4,ey+5,0xe8e0c4);p.set(ex,ey+4,0xe8e0c4);}
    if(!ear)p.part(()=>p.ell(hcx-hr*.55,hy+1.5,1.2,1.6,skin),1);
    if(L.wound){p.line(hcx-4,hy-4,hcx-1,hy-1,'#6b1f1a',2);p.set(ex+4,ey+4,'#5a1512');}
    if(L.race==='synth'||L.seam){p.line(ex-3,ey+2,ex-3,ey+6,mul(skin,.6));p.line(hcx-hr*.6,hy-2,hcx-hr*.3,hy-4,mul(skin,.65));p.set(hcx-hr*.55,hy+1,L.led||0x46e6f5);}
    if(L.blind){p.line(ex-3,ey,ex+5,ey,'#3b3440',2);}}
  if(L.race==='tuned'){p.set(ex-2,ey+3,0x46e6f5);p.set(ex-3,ey+4,0x46e6f5);p.set(ex-1,ey+3,0x46e6f5);}
  if(L.beard)p.part(()=>{const b=L.beard===true?hair:L.beard,l=(L.beardLen||4)*s;p.poly([[hcx-hr*.5,hy+4],[hcx+hr*.8,hy+5],[hcx+hr*.6,hy+5+l*.6],[hcx+3,hy+5+l],[hcx-1,hy+5+l*.6]],b);p.line(hcx-hr*.55,hy+2,hcx-hr*.4,hy+5,b,2);if(l>1.5)p.line(ex,ey+3,ex+4,ey+3,mul(b,1.15));p.line(hcx+2,hy+6,hcx+3,hy+4+l,mul(b,.7));},0);
  if(hair&&hk!=='great'&&hk!=='helm'&&!(hk==='hood'))p.part(()=>{const r=hr+.6;for(let y=-r;y<=2;y++)for(let x=-r;x<=r;x++){if(x*x+y*y>r*r)continue;const lim=(L.bald?-99:x<-1?3:-hr*.42+((Math.round(x)&1)?1:0));if(y<lim&&(x<-hr*.35||y<-hr*.36)){const v=-x*.5-y*.7;p.set(hcx+x,hy+y,H[v>hr*.62?2:v<hr*.2?0:1]);}}
     if(L.curly&&!L.bald)for(const [u,v] of [[-.95,-.15],[-.85,-.65],[-.4,-1],[.15,-1.05],[.65,-.8],[-1,.35]])p.ell(hcx+hr*u,hy+hr*v,1.9,1.8,(u*10|0)%2?hair:mul(hair,1.18)); // curls
     if(L.bun)p.ell(hcx-hr*.6,hy-hr*.9,2.6,2.4,hair);if(L.mohawk)p.poly([[hcx-5,hy-hr+2],[hcx-3,hy-hr-4],[hcx+4,hy-hr-3],[hcx+4,hy-hr+2]],hair);},0);
  if(hk==='hood')p.part(()=>{const r=hr+1.4;for(let y=-r-1;y<=r;y++)for(let x=-r-1;x<=r;x++){if((x*x+y*y)>r*r)continue;const ix=(x-2.2)/(hr*.8),iy=(y-1.6)/(hr*.78);if(ix*ix+iy*iy<1)continue;const v=-x*.5-y*.75,q=ramp(hc);p.set(hcx+x,hy+y,v>hr*.55?q[2]:v<-hr*.05?q[0]:q[1]);}p.poly([[hcx-hr-1,hy-3],[hcx-hr-4,hy+1],[hcx-hr+1,hy+4]],hc);});
  if(hk==='cap')p.part(()=>{p.poly([[hcx-hr-.5,hy+2],[hcx-hr,hy-3],[hcx-4,hy-hr-1],[hcx+4,hy-hr-1],[hcx+hr,hy-3],[hcx+hr,hy-2],[hcx-2,hy-2],[hcx-3,hy+3]],hc);p.line(hcx-hr+1,hy-3,hcx+hr-1,hy-3,mul(hc,.6));});
  if(hk==='helm')p.part(()=>{p.ell(hcx,hy-3,hr+.8,hr*.72,hc);p.poly([[hcx-hr-.6,hy-2],[hcx-2.5,hy-2],[hcx-3,hy+4],[hcx-hr+1,hy+4]],hc);p.line(hcx-hr,hy-2,hcx+hr,hy-2,mul(hc,.6));p.line(ex+2,hy-3,ex+2,hy+2,mul(hc,1.1));p.line(hcx,hy-hr-1,hcx+1,hy-4,mul(hc,1.4));p.line(ex-3,ey,ex+6,ey,hd[2],2);p.set(ex+4,ey-1,0xffffff);});
  if(hk==='great')p.part(()=>{p.poly([[hcx-hr+1.5,hy-hr-.5],[hcx+hr-2,hy-hr-.5],[hcx+hr+.8,hy-hr+4],[hcx+hr-.5,hy+hr-1],[hcx+hr-4,hy+hr+.5],[hcx-hr+1,hy+hr],[hcx-hr-.6,hy-hr+4]],hc);p.line(hcx-4,ey,hcx+hr,ey,'#0e1016',4);p.line(hcx-3,ey,hcx+hr-.5,ey,hd[2],2);p.set(hcx+hr-3,ey-1,0xffffff);p.line(hcx-hr*.4,hy-hr,hcx-hr*.4,hy-3,mul(hc,.7));p.line(hcx,ey+5,hcx+4,ey+5,mul(hc,.45));if(L.halo)p.line(hcx-hr+1,hy-hr-2,hcx+hr-2,hy-hr-2,L.halo,1);});
  if(hk==='band'||L.visor&&hk!=='helm')p.part(()=>{const vc=hk==='band'?hd[2]:L.visor;p.line(ex-3,ey,ex+6,ey,vc,2);p.set(ex+4,ey-1,0xffffff);p.line(hcx-hr+1,ey,ex-4,ey,'#23252e',2);});
  if(hk==='bird')p.part(()=>{p.ell(hcx,hy-2,hr+.6,hr*.85,hc);p.poly([[hcx+2,hy-1],[hcx+hr+8*s,hy+4*s],[hcx+2,hy+5*s]],'#c8a24a');p.ell(ex+2,ey-1,1.8,1.8,hd[2]);p.poly([[hcx-5,hy-hr],[hcx-9,hy-hr-6],[hcx,hy-hr-1]],hc);});
  if(hk==='crown')p.part(()=>{p.line(hcx-hr+1,hy-hr*.7,hcx+hr-1,hy-hr*.7,hc,3);for(let i=-5;i<=5;i+=3)p.line(hcx+i*s,hy-hr*.7-4,hcx+i*s,hy-hr*.7,hc,1);p.set(hcx+2,hy-hr*.7,'#b03030');});
  if(L.mask)p.part(()=>p.poly([[hcx-4,ey+2],[hcx+hr,ey+2],[hcx+hr-3,hy+hr],[hcx-1,hy+hr]],L.mask),0);
  // shield
  if(eq.off&&/shield/.test(eq.off)){const hl=/hardlight/.test(eq.off),bal=/ballistic/.test(eq.off),sx=bx-tw*.75+(atk?1:0),sy=hip-4*s+br,c1=hl?'#46e6f5':bal?'#5a6478':'#8ab0c0';p.part(()=>{p.poly([[sx-5*s,sy-9*s],[sx+5*s,sy-9*s],[sx+6*s,sy-6*s],[sx+6*s,sy+7*s],[sx-6*s,sy+7*s],[sx-6*s,sy-6*s]],c1);p.line(sx-4*s,sy-5*s,sx+4*s,sy-5*s,hl?'#e8ffff':'#1c2430',2);if(hl){p.line(sx,sy-3*s,sx,sy+5*s,'#e8ffff');}else p.line(sx-4*s,sy+4*s,sx+4*s,sy+4*s,L.badge||'#d8a63c');});}
  // main arm + weapon
  const ax=bx+tw-.5,hxx=atk?ax+7*s:ax+2.5*s,hyy=atk?sh+5*s:hip-2.5*s+br;
  weapon(p,eq.main,hxx,hyy,atk,s>1?s*.95:s);
  if(L.magic&&atk)p.part(()=>{p.ell(hxx+3,hyy,3,3,L.magic);p.set(hxx+2,hyy-1,'#ffffff');});
  if(two&&atk)p.part(()=>p.line(oax+2,sh+3*s,hxx-4,hyy+1,bone?skin:slv,bone?2:aw));
  p.part(()=>{p.line(ax-.5,sh+3*s,hxx-1,hyy-1,bone?skin:L.arm?'#8a94a6':slv,bone?2:aw);if(L.arm){p.set(ax,sh+5*s,0x46e6f5);}p.ell(hxx,hyy,1.8*s,1.8*s,L.arm&&!eq.hands?'#6a7486':glove);if(L.claws){p.set(hxx+2*s,hyy+1,0xe0d8c0);p.set(hxx+2*s,hyy-1,0xe0d8c0);}});
  if(frame===3)return corpse(p,{blood:bone||L.noblood?null:L.blood||(L.race==='synth'||L.seam?'#1f3a5a':undefined),alpha:L.alpha});
  return fin(p,cx,base,{alpha:L.alpha,fade:L.fade,glow:L.glow?[cx,hy+10,24*s,L.glow]:null});
};
// ---------- looks ----------
const N=A.looks=Object.assign(A.looks||{},{
 vanguard:{skin:'#c08a62',hair:'#1f1a18',shirt:'#3c4a72',pants:'#2c2f3c'},mender:{race:'deepborn',skin:'#8a5c40',hair:'#b9b4a6',bun:1,shirt:'#3f6a62'},weaver:{race:'tuned',skin:'#d8b8a0',hair:'#ff5aaa',long:1,shirt:'#33335c',magic:'#46e6f5'},
 ghost:{race:'roofkin',skin:'#b98a64',hair:'#4fe0ff',shirt:'#2a2c38',pants:'#1e2028',visor:'#ffb640'},marksman:{race:'synth',skin:'#c8d4e4',hair:'#e8e4f0',long:1,shirt:'#5a3040'},
 miss_amber:{race:'synth',skin:'#d8c4b0',hair:'#a5602c',bun:1,dress:1,shirt:'#b8923c'},wick:{race:'child',seam:1,led:0xffc85a,skin:'#e0d0c4',hair:'#6a4a34',shirt:'#c86a3a'},kid_a:{race:'child',seam:1,skin:'#c8d4e4',hair:'#4fe0ff',shirt:'#5a6aa0'},kid_b:{race:'child',seam:1,skin:'#d8b8a0',hair:'#ff8ac0',long:1,dress:1,shirt:'#5aa088'},kid_c:{race:'child',seam:1,skin:'#a88068',hair:'#1f1a18',shirt:'#e4e8f0'},crow_kid:{race:'child',skin:'#b98a64',hair:'#4a3322',shirt:'#3a3a44',gear:{back:'magpie_coat'}},
 kestrel:{skin:'#8a5c40',hair:'#8c8e98',build:{tw:1},shirt:'#4a5a6a',arm:1,gear:{chest:'street_jacket',feet:'street_boots'},tint:{chest:'#5a4a32',trim:'#ffb640'}},bao:{skin:'#d0a078',hair:'#4a4448',bun:1,shirt:'#a03448',apron:'#e0d4c0',build:{tw:2}},mateo:{skin:'#b98a64',hair:'#d0ccc4',beard:'#d0ccc4',beardLen:3,shirt:'#5a5248',gear:{head:'soft_cap'}},
 osei:{skin:'#5c3a28',hair:'#1a1614',shirt:'#c8d8dc',dress:1,arm:1,visor:'#5cffa0'},grist:{race:'deepborn',skin:'#a87450',hair:'#a5542c',beard:true,beardLen:7,bare:1,apron:'#3a3038',arm:1,gear:{main:'impact_hammer',hands:'grip_gloves'}},loop:{race:'tuned',skin:'#c49a76',hair:'#5cffa0',long:1,shirt:'#3a2c5a',gear:{head:'optic_band'}},
 pell:{skin:'#d0a078',hair:'#7a5030',long:1,shirt:'#6a4a5a'},dot:{race:'roofkin',skin:'#8a5c40',hair:'#ff5aaa',curly:1,shirt:'#4a6a7a',gear:{head:'optic_band'}},old_man:{skin:'#c49a76',hair:'#c8c4bc',bald:1,beard:'#c8c4bc',beardLen:2,shirt:'#3a4a68',gear:{head:'soft_cap'}},dockhand:{skin:'#8a5c40',hair:'#1f1a18',beard:true,beardLen:2,shirt:'#5a6248',build:{tw:2},gear:{head:'hardhat',chest:'work_vest'}},seamstress:{skin:'#c49a76',hair:'#a5542c',bun:1,dress:1,shirt:'#7a4a6a'},clerk:{skin:'#d8b8a0',hair:'#2a2430',shirt:'#c8ccd8',pants:'#3a3f50',visor:'#46e6f5'},
 sable:{skin:'#6a4430',hair:'#a86aff',long:1,shirt:'#3a3a48',gear:{chest:'courier_rig',main:'carbine',feet:'street_boots'}},vale:{skin:'#d8c0b0',hair:'#a8a4a0',bun:1,shirt:'#5a6a62',dress:1,visor:undefined},
 trooper:{badge:'#46a0f5',shirt:'#3a4256',gear:{chest:'trooper_plate',head:'trooper_helm',main:'carbine',feet:'mag_boots',hands:'grip_gloves'}},dace:{skin:'#b98a64',hair:'#4a4448',beard:true,beardLen:1,badge:'#ffb640',shirt:'#3a4256',gear:{chest:'trooper_plate',main:'stun_baton',off:'riot_shield',feet:'mag_boots',head:'soft_cap'}}
});
const SK=['#c39a78','#d0a888','#a87b58','#6a4430'],HR=['#3a2c28','#1f1a20','#ff5aaa','#4fe0ff','#b9b4a6'],ST=['#46304f','#2f4a5a','#5a4a3a','#3a3f50','#6a3a44'];
function look(id){if(N[id])return N[id];let h=7;for(const c of String(id))h=(h*31+c.charCodeAt(0))>>>0;return N[id]={skin:SK[h%4],hair:HR[(h>>3)%5],shirt:ST[(h>>6)%5],long:(h>>9)&1,beard:(h>>9)&1?null:(h>>10)&1?true:null,beardLen:3};}
const cache=new Map();
const SL=['main','off','head','chest','hands','feet','back','waist','amulet'];
// a player's own look replaces the class's completely
const own=l=>Object.assign({race:undefined,beard:undefined,beardLen:0,long:0,bun:0,bald:0,curly:0,fem:0},l);
A.actor=function(actor,frame){frame=frame|0;if(actor.dead)frame=3;const id=actor.sprite||actor.id||actor.classId||'vanguard',eq={},ks=[];
  const pl=actor.kind==='player',m=!pl&&(A.mon[id]||(!N[id]&&A.mon[actor.id])),L=m?null:Object.assign({},look(pl?(N[id]?id:actor.classId||'vanguard'):id),pl&&actor.look?own(actor.look):null);
  if(L&&L.gear&&!pl)Object.assign(eq,L.gear);
  if(actor.equip)for(const s of SL){const it=actor.equip[s];if(it)eq[s]=it.id||it;}
  for(const s of SL)ks.push(eq[s]||'');const key=id+'|'+(pl&&actor.look?JSON.stringify(actor.look):'')+'|'+(m?'':ks.join(','))+'|'+frame;let r=cache.get(key);if(r)return r;
  r=m?m(actor,frame):A.humanoid(L,eq,frame);cache.set(key,r);return r;};
})();
