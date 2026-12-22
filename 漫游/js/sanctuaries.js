import * as T from '../vendor/three.module.min.js';
import {stoneLOD,gardenRoof,post} from './architecture.js';
import {sanctuary,banner,block,pad} from './temples.js';
const stone=0xaea797,cream=0xe5d7b6,red=0x972e1d,tile=0x384a4a;

function install(scene,name,x,h,z,build,sign,near=136){
  const model=stoneLOD(name,build,[near,820],[near*.62,545],
    sign?(node,l)=>{if(l)banner(sign,node)}:undefined);
  model.position.set(x,h,z);
  scene.add(model);
}

function floor(b,l,x,y,z,w,d,depth){
  block(b,x,y-depth/2-.03,z,w,depth,d,stone);
  pad(b,x,y,z,w,d,0xbeb9a6);
  if(l===2){
    const nx=Math.round(w/3),nz=Math.round(d/2);
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      pad(b,x+w*((i+.5)/nx-.5),y+.012,z+d*((j+.5)/nz-.5),w/nx-.048,d/nz-.04,
        [0xc9c6b9,0xc4bfac,0xd1cbb9][(i*i+j*j+i)%3]);
    }
  }
}

// Small edge buildings are schematic so the central halls remain legible.
function gallery(b,l,x,y,z,d,direction){
  const w=5.6;
  block(b,x,y+1.87,z,w,3.74,d,cream);
  for(const s of [-1,1]){
    const X=x+s*(w/2+.05);
    b.quad([x,y+5.74,z-d/2-.81],[X+s*.96,y+3.88,z-d/2-.81],
      [X+s*.96,y+3.88,z+d/2+.81],[x,y+5.74,z+d/2+.81],tile,true);
    block(b,X+s*.72,y+3.66,z,.48,.43,d+1.62,red);
    b.tri([x-w/2,y+3.68,z+s*d/2],[x+w/2,y+3.68,z+s*d/2],[x,y+5.78,z+s*d/2],cream);
  }
  block(b,x,y+5.83,z,.38,.38,d+2.12,0x5f6a67);
  if(!l)return;
  const k=Math.ceil(d/3.6);
  for(let j=0;j<k;j++){
    const Z=z+((j+.5)/k-.5)*d;
    block(b,x+direction*2.82,y+2,Z,.16,2.53,d/k-.37,0x472e21);
    block(b,x+direction*3.41,y+1.91,Z+d/k/2,.23,3.82,.23,red);
    if(l===2)for(let i=-2;i<=2;i++)block(b,x+direction*2.95,y+2,Z+.41*i,.11,2.55,.08,red);
  }
}


// Reuse the seasonal grove shader for trees rooted on the added surfaces.
function plant(geo,x,y,z,h,type){
  const seed=.11+.73*abs(sin(x*7.788+z*3.353));
  geo.templePlants.push([x,y,z,h,type,seed]);
  geo.travel.mark(x,z,h*.45,y+h*1.12);
}
// Each section is [fraction of height, radius, colour on its upper side, snow].
// Irregular perimeters keep the rock lips and leaves away from perfect circles.
const {cos,sin,PI,abs,max,min,ceil}=Math;
function strata(b,n,x,y,z,w,h,d,profile,seed=1,lean=0){
  const rings=profile.map(([p,r],j)=>Array.from({length:n},(_,i)=>{
    const a=i*PI*2/n+seed;
    const q=r*(1+.125*sin(a*3+seed)+.062*sin(a*7+j));
    return [x+w*(q*cos(a)+p*lean),y+h*(p+.043*sin(a*3+seed+j*.5)),z+d*q*sin(a)];
  }));
  for(let i=0;i<n;i++){
    const k=(i+1)%n,top=rings.at(-1);
    for(let j=1;j<rings.length;j++){
      const p=rings[j-1],q=rings[j];
      b.quad(p[i],p[k],q[k],q[i],profile[j-1][2],profile[j-1][3]);
    }
    b.tri(top[i],top[k],[x+w*lean,y+h*profile.at(-1)[0],z],profile.at(-1)[2],profile.at(-1)[3]??true);
  }
}
function brush(b,l,x,y,z,r,k){
  const tone=[0x557847,0x618448,0x476840,0x72934f,0x577945][k%5];
  strata(b,l?7:5,x,y,z,r,r,r*.84,[[-.24,.69,0x384e2d,-2],[.35,1,tone,-2],[.6,.7,tone,true],[.72,.33,0x809658]],k);
  if(l===2)for(let j=0;j<8;j++){
    const t=j*2.4+k,X=x+cos(t)*r*.67,Z=z+sin(t)*r*.57;
    for(let i=0;i<3;i++){
      const a=t+i*2.1,u=r*cos(a),v=r*sin(a),Y=y+r*(.38+.092*sin(t));
      const tone=i?0x698451:0x4f7738,tag=(i+2*j)%3?-1:-2;
      const leaf=(f,h,w)=>[X+u*f+v*w,Y+r*h,Z+v*f-u*w];
      b.quad(leaf(0,0,0),leaf(.18,.18,.08),leaf(.39,.266,.036),leaf(.23,.2,-.068),tone,tag);
      b.tri(leaf(.39,.266,.036),leaf(.23,.2,-.068),leaf(.46,.24,-.014),tone,tag);
    }
  }
}
function pine(b,l,x,y,z,r,k){
  const a=k*2.4;
  b.bar([x,y-.48*r,z],[x+r*.1,y+r*.91,z],.067*r,.069*r,0x594739);
  const n=l?5:3;
  for(let i=0;i<n;i++){
    const h=r*(.56+i*.45/n),w=r*(.37-i*.106/n),t=a+i*2.4;
    const X=x+.1*r+w*.64*cos(t),Z=z+w*.66*sin(t);
    b.bar([x+r*.05,y+h-r*.17,z],[X,y+h,Z],.045*r,.047*r,0x61482d);
    const tone=[0x426848,0x517548,0x456447,0x678956][(k+i)%4];
    strata(b,l?8:5,X,y+h,Z,w,w*1.06,w*.88,[[-.46,.27,0x374d38,-2],[-.14,.91,0x3b5d3b,-2],[.14,1,tone,true],[.42,.53,tone]],t);
  }
}

// Grade the smaller spring court in strips shared with its rounded corners.
function slope(b,l,geo,X,Y,Z,a,c,s,t,run){
  const n=ceil(Math.hypot(a[0]-c[0],a[1]-c[1])/(l?3.3:6));
  const point=(i,j)=>{
    const x=a[0]+(c[0]-a[0])*i/n,z=a[1]+(c[1]-a[1])*i/n;
    if(!j)return [x,0,z];
    const u=(j-1)/4,r=.24+u*(run-.24+1.3*sin(.2*z+.3*x));
    const U=x+s*r,V=z+t*r,foot=geo.ground(X+U,Z+V)-Y;
    const y=-1.85*(1-u)+(foot-2.41)*u+(1.21*sin(.21*x+.26*z)+.57*cos(3*u+z+x))*sin(PI*u);
    return [U,y,V];
  };
  for(let i=0;i<n;i++){
    for(let j=0;j<5;j++){
      const p=point(i,j),q=point(i+1,j),r=point(i+1,j+1),v=point(i,j+1);
      const tone=[0x717e4a,0x6e7b47,0x798352,0x6b7947,0x76804e][(i+2*j)%5];
      b.quad(p,q,r,v,j?tone:0x968e7f,j?-3:false);
      if(j===0&&l){
        for(let k=0;k<3;k++){
          const line=(u,h)=>[p[0]+(q[0]-p[0])*u+s*(.04+.13*h),-h,p[2]+(q[2]-p[2])*u+t*(.04+.13*h)];
          const h=k*.61;
          b.quad(line(.01,h+.02),line(.99,h+.02),line(.99,h+.58),line(.01,h+.58),[0xa29e90,0xb3ac9b,0xaba592][(i+k)%3]);
        }
      }
      if(j>=1&&j<=4){
        const k=Math.floor(abs(p[0]*5+p[2]*17)+j*7);
        const [x,y,z]=p.map((v,t)=>v*.56+q[t]*.44),bend=sin(k*2.39);
        if(l&&(k%5<=1||j===2&&k%4!==0)){
          const size=1.87+.6*bend;
          if(k%7===0)strata(b,7,x,y-size*1.35,z,size,size*1.89,size*.88,
            [[-.87,.97,0x727367],[.7,1,0x979688,true],[1,.64,stone]],k);
          else brush(b,1,x,y-size*.23,z,size,k);
        }
      }
    }
  }
  for(const i of [0,n])for(let j=0;j<5;j++){
    const p=point(i,j),q=point(i,j+1);
    b.quad(p,q,[q[0],-50,q[2]],[p[0],-50,p[2]],j?0x707b4d:stone,j?-3:false);
  }
}
function gardenWall(b,l,x,y,z,dx,dz){
  const end=(u,h)=>[x+dx*u,y+h,z+dz*u];
  b.bar(end(0,.99),end(1,.99),.57,2.02,0xe3c58a);
  b.bar(end(0,.22),end(1,.22),.68,.48,0x827b6e);
  for(const s of [-1,1]){
    const p=u=>[x+dx*u+(dz?.57*s:0),y+2,z+dz*u+(dx?.57*s:0)];
    b.quad(p(0),p(1),end(1,2.37),end(0,2.37),tile,true);
    if(l)b.bar(p(0),p(1),.12,.21,0x4d5957);
  }
  b.bar(end(0,2.35),end(1,2.35),.2,.19,0x596b66);
}
// Snow sits on treads, slanted caps and nosings. The vertical joints remain
// visible on both approaches to the returning flights.
function flight(b,l,x,y,z,dx,dz,drop,width){
  const run=Math.hypot(dx,dz),n=l?ceil(drop/.22):5;
  const p=(t,k,h)=>[x+t*dx+k*dz/run,y+h,z+t*dz-k*dx/run],half=width/2;
  for(let j=0;j<n;j++){
    const a=j/n,c=(j+1)/n,h=-drop*a;
    b.quad(p(a,half,h),p(a,-half,h),p(c,-half,h),p(c,half,h),0xcac9bc,true);
    b.quad(p(c,half,h),p(c,-half,h),p(c,-half,-c*drop),p(c,half,-c*drop),0xacb2b2);
    if(l)b.quad(p(c,half,h),p(c,-half,h),p(c+.044/run,-half,h-.034),p(c+.044/run,half,h-.034),0xdaddd8,true);
  }
  for(const s of [-half,half]){
    const f=Math.sign(s);
    b.quad(p(0,s,0),p(1,s,-drop),p(1,s,-drop-.08),p(0,s,-drop-.08),0x858f91);
    if(l)for(let i=0;i<6;i++){
      const h=((i+.06)/6-1)*drop,t=((i+1)/6-1)*drop;
      const pos=(a,H)=>p(min(a,-H/drop),s+f*.011,H);
      for(let j=0;j<7-i;j++){
        const a=max(0,(j-(i%2)*.5)/6),c=a+(i%2&&j===0?.078:.162);
        if(a>=-h/drop)break;
        b.quad(pos(a,h),pos(c,h),pos(c,t),pos(a,t),[0xa1abae,0xadb5b6,0x9fa8aa][(i+j)%3]);
      }
    }
    const rail=(h,w,d)=>{
      b.bar(p(0,s,h),p(1,s,h-drop),w,d,0xc4c8c5);
      const top=h+d*.5*Math.hypot(1,drop/run)+.014;
      b.quad(p(0,s-w*.53,top),p(0,s+w*.53,top),
        p(1,s+w*.53,top-drop),p(1,s-w*.53,top-drop),0xd3d6d1,true);
    };
    rail(.04,.38,.51);
    if(!l)continue;
    rail(.88,.21,.24);
    const count=ceil(run/2.45);
    for(let i=0;i<=count;i++){
      const [u,H,v]=p(i/count,s,-drop*i/count);
      b.lathe(6,[[H,.21,0xb3bcbd],[H+.34,.17,0xc4c8c5],[H+1.03,.17,0xb0b8b9],
        [H+1.07,.22,0xcad0ce,true],[H+1.18,.13,0xd3d6d1,true]],u,v);
    }
  }
}

function monastery(scene,geo){
  const x=-4635,H=125,Z=220,w=38;
  // The five axial halls and seven-bay triple eaves follow Lingyin Temple's
  // account. Court levels and auxiliary ranges are fitted to the local DEM.
  const rows=[
    ['天王殿',302,115,31,18,5,[[6.4,1.88],[11,5]],286,320],
    ['大雄宝殿',244,125,50,34,7,[[10,2.7],[16,2.6],[23.8,8.56]],221,269],
    ['药师殿',189,137,41,25,7,[[8,2.29],[14,6.1]],172,208],
    ['直指堂',143,154,34,20,5,[[7.8,2.21],[13,5.2]],129,159],
    ['华严殿',99,175,38,23,5,[[8.2,2.14],[14,6.2]],84,115]
  ];
  for(const [i,[name,z,h,width,depth,count,tiers,a,c]] of rows.entries()){
    geo.reserves.push([x,z,46,(c-a)*.94+12]);
    geo.travel.mark(x,z,Math.hypot(width,depth)*.52,h+tiers.at(-1)[0]+tiers.at(-1)[1]+2);
    geo.shadow(x,z,width*.7,depth*.8);
    for(const s of [-1,1])geo.travel.mark(x+32*s,z,19,h+6.3);
    const sign=i===1?['大雄宝殿',20.12,12.66,9.5,3]:null;
    install(scene,'灵隐寺 · '+name,x,h,z,(b,l)=>{
      sanctuary(b,l,{width,depth,count,tiers,ochre:true,stairs:[1.6,1.28,2.66]});
    },sign,i===1?244:106);
  }
    const grades=[];
    for(const [i,[,z,h,,,,,a,c]] of rows.entries()){
      const stop=i?rows[i-1][7]:329,flights=[2,3,3,4,5][i];
      const rise=(h-(i?rows[i-1][2]:112))/flights;
      grades.push([a,h-1.28],[c,h-1.28-rise*.5]);
      for(let j=1;j<flights;j++)grades.push([c+(stop-c)*j/flights,h-1.28-rise*(j+.5)]);
    }
    grades.push([329,110.72]);grades.sort((a,b)=>a[0]-b[0]);
    const grade=z=>{
      const i=grades.findIndex(([a])=>a>=z+Z);
      if(i<=0)return grades[i<0?grades.length-1:0][1]-H;
      const [a,u]=grades[i-1],[c,v]=grades[i];
      return u+(v-u)*(z+Z-a)/(c-a)-H;
    };
  // One contour follows the five courts. Each section reaches the same
  // graded edge irrespective of which terrace is higher at a stair joint.
  const rim=[];
  const bank=(u,v,s,t,f)=>{
    const a=.18*u+.095*v,b=.25*u+.18*v;
    const span=s*(s<0?20:38)+s*(4.7*cos(a)+2.7*sin(b));
    const U=u+s*.23+f*span;
    const V=v+t*.23+f*t*(t<0?24+3.1*cos(b):5.1+.65*sin(a));
    const terrain=geo.surface(x+U,Z+V)-H;
    const bulge=(1-f)*(1-f)*(1+1.82*f);
    const noise=sin(f*PI)*(1.25*sin(a+sin(.24*U))+.66*cos(b+1.3*f));
    const y=terrain+(grade(v)-2.92-terrain)*bulge+noise-1.23*f**4;
    return [U,y,V];
  };
  // Keep all tree roots on the same triangulation as the banks. This also
  // allows trees to appear on the sloping shoulders beyond the upper court.
  function section(u,v,s,t){
    const row=Array.from({length:8},(_,j)=>bank(u,v,s,t,j/7));
    rim.push(row);
  }
  const levels=[2,3,3,4,5];
  const breaks=rows.flatMap(([,z,h,,,,,a,c],i)=>{
    const stop=i?rows[i-1][7]:329;
    return [a,...Array.from({length:levels[i]},(_,j)=>c+j*(stop-c)/levels[i])];
  }).concat(329).sort((a,b)=>a-b);
  const cuts=breaks.slice(1).flatMap((c,i)=>{
    const a=breaks[i],n=ceil((c-a)/3.3);
    return Array.from({length:n},(_,j)=>a-Z+(c-a)*j/n);
  }).concat(109);
  for(const s of [1,-1]){
    const v=s>0?109:-136;
    for(const a of s>0?cuts:cuts.slice().reverse())section(w*s,a,s,0);
    for(let j=1;j<=7;j++)section(w*s,v,s*cos(j*PI/14),s*sin(j*PI/14));
    for(let j=1;j<=24;j++)section(s*w*(1-j/12),v,0,s);
    for(let j=1;j<7;j++)section(-w*s,v,-s*sin(j*PI/14),s*cos(j*PI/14));
  }
  rim.push(rim[0]);
  for(let i=0;i<rim.length-1;i++)for(let j=1;j<7;j++){
    const seed=abs(sin(i*71.31+j*13.72));
    if(seed<.81||j===1&&seed<.97)continue;
    const a=rim[i][j],c=rim[i+1][j],d=rim[i][j+1];
    const tx=.12+.67*abs(cos(i*9.6-j*.82)),tz=(1-tx)*seed;
    const [u,y,v]=a.map((p,k)=>p+tx*(c[k]-p)+tz*(d[k]-p));
    if(v>=108)continue;
    const X=x+u,V=Z+v,B=max(geo.surface(X,V),H+y),size=abs(cos(i*4.98+j*27.21));
    const large=seed>.963&&j>=2,kind=large?(i%4===0?5:1):6+(i+j)%2;
    const height=large?8+9*size:2.2+4.4*size;
    plant(geo,X,B-.17*height,V,height,kind);
  }
  const bankMesh=(b,l)=>{
    for(let i=0;i<rim.length-1;i++)for(let j=0;j<7;j++){
      const a=rim[i][j],c=rim[i+1][j],d=rim[i+1][j+1],e=rim[i][j+1];
      b.quad(a,c,d,e,0x748250,-3);
      if(j===0&&a[0]!==c[0]&&a[2]!==c[2]){
        const p=[Math.sign(a[0])*w,a[2]>0?-14.28:48.72,a[2]>0?109:-136];
        b.tri(a,c,p,0x969991);
      }
      if(l&&j>0&&j<6&&(i*3+j*7)%17===0){
        const r=1.27+.98*abs(sin(i*.75));
        strata(b,7,a[0],a[1]-r*1.52,a[2],r,r*1.9,r*.89,
          [[-.87,.97,0x727367],[.7,1,0x979688,true],[1,.64,stone]],i+j);
      }
    }
  };
  function faceWall(b,l,a,c,y,s,t){
    const n=ceil(Math.hypot(c[0]-a[0],c[1]-a[1])/3.3);
    for(let i=0;i<n;i++){
      const p=(u,d=0)=>[a[0]+(c[0]-a[0])*u+s*d,y,a[1]+(c[1]-a[1])*u+t*d];
      const A=p(i/n),C=p((i+1)/n);
      b.quad(A,C,bank(C[0],C[2],s,t,0),bank(A[0],A[2],s,t,0),0x858d88);
      if(l)for(let j=0;j<8;j++){
        const stone=(u,k)=>{
          const [X,Y,V]=p((i+u)/n,.08+.085*k);
          return [X,Y-k,V];
        };
        const h=j*.61;
        b.quad(stone(.006,h+.02),stone(.994,h+.02),stone(.994,h+.58),stone(.006,h+.58),
          [0xa2a59d,0x9fa4a1,0xb0afa9][(i+j)%3]);
      }
    }
  }
  install(scene,'灵隐寺 · 连院台地',x,H,Z,(b,l)=>{
    const terrace=(a,c,y,drop)=>{
      const d=c-a,z=(c+a)/2;
      pad(b,0,y,z,2*w,d,0xb6b09e);
      b.quad([-w,y,c],[w,y,c],[w,y-drop-.1,c],[-w,y-drop-.1,c],0x868f92);
      if(l){
        const n=drop<.06?0:ceil(drop/.76);
        for(let i=0;i<n;i++){
          const h=y-drop*i/n,t=h-drop/n+.049;
          for(let j=-w;j<w;){
            const k=min(w,j+(j===-w&&i%2?1.52:3.1));
            b.quad([j,h,c+.02],[k-.036,h,c+.02],[k-.036,t,c+.02],[j,t,c+.02],
              [0xa4adb0,0xb2babc,0xabb6b7,0xb8bfbc][(Math.floor(j+w)+i)%4]);j=k;
          }
        }
      }
      for(const s of [-1,1]){
        if(drop>.5){
          block(b,s*29,y-.09,c-.12,18,.21,.96,0xa9b4b6);
          pad(b,s*29,y+.03,c-.12,18,.96,0xc7cecd);
        }
        faceWall(b,l,[s*w,a],[s*w,c],y,s,0);
        gardenWall(b,l,s*(w-1),y,a,0,d);
      }
    };
    for(const [i,[,z0,h,width,depth,,,a0,c0]] of rows.entries()){
      const a=a0-Z,c=c0-Z,y=h-H-1.28,z=z0-Z;
      const stop=i?rows[i-1][7]-Z:109;
      const flights=[2,3,3,4,5][i],rise=(h-(i?rows[i-1][2]:112))/flights,d=(stop-c)/flights;
      terrace(a,c,y,rise);
      for(const s of [-1,1]){
        gallery(b,l,s*32,y,z,min(31,c-a-9),-s);
        const g=width*.5+2.5;
        if(g<25){
          const u=s*(g+1);
          for(let j=0;j<3;j++){
            const v=z+(j-1)*depth*.38;
            pad(b,u,y+.035,v,3.8,depth*.37,0x778855);
            if(j===1)pine(b,l,u,y,v,7+i*.48,i*2+(s+1)/2);
            else brush(b,l,u,y,v,1.85,i+j);
          }
        }
        gardenWall(b,l,s*24,y,c-.4,s*13,0);
        if(i===0||i===4)gardenWall(b,l,s*(i?0:5),y,(i?a:c)+(i?.5:-.5),s*(i?37:18.65),0);
      }
      if(l){
        const v=z+depth/2+3.31,steps=ceil((c-v)/1.12);
        for(let j=0;j<steps;j++)for(let k=-3;k<=3;k++)
          pad(b,k*1.87,y+.04,v+(c-v)*(j+.5)/steps,1.82,(c-v)/steps-.045,0xd4cdb8);
        for(const s of [-1,1])pad(b,21*s,y+.04,c-2.18,16,2.56,0xc8c2ac);
      }
      // Low southern courts use short axial stairs. On the steep upper
      // hillside mirrored returning flights distribute the climb sideways.
      const transverse=i>=2;
      for(let j=0;j<flights;j++){
        const v=c+j*d,Y=y-rise*j;
        terrace(v,v+d,Y-rise,j+1===flights?.03:rise);
        if(!transverse){
          flight(b,l,0,Y,v,0,d-.76,rise,i?13:8.6);
        }else{
          for(const s of [-1,1]){
            const start=j%2?15:5,end=j%2?5:15;
            flight(b,l,s*start,Y,v+d*.5,s*(end-start),0,rise,d-.48);
            // A flush upper landing and a lower return on each side.
            const u=j%2?17:3;
            block(b,s*u,Y-rise*.5-.05,v+d*.5,4,rise,d-.03,0xabb4b6);
            block(b,s*u,Y-.136,v+d*.5,4.18,.25,d+.07,0xc0c6c4);
            pad(b,s*u,Y,v+d*.5,4.22,d+.11,0xd2d7d4);
          }
        }
        for(const s of [-1,1]){
          const side=transverse?27:23;
          pad(b,s*side,Y-rise+.05,v+d*.5,transverse?13:24,d-.18,0x788756);
          if((j+i)%2===0)pine(b,l,s*side,Y-rise,v+d*.5,6.55+i*.5,i+j+(s+1)/2);
          for(let k=0;k<(l?3:1);k++)brush(b,l,s*(side+4.1*(k-1)),Y-rise,v+d*.48,1.65+.42*sin(i+j+k),i+j+k);
        }
      }
    }
    bankMesh(b,l);
    faceWall(b,l,[-w,-136],[w,-136],48.72,0,-1);
    faceWall(b,l,[-w,109],[w,109],-14.28,0,1);
  },null,248);
}

// The painted stone tiger at Dicui cliff, distinct from the group uphill.
function tiger(b,l,x,y,z){
  const fur=0x98715a,ash=0xbfb09c,ochre=0xa97f62,umber=0x544336,ink=0x3c322d,deep=0x2c2722;
  const p=(u,h,w)=>[x+u,y+.03+h,z+w];
  const mix=(a,c,t)=>a.map((v,k)=>v+(c[k]-v)*t);
  const n=l===2?18:10,ang=i=>i*2*PI/n;
  // Join successive cross sections including the taper from the ankle into the toes.
  function skin(m,pt,paint){
    for(let j=0;j<m-1;j++)for(let i=0;i<n;i++){
      const [c,t]=paint(j,ang(i+.5));
      b.quad(pt(j,i),pt(j,i+1),pt(j+1,i+1),pt(j+1,i),c,t||-8);
    }
    for(const j of [0,m-1])for(let i=1;i<n-1;i++)b.tri(pt(j,0),pt(j,i),pt(j,i+1),paint(j?j-1:0,0)[0],j?-7:-8);
  }
  // Profile from rump to raised shoulder, narrowing under the flank.
  // Each band is a section of the surface itself, with a different width,
  // reach and lateral sweep on each flank.
  const shape=[[-1.52,1.17,.96,.11],[-1.4,1.42,.85,.34],[-1.18,1.56,.78,.446],
    [-.88,1.635,.811,.446],[-.68,1.66,.832,.41],[-.45,1.676,.759,.399],
    [-.21,1.69,.70,.433],[.055,1.71,.64,.47],[.25,1.74,.63,.489],
    [.49,1.80,.65,.492],[.705,1.91,.68,.484],[.876,2.046,.737,.45],
    [1.025,2.132,.822,.399],[1.2,2.167,1.04,.327],[1.36,2.13,1.39,.196]];
  function ring(j,i,t){
    const a=ang(i),k=cos(a),q=sin(a),f=q*.63;
    const drape=u=>.04*sin(u*12+q*3)+(.061-.07*u)*q*q+.047*q*sin(f+u*5.3);
    const section=h=>{
      const [u,v,w,d]=shape[h];
      return [u+drape(u)*(.98-k*k),v*(.5+.5*k)+w*(.5-.5*k),d*q+max(0,u-.58)*.204];
    };
    return mix(section(j),section(j+1),t);
  }
  for(let j=0;j<shape.length-1;j++)for(let i=0;i<n;i++){
    const curve=k=>{
      const a=ang(k),s=sin(a),c=cos(a),q=sin(j*1.74+s*1.3);
      const t=.42+.165*sin(j*2.19+2.7*c+s*.6)+.073*sin(4*c+2.11*j);
      const w=(.079+.09*(1+q))*max(0,min(1,(c+.52+.46*sin(j*4+s))*2.8));
      return [0,t-w*.45,t+w*.55,1].map(r=>p(...ring(j,k,r)));
    };
    const v=curve(i),w=curve(i+1),h=cos(ang(i+.5));
    for(let k=0;k<3;k++)b.quad(v[k],w[k],w[k+1],v[k+1],k===1?(j%3?ink:umber):h<-.74?ash:j%4===2?fur:ochre,h>.44?-7:-8);
  }
  for(const end of [0,1]){
    const j=end?shape.length-2:0;
    for(let i=1;i<n-1;i++)b.tri(...[0,i,i+1].map(k=>p(...ring(j,k,end))),fur,-8);
  }
  // Near foreleg extended, far foreleg bearing the chest. Rear hocks fold
  // in opposite directions. Toes sink a few centimetres into the rough ledge.
  for(const s of [-1,1])for(const fore of [false,true]){
    const near=s>0,ankle=fore?(near?1.545:1.00):near?-1.83:-.77;
    const offset=s*(fore?.263:.256),r=fore?.182:.159;
    const leg=fore?[
      [.72,1.65,.18,.102],[.754,1.48,.294,.161],[.79,1.23,.349,.242],[.858,.979,.298,.23],
      [near?1.004:.93,.795,.212,.20],[near?1.24:.965,.519,.168,.159],[ankle-.058,.239,.142,.136]
    ]:near?[
      [-1.01,1.528,.18,.125],[-1.08,1.364,.306,.165],[-1.14,1.10,.371,.19],[-1.23,.858,.321,.218],
      [-1.423,.665,.279,.186],[-1.72,.437,.194,.141],[-1.833,.224,.124,.128]
    ]:[
      [-1.16,1.455,.18,.18],[-1.124,1.214,.334,.211],[-.99,.926,.322,.244],[-.818,.744,.212,.201],
      [-.83,.52,.181,.169],[-.88,.367,.143,.136],[-.845,.211,.139,.14]
    ];
    leg.push([ankle,.146,r*.94,r*.86],[ankle+.088,.123,r*1.38,r*1.035],
      [ankle+.113,.057,r*1.49,r*1.11],[ankle+.115,-.093,r*1.36,r]);
    const foot=(j,i)=>{
      const [u,h,rx,rz]=leg[j],a=ang(i);
      return p(u+rx*cos(a),h,offset+rz*sin(a)+(fore?.086:.024)*min(h,1.3));
    };
    skin(leg.length,foot,(j,a)=>[j>6?0x917153:j>3?0xa07c60:fur,-8]);
    for(const [j,f] of (fore?[[1,.6],[2,.4],[3,.45],[4,.32]]:[[1,.32],[2,.51],[3,.15],[3,.82],[4,.61],[5,.76]])){
      const band=(k,q)=>{
        const a=k*PI/9,front=fore?.35:-.47;
        const d=f+.19*cos(a*2+f*3)+front*sin(a)+q*.18*sin(a);
        const [u,h,rx,rz]=mix(leg[j],leg[j+1],max(.002,min(.998,d)));
        return p(u+(rx+.007)*cos(a),h,offset+s*(rz+.007)*sin(a)+(fore?.086:.024)*min(h,1.3));
      };
      for(let k=1;k<9;k++)b.quad(band(k,0),band(k+1,0),band(k+1,1),band(k,1),j>3?0x6c5742:umber,-8);
    }
    for(const t of [-1,0,1]){
      const a=ankle+.113+1.489*r*Math.sqrt(1-(t*.453)**2),w=offset+t*r*.51;
      b.tri(p(a+.008,-.017,w-.012),p(a+.008,.064,w+.009),p(ankle+.25,.136,w),umber);
    }
  }
  // The head turns toward the visitor. The muzzle, nose bridge, brow and
  // cheek planes share vertices. Short narrow eye slits sit below the brow.
  const face=(u,h,v)=>p(1.202+u*.814+v*.581,h+.129*v,.157-u*.581+v*.814);
  const rows=[
    [1.488,.143,-.05,.21,.263,.28],[1.527,.223,-.107,.267,.407,.453],
    [1.555,.303,-.144,.326,.519,.544],[1.668,.338,-.177,.325,.49,.518],
    [1.697,.395,-.187,.337,.534,.579],[1.796,.404,-.162,.359,.526,.586],
    [1.857,.394,-.168,.345,.452,.521],[1.967,.363,-.169,.336,.389,.44],
    [2.055,.376,-.176,.387,.426,.431],[2.161,.33,-.168,.296,.349,.375],
    [2.222,.247,-.114,.168,.244,.271],[2.24,.122,-.03,.064,.105,.126]];
  const pt=(s,j,k)=>{
    const [h,w,d,a,c,v]=rows[j],t=[0,.39,.716,.935,1,.78,0][k],lift=k===2&&j===8?.063:k===2&&j===7?.032:0;
    return face(s*w*t,h+lift-(j<=3&&k===2?.034:j<=3&&k===1?.004:0),[v,c,a,.56*a+.44*d,d*.27,d,d-.064][k]);
  };
  for(const s of [-1,1]){
    for(let j=0;j<rows.length-1;j++)for(let k=0;k<6;k++){
      const c=j===2&&k<2?0x41332c:j===7&&k===1?umber:
        j===0||j<6&&k<2||j<5&&k<3?ash:j===8?0xa78d66:fur;
      b.quad(pt(s,j,k),pt(s,j,k+1),pt(s,j+1,k+1),pt(s,j+1,k),c,j>=9?-7:-8);
    }
    for(let k=0;k<6;k++)b.tri(face(0,2.237,0),pt(s,11,k),pt(s,11,k+1),fur,-7);
    const F=(a,h,v)=>face(s*a,h,v);
    const patch=(c,...verts)=>{for(let i=1;i<verts.length-1;i++)b.tri(F(...verts[0]),F(...verts[i]),F(...verts[i+1]),c,-8)};
    patch(ink,[.097,2.015,.445],[.167,2.067,.449],[.233,2.081,.406],[.279,2.056,.371],[.225,2.002,.407],[.159,1.984,.428]);
    patch(0x957242,[.119,2.02,.444],[.209,2.064,.433],[.256,2.069,.405],[.204,2.011,.429],[.16,2.006,.443]);
    patch(deep,[.162,2.043,.449],[.195,2.057,.444],[.192,2.016,.443],[.169,2.014,.448]);
    patch(umber,[.049,2.105,.42],[.231,2.162,.351],[.193,2.124,.415]);
    patch(umber,[.116,1.916,.47],[.158,1.975,.416],[.284,1.987,.354],[.22,1.947,.398]);
    for(let i=0;i<3;i++){
      const j=4+i;
      const A=pt(s,j,2),B=pt(s,j+1,3),C=pt(s,j+2,4);
      const lift=v=>[v[0]+s*.011,v[1],v[2]+.006];
      b.quad(lift(A),lift(B),lift(mix(B,pt(s,j+2,3),.43)),lift(mix(A,pt(s,j+1,2),.23)),ink,-8);
      b.tri(lift(B),lift(C),lift(mix(B,pt(s,j+2,3),.43)),ink,-8);
    }
    for(let j=8;j<=10;j++){
      const L=k=>{const [a,h,v]=pt(s,j,k);return [a+.005,h+.005,v+.006]};
      b.tri(L(0),L(1),mix(L(0),pt(s,j+1,0),.31),umber,j===8?-8:-7);
    }
    patch(0x594136,[0,1.769,.603],[.106,1.826,.564],[.082,1.849,.559],[0,1.858,.563]);
    patch(ink,[0,1.645,.541],[.011,1.681,.589],[.011,1.772,.606],[0,1.78,.607]);
    patch(0xb8a485,[.011,1.696,.588],[.015,1.755,.609],[.101,1.807,.575],[.185,1.748,.522],[.145,1.685,.554]);
    for(let i=0;i<3;i++){
      const u=.044+i*.034,d=.601-i*.019;
      patch(0x756254,[u,1.727,d],[u+.014,1.736,d],[u+.022,1.722,d]);
    }
    patch(umber,[.255,2.10,.06],[.457,2.155,-.065],[.448,2.258,-.16],[.368,2.294,-.184],[.269,2.199,-.081]);
    patch(fur,[.255,2.10,-.165],[.457,2.155,-.065],[.448,2.258,-.16],[.368,2.294,-.184],[.269,2.199,-.081]);
    patch(0x75614e,[.306,2.129,.031],[.422,2.178,-.031],[.409,2.243,-.108],[.349,2.214,-.071]);
  }
  const curve=new T.CatmullRomCurve3([[-1.29,1.23,-.075],[-1.574,.993,.026],[-1.867,.602,.057],[-2.084,.351,.139],[-2.367,.326,.233],[-2.544,.459,.258],[-2.576,.541,.248]].map(q=>new T.Vector3(...q)));
  const m=l===2?38:18;
  const tail=(j,i)=>{
    const f=j/m,a=ang(i),u=curve.getPointAt(f),v=curve.getTangentAt(f);
    const r=(.113-.047*f)*min(1,(1.03-f)*11);
    return p(u.x-v.y*r*cos(a),u.y+v.x*r*cos(a),u.z+r*sin(a));
  };
  skin(m+1,tail,j=>[(j*8/m)%1<.37||j===m-1?umber:ochre,-8]);
}
// Complete the two exposed outer corners with rounded earth shoulders.
// Endpoints use exactly the same grading and elevations as slope().
function shoulder(b,l,geo,X,Y,Z,s,u,v,t,run,d){
  const point=(i,j)=>{
    if(!j)return [u,0,v];
    const a=i*PI/12,f=(j-1)*.25;
    const radius=(r)=>.24+f*(r-.24+1.3*sin(.2*v+.3*u));
    const x=u+s*radius(run)*cos(a),z=v+t*radius(d)*sin(a);
    const g=geo.ground(X+x,Z+z)-Y;
    const y=-1.85*(1-f)+(g-2.41)*f+(1.21*sin(.21*u+.26*v)+.57*cos(3*f+v+u))*sin(PI*f);
    return [x,y,z];
  };
  for(let i=0;i<6;i++)for(let j=0;j<5;j++){
    const p=point(i,j),q=point(i+1,j),r=point(i+1,j+1),a=point(i,j+1);
    if(!j)b.tri(p,r,a,0x978e79);
    else b.quad(p,q,r,a,[0x727f4a,0x718454,0x687e46][(i+j)%3],-3);
    if(l&&j>1&&(i*j)%5<3)brush(b,l,p[0],p[1]-.36,p[2],1.58+.52*cos(i+j),i+j);
  }
}
// A glass-covered well on the raised retaining wall and a separate lower
// basin. The carved mask on the pool wall is distinct from Chen's stone tiger.
function springWater(b,l){
  const x=3,z=6.42,W=4.42,D=6.24,slate=0x7a817c,ash=0x888882;
  const stonework=[0xa2a299,0x989a94,0x96938d,0x858986,0xaaa99e];
  const corners=[[x-W,z],[x+W,z],[x+W,z+D],[x-W,z+D]];
  const water=-.76;
  const side=(a,c,k)=>{
    const [u,v]=a,dx=c[0]-u,dz=c[1]-v,d=Math.hypot(dx,dz),X=dx/d,Z=dz/d;
    const p=(t,y,a=0)=>[u+t*X+Z*a,y,v+t*Z-X*a];
    const beam=(h,w,g,col)=>b.bar(p(-.24,h,.12),p(d+.24,h,.12),w,g,col);
    beam(-.443,.31,.995,0x475249);
    const n=Math.round(d/1.12);
    for(let j=0;j<3;j++){
      const y=-.912+j*.317;
      for(let i=0;i<n+j%2;i++){
        const a=max(0,d*(i-.5*(j%2))/n),c=min(d,d*(i+1-.5*(j%2))/n)-.014;
        const t=-.046-.006*sin(2*i+j);
        b.quad(p(a,y,t),p(c,y,t),p(c,y+.304,t),p(a,y+.304,t),j===0?0x556452:stonework[(i*3+j+k)%5],-13);
        if(l===2&&j===0)for(let m=0;m<7;m++){
          const f=a+(c-a)*(m+.1)/7;
          b.tri(p(f,y,t-.006),p(f+.077,y,t-.006),p(f+.027,y+.25+.079*sin(31*m+i),t-.006),0x4c5441,-13);
        }
      }
    }
    beam(.082,.338,.123,slate);
    beam(.173,.268,.064,0xa6a397);
    beam(.654,.302,.117,0x858782);
    b.quad(p(-.264,.718,.29),p(d+.264,.718,.29),p(d+.264,.718,-.05),p(-.264,.718,-.05),0xb0b1aa,true);
    const sections=k%2?3:4;
    for(let j=0;j<=sections;j++){
      const s=(d+.24)*j/sections-.12;
      b.bar(p(s,.164,.12),p(s,.68,.12),.237,.237,ash);
      if(!l||j===sections)continue;
      const f=s+.117,span=(d+.24)/sections-.234,N=Math.round(span/.445);
      // Open quatrefoils in the pierced, waist-high limestone balustrade.
      for(let i=0;i<N;i++){
        const mid=f+span*(i+.5)/N,w=span/(2*N);
        const rim=(j,outer,t)=>{
          const a=j*PI/12,c=cos(a),r=sin(a);
          const scale=outer?1/max(abs(c),abs(r)):.772-.146*cos(4*a);
          return p(mid+w*c*scale,.4+.2*r*scale,t);
        };
        const count=l===2?24:8;
        for(let m=0;m<count;m++){
          const a=24*m/count,c=24*(m+1)/count;
          for(const t of [-.006,.246])b.quad(rim(a,0,t),rim(c,0,t),rim(c,1,t),rim(a,1,t),m%4?0x949793:0xa7a9a0);
          b.quad(rim(a,0,-.006),rim(c,0,-.006),rim(c,0,.246),rim(a,0,.246),0x626962);
        }
      }
    }
  };
  corners.forEach((a,i)=>side(a,corners[(i+1)%4],i));
  b.quad(...corners.map(([u,v])=>[u,water,v]),0x819e8e,-10);
  // The mouth is a small outlet, not the source of the spring.
  const metal=0x53574f,brow=0x777b6b,black=0x292e2b;
  const at=(u,h,v)=>[x+u,-.34+h,z+.085+v];
  const dot=(u,v,y,w,h,c)=>b.lathe(l===2?12:7,[[y-.34-h,w*.29,c],[y-.34-h*.7,w*.83,c],
    [y-.34,w,c],[y-.34+h*.71,w*.77,c],[y-.34+h,w*.21]],x+u,z+.085+v);
  dot(0,.012,.035,.212,.181,metal);
  dot(0,.168,-.057,.113,.089,black);
  dot(0,.154,-.116,.119,.036,metal);
  for(const s of [-1,1]){
    dot(.169*s,.005,.187,.064,.064,metal);
    dot(.132*s,.11,.004,.082,.095,metal);
    dot(.059*s,.193,.002,.071,.057,brow);
    if(l){
      dot(.088*s,.181,.079,.036,.022,black);
      dot(.086*s,.2,.076,.014,.012,0xb3aa8a);
      b.bar(at(.024*s,.095,.199),at(.151*s,.156,.136),.044,.032,brow);
      for(let i=0;i<3;i++)b.bar(at(.115*s,.048-i*.049,.172),at(.219*s,.081-i*.054,.105),.024,.023,brow);
    }
  }
  dot(0,.228,.045,.052,.028,black);
  const stream=(t,j)=>{
    const a=j*PI/4,r=.023-.012*t+.003*sin(t*28.);
    return [x+r*cos(a),-.399-.377*t*t+r*sin(a),z+.332+.16*t];
  };
  for(let i=0;i<11;i++)for(let j=0;j<8;j++){
    const a=i/11,c=(i+1)/11;
    b.quad(stream(a,j),stream(a,j+1),stream(c,j+1),stream(c,j),[0xa9d1ca,0xd4e5dc,0x92b8b0,0x739c9b][j%4],-5);
  }
  if(l)for(let i=0;i<32;i++){
    const r=.019+.093*sin(i*2)**2,u=x+r*cos(i*2.4),v=z+.486+r*sin(i*2.4);
    b.tri([u-.008,water+.005,v],[u+.01,water+.005,v+.012],[u,water+.017+.042*sin(i*12)**2,v+.013],0xe5eff0,-5);
  }
}

function hummock(b,l,x,y,z,h,k){
  let u=x,v=z,H=y;
  const layers=l?11:5;
  for(let j=0;j<layers;j++){
    const r=(j+1)/layers;
    const U=x+h*(.109*sin(r*3.4+k)-.109*sin(k)),V=z+.117*h*r*cos(k),Q=y+h*r;
    b.bar([u,H-.037,v],[U,Q,V],h*(.047-.035*r),h*(.047-.036*r),0x543f31);
    if(j>=layers*.25){
      const t=k+j*2.32,w=h*(.315-.218*r),a=U+w*cos(t),d=V+w*sin(t);
      b.bar([u,H,v],[a,Q+.053*h,d],h*.017,h*.015,0x5e4532);
      for(let i=0;i<(l?4:1);i++){
        const f=i*2.39+t,rad=w*(i?.62:.82);
        const X=a+w*.42*cos(f),Z=d+w*.47*sin(f);
        const c=[0x315340,0x426746,0x47724e,0x516f43][(j+i)%4];
        strata(b,l?7:5,X,Q+h*(.057+.039*cos(f)),Z,rad,.38*rad,rad*.91,
          [[-.64,.32,0x314b32,-2],[-.079,1,c,.45],[.75,.56,c,.87]],f);
      }
    }
    u=U;v=V;H=Q;
  }
}

// Several differently curved sprays share the same root between rocks.
function fronds(b,l,x,y,z,r,k){
  const n=l===2?16:8;
  for(let i=0;i<n;i++){
    const a=k+i*2.389,U=r*cos(a),V=r*sin(a),h=r*(.44+.43*cos(i*31.4+k*7)**2);
    const m=i%3===0?-2:-1,c=[0x375636,0x6c8946,0x597545,0x77914b][i%4];
    const p=(t,w)=>[x+t*U+w*V,y+h*(1.88*t-1.384*t*t-.39*abs(w)),z+t*V-w*U];
    const base=p(0,0),mid=p(.518,0),tip=p(1.,0);
    for(const s of [-1,1]){
      const edge=p(.46,.118*s);
      b.tri(base,edge,mid,c,m);
      b.tri(mid,edge,tip,s<0?c:0x678944,m);
    }
  }
}

function cliffGarden(b,l){
  const face=[[-.15,1,0x454b42,-13],[.31,.96,0x61685c,-13],[.41,.83,0x707565,true],
    [.48,.99,0x565e53,-13],[.82,.84,0x717669,-13],[1,.52,0x787b63]];
  const crag=(x,y,z,w,h,d,k)=>strata(b,l?11:7,x,y,z,w,h,d,face,k,.16*cos(k));
  // A steep outcrop against the hillside. The figure stands above the
  // lower court, in a shallow recess with a ragged projecting brow.
  for(let i=0;i<10;i++){
    const x=-14.476+i*1.487,z=-3.28+max(0,(-7-x)*.88);
    const h=4.14+3.24*sin(i*.33)+1.36*sin(i*2.4);
    crag(x,.05,z,2.17,h,2.61,i+.2);
    crag(x,.02,z-2.88,2.61,h+.68,2.36,i+4);
    brush(b,1,x,h-.18,z,1.51+.65*sin(i),i);
  }
  for(const [i,[x,z,w,h,d]] of [[-13,5.46,3.47,4.22,3.14],[-11,3.15,2.04,6.17,2.55],[-8.11,.581,2.75,6.41,2.31],
    [-5.1,.421,2.95,6.25,2.41],[-3.02,.81,1.7,5.22,2.63],[-2.18,1.271,1.387,3.16,1.82],
    [-1.246,2.56,1.14,1.78,1.07],[-10.11,4.267,1.13,4.31,1.46]].entries()){
    crag(x,.014,z,w,h,d,i*1.4+.3);
    brush(b,1,x,h-.1,z,.91+.45*sin(i)**2,i);
  }
  crag(-6.72,3.98,2.42,3.91,1.61,1.91,7);
  const lining=(t,q)=>[-9.24+5.76*t+.104*sin(17*t+3*q),1.06+q*(3.45+.2*sin(t*9)),3.27+1.76*(t-.53)**2+.142*sin(22*t)*cos(q*6)];
  for(let i=0;i<20;i++)for(let j=0;j<7;j++){
    const p=(u,h)=>lining((i+u)/20,(j+h)/7);
    b.quad(p(0,0),p(1,0),p(1,1),p(0,1),[0x353e36,0x42463b,0x434739,0x3a4035][(i*3+j*7)%4],-13);
  }
  // The ledge continues underneath the sculpture, keeping all four paws
  // on a single rock. A wet joint at one end seeps into a bed of stones.
  const top=[[-.26,.93,0x454937,-13],[.44,1,0x515a4e,-13],[.78,.945,0x636d5e,-13],[1,.801,0x717666,-7]];
  strata(b,22,-6.46,.02,4.51,3.627,1.519,1.727,top,5);
  for(let i=0;i<18;i++){
    const u=-10.35+i*.578,v=5.713+.451*cos(i*.61);
    const r=.713+.37*sin(8*i);
    crag(u,.02,v,r,.55+.647*sin(i*2.4)**2,.84,i);
    if(i%4===1||i>13)brush(b,1,u,.47,v,.529+.328*cos(i)**2,i);
    if(l){
      fronds(b,l,u,.083,v+.689,.554+.245*sin(3*i),i);
      fronds(b,l,u,.601,v+.22,.487+.128*sin(6*i),i+5);
    }
  }
  if(l){
    // Moss, lichen, crevices along the exposed front edge.
    for(let i=0;i<26;i++){
      const a=2*PI*i/26,t=.987+.067*sin(2.4*i),u=-6.46+2.93*cos(a)*t,v=4.51+1.307*sin(a)*t;
      if(v<3.51||u< -8.64&&v<5.291)continue;
      const r=.243+.267*cos(i*4)**2;
      crag(u,.786,v,r,.716+.254*cos(i*.93),.37,i);
      if(i%2===0)fronds(b,l,u,1.403,v,.433+.195*cos(i*.83)**2,i);
      if(i%4===1)fronds(b,l,u,1.033,v+.269,.46,i);
    }
    const face=(u,h,t)=>[-3.235+.226*sin(h*4)+.162*h+u,1.24+h,4.152-.533*h+.28*sin(u*6+h)+t];
    for(let i=0;i<16;i++){
      const a=i*.108,c=(i+1)*.108;
      for(const s of [-1,1]){
        const p=(h,t)=>face(s*t,h,0);
        b.quad(p(a,.022),p(a,.56),p(c,.56),p(c,.022),s===1?0x525c4c:0x454d45,-13);
        b.quad(p(a,.022),p(a,.008),p(c,.008),p(c,.022),0x293633,-13);
      }
      const wet=h=>face(.007+.011*cos(4*h),h,.019);
      if(i<9)b.bar(wet(a),wet(c),.027,.026,i%3?0x668178:0x799284,false);
      b.quad(face(-.028,a,-.016),face(.028,a,-.016),face(.028,c,-.016),face(-.028,c,-.016),0x26342f);
    }
  }
  tiger(b,l,-6.48,1.51,4.73);
  if(l)for(let j=0;j<88;j++){
    const t=j*2.4,v=2.5+1.38*sin(t),u=-6.91+3.2*cos(t);
    const y=5.46+.187*sin(2*j),d=.62+.82*sin(j*8)**2;
    if(j%2===0)brush(b,1,u,y-.135,v,.48+.43*sin(j)**2,j);
    if(j%3===1)fronds(b,l,u,y-.129,v+.193,.66+.35*sin(j)**2,j);
    if(l===2)for(let i=0;i<8;i++){
      const z=v+.057*i,H=y-i*.12*d,x=u+.09*sin(i+j);
      const s=i%2?1:-1;
      b.tri([x,H,z],[x+.14*s,H+.032,z+.045],[x+.062*s,H-.18,z+.082],i%2?0x467045:0x7b9848,i%2?-2:-1);
    }
  }
  for(const [i,[u,v,R,h]] of [[-13.1,2.31,.24,8.64],[-9.13,-2.8,6.54,7.8],[-4.37,-1.7,5.04,5.81],
      [-14.98,6.62,.27,10.2],[-12.42,16.45,.14,7.34],[15.9,3.2,.2,10.6],[14.86,10.24,.21,8.89],
      [10.55,-2.19,1.29,10.67],[18.86,-3.12,.32,6.43]].entries())hummock(b,l,u,R-.45,v,h,i*3.42);
}
// The well is at the foot of the inscribed wall. Stairs flank the upper
// terrace. Keep the source and the lower, stone-railed basin separate.
function springTerrace(b,l){
  const wood=0x52382b,roof=0x424945;
  const stair=(x,z,w,top,drop,length,count)=>{
    for(let i=0;i<count;i++){
      const h=top-(i+.5)*drop/count,v=z+(i+.5)*length/count;
      block(b,x,h-.66,v,w,1.3,length/count+.012,0x84857e);
      pad(b,x,h+.005,v,w,length/count,0xaaa99d);
    }
  };
  // Retain the asymmetric flights alongside the covered opening.
  floor(b,0,4,1.45,-1.6,16,8.58,2.2);
  for(let j=0;j<4;j++)for(let i=0;i<10;i++){
    const u=-3.18+1.6*i;
    block(b,u,.183+j*.348,2.70,1.585,.335,.147,[0x9f9e94,0x959894,0xa7a9a6,0x939790][(i+3*j)%4]);
  }
  block(b,4,1.432,2.66,16.07,.142,.48,0xa5a6a1);
  pad(b,4,1.507,2.66,16.07,.48,0xc3c5bf);
  for(let k=0;k<6;k++){
    const t=k/6;
    block(b,4,1.473,2.13-1.29*k,15.74,.046,1.27,0x8f9189);
    if(k>2)pad(b,4,1.5,2.13-1.29*k,15.72,1.26,0x9b9e95);
  }
  stair(10.24,2.86,2.97,1.49,1.49,3.12,9);
  stair(6.35,-6.02,4.81,3.12,1.59,3.41,9);
  // Black stone tablet, grey-green glass and a thin bronze frame.
  block(b,3,.81,2.791,2.36,.917,.062,0x373933);
  block(b,3,.131,3.704,1.595,.255,1.61,0x74766c);
  pad(b,3,.298,3.704,1.36,1.39,0x405657,-12);
  for(const s of [-1,1]){
    block(b,3,.267,3.704+.761*s,1.64,.084,.173,0x9d9b8e);
    block(b,3+s*.738,.267,3.704,.174,.084,1.404,0x999989);
    block(b,3,.291,3.704+.682*s,1.385,.04,.035,0x4a5652);
    block(b,3+s*.671,.291,3.704,.036,.042,1.343,0x495451);
  }
  // The shaded stele corridor, open towards the well.
  gardenRoof(b,l,4.77,4.58,.28,10.57,4.55,1.25,4.08,wood,roof);
  block(b,4.764,2.966,-1.29,9.96,3.12,.245,0xc3c1b2);
  for(let i=0;i<5;i++){
    const u=.332+i*2.215;
    for(const s of [-1,1])post(b,l,u,1.495,.297+s*1.54,3.2,.122,wood);
    if(i===4)continue;
    block(b,u+1.109,1.738,-.29,1.62,.414,.582,0x8a8c83);
    block(b,u+1.109,2.67,-.32,1.22,1.84,.259,0x555856);
    block(b,u+1.109,3.641,-.32,1.41,.184,.374,0x7b7b70);
    if(l){
      block(b,u+1.109,2.694,-.177,1.03,1.44,.038,0x62635f);
      for(let j=-3;j<=3;j++)block(b,u+1.109+.12*j,2.67,-.153,.026,1.04+.121*cos(j*3),.014,0x71736c);
    }
  }
  for(const s of [-1,1]){
    block(b,4.761,4.34,.297+s*1.52,9.43,.34,.231,wood);
    block(b,4.761,4.123,.297+s*1.52,9.29,.103,.196,0x855637);
  }
  // Double eaves of the little hall on the side of the basin.
  const X=-10.07,Z=11.51;
  floor(b,l,X,.437,Z,7.78,6.95,.56);
  for(let i=0;i<3;i++){
    block(b,X+3.94+.244*i,.186-.061*i,Z,.47,.409-.128*i,2.81,0xa4a595);
    pad(b,X+3.94+.244*i,.399-.125*i,Z,.326,2.82,0xbcbfb7);
  }
  gardenRoof(b,l,X,3.545,Z,9.12,7.85,1.75,1.12,wood);
  gardenRoof(b,l,X,5.98,Z,6.8,5.84,1.67,1.48,wood);
  block(b,X,4.93,Z,5.21,2.1,4.35,0x5c3d2c);
  block(b,X-2.91,1.95,Z,.31,3.31,5.28,0x756859);
  for(const s of [-1,1]){
    for(const dx of [-3.23,0,3.23]){
      post(b,l,X+dx,.443,Z+s*2.73,3.37,.152,wood);
      if(l)block(b,X+dx,3.296,Z+s*2.73,.62,.148,.61,0x82603f);
    }
    for(const dz of [-1.4,1.4])post(b,l,X+s*3.23,.443,Z+dz,3.27,.132,wood);
    block(b,X+s*3.23,3.251,Z,.25,.359,6.59,wood);
    block(b,X,3.266,Z+s*2.73,7.75,.353,.244,wood);
    block(b,X,1.069,Z+s*2.73,6.49,.132,.169,wood);
    block(b,X, .716,Z+s*2.73,6.49,.257,.476,wood);
    if(l)for(let j=-10;j<=10;j++){
      block(b,X+.215*j,5.446,Z+2.18*s,.105,.56,.064,0x291f1c);
      block(b,X+s*2.638,5.446,Z+.174*j,.064,.551,.088,0x332922);
      block(b,X+.292*j,.953,Z+s*2.73,.054,.443,.085,wood);
    }
  }
  // A timber screen on the back wall and shaded flags beneath the canopy.
  for(const h of [1.17,2.98]){
    block(b,X-2.675,h,Z,.142,.135,5.47,wood);
    if(l)for(let k=-14;k<=14;k++){
      const z=Z+k*.181;
      if(h<2)block(b,X-2.72,2.15,z,.122,1.88,.08,0x523c31);
    }
  }
  for(let k=0;k<6;k++)pad(b,X,.464,Z-2.6+1.039*k,6.494,1.02,k%2?0x928e7e:0x9d9788,false);
  for(const s of [-1,1]){
    block(b,X+s*2.652,5.237,Z,.108,.142,4.448,wood);
    block(b,X,5.237,Z+s*2.221,5.394,.142,.103,wood);
  }
  if(l)for(const [x,z] of [[8.299,6.92],[8.299,12.311],[-5.513,7.285],[-5.513,15.586]]){
    b.lathe(10,[[.019,.204,0x534b40],[.074,.22,0x786958],[.412,.327,0x564f42],[.452,.348,0x898273],
      [.492,.347,0x594e42],[.493,.295,0x413d33],[.465,.289,0x443926]],x,z);
    fronds(b,l,x,.451,z,.57,z>10?11:6);
    fronds(b,1,x,.454,z,.365,14);
  }
  if(l)for(let i=0;i<=14;i++){
    const u=12.17+.55*(i%7),v=1.+i*1.01;
    brush(b,l,u,.18,v,.88+.77*sin(3.7*i)**2,i);
  }
}
function springCourt(scene,geo){
  const x=-1897,z=3531,h=124;
  geo.reserves.push([x,z,32,30],[x,z-15,27,14],[x+6,z+17,14,13]);
  geo.travel.mark(x,z-12,14,136);geo.travel.mark(x,z+6,21,128);
  geo.travel.mark(x-10.07,z+11.51,6.2,129.2);
  geo.travel.mark(x-6.22,z+1.44,9.44,133.3);
  geo.travel.mark(x+4.1,z+.28,6.51,127.3);
  geo.shadow(x,z,23,24);
  for(let i=0;i<84;i++){
    const u=28*cos(i*2.4)*(1.1+.28*sin(i*2.5)),v=27*sin(i*2.4);
    if(v>14&&u>-17||v>-4&&u>13||abs(u)<19&&v>-22)continue;
    const y=geo.ground(x+u,z+v);
    plant(geo,x+u,y-.38,z+v,7.5+5*sin(i*1.69),i%3===1?1:5);
  }
  install(scene,'虎跑 · 山堂',x,h,z-12,(b,l)=>{
    for(const s of [-1,1])slope(b,l,geo,x,h,z-12,[s*12.8,-6.2],[s*12.8,6.2],s,0,10);
    slope(b,l,geo,x,h,z-12,[-12.8,-6.2],[12.8,-6.2],0,-1,9);
    // A low, timber-fronted rear range follows the hill. The spring tablet
    // belongs to the lower masonry, not to a fictitious axial main shrine.
    floor(b,l,0,0,0,25.6,12.4,15);
    block(b,.1,2.28,-.94,20.5,4.49,7.02,0xe1ddc9);
    gardenRoof(b,l,.1,4.56,-.1,23.5,11.1,3.05,7.71);
    for(let j=0;j<=7;j++){
      const u=-10.06+j*2.901;
      post(b,l,u,.02,4.024,4.74,.191,0x573926);
      if(j===7)break;
      block(b,u+1.45,2.15,2.61,2.74,4.26,.154,0x4b3528);
      block(b,u+1.45,2.56,2.73,2.54,2.37,.105,0x302822);
      if(l)for(let k=0;k<10;k++)block(b,u+.24+.271*k,2.57,2.828,.067,2.66,.093,0x724d36);
    }
    block(b,.08,4.25,4.024,21.8,.439,.391,0x513529);
    for(const s of [-1,1])for(let j=0;j<7;j++)brush(b,1,s*(.66+j*.86),.158,5.236,.89+.313*sin(j),j);
  });
  install(scene,'虎跑 · 泉院',x,h-3,z,(b,l)=>{
    // Leave the bottom lower than the paving. No full slab crosses the water.
    for(const [a,c,u,v] of [[-15.5,19.5,-6,6.42],[-15.5,19.5,12.66,18],
          [-15.5,-1.42,6.42,12.66],[7.42,19.5,6.42,12.66]]){
      floor(b,0,(a+c)/2,0,(u+v)/2,c-a,v-u,17);
      if(l){
        const nx=ceil((c-a)/1.42),nz=ceil((v-u)/.85);
        for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
          const w=(c-a)/nx,d=(v-u)/nz;
          pad(b,a+(i+.5)*w,.018,u+(j+.5)*d,w-.025,d-.021,[0xb1b0a2,0xa9aa9d,0xbcbcb1,0xb4b6ad,0xbbb8a8][(7*i+11*j+i*j)%5],-14);
        }
      }
    }
    block(b,3,-1.55,9.54,9.62,1.24,6.61,0x4d5348);
    for(const s of [-1,1]){
      const u=2+s*17.5;
      slope(b,l,geo,x,h-3,z,[u,-6],[u,18],s,0,14);
      slope(b,l,geo,x,h-3,z,[2+s*3.5,18],[u,18],0,1,17);
      slope(b,l,geo,x,h-3,z,[s*12.8,-6],[u,-6],0,-1,13);
    }
    for(const s of [-1,1]){
      shoulder(b,l,geo,x,h-3,z,s,2+s*17.5,18,1,14,17);
      shoulder(b,l,geo,x,h-3,z,s,2+s*17.5,-6,-1,14,13);
    }
    // The last tread fans out into a paved walk following the valley.
    const walk=(i,j)=>{
      const u=2+(i-3)*(1.16+.057*j),v=30+j*1.5;
      const f=j/6,y=-7.48*(1-f)+f*((geo.surface||geo.ground)(x+u,z+v)-h+3.19)-max(0,j-5)*.82;
      return [u,y,v];
    };
    for(let i=0;i<6;i++)for(let j=0;j<6;j++){
      const p=walk(i,j),q=walk(i+1,j),r=walk(i+1,j+1),a=walk(i,j+1);
      b.quad(p,q,r,a,[0xada793,0xbdb6a1,0xb7b19b][(i+j)%3],true);
    }
    for(const i of [0,6])for(let j=0;j<6;j++){
      const p=walk(i,j),a=walk(i,j+1);
      b.quad(p,a,[a[0],-25,a[2]],[p[0],-25,p[2]],0x8c866e);
      if(l){
        const u=p[0]+(i?1.28:-1.28),y=p[1],v=p[2];
        strata(b,7,u,y-4,v,1.36,4.52,1.58,[[ -1,.91,0x727463],[.8,1,0x919383,true],[1,.64,stone]],j);
        if(j%2===0)brush(b,l,u,y,v,1.26,j);
      }
    }
    springTerrace(b,l);
    cliffGarden(b,l);
    springWater(b,l);
    for(let i=0;i<21;i++){
      const X=i<11?17.86:-14.33,Z=-4.7+i%11*1.818;
      brush(b,1,X+.48*cos(i),.12,Z,1.73+.642*sin(4*i),i);
    }
    for(const s of [-1,1]){
      block(b,2+s*10.7,1.17,17.38,13.64,2.39,.54,0xd7d9cb);
      block(b,2+s*10.7,2.46,17.38,13.75,.31,.86,tile);
      block(b,2+s*3.65,1.31,17.38,.42,2.63,.42,0x613e2b);
    }
    const stairs=l?29:5;
    for(let i=0;i<stairs;i++)floor(b,0,2,-i*7.5/stairs,18+(i+.5)*12/stairs,7,12/stairs,11);
    block(b,2,2.61,17.38,7.99,.28,.73,0x613e2b);
    for(const s of [-1,1]){
      const X=2+s*3.6;
      b.bar([X,.45,18],[X,-7.05,30],.64,.77,stone);
      b.bar([X,.99,18],[X,-6.51,30],.43,.22,cream);
      for(let i=0;i<=4;i++){
        const y=-i*1.875,Z=18+i*3;
        block(b,X,y+.41,Z,.62,1.69,.62,stone);
        block(b,X,y+1.23,Z,.71,.16,.71,cream);
        b.lathe(6,[[y+1.32,.29,stone],[y+1.56,.13]],X,Z);
        if(i<4){
          for(let k=0;k<3;k++){
            const v=i*3+k,t=2.21+.61*sin(v*2.4);
            const u=X+s*t,H=y-.68*k-.51;
            strata(b,6,u,H-6,Z+k,1.4,6.11,1.36,[[-1,.91,0x666c50,-2],[.91,.99,0x576e3e,-2],[1,.75,0x5d7646]],v);
            brush(b,l,u,H,Z+k,1.42+.25*sin(v),v);
          }
        }
      }
      block(b,X,2.516,17.41,1.19,.245,1.045,0x613e2b);
      block(b,X,2.696,17.41,1.47,.149,1.332,0x77492d);
      if(l)for(let i=-27;i<=27;i++){
        const u=2+s*10.7+i*.248;
        b.bar([u,2.59,16.89],[u,2.764,17.38],.083,.062,0x6e756b,false);
        b.bar([u,2.764,17.38],[u,2.59,17.87],.083,.062,0x6e756b,false);
      }
      for(const k of [-1,1])b.quad([X+s*.162,2.612,17.38+k*.485],[X+s*13.891,2.612,17.38+k*.485],
        [X+s*13.891,2.764,17.38],[X+s*.162,2.764,17.38],0x525d56,true);
    }
    gardenRoof(b,l,2,2.933,17.38,8.19,2.39,.843,3.27,0x604733);
  },['泉跑虎',.81,2.827,2.34,.89,3]);
}

// A deep reveal gives the cave mouth parallax. Smaller openings have only
// the abstract head, shoulders and base of the relief, never facial details.
function hollow(b,l,x,y,z,w,h,relief,k){
  const n=l?14:8,depth=relief?w*.16:w*.38;
  const arch=(i,r,d)=>{
    const a=i*PI/n,t=r*(1+(relief?0:.096*sin(3*a+k)+.069*cos(6*a+k)));
    return [x+w*t*cos(a),y+h*t*sin(a),z+d];
  };
  for(let i=0;i<n;i++){
    const p=(s,d)=>arch(i,s,d),q=(s,d)=>arch(i+1,s,d);
    b.tri(p(1,0),q(1,0),[x,y, z],relief?0x50504a:0x283335);
    b.quad(p(1,0),p(1.03,-depth),q(1.03,-depth),q(1,0),i<n*.66?0x51524c:0x66645c);
    b.quad(p(1.03,-depth),p(1.28,-depth*.76),q(1.28,-depth*.76),q(1.03,-depth),
      relief?0xbab5a2:[0x8b8b7f,0x9a998d,0xa7a498,0xa29d89][i%4],true);
    b.quad(p(1.28,-depth*.76),p(1.59,12),q(1.59,12),q(1.28,-depth*.76),0x858675,true);
  }
  if(!relief){
    // An irregular scree apron supports the sill and meets the trail.
    strata(b,11,x,y-19,z+3.8,w*1.64,18.67,11,[[-.52,.91,0x626850],[.73,1,0x77796a],[.93,.98,0x888973,true],[1,.82,0x938f80]],k);
    for(let i=0;i<6;i++){
      const side=i%2?1:-1;
      const t=1.11+.07*i;
      strata(b,8,x+w*t*side,y-4,z-depth+1.1,w*.41,6.5+i*1.53,w*.51,[[-1,.99,0x626850],[.73,.93,0x77796a],[.93,.78,0x9e9e90,true],[1,.42,0x929583]],i);
    }
  }
  block(b,x,y-h*.05,z+4-depth*.54,w*2.38,h*.11,depth*1.8+8,0x767971);
  if(relief){
    const u=z-depth*.65;
    b.lathe(l?8:5,[[y,.72*w,0x99907c],[y+h*.15,.69*w,0xbbb59f],[y+h*.31,.4*w,0xb7aa92],[y+h*.51,.42*w,0xc5b79f],[y+h*.61,.18*w]],x,u);
    b.lathe(l?7:4,[[y+h*.59,.15*w,stone],[y+h*.71,.25*w,0xcfc6af],[y+h*.82,.14*w]],x,u);
  }
}
function ridge(scene,geo){
  const X=-4672,Z=530,H=180;
  const ground=(u,v)=>(geo.surface||geo.ground)(X+u,v)-H;
  // Follow the valley between the north face and the temple. The short
  // stretch selected for display is graded down toward the west.
  const stream=u=>342+max(0,-u-42)*.54-max(0,u-46)*.26+2.2*sin(u*.06);
  const water=u=>115.1+.019*u+.25*sin(.04*u);
  for(let u=-154;u<=136;u+=20)geo.reserves.push([X+u,stream(u)+10,19,23]);
  for(let u=-110;u<=125;u+=38){
    geo.reserves.push([X+u,stream(u)+59,32,62]);
    geo.travel.mark(X+u,stream(u)+55,47,geo.ground(X+u,stream(u)+100)+35);
  }
  geo.travel.mark(X-29,625,125,333);
  // Sample the same exterior grid for rock and roots. A soft step in height
  // gives alternating beds and scarps while every bed still shares its edges.
  const skin=(i,j)=>{
    const u=-166+i*6+1.31*cos(i*2.8+j),v=388+j*6+1.34*sin(j*3-i);
    const r=Math.hypot((u+14+23*sin(v*.014))/158,(v-552)/175);
    const amplitude=min(1,max(0,(1-r)*4));
    const g=ground(u,v),seam=cos(u*.242+v*.074+.36*sin(.16*v));
    const q=(g+13+6.4*cos(.09*u+.052*v)+7.1*sin(u*.041-v*.03)+3.1*seam
      -8.3*max(0,seam)**6+2.1*sin(i*1.89-j*.65))/13;
    const f=q-Math.floor(q),t=max(0,min(1,(f-.33)*3.7));
    const bed=13*(Math.floor(q)+.21*f+.79*t*t*(3-2*t));
    return [u,g-6+amplitude*(bed-g+6),v-Z];
  };
  for(let i=2;i<53;i+=2)for(let j=2;j<59;j+=2){
    const [u,y,v]=skin(i,j),r=abs(sin(i*23.33-j*17.411));
    if(y<ground(u,v+Z)+1.2||r<.61||v+Z<414)continue;
    plant(geo,X+u,H+y-1.42,Z+v,6.5+8*r,(i+j)%6===0?5:1);
  }
  for(let i=0;i<145;i++){
    const u=-125+251*(i*.618%1),v=stream(u)+49+15*sin(i*1.33);
    const y=ground(u,v);
    plant(geo,X+u,H+y-1.8,v,10+6.5*cos(i*.79),i%2?5:2);
  }
  install(scene,'飞来峰 · 临溪岩壁',X,H,Z,(b,l)=>{
    const cuts=l?70:36;
    const bank=(i,f)=>{
      const u=292*i/cuts-154,z=stream(u)+f*(5.6+sin(.15*u)+.6*sin(.31*u)),h=water(u)-H;
      const t=abs(f);
      return [u,t<=1?h:t<2?h+.76+.64*sin(i*.7):min(h-5,ground(u,z)-4),z-Z];
    };
    for(let i=0;i<cuts;i++){
      const band=(a,c,tone,snow=false)=>b.quad(bank(i,a),bank(i+1,a),bank(i+1,c),bank(i,c),tone,snow);
      band(-1,1,0x559d94,-4);
      for(const s of [-1,1]){
        band(s,s*1.35,0x82836a,true);band(s*1.35,s*3.42,0x647952,-3);
        const [u,y,v]=bank(i,s*1.34);
        if(l&&i%3!==0)strata(b,6,u,y-1.23,v,2.33,1.5,1.48,[[0,1,0x6f786d],[.8,.93,0x939781,true],[1,.47,stone]],i);
        if(l&&i%5===1)brush(b,l,u,y,v,1.74,i);
      }
      if(l&&i%3){
        const [u,y,v]=bank(i,sin(i)*.7);
        b.tri([u,y+.1,v],[u+4,y+.13,v-.4],[u+2,y+.1,v+.21],0x9eaaad,-5);
      }
    }
    // Connected broken ledges crest above the local terrain. Cracks are
    // drawn by stepping the front back in narrow vertical grooves.
    const front=u=>stream(u)+22+5*sin(.055*u)+2.6*cos(.134*u);
    const top=u=>ground(u,front(u))+(36+6*sin(.12*u)+8*cos(.066*u))*min(1,max(.05,(128-abs(u))/19));
    const count=l?67:39;
    const face=(i,j)=>{
      const u=-132+i*258/count,z=front(u),f=i%4===1?1:0;
      const drop=top(u)-ground(u,z);
      const [rise,indent]=[[-.51,5],[.16,0],[.48,1],[.53,4],[.58,-.4],[.94,3],[1,8],[.86,24],[.53,51]][j];
      const v=z+indent+f*4.4+1.62*sin(i+2*j);
      return [u+rise*2.1,ground(u,z)+rise*drop+.88*cos(i*.77+j),v-Z];
    };
    for(let i=0;i<count;i++){
      for(let j=0;j<8;j++){
        const tint=[0xa9a696,0x99998a,0xaaa89e,0x939589,0xb6b3a3,0x9f9d90][(j+i*5)%6];
        b.quad(face(i,j),face(i+1,j),face(i+1,j+1),face(i,j+1),j===3?0x5d6152:j===6?0x7a825e:tint,j>=5||j===2);
      }
      if(i%5===0){
        const [x,y,z]=face(i,6);
        pine(b,l,x,y-1,z,9+4*cos(i),i);
      }
      if(l&&i%3===0){
        const [u,y,v]=face(i,5);
        const k=4+2*sin(i*.92);
        strata(b,8,u,y-10.5,v+1.53,k,11,k*1.28,[[-.45,.37,0x747a6b],[.26,.86,0x9e9e8c],[.42,1,0xa5a49b,true],[1,.53,0x8b8b7b]],i);
      }
      if(l&&i%4===0){
        const [x,y,z]=face(i,2);
        strata(b,7,x,y-2.9,z+1.34,4.83,3.2,3.8,[[-.7,.67,0x7b786b],[.67,1,0x949186,true],[1,.79,0x6d8053]],i);
        brush(b,1,x-.44,y-.26,z+1.1,2.03,i);
        brush(b,1,x+1.78,y-.25,z+.76,1.47,i+1);
      }
    }
    for(const i of [0,count])for(let j=0;j<8;j++){
      const a=face(i,j),c=face(i,j+1);
      b.quad(a,c,[c[0],-94,c[2]],[a[0],-94,a[2]],0x787e6b);
    }
    // Talus below the openings and the irregular shoulders of the escarpment.
    const foot=(i,k)=>{
      const u=-128+252*i/count,v=front(u),h=ground(u,v-4),g=stream(u);
      const rise=sin(1.66*i);
      return [[u,h+3.3+rise,v+6-Z],[u,h+1.5+rise,v-6-Z],
        [u,water(u)-H+1.06,g+7.43-Z],[u,water(u)-H-3,g+6.01-Z]][k];
    };
    for(let i=0;i<count;i++){
      for(let j=0;j<3;j++)b.quad(foot(i,j),foot(i+1,j),foot(i+1,j+1),foot(i,j+1),
        [0x838477,0x929384,0x747e6b][(i+j)%3],true);
      const [x,y,z]=foot(i,2);
      if(l&&i%2===1)brush(b,1,x,y-.5,z,1.74+cos(i),i);
      if(l&&i%4===0)strata(b,7,x,y-2.4,z+1.65,2.38,4.1,2.27,
        [[-.46,1,0x71766b],[.63,1,0x878d80],[.87,.81,0x999a8a,true],[1,.52,stone]],i);
    }
    for(const [j,[u,w,h]] of [[-98,8,10],[-38,11,14],[23,7,11],[87,10,13]].entries()){
      const v=front(u)-4,y=ground(u,v)+3;
      hollow(b,l,u,y,v-Z,w,h,false,j);
    }
    for(const [i,u] of [-76,-69,-62,-14,-6,3,41,50,59,68,110].entries()){
      const v=front(u)-4.25;
      hollow(b,l,u,ground(u,v)+7+sin(i*.74)*4,v-Z,2.66+.37*cos(i),6+1.6*cos(i),true,i);
    }
    const step=l?1:2;
    for(let j=0;j<60;j+=step)for(let i=0;i<54;i+=step){
      const p=skin(i,j),q=skin(i+step,j),r=skin(i+step,j+step),s=skin(i,j+step);
      const slope=max(abs(q[1]-s[1]),abs(p[1]-r[1]))/step;
      const k=Math.floor(6+3*sin(i*.46+j*.37)+1.4*cos(j*.92-i*.54)+sin(i*2.35));
      const tone=[0xa9aaa2,0x97988d,0xa7a799,0x969689,0xb7b6a6,0x9f9d90][k%6];
      const colour=slope<4.5&&k%4!==2?0x738552:slope>14?0x727871:tone;
      b.quad(p,q,r,s,colour,true);
      if(l&&slope<7&&j%3===1&&(j*17+i)%5===0&&p[1]>ground(p[0],p[2]+Z)+2)
        brush(b,1,p[0],p[1]-1,p[2],4.45+sin(i),k);
    }
  },null,315);
}
export function sanctuaries(scene,geo){
  geo.templePlants=[];
  monastery(scene,geo);
  ridge(scene,geo);
  springCourt(scene,geo);
}



