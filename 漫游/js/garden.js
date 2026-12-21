import * as T from '../vendor/three.module.min.js';
import {base,output,U,uniform} from './light.js';
import {regionalTrees} from './region.js';
import {trimTree} from './stages.js';
import {banks} from './banks.js';
import {nearGroves,sprays,autumnTint} from './trees.js';
import {rand,lerp,clamp} from './land.js';

// A hand-drawn crown atlas. Red is leaf illumination, green marks wood, blue catches snow.
function foliage(){
  const can=document.createElement('canvas');can.width=1536;can.height=768;
  const c=can.getContext('2d');
  function brush(x,y,w,h,l,a=0){
    c.fillStyle='rgb('+Math.round(clamp(l)*255)+',0,'+Math.round(clamp(l+.04)*255)+')';
    c.beginPath();c.ellipse(x,y,w,h,a,0,6.29);c.fill();
  }
  function branch(x,y,u,v,w){
    c.lineCap='round';c.strokeStyle='rgb(70,175,36)';c.lineWidth=w;
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+.24*(u-x)+rand()*6,y*.5+v*.5,u,v);c.stroke();
  }
  for(let k=0;k<8;k++){
    c.save();c.translate((k%4)*384,Math.floor(k/4)*384);c.beginPath();c.rect(0,0,384,384);c.clip();
    let pine=k===5,willow=k===4;let shrubs=k>=6;
    let u=176+rand()*32,v=211;
    if(!shrubs){
      branch(193,387,188,300,14);branch(188,306,u,v,10);branch(u,v,197,100,6);
    }
    let clusters=[];
    for(let i=0;i<34;i++){
      let a=rand()*6.28,r=Math.sqrt(rand()),x=190+Math.cos(a)*130*r,y=(shrubs?200:153)+Math.sin(a)*r*(shrubs?129:97);
      let w=(32+rand()*29)*(willow?.79:1);
      if(pine){y=64+i*7.8;x=192+(rand()-.5)*i*5;w=25+i*1.45}
      if(willow)y-=17;
      clusters.push({x,y,w});
      if(!shrubs){
        const bx=lerp(u,x,.56),by=lerp(260,y,.44);
        branch(u,Math.min(298,y+125),bx,by,4+rand()*3);branch(bx,by,x,y,3);
        for(let j=0;j<4;j++)branch(x,y+30,x+rand()*68-34,y-26,1.5);
      }
    }
    clusters.sort((a,b)=>pine?a.y-b.y:b.y-a.y);
    for(let {x,y,w} of clusters){
      let tone=clamp(.59-(y-160)*.0011-(x-180)*.0013+rand()*.23,.28,.94);
      brush(x,y,w*.73,w*.66,tone-.26);
      if(willow){
        for(let l=0;l<11;l++){
          let px=x+(rand()-.5)*w*1.65,len=56+rand()*99;
          for(let h=0;h<len;h+=5){
            let i=px+Math.sin(h*.025+l)*3+4*h/len;
            brush(i,y+h,1.+rand()*1.4,4+rand()*6,tone-.18+rand()*.27,-.3+rand()*.6);
          }
        }
      }
      for(let l=0;l<130;l++){
        let a=rand()*6.28,r=Math.sqrt(rand())*w,px=Math.cos(a)*r,py=Math.sin(a)*r*(pine?.48:.8);
        let lum=tone-(py+.32*px)/w*.33+(rand()-.5)*.36;
        brush(x+px,y+py,2.5+rand()*8,2.2+rand()*5,lum,rand()-.5);
      }
    }
    c.restore();
  }
  const tex=new T.CanvasTexture(can);tex.flipY=false;tex.anisotropy=4;return tex;
}

export function grove(scene,geo,anchors,sites){
  const {ground,field,pts,ways,shadow}=geo;
  const trees=[],spec=[];
  // Prune along the approach to the spring and the eastern pagoda entrance.
  const clearView=geo.clearView=(x,z,h)=>{
    if(x> -1645&&x< -1580&&Math.abs(z+735-.176*(x+1733))<11+.56*h)return true;
    const dx=x+1897,dz=z-3531;
    if(dz>6&&dz<124&&Math.abs(dx-.554*dz)<16+.39*dz+h*.72)return true;
    const a=x-1,b=z-1232;
    return a>33&&a<225&&Math.abs(b-.287*a)<Math.max(32,63-a*.22)+h*.42&&
      ground(x,z)+h>68+.177*a;
  };
  function plant(x,z,h,type,kind,force=false){
    if(!force&&(field(x,z)<129||field(x,z,2)>80))return;
    if(anchors.some(([u,v,r])=>(x-u)**2+(z-v)**2<(r+h*.23)**2))return;
    if(x>-1760&&x<-1645&&z>-755&&z<-700&&Math.abs(z+731)<(x+1760)*.46+4)return;
    if(x>-520&&x<-450&&z>-417&&z<-360)h*=.42;
    if(x>-765&&x<-703&&z>1120&&z<1176)h*=.38;
    if(x>390&&x<465&&z>194&&z<485){type=4;kind=2}
    // Keep the willows framing the hexagonal roof below the sight line.
    if(x>415&&x<585&&z>300&&z<420){
      const dx=584-x,edge=Math.abs(z-343-.182*dx);
      if(edge<10+.39*h)h=Math.min(h,3.7+.188*dx+Math.max(0,edge-10)*.46);
    }
    if(type===4&&kind===1)kind=2;
    const y=ground(x,z),seed=rand();
    if(kind===1&&!force){
      const d=field(x,z)-128;
      const chance=y<22&&d<=56?1:y<30&&d<94?.21:.033;
      if(type===5||(seed*101.17)%1>chance)kind=0;
    }
    trees.push(x,y-.44,z);
    spec.push(h,type,kind,seed);
    if(h>7&&h<44)shadow(x,z,h*.62,h*.52);
  }
  // Forest masses follow the measured relief. Separate clusters fill the near shore.
  for(let i=0;i<59300;i++){
    let x=rand()*8400-6000,z=rand()*8300-3750;
    const y=ground(x,z,geo.seedHeights);
    if(y<20&&(x>1030||z<-1970||z>2150||x<-2410))continue;
    const h=(21+rand()*34)*(y<26?.48:1);
    let mass=Math.sin(x*.018+Math.sin(z*.025)*1.5)+Math.cos(z*.025+x*.01);
    plant(x,z,h,rand()>.8?5:6+Math.floor(rand()*2),mass>1.42?1:0);
  }
  for(let i=0;i<48000;i++){
    let x=rand()*4900-2920,z=rand()*4400-2200;
    const c=field(x,z);
    if(c<131||(c>216&&rand()<.56)||(x>1170&&c>192&&rand()<.64))continue;
    let h=11+rand()*18,kind=rand()<(c>195?.155:.31)?1:0;
    plant(x,z,h,c<147&&rand()<.47?4:rand()<.16?5:Math.floor(rand()*4),kind);
  }
  for(let [x,z,r] of anchors){
    let big=r>40;
    for(let j=0;j<(big?450:39);j++){
      let a=rand()*6.28,d=r+rand()*(big?168:54)+3;
      plant(x+Math.cos(a)*d,z+Math.sin(a)*d,9+rand()*(big?27:14),Math.floor(rand()*4),rand()<.4?1:0);
    }
  }
  const avenueStart=trees.length/3;
  for(let {name,coords} of ways){
    if(name.endsWith('桥'))continue;
    let parity=0;
    for(let i=1;i<coords.length;i++){
      let [x,z]=coords[i-1],[u,v]=coords[i],l=Math.hypot(x-u,z-v),steps=Math.round(l/13);
      for(let j=0;j<steps;j++){
        for(let s of [-1,1]){
          let t=(j+.4)/steps,k=(parity+(s+1)/2)%2;
          const px=lerp(x,u,t)+(z-v)/l*s*6.6,pz=lerp(z,v,t)+(u-x)/l*s*6.6;
          if(field(px,pz)<126)continue;
          plant(px,pz,(k?12:17)+rand()*6,k?(j%4):4,k?1:2,true);
        }
        parity++;
      }
    }
  }
  // Sub-canopy cuts into the main crown at different depths near the viewer.
  const count=trees.length/3,parents=[];
  for(let i=0;i<count;i++){
    let [x,y,z]=trees.slice(3*i,3*i+3),[h,ty,k]=spec.slice(4*i,4*i+3);
    if(ty>=4||Math.abs(x)>2200||Math.abs(z)>2100)continue;
    for(let j=0;j<2;j++){
      let a=rand()*6.28;
      parents[trees.length/3]=i;
      trees.push(x+.25*h*Math.cos(a),y+.35*h,z+.25*h*Math.sin(a));
      spec.push(h*(.39+rand()*.22),6+j,k,rand());
    }
  }
  // Filter after seeding so local changes do not reshuffle distant forests.
  for(let i=0;i<trees.length/3;i++){
    const [x,y,z]=trees.slice(i*3,i*3+3),h=spec[i*4];
    if(parents[i]!==undefined){if(!spec[parents[i]*4])spec[i*4]=0;continue}
    if(clearView(x,z,h)||geo.blocked(x,z,h*.38)||geo.region.sample(x,z,0)||geo.region.sample(x,z,2)||(i<avenueStart&&geo.byAvenue(x,z))||trimTree(x,z,h,geo.footprints))spec[i*4]=0;
    else geo.travel.mark(x,z,h*.57,y+h*1.13);
  }
  // Keep the original instance variants and seasonal colours for the groves.
  const plantInCourt=(x,z,h,y=ground(x,z),kind=0)=>{
    const k=Math.abs(Math.sin(x*53.14+z*7.15));
    h*=.83+.29*k;
    trees.push(x,y-.3,z);spec.push(h,kind===1?2:1,kind,k);
    geo.shadow(x,z,h*.58);geo.travel.mark(x,z,h*.55,y+h*1.12);
  };
  for(const [x,z] of [[-1518,-1072],[-1503,-1072],[-1491,-1072],[-1490,-1048],[-1520,-1048]])plantInCourt(x,z,7.7,18);
  for(const [x,z] of [[-104,1493],[-99,1502],[-132,1510],[-135,1537],[-41,1505],[-42,1520]])plantInCourt(x,z,11.7);
  for(let i=0;i<9;i++){
    let z=-1124+i*14;
    for(const x of [-1535,-1420]){
      plantInCourt(x,z,17);
      plantInCourt(x+(x===-1420?18:-10),z+7,13,undefined,i%3===0?1:0);
    }
    for(const x of [-150,-21])plantInCourt(x,1465+i*14,14,undefined,i%4===1?1:0);
    if(i>0&&i<7)plantInCourt(-144+i*17,1575,19);
    plantInCourt(-1542+i*18,-1132,16);
  }
  for(const [x,z] of [[-1505,-1090],[-1483,-1096],[-1478,-1082],[-1430,-1070],[-111,1544],[-122,1542],[-1495,-1026],[-1506,-1022],[-1441,-1011],[-1437,-1003],[-1397,-994],[-1486,-1009],[-93,1465],[-45,1462],[-135,1472]])plantInCourt(x,z,13,undefined,x%2?1:0);
  function sprites(ids,coords=trees,attributes=spec){
    const roots=new Float32Array(ids.length*3),style=new Float32Array(ids.length*4);
    const fall=new Uint8Array(ids.length*3);
    ids.forEach((id,i)=>{
      const c=autumnTint(attributes,attributes===spec?(parents[id]??id):id);
      fall[i*3]=c.r*255;fall[i*3+1]=c.g*255;fall[i*3+2]=c.b*255;
      for(let j=0;j<3;j++)roots[i*3+j]=coords[id*3+j];
      for(let j=0;j<4;j++)style[i*4+j]=attributes[id*4+j];
    });
    const g=new T.InstancedBufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,-.5,1,0,.5,1,0],3));
    g.setIndex([0,1,2,2,1,3]);
    g.setAttribute('fall',new T.InstancedBufferAttribute(fall,3,true));
    g.setAttribute('root',new T.InstancedBufferAttribute(roots,3));
    g.setAttribute('spec',new T.InstancedBufferAttribute(style,4));g.instanceCount=ids.length;
    const mesh=new T.Mesh(g,mat);
    const bounds=new T.Box3().setFromArray(roots);
    g.boundingSphere=bounds.getBoundingSphere(new T.Sphere());g.boundingSphere.radius+=82;
    return mesh;
  }
  let mat=new T.ShaderMaterial({uniforms:{...U,leaves:uniform(foliage()),sprigs:uniform(sprays())},side:T.DoubleSide,
    vertexShader:base+`
    #ifdef USE_INSTANCING
    attribute vec4 spray;
    #else
    attribute vec3 root,fall;attribute vec4 spec;
    #endif
    varying vec3 tone,world;varying vec2 coord;varying float type;
    void main(){
      #ifdef USE_INSTANCING
      type=spray.z;coord=spray.xy;
      vec3 origin=(modelMatrix*instanceMatrix[3]).xyz;
      world=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
      float height=length(instanceMatrix[1].xyz);
      float wind=sin(time*1.3+origin.z*.72+origin.x*.26);
      world.x+=wind*height*.011*position.y*position.y;
      if(type==10.)world.x+=sin(time*1.65+origin.x+position.z*3.)*height*.018*(1.-coord.y);
      float r=fract(origin.x*.189+origin.z*.08);
      vec3 green=mix(vec3(.105,.32,.223),vec3(.37,.57,.244),r);
      vec3 spr=green,aut=instanceColor;
      if(type==9.)spr=vec3(.48,.55,.2);
      if(type==10.)spr=mix(vec3(.35,.56,.19),vec3(.601,.733,.285),r);
      tone=(spr*spring+green*summer+aut*autumn+vec3(.429,.525,.546)*winter)*spray.w;
      if(type>10.5)tone=vec3(.384,.274,.205)*spray.w;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      if(length(origin-cameraPosition)<height*.58)gl_Position=vec4(2,2,2,1);
      #else
      type=spec.y;
      vec2 tile=vec2(mod(spec.y,4.),floor(spec.y/4.));
      coord=(tile+vec2(.5+position.x*sign(spec.w-.5)*.99,.997-position.y*.994))/vec2(4,2);
      vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
      vec3 up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
      vec3 offset=(right*position.x*(type==5.?.83:1.14)+vec3(0,1,0)*.5+up*(position.y-.5))*spec.x;
      vec3 v=root-cameraPosition;
      float d=length(v);
      offset.x+=sin(time*1.3+root.z*.72+root.x*.26)*spec.x*.012*position.y;
      world=root+offset;
      float r=spec.w;
      float f=step(.5,spec.z)*(1.-step(1.5,spec.z));
      float willow=step(1.5,spec.z);
      vec3 green=mix(vec3(.103,.31,.204),vec3(.61,.765,.31),r);
      if(type==5.)green=mix(vec3(.125,.30,.265),vec3(.30,.51,.24),r);
      vec3 blossom=mix(vec3(.94,.425,.54),vec3(1.,.85,.81),r);
      vec3 fresh=mix(green,blossom,f);
      fresh=mix(fresh,vec3(.53,.71,.25),willow);
      vec3 verdant=mix(vec3(.06,.27,.245),vec3(.48,.73,.26),r);
      vec3 maple=fall;
      vec3 ice=mix(vec3(.27,.39,.48),vec3(.65,.75,.8),r);
      tone=fresh*spring+verdant*summer+maple*autumn+ice*winter;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      if(d<spec.x*.58||(d>2600.&&spec.x<19.))gl_Position=vec4(2,2,2,1);
      #endif
    }`,fragmentShader:base+`
    uniform sampler2D leaves,sprigs;
    varying vec3 tone,world;varying vec2 coord;varying float type;
    void main(){
      vec4 tex=type>10.5?vec4(.55,0.,0.,1.):type>7.5?texture2D(sprigs,coord):texture2D(leaves,coord);
      if(tex.a<.37)discard;
      float l=tex.r/tex.a;
      float trunk=smoothstep(.22,.5,tex.g);
      vec3 col=tone*(.31+1.03*l)+vec3(.14,.114,.061)*smoothstep(.63,1.,l);
      if(type>7.5){
        l=tex.r;
        float petal=smoothstep(.26,.74,tex.b);
        vec3 blush=mix(vec3(.835,.251,.364),vec3(1.,.934,.911),smoothstep(.29,.862,l));
        col=mix(tone*(.43+l*1.04)+vec3(.084,.072,.034)*smoothstep(.66,.94,l),blush,petal*spring);
        if(type>10.5){
          float bark=sin(dot(world.xz,vec2(31.,57.))+1.2*sin(world.y*1.5+world.z*7.));
          col=tone*(.95+.058*bark);l=.2;
        }
        else if(type>8.5 && winter>.82 && trunk<.2 && l<.51)discard;
      }
      col=mix(col,vec3(.937,.962,.995),winter*smoothstep(.42,.856,l));
      col=mix(col,vec3(.31,.22,.167),trunk);
      col=haze(col,world);
      if(abs(world.x)>6290.||world.z>7200.||world.z< -2880.)col=mix(col,mist,boundary(world.xz));
      `+output+`}`});
  // Catalogue contiguous sprite runs. The CPU only repacks them when a
  // cell crosses the frustum, independently of the billboard wind animation.
  const runs=[];
  sprites.forest=(parent,tiles,make=sprites)=>{
    const ids=[],cells=[];
    for(const tile of tiles){
      if(!tile.length)continue;
      const start=ids.length;
      for(const id of tile)ids.push(id);
      cells.push({start,end:ids.length,box:new T.Box3()});
    }
    if(!ids.length)return;
    const mesh=make(ids),g=mesh.geometry;
    mesh.name='远景林木';mesh.frustumCulled=false;parent.add(mesh);
    const pos=g.attributes.root;
    const p=new T.Vector3();
    for(const cell of cells){
      for(let i=cell.start;i<cell.end;i++)cell.box.expandByPoint(p.fromBufferAttribute(pos,i));
      cell.box.expandByScalar(80);
    }
    const arrays=['root','spec','fall'].map(k=>{
      const a=g.attributes[k];a.setUsage(T.DynamicDrawUsage);
      return [a,a.array.slice()];
    });
    runs.push({mesh,g,cells,arrays});
  };
  geo.updateGrove=(camera,frustum)=>{
    for(const {mesh,g,cells,arrays} of runs){
      let changed=false;
      for(const c of cells){
        const visible=frustum.intersectsBox(c.box);
        if(c.on!==visible){changed=true;c.on=visible}
      }
      if(!changed)continue;
      let count=0;
      for(const c of cells)if(c.on){
        for(const [a,v] of arrays){
          const k=a.itemSize;
          a.array.set(v.subarray(c.start*k,c.end*k),count*k);
        }
        count+=c.end-c.start;
      }
      g.instanceCount=count;mesh.visible=!!count;
      for(const [a] of arrays)if(count){
        a.clearUpdateRanges();a.addUpdateRange(0,count*a.itemSize);a.needsUpdate=true;
      }
    }
  };
  geo.plantGardens?.(trees,spec);
  nearGroves(scene,sites.concat([['柳岸','沿湖垂柳','',[454,4,336,160,0,0]]]),pts,trees,spec,parents,mat,sprites,geo);
  regionalTrees(geo.rim,geo,trees,spec,sprites);
  // Add a few instance clusters under the new cameras using the same six
  // variants, without consuming the original woodland generator's random stream.
  const roots=[],kinds=[],clusters=[];
  let seed=894913;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(const [name,count,radius] of [['六和塔',102,140],['虎跑',277,106],['城隍阁',110,149],['灵隐寺',140,158],['八卦田',100,155],['龙井',86,196]]){
    const [x,z]=pts[name];
    clusters.push([name,name,'',[x,0,z,332,0,0]]);
    for(let k=0;k<count;k++){
      const a=rnd()*Math.PI*2,d=Math.sqrt(rnd())*radius;
      const u=x+Math.cos(a)*d,v=z+Math.sin(a)*d,h=9+14*rnd();
      if(name==='虎跑'&&v>z-8&&v<z+85&&u>x-17&&u<x+61)continue;
      if(geo.blocked(u,v,h*.32)||geo.region.sample(u,v,0)||geo.region.sample(u,v,2))continue;
      if(name==='虎跑'&&u>x&&v>z-6&&u<x+75&&v<z+65)continue;
      roots.push(u,ground(u,v)-.4,v);
      kinds.push(h,1,rnd()<.006?1:0,rnd());
    }
  }
  for(let i=0;i<46;i++){
    const a=1.2+3.94*rnd(),d=31+rnd()*16,u=-1897+Math.sin(a)*d,v=3531+Math.cos(a)*d;
    if(u> -1907&&v>3524)continue;
    roots.push(u,ground(u,v)-.55,v);kinds.push(7+10*rnd(),2,rnd()<.006?1:0,rnd());
  }
  for(let k=0;k<245;k++){
    const a=k*2.4,d=58+rnd()*114,x=1455+Math.sin(a)*d,z=745+Math.cos(a)*d;
    const h=8+17*rnd();
    if(geo.blocked(x,z,h*.23)||geo.region.sample(x,z,2)||ground(x,z)<30)continue;
    roots.push(x,geo.surface(x,z)-.5,z);kinds.push(h,k%6===1?5:1,0,rnd());
    geo.shadow(x,z,h*.64);geo.travel.mark(x,z,h*.55,ground(x,z)+h*1.13);
  }
  for(const [x,y,z,h,type,seed] of geo.teaPlants.concat(geo.templePlants||[])){
    roots.push(x,y,z);kinds.push(h,type,0,seed);
  }
  for(let j=0;j<roots.length;j+=3)if(clearView(roots[j],roots[j+2],kinds[4*j/3]))kinds[4*j/3]=0;
  const saplings=ids=>sprites(ids,roots,kinds);
  saplings.forest=sprites.forest;
  nearGroves(geo.rim,clusters,pts,roots,kinds,[],mat,saplings,geo);
  // Fringe saplings and clustered ground cover. Use the same triangle
  // diagonal as the land mesh, so the short shoots do not sit above a slope.
  const low=[];
  for(const [cx,cz,r] of [[-4635,215,192],[-4660,600,155],[-1897,3531,76],
      [-3671,2339,190],[-91,1510,119],[1455,745,135],[-1476,-1068,125],[1,1232,129]]){
    const ids=[];
    for(let j=0;j<184;j++){
      const a=rnd()*6.283,d=Math.sqrt(rnd())*r;
      const x=cx+d*Math.cos(a),z=cz+d*Math.sin(a);
      if(geo.blocked(x,z,1)||field(x,z,0)>100||field(x,z,2)>85||geo.region.sample(x,z,0)||
        geo.region.sample(x,z,2)||geo.footprints.some(([u,v,w])=>(x-u)**2+(z-v)**2<(w+2)**2))continue;
      const extent=.5+1.7*rnd();
      for(let k=0;k<5;k++){
        const u=x+(rnd()-.5)*extent*2.93,v=z+(rnd()-.5)*extent*2.93;
        const h=extent*(.48+rnd()*.71);
        ids.push(roots.length/3);roots.push(u,geo.surface(u,v)-.27*h,v);
        kinds.push(h,6+(k%2),0,rnd()*.70);
      }
    }
    if(ids.length){
      const mesh=sprites(ids,roots,kinds);mesh.name='林下灌丛';
      low.push(mesh);scene.add(mesh);
    }
  }
  const prev=geo.updateGrove;
  geo.updateGrove=(camera,frustum)=>{
    prev?.(camera,frustum);
    for(const m of low)m.visible=m.geometry.boundingSphere.distanceToPoint(camera.position)<260;
  };

}

export function lotus(scene,geo,sites){
  const {field,pts}=geo;
  const group=new T.Group();scene.add(group);
  let pads=[],buds=[];
  function bed(x,z,r){
    for(let i=0;i<r*4;i++){
      let a=rand()*6.28,d=Math.sqrt(rand())*r,X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d*.72;
      if(field(X,Z)>124)continue;
      let h=rand()*.7+.2,rr=rand()*1.8+.84;
      pads.push([X,h,Z,rr,rand()*6.29,rand()]);
      if(rand()<.25)buds.push([X,h,Z,rr,rand()*6.29,rand()]);
    }
  }
  for(let [a,b,d] of [[-1705,-722,13],[-1686,-735,11],[-1699,-749,8],[-1696,-712,6],[-1676,-716,7],[-1677,-741,9],[-1710,-739,9],[-1093,-99,14],[-1086,-184,20]])bed(a,b,d);
  for(let [name,r] of [['曲院风荷',240],['平湖秋月',130],['花港观鱼',108],['白堤',128],['小瀛洲',105],['柳浪闻莺',170]]){
    const [x,z]=pts[name];
    for(let i=0;i<105;i++){
      let X=x+rand()*r*2-r,Z=z+rand()*r*2-r;
      if(field(X,Z)>76&&field(X,Z)<121&&rand()<.45)bed(X,Z,8+rand()*28);
    }
  }
  const obj=new T.Object3D(),material=new T.MeshLambertMaterial({side:T.DoubleSide});
  const cone=new T.ConeGeometry(1,.195,10,1,true,0,5.88).rotateX(Math.PI);
  const shore=banks(scene,geo,sites,pads,material,cone);
  function instance(geom,items,config){
    const mat=material.clone();mat.vertexColors=!!geom.attributes.color;
    const m=new T.InstancedMesh(geom,mat,items.length);
    let count=0;
    items.forEach(([x,h,z,r,a,v],i)=>{
      obj.position.set(x,h,z);obj.scale.setScalar(r);obj.rotation.set((v-.5)*.56,a,(rand()-.5)*.36);
      if(items===pads&&shore.replace.has(i)){items[i].roll=obj.rotation.z;return}
      if(items===buds&&shore.skipBloom?.(x,z))return;
      let col=config(obj,r,v,i);obj.updateMatrix();m.setMatrixAt(count,obj.matrix);m.setColorAt(count++,col);
    });m.count=count;group.add(m);
    geo.batch(m,165,items===pads?1900:910);
  }
  instance(cone,pads,(o,r,v)=>new T.Color(0x297146).lerp(new T.Color(0xa3ce55),v));
  // Folded petal fans share a stem and one draw instead of six ellipsoids.
  const bloom=new T.BufferGeometry(),vertices=[],indices=[],colors=[];
  for(let k=0;k<8;k++){
    const start=vertices.length/3;
    const v=(a,r,y,t)=>{
      vertices.push(r*Math.cos(a),y,r*Math.sin(a));
      colors.push(t,t*(.84+.13*y),t);
    };
    const a=k*Math.PI/4;
    v(a,.026,0,.66);v(a-.53,.34,.4,.93);v(a+.53,.34,.4,.89);
    v(a,.468,.76+.14*(k%2),1.13);v(a,.211,.51,1.21);
    for(const j of [0,1,4,0,4,2,1,3,4,4,3,2])indices.push(start+j);
  }
  bloom.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  bloom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  bloom.setIndex(indices);bloom.computeVertexNormals();
  instance(bloom,buds,(o,r,v)=>{
    o.rotation.set(.17*v,v*5.2,-.1);
    return new T.Color(0xe74b7e).lerp(new T.Color(0xffeade),v);
  });
  for(let k=0;k<5*buds.length;k++)rand(); // preserve the following flurry seed
  return ()=>{shore.bloom(U.summer.value);group.visible=U.summer.value>.1;group.scale.y=Math.max(.05,U.summer.value)};
}
