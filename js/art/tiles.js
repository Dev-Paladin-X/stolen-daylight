(function(){ 'use strict';
const SS=window.SS=window.SS||{}; SS.art=SS.art||{};
const T=32;
// ---------- helpers ----------
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
const R=new Float32Array(65536);
(function(){let s=987654321;for(let i=0;i<65536;i++){s^=s<<13;s^=s>>>17;s^=s<<5;R[i]=(s>>>0)/4294967296;}})();
const H=(x,y,s)=>R[(((x+s*37)&255)|(((y+s*91)&255)<<8))];
function N(x,y,s){const xi=Math.floor(x),yi=Math.floor(y);let fx=x-xi,fy=y-yi;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
  const a=H(xi,yi,s),b=H(xi+1,yi,s),c=H(xi,yi+1,s),d=H(xi+1,yi+1,s);return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy;}
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const hex=h=>[parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)];
const ramp=s=>s.split(' ').map(hex);
const pick=(r,v)=>r[clamp(Math.floor(v*r.length),0,r.length-1)];
const mul=(c,m)=>[c[0]*m,c[1]*m,c[2]*m];
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const isWall=t=>!!t&&t.charCodeAt(0)===119&&t.charCodeAt(1)===95; // "w_"
const at=(m,x,y)=>(!m||!m.t||x<0||y<0||x>=m.w||y>=m.h)?null:m.t[y*m.w+x];
const solid=t=>t==null||t==='void'||isWall(t);
function Img(w,h){this.w=w;this.h=h;this.d=new Uint8ClampedArray(w*h*4);}
Img.prototype.p=function(x,y,c,a){if(x<0||y<0||x>=this.w||y>=this.h)return;const i=(y*this.w+x)*4,d=this.d;
  if(a===undefined||a>=1){d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=255;}
  else{const o=d[i+3]/255;if(o===0){d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=a*255;}
    else{d[i]+=(c[0]-d[i])*a;d[i+1]+=(c[1]-d[i+1])*a;d[i+2]+=(c[2]-d[i+2])*a;d[i+3]=Math.max(d[i+3],a*255);}}};
Img.prototype.m=function(x,y,k){if(x<0||y<0||x>=this.w||y>=this.h)return;const i=(y*this.w+x)*4,d=this.d;d[i]*=k;d[i+1]*=k;d[i+2]*=k;};
Img.prototype.r=function(x,y,w,h,c,a){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)this.p(i,j,c,a);};
Img.prototype.done=function(){const q=this.d;for(let i=0;i<q.length;i+=4){const l=q[i]*.3+q[i+1]*.55+q[i+2]*.15;q[i]+=(l-q[i])*.2;q[i+1]+=(l-q[i+1])*.2;q[i+2]+=(l-q[i+2])*.2;}const c=mk(this.w,this.h),g=c.getContext('2d'),im=g.createImageData(this.w,this.h);im.data.set(this.d);g.putImageData(im,0,0);return c;};
const BLK=hex('#14110f');
// ---------- floor palettes ----------
const P={
 grass:ramp('#1d2f2a #233a32 #2a463a #325443 #3b624c #487357'),
 dirt:ramp('#2b2624 #332d2a #3b3430 #443b36 #4d433c #574c44'),
 mud:ramp('#1d1c1d #242223 #2b2829 #332f2e #3b3634'),
 ash:ramp('#29292d #323136 #3b3a3f #454348 #504d50 #5b5757'),
 rubble:ramp('#26272b #2f3035 #383a3f #42444a'),
 water:ramp('#091a22 #0c232d #102d37 #153841 #1c444b'),
 shallow:ramp('#17303a #1d3b44 #24474e #2d5358 #386164'),
 asphalt:ramp('#1b1d24 #1f222a #242730 #292d36 #2f333d'),
 paving:ramp('#30333c #363a44 #3d414c #454954'),
 concrete:ramp('#383a40 #3f4147 #46484f #4e5057 #56585f'),
 plate:ramp('#2b3038 #313741 #38404a #414954'),
 tiles:ramp('#3b4049 #434953 #4b525d #555c68'),
 wood:ramp('#33261f #3d2d25 #48362b #534033 #5e4a3b'),
 carpet:ramp('#3a1830 #431c38 #4d2140'),
 slag:ramp('#4a130a #8a240c #c8420f #f0761a #ffb040'),
 cwall:ramp('#1d1f25 #2a2d35 #3a3e48 #4b505c #5c6270')
};
const SOFT={grass:1,dirt:1,mud:1,ash:1,rubble:1,water:1,shallow:1,asphalt:1,slag:1};
// voronoi cobbles: returns [edge distance, id hash, dx, dy]
const V=[0,0,0,0];
function vor(x,y,s,sz,sy){const gx=Math.floor(x/sz),gy=Math.floor(y/sy);let a=1e9,b=1e9;
  for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const cx=gx+i,cy=gy+j,px=(cx+.2+.6*H(cx,cy,s))*sz+((cy&1)?sz*.4:0),py=(cy+.25+.5*H(cx,cy,s+1))*sy;
    const dx=x-px,dy=(y-py)*sz/sy,d=Math.max(Math.abs(dx),Math.abs(dy))*.55+Math.sqrt(dx*dx+dy*dy)*.45;
    if(d<a){b=a;a=d;V[1]=H(cx,cy,s+2);V[2]=dx;V[3]=dy;}else if(d<b)b=d;}
  V[0]=b-a;return V;}
function col(t,x,y,fr){ // world px -> rgb
  const g=H(x,y,3), big=N(x/150,y/150,1), mid=N(x/26,y/26,2), sm=N(x/6,y/6,4);
  switch(t){
  case 'grass':{const v=big*.42+mid*.32+sm*.2+g*.12-.03;let c=pick(P.grass,v);const dry=N(x/90,y/90,9);if(dry>.62)c=mix(c,[70,112,104],(dry-.62)*.9);return c;}
  case 'dirt':{return pick(P.dirt,big*.25+mid*.4+sm*.25+g*.12);}
  case 'asphalt':{let c=pick(P.asphalt,big*.2+mid*.3+sm*.2+g*.32);const w=N(x/34,y/20,6);if(w>.6){const k=Math.min(1,(w-.6)*7);c=mix(c,[22,30,44],k*.8);const q=N(x/3,y/13,8);if(q>.7)c=mix(c,[74,92,118],k*(q-.7)*1.7);}
    const cr=Math.abs(N(x/21,y/17,12)-.5);if(cr<.012&&mid>.42)c=mul(c,.55);if(g>.985)c=mul(c,1.5);return c;}
  case 'paving':{const row=Math.floor(y/16),lx=(((x+(row&1)*8)%16)+16)%16,ly=((y%16)+16)%16,h=H(Math.floor((x+(row&1)*8)/16),row,41);let c=pick(P.paving,h*.55+sm*.25+g*.2);
    if(lx===0||ly===0)return [22,24,31];if(lx===1||ly===1)c=mul(c,1.12);if(lx===15||ly===15)c=mul(c,.86);if(h>.93)c=mul(c,.78);const w=N(x/30,y/22,6);if(w>.64)c=mix(c,[34,46,64],.5);return c;}
  case 'concrete':{const lx=((x%64)+64)%64,ly=((y%64)+64)%64;let c=pick(P.concrete,big*.35+mid*.35+sm*.15+g*.2);if(lx===0||ly===0)c=mul(c,.55);else if(lx===1||ly===1)c=mul(c,1.1);const st=N(x/19,y/30,17);if(st>.7)c=mul(c,.8);
    const cr=Math.abs(N(x/16,y/22,18)-.5);if(cr<.01&&big>.5)c=mul(c,.6);return c;}
  case 'plate':{const lx=((x%32)+32)%32,ly=((y%32)+32)%32;let c=pick(P.plate,H(Math.floor(x/32),Math.floor(y/32),44)*.5+mid*.3+g*.2);if(lx===0||ly===0)return [18,20,26];if(lx===1||ly===1)c=mul(c,1.2);if(lx===31||ly===31)c=mul(c,.75);
    if((lx===4||lx===27)&&(ly===4||ly===27))c=[104,114,128];const a=(lx+ly)&7,b=(lx-ly+32)&7;if(lx>6&&lx<26&&ly>6&&ly<26&&((a===0&&(ly&4))||(b===0&&!(ly&4))))c=mul(c,1.16);if(N(x/20,y/20,45)>.74)c=mix(c,[96,58,40],.35);return c;}
  case 'grate':{const lx=((x%32)+32)%32,ly=((y%32)+32)%32;if(lx<2||ly<2)return [70,76,88];const a=lx%4,b=ly%8;if(b===0)return [62,68,80];if(a===0)return [52,58,70];return a===1?[10,12,18]:[14,17,24];}
  case 'neon':{const ly=((y%32)+32)%32,seg=((x%128)+128)%128,d=Math.abs(ly-15.5),t=(Math.sin(x/90)+1)/2,c=mix([70,220,240],[240,74,175],t),gap=seg<5;if(!gap&&d<2)return d<1?mix(c,[255,255,255],.45):c;if(!gap&&d<4)return mul(c,.42);if(ly<2||ly>29)return [12,13,22];return mix(mix([24,25,36],[34,36,50],sm),mul(c,.55),clamp(1-d/13,0,1)*.55*(gap?.4:1));}
  case 'track':{const lx=((x%32)+32)%32,ly=((y%32)+32)%32;if(ly===6||ly===7||ly===24||ly===25)return ly&1?[104,112,126]:[168,178,192];if(ly===8||ly===26)return [14,14,18];if(lx>4&&lx<13&&ly>2&&ly<30)return mul([70,62,56],.7+N(x/2,y/9,46)*.5);let c=pick(P.ash,mid*.3+g*.7);return mul(c,.72);}
  case 'slag':{const a=fr*Math.PI/2,n=N(x/15+Math.cos(a)*.25,y/9+Math.sin(a)*.2,14),m=N(x/6,y/4+Math.cos(a)*.3,15);const v=n*.7+m*.35;if(v<.36)return [34,16,14];if(v<.42)return [80,24,12];return pick(P.slag,(v-.36)*1.7);}
  case 'mud':{const w=N(x/14,y/9,6);if(w>.66)return w>.7&&N(x/5,y/2,8)>.7?[84,88,84]:[37,38,36];return pick(P.mud,mid*.5+sm*.35+g*.15);}
  case 'ash':{let c=pick(P.ash,big*.2+mid*.4+sm*.25+g*.15);if(g>.985)c=[28,24,22];const e=H(x,y,21);if(e>.9985)c=[150,70,34];return c;}
  case 'rubble':{const v=vor(x,y,31,7,6);if(v[0]<1.4)return P.rubble[0];if(v[1]>.78)return pick(P.ash,mid*.5+sm*.4);let k=.85+v[1]*.35;if(v[2]+v[3]<-2.5)k+=.18;if(v[2]+v[3]>3)k-=.2;return mul(hex5a,k*.86);}
  case 'water':case 'shallow':{const a=fr*Math.PI/2,ox=Math.cos(a)*2.2,oy=Math.sin(a)*1.6,p=P[t];
    const rp=N(x/17+ox*.12,y/6+oy*.16,14),r2=N(x/9-oy*.14,y/4+ox*.14,15);let c=pick(p,big*.3+mid*.3+rp*.32+.04);
    const rd=Math.abs(rp-.5)+Math.abs(r2-.5)*.6;if(rd<.035)c=mix(c,[132,160,154],t==='water'?.42:.36);else if(rd<.07)c=mix(c,[90,120,118],.25);
    if(t==='shallow'&&H(x>>1,y>>1,33)>.975)c=mix(c,[96,92,78],.5);return c;}
  case 'tiles':{const lx=((x%16)+16)%16,ly=((y%16)+16)%16,h=H(Math.floor(x/16),Math.floor(y/16),51);if(lx===0||ly===0)return [36,40,48];let c=pick(P.tiles,h*.5+sm*.2+big*.25);if(lx===1||ly===1)c=mul(c,1.16);if(lx===15||ly===15)c=mul(c,.88);if(h>.95)c=mul(c,.72);return c;}
  case 'wood':return plank(x,y);
  case 'bridge':{const px=((x%8)+8)%8,id=Math.floor(x/8);let c=mul(pick(P.plate,H(id,Math.floor(y/64),61)*.5+N(x/3,y/12,62)*.4),1.15);if(px===0)c=[14,16,22];else if(px===1)c=mul(c,1.2);if(((y%16)+16)%16===8&&px===4)c=[120,130,144];return c;}
  case 'carpet':{const a=((x%16)+16)%16-8,b=((y%16)+16)%16-8,d=Math.abs(a)+Math.abs(b);let c=pick(P.carpet,sm*.5+g*.5);if(d===6)c=[170,120,70];else if(d<2)c=[80,190,200];else if(d>12)c=[74,30,62];return (y&1)?mul(c,.94):c;}
  case 'chasm':{return mul([20,20,25],.25+N(x/20,y/8,71)*.5);}
  }
  return [6,6,8];
}
const hex6b=[107,96,52],hex5a=[104,101,96];
function plank(x,y){const r=Math.floor(y/8),ly=y-r*8,o=Math.floor(H(5,r,61)*40),L=38,cx=Math.floor((x+o)/L),lx=x+o-cx*L,h=H(cx,r,62);
  if(ly===0||lx===0)return [26,18,12];let c=pick(P.wood,h*.55+N(x/14,y/1.6,63)*.45);if(ly===1)c=mul(c,1.14);if(ly===7)c=mul(c,.84);
  if((lx===2||lx===L-2)&&(ly===2||ly===6))c=[24,18,14];const k=N(x/7,y/4,64);if(k>.86)c=mul(c,.7);return c;}
// detail stamps in world space, masked by terrain
function stamps(im,tm,wx0,wy0){
  const put=(t,x,y,c,a)=>{const lx=x-wx0,ly=y-wy0;if(lx<0||ly<0||lx>31||ly>31)return;if(tm[(ly+1)*34+lx+1]!==t)return;im.p(lx,ly,c,a);};
  const S=8,gx0=Math.floor(wx0/S)-1,gy0=Math.floor(wy0/S)-1;
  for(let gy=gy0;gy<gy0+7;gy++)for(let gx=gx0;gx<gx0+7;gx++){
    const h=H(gx,gy,81),x=gx*S+Math.floor(H(gx,gy,82)*8),y=gy*S+Math.floor(H(gx,gy,83)*8),q=H(gx,gy,84);
    const lx=clamp(x-wx0,-1,32),ly=clamp(y-wy0,-1,32),t=tm[(ly+1)*34+lx+1];
    if(t==='grass'){const lush=N(x/70,y/70,85);
      if(h<.25+lush*.6){const b=q>.5?[112,128,72]:[92,108,58],d=[34,42,24],n=2+Math.floor(q*3);put(t,x-1,y+1,d,.8);put(t,x,y+1,d,.8);put(t,x+1,y+1,d,.8);
        for(let k=0;k<n;k++){const bx=x-2+k*2-(k>1?1:0),hh=2+Math.floor(H(gx+k,gy,86)*4),ln=k===0?-1:k===n-1?1:0;for(let j=0;j<hh;j++)put(t,bx+(j>hh-2?ln:0),y-j,j>hh-2?b:mul(b,.72+j*.06),1);}}
      else if(h>.968&&lush>.4){const f=q<.35?[196,188,164]:q<.65?[178,146,62]:[126,104,148];for(const [a,b] of [[0,0],[3,1],[-2,3]]){put(t,x+a,y+b+1,[40,54,28]);put(t,x+a,y+b,f);put(t,x+a+1,y+b,mul(f,.75));}}
      else if(h>.935){put(t,x,y,[108,106,98]);put(t,x+1,y,[84,83,78]);put(t,x,y+1,[42,44,34]);put(t,x+1,y+1,[42,44,34]);}
    }else if(t==='asphalt'){if(h<.035){const pc=[[150,140,120],[120,60,70],[70,110,130],[160,150,90]][Math.floor(q*4)];put(t,x,y,pc);put(t,x+1,y,mul(pc,.8));put(t,x,y+1,[12,13,18]);put(t,x+1,y+1,[12,13,18]);}
      else if(h>.985){for(let k=0;k<7;k++)put(t,x+k,y+((k*q*3)|0)%2,[14,15,20]);}
    }else if(t==='dirt'||t==='ash'||t==='mud'){if(h<.14){const g=t==='ash'?[108,106,108]:[112,102,94],w=q>.7?3:q>.3?2:1;for(let i=0;i<w;i++){put(t,x+i,y,mul(g,i===w-1&&w>1?.75:1));if(w>2)put(t,x+i,y+1,mul(g,.62));put(t,x+i,y+(w>2?2:1),[18,17,19],.65);}}
    }}
}
function under(map,x,y){const o=[[0,1],[1,0],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];for(const [a,b] of o){const t=at(map,x+a,y+b);if(!solid(t))return t;}return 'void';}
const PR={water:0,slag:0,shallow:1,mud:2,asphalt:3,dirt:4,rubble:5,ash:5,grass:7};
function drawFloor(t,x,y,map,fr){
  const im=new Img(T,T),wx0=x*T,wy0=y*T;if(isWall(t))t=under(map,x,y);
  if(t==='void'){im.r(0,0,T,T,[6,6,8]);return im.done();}
  const nb=[];let uni=true;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){let n=(i||j)?at(map,x+i,y+j):t;if(!SOFT[n]||!SOFT[t])n=t;if(n!==t)uni=false;nb.push(n);}
  const tm=new Array(34*34);
  if(uni)tm.fill(t);else for(let j=0;j<34;j++)for(let i=0;i<34;i++){const wx=wx0+i-1,wy=wy0+j-1;
    const dx=(N(wx/11,wy/11,91)-.5)*22+(N(wx/4,wy/4,92)-.5)*7,dy=(N(wx/11,wy/11,93)-.5)*22+(N(wx/4,wy/4,94)-.5)*7;
    // blend the four nearest tile centres so diagonal runs become curves instead of stair steps
    const u=clamp((wx+dx)/T-.5-x,-.999,.999),v=clamp((wy+dy)/T-.5-y,-.999,.999),ix=Math.floor(u),iy=Math.floor(v),fx=u-ix,fy=v-iy,k=(iy+1)*3+ix+1;
    const a=nb[k],b=nb[k+1],c=nb[k+3],d=nb[k+4],wa=(1-fx)*(1-fy),wb=fx*(1-fy),wc=(1-fx)*fy,wd=fx*fy;let best=a,bw=-1;
    for(const q of [a,b,c,d]){const s=(a===q?wa:0)+(b===q?wb:0)+(c===q?wc:0)+(d===q?wd:0)+(PR[q]||0)*.004;if(s>bw){bw=s;best=q;}}tm[j*34+i]=best;}
  for(let j=0;j<T;j++)for(let i=0;i<T;i++){const k=(j+1)*34+i+1,q=tm[k];let c=col(q,wx0+i,wy0+j,fr);
    if(!uni){const p=PR[q],u=PR[tm[k-34]],d=PR[tm[k+34]],l=PR[tm[k-1]],r=PR[tm[k+1]];
      if(u>p)c=mul(c,.55);else if(l>p||r>p)c=mul(c,.72);else if(d>p)c=mul(c,.85);
      if(p>u||p>l)c=mix(c,p===7?[90,150,120]:[200,215,240],p===7?.35:.1);
      if(p<2&&(u>1||l>1||r>1||d>1)&&H(i,j+fr,95)>.3)c=mix(c,t==='slag'||tm.includes('slag')?[255,190,80]:[110,150,160],.5);}
    im.p(i,j,c);}
  stamps(im,tm,wx0,wy0);
  if(t==='carpet'||t==='bridge'){const E=(a,b)=>at(map,x+a,y+b)!==t,n=E(0,-1),s=E(0,1),w=E(-1,0),e=E(1,0);
    for(let j=0;j<T;j++)for(let i=0;i<T;i++){const d=Math.min(n?j:99,s?31-j:99,w?i:99,e?31-i:99);
      if(t==='carpet'){if(d<7)im.p(i,j,d===0?[36,12,12]:d===1?[150,114,60]:d===2?[112,80,42]:d===6?[128,94,50]:((i+j)&3)===0?[120,88,48]:[44,20,30]);}
      else{const pl=Math.floor((wx0+i)/8),cn=n?Math.floor(H(pl,y,96)*10):0,cs=s?Math.floor(H(pl,y,97)*10):0,cw=w?Math.floor(N(3,(wy0+j)/5,98)*9):0,ce=e?Math.floor(N(7,(wy0+j)/5,99)*9):0;let nt=null;
        if(n&&j<cn)nt=at(map,x,y-1);else if(s&&31-j<cs)nt=at(map,x,y+1);else if(w&&i<cw)nt=at(map,x-1,y);else if(e&&31-i<ce)nt=at(map,x+1,y);
        if(nt&&SOFT[nt]){im.p(i,j,mul(col(nt,wx0+i,wy0+j,fr),n&&j<cn?1:.72));continue;}
        const v=Math.min(n?j-cn:99,s?31-j-cs:99);if(v<3)im.p(i,j,v===1?[214,168,60]:v===0?[16,16,20]:[70,66,60]);}}}
  if(t==='chasm'&&at(map,x,y-1)!=='chasm'){for(let i=0;i<T;i++){const h=8+Math.floor(N((wx0+i)/5,y,72)*14);for(let j=0;j<h;j++)im.p(i,j,j<2?[96,90,82]:mul(pick(P.cwall,N((wx0+i)/4,j/7,73)),.85*(1-j/h)));}}
  // ambient occlusion from walls
  if(map){const W=(a,b)=>isWall(at(map,x+a,y+b)),n=W(0,-1),w=W(-1,0),e=W(1,0),s=W(0,1),nw=W(-1,-1),ne=W(1,-1);
    if(n||w||e||s||nw||ne)for(let j=0;j<T;j++)for(let i=0;i<T;i++){let k=1;const f=(d,r,a)=>{if(d<r)k*=1-a*(1-Math.floor(d/2)*2/r);};
      if(n)f(j,16,.62);if(w)f(i,10,.5);if(e)f(31-i,8,.4);if(s)f(31-j,6,.25);if(nw&&!n&&!w)f(Math.hypot(i,j),12,.45);if(ne&&!n&&!e)f(Math.hypot(31-i,j),10,.4);
      if(k<1)im.m(i,j,k);}}
  return im.done();
}
// ---------- walls (32x48, bottom aligned: 8px cap + 40px face, or full top) ----------
const WH=48,FY=8;
const TOPC={w_conc:ramp('#1b1d24 #20232b #262932 #2d313b'),w_brick:ramp('#1f1a20 #251f26 #2c252d #342c35'),w_metal:ramp('#1a1e25 #20252d #272d36 #2f3641'),w_shop:ramp('#1c1b26 #22212e #292837 #313041'),w_glass:ramp('#12212b #172a36 #1d3442 #24404f'),w_ruin:ramp('#22242a #2a2c33 #33353c #3d3f46'),w_white:ramp('#6b7280 #757d8b #808896 #8c94a2')};
const RIM={w_conc:[104,112,128],w_brick:[118,92,98],w_metal:[112,126,144],w_shop:[124,116,150],w_glass:[90,176,196],w_ruin:[108,110,116],w_white:[214,222,232]};
const SHOP=[[255,74,170],[70,220,235],[255,178,64],[120,240,150]];
function topC(t,x,y){const p=TOPC[t]||TOPC.w_conc,sm=N(x/6,y/6,101),g=H(x,y,102),lx=((x%32)+32)%32,ly=((y%32)+32)%32;
  let c=pick(p,N(x/20,y/20,103)*.45+sm*.3+g*.2);if(lx===0||ly===0)c=mul(c,.72);
  if(t==='w_metal'&&(lx%8)===4)c=mul(c,1.18);if(t==='w_ruin'&&N(x/16,y/16,106)>.62)c=mul(c,.7);if(t!=='w_white'&&t!=='w_glass'&&g>.992)c=[84,92,108];return c;}
function faceC(t,x,f,seed){ // x world, f 0..39 from face top
  const g=H(x,f+seed*40,111),sm=N(x/5,(f+seed*40)/5,112),lx=((x%32)+32)%32,id=Math.floor(x/32);let c;
  if(t==='w_metal'){const r=((x%8)+8)%8;c=mul([84,96,112],.62+[.1,.22,.3,.24,.1,-.04,-.14,-.06][r]+sm*.12);if(f<4||f>35){c=mul([96,108,126],.7+sm*.2);if(lx%8===4&&(f===2||f===37))c=[160,172,188];if(f===3)c=mul(c,.5);}
    const ru=N(x/9,(f+seed*40)/16,113);if(ru>.66)c=mix(c,[118,66,42],Math.min(.75,(ru-.66)*4));if(lx===0)c=mul(c,.45);return c;}
  if(t==='w_glass'){if(lx<2||f<2||f>36||f===19)return f<2?[96,150,168]:[46,62,76];const d=((x-f*1.0)%48+48)%48;c=mix([14,34,46],[30,84,104],.25+sm*.3+(1-f/40)*.35);if(d<7)c=mix(c,[150,220,235],.3);else if(d<9)c=mix(c,[150,220,235],.12);if(H(id,seed,125)>.6&&f>8&&f<17&&lx>6&&lx<26)c=mix(c,[255,220,150],.16);return c;}
  if(t==='w_white'){c=mul([176,186,200],.82+sm*.08-f*.004);if(lx===0)return [90,98,112];if(lx===1)c=mul(c,1.12);if(f===12||f===13)return [90,226,240];if(f===11||f===14)c=[70,120,136];if(f===30)c=mul(c,.7);if(f>36)c=mul(c,.6);return c;}
  if(t==='w_shop'){const u=Math.floor(x/96),nc=SHOP[Math.floor(H(u,seed,126)*4)],m=((x%96)+96)%96;
    if(f<8){if(f===0||f===7)return [18,17,26];const on=H(u,seed,127)>.2;if(f===3||f===4)return on?nc:mul(nc,.3);return mix([24,22,34],nc,on?.3:.08);}
    if(m<3||m>92)return mul([70,66,88],.7+sm*.3);if(f>33)return mul([64,60,80],.7+sm*.25);
    const sh=H(Math.floor(x/48),seed,128)>.45;if(sh){const r=f%4;c=mul([84,86,104],[.95,.75,.6,.4][r]+sm*.1);const gx=N(x/7,(f+seed*40)/5,129);if(gx>.68)c=mix(c,SHOP[(Math.floor(H(id,seed,130)*4)+1)&3],.4);return c;}
    if(((x%16)+16)%16===0||f===20)return [40,38,54];c=mix([30,26,40],[255,196,120],.2+sm*.3);if(f>22&&((x>>2)+(f>>2))%3===0)c=mul(c,.55);return c;}
  if(t==='w_brick'){const rh=5,r=Math.floor(f/rh),l=f-r*rh,bw=11,o=Math.floor(H(r+seed*8,7,121)*bw)+((r&1)*(bw>>1)),cx=Math.floor((x+o)/bw),e=x+o-cx*bw,h=H(cx,r+seed*8,123);if(l===rh-1||e===0)return [30,26,32];
    c=mul(h>.85?[86,62,66]:h<.15?[62,54,62]:[96,64,64],.66+h*.2+sm*.25);if(l===0)c=mul(c,1.2);if(l===rh-2)c=mul(c,.8);const q=N(x/11,(f+seed*40)/7,129);if(q>.77)c=mix(c,SHOP[Math.floor(H(id>>1,seed,130)*4)],.45);return c;}
  // poured concrete, and what is left of it
  c=mul(t==='w_ruin'?[100,102,108]:[92,98,112],.66+N(x/18,(f+seed*40)/12,123)*.22+sm*.14);
  if(lx===0||f===20)c=mul(c,.55);else if(lx===1||f===21)c=mul(c,1.12);if((lx===8||lx===24)&&(f===10||f===30))c=[30,32,40];
  const st=N(x/3.2,f/40+seed,124);if(st>.66&&f>3)c=mul(c,.82);if(t==='w_ruin'){if(Math.abs(N(x/6,(f+seed*40)/6,124)-.5)<.035)c=mul(c,.45);if(N(x/9,(f+seed*40)/9,131)>.74)c=mul([110,70,56],.6+sm*.4);}
  else if(N(x/13,(f+seed*40)/8,129)>.8)c=mix(c,SHOP[Math.floor(H(id>>1,seed,130)*4)],.38);return c;}
function drawWall(t,x,y,map,force){
  const im=new Img(T,WH),wx0=x*T,wy0=y*T-16;
  const ss=at(map,x,y+1),S=!force&&solid(ss),wal=(a,b)=>{const q=at(map,x+a,y+b);return solid(q);},Wn=wal(-1,0),En=wal(1,0),Nn=wal(0,-1);
  const front=(a)=>!wal(a,1),rim=RIM[t]||RIM.w_conc,capH=S?WH:FY;
  for(let j=0;j<capH;j++)for(let i=0;i<T;i++)im.p(i,j,mul(topC(t,wx0+i,wy0+j),.8));
  // rims
  const jag=t==='w_ruin';
  const edge=(i,j,d)=>{im.p(i,j,d===0?BLK:d===1?mul(rim,.85+H(wx0+i,wy0+j,131)*.25):mul(rim,.58),d===2?.7:1);};
  for(let j=0;j<capH;j++){const wv=jag?Math.floor(N(3,(wy0+j)/5,132)*3):0;
    if(!Wn||(S&&front(-1)&&j>=FY))for(let d=0;d<3+wv;d++)edge(d,j,Math.max(0,Math.min(2,d-wv)));
    if(!En||(S&&front(1)&&j>=FY))for(let d=0;d<3+wv;d++)edge(31-d,j,Math.max(0,Math.min(2,d-wv)));}
  if(!Nn)for(let i=0;i<T;i++)for(let d=0;d<3;d++)edge(i,d,d);
  if(!S){
    for(let j=0;j<40;j++)for(let i=0;i<T;i++){let c=faceC(t,wx0+i,j,y);let k=1.06-j*.011;if(j<3)k*=.78;if(!Wn&&i<2)k*=i?1.15:.35;if(!En&&i>29)k*=i===31?.35:.7;if(j>36)k*=.75;im.p(i,FY+j,mul(c,k));}
    for(let i=0;i<T;i++){const u=jag?Math.floor(N((wx0+i)/4,y,133)*4):0;for(let q=0;q<2;q++)im.p(i,FY-2+q+u,mul(rim,(q?.8:1.08)*(.85+H(wx0+i,y,134)*.25)));im.p(i,FY+u,[20,19,20]);}
    // pipes, cables and vents bolted to the front
    const q=H(x,y,141);if(t!=='w_glass'&&t!=='w_white'&&t!=='w_shop'){
      if(q<.16){const px=6+Math.floor(H(x,y,142)*18);for(let j=FY;j<WH;j++){im.p(px,j,[36,40,50]);im.p(px+1,j,[104,114,130]);im.p(px+2,j,[78,86,100]);im.p(px+3,j,[30,33,42]);}for(const j of [FY+9,FY+28])im.r(px-1,j,6,2,[120,128,140]);}
      else if(q<.26){for(let j=0;j<11;j++)for(let i=0;i<14;i++)im.p(9+i,FY+9+j,(i===0||j===0||i===13||j===10)?[24,26,34]:(j&1)?[96,104,120]:[40,44,54]);}
      else if(q<.4){let vy=FY+4+H(x,y,143)*6;for(let i=0;i<T;i++){const v=Math.round(vy+Math.sin(i/31*Math.PI)*6);im.p(i,v,[16,16,22]);im.p(i,v+1,[52,54,66]);}}}
    if(t==='w_ruin'){ // crumble the top away
      for(let i=0;i<T;i++){const wx=wx0+i,b=Math.floor(wx/5),h=Math.floor(N(b/2.2,y*2.7,151)*30-4+H(b,y,152)*4);if(h<=0)continue;
        for(let j=0;j<h;j++){const k=(j*T+i)*4;im.d[k+3]=0;}im.p(i,h,BLK);im.p(i,h+1,mul(rim,1.05));im.p(i,h+2,mul(rim,.8));im.p(i,h+3,mul(rim,.6));}
      for(let q=0;q<5;q++){const px=Math.floor(H(x,q,153)*29),py=43+Math.floor(H(y,q,154)*3);im.r(px,py,3,2,[112,114,120]);im.r(px,py+2,3,1,[40,40,40]);im.p(px+2,py+1,[78,78,76]);}}
  }
  return im.done();
}
// ---------- caches ----------
let fc=new WeakMap(),wc=new WeakMap(),fn=0,wn=0;const misc=new Map(),MAXT=9000;
const DUM={w:0,h:0,t:[]};
function sigOK(e,m,x,y){const t=m.t,w=m.w,i=y*w+x,s=e.s;if(x<1||y<1||x>=w-1||y>=m.h-1)return e.t0===t[i];
  return s[0]===t[i-w-1]&&s[1]===t[i-w]&&s[2]===t[i-w+1]&&s[3]===t[i-1]&&s[4]===t[i]&&s[5]===t[i+1]&&s[6]===t[i+w-1]&&s[7]===t[i+w]&&s[8]===t[i+w+1];}
function mkSig(m,x,y){const s=[];for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)s.push(at(m,x+i,y+j));return s;}
function memo(k,f){let c=misc.get(k);if(c)return c;if(misc.size>400)misc.delete(misc.keys().next().value);c=f();misc.set(k,c);return c;}
SS.art.floor=function(t,x,y,map,frame){map=map&&map.t?map:DUM;const fr=(t==='water'||t==='shallow'||t==='slag'||frame)?((frame|0)&3):0;
  let M=fc.get(map);if(!M||fn>MAXT){if(fn>MAXT){fc=new WeakMap();fn=0;}M=new Map();fc.set(map,M);}
  const k=y*4096+x;let e=M.get(k);if(!e||e.t!==t||!sigOK(e,map,x,y)){const s=mkSig(map,x,y);
    const wet=t==='slag'||t==='water'||t==='shallow'||s.includes('water')||s.includes('shallow')||s.includes('slag');e={t,t0:s[4],s,wet,c:[null,null,null,null]};M.set(k,e);}
  const f=e.wet?fr:0;if(!e.c[f]){e.c[f]=drawFloor(t,x,y,map,f);fn++;}return e.c[f];};
SS.art.wall=function(t,x,y,map){map=map&&map.t?map:DUM;let M=wc.get(map);if(!M||wn>5000){if(wn>5000){wc=new WeakMap();wn=0;}M=new Map();wc.set(map,M);}
  const k=y*4096+x;let e=M.get(k);if(!e||e.t!==t||!sigOK(e,map,x,y)){const s=mkSig(map,x,y);e={t,t0:s[4],s,c:drawWall(t,x,y,map,map===DUM)};M.set(k,e);wn++;}return e.c;};
// ---------- roofs: canvas (w*32+16)x(h*32+24); c.ox/c.oy = offset from tile top-left; bottom 24px left open so the facade shows ----------
SS.art.roof=function(kind,w,h){kind=kind||'tar';return memo('r'+kind+w+'x'+h,()=>{
  const W=w*T+16,HH=h*T+24,im=new Img(W,HH),B=HH-24,base={tar:[46,49,60],tin:[74,86,100],neon:[44,38,62]}[kind]||[46,49,60],ed=kind==='neon'?[255,74,170]:kind==='tin'?[128,142,160]:[96,102,118];
  for(let j=0;j<B;j++)for(let i=0;i<W;i++){const e=Math.min(i,W-1-i,j,B-1-j);let c;if(e<6){c=mul(ed,e===0?.15:e===5?.3:e<3?(kind==='neon'&&e===2?1:.75):.55);}
    else if(kind==='tin'){const r=i%8;c=mul(base,.8+[.1,.2,.25,.15,0,-.12,-.2,-.05][r]+N(i/20,j/14,171)*.2);if(j%40===0)c=mul(c,.6);if(N(i/18,j/12,172)>.7)c=mix(c,[116,68,46],.45);}
    else{c=mul(base,.75+N(i/24,j/20,173)*.35+H(i,j,174)*.14);if(i%48===0||j%40===0)c=mul(c,.72);const w2=N(i/26,j/18,175);if(w2>.66)c=mix(c,[28,40,58],.7);}
    if(e>5&&e<12)c=mul(c,.62+(e-6)*.06);im.p(i,j,c);}
  // air units, ducts, a skylight or an aerial
  const box=(x,y,bw,bh,f)=>{im.r(x+3,y+4,bw,bh+3,[0,0,0],.4);for(let j=0;j<bh;j++)for(let i=0;i<bw;i++)im.p(x+i,y+j,f(i,j,bw,bh));};
  const unit=(i,j,a,b)=>{if(i===0||j===0||i===a-1||j===b-1)return [18,20,26];if(j>b-8)return (i&1)?[60,66,78]:[38,42,52];const d=Math.hypot(i-a/2,j-(b-8)/2);return d<(b-8)/2-1?(d<2?[130,140,154]:((Math.atan2(j-(b-8)/2,i-a/2)*3+9)|0)&1?[34,38,46]:[58,64,76]):[104,112,126];};
  const n=Math.max(1,Math.floor(w*h/14));for(let k=0;k<n;k++){const x=14+Math.floor(H(w*3+k,h,181)*Math.max(1,W-56)),y=12+Math.floor(H(h*5+k,w,182)*Math.max(1,B-50)),q=H(k,w+h,183);
    if(q<.5)box(x,y,26,26,unit);else if(q<.75)box(x,y,30,18,(i,j,a,b)=>i===0||j===0||i===a-1||j===b-1?[20,24,32]:(i%10===0||j===9)?[60,70,84]:mix([30,60,76],[255,214,140],.3+.3*N(i/6,j/6,184)));
    else{for(let j=0;j<26;j++){im.p(x+8,y+j,[120,128,142]);im.p(x+9,y+j,[52,58,70]);}for(const j of [2,7,12])im.r(x+8-(6-j/3|0),y+j,2*(6-j/3|0)+2,1,[120,128,142]);im.r(x+8,y-2,2,2,[255,60,60]);}}
  for(let i=8;i<W-8;i++)for(let j=0;j<11;j++)im.p(i,B+j,[0,0,0],.5*(1-j/11));
  const c=im.done();c.ox=-8;c.oy=-24;return c;});};
// ---------- doors (32x48 bottom aligned) ----------
SS.art.door=function(door,map){door=door||{};const x=door.x|0,y=door.y|0,L=at(map,x-1,y),Rr=at(map,x+1,y),U=at(map,x,y-1),D=at(map,x,y+1);
  let wt=[L,Rr,U,D].find(q=>isWall(q))||'w_conc';const vert=!(isWall(L)||isWall(Rr))&&(isWall(U)||isWall(D)),kind=door.kind||'slide',op=!!door.open;
  if(door.secret&&!op)return memo('ds'+wt+x+','+y+(map&&map.id)+vert,()=>{const s=drawWall(wt,x,y,map,!vert),g=s.getContext('2d');g.fillStyle='rgba(8,8,10,.6)';if(vert){g.fillRect(6,12,20,1);}else{g.fillRect(6,14,1,34);g.fillRect(25,14,1,34);g.fillRect(6,14,20,1);}return s;});
  return memo(['d',wt,kind,op,vert,!!door.locked,vert?0:y&7].join(),()=>{const im=new Img(T,WH);
    const leaf=(x0,y0,w,h)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++){let c;
      if(kind==='curtain'){const f=Math.sin((i+Math.sin(j/9)*1.5)*1.15)*.24;c=mul([150,44,90],.78+f+N(i,j/3,191)*.12-j*.004);if(j>h-5&&j<h-2)c=[236,180,90];}
      else if(kind==='iron'){c=mul([84,88,98],.7+N(i/3,j/4,192)*.4);if(j%11===0)c=[118,122,132];if(j%11===1)c=[34,35,40];if(j%11===5&&i%5===2)c=[142,146,154];if(H(i,j,193)>.94)c=[104,68,44];}
      else{c=mul([92,104,122],.72+N(i/3,j/5,195)*.18+(i<w/2?.06:-.04));if(i===(w>>1))c=[14,16,22];if(i===(w>>1)+1)c=mul(c,1.25);if(j===8||j===9)c=door.locked?[255,70,60]:[70,226,200];if(j===24||j===25)c=((i+j)>>2)&1?[220,176,60]:[26,26,32];if(j>h-4)c=mul(c,.6);}
      if(i===0||j===0||i===w-1)c=BLK;im.p(x0+i,y0+j,c);}};
    if(vert){ // passage runs east-west: leaf seen edge on, or swung flat against the wall
      if(op)leaf(4,8,22,28);else{leaf(11,2,10,46);for(let j=2;j<48;j++){im.m(19,j,.6);im.m(18,j,.75);}}
      return im.done();}
    for(let j=0;j<WH;j++)for(let i=0;i<T;i++){const inn=i>4&&i<27&&j>12;if(inn)continue;let c=j<FY?topC(wt,x*T+i,j):faceC(wt,i+x*T,j-FY,y);const fr=(i>1&&i<30&&j>9);
      if(fr){c=mul([84,94,112],.75+N(i/2,j/8,196)*.3);if(i===2||i===29||j===10)c=[16,18,24];if(i===4||i===27||j===12)c=mul(c,.5);}im.p(i,j,c);}
    for(let i=0;i<T;i++){im.p(i,FY-2,RIM[wt]||RIM.w_conc);im.p(i,FY-1,mul(RIM[wt]||RIM.w_conc,.7));}
    if(op){for(let j=13;j<WH;j++)for(let i=5;i<27;i++)im.p(i,j,[7,6,6],clamp(.9-(j-13)*.022,.15,.9));if(kind==='curtain'){leaf(5,13,5,34);leaf(22,13,5,34);}else{leaf(5,13,6,35);}}
    else{leaf(5,13,22,35);for(let i=5;i<27;i++){im.m(i,13,.5);im.m(i,14,.65);im.m(i,15,.8);}
      if(kind!=='curtain'){im.r(28,26,3,5,[22,24,32]);im.r(29,27,1,2,door.locked?[255,70,60]:[90,240,170]);}}
    return im.done();});};
SS.art.clearTiles=function(){fc=new WeakMap();wc=new WeakMap();fn=wn=0;misc.clear();};
})();
