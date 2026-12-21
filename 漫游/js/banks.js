import * as T from '../vendor/three.module.min.js';
import {local,clamp,D} from './land.js';
import {U} from './light.js';
import {bridgePath} from './gardens.js';
import {stoneLOD} from './architecture.js';
const {sin,cos,PI,hypot}=Math;
const length=(a,b)=>hypot(b[0]-a[0],b[1]-a[1]);
const normal=(a,b)=>[(b[1]-a[1])/length(a,b),(a[0]-b[0])/length(a,b)];
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const noise=n=>{const t=sin(n*354.74+91.8)*45817.171;return t-Math.floor(t)};
function distance(p,a,b){
  const x=b[0]-a[0],z=b[1]-a[1];
  const t=clamp(((p[0]-a[0])*x+(p[1]-a[1])*z)/(x*x+z*z||1));
  return hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*z);
}

// Ring winding puts water to the right for both the outer lake and islands.
// Mitre the joins, narrowing the pavement at tight bends to avoid overlaps.
function joins(ring){
  const pts=ring.map(local).filter((p,i,list)=>!i||length(p,list[i-1])>.12);
  if(pts.length>1&&length(pts[0],pts.at(-1))<.12)pts.pop();
  if(pts.length<3)return [];
  return pts.map((p,i)=>{
    const prev=pts.at(i-1),next=pts[(i+1)%pts.length];
    const a=normal(prev,p),b=normal(p,next),den=Math.max(.45,1+a[0]*b[0]+a[1]*b[1]);
    const nx=(a[0]+b[0])/den,nz=(a[1]+b[1])/den;
    const turn=Math.abs(nx*b[1]-nz*b[0]);
    const width=Math.min(3.42,.43*Math.min(length(prev,p),length(p,next))/(turn||.001));
    return [...p,nx,nz,width];
  });
}
function strips(geo,sites){
  const views=sites.filter(s=>s[3][3]<600).map(([,name,,[x,y,z,r,yaw,pitch]])=>{
    const u=sin(yaw*D),v=cos(yaw*D),l=r*cos(pitch*D);
    return {name,x,z,u,v,cx:x+u*l,cz:z+v*l,reach:Math.min(156,r*.72+22),parts:[],pads:[]};
  });
  const crossings=geo.ways.filter(s=>s.name.endsWith('桥'));
  for(const poly of geo.lake.polygons)for(const ring of poly){
    const joints=joins(ring);
    // Dressed coping all the way round the small ornamental pool.
    const pool=joints.length>0&&joints.every(([x,z])=>x> -760&&x< -725&&z>1147&&z<1180);
    for(let j=0;j<joints.length;j++){
      const a=joints[j],b=joints[(j+1)%joints.length],size=length(a,b),[nx,nz]=normal(a,b);
      const candidates=views.filter(g=>distance([g.x,g.z],a,b)<g.reach);
      if(!candidates.length)continue;
      const N=Math.ceil(size/7);
      for(let i=0;i<N;i++){
        const [x,z]=mix(a,b,(i+.5)/N);
        const g=candidates.find(g=>{
          if(pool)return g.name==='花港观鱼';
          const dx=g.cx-x,dz=g.cz-z,depth=dx*g.u+dz*g.v;
          return hypot(x-g.x,z-g.z)<g.reach && depth>9 && Math.abs(dx*g.v-dz*g.u)<.77*depth+7 && nx*dx+nz*dz>-.06*depth;
        });
        if(!g||geo.ground(x,z)>1.71)continue;
        if(crossings.some(s=>distance([x,z],s.coords[0],s.coords.at(-1))<(s.name==='断桥'?10.1:6.9)))continue;
        const ends=[mix(a,b,i/N),mix(a,b,(i+1)/N)];
        const path=pool||geo.field(x-2.5*nx,z-2.5*nz,0)<128&&geo.ground(x-2*nx,z-2*nz)<1.67;
        g.parts.push({ends,path,x,z,nx,nz,L:size/N,seed:x*.7+z*.6});
      }
    }
  }
  return views.filter(g=>g.parts.length);
}
function masonry(b,g,part,level){
  const {ends:[a,c],path,L,seed}=part;
  const at=(p,d,h)=>[p[0]-g.x+d*p[2],h,p[1]-g.z+d*p[3]];
  const point=(t,d,h)=>mix(at(a,d,h),at(c,d,h),t);
  const band=(lo,hi,d,e,y,z,col,frost=false,fn=point)=>
    b.quad(fn(lo,d,y),fn(hi,d,y),fn(hi,e,z),fn(lo,e,z),col,frost);
  const near=level===2;
  const gray=[0x918d82,0xa19d8e,0x858680,0x9b978d,0xaaa493,0x908f86,0xa4a399];
  const pick=(k,palette)=>palette[Math.floor(noise(seed+k)*palette.length)];
  // Recessed mortar bed, dark wet footing and three courses in running bond.
  band(0,1,.135,.135,-.12,1.65,0x52544d);
  const blocks=Math.max(1,Math.round(L/1.53));
  for(let j=0;j<4;j++){
    const y=[-.12,.24,.69,1.15][j],h=[.225,.67,1.13,1.602][j];
    for(let k=0;k<blocks+j%2;k++){
      const lo=Math.max(0,(k-(j%2)*.5)/blocks),hi=Math.min(1,(k+1-(j%2)*.5)/blocks)-.016/L;
      const d=.195+.043*noise(seed+17*k+21*j);
      const col=j===0?pick(k,[0x586455,0x505a4f,0x616958]):j===1?pick(k+10,[0x747867,0x71766d,0x838175]):pick(k+j*13,gray);
      band(lo,hi,d,d,y,h,col);
      if(!near)continue;
      band(lo,hi,d,.136,h,h+.018,0xb5af9c);
      band(lo,hi,.136,d,y-.011,y,0x5d5e57);
      for(const t of [lo,hi])b.quad(point(t,.132,y),point(t,d,y),point(t,d,h),point(t,.132,h),0x716c62);
      if(j===1&&noise(seed+k)>.46){
        const m=lo+(hi-lo)*.33;
        b.tri(point(lo,d+.003,y),point(hi,d+.003,y),point(m,d+.004,y+.11),0x626c55);
      }
    }
  }
  // Dressed cap with a small drip lip and pale bevel.
  band(0,1,.12,.385,1.566,1.593,0x665f55);
  band(0,1,.345,.345,1.587,1.774,0x877f72);
  band(0,1,.345,-.53,1.77,1.77,0x9a9382,true);
  const caps=Math.max(1,Math.round(L/1.87));
  for(let k=0;k<caps;k++){
    const lo=k/caps,hi=(k+1)/caps-.024/L;
    const color=pick(k-7,[0xcac4b1,0xc2beae,0xd3cbb7,0xc9c2b3]);
    band(lo,hi,.39,.39,1.59,1.764,color);
    band(lo,hi,.39,.334,1.764,1.817,0xe0d8c1,true);
    band(lo,hi,.334,-.54,1.817,1.817,color,true);
  }
  band(0,1,-.54,-.54,1.817,1.50,0x958e80);
  if(!path||Math.min(a[4],c[4])<.94)return;
  const walk=(t,u,h)=>mix(at(a,-.526-u*(a[4]-.526),h),at(c,-.526-u*(c[4]-.526),h),t);
  band(0,1,0,1,1.704,1.63,0x999282,true,walk);
  const slabs=[0xbdb8ac,0xc8c0af,0xc2baaa,0xb5b1a9,0xcfc7b5,0xc3bdb2];
  const divisions=Math.max(1,Math.round(L/1.32));
  for(let j=0;j<3;j++){
    const u=j*.3,v=u+.293;
    for(let k=0;k<divisions+j%2;k++){
      const lo=Math.max(0,(k-(j%2)*.5)/divisions),hi=Math.min(1,(k+1-(j%2)*.5)/divisions)-.019/L;
      band(lo,hi,u,v,1.726-u*.074,1.726-v*.074,pick(j*8+k+42,slabs),true,walk);
    }
  }
  band(0,1,.90,1,1.675,1.675,0xaba594,true,walk);
  band(0,1,1,1,1.675,1.42,0x817e70,false,walk);
  for(const t of [0,1])b.quad(walk(t,0,1.45),walk(t,0,1.72),walk(t,1,1.68),walk(t,1,1.45),0x9b978a);
}

// Nearby summer leaves have cupped edges, a sunken petiole and radiating veins.
function leafGeometry(near){
  if(matchMedia('(max-width:700px), (pointer:coarse)').matches)near=false;
  const n=near?24:14,rings=near?3:2,pos=[],colors=[],index=[];
  for(let j=0;j<=rings;j++){
    for(let i=0;i<n;i++){
      const a=i*PI*2/n,t=j/rings,r=t*(1+.044*sin(5*a)+.036*sin(a*7+1.7));
      const wave=(.066*sin(3*a+.52)+.036*cos(6*a)+.028*sin(9*a))*t*t;
      const vein=i%2===0;
      pos.push(r*cos(a),.035+t*.148+wave+(vein?.014:0),r*sin(a));
      const c=vein?1.04:.82;
      colors.push(c*(.58+t*.47),c*(.76+t*.24),c*(.6+t*.32));
      if(j){
        const p=(j-1)*n+i,q=(j-1)*n+(i+1)%n;
        if(j>1)index.push(p,q,p+n);
        index.push(q,q+n,p+n);
      }
    }
  }
  if(near)for(let k=0;k<8;k++){
    const a=k*PI/4,m=pos.length/3;
    for(let j=0;j<=3;j++){
      const t=j/3*.89;
      const rise=.035+t*.148+(.066*sin(3*a+.52)+.036*cos(6*a)+.028*sin(9*a))*t*t;
      for(let side of [-1,1]){
        const offset=side*(.011-.008*t);
        pos.push(t*cos(a)-offset*sin(a),rise+.021,t*sin(a)+offset*cos(a));
        colors.push(1.41,1.18,1.07);
      }
      if(j){let p=m+2*j;index.push(p-2,p-1,p,p,p-1,p+1)}
    }
  }
  // Short submerged stems keep raised leaves connected to the water.
  const base=pos.length/3;
  for(let i=0;i<5;i++){
    const a=i*2*PI/5,u=.018*cos(a),v=.018*sin(a);
    pos.push(u,.045,v,u-.09,-1.65,v);colors.push(.49,.75,.56,.22,.48,.42);
    const p=base+i*2,q=base+(i+1)%5*2;index.push(p,q,p+1,q,p+1,q+1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(index);g.computeVertexNormals();
  return g;
}
function lotusFlower(){
  const pos=[],colors=[],idx=[];
  function v(a,r,h,c){
    pos.push(r*cos(a),h,r*sin(a));colors.push(...new T.Color(c).toArray());
  }
  for(let k=0;k<15;k++){
    const a=k*2.4,inner=k>=9,r=inner?.315:.553,h=inner?.716:.488,n=pos.length/3;
    v(a,.043,.025,0xe88f98);
    v(a-.55,r*.68,h*.42,0xffcfcd);v(a+.55,r*.68,h*.42,0xffe0d7);
    v(a,r*.54,h*.62,0xfff4df);v(a,r,h,0xe65585);
    idx.push(n,n+1,n+3,n,n+3,n+2,n+1,n+4,n+3,n+3,n+4,n+2);
  }
  for(let i=0;i<9;i++){
    const a=i*2*PI/9,u=(i+1)*2*PI/9,n=pos.length/3;
    v(a,.022,-2.6,0x385c41);v(u,.022,-2.6,0x47643b);v(a,.027,.065,0x62814c);v(u,.027,.065,0x62814c);
    v(a,.112,.37,0xffb52d);v(u,.112,.37,0xffc341);v(a,0,.39,0xffdc59);
    idx.push(n,n+1,n+2,n+1,n+2,n+3,n+2,n+3,n+4,n+3,n+4,n+5,n+4,n+5,n+6);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();
  return g;
}
export function banks(scene,geo,sites,pads,material,cone){
  const groups=strips(geo,sites),summer=[],replace=new Set(),shared=[];
  const mat=material.clone();mat.vertexColors=true;
  const transform=new T.Object3D(),seasonal=[];
  function earlyAndLate(node,g){
    // Delicate emerging leaves in spring, seed heads and remnant stalks
    // after summer. Use the same roots as the summer lotus beds.
    if(g.name!=='曲院风荷')return;
    const roots=g.pads.filter(([x,,z],i)=>i%3===0&&hypot(x-cx,z-cz)<62);
    if(!roots.length)return;
    const shoots=new T.InstancedMesh(shared[1]??=leafGeometry(false),mat,roots.length);
    const stalks=new T.InstancedMesh(shared[4]??=new T.CylinderGeometry(.024,.045,1,4,1,true),material,roots.length);
    const pods=new T.InstancedMesh(shared[5]??=new T.CylinderGeometry(.227,.071,.25,7),material,roots.length);
    let count=0;
    roots.forEach(([x,,z,r,a,t],i)=>{
      const stem=1+noise(a)*1.2,lean=(noise(a*77)-.5)*.94,h=stem*cos(lean);
      transform.position.set(x-g.x,.075,z-g.z);
      transform.rotation.set(.08,a,.27*t);transform.scale.setScalar(r*.41);transform.updateMatrix();
      shoots.setMatrixAt(i,transform.matrix);shoots.setColorAt(i,new T.Color(0x76ac52).lerp(new T.Color(0xabcd61),t));
      transform.position.y=h*.5-.07;transform.rotation.set(0,a,lean,'YXZ');
      transform.scale.set(1,stem,1);transform.updateMatrix();
      stalks.setMatrixAt(i,transform.matrix);stalks.setColorAt(i,new T.Color(0x80673c));
      if(i%3===1){
        transform.translateY(stem*.5);transform.rotation.z=lean*1.2-.4;
        transform.scale.setScalar(1);transform.updateMatrix();
        pods.setMatrixAt(count,transform.matrix);pods.setColorAt(count++,new T.Color(0x9c7636));
      }
    });
    pods.count=count;node.add(shoots,stalks,pods);
    const update=()=>{
      shoots.visible=U.spring.value>.1;
      shoots.scale.y=Math.max(.02,U.spring.value);
      stalks.visible=U.autumn.value+U.winter.value>.1;
      pods.visible=U.autumn.value>.1;
      stalks.scale.y=pods.scale.y=Math.max(.02,U.autumn.value+.65*U.winter.value);
    };
    seasonal.push(update);update();
  }
  function leaves(node,g,level){
    const items=level?g.pads:g.pads.slice(0,g.original);
    if(!items.length)return;
    if(level)earlyAndLate(node,g);
    const geom=level?(shared[level]??=leafGeometry(level===2)):cone;
    const layer=new T.Group();
    const mesh=new T.InstancedMesh(geom,level?mat:material,items.length);mesh.name=g.name+' · 荷叶';
    const blossoms=[];
    items.forEach(([x,y,z,r,a,t,flower],i)=>{
      transform.position.set(x-g.x,y,z-g.z);
      transform.rotation.set((t-.5)*.4,a,sin(a*3.71)*.159);
      transform.scale.set(r,.91*r,(.91+t*.14)*r);
      if(!level){
        transform.scale.setScalar(r);
        transform.rotation.set((t-.5)*.56,a,items[i].roll);
      }
      transform.updateMatrix();mesh.setMatrixAt(i,transform.matrix);
      mesh.setColorAt(i,new T.Color(level?0x23674d:0x297146).lerp(new T.Color(level?0x99c85b:0xa3ce55),t));
      if(flower)blossoms.push([x,y,z,r,a]);
    });
    layer.add(mesh);
    if(blossoms.length){
      const flowers=new T.InstancedMesh(shared[3]??=lotusFlower(),mat,blossoms.length);
      blossoms.forEach(([x,y,z,r,a],i)=>{
        transform.position.set(x-g.x+.39*r,y+.64*r,z-g.z+.22*r);
        transform.rotation.set(.11,a,.12);transform.scale.setScalar(.96*r);
        transform.updateMatrix();flowers.setMatrixAt(i,transform.matrix);
      });
      layer.add(flowers);
    }
    summer.push(layer);node.add(layer);
    layer.visible=current>.1;layer.scale.y=Math.max(.05,current);
  }
  const [cx,cz]=geo.pts.曲院风荷;
  const skipBloom=(x,z)=>(x> -760&&x< -724&&z>1149&&z<1180)||
    (x>cx+8&&x<cx+41&&z>cz-46&&z<cz+6&&bridgePath.some((p,i)=>i&&distance([x-cx,z-cz],p,bridgePath[i-1])<3.15));
  pads.forEach(([x,,z],i)=>{if(skipBloom(x,z))replace.add(i)});
  let current=0;
  for(const g of groups){
    // Keep the established garden beds and only add pockets on visible water.
    const occupied=[];
    for(let k=0;k<pads.length;k++){
      const [x,h,z,r]=pads[k];
      if(replace.has(k)||hypot(x-g.x,z-g.z)>g.reach+24)continue;
      if(!g.parts.some(p=>hypot(p.x-x,p.z-z)<24))continue;
      occupied.push([x,z,r]);
      g.pads.push(pads[k]);replace.add(k);
    }
    g.original=g.pads.length;
    if(['曲院风荷','花港观鱼','平湖秋月','柳浪闻莺','小瀛洲','压堤桥','湖心亭'].includes(g.name)){
      for(const p of g.parts){
        if(noise(p.seed+29)>(g.name==='曲院风荷'?.82:.47))continue;
        const depth=3+noise(p.seed)*5;
        for(let i=0;i<22;i++){
          const t=p.seed+i*13.117;
          const x=p.x+p.nx*depth+(noise(t+11)-.5)*12;
          const z=p.z+p.nz*depth+(noise(t+21)-.5)*11;
          const r=.51+noise(t+12)*.91;
          if(skipBloom(x,z)||geo.field(x,z,0)<200||geo.field(x,z)>126||occupied.some(([u,v,s])=>(u-x)**2+(v-z)**2<.62*(s+r)**2))continue;
          if(geo.ways.some(w=>w.name.endsWith('桥')&&distance([x,z],w.coords[0],w.coords.at(-1))<12))continue;
          occupied.push([x,z,r]);
          g.pads.push([x,.046+r*(.09+.25*noise(t+47)),z,r,t,noise(t+65),noise(t+97)<.15]);
        }
      }
    }
    const layer=stoneLOD('湖岸 · '+g.name,(b,level)=>{
      if(level)for(const part of g.parts)masonry(b,g,part,level);
    },[199,505],[141,360],(node,level)=>leaves(node,g,level));
    layer.position.set(g.x,0,g.z);scene.add(layer);
  }
  geo.fitBanks(groups);
  function bloom(value){
    current=value;
    seasonal.forEach(update=>update());
    for(const layer of summer){layer.visible=value>.1;layer.scale.y=Math.max(.05,value)}
  }
  return {bloom,replace,skipBloom};
}
