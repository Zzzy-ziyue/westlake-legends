// Xiaoyingzhou. Keep the surveyed bends in lake.trails, using the existing
// polygon around the central bridge pavilion as its landing, not another walk.
import {stoneLOD} from './architecture.js';
import {local} from './land.js';

const {sin,cos,PI,hypot}=Math;
const stone=0xb5b4a9, ash=0x8d9085, cream=0xd7d4c3, limestone=0xcac8b8,
  joint=0x666963, wood=0x633526, lacquer=0x9a412e, red=0xb34a30,
  warm=0xc18750, brass=0xd5af69, tile=0x344b4d, ridge=0x596b67;
const mix=(p,q,t)=>p.map((u,i)=>u+(q[i]-u)*t);
const up=([x,y,z],h)=>[x,y+h,z];
const poly=(n,i,r,y)=>[r*sin((2*i-1)*PI/n),y,r*cos((2*i-1)*PI/n)];

function rail(b,p,q,lod) {
  const count=Math.max(1,Math.round(hypot(p[0]-q[0],p[2]-q[2])/1.72));
  for(let j=0;j<count;j++){
    const a=mix(p,q,j/count),d=mix(p,q,(j+1)/count);
    const at=(t,h)=>up(mix(a,d,t),h);
    b.bar(a,up(a,1.02),.18,.18,stone,false);
    b.bar(at(0,.84),at(1,.84),.145,.14,cream,false);
    if(lod===1)continue;
    b.bar(at(0,.16),at(1,.16),.14,.115,ash,false);
    b.bar(up(a,.98),up(a,1.04),.225,.225,cream);
    b.lathe(8,[[1.04,.073,ash],[1.085,.098,limestone],[1.15,.11,cream],[1.215,.058,cream,true]],a[0],a[2]);
    for(let k=1;k<=3;k++)b.bar(at(k/4,.2),at(k/4,.78),.082,.082,limestone,false);
  }
}

function walk(b,path,lod,branch){
  const N=path.length-1;
  const normals=path.slice(1).map(([x,z],i)=>{
    const u=x-path[i][0],v=z-path[i][1],L=hypot(u,v);
    return [-v/L,u/L,L];
  });
  // Miter both sides of a bend at the same plane. Slabs never overlap.
  const edges=path.map(([x,z],i)=>{
    const a=normals[i-1]||normals[0],d=normals[i]||normals[N-1];
    const m=1/(1+a[0]*d[0]+a[1]*d[1]);
    return (s,y)=>[x+s*(a[0]+d[0])*m,y,z+s*(a[1]+d[1])*m];
  });
  for(let i=0;i<N;i++){
    const v=(t,s,y=0)=>mix(edges[i](s,y),edges[i+1](s,y),t);
    const L=normals[i][2],h=1.03;
    b.quad(v(0,-h,-.01),v(1,-h,-.01),v(1,h,-.01),v(0,h,-.01),lod===2?joint:limestone,true);
    b.quad(v(0,h,-.34),v(1,h,-.34),v(1,-h,-.34),v(0,-h,-.34),ash);
    if(lod===2){
      const cnt=Math.ceil(L/.91);
      for(let k=0;k<cnt;k++){
        const a=(k+.011)/cnt,d=(k+.989)/cnt;
        b.quad(v(a,-h),v(d,-h),v(d,h),v(a,h),[stone,limestone,0xc1c1b3][(k+i)%3],true);
      }
    }
    for(const s of [-1,1]){
      b.quad(v(0,s*h),v(1,s*h),v(1,s*h,-.34),v(0,s*h,-.34),stone);
      if(!lod)continue;
      b.bar(v(0,s*.945,.025),v(1,s*.945,.025),.17,.09,cream,false);
      // Leave a break in the railing for the side walk to Kaiwang Pavilion.
      const start=branch&&i===10&&s===1?.295:0,end=branch&&i===9&&s===1?.685:1;
      rail(b,v(start,.927*s),v(end,.927*s),lod);
    }
    const count=Math.ceil(L/3.65);
    for(let k=0;k<count;k++){
      const t=k/count;
      b.bar(v(t,-1,-.415),v(t,1,-.415),.46,.22,ash);
      for(const s of [-.66,.66]){
        b.bar(v(t,s,-.51),v(t,s,-2),.35,.37,stone,false);
        if(lod===2)b.bar(v(t,s,-1.43),v(t,s,-2),.36,.38,0x666f64,false);
      }
    }
  }
}

function canopy(b,n,y,r,lod){
  const near=lod===2,rise=r*.43;
  for(let i=0;i<n;i++){
    const point=(t,u,off=0)=>{
      const s=Math.abs(t*2-1)**3*u**3;
      const R=.14+(r-.14)*u+.30*s,H=y+rise*Math.max(0,1-u)**1.68+s*.99+off;
      return mix(poly(n,i,R,H),poly(n,i+1,R,H),t);
    };
    const count=[4,8,Math.round(2*r*sin(PI/n)/.26)][lod],rings=[2,4,6][lod];
    for(let j=0;j<count;j++){
      const a=j/count,d=(j+1)/count;
      for(let k=0;k<rings;k++){
        const u=k/rings,v=(k+1)/rings;
        b.quad(point(a,u),point(d,u),point(d,v),point(a,v),[tile,0x3b5154,0x405558][j%3],true);
        if(lod)b.quad(point(a,u,-.19),point(d,u,-.19),point(d,v,-.19),point(a,v,-.19),wood);
        if(near||!j){
          const w=j?.061:.19;
          b.bar(point(a,u,.025),point(a,v,.025),w,w,j?0x4c6262:ridge,false);
        }
      }
      b.quad(point(a,1),point(d,1),point(d,1,-.165),point(a,1,-.165),ridge);
      b.quad(point(a,1,-.165),point(d,1,-.165),point(d,1,-.235),point(a,1,-.235),warm);
      if(near){
        b.bar(point(a,.66,-.225),point(a,.98,-.225),.098,.108,red);
        b.bar(point(a,.988,-.045),point(a,1.012,-.045),.105,.105,0x60716d);
      }
    }
    if(lod){
      b.bar(point(0,.94,.085),point(0,1.038,.19),.23,.20,ridge);
      b.bar(point(0,1.025,.175),point(0,1.05,.43),.115,.14,tile);
    }
  }
  const t=y+rise;
  b.lathe(lod?12:6,[[t-.2,.255,tile],[t+.08,.25,ridge],[t+.15,.33,tile,true],
    [t+.26,.19,brass],[t+.32,.12,ridge],[t+.46,.215,tile],[t+.57,.16,tile],[t+.76,.035,ridge]]);
}

function pavilion(b,lod,n,R,y,land){
  const column=R*.73,top=y-.32;
  b.lathe(n,[[land?-1:-.48,R-.25,ash],[-.28,R-.25,ash],[-.2,R,limestone],[.012,R,stone,true]]);
  for(let i=0;i<n;i++){
    const p=(t,h,r=column)=>mix(poly(n,i,r,h),poly(n,i+1,r,h),t);
    const [x,,z]=p(0,0);
    if(!land)b.bar([x,-2,z],[x,-.44,z],.64,.64,ash,false);
    b.lathe(lod?12:6,[[0,.32,ash],[.16,.32,stone],[.24,.224,limestone],[.345,.207,lacquer],
      [top-.12,.185,red],[top,.22,wood]],x,z,false);
    b.bar(p(0,top-.13),p(1,top-.13),.31,.31,wood);
    if(!lod)continue;
    const closed=n===3?i!==0:!land&&i%2;
    if(closed){
      rail(b,p(0,0,R-.15),p(1,0,R-.15),lod);
      b.bar(p(1,0,R-.15),p(1,1.03,R-.15),.18,.18,stone);
      b.bar(p(0,.46,R-.58),p(1,.46,R-.58),.43,.135,wood);
      for(const t of [.1,.5,.9])b.bar(p(t,0,R-.58),p(t,.4,R-.58),.25,.25,ash);
    }
    b.bar(p(0,top-.72),p(1,top-.72),.17,.13,red);
    b.bar(p(0,top+.14),p(1,top+.14),.26,.21,lacquer);
    if(lod===1)continue;
    b.bar(p(0,top-.24),p(1,top-.24),.325,.035,brass,false);
    b.bar(p(0,top-.1),p(1,top-.1),.322,.05,0x396059,false);
    const panels=Math.round(2*column*sin(PI/n)/.61);
    for(let j=0;j<panels;j++){
      const a=j/panels,d=(j+1)/panels,m=(a+d)/2;
      b.bar(p(a,top-.72),p(m,top-.29),.076,.076,warm,false);
      b.bar(p(m,top-.29),p(d,top-.72),.076,.076,warm,false);
      b.bar(p(d,top-.72),p(d,top-.29),.085,.085,red,false);
    }
    for(const s of [0,1]){
      const u=s?-.15:.15;
      b.bar(p(s,top-1.37),p(s+u,top-.72),.14,.17,lacquer);
      b.bar(p(s,top-1.17),p(s+u*.97,top-.72),.13,.12,warm,false);
      b.bar(p(s,top+.06),p(s+u*.46,top+.29),.19,.18,red);
      b.bar(p(s,top+.35),p(s+u*.66,top+.35),.23,.145,wood);
    }
    b.bar(p(0,top-.14),p(0,y+.41,R+.64),.23,.26,wood);
    b.bar(p(0,top+.08),p(0,y+.57,R+.64),.21,.15,lacquer);
    b.bar(p(0,top-.3),p(0,top+.28),.45,.45,lacquer);
  }
  canopy(b,n,y,R+.91,lod);
}

export function island(scene,geo,anchors){
  const deck=1.74;
  const paths=geo.lake.trails.filter(t=>t.name==='小瀛洲').map(t=>t.coords.map(local));
  const [northX,northZ]=geo.pts.小瀛洲北桥亭;
  // Carry the short spur right up to the triangular landing.
  paths[4][1]=[northX-.99,northZ+2.02];
  // The main bridge continues without steps on either side of the square landing.
  for(const [j,list] of paths.entries()){
    if(!j)continue;
    const x=list.reduce((s,t)=>s+t[0],0)/list.length,z=list.reduce((s,t)=>s+t[1],0)/list.length;
    const line=list.map(([u,v])=>[u-x,v-z]);
    const bridge=stoneLOD('小瀛洲 · 曲桥 '+j,(b,lod)=>walk(b,line,lod,j===5),[98,330],[63,228]);
    bridge.position.set(x,deck,z);scene.add(bridge);
    for(let i=1;i<list.length;i++){
      const a=list[i-1],d=list[i],steps=Math.ceil(hypot(d[0]-a[0],d[1]-a[1])/4);
      for(let k=0;k<=steps;k++){
        const [u,v]=mix(a,d,k/steps);
        geo.travel.mark(u,v,2,deck+1.24);
        if(geo.field(u,v)>121)anchors.push([u,v,2.2]);
      }
    }
  }
  for(const [key,title,n,rise,r,angle,land] of [
    ['小瀛洲北桥亭','开网亭',3,3.62,4.74,-.455,false],
    ['小瀛洲曲桥亭','亭亭亭',4,4.28,5.92,-.474,false],
    ['小瀛洲中亭','四敞亭',4,4.54,6.12,-.44,true]
  ]){
    const [x,z]=geo.pts[key],base=land?geo.ground(x,z)+.21:deck;
    const model=stoneLOD('小瀛洲 · '+title,(b,lod)=>pavilion(b,lod,n,r,rise,land),[112,380],[69,260]);
    model.position.set(x,base,z);model.rotation.y=angle;scene.add(model);
    anchors.push([x,z,r+2]);geo.travel.mark(x,z,r+1.55,base+rise+(r+.91)*.43+.81);
    if(land)geo.shadow(x,z,r*1.4);
  }
}
