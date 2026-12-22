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

// Lotus scale in metres. A corolla reaches at most 30 cm across beside
// the 90 cm bridge rail. Three stages share the same curved petal section.
const tau=2*PI;
function form(draw){
  const pos=[],col=[],idx=[],cache=new Map();
  const point=(x,y,z,hex,gain=1)=>{
    if(!cache.has(hex))cache.set(hex,new T.Color(hex));
    const c=cache.get(hex);col.push(c.r*gain,c.g*gain,c.b*gain);
    pos.push(x,y,z);return pos.length/3-1;
  };
  function strip(n,m,sample,wrap=true){
    let prev;
    for(let j=0;j<=m;j++){
      const row=[];
      for(let i=0;i<(wrap?n:n+1);i++)row.push(sample(i/n,j/m,i,j));
      if(j)for(let i=0;i<n;i++){
        const k=(i+1)%row.length;
        idx.push(prev[i],row[i],prev[k],prev[k],row[i],row[k]);
      }
      prev=row;
    }
  }
  function stalk(path,r,color,sides=4){
    // The local ring follows the tangent, including overhanging dry heads.
    strip(sides,path.length-1,(u,t,i,j)=>{
      const [x,y,z]=path[j],a=path[Math.max(0,j-1)],c=path[Math.min(j+1,path.length-1)];
      const d=Math.atan2(c[0]-a[0],c[1]-a[1]),w=r*(1.1-t*.34),s=w*cos(u*tau);
      return point(x+s*cos(d),y-s*sin(d),z+w*sin(u*tau),color,.7+.55*t);
    });
  }
  draw(point,strip,stalk,idx);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  g.setIndex(idx);g.computeVertexNormals();return g;
}
function corolla(stage,l){
  return form((v,strip,stalk,idx)=>{
    const bud=stage===2,half=stage===1;
    const tiers=bud?[6,4]:half?[7,6,4]:[8,7,5];
    stalk(l===2?[[.088,-1.91,0],[.034,-.87,0],[-.016,-.37,0],[0,.006,0]]:[[.088,-1.91,0],[0,.006,0]],.011,0x759145,l===2?5:3);
    // Outer petals spread horizontally. Curved flanks are broadest just
    // above mid-height and roll inward at the rim. Tips carry carmine dye.
    for(let j=0;j<(l===2?tiers.length:l?2:1);j++){
      const count=l===2?tiers[j]:l?6-j:5;
      const top=(bud?.196:half?.152:.083)+j*(bud?.012:half?.019:.035);
      const reach=(bud?.012:half?.091:.148)*(1-j*.196);
      const width=(bud?.032:half?.05:.057)*(1-j*.157);
      for(let k=0;k<count;k++){
        const a=tau*k/count+j*2.03,span=reach*(.92+.08*noise(a)),height=top*(.92+.16*noise(a+17));
        const flare=bud?.053:half?.042:.006+j*.009;
        const rows=l===2?[0,.23,.54,.8,.944,1]:l?[0,.64,1]:[0,.58,1];
        strip(l===2?4:l?2:1,rows.length-1,(u,vv,i,m)=>{
          const t=rows[m],s=2*u-1,w=width*(.036+.964*Math.pow(Math.max(0,sin(t*PI)),.53))*(.88+.23*t);
          const cup=s*s*sin(t*PI);
          const radius=.009*(1-t)+span*t+flare*sin(t*PI)-cup*(bud?.008:.01);
          const lateral=s*w;
          const y=height*(t-.066*sin(t*tau))+cup*(bud?.002:.015);
          const color=t<.1?0xf89a99:t<.3?0xffdfc6:t<.67?0xffeee2:t<.9?0xffacc1:0xf55281;
          return v(cos(a)*radius-sin(a)*lateral,y,sin(a)*radius+cos(a)*lateral,color,1.19-.17*s*s);
        },false);
      }
    }
    if(!bud&&l){
      const h=half?.114:.078;
      strip(l===2?12:6,2,(u,t)=>{
        const r=t===0?.009:t===1?.0005:.029;
        return v(r*cos(tau*u),t===0?.003:h+t*.004,r*sin(tau*u),t===0?0xe89523:t===1?0xffec75:0xffc546);
      });
      if(l===2){
        // Rounded anthers on the stamen ring and inset dots in the receptacle.
        for(let i=0;i<18;i++){
          const a=tau*i/18,r=.04+.006*sin(11*a),y=h+.012*noise(i+9);
          const q=(dr,dy,da,c)=>v(dr*cos(a+da),dy,dr*sin(a+da),c);
          const top=q(r,y,0,0xffdd52),l=q(r,y-.007,-.134,0xffad22),rgt=q(r,y-.007,.134,0xffad22);
          idx.push(q(.021,.018,0,0xfb8b19),l,rgt,l,top,rgt);
        }
        for(let i=0;i<7;i++){
          const a=tau*i/6,x=i?.017*cos(a):0,z=i?.017*sin(a):0;
          const pit=t=>v(x+.004*cos(t),h+.005,z+.004*sin(t),0xa26817);
          idx.push(pit(0),pit(2.09),pit(4.19));
        }
      }
    }
  });
}
function pad(l){
  return form((v,strip,stalk,idx)=>{
    stalk(l===2?[[.04,-1.43,0],[.086,-.42,0],[0,.0003,0]]:[[.04,-1.43,0],[0,.0003,0]],.015,0x607d43,l===2?5:3);
    const n=l===2?24:l?16:7,center=v(0,.003,0,0xafd095);
    let prev;
    const surface=(a,t,vein=0)=>{
      const r=t*(.58+.027*cos(5*a)+.021*sin(7*a));
      const wave=.061*sin(a*3+.5)+.037*cos(6*a)+.024*cos(9*a);
      return [r*cos(a),.146*t+wave*t*t+.064*t*sin(a)+vein,r*sin(a)];
    };
    for(const t of l===2?[.26,.68,1]:[1]){
      const row=[];
      for(let i=0;i<n;i++)row.push(v(...surface(tau*i/n,t,i%2?.008:0),t<.45?0x64a584:t<.9?0x419575:l===1?0x64ab72:0x76b873,i%2?.9:1.14));
      for(let j=0;j<n;j++){
        const k=(j+1)%n;
        if(prev)idx.push(prev[j],prev[k],row[j],row[j],prev[k],row[k]);
        else idx.push(center,row[k],row[j]);
      }
      prev=row;
    }
    const veins=l===2?12:l?8:0;
    for(let i=0;i<veins;i++){
      const a=tau*i/veins,rows=l===2?[.026,.26,.68,.935]:[.026,.9];
      strip(1,rows.length-1,(u,t,j,k)=>{
        const r=rows[k],w=(l===2?.004:.006)*(1.06-r),[x,y,z]=surface(a,r,.007);
        return v(x+sin(a)*w*(2*u-1),y,z-cos(a)*w*(2*u-1),l===2?0xa4c984:0x96ba79);
      },false);
    }
  });
}
// Sparse remains: leaf margin curls over into brittle lobes; the pod
// bends past horizontal so its upper seed disk faces the water.
function remnant(leaf){
  return form((v,strip,stalk,idx)=>{
    const bend=path=>new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p))).getPoints(14).map(p=>p.toArray());
    const bronze=0x765737;
    if(leaf){
      stalk(bend([[-.17,-.1,0],[-.02,.29,0],[-.08,.66,0],[-.027,.85,0],[.06,.93,0]]),.016,bronze,5);
      strip(31,6,(u,t,i)=>{
        const a=u*tau,h=sin(5*a)*.075+cos(8*a)*.058;
        const length=.37+.032*sin(3*a)+.021*cos(7*a)+.047*noise(11*i);
        const fold=.75*sin(4*a)+.47*cos(6*a)+.13*cos(13*a);
        const r=length*sin(t*(2.38+.37*fold));
        const dye=0x8e643f,fade=t<.8?1:.75;
        return v(.06+r*cos(a)+.26*t*t,.93-.47*t*t+t*h-.157*t*cos(a),r*sin(a)*.68,
          i%3?dye:0xc9ac79,fade*(1.14-.52*t+.18*fold));
      });
    }else{
      stalk(bend([[-.15,-.12,0],[-.062,.54,0],[-.14,1.03,0],[-.1,1.21,0],[.02,1.28,0],[.13,1.245,0],[.19,1.18,0]]),.014,bronze,5);
      const p=(x,y,z,c)=>v(.19+.92*y+.39*x,1.18-.39*y+.92*x,z,c);
      strip(12,3,(u,t,i,j)=>{
        const r=[.009,.08,.102,.0001][j];
        return p(r*cos(tau*u),[0,.097,.115,.115][j],r*sin(tau*u),j===3?0xcd9b66:i%2?0x7a5331:0x906638);
      });
      for(let i=0;i<8;i++){
        const c=i?.054:0,a=tau*i/7,x=c*cos(a),z=c*sin(a);
        const pit=t=>p(x+.014*cos(t),.118,z+.014*sin(t),0x39281f);
        idx.push(pit(0),pit(1.57),pit(3.14),pit(3.14),pit(4.71),pit(0));
      }
    }
  });
}

// Batches share world-space transformations. Each cell can send its leaves
// and flowers to separate LODs, with hysteresis near each transition.
function lotusBeds(scene,geo,plants,places){
  const small=matchMedia('(max-width:700px), (pointer:coarse)').matches;
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  const groups=[],cells=new Map(),o=new T.Object3D(),tint=new T.Color();
  function batch(name,shape,max,material=mat){
    const mesh=new T.InstancedMesh(shape,material,max);mesh.name=name;
    mesh.setColorAt(0,tint);mesh.count=0;mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    groups.push(mesh);scene.add(mesh);return mesh;
  }
  const sizes=[plants.length,Math.min(3900,plants.length),Math.min(1200,plants.length)];
  const leaves=sizes.map((n,l)=>batch('荷叶 '+l,pad(l),n));
  const flowers=[0,1,2].map(k=>sizes.map((n,l)=>l===0&&k!==0?null:batch(['盛开','半开','花苞'][k]+l,corolla(k,l),n)));
  const spent=[batch('低垂莲蓬',remnant(false),512),batch('卷曲残荷',remnant(true),512)];
  // Soft occlusion just above the lake helps anchor each stalk to the water.
  const wash=batch('荷影',new T.PlaneGeometry(1.77,1.77).rotateX(-PI/2),4600,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{summer:U.summer,autumn:U.autumn,winter:U.winter},
    vertexShader:`varying vec2 q;
      void main(){
        q=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 q;
      uniform float summer,autumn,winter;
      void main(){
        float falloff=1.-smoothstep(.12,.96,dot(q,q));
        float alpha=summer*.245+(autumn+winter)*.149;
        gl_FragColor=vec4(.027,.16,.17,alpha*falloff);
      }`
  }));
  const place=(x,y,z,r,h,a,roll,color)=>{
    o.position.set(x,y,z);o.rotation.set(0,a,roll,'YXZ');o.scale.set(r,h,r);o.updateMatrix();
    return {matrix:o.matrix.clone(),color};
  };
  const tones=[0xffffff,0xffece3,0xffbad1,0xff96b9,0xffebef];
  // Pick the nearest opening between leaf rims once, before batching.
  // Reuse the planting grid to keep adjacent corollas apart as well.
  function opening(x,z,r,a){
    let best=-Infinity,X,Z;
    for(let j=0;j<12;j++){
      const angle=a+j*2.39996,d=.678*r+.036+(j%3)*.039;
      const u=x+d*cos(angle),v=z-d*sin(angle);
      const cell=Math.floor(u/1.5)+Math.floor(v/1.5)*8192;
      let gap=1;
      for(let k=-1;k<=1;k++)for(let l=-1;l<=1;l++){
        const near=places.get(cell+k+l*8192);
        if(near)for(const [px,pz,s] of near)
          gap=Math.min(gap,Math.sqrt((px-u)**2+(pz-v)**2)-(s?.63*s:.36));
      }
      if(gap>best){best=gap;X=u;Z=v}
      if(gap>.108)break;
    }
    const cell=Math.floor(X/1.5)+Math.floor(Z/1.5)*8192;
    if(!places.has(cell))places.set(cell,[]);
    places.get(cell).push([X,Z,0]);
    return [X,Z];
  }
  for(const [x,z,r,flower,old] of plants){
    const seed=x*31.868+z*1.49,a=tau*noise(seed),k=noise(seed+11);
    const u=Math.floor(x/7),v=Math.floor(z/7),id=u+2048*v;
    if(!cells.has(id))cells.set(id,{ball:new T.Sphere(new T.Vector3(u*7+3.5,.9,v*7+3.5),6.4),rows:[],lod:-2});
    const float=k<.155,y=float?.028:.27+.625*noise(seed+33);
    const green=new T.Color(0x81bde2).lerp(new T.Color(0xfff7b8),noise(seed+23));
    const data={k,bed:x< -1600&&z< -680&&z> -760,pad:place(x,y,z,r,float?.31:1,a,float?.014:(k-.56)*.73,green)};
    data.wash=place(x+.26*y,.019,z+.12*y,r,1,0,0,tint);
    if(flower){
      const t=noise(seed+27);data.kind=t<.56?0:t<.85?1:2;
      const scale=1.3+.24*noise(seed+14); // 花比实际略大，从岸上的镜头才看得清
      const [fx,fz]=opening(x,z,r,a);
      data.flower=place(fx,1.02+.49*noise(seed+39),fz,scale,scale,a+.16,(noise(seed+4)-.5)*.192,
        new T.Color(tones[Math.floor(noise(seed+6)*tones.length)]));
    }
    if(old){
      data.dry=place(x,0,z,.8+.33*k,.73+.57*noise(seed+9),a,.72*(k-.5),
        new T.Color(0xc0ab9b).lerp(new T.Color(0xfff3ea),noise(seed+8)));
      data.rest=+(noise(seed+17)<.61);
    }
    cells.get(id).rows.push(data);
  }
  let seasonDirty=true;
  const before=geo.updateGrove;
  const push=(mesh,item)=>{
    if(mesh.count===mesh.instanceMatrix.count)return;
    mesh.setMatrixAt(mesh.count,item.matrix);mesh.setColorAt(mesh.count++,item.color);
  };
  geo.updateGrove=(camera,frustum)=>{
    before?.(camera,frustum);
    const summer=U.summer.value,spring=U.spring.value,dry=U.autumn.value+U.winter.value;
    let dirty=seasonDirty;
    for(const c of cells.values()){
      const d=c.ball.center.distanceTo(camera.position);
      const lod=d>(summer>.05?500:150)||!frustum.intersectsSphere(c.ball)?-1:
        d<(c.lod===2?20:18)*(small?.79:1)?2:
        d<(c.lod>0?66:61)*(small?.72:1)?1:d<148?0:3;
      if(c.lod!==lod){c.lod=lod;dirty=true}
    }
    if(!dirty)return;
    seasonDirty=false;
    for(const m of groups)m.count=0;
    for(const {rows,lod} of cells.values()){
      if(lod<0)continue;
      for(const p of rows){
        if((lod===1||lod===2)&&(summer>.05||dry>.05&&p.dry))push(wash,p.wash);
        if(summer>.05){
          if(lod===3){if(p.k>.52)push(leaves[0],p.pad);continue}
          push(leaves[lod],p.pad);
          if(p.flower&&(lod!==0||p.kind===0))push(flowers[p.kind][lod],p.flower);
        }else if(spring>.1&&p.bed&&p.k<.24)push(leaves[0],p.pad);
        if(dry>.05&&p.dry&&lod!==3)push(spent[p.rest],p.dry);
      }
    }
    for(const m of groups){
      m.visible=m.count>0;
      if(!m.count)continue;
      m.scale.y=m===wash?1:m===spent[0]||m===spent[1]?U.autumn.value+.77*U.winter.value:
        summer>.05?summer:.12*spring;
      for(const a of [m.instanceMatrix,m.instanceColor]){
        a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize);a.needsUpdate=true;
      }
    }
  };
  return ()=>{seasonDirty=true};
}
export function banks(scene,geo,sites,pads){
  const groups=strips(geo,sites);
  for(const g of groups){
    const layer=stoneLOD('湖岸 · '+g.name,(b,level)=>{
      if(level)for(const part of g.parts)masonry(b,g,part,level);
    },[199,505],[141,360]);
    layer.position.set(g.x,0,g.z);scene.add(layer);
  }
  geo.fitBanks(groups);
  const [cx,cz]=geo.pts.曲院风荷;
  const paths=geo.lake.trails.filter(t=>t.name==='小瀛洲').map(t=>t.coords.map(local));
  const bridge=geo.ways.filter(w=>w.name.endsWith('桥'));
  const places=new Map(),plants=[];
  function plant(x,z,r,flower,old=false){
    if(geo.field(x,z,0)<210||geo.field(x,z)>126||(x> -760&&x< -724&&z>1149&&z<1180))return;
    if(x>cx+8&&x<cx+41&&z>cz-46&&z<cz+6&&bridgePath.some((p,i)=>i&&distance([x-cx,z-cz],p,bridgePath[i-1])<2.55))return;
    if(x> -480&&x< -311&&z>285&&z<540&&paths.some(line=>line.some((p,i)=>i&&distance([x,z],p,line[i-1])<2.32)))return;
    if(bridge.some(w=>distance([x,z],w.coords[0],w.coords.at(-1))<11.5))return;
    if(Math.abs(x+325.7)<18&&Math.abs(z+1020)<13)return;
    const u=Math.floor(x/1.5),v=Math.floor(z/1.5),id=u+8192*v;
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      const list=places.get(id+i+j*8192);
      if(list&&list.some(([a,b,s])=>(a-x)**2+(b-z)**2<.172*(s+r)**2))return;
    }
    if(!places.has(id))places.set(id,[]);
    const root=[x,z,r,flower,old];
    places.get(id).push(root);plants.push(root);
  }
  // Group plants around clearings and keep the bridge corridors open.
  for(const [x,z,r,n] of [
    [-1708,-719,7,172],[-1714,-726,4,58],[-1715,-714,6,111],[-1698,-726,10,225],
    [-1699,-744,7,158],[-1717,-743,5,80],[-1686,-735,12,247],[-1683,-715,8,125],
    [-1100,-119,10,166],[-1087,-185,9,193],[-1067,-196,7,110],[-1066,-160,8,159],
    [-273,-992,7,116],[-283,-1016,7,128],[-293,-996,6,97],[-280,-1009,5,35],
    [-288,-1018,9,95],[-269,-1001,5,50],[-288,-993,9,41],[-269,-1011,5,46],
    [-375,328,8,175],[-382,346,6,130],[-381,340,5,50],[-369,336,7,144],[-397,339,8,150],
    [-405,390,8,145],[-379,404,6,124],[-385,417,9,151],[-409,407,4,55]
  ]){
    for(let k=0;k<n;k++){
      const s=x+z*3.1+k*8.216,t=tau*noise(s),d=r*Math.sqrt(noise(s+2));
      plant(x+d*cos(t),z+d*sin(t)*.83,.65+.48*noise(s+3),noise(s+4)<.53,
        x< -1600&&d<r*.52&&noise(s+5)<.38);
    }
  }
  for(const [x,,z,r,a,t,flower] of pads){
    plant(x,z,.63+.48*t,flower);
    if(r>1.87)plant(x+.92*cos(a),z+.92*sin(a),.78+.37*noise(a),noise(a+3)<.31);
  }
  for(const g of groups){
    if(!['曲院风荷','花港观鱼','平湖秋月','柳浪闻莺','小瀛洲','压堤桥','湖心亭'].includes(g.name))continue;
    for(const p of g.parts){
      if(noise(p.seed+29)>(g.name==='曲院风荷'?.82:.47))continue;
      const d=3+noise(p.seed)*5;
      for(let i=0;i<17;i++){
        const t=p.seed+i*13.117;
        plant(p.x+p.nx*d+(noise(t+11)-.5)*12,p.z+p.nz*d+(noise(t+21)-.5)*11,
          .67+noise(t+12)*.48,noise(t+97)<.34);
      }
    }
  }
  return lotusBeds(scene,geo,plants,places);
}
