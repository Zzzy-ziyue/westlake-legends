import * as T from '../vendor/three.module.min.js';

// A private stream keeps the original positions, forest atlas and boats intact.
function sequence(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
const {sin,cos,PI}=Math;
const tau=2*PI;
const vec=(x,y,z)=>new T.Vector3(x,y,z);
const polar=(r,y,a)=>vec(r*cos(a),y,r*sin(a));
const species=['樟','桃','柳'];

// Per-branch masks. R is light, G marks twigs, B distinguishes peach flowers.
// Each strip is rooted at the centre of its lower edge before orientation.
export function sprays(){
  const rand=sequence(601),can=document.createElement('canvas');
  can.width=2048;can.height=1024;
  const c=can.getContext('2d');
  const ink=(v,g=0,b=0)=>'rgb('+Math.floor(v)+','+g+','+b+')';
  function stroke(x,y,u,v,r){
    c.strokeStyle=ink(106,230);c.lineWidth=r;c.lineCap='round';
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+u)/2-7,(y+v)/2+6,u,v);c.stroke();
  }
  function leaf(x,y,a,w,l,t){
    c.fillStyle=ink(t);c.save();c.translate(x,y);c.rotate(a);
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(.44*l,-w,l,0);
    c.quadraticCurveTo(.46*l,w,0,0);c.fill();c.restore();
  }
  function blossom(x,y,r,t){
    c.fillStyle=ink(t,0,255);
    for(let j=0;j<5;j++){
      const a=tau*j/5+x;
      c.beginPath();c.ellipse(x+cos(a)*r*.56,y+sin(a)*r*.56,r*.59,r*.45,a,0,tau);c.fill();
    }
    c.fillStyle=ink(87,0,255);c.beginPath();c.arc(x,y,r*.31,0,tau);c.fill();
    c.fillStyle=ink(236,0,160);c.fillRect(x-r*.12,y-r*.12,r*.24,r*.24);
  }
  for(let tile=0;tile<8;tile++){
    c.save();c.translate(tile%4*512,Math.floor(tile/4)*512);
    c.beginPath();c.rect(5,5,502,502);c.clip();
    if(tile>=6){
      // Long sparse switches, with individually angled, tapering leaves.
      for(let i=0;i<13;i++){
        const x=30+rand()*451,l=237+rand()*240,k=rand()*6.28,shade=80+rand()*99;
        let u=256,v=505;
        for(let j=1;j<=32;j++){
          const t=j/32,px=256+(x-256)*Math.min(1,t*5)+sin(7*t+k)*12,py=505-l*t;
          stroke(u,v,px,py,2.7-t*1.5);
          for(const side of [-1,1])if(rand()>.09)leaf(px,py,-PI/2+side*(.22+rand()*.74),4+rand()*5,22+rand()*15,shade+rand()*56-t*24);
          u=px;v=py;
        }
      }
    }else{
      const peach=tile===2||tile===3,willow=tile>=4;
      const flowers=[];
      for(let k=0;k<(peach?14:21);k++){
        const a=(k/(peach?13:20)-.5)*2.33+rand()*.2;
        const x=256+sin(a)*(113+rand()*102),y=440-cos(a)*(235+rand()*172);
        const tone=79+rand()*60+(380-y)*.14;
        const sx=256+(x-256)*.35,sy=492+(y-492)*.54;
        stroke(256,508,sx,sy,5.2);stroke(sx,sy,x,y,3.1);
        for(let i=0;i<7;i++){
          const t=.27+.73*i/6,b=a+(i%2?1:-1)*(.52+rand()*.64);
          const u=sx+(x-sx)*t,v=sy+(y-sy)*t;
          const tx=u+sin(b)*(23+rand()*54),ty=v-cos(b)*(32+rand()*54);
          stroke(u,v,tx,ty,1.94);
          for(let j=0;j<(peach?3:7);j++){
            const f=rand(),dx=u+(tx-u)*f,dy=v+(ty-v)*f;
            leaf(dx,dy,b-PI/2+(rand()-.5)*2.5,willow?9:peach?13:18+rand()*12,26+rand()*33,tone-26+rand()*76);
          }
          if(peach)for(let j=0;j<4;j++){
            const f=.36+rand()*.74;
            flowers.push([u+(tx-u)*f+rand()*23-12,v+(ty-v)*f+rand()*23-12,7+rand()*12,tone-2+rand()*66]);
          }
        }
      }
      for(const args of flowers)blossom(...args);
    }
    c.restore();
  }
  const texture=new T.CanvasTexture(can);texture.flipY=false;texture.anisotropy=2;return texture;
}

// A variant combines woody axes, forked boughs and oriented leaf sprays
// in one geometry. The two LODs follow the same main branches.
function treeGeometry(kind,version,high){
  const rand=sequence(83+kind*173+version*977),fol=sequence(51+version*43+kind*11);
  const pos=[],data=[],index=[],peach=kind===1,willow=kind===2;
  function emit(p,u,v,type,light){pos.push(p.x,p.y,p.z);data.push(u,v,type,light)}
  function limb(a,b,r,w,n){
    const axis=b.clone().sub(a).normalize();
    const u=axis.clone().cross(vec(0,0,1)).normalize(),v=axis.clone().cross(u);
    const base=pos.length/3;
    for(let j=0;j<n;j++){
      const angle=tau*j/n,dir=u.clone().multiplyScalar(cos(angle)).addScaledVector(v,sin(angle));
      const l=.68+.22*dir.x+.17*dir.z+.13*dir.y;
      emit(a.clone().addScaledVector(dir,r),0,0,11,l);
      emit(b.clone().addScaledVector(dir,w),0,0,11,l+.06);
      const k=base+2*j,m=base+2*((j+1)%n);
      index.push(k,k+1,m,m,k+1,m+1);
    }
  }
  function spray(root,a,length,width,tilt,light,hanging=false){
    const tile=(hanging?6:kind*2)+(fol()>.5?1:0),base=pos.length/3;
    const count=hanging&&high?3:1,twist=(fol()-.5)*1.25;
    const curl=high&&!hanging;
    for(let k=0;k<=count;k++){
      const f=k/count;
      const mid=root.clone().add(polar(length*(hanging?.12*f+.1*sin(f*PI):f*cos(tilt)),
                         length*f*(hanging?-1:sin(tilt)),a));
      for(const side of [-1,1]){
        let p=mid.clone().add(polar(side*width*.5,side*twist*width*.35*f,a+PI/2));
        emit(p,(tile%4+.5+side*.5)/4,(Math.floor(tile/4)+1-f)/2,kind+8,light*(.86+f*.18));
      }
      const j=base+2*k;
      if(k&&curl){
        const mid=root.clone().add(polar(length*.51*cos(tilt),length*(.5*sin(tilt)+.19),a));
        emit(mid,(tile%4+.5)/4,(Math.floor(tile/4)+.5)/2,kind+8,light*1.055);
        index.push(base,base+1,j+2,base+1,j+1,j+2,j+1,j,j+2,j,base,j+2);
      }else if(k)index.push(j-2,j-1,j,j,j-1,j+1);
    }
  }
  const lean=(version?1:-1)*(peach?.119:willow?.083:.054);
  const foot=vec(0,-.04,0),knee=vec(lean*.57,.147,.018),fork=vec(lean*.65,peach?.238:.306,-.016);
  const radius=willow?.022:peach?.018:.028;
  // A continuous fluted trunk, spreading roots and staggered spring points.
  const spine=[foot,foot.clone().lerp(knee,.41),knee,
    knee.clone().lerp(fork,.48).add(vec(.009,0,-.012)),fork,
    fork.clone().add(vec(.019,.081,.017)),fork.clone().add(vec(.012,.176,.037)),
    fork.clone().add(vec(-.036,.263,.05)),fork.clone().add(vec(.017,.35,.018))];
  const sides=high?12:6,radii=[1.68,1.2,1,.94,.86,.72,.58,.41,.18];
  for(let i=0;i<spine.length;i++){
    for(let j=0;j<sides;j++){
      const a=tau*j/sides+i*.085;
      const r=radius*radii[i]*(j%2?.95:1.09);
      const p=spine[i].clone().add(polar(r,0,a));
      emit(p,p.x,p.z,11,(.69+.17*cos(a)+.15*sin(a)+(j%2?-.06:.06))*(i<2?.69:1));
      if(i){const k=i*sides+j,m=i*sides+(j+1)%sides;index.push(k-sides,k,m,m,k-sides,m-sides)}
    }
  }
  if(high)for(let i=0;i<6;i++){
    const a=i*tau/6,tip=polar(radius*(2.34+fol()),-.008,a);
    limb(spine[1].clone().add(polar(radius*.78,.044,a)),tip,radius*.61,radius*.28,5);
  }
  const len=peach?9:10;
  for(let i=0;i<len;i++){
    const t=i/(len-1),a=i*2.4+.37*version+rand()*.64;
    const joint=spine[3+Math.floor(t*5)];
    const breadth=(peach?.365:willow?.348:.398)*(version?.91:1.04);
    const span=breadth*(1-t*.71)*(.82+rand()*.3);
    const height=(peach?.42:willow?.62:.52)+t*(peach?.325:willow?.213:.316)+rand()*.046;
    const p=joint.clone().add(polar(span*.34,.071+rand()*.049,a-.29));
    const end=polar(span+lean*.22,height,a);end.x+=lean*.7;
    const elbow=p.clone().lerp(end,.51).add(polar(.047,willow?.058:-.025,a+.85));
    limb(joint,p,.014,.01,high?6:4);
    if(high){limb(p,elbow,.013,.0078,5);limb(elbow,end,.008,.0038,4)}
    else limb(p,end,.012,.003,4);
    const light=.76+t*.27+fol()*.12;
    const size=peach?.239:willow?.189:.266;
    for(let j=-1;j<=1;j++){
      const angle=a+j*(.88+fol()*.36);
      const tip=j===0?end:elbow.clone().lerp(end,.31).add(polar(.1,.044+fol()*.056,angle));
      if(j!==0&&high)limb(elbow,tip,.0068,.0026,4);
      const origin=j===0?elbow.clone().lerp(end,.55):high?elbow.clone().lerp(tip,.58):p.clone().lerp(end,.68);
      const w=size*(.85+fol()*.33),tilt=.32+fol()*.72;
      spray(origin,angle,w,w*1.15,tilt,light);
      if(high){
        spray(tip,angle+.46,w*.74,w*.84,tilt+.43,light*.93);
        if(!willow){
          const lift=tip.clone().add(polar(.05,.072,angle+1.52));
          limb(tip,lift,.0039,.0014,3);
          spray(tip,angle+1.66,w*.69,w*.89,.95+fol()*.65,light*.86);
          spray(lift,angle-1.39,w*.51,w*.83,fol()*.55,light*.93);
        }
        spray(tip,angle-.69,w*.79,w*.98,tilt-.19,light*1.06);
      }
      if(willow){
        const drop=(.26+fol()*.33)*(version?.88:1);
        const start=high?tip:end;
        spray(start,angle,drop,.195,0,light,true);
        if(high)spray(start.clone().add(polar(.053,.025,angle)),angle+.83,drop*.84,.148,0,light*.91,true);
      }
    }
    spray(p,a,size*1.23,size*1.46,.96,light*.82);
    if(high)spray(elbow,a-1.23,size*.83,size*1.1,.83,light*.95);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('spray',new T.Float32BufferAttribute(data,4));g.setIndex(index);
  return g;
}

// Share the same autumn colour across each crown, its satellites and all LODs.
const autumnPalette=[
  [40,93,70],[57,119,72],[81,134,64],[93,142,76],
  [179,58,38],[199,76,29],[217,90,40],[178,52,35],
  [223,157,45],[234,184,56],[240,198,74],[206,146,42]
].map(([r,g,b])=>new T.Color(r/255,g/255,b/255));
export function autumnTint(spec,i){
  const type=spec[4*i+1],kind=spec[4*i+2],seed=spec[4*i+3];
  const evergreen=type===5||(kind===0&&type!==4&&(seed*79.23)%1<.405);
  const base=evergreen?0:kind===1||(type!==4&&(seed*43.73)%1<.48)?4:8;
  return autumnPalette[base+Math.floor(seed*4)];
}

// Billboard batches cover the broad hills. Close trees switch one by one,
// with a seed-dependent radius and hysteresis, keeping their original roots.
export function nearGroves(scene,sites,pts,trees,spec,parents,mat,sprites,geo){
  const compact=matchMedia('(max-width:700px), (pointer:coarse)').matches;
  const centres=sites.filter(s=>s[3][3]<600).map(([,key,,p])=>{
    const [x,z]=pts[key]||[p[0],p[2]];
    return [x,z,Math.min(151,93+p[3]*.17)**2];
  });
  const tiles=new Map(),local=[],family=[],skip=[],cards=[],counts=Array(6).fill(0);
  const reflected=[];
  for(let i=0;i<trees.length/3;i++){
    const x=trees[3*i],y=trees[3*i+1],z=trees[3*i+2],h=spec[4*i],type=spec[4*i+1],r=spec[4*i+3],parent=parents[i];
    if(!h)continue;
    const near=type<5&&centres.some(([u,v,d])=>(x-u)**2+(z-v)**2<d);
    if(compact&&(parent!==undefined?skip[parent]||r<.72:
      type!==4&&(r*77.73)%1<(near?.16:type>=6?.36:.27))){skip[i]=true;continue}
    if(near){
      const kind=type===4?2:spec[i*4+2]===1?1:0;
      const k=kind*2+(!compact&&r>.5?1:0);
      const tr=new T.Object3D();
      tr.position.set(x,y,z);tr.rotation.y=r*13.49;
      tr.scale.set(h*(.86+r*.24),h,h*(1.12-r*.24));tr.updateMatrix();
      const shape={matrix:tr.matrix,color:autumnTint(spec,i),k,level:2,
        bounds:new T.Sphere(vec(x,y+h*.5,z),h*.9),radius:.84+.32*((r*21.71)%1)};
      local.push(shape);family[i]=shape;counts[k]++;
    }else if(parent!==undefined)family[i]=family[parent];
    if(family[i])cards.push(i);
    else{
      const id=Math.floor(x/1360)+32*Math.floor(z/1360);
      if(!tiles.has(id))tiles.set(id,[]);
      tiles.get(id).push(i);
    }
    if(parent===undefined&&y<22&&h>=10&&geo.field(x,z)<177)reflected.push(i);
  }
  sprites.forest(scene,tiles.values(),sprites);
  if(reflected.length){
    const reflection=sprites(reflected);
    reflection.name='岸林倒影';reflection.layers.set(1);reflection.userData.reflect=true;scene.add(reflection);
  }
  if(!local.length)return;
  const far=sprites(cards);scene.add(far);
  const arrays=['spec','root','fall'].map(k=>{
    const attr=far.geometry.attributes[k];
    attr.setUsage(T.DynamicDrawUsage);return [attr,attr.array.slice()];
  });
  const meshes=[];
  for(let k=0;k<6;k++)if(counts[k])for(let l=compact?1:0;l<2;l++){
    const kind=k>>1,mesh=new T.InstancedMesh(treeGeometry(kind,k%2,l===0),mat,counts[k]);
    mesh.name=species[kind]+(l?' · 中':' · 近');mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.count=0;
    meshes[k+l*6]=mesh;scene.add(mesh);
  }
  const before=geo.updateGrove;
  geo.updateGrove=(camera,frustum)=>{
    before?.(camera,frustum);
    let changed=false;
    for(const m of meshes)if(m)m.count=0;
    for(const o of local){
      const d=o.bounds.center.distanceTo(camera.position)/o.radius;
      const l=!compact&&d<(o.level===0?173:155)?0:
        d<(compact?277:420)*(o.level===2?.94:1)?1:2;
      if(l!==o.level){changed||=l===2||o.level===2;o.level=l}
      if(l===2||!frustum.intersectsSphere(o.bounds))continue;
      const m=meshes[l*6+o.k];
      m.setMatrixAt(m.count,o.matrix);m.setColorAt(m.count++,o.color);
    }
    for(const m of meshes)if(m){
      m.visible=m.count>0;
      if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
    }
    if(changed){
      let n=0;
      for(let i=0;i<cards.length;i++)if(family[cards[i]].level===2){
        for(const [a,v] of arrays)for(let j=0;j<a.itemSize;j++)a.array[n*a.itemSize+j]=v[i*a.itemSize+j];
        n++;
      }
      for(const [a] of arrays)a.needsUpdate=true;
      far.geometry.instanceCount=n;
    }
  };
}
