import * as T from '../vendor/three.module.min.js';
import {stoneLOD} from './architecture.js';

const {sin,cos,PI}=Math;
const granite=0xa8a49a,light=0xd7d0bd,slate=0x676a64,shadow=0x4b4942;
const round=(a,r,y)=>[r*sin(a),y,r*cos(a)];
function side(n,i,t,r,y){
  const a=round((2*i-1)*PI/n,r,y),b=round((2*i+1)*PI/n,r,y);
  return a.map((v,k)=>v+(b[k]-v)*t);
}

// The tablet and the mound share the shelter's local coordinates.
// The inscriptions use the browser's local CJK fonts and no network fonts.
function inscription(node,lod,tomb){
  if(!lod||typeof document==='undefined')return;
  const words=tomb?'錢塘蘇小小之墓':'斷橋殘雪';
  const canvas=document.createElement('canvas');
  canvas.width=192;canvas.height=192*words.length;
  const ctx=canvas.getContext('2d');ctx.fillStyle=tomb?'#3a3b34':'#c99540';
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold 166px STKaiti, KaiTi, "Songti SC", "Noto Serif CJK SC", serif';
  [...words].forEach((letter,i)=>ctx.fillText(letter,96,(i+.5)*192));
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const width=tomb?.38:.89;
  const m=new T.Mesh(new T.PlaneGeometry(width,width*words.length),
    new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  m.position.set(0,tomb?2.37:3.16,tomb?3.193:.446);
  node.add(m);
}

function shelter(b,lod,tomb){
  const n=tomb?6:4,near=lod===2;
  const column=tomb?0x908d80:0x9d3526,beam=tomb?0x65665f:0x662d20;
  const trim=tomb?0xb5af9e:0xbc8950,plinth=tomb?0xa4a194:0x8a897e;
  const posts=tomb?4.86:5.14,edge=tomb?7.1:7.84;
  const block=(w,d,z,y,h,c)=>b.bar([-w/2,y+h/2,z],[w/2,y+h/2,z],d,h,c);
  b.lathe(n*2,[[-3.4,8.73,slate],[-.21,8.73,granite],[-.14,8.85,granite],
    [0,8.85,0xbcb9ac,true],[0,6.85,slate],[.21,6.85,light,true],
    [.21,6.34,granite],[.41,6.34,0xc8c3b4,true],[.41,5.89,slate],
    [.58,5.89,0xb5b0a2],[.63,5.98,0xbdb8ab,true]]);
  if(near)for(let i=0;i<n*2;i++){
    const a=(i+.5)*PI/n;
    b.bar(round(a,6.88,.013),round(a,8.83,.013),.03,.016,plinth,false);
    b.bar(round(a,3.03,.64),round(a,5.96,.64),.029,.013,granite,false);
  }
  if(tomb){
    b.lathe(lod?32:12,[[.62,2.94,slate],[.84,2.94,light],[.92,2.87,granite],
      [1.37,2.87,plinth],[1.48,2.98,light],[1.59,2.98,slate],[1.71,2.74,0x83837b],
      [1.88,2.71,0x858782],[2.22,2.52,0x8b8d85],[2.53,2.16,0x97988f],
      [2.82,1.59,0x9a9c92],[2.96,.94,0xa6a89f],[3.02,.38,0xaaa99f]]);
    if(near)for(let i=0;i<16;i++){
      const a=(i+.5)*PI/8;
      b.bar(round(a,2.876,.91),round(a,2.876,1.42),.027,.032,slate,false);
    }
    block(1.52,.84,2.89,.62,.29,slate);
    block(1.06,.45,2.94,.87,3.02,light);
    block(.9,.08,3.14,.97,2.83,granite);
    // Raised front face of the low rectangular headstone.
    block(.78,.066,3.153,1,2.76,0xd3cdb9);
    block(1.11,.52,2.94,3.88,.1,granite);
  }else{
    block(3.6,2.29,0,.62,.27,0x7c776c);
    block(3.18,1.86,0,.89,.32,plinth);
    block(3.32,1.95,0,1.21,.13,light);
    block(2.29,.81,0,1.34,3.88,0x50524c);
    block(1.93,.077,.398,1.43,3.62,0x444742);
    block(2.49,1.04,0,5.18,.19,slate);
    block(2.31,.93,0,5.37,.18,0x57574e);
    if(lod)for(const s of [-1,1]){
      b.bar([s*.97,1.43,.418],[s*.97,5.06,.418],.06,.06,granite);
      b.bar([s*1.03,1.43,.413],[s*1.03,5.06,.413],.048,.048,slate);
    }
  }
  const tiles=[0x334645,0x41514d,0x4c605e,0x374944,0x50605c];
  const cuts=near?(tomb?24:32):lod?10:4,bands=near?7:lod?5:3;
  for(let i=0;i<n;i++){
    const p=(t,y,r=posts)=>side(n,i,t,r,y);
    const [x,,z]=p(0,.63);
    b.lathe(tomb?4:lod?12:6,[[.62,.7,slate],[.84,.7,granite],[.89,.76,light],
      [1.05,.69,plinth],[1.19,.57,column],[6.42,.53,trim],[6.52,.65,beam],[6.78,.71,beam]],x,z);
    b.bar(p(0,6.33),p(1,6.33),.54,.52,beam,false);
    b.bar(p(0,6.64),p(1,6.64),.72,.17,trim,false);
    if(lod){
      b.bar(p(0,5.91),p(1,5.91),.25,.14,column,false);
      b.bar(p(.05,6.31,posts+.36),p(.95,6.31,posts+.36),.07,.09,trim,false);
      for(let t of [0,1]){
        const sign=t===0?1:-1;
        b.bar(p(t,5.11),p(t+.24*sign,6.09),.3,.32,column);
        if(near)b.bar(p(t,5.57),p(t+.18*sign,6.12),.36,.12,trim);
      }
      for(let k=0;k<5;k++){
        const t=k/5;
        b.bar(p(t,6.6),p(t,7.02,posts+.94),.28,.25,column,false);
        b.bar(p(t-.061,6.86,posts+.67),p(t+.061,6.86,posts+.67),.35,.2,trim,false);
      }
    }
    const surface=(a,u,off=0)=>{
      const corner=Math.abs(2*a-1)**3*u**3;
      return p(a,7.26+3.58*(1-u)**1.84+1.48*corner+off,.37+(edge-.37)*u+.44*corner);
    };
    for(let c=0;c<cuts;c++){
      const a=c/cuts,d=(c+1)/cuts;
      for(let j=0;j<bands;j++){
        const u=j/bands,v=(j+1)/bands;
        b.quad(surface(a,v),surface(d,v),surface(d,u),surface(a,u),tiles[(c+2*j)%5],true);
        if(c===0)b.bar(surface(0,u,.09),surface(0,v,.09),.24,.26,0x697971,false);
        else if(near){
          const ridge=t=>surface(a,t,.073);
          b.quad(surface(a-.19/cuts,u),surface(a-.19/cuts,v),ridge(v),ridge(u),0x59706b,true);
          b.quad(ridge(u),ridge(v),surface(a+.19/cuts,v),surface(a+.19/cuts,u),0x2b3a38,true);
        }
      }
      const lip=(l,r,col)=>b.quad(surface(a,1,l),surface(d,1,l),surface(d,1,r),surface(a,1,r),col);
      lip(-.15,0,0x63736f);lip(-.34,-.15,beam);lip(-.4,-.34,trim);
      b.quad(surface(a,1,-.4),surface(d,1,-.4),p(d,6.86,.37),p(a,6.86,.37),beam);
      if(near&&c%2===0)b.bar(p(a,6.83,posts),surface(a,1,-.405),.09,.1,column,false);
    }
    b.bar(surface(0,.99,.07),p(0,9.27,edge+.83),.23,.24,0x75817a);
  }
  b.lathe(lod?12:6,[[10.54,.81,slate],[10.84,.74,trim],[10.98,.48,slate],
    [11.22,.64,plinth],[11.46,.55,granite],[11.71,.26,slate],[12.05,.04]]);
}

// Faceted, weathered outcrops grow out of the height field and tuck below it.
// The level central cap supports the pagoda on all eight sides.
function ruby(b,lod,geo,cx,cy,cz){
  const count=lod===2?38:lod?24:12;
  const earth=[0x8a5141,0xa8664e,0x955446,0x794439,0xa5614a,0x845043,0x995340];
  const tan=[0xb87554,0xa4644e,0xbb8060,0xbd8766,0x976352];
  const tau=PI*2,noise=(i,j)=>sin(i*122.2+j*71.857)*.62+.38*cos(i*89.54+j*73.92);
  const shell=(j,r,d,flat=false)=>Array.from({length:count},(_,i)=>{
    const a=tau*i/count,s=sin(a),c=cos(a);
    const radius=r*(1+(flat?.015:.116)*noise(i,2)+(flat?0:.088)*sin(a*3+.6));
    const x=s*radius,z=c*radius;
    const y=flat?d:Math.min(-1.5,geo.ground(cx+x,cz+z)-cy+d+noise(i,j)*2.6);
    return [x,y,z];
  });
  const ring=(A,B,col,band,exposed=false)=>{
    for(let i=0;i<count;i++){
      const j=(i+1)%count;
      b.quad(A[i],A[j],B[j],B[i],col[(i*17+band*31+(i%7)*band)%col.length],exposed);
    }
  };
  const cap=shell(0,15.1,-.72,true);
  for(let i=0;i<count;i++)b.tri([0,-.74,0],cap[i],cap[(i+1)%count],tan[i%5],true);
  let prev=cap;
  for(const [k,[radius,d]] of [[19,3.7],[22,2],[23,5.8],[29,4.3],[31,1.5],[32,4.8],[38,3.8],[47,-7.4]].entries()){
    const next=shell(k+1,radius,d);
    ring(next,prev,k%3?earth:tan,k,k%3===0);
    prev=next;
  }
  if(!lod)return;
  // Fracture planes vary over individual blocks, with dark undersides.
  const total=lod===2?38:19;
  for(let i=0;i<total;i++){
    const a=i*2.39996,r=21+(i%7)*3.42,x=r*sin(a),z=r*cos(a);
    const y=geo.ground(cx+x,cz+z)-cy;
    const h=Math.min(-.92,y+5+noise(i,4)*4.5);
    const block=(dy,k)=>Array.from({length:6},(_,j)=>{
      const t=a+tau*j/6;
      return [x+(6+noise(i,j)*2)*k*sin(t),dy+noise(i,j)*1.17,z+(5+noise(i,j)*1.5)*k*cos(t)];
    });
    const base=block(y-10,1.33),mid=block(h-1.9,1),top=block(h,.74);
    for(let j=0;j<6;j++){
      const u=(j+1)%6;
      b.quad(base[j],base[u],mid[u],mid[j],earth[(i+2*j)%7]);
      b.quad(mid[j],mid[u],top[u],top[j],tan[(i+j)%5]);
      b.tri([x,h+.24,z],top[j],top[u],tan[(i+2)%5],true);
    }
  }
}

// Continue the Xiling deck using the same local axis as the bridge.
function xiling(b,lod){
  const n=lod===2?10:5,m=lod?6:2;
  const x=i=>-22.46-i*10.72/n;
  const p=(u,v,h=0)=>[u,1.65-(u+22.46)*.013+h,v];
  for(let i=0;i<n;i++){
    const a=x(i),d=x(i+1);
    b.quad(p(a,-6.36),p(a,6.36),p(d,6.36),p(d,-6.36),0x858277);
    for(let j=0;j<m;j++){
      const s=12.72*j/m-6.36,t=12.72*(j+1)/m-6.36;
      b.quad(p(a,s,.02),p(a,t-.023,.02),p(d+.021,t-.023,.02),p(d+.021,s,.02),
        [0xb7b4a6,0xc5c1b5,0xbebbae,0xb5b4aa][(i+j*3)%4],true);
    }
    for(const s of [-6.36,6.36])b.quad(p(a,s,-1),p(d,s,-1),p(d,s),p(a,s),granite);
  }
  b.quad(p(x(n),-6.36,-1),p(x(n),6.36,-1),p(x(n),6.36),p(x(n),-6.36),granite);
}

export function north(scene,geo,anchors){
  const approach=stoneLOD('西泠桥 · 墓前石板',xiling,[110,335],[74,210]);
  const [bx,bz]=geo.pts.西泠桥;
  approach.position.set(bx,0,bz);approach.rotation.y=-Math.atan2(34.821126,32.2136);
  scene.add(approach);
  const [cx,cz]=geo.pts.保俶塔,cy=geo.ground(cx,cz);
  const rocks=stoneLOD('宝石山 · 赭岩',(b,lod)=>ruby(b,lod,geo,cx,cy,cz),[350,880],[198,690]);
  rocks.position.set(cx,cy,cz);scene.add(rocks);
  anchors.push([cx,cz,42]);
  geo.travel.mark(cx,cz,23,cy);
  for(let i=0;i<16;i++){
    const x=cx+34*sin(i*PI/8),z=cz+34*cos(i*PI/8);
    geo.travel.mark(x,z,11,Math.min(cy,geo.ground(x,z)+10));
  }
  for(const [name,[x,z],yaw,tomb] of [
    ['断桥残雪碑亭',geo.pts.断桥残雪,47,false],
    ['苏小小墓 · 慕才亭',[-1090,-1015],125,true]
  ]){
    const y=tomb?2.16:2.10;
    const o=stoneLOD(name,(b,lod)=>shelter(b,lod,tomb),[134,482],[87,330],
      (node,lod)=>inscription(node,lod,tomb));
    o.rotation.y=yaw*PI/180;o.position.set(x,y,z);scene.add(o);
    anchors.push([x,z,tomb?11:12]);
    geo.travel.mark(x,z,8.2,y+12.1);geo.shadow(x,z,14);
  }
}

