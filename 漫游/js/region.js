import * as T from '../vendor/three.module.min.js';
import {stoneLOD,frosted} from './architecture.js';
import {U} from './light.js';

// This lower-resolution layer surrounds the original two-metre lake atlas.
// Channel R distinguishes open water and streams. G is distance to shore, B roads.
export async function regionMap(get){
  const [map,t]=await Promise.all([get('region.json').then(v=>v.json()),new T.TextureLoader().loadAsync('./data/region.png')]);
  const {width:w,height:h}=t.image,el=document.createElement('canvas');
  el.width=w;el.height=h;
  const c=el.getContext('2d');c.drawImage(t.image,0,0);
  const pixels=c.getImageData(0,0,w,h).data;
  el.width=el.height=1;
  const atlas=new T.DataTexture(pixels,w,h);
  atlas.minFilter=atlas.magFilter=T.LinearFilter;atlas.needsUpdate=true;
  U.region.value=atlas;
  function sample(x,z,channel=1){
    const i=Math.round((x+8160)/6),j=Math.round((z+3936)/6);
    if(i<0||j<0||i>=w||j>=h)return channel===1?255:0;
    return pixels[(j*w+i)*4+channel];
  }
  return {map,sample};
}

// The bank wall follows the exterior and the river islands. The 6 m mask
// handles the water cut; the wall below it hides the gap at grazing angles.
function embankment(scene,geo){
  const pos=[],tint=[];
  const add=(x,z,y,c)=>{pos.push(x,y,z);tint.push(...c)};
  for(const ring of geo.region.map.water[0]){
    for(let i=1;i<ring.length;i++){
      const [x,z]=ring[i-1],[u,v]=ring[i];
      if(Math.abs(x)>7100||Math.abs(u)>7100||z>9250||v>9250||z< -3100||v< -3100)continue;
      const count=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/21));
      let a=x,b=z;
      for(let j=1;j<=count;j++){
        const X=x+(u-x)*j/count,Z=z+(v-z)*j/count;
        const low=[.075,.13,.125],top=[.45,.41,.32];
        add(a,b,-.4,low);add(a,b,1.62,top);add(X,Z,-.4,low);
        add(X,Z,-.4,low);add(X,Z,1.62,top);add(a,b,1.62,top);
        a=X;b=Z;
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
  const bank=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  bank.name='钱塘江 · 江岸';scene.add(bank);
}

// Keep one straight span on the road centreline. Truss and pier spacing are illustrative.
function crossing(scene,geo){
  const segment=(geo.region.map.bridges||[]).flatMap(r=>r.slice(1).map((p,i)=>[r[i],p]))
    .filter(([[x,z]])=>x<0&&z>4400).sort((a,b)=>length(b)-length(a))[0];
  function length([[x,z],[u,v]]){return Math.hypot(x-u,z-v)}
  if(!segment||length(segment)<500)return;
  const [[x,z],[u,v]]=segment,L=length(segment),half=L/2,n=16;
  const steel=0x435957,pier=0x969481,line=0xc2bfab;
  const bridge=stoneLOD('钱塘江大桥',(b,l)=>{
    const deck=t=>Math.min(25,2.1+(half-Math.abs(t))*.16);
    for(let j=0;j<n;j++){
      const a=(j/n-.5)*L,c=a+L/n,h=deck(a),top=deck(c);
      b.bar([a,h,0],[c,top,0],16.5,2.08,steel);
      b.quad([a,h+1.1,-8],[c,top+1.1,-8],[c,top+1.1,8],[a,h+1.1,8],0x858681,true);
      if(j)b.bar([a,-1,0],[a,h-1,0],8,18,pier);
      if(!l)continue;
      if(j)b.bar([a,h-10,-10],[a,h-10,10],10,1.9,pier);
      for(const s of [-7.7,7.7]){
        b.bar([a,h+2,s],[c,top+2,s],.55,1.39,line);
        if(!j||j===n-1)continue;
        b.bar([a,h-8,s],[c,top-8,s],1.26,1.37,steel);
        const steps=l===2?12:6;
        for(let k=0;k<steps;k++){
          const pt=i=>[a+(c-a)*i/steps,h+(top-h)*i/steps-(i%2?8:1),s];
          b.bar(pt(k),pt(k+1),.8,.89,steel,false);
        }
      }
    }
  },[1150,2450],[750,1830]);
  bridge.position.set((x+u)/2,0,(z+v)/2);bridge.rotation.y=-Math.atan2(v-z,u-x);
  scene.add(bridge);
}

function outskirts(scene,geo){
  const homes=geo.region.map.buildings;
  if(!homes.length)return;
  const levels=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),homes.length);
  const caps=new T.InstancedMesh(new T.CylinderGeometry(.18,.707,1,4).rotateY(Math.PI/4),frosted(),homes.length);
  const o=new T.Object3D();
  let n=0;
  for(const [x,z,w,d,yaw,H] of homes){
    if(geo.region.sample(x,z,0)||geo.region.sample(x,z,2)||geo.blocked(x,z,Math.hypot(w,d)*.5))continue;
    const base=geo.ground(x,z),h=Math.min(H||4+d*.28,23),slope=Math.min(6,d*.29);
    o.rotation.y=-yaw*Math.PI/180;
    o.position.set(x,base+h/2-2,z);o.scale.set(w,h+4,d);o.updateMatrix();
    levels.setMatrixAt(n,o.matrix);levels.setColorAt(n,new T.Color(0xeadfc9).multiplyScalar(.81+.07*(n%4)));
    o.position.y=base+h+slope*.5;o.scale.set(w+2,slope,d+2);o.updateMatrix();
    caps.setMatrixAt(n,o.matrix);caps.setColorAt(n,new T.Color(0x4c5954).multiplyScalar(.83+.08*(n%4)));
    n++;
  }
  levels.count=caps.count=n;scene.add(levels,caps);
}

export function riverside(scene,geo){
  const rim=new T.Group();rim.name='钱塘江与远郊';scene.add(rim);
  embankment(rim,geo);crossing(rim,geo);outskirts(rim,geo);
  geo.rim=rim;
}

// Adjacent terrain keeps the original woodland textures and seasonal shader.
// An independent seed keeps all eight existing views reproducible.
export function regionalTrees(scene,geo,trees,spec,sprites){
  let seed=1834231;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const batches=new Map(),field=geo.region.sample;
  for(let i=0;i<104000;i++){
    const x=-7440+random()*12600,z=-3430+random()*11600;
    if(x> -3150&&x<2750&&z<3010&&z> -3072)continue;
    if(random()>Math.min((x+7440)/870,(z+3430)/630,(8160-z)/650))continue;
    const y=geo.ground(x,z),d=field(x,z);
    if(d<134||field(x,z,0)||field(x,z,2))continue;
    if(y<22&&d>202&&random()>.14)continue;
    if(y>20&&x> -5900&&x<2360&&z<4460&&random()<.49)continue;
    const h=y>30?19+random()*31:10+random()*16;
    if(geo.blocked(x,z,h*.41))continue;
    const code=Math.floor((x+8000)/1750)+16*Math.floor((z+4000)/1750);
    if(!batches.has(code))batches.set(code,[]);
    batches.get(code).push(trees.length/3);
    trees.push(x,y-.4,z);spec.push(h,random()<.17?5:random()<.54?6:7,d<169&&random()<.012?1:0,random());
  }
  const compact=matchMedia('(max-width:700px), (pointer:coarse)').matches;
  const woodland=[];
  for(const ids of batches.values()){
    const subset=ids.filter(i=>!geo.clearView(trees[i*3],trees[i*3+2],spec[i*4])&&
      (!compact||(spec[i*4+3]*17.28)%1>.38));
    if(subset.length)woodland.push(subset);
  }
  sprites.forest(scene,woodland);
}
