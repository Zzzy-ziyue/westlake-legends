import {southern} from './southern.js';
import {gardens,waterside} from './gardens.js';
import {huxin} from './huxin.js';
import {pinghu} from './pinghu.js';
import {fields} from './fields.js';
import {sanctuaries} from './sanctuaries.js';
import {regionMap,riverside} from './region.js';
import {stages,approaches,displaced,travelField} from './stages.js';
import * as T from '../vendor/three.module.min.js';
import {base,hillside,output,U,uniform} from './light.js';
import * as A from './architecture.js';

let seed=982013;
export function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
export const local=([lon,lat])=>[(lon-120.145)*96160,(30.245-lat)*110860];
export const D=Math.PI/180;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const clamp=(t,a=0,b=1)=>Math.min(b,Math.max(a,t));
export const smooth=t=>clamp(t)**2*(3-2*clamp(t));
const qty=401, n=3072;
export async function geo(){
  const get=async file=>{const res=await fetch(window.lakeFiles?.[file]||'./data/'+file); if(!res.ok)throw Error(file);return res};
  const [waterBands,region,lake,city,heights,shore]=await Promise.all([get("water-bands.json").then(r=>r.json()),regionMap(get),get('lake.json').then(r=>r.json()),get('city.json').then(r=>r.json()),
    get('elevation.bin').then(r=>r.arrayBuffer()),new T.TextureLoader().loadAsync(window.lakeFiles?.['shore.png']||'./data/shore.png')]);
  const hgt=new Int16Array(heights);
  const read=document.createElement('canvas');read.width=read.height=n;
  const ctx=read.getContext('2d');ctx.drawImage(shore.image,0,0);
  const img=ctx.getImageData(0,0,n,n).data;
  read.width=read.height=1;shore.flipY=false;shore.generateMipmaps=false;shore.minFilter=T.LinearFilter;
  U.shore.value=shore;
  function field(x,z,c=1){
    const a=Math.round((x+3372)/2),b=Math.round((z+3072)/2);
    if(a<0||b<0||a>=n||b>=n)return c===1?255:0;
    return img[(a+b*n)*4+c];
  }
  const pts=Object.fromEntries(Object.entries(lake.points).map(([k,v])=>[k,local(v)]));
  Object.assign(pts,{
    六和塔:[-1769,5180],灵隐寺:[-4635,244],飞来峰:[-4672,679],城隍阁:[1455,745],
    八卦田:[189,3514],龙井:[-3671,2339],虎跑:[-1912,3530]
  });
  const ways=lake.ways.map(o=>({...o,coords:o.coords.map(local)}));
  let dry=new Float32Array(qty**2);
  for(let i=0;i<dry.length;i++){
    let x=(i%qty-200)*40,z=(Math.floor(i/qty)-200)*40,dist=field(x,z)-128;
    const raw=(hgt[i]*4+(hgt[i+1]??hgt[i])+(hgt[i-1]??hgt[i])+(hgt[i-qty]??hgt[i])+(hgt[i+qty]??hgt[i]))/8;
    let h=Math.max(0,raw-11);
    const city=smooth((x-795)/500)*smooth((1450-z)/650)+smooth((-z-2120)/320)*smooth((x+1300)/620);
    h=h*(1-.92*clamp(city));
    h=Math.max(0,h-3)*2.12*smooth((dist-28)/89);
    const tower=Math.hypot(x-pts.雷峰塔[0],z-pts.雷峰塔[1]);
    h=lerp(h,73,smooth((156-tower)/81));
    const bao=Math.hypot(x-pts.保俶塔[0],z-pts.保俶塔[1]);
    h=lerp(h,145,smooth((88-bao)/65));
    dry[i]=1.55+h;
  }
  // Keep the original elevations for deterministic forest sampling. Only
  // adjust the rendered terrain by outlying shorelines.
  const seedHeights=dry.slice(),reserves=[];
  const blocked=(x,z,r)=>reserves.some(([u,v,w,d])=>((x-u)/(w+r))**2+((z-v)/(d+r))**2<1);
  for(let i=0;i<dry.length;i++){
    const x=(i%qty-200)*40,z=(Math.floor(i/qty)-200)*40;
    const d=region.sample(x,z)-128;
    if(d<99)dry[i]=1.55+(dry[i]-1.55)*smooth((d-46)/53);
    // The original east-city flattening also suppressed Wushan. Restore the
    // ridge from the same DEM and level the two hilltop footprints locally.
    const crest=Math.hypot((x-1455)/365,(z-843)/518);
    if(crest<1){
      const restored=1.55+Math.max(0,hgt[i]-14)*2.12;
      dry[i]=lerp(dry[i],restored,smooth((1-crest)/.46));
      dry[i]=lerp(dry[i],145,smooth((115-Math.hypot(x-1455,z-745))/58));
    }
    dry[i]=lerp(dry[i],58,smooth((98-Math.hypot(x+1769,z-5180))/40));
  }
  function ground(x,z,levels=dry){
    x=clamp(x/40+200,0,399.99);z=clamp(z/40+200,0,399.99);
    const i=Math.floor(x)+qty*Math.floor(z),a=x%1,b=z%1;
    return lerp(lerp(levels[i],levels[i+1],a),lerp(levels[i+qty],levels[i+qty+1],a),b);
  }
  function surface(x,z){
    const i=Math.floor(x/40)+200,j=Math.floor(z/40)+200,k=i+qty*j;
    const u=x/40+200-i,v=z/40+200-j;
    return u+v<1?dry[k]*(1-u-v)+dry[k+1]*u+dry[k+qty]*v:
      dry[k+qty+1]*(u+v-1)+dry[k+1]*(1-v)+dry[k+qty]*(1-u);
  }
  const shade=document.createElement('canvas');shade.width=shade.height=2048;
  const ink=shade.getContext('2d');ink.fillStyle='white';ink.fillRect(0,0,2048,2048);
  const blob=document.createElement('canvas');blob.width=blob.height=48;
  let c=blob.getContext('2d'),g=c.createRadialGradient(24,24,0,24,24,24);
  g.addColorStop(0,'rgba(0,0,0,.68)');g.addColorStop(.57,'rgba(0,0,0,.37)');g.addColorStop(1,'rgba(0,0,0,0)');
  c.fillStyle=g;c.fillRect(0,0,48,48);
  function shadow(x,z,w,d=w){
    ink.drawImage(blob,(x+3372-w*.68)/3,(z+3072-d*.9)/3,w*2/3,d*2/3);
  }
  // Linear filtering of a binary 2 m mask can expose little wedges of
  // grass outside a masonry face. Encode signed distances at just the bank
  // texels. The grass, water depth and road channels keep their source values.
  function fitBanks(groups){
    const closest=new Map();
    for(const g of groups)for(const {ends:[a,b],nx,nz} of g.parts){
      const dx=b[0]-a[0],dz=b[1]-a[1];
      const x0=Math.floor((Math.min(a[0],b[0])+3372)/2)-3;
      const z0=Math.floor((Math.min(a[1],b[1])+3072)/2)-3;
      const x1=Math.ceil((Math.max(a[0],b[0])+3372)/2)+3;
      const z1=Math.ceil((Math.max(a[1],b[1])+3072)/2)+3;
      for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
        const x=i*2-3372-a[0],z=j*2-3072-a[1];
        const t=clamp((x*dx+z*dz)/(dx*dx+dz*dz));
        const d=Math.hypot(x-dx*t,z-dz*t),id=j*n+i;
        if(d>5 || d>=(closest.get(id)??Infinity))continue;
        closest.set(id,d);
        const side=x*nx+z*nz;
        img[4*id]=clamp(128+39*(side+.17),0,255);
      }
    }
    const tex=new T.DataTexture(img,n,n);
    tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
    U.shore.value=tex;
  }
  return {field,ground,surface,dry,lake,city,pts,ways,shadow,shade,fitBanks,seedHeights,region,reserves,blocked,waterBands};
}

export function land(scene,geo){
  const {lake,dry,ground,shade}=geo;
  const g=new T.PlaneGeometry(16000,16000,400,400);g.rotateX(-Math.PI/2);
  const xyz=g.attributes.position;
  for(let i=0;i<dry.length;i++){
    xyz.setY(i,dry[i]);
    // Last row extends the surface into solid mist outside the measured grid.
    if(i%qty===0)xyz.setX(i,-10300);
    if(i%qty===400)xyz.setX(i,10300);
    if(i<qty)xyz.setZ(i,-10300);
    if(i>=400*qty)xyz.setZ(i,10300);
  }
  g.computeVertexNormals();
  // A single, fixed stitched mesh. Keep the full DEM at the lake and at every
  // hillside site, even when distant. Omit only interior vertices in outer tiles.
  const indices=[],mirror=[],tiles=new Set();
  for(let j=0;j<400;j+=4)for(let i=0;i<400;i+=4){
    const x=(i-198)*40,z=(j-198)*40;
    if((x>-3020&&x<2050&&z>-2520&&z<2250)||
       [[-4620,410,730],[-3640,2340,670],[-1900,3520,420],[-1770,5170,470],[185,3520,380],
        [-4400,-780,460],[-2640,2260,480]].some(([u,v,r])=>Math.hypot(u-x,v-z)<r))
      tiles.add(i+j*qty);
  }
  for(let j=0;j<400;j+=4)for(let i=0;i<400;i+=4){
    const a=i+j*qty,b=a+4*qty,c=a+4,d=b+4;
    mirror.push(a,b,c,b,d,c);
    if(tiles.has(a)){
      for(let z=0;z<4;z++)for(let x=0;x<4;x++){
        const k=a+x+z*qty;indices.push(k,k+qty,k+1,k+qty,k+qty+1,k+1);
      }
    }else{
      const center=a+2+qty*2;
      const edges=[[a,b,a-4],[b,d,a+qty*4],[d,c,a+4],[c,a,a-qty*4]];
      if(!edges.some(e=>tiles.has(e[2]))){indices.push(a,b,c,b,d,c);continue}
      for(const [p,q,other] of edges){
        const n=tiles.has(other)?4:1;
        for(let k=0;k<n;k++)indices.push(center,p+(q-p)*k/n,p+(q-p)*(k+1)/n);
      }
    }
  }
  g.setIndex(indices);
  geo.showRegion=active=>{geo.rim.visible=active};
  const tex=new T.CanvasTexture(shade);tex.flipY=false;
  let mesh=new T.Mesh(g,new T.ShaderMaterial({uniforms:{...U,ao:uniform(tex)},
    vertexShader:`varying vec3 world;varying vec3 norm;
    void main(){world=position;norm=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader:base+`
    uniform sampler2D ao;
    varying vec3 world;varying vec3 norm;
    void main(){
      vec2 uv=atlas(world.xz)+.5/3072.;
      bool inside=all(greaterThanEqual(uv,vec2(0)))&&all(lessThanEqual(uv,vec2(1)));
      vec2 area=outerUV(world.xz);
      vec3 mask=inside?texture2D(shore,uv).rgb:texture2D(region,area).rgb;
      if(mask.r>(inside?.50:.61))discard;
      float d=length(world-cameraPosition);
      ${hillside}
      col=mix(col,vec3(.86,.80,.67),smoothstep(.0,.92,mask.b)*.94);
      col=mix(vec3(.68,.65,.54),col,smoothstep(.50,.519,mask.g));
      vec3 snow=mix(vec3(.718,.816,.889),vec3(.976,.986,1.),clamp(.24+.70*light,0.,1.));
      snow+=.075*(rough-.46)+.059*(softness-.5);
      col=mix(col,snow,winter*smoothstep(.31,.88,norm.y));
      col*=mix(1.,.64+.36*texture2D(ao,uv).r,inside?1.:0.);
      if(!inside){
        float brook=smoothstep(.07,.3,mask.r);
        col=mix(col,mix(aqua,vec3(.79,.89,.89),.21+.34*winter),brook);
        col=mix(col,mix(vec3(.73,.68,.54),snow,winter),(1.-smoothstep(.51,.549,mask.g))*.62);
      }
      col=haze(col,world);
      if(!inside)col=mix(col,mist,boundary(world.xz));
      `+output+`}`
  }));
  mesh.renderOrder=-1;
  scene.add(mesh);
  const outline=new T.BufferGeometry();
  outline.setAttribute('position',xyz);outline.setAttribute('normal',g.attributes.normal);outline.setIndex(mirror);
  const rim=new T.Mesh(outline,mesh.material);rim.name='山影';rim.layers.set(1);rim.userData.reflect=true;
  rim.renderOrder=-1;scene.add(rim);
  const vertices=[],colors=[];
  for(let poly of lake.polygons)for(let ring of poly){
    let a=local(ring[ring.length-1]);
    for(let point of ring){const b=local(point);
      for(let [v,y] of [[a,-1],[a,1.66],[b,-1],[b,-1],[a,1.66],[b,1.66]]){
        vertices.push(v[0],y,v[1]);colors.push(...(y<0?[.075,.103,.096]:[.45,.41,.34]));
      }
      a=b;
    }
  }
  const edge=new T.BufferGeometry();edge.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  edge.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  scene.add(new T.Mesh(edge,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
}

// Keep a spatial catalogue per material, then compact visible cells into one
// instanced draw. Re-upload only when the set of cells changes.
function instanceGrid(geo){
  const batches=[];
  geo.batch=(mesh,size,reach=Infinity)=>{
    if(!mesh.count)return;
    const grid=new Map(),matrix=new T.Matrix4(),box=new T.Box3();
    mesh.geometry.computeBoundingBox();
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);
      const a=matrix.elements,id=Math.floor(a[12]/size)+256*Math.floor(a[14]/size);
      if(!grid.has(id))grid.set(id,{box:new T.Box3(),ids:[]});
      const cell=grid.get(id);cell.ids.push(i);
      cell.box.union(box.copy(mesh.geometry.boundingBox).applyMatrix4(matrix));
    }
    const arrays=[mesh.instanceMatrix,mesh.instanceColor].map(a=>{
      a.setUsage(T.DynamicDrawUsage);
      return [a,a.array.slice()];
    });
    mesh.frustumCulled=false;
    batches.push({mesh,reach,cells:[...grid.values()],arrays});
  };
  const matrix=new T.Matrix4(),frustum=geo.frustum=new T.Frustum();
  geo.nearWindows=camera=>{
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const {mesh,reach,cells,arrays} of batches){
      if(!mesh.parent.visible)continue;
      let dirty=false;
      for(const c of cells){
        const show=frustum.intersectsBox(c.box)&&c.box.distanceToPoint(camera.position)<reach*(c.on?1.12:1);
        if(show!==c.on){dirty=true;c.on=show}
      }
      if(!dirty)continue;
      let n=0;
      for(const c of cells)if(c.on)for(const i of c.ids){
        for(const [a,v] of arrays){
          const k=a.itemSize;
          for(let j=0;j<k;j++)a.array[n*k+j]=v[i*k+j];
        }
        n++;
      }
      mesh.count=n;mesh.visible=!!n;
      for(const [a] of arrays){
        a.clearUpdateRanges();
        if(n){a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true}
      }
    }
    geo.updateGrove?.(camera,frustum);
  };
}

// A single draw per building material. Small lakeside houses get overhanging tile roofs.
function buildings(scene,geo){
  const {city,ground,field,shadow,pts}=geo;
  instanceGrid(geo);
  const wall=[],roof=[],details=[];
  const hidden=new Set();
  const omit=['雷峰塔','保俶塔','南屏晚钟','湖心亭','小瀛洲曲桥亭','小瀛洲北桥亭','小瀛洲中亭','平湖秋月','阮公墩','曲院风荷','花港观鱼','柳浪闻莺'];
  for(let [lon,lat,w,d,deg,h] of city.buildings){
    let [x,z]=local([lon,lat]);
    if((Math.hypot(x+177,z-1551)<2||Math.hypot(x+58,z-1560)<2||Math.hypot(x+70,z-1486)<2||Math.hypot(x+127,z-1537)<2)||omit.some((k,i)=>Math.hypot(x-pts[k][0],z-pts[k][1])<[80,27,46,25,10,13,15,22,16,38,26,23][i])||field(x,z)<128)continue;
    let urban=(x>1320&&z<1100)||(z<-2250&&x>-1250);
    let base=ground(x,z),large=urban&&w>16,side=w*.88,depth=d*.86;
    let high=h|| (large?(12+rand()**2*clamp((x-1150)/900+.2,.18,1)*76):Math.min(13,4+depth*.26));
    const a=-deg*D;
    const blocked=displaced(x,z,w,d)||(x>1100&&x<1840&&z>360&&z<1330&&base>31)||geo.blocked(x,z,Math.hypot(w,d)*.48),begin=details.length;
    if(!blocked)geo.travel.mark(x,z,Math.hypot(w,d)*.5+1,base+high+clamp(depth*.38,2,10));

    wall.push([x,base+high*.5-2,z,side,high+4,depth,a,large?0xd8dbd5:0xf5e7cc]);
    roof.push([x,base+high,z,side+2,large?2:clamp(depth*.35,2.1,9),depth+2,a,large?0x91a2a3:0x415051,large]);
    if(Math.hypot(x+220,z)<2350){
      for(let sign of [-1,1]){
        let r=sign*(depth*.5+.075);
        const tx=x+Math.sin(a)*r,tz=z+Math.cos(a)*r;
        if(high<18){
          let total=clamp(Math.floor(side/4.5),2,9);
          for(let i=0;i<total;i++){
            let dx=side*((i+.5)/total-.5);
            details.push([tx+Math.cos(a)*dx,base+high*.51,tz-Math.sin(a)*dx,side*.58/total,high*.39,.24,a,0x4d5855]);
          }
          details.push([tx,base+high*.88,tz,side+.3,.43,.42,a,0x73503b]);
        }else{
          for(let j=3;j<high-2;j+=4.5)details.push([tx,base+j,tz,side*.93,1.72,.24,a,0x748384]);
        }
      }
    }
    if(blocked){
      hidden.add(wall.at(-1));hidden.add(roof.at(-1));
      for(let k=begin;k<details.length;k++)hidden.add(details[k]);
    }else shadow(x,z,w*.85,d);
  }
  // Keep the seed sequence when replacing the old box bridges on Xiaoyingzhou.
  const removed=geo.lake.trails.reduce((sum,t)=>sum+2*(t.coords.length-1),0);
  const hip=new T.CylinderGeometry(.18,.707,1,4).rotateY(Math.PI/4).translate(0,.43,0);
  const compact=matchMedia('(max-width:700px), (pointer:coarse)').matches;
  function batch(data,g,canSnow=false){
    let m=new T.InstancedMesh(g,canSnow?A.frosted():data===wall?A.winterWall():new T.MeshLambertMaterial(),data.length);let n=0;
    const o=new T.Object3D();
    data.forEach(([x,y,z,w,h,d,a,c],i)=>{
      const brightness=(data===wall||canSnow) ? .78+rand()*.31:data[i][8];
      if(hidden.has(data[i]))return;
      o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.y=a;o.updateMatrix();
      m.setMatrixAt(n,o.matrix);m.setColorAt(n++,new T.Color(c).multiplyScalar(brightness));
    });
    m.count=n;scene.add(m);
    geo.batch(m,data===details?177:504,data===details?(compact?304:590):Infinity);
  }
  // Submit window mullions by neighbourhood, keeping distant silhouettes.
  // Consume random colours in the original order so that every house retains its paint.
  const cube=new T.BoxGeometry();
  batch(wall,cube);
  for(let q=0;q<removed;q++)rand();
  for(const detail of details)detail[8]=.78+rand()*.31;
  batch(details,cube);
  batch(roof.filter(b=>!b[8]),hip,true);batch(roof.filter(b=>b[8]),new T.BoxGeometry(),true);

}

export function landmarks(scene,geo){
  const {pts,ground,ways,field,shadow}=geo;
  const anchors=[];
  geo.travel=travelField(geo);geo.footprints=[];
  function place(o,name,scale,y=undefined,rotation=0){
    const [x,z]=Array.isArray(name)?name:pts[name];
    o.scale.setScalar(scale);o.position.set(x,y??ground(x,z)-.4,z);o.rotation.y=rotation;o.userData.reflect=true;scene.add(o);
    return o;
  }
  const decks=[];
  function base([x,z],w,d,y,rot=0,color=0xada38b){
    const m=new T.Matrix4().makeRotationY(rot).scale(new T.Vector3(w,y+1,d));
    decks.push([m.setPosition(x,(y-1)/2,z),new T.Color(color)]);
  }
  function pagoda(fn,name,s,r){
    let [x,z]=pts[name],y=ground(x,z);
    place(fn(),name,s,y-.55);shadow(x,z,r*1.57);anchors.push([x,z,r]);
    geo.travel.mark(x,z,name==='雷峰塔'?48:11,y+(name==='雷峰塔'?151:103));
    if(name==='保俶塔')return;
    let rock=new T.Mesh(new T.CylinderGeometry(r*.94,r*1.38,27,8),new T.MeshLambertMaterial({color:0xb8ab92}));
    rock.position.set(x,y-13.9,z);rock.rotation.y=Math.PI/8;scene.add(rock);
  }
  pagoda(A.leifeng,'雷峰塔',2.08,67);pagoda(A.baochu,'保俶塔',2.23,17);
  const pavilions=[['湖心亭',2.2],['阮公墩',1.38],['小瀛洲中亭',1.12],['小瀛洲曲桥亭',.86],['小瀛洲北桥亭',1.04],['平湖秋月',1.6],['南屏晚钟',2.45],['柳浪闻莺',1.2],['花港观鱼',1.45],['曲院风荷',1.45]];
  for(let [name,s] of pavilions){
    const [x,z]=pts[name],y=Math.max(2.55,ground(x,z)+.64);
    if(name.startsWith('小瀛洲')||name==='南屏晚钟'){
      anchors.push([x,z,7.6*s]);continue;
    }
    if(name==='湖心亭'){
      geo.reserves.push([x,z,24,24],[x+27,z+9,11,11]);
      geo.travel.mark(x,z,21,y+28.1);
      place(huxin(),name,1,y);
    }else if(name==='平湖秋月'){
      geo.reserves.push([x,z+3,22,19],[x,z-19,28,14]);
      geo.travel.mark(x,z,18,y+18);
      place(pinghu(),name,1,y);
    }else{
      geo.travel.mark(x,z,s*9,y+s*14);
      if(name==='阮公墩'){
        base([x,z],s*13,s*12,y,.21);place(A.pavilion(false),name,s,y,.21);
      }else waterside(scene,geo,name,s,y);
    }
    shadow(x,z,19*s);anchors.push([x,z,7.6*s]);
  }
  gardens(scene,geo);
  // Preserve the tree generator's original sampling order on the rest of the lake.
  anchors.push([-177,1551,19.24],[-58,1560,20.8],[-70,1486,14.04],[-127,1537,11.96]);
  stages(scene,geo,geo.footprints);
  for(let n of ['三潭东塔','三潭北塔','三潭南塔']){place(A.stupa(),n,3.2,.05);geo.travel.mark(...pts[n],2.4,8.7)}
  for(let {name,coords} of ways){
    if(!name.endsWith('桥'))continue;
    const [x,z]=coords[0],[ex,ez]=coords.at(-1),len=Math.hypot(ex-x,ez-z);
    let rot=-Math.atan2(ez-z,ex-x),factor=name==='断桥'?1.97:1.4;
    let size=Math.min(len+6,name==='断桥'?65:45);
    const br=place(A.bridge(name),name,1,.05,rot);br.scale.set(size/24,factor,factor*1.17);
    const [cx,cz]=pts[name];
    for(let d=-size/2;d<=size/2;d+=6)geo.travel.mark(cx+Math.cos(rot)*d,cz-Math.sin(rot)*d,5*factor,5.4*factor);
    if(name==='断桥')approaches(scene,geo,cx,cz,rot);
    else if(size<len){
      for(let d of [-1,1]){
        let along=(len+size)*.25;
        let x0=cx+d*Math.cos(rot)*along,z0=cz-d*Math.sin(rot)*along;
        base([x0,z0],(len-size)/2+2,9.1*factor,factor+.2,rot,0xbcb6a2);
        for(let side of [-1,1]){
          let edge=side*factor*4.18;
          base([x0+Math.sin(rot)*edge,z0+Math.cos(rot)*edge],(len-size)/2+2,.6,1.52*factor,rot,0xd7d1ba);
          anchors.push([x0+Math.sin(rot)*edge,z0+Math.cos(rot)*edge,3.8]);
        }
      }
    }
    shadow(cx,cz,18,20);
  }
  // Boats have short, collision-checked runs. A flattened wake follows each stern.
  const boats=[];
  let craft=[[288,810,1.9],[-418,849,1.6],[-440,-202,1.5],[-906,14,1.7],[240,530,1.5],[-254,268,2.1],[-730,350,1.3],[-1091,-315,1.35],[373,-310,1.4],[-482,690,1.15],[-70,925,1.25],[-98,-1141,1.6],[-1474,-535,1.65],[-275,-802,1.36],[-231,944,1.53],[-220,683,1.74]];
  for(let j=0;j<280&&craft.length<48;j++){
    let x=rand()*2760-1640,z=rand()*2500-1320;
    if(field(x,z)>25||craft.some(([u,v])=>Math.hypot(u-x,v-z)<154))continue;
    craft.push([x,z,.94+rand()*.82]);
  }
  for(let [x,z,s] of craft){
    if(field(x,z)>104)continue;
    let rot=rand()*6.28;let b=new T.Object3D();b.scale.setScalar(s);
    let travel=clamp(115-field(x,z),5,89);
    for(let sign of [-1,1])for(let d=0;d<travel+15;d+=6)if(field(x+Math.cos(rot)*d*sign,z-Math.sin(rot)*d*sign)>116){travel=Math.max(0,d-17);break}
    boats.push([b,rot,travel,rand()*6.28,x,z]);
  }
  // Wushan stays visible across the lake. Load the remaining sites only in
  // regional and elevated views, keeping the original route lightweight.
  southern(scene,geo);
  const additions=new T.Group();
  fields(additions,geo);sanctuaries(additions,geo);
  riverside(scene,geo);geo.rim.add(additions);
  buildings(scene,geo);
  const abutments=new T.InstancedMesh(new T.BoxGeometry(),A.frosted(),decks.length);
  decks.forEach(([m,c],i)=>{abutments.setMatrixAt(i,m);abutments.setColorAt(i,c)});
  scene.add(abutments);geo.batch(abutments,250);
  // Different decks share the same trajectory. Pack only visible hulls into
  // one instance buffer per distance band; retain the detailed lanterns nearby.
  const flotilla=[false,true].map(far=>{
    const {geometry,material}=A.boat(far).children[0];
    const m=new T.InstancedMesh(geometry,material,boats.length);
    m.name=far?'画舫远景':'画舫';m.frustumCulled=false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);return m;
  });
  // Thin, tapered traces of displaced water share the near boat transforms.
  const lines=[],alpha=[];
  // The dark contact band tapers at both stems and fades out into the wake.
  const keel=[[-6.37,0],[-5.84,.75],[-4.87,1.20],[-3.36,1.38],[0,1.424],[3.42,1.38],[4.98,1.171],[5.78,.76],[6.69,0]];
  for(const side of [-1,1])for(let i=1;i<keel.length;i++){
    const point=(j,out)=>{
      const [x,w]=keel[j];
      lines.push(x,0,side*w*(out?1.48:.60));
      alpha.push(out?0:-.46*Math.min(1,w));
    };
    point(i-1,0);point(i,0);point(i,1);point(i-1,0);point(i,1);point(i-1,1);
  }
  for(const s of [-1,1])for(let band=0;band<2;band++){
    const edge=(t,v)=>{
      const w=Math.sin(Math.PI*t),d=1.25+band*.26+.38*t*t;
      alpha.push((band?.21:.44)*w*(1-.25*t));
      lines.push(6.46-t*14,0,s*(d-.96*Math.exp(-t*12)+v*w*(.049+.047*t)+.026*Math.sin(t*24+band)));
    };
    for(let j=0;j<23;j++){
      const u=j/23,v=(j+1)/23;
      edge(u,-1);edge(v,-1);edge(v,1);edge(u,-1);edge(v,1);edge(u,1);
    }
  }
  const trace=new T.BufferGeometry();
  trace.setAttribute('position',new T.Float32BufferAttribute(lines,3));
  trace.setAttribute('strength',new T.Float32BufferAttribute(alpha,1));
  const wake=new T.InstancedMesh(trace,new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:U.time},
    vertexShader:`attribute float strength;varying float foam;uniform float time;
    void main(){
      vec3 p=position;p.z+=.032*sin(time*1.7+3.*p.x);
      vec4 pos=instanceMatrix*vec4(p,1.);pos.y=.049;
      foam=strength*(strength<0.?1.:.71+.27*sin(time*1.97+5.*p.x))*(1.-smoothstep(99.,282.,distance(pos.xyz,cameraPosition)));
      gl_Position=projectionMatrix*viewMatrix*pos;
    }`,
    fragmentShader:`varying float foam;
    void main(){gl_FragColor=vec4(foam<0.?vec3(.061,.173,.175):vec3(.893,.973,.938),abs(foam));}`
  }),boats.length);
  wake.material.forceSinglePass=true;wake.frustumCulled=false;wake.renderOrder=3;
  wake.name='船侧水痕';wake.instanceMatrix=flotilla[0].instanceMatrix;scene.add(wake);
  const sphere=new T.Sphere(),compact=matchMedia('(max-width:700px), (pointer:coarse)').matches;
  let lens;
  const prepare=geo.nearWindows,districts=A.districts(scene);
  geo.nearWindows=camera=>{lens=camera;districts(camera);prepare(camera)};
  return {anchors,snow:A.setSnow,sail(t){
    for(const mesh of flotilla)mesh.count=0;
    for(let [b,r,d,k,x,z] of boats){
      let u=t*.023+k,l=Math.sin(u)*d;
      b.position.set(x+Math.cos(r)*l,.16+Math.sin(t*1.62+k)*.085,z-Math.sin(r)*l);
      sphere.center.copy(b.position);sphere.radius=b.scale.x*8;
      if(!geo.frustum.intersectsSphere(sphere))continue;
      const distance=b.position.distanceTo(lens.position)/b.scale.x;
      b.far=distance>(compact?255:405)*(b.far?.90:1);
      const mesh=flotilla[+b.far];
      b.rotation.y=r+Math.PI*smooth((.1-Math.cos(u))*5);b.rotation.x=Math.cos(t*1.68+k)*.012;
      b.updateMatrix();mesh.setMatrixAt(mesh.count++,b.matrix);
    }
    wake.count=flotilla[0].count;wake.visible=wake.count>0&&lens.position.y<290;
    for(const m of flotilla){m.visible=!!m.count;m.instanceMatrix.needsUpdate=true}
  }};
}
