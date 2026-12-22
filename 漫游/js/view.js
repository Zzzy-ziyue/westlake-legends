import {tourPose,passage,hop,eye,bridges,stations} from './route.js';
import * as T from '../vendor/three.module.min.js';
import {U,atmosphere,colours} from './light.js';
import {D,geo,land,landmarks,lerp,clamp,smooth,rand} from './land.js';
import {grove,lotus} from './garden.js';
import {sightlines} from './sight.js';

// Small silhouettes cross the lake in staggered arcs, with a separate wing beat per bird.
function flock(scene){
  const flock=new T.Group();scene.add(flock);
  const form=[[-56,-7,24],[-34,5,13],[-10,-12,7],[0,0,0],[29,8,15],[52,-6,27],[88,6,37]];
  const mat=new T.MeshBasicMaterial({color:0x324949,side:T.DoubleSide});
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([0,0,-1.2, 3,.6,-1.3, 6.5,.15,1.1, 2.8,.4,0, 0,0,.95],3));
  g.setIndex([0,1,3,1,2,3,0,3,4]);
  const pairs=form.map(([x,y,z],i)=>{
    let group=new T.Group(),l=new T.Mesh(g,mat),r=l.clone();l.scale.x=-1;
    group.add(l,r);group.position.set(x,y,z);group.scale.setScalar(.65+.28*Math.sin(i*17)**2);
    group.rotation.y=.45;flock.add(group);return [l,r];
  });
  return t=>{
    flock.position.set(-154+410*Math.sin(t*.023),234+14*Math.sin(t*.14),823+289*Math.cos(t*.023+1.94));
    flock.rotation.y=.64+t*.023;
    pairs.forEach(([l,r],i)=>{
      const flap=Math.sin(t*3.6+i*8.32)*.42*(.62+.38*Math.cos(i+t*.6))+.13;
      l.rotation.z=-flap;r.rotation.z=flap;
    });
  };
}

function flurry(scene){
  let geom=new T.BufferGeometry(),a=[];
  for(let k=0;k<410;k++)a.push(rand(),rand(),rand());
  geom.setAttribute('position',new T.Float32BufferAttribute(a,3));
  const mat=new T.ShaderMaterial({uniforms:U,depthWrite:false,transparent:true,
    vertexShader:`uniform float time,autumn,winter;
    varying float i;
    void main(){
      i=position.z;
      vec3 p=position;
      float speed=mix(.016,.082,p.z);
      float r=p.x*83.+time*1.23;
      p.x=fract(p.x+time*speed*.285+sin(r)*.012);
      p.y=fract(p.y-time*speed+sin(r*.61)*.014);
      gl_Position=vec4(p.xy*2.-1.,.1,1.);
      gl_PointSize=(2.+pow(i,5.)*11.)*(1.+autumn*.4-winter*.37);
    }`,fragmentShader:`uniform float spring,summer,autumn,winter,time;varying float i;
    void main(){
      vec2 p=gl_PointCoord-.5;
      float a=time*(.7+i)+i*57.;
      p=mat2(cos(a),-sin(a),sin(a),cos(a))*p;
      p.x*=1.+(1.-winter)*(.5+abs(sin(a))*1.3);
      float al=1.-smoothstep(.23,.50,length(p));
      if(fract(i*37.)>.19+.8*winter)al*=.0;
      vec3 c=mix(vec3(1.,.74,.78),vec3(1.,.54,.16),autumn);
      c=mix(c,vec3(1.),winter);
      gl_FragColor=vec4(c,al*(1.-summer)*(.7+.3*i));
    }`});
  let flakes=new T.Points(geom,mat);flakes.frustumCulled=false;flakes.renderOrder=8;
  scene.add(flakes);return flakes;
}
// 这份清单只管种树和荷花，次序会影响树的位置，不要改；各站的镜头在 route.js。最后一项是全湖。
export const sites=[
  ['雷峰夕照','雷峰塔','',[10,104,1080,533,65,10.5]],
  ['苏堤春晓','压堤桥','',[-1120,5,-146,119,110,9]],
  ['曲院风荷','曲院风荷','',[-1733,8,-735,74,83,9]],
  ['平湖秋月','平湖秋月','',[-302,9,-1017,131,42,7]],
  ['断桥残雪','断桥','',[195,5,-1763,160,57,9]],
  ['三潭印月','三潭印月','',[-501,2,619,157,-13,13]],
  ['湖心亭','湖心亭','',[-515,11,-398,143,72,15]],
  ['花港观鱼','花港观鱼','',[-727,12,1177,159,-156,21]],
  ['柳浪闻莺','柳浪闻莺','',[485,18,344,277,-76,16]],
  ['南屏晚钟','南屏晚钟','',[-104,31,1506,204,165,23]],
  ['双峰插云','双峰插云','',[-2480,130,-490,2730,92,9]],
  ['保俶塔','保俶塔','',[-156,178,-2033,326,161,19]],
  ['小瀛洲','小瀛洲','',[-422,5,457,510,8,51]],
  ['西湖全景','西湖','',[-620,20,60,5000,0,44]]
];
export async function createView(canvas,events,renderUI){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,1,1,24000);
  const map=await geo();
  const half=new T.HemisphereLight(0xfff8e7,0xe7d7d2,1.82);
  const key=new T.DirectionalLight(0xffedcc,2.2);key.position.set(-4,7,3);
  scene.add(half,key);scene.fog=new T.FogExp2(0xd1e3df,.00047);
  const lake=atmosphere(scene,renderer,map.waterBands);
  const objects=landmarks(scene,map);
  const nearby=bridges.filter(name=>name!=='压堤桥').map(name=>{
    const [x,z]=map.pts[name];return [name,name,'',[x,6,z,147,106,12]];
  });
  nearby.push(['西泠桥','西泠桥','',[-1071,5,-1006,126,122,16]]);
  const coreSites=sites.slice(0,13);
  const courtyards=[['岳王庙','岳王庙','',[-1475,18,-1068,165,0,0]],['净慈寺','净慈寺','',[-91,18,1510,151,180,0]]];
  grove(scene,map,objects.anchors,coreSites.concat(nearby,courtyards));land(scene,map);
  const bloom=lotus(scene,map,coreSites.concat(nearby)),flakes=flurry(scene),birds=flock(scene);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  // slot: stop*2, plus 1 for the close view; -1 when exploring freely.
  let slot=0,paused=null,push=false,arrived=false,home=()=>tourPose(0,camera.aspect);
  const glance=[0,0];
  const compact=matchMedia('(max-width:700px), (pointer:coarse)').matches;
  let pose,flight=null,tour=false,season=0,weights=[1,0,0,0],changes=null;
  let clock=0,prev=0,stopAt=0,lastMirror=-1,need=true,active=true;
  function whole(){
    return camera.aspect<.85?[-620,20,1250,6600,0,52]:sites.at(-1)[3].slice();
  }
  function resize(){
    let w=canvas.clientWidth,h=canvas.clientHeight;
    camera.aspect=w/h;camera.fov=camera.aspect<.85?56:43;camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio,compact?1.32:1.8,Math.sqrt((compact?1050000:2250000)/(w*h)))*quality);
    renderer.setSize(w,h,false);lake.resize(compact?w*.69:w,compact?h*.69:h);need=true;
    applyInset();
    if(!pose||!moved){pose=home();if(flight){arrived=true;stopAt=clock+(push?1.7:7)}flight=null;paused=null}
  }
  // 打开故事时把画面主体让到左边（手机上让到上面）；帧数跟不上时逐级降低清晰度
  let side=0,sideTo=0,up=0,quality=1,slow=[];
  function applyInset(){const w=canvas.clientWidth,h=canvas.clientHeight;if(side)camera.setViewOffset(w,h,up?0:side/2,up?side/2:0,w,h);else camera.clearViewOffset()}
  function pace(ms){if(ms<8||ms>1500)return;slow.push(ms);if(slow.length<(ms>200?8:45))return;const m=slow.sort((a,b)=>a-b)[slow.length>>1];slow=[];if(m>42&&quality>.6){quality*=.8;resize()}}
  let moved=false;resize();addEventListener('resize',resize);
  function depart(destination,path,immediate){
    paused=null;
    flight=immediate||reduce?{frame:()=>destination,duration:0,start:clock}:{...path(),start:clock};
    moved=false;need=true;aim=grab=null;glide=[0,0];
  }
  // Free exploration: the whole lake, or one of the stops.
  function leave(pose_,immediate){
    slot=-1;tour=push=false;arrived=immediate;home=pose_;const to=home();
    depart(to,()=>hop(pose,to),immediate);
  }
  const overview=(immediate=false)=>leave(whole,immediate);
  const visitStop=(k,immediate=false)=>leave(()=>tourPose(k*2,camera.aspect),immediate);
  // The route: arrive at the wide view, then move in by itself.
  function station(target,immediate=false){
    const from=flight||slot<0?-1:slot,next=from>=0&&(target===from+1||!(target%2)&&target===from+2)&&(!moved||eye(pose).distanceTo(eye(tourPose(from,camera.aspect)))<420);
    if(!(target%2))arrived=immediate;
    slot=target;push=!(target%2);home=()=>tourPose(slot,camera.aspect);
    const to=home();depart(to,()=>next?passage(map,pose,to,from,target):hop(pose,to),immediate);
  }
  function toggleTour(on=!tour){
    if(on){if(paused!==null&&flight)flight.start+=clock-paused;paused=null;stopAt=clock+1.5}
    else{if(tour&&flight&&!arrived)paused=clock;push=false}
    tour=on;need=true;return tour;
  }
  function setSeason(s,instantly=false,seconds=1.2){
    season=s;
    changes={from:[...weights],start:clock,duration:reduce||instantly?0:seconds};need=true;
  }
  setSeason(0,true);
  const pointers=new Map();let far=0,span=0,mid=null;
  function manual(){flight=null;if(slot<0)arrived=true;paused=null;tour=false;push=false;moved=true;need=true;events.manual()}
  const sight=sightlines(renderer,events.sight,reduce);
  const enroute=()=>flight&&paused===null&&slot>=0&&!arrived;
  function pan(dx,dy){
    let a=pose[4]*D,m=pose[3]*.94/canvas.clientHeight;
    pose[0]=clamp(pose[0]-m*(Math.cos(a)*dx+Math.sin(a)*dy),-6500,2700);
    pose[2]=clamp(pose[2]-m*(-Math.sin(a)*dx+Math.cos(a)*dy),-2700,7500);
    pose[1]=Math.max(5,map.ground(pose[0],pose[2])+5);
  }
  // 缩放、转动先记下目标（距离、方向、俯角），每一帧靠近一点
  let aim=null;const aimed=()=>aim||=pose.slice(3);
  // 自由探索时像拖地图一样平移：按住的那一点始终跟着手指，松手后滑一小段再停
  let grab=null,glide=[0,0];
  // 屏幕上一点落在地面的位置，相对于镜头对准的点。太靠近天边的按 .4 倍俯角算，免得一动就飞出去
  function onGround(px,py,edge){
    const w=canvas.clientWidth,h=canvas.clientHeight,k=Math.tan(camera.fov*D/2),r=pose[3],a=pose[4]*D,e=pose[5]*D;
    const tx=k*w/h*(2*(px+(up?0:side/2))/w-1),ty=Math.min(k*(1-2*(py+(up?side/2:0))/h),Math.tan(e*.4));
    if(edge)return h/2*(1-Math.tan(e*.4)/k)-(up?side/2:0);
    const t=r*Math.sin(e)/(Math.sin(e)-ty*Math.cos(e)),n=r*Math.cos(e)-t*(Math.cos(e)+ty*Math.sin(e));
    return [Math.sin(a)*n+t*tx*Math.cos(a),Math.cos(a)*n-t*tx*Math.sin(a)];
  }
  function hold(x,y){
    const off=Math.max(0,onGround(x,y,true)-y),g=onGround(x,y+off);
    grab={x,y,to:[x,y],off,at:[pose[0]+g[0],pose[2]+g[1]]};glide=[0,0];
  }
  const sliding=()=>!!grab&&Math.hypot(grab.to[0]-grab.x,grab.to[1]-grab.y)>.05||Math.hypot(...glide)>pose[3]*.004;
  function slide(dt){
    if(grab){
      const f=reduce?1:1-Math.exp(-dt*28),dx=(grab.to[0]-grab.x)*f,dy=(grab.to[1]-grab.y)*f;grab.x+=dx;grab.y+=dy;
      // 从景点近处拖开时，镜头慢慢抬高、拉远，免得在树丛和屋檐里穿行
      if(pose[3]<520||pose[5]<27){const g=aimed(),t=1-Math.exp(-Math.hypot(dx,dy)/900);if(g[0]<520)g[0]+=(520-g[0])*t;if(g[2]<27)g[2]+=(27-g[2])*t}
      const g=onGround(grab.x,grab.y+grab.off),x=clamp(grab.at[0]-g[0],-6500,2700),z=clamp(grab.at[1]-g[1],-2700,7500),q=1-Math.exp(-dt*16);
      if(dt>0)glide=[glide[0]+((x-pose[0])/dt-glide[0])*q,glide[1]+((z-pose[2])/dt-glide[1])*q];
      pose[0]=x;pose[2]=z;
    }else{
      pose[0]=clamp(pose[0]+glide[0]*dt,-6500,2700);pose[2]=clamp(pose[2]+glide[1]*dt,-2700,7500);
      const q=Math.exp(-dt*4.2);glide=[glide[0]*q,glide[1]*q];
    }
    // 高度跟着地形缓缓变；离得远时不跟，免得上下颠
    const a=pose[4]*D,e=pose[5]*D,l=pose[3]*Math.cos(e),near=map.ground(pose[0],pose[2])+5;
    const y=Math.max(5,lerp(near,20,clamp((pose[3]-900)/1700,0,1)),map.ground(pose[0]+Math.sin(a)*l,pose[2]+Math.cos(a)*l)+30-pose[3]*Math.sin(e));
    pose[1]+=(y-pose[1])*(1-Math.exp(-dt*3.5));need=true;
  }
  function zoom(k){if(enroute())return;manual();const g=aimed();g[0]=clamp(g[0]*k,slot>=0?Math.min(22,stations[slot>>1][2][3]*.55):22,Math.min(17300,Math.max(11500,8100/camera.aspect)))}
  function rotate(dx,dy){if(enroute()){glance[0]=clamp(glance[0]+dx*.14,-70,70);glance[1]=clamp(glance[1]+dy*.1,-20,25);return}manual();const g=aimed();g[1]-=dx*.23;g[2]=clamp(g[2]+dy*.19,3,87)}
  canvas.addEventListener('pointerdown',e=>{
    canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);mid=grab=null;glide=[0,0];
  });
  canvas.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId))return;
    let [x,y]=pointers.get(e.pointerId),dx=e.clientX-x,dy=e.clientY-y;pointers.set(e.pointerId,[e.clientX,e.clientY]);
    if(!dx&&!dy)return;
    if(pointers.size===2){grab=null;
      let [a,b]=pointers.values(),d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
      if(mid&&d>0&&!enroute()){zoom(span/d);(slot<0?rotate:pan)(m[0]-mid[0],m[1]-mid[1])}
      mid=m;span=d;
    }else if(slot<0){if(e.buttons===2||e.shiftKey||e.ctrlKey){grab=null;rotate(dx,dy)}else{manual();const o=canvas.getBoundingClientRect();if(!grab)hold(x-o.left,y-o.top);grab.to=[e.clientX-o.left,e.clientY-o.top];far+=Math.hypot(dx,dy);if(far>120)events.dragged()}}
    else if(e.buttons===2||e.shiftKey){if(enroute())return;manual();pan(dx,dy)}
    else rotate(dx,dy);
  });
  for(let k of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(k,e=>{if(!pointers.delete(e.pointerId))return;mid=grab=null;if(reduce)glide=[0,0]});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*(e.ctrlKey?.008:.00135),-.45,.45)))},{passive:false});
  function tick(ms){
    if(!active)return;
    requestAnimationFrame(tick);
    const live=!!aim||sliding();
    if(document.hidden||!need&&!live&&side===sideTo&&!tour&&!push&&!glance[0]&&!glance[1]&&!changes&&(!flight||paused!==null)&&(reduce||ms-prev<32))return;
    const dt=clamp((ms-prev)*.001,0,.1);if(flight||tour||live)pace(ms-prev);prev=ms;clock+=dt;
    if(side!==sideTo){side=Math.abs(sideTo-side)<1||reduce?sideTo:side+(sideTo-side)*Math.min(1,dt*7);applyInset();need=true}
    U.time.value=reduce?0:clock;
    if(aim){const f=reduce?1:1-Math.exp(-dt*13);let far=0;for(const i of [0,1,2]){const d=aim[i]-pose[i+3];pose[i+3]+=d*f;far=Math.max(far,Math.abs(d)/(i?1:pose[3]*.02))}if(far<.02)aim=null;need=true}
    if(sliding())slide(dt);
    let move=need||!!flight||tour;
    if(!pointers.size&&(glance[0]||glance[1]))for(const i of [0,1]){glance[i]*=Math.exp(-dt*1.7);if(Math.abs(glance[i])<.05)glance[i]=0;need=true}
    if(flight&&paused===null){
      const f=flight.duration?smooth((clock-flight.start)/flight.duration):1;
      pose=flight.frame(f);
      if(f===1){
        need=true;flight=null;arrived=true;stopAt=clock+(push?1.7:7);
      }
    }else if(!flight&&clock>=stopAt){
      if(push)station(slot+1);else if(tour)events.next();
    }
    if(changes){
      let {from,start,duration}=changes,f=duration?smooth((clock-start)/duration):1;
      weights=from.map((v,i)=>lerp(v,+(i===season),f));colours(weights);objects.snow(weights[3]);bloom();
      if(f===1)changes=null;
      move=true;
    }
    const [x,y,z,r,a,e]=pose,l=r*Math.cos(e*D);
    let cx=x+Math.sin(a*D)*l,cz=z+Math.cos(a*D)*l;
    camera.position.set(cx,Math.max(map.ground(cx,cz)+8,y+r*Math.sin(e*D)),cz);
    // A one-metre near plane loses depth resolution at overview altitudes.
    const clip=clamp((camera.position.y-310)/65,1,128);
    if(clip!==camera.near){camera.near=clip;camera.updateProjectionMatrix()}
    camera.lookAt(x,y,z);if(glance[0]||glance[1]){camera.rotateOnWorldAxis(camera.up,glance[0]*D);camera.rotateX(glance[1]*D)}camera.updateMatrixWorld();
    map.nearWindows(camera);
    map.showRegion(x< -1950||x>1400||z>1990||z< -2180||r>2450||Math.abs(cx)>2850||cz>2770||cz< -2680);
    U.far.value=lerp(1.,.2,smooth((camera.position.y-550)/2600))*lerp(1,.41,smooth((camera.position.y-3600)/4700));
    scene.fog.density=U.far.value*.00051;scene.fog.color.setRGB(U.mist.value.x,U.mist.value.y,U.mist.value.z,T.SRGBColorSpace);
    flakes.visible=!reduce&&r<1650;objects.sail(reduce&&!tour?0:clock);birds(U.time.value);
    if(need&&!(live&&compact)||changes||(move&&!compact)||clock-lastMirror>(move?.061:.12)){flakes.visible=false;lake.reflect(camera);lastMirror=clock;flakes.visible=!reduce&&r<1650}
    renderer.render(scene,camera);
    if(move)renderUI({camera,pose,map,flight:!!flight,arrived});
    if(sight.look(camera,move||need))need=true;
    need=false;
  }
  const view={map,overview,visitStop,watch:sight.watch,setSeason,rotate,zoom,hold(){push=tour=false},get arrived(){return arrived},
    // 正在飞的这一段走了多少，0 到 1；没在飞就是 1
    get progress(){return flight&&flight.duration?clamp(((paused??clock)-flight.start)/flight.duration,0,1):1},
    get season(){return season},get tour(){return tour},get pose(){return pose.slice()},setPose(p){pose=p.slice();aim=grab=null;glide=[0,0];flight=null;moved=arrived=true;push=false;need=true},
    station,toggleTour,get slot(){return slot},
    redraw(){need=true},inset(px,vertical){if(px)up=vertical;sideTo=px;need=true},
    start(){requestAnimationFrame(tick)}
  };
  return view;
}
