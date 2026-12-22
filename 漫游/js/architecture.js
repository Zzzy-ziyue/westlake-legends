// West Lake architectural miniatures. Local coordinates are in metres, +Y up.
// Parts share baked-vertex meshes. A clone costs one draw call per material.
import * as T from '../vendor/three.module.min.js';
import {base,hillside,U} from './light.js';
import {buildLeifeng} from './leifeng.js';

const {sin, cos, PI, abs} = Math;
const add = (p, v) => p.map((x,i) => x + v[i]);
const mul = (p, k) => p.map(x => x * k);
const lift = ([x,y,z], d) => [x,y+d,z];
const lerp = (p,q,f) => p.map((x,i) => x+(q[i]-x)*f);
const cross = ([a,b,c],[d,e,f]) => [b*f-c*e,c*d-a*f,a*e-b*d];
const unit = p => mul(p, 1/Math.hypot(...p));
const point = (a,r,y) => [r*sin(a),y,r*cos(a)];
const side = (n,i,r,y,t=0) => lerp(point((2*i-1)*PI/n,r,y),point((2*i+1)*PI/n,r,y),t);
const paint = new Map();
function rgb(hex) {
  if (!paint.has(hex)) paint.set(hex,new T.Color(hex).toArray());
  return paint.get(hex);
}
const red=0xb43e26, redLight=0xd66035, ochre=0xd29853, gold=0xf6c66c, oxblood=0x672a24,
      beam=0x572f26, timber=0x92462f, deep=0x32282b, windowBlue=0x304248, cream=0xfbe8c3,
      stone=0xc2b8a5, chalk=0xece2ca, rock=0x8a8177, tile=0x384e52;

const cached = new Map();
// Snow is evaluated after the warm daylight, before fog and output conversion.
// The fragment normal is already corrected for backfaces and instance transforms.
const snow={value:0};
export function setSnow(w){ snow.value=T.MathUtils.clamp(w,0,1); }
export function winterWall(){
  const mat=new T.MeshLambertMaterial();
  mat.customProgramCacheKey=()=>'snowWall';
  mat.onBeforeCompile=s=>{
    s.uniforms.ice=snow;
    s.fragmentShader='uniform float ice;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float tone=dot(outgoingLight,vec3(.21,.72,.07));
      outgoingLight=mix(outgoingLight,vec3(.82,.902,.994)*(.9*tone+.047),ice*.91);
      #include <opaque_fragment>`);
  };
  return mat;
}
// Negative cover codes select seasonal materials, without a second geometry
// pass. 1: shed blades, 2: dormant blades, 3: earth, 4: water, 5: foam,
// 6: low tea foliage, 7: weathered sculpture with snow, 8: bare sculpture, 9: limewash.
// 10: Hu Pao basin, 11: Longjing spring, 12: glass, 13: shaded rock, 14: spring paving, 15: well paving.
const seasonal=`
    float tag=floor(coat*255.+.5)-240.;
    if(tag>.5){
      vec3 world=vSite;
      if(tag<2.5){
        if(tag<1.5&&ice>.72)discard;
        float y=dot(outgoingLight,vec3(.21,.72,.07));
        outgoingLight=mix(outgoingLight,vec3(.92,.974,.83)*y+.055,ice);
      }else if(tag<3.5){
        float d=length(world-cameraPosition);
        vec3 norm=normalize(upNormal+vec3(0,.24,0));
        ${hillside}
        vec3 cap=mix(vec3(.718,.816,.889),vec3(.976,.986,1.),clamp(.24+.70*light,0.,1.));
        cap+=.075*(rough-.46)+.059*(softness-.5);
        col=mix(col,cap,winter*smoothstep(.14,.82,norm.y));
        outgoingLight=sRGBTransferEOTF(vec4(haze(col,world),1.)).rgb;
      }else if(tag<5.5){
        float lum=diffuseColor.g;
        float wave=noise(world.xz*vec2(2.5,5.)+vec2(.28,.51)*time)-.5;
        vec3 stream=mix(aqua,vec3(.46,.642,.662),.48)+.039*wave;
        stream=mix(stream,vec3(.477,.601,.683)+.04*wave,winter);
        stream+=tag<4.5?clamp((lum-.27)*.43,-.066,.186):.013;
        if(tag>4.5)stream=mix(stream,vec3(.941,.985,.99),clamp((lum-.264)*1.34,0.,.96));
        outgoingLight=sRGBTransferEOTF(vec4(stream,1.)).rgb;
      }else if(tag<6.5){
        // Dapple the plucking surface without adding a texture or offscreen pass.
        vec2 uv=world.xz+vec2(.37,.61)*world.y;
        float lod=1.-smoothstep(53.,203.,length(world-cameraPosition));
        float fleck=(noise(uv*2.2)-.5)*.341+(noise(uv*6.5)-.5)*.519;
        fleck+=(noise(uv*39.)-.5)*lod*.55+(noise(uv*.65)-.5)*.403;
        outgoingLight*=.98+fleck;
        if(diffuseColor.g>diffuseColor.r){
          vec3 green=mix(vec3(.009,.022,.004),vec3(.027,.013,.001),autumn);
          outgoingLight+=green*smoothstep(-.075,.26,fleck)*smoothstep(.07,.52,upNormal.y);
          float crown=smoothstep(.28,.83,upNormal.y+.205*fleck);
          outgoingLight=mix(outgoingLight,mix(vec3(.27,.342,.398),vec3(.814,.887,.953),crown)+.069*fleck,ice*.968);
        }else{
          outgoingLight=mix(outgoingLight,vec3(.546,.63,.712),ice*.861);
        }

      }else if(tag>9.5){
        // Local stone, glass and confined springs. The water stays readable
        // at the fixed stops and gains floor joints and reflections up close.
        vec2 p=world.xz;
        float a=noise(4.8*p+vec2(.29,-.16)*time);
        float grain=noise(27.*p)+.5*noise(146.*p)-.75;
        if(tag>14.5){
          vec2 uv=abs(p-vec2(-120.,1523.));
          float w=max(uv.x,uv.y)+.24*length(uv)+.31*noise(3.*p)+.334*noise(p*1.51);
          float edge=smoothstep(2.63,3.86,w+grain*.206);
          float foot=length(uv);
          float post=length(uv-1.83);
          outgoingLight*=(.713+.27*edge+.093*grain)*(.51+.49*smoothstep(.707,1.262,foot))*(.53+.47*smoothstep(.208,.596,post));
          outgoingLight=mix(outgoingLight,vec3(.805,.863,.928)+.047*grain,
            ice*smoothstep(2.69,4.03,w+grain*.236));
        }else if(tag>13.5){
          // Diffuse occlusion at curbs and under roofs, in the existing
          // stone pass. Only paving in the two spring courts has this mask.
          float shade=1.,cover=1.;
          if(p.y>3000.){
            vec2 uv=p-vec2(-1897.,3531.);
            vec2 a=abs(uv-vec2(3.,9.54))-vec2(4.73,3.42);
            float curb=max(a.x,a.y);
            float wall=abs(uv.y-2.81);
            shade*=.58+.42*smoothstep(-.07,.49,curb);
            shade*=.69+.31*smoothstep(.0,.59,wall);
            vec2 d=abs(uv-vec2(-10.07,11.51))-vec2(4.31,3.86);
            float eave=max(d.x,d.y);
            float gate=max(abs(uv.x-2.)-4.1,abs(uv.y-17.38)-1.18);
            float foot=length(uv-vec2(3.,3.704));
            float stone=max(abs(uv.x+6.57)-5.09,abs(uv.y-.32)-5.44);
            shade*=.59+.41*smoothstep(-.57,.74,min(min(eave,gate),stone));
            shade*=.66+.34*smoothstep(.673,1.34,foot);
            cover=smoothstep(-.56,.53,min(eave,gate)+.239*grain);
          }else{
            vec2 uv=p-vec2(-3671.,2337.);
            float well=length(uv);
            vec2 d=abs(uv-vec2(-4.237,-5.233))-vec2(4.48,2.361);
            float porch=max(d.x,d.y);
            d=abs(uv-vec2(6.573,-17.))-vec2(4.27,3.28);
            vec2 pair=abs(uv-vec2(0.,-17.))-vec2(1.735,.98);
            float bank=min(max(d.x,d.y),max(pair.x,pair.y));
            shade*=.54+.46*smoothstep(1.558,2.108,well);
            shade*=.68+.32*smoothstep(-.08,.294,bank);
            shade*=.61+.39*smoothstep(-.68,.66,porch);
            cover=smoothstep(-.788,.273,porch+grain*.32);
          }
          outgoingLight*=shade*(.91+.139*grain+.13*noise(5.*p));
          outgoingLight=mix(outgoingLight,vec3(.799,.856,.92)*(.694+.316*shade)+.048*grain,ice*cover);
        }else if(tag>12.5){
          vec2 q=world.xz+world.y*vec2(.7,.94);
          float m=noise(q*5.7)+noise(q*29.2)*.34+.2*noise(q*147.);
          outgoingLight*=.74+.35*m;
          outgoingLight=mix(outgoingLight,vec3(.104,.135,.071),.27*smoothstep(.82,1.24,m));
        }else{
          float d=length(world-cameraPosition.xyz);
          vec2 ripple=.026*vec2(a-.5,noise(7.2*p-time*.24)-.5);
          float shade=noise((p+2.*ripple)*1.6);
          vec3 colour=vec3(.229,.461,.451);
          float rim=0.;
          if(tag<10.5){
            // Dicui courtyard. A shallow pool below a tiger-head spout.
            vec2 q=p-vec2(-1894.,3537.42);
            vec2 r=q+ripple;
            float border=min(4.42-abs(r.x),min(r.y,6.24-r.y));
            float radius=length(r-vec2(0.,.488));
            float rings=sin(34.*radius-time*5.)*(1.-smoothstep(.08,1.12,radius));
            r+=.009*rings;
            vec2 slab=r/vec2(1.19,.672);
            slab.x+=.5*mod(floor(slab.y),2.);
            vec2 joint=abs(fract(slab)-.5);
            float lod=1.-smoothstep(11.,40.,d);
            float silt=hash(floor(slab))*.087+grain*.048*lod;
            silt-=.095*lod*smoothstep(.486,.5,max(joint.x,joint.y));
            colour=mix(vec3(.32,.48,.365),vec3(.524,.632,.513),shade)+silt;
            colour=mix(colour,vec3(.211,.338,.276),.56*(1.-smoothstep(.0,.32,border)));
            colour+=rings*.089+.185*(1.-smoothstep(.02,.112,radius));
            rim=.036;
          }else if(tag<11.5){
            // A fine, receding thread, shown only on Longjing's upper water.
            vec2 q=p-vec2(-3671.,2337.);
            if(q.y< -11.){
              // The connected pools are still and shaded near the wet margins.
              vec2 uv=q-vec2(6.573,-17.)+ripple;
              float bank=min(4.-abs(uv.x),3.-abs(uv.y));
              if(q.x<2.47)bank=min(.718-abs(abs(q.x)-.806),.802-abs(uv.y));
              colour=mix(vec3(.191,.346,.291),vec3(.361,.534,.452),shade)+grain*.046;
              colour-=.106*(1.-smoothstep(.0,.41,bank));
              float stone=.5-abs(.5-fract(uv.y*1.47));
              colour-=.05*(1.-smoothstep(.0,.033,stone))*(1.-smoothstep(7.,21.,d));
            }else{
            float r=length(q+ripple);
            float period=fract(time*.093+.24);
            float thread=abs(r-(.93-.86*period+.027*sin(q.y*8.+time)+.014*cos(q.x*13.-time)));
            float edge=1.-smoothstep(.0,.22,1.2-r);
            colour=mix(vec3(.129,.337,.298),vec3(.26,.511,.427),shade)
                  -.12*edge+.025*grain;
            rim=.169*(1.-smoothstep(.17,.36,d*.015))*(1.-smoothstep(.001,.013,thread))*sin(3.14159*period);
            }
          }else{
            // Reflection of foliage in the glass protecting the well.
            colour=mix(vec3(.102,.226,.235),vec3(.381,.54,.482),noise(p*3.9)*noise(p*12.));
            colour+=.102*(1.-smoothstep(.032,.043,abs(fract((p.x+.67*p.y)*1.6)-.3)));
          }
          vec3 reflection=mix(vec3(.206,.336,.29),vec3(.72,.85,.863),smoothstep(.42,.63,noise((p+ripple)*1.8)));
          float glint=.041*pow(max(0.,sin((p.y+.47*p.x)*43.+2.*a+time)),8.);
          colour=mix(colour,reflection,tag>11.5?.24:.128)+glint;
          colour=mix(colour,vec3(.425,.563,.642)+.22*(colour-.4),.84*winter)+rim;
          outgoingLight=sRGBTransferEOTF(vec4(colour,1.)).rgb;
        }
      }else if(tag>8.5){
        float y=dot(outgoingLight,vec3(.21,.72,.07));
        outgoingLight=mix(outgoingLight,vec3(.82,.902,.994)*(.9*y+.047),ice*.91);
      }else{
        vec2 p=world.xy+vec2(.58,1.44)*world.z;
        float wear=noise(68.*p)*.12+noise(13.*p)*.21+noise(4.*p)*.18;
        outgoingLight*=.76+wear;
        outgoingLight=mix(outgoingLight,vec3(.345,.32,.26),smoothstep(.31,.45,wear)*.38);
      }
    }`;
export function frosted(options={},masked=false){
  const mat=new T.MeshLambertMaterial(options);
  mat.customProgramCacheKey=()=>masked?'snowMask':'snowTop';
  mat.onBeforeCompile=s=>{
    s.uniforms.ice=snow;
    if(masked)Object.assign(s.uniforms,U);
    if(masked)s.vertexShader='attribute float snowMask; varying float coat; varying vec3 vSite;\n'+
      s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncoat=snowMask; vSite=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader='uniform float ice;\n'+(masked?base+'varying float coat; varying vec3 vSite;\n':'')+
      s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 upNormal=inverseTransformDirection(normal,viewMatrix);
      ${masked?seasonal:''}
      float depth=ice*${masked?'(tag<.5?coat*1.0625:abs(tag-7.)<.2?.89:0.)':'1.'}*smoothstep(.20,.69,upNormal.y);
      float lightOnSnow=clamp(.24+.70*dot(upNormal,normalize(vec3(-4.,7.,3.))),0.,1.);
      vec3 frost=mix(vec3(.49,.627,.746),vec3(.947,.967,1.),lightOnSnow);
      vec3 baseTint=vec3(.80,.888,1.)*dot(outgoingLight,vec3(.21,.72,.07));
      outgoingLight=mix(outgoingLight,baseTint,smoothstep(.07,.55,depth)*.91);
      outgoingLight=mix(outgoingLight,frost,depth*.984);
      #include <opaque_fragment>`);
  };
  return mat;
}
const finish=frosted({vertexColors:true,side:T.DoubleSide},true);
function model(name,build) {
  if (!cached.has(name)) {
    const b=new Builder();
    build(b);
    const group=new T.Group(); group.name=name;
    const [plain,cap]=b.layers, count=plain.positions.length+cap.positions.length;
    if(count){
      const g=new T.BufferGeometry(), mask=new Uint8Array(count/3);
      for(const [key,kind] of [['position','positions'],['color','colors']]){
        const data=new Float32Array(count);
        data.set(plain[kind]);data.set(cap[kind],plain[kind].length);
        g.setAttribute(key,new T.BufferAttribute(data,3));
      }
      mask.set(cap.cover,plain.positions.length/3);
      g.setAttribute('snowMask',new T.BufferAttribute(mask,1,true));
      g.computeVertexNormals();g.computeBoundingSphere();
      const mesh=new T.Mesh(g,finish);mesh.name=name;
      mesh.receiveShadow=mesh.castShadow=true;group.add(mesh);
    }
    cached.set(name,group);
  }
  return cached.get(name).clone();
}

class Builder {
  constructor() { this.layers=[0,1].map(()=>({positions:[],colors:[],cover:[]})); }
  tri(a,b,c,col,exposed=false) {
    const layer=this.layers[exposed?1:0], color=rgb(col);
    if(Array.isArray(exposed))layer.cover.push(...exposed.map(v=>Math.round(v*240)));  // 每个顶点各自的积雪厚度
    else if(exposed){const w=exposed<0?240-exposed:Math.round(+exposed*240);layer.cover.push(w,w,w)}
    layer.positions.push(...a,...b,...c);
    layer.colors.push(...color,...color,...color);
  }
  quad(a,b,c,d,col,exposed=false) {
    if(Array.isArray(exposed)){const [p,q,r,t]=exposed;this.tri(a,b,d,col,[p,q,t]);this.tri(d,b,c,col,[t,q,r]);return}
    this.tri(a,b,d,col,exposed); this.tri(d,b,c,col,exposed);
  }
  // Rectangular timbers, lintels, handrails and tie beams oriented along AB.
  bar(a,b,w,h,col,closed=true) {
    const dir=unit(add(b,mul(a,-1)));
    const right=unit(cross(dir,abs(dir[1])>.9999?[1,0,0]:[0,1,0]));
    const top=mul(cross(dir,right),h*.5), flank=mul(right,w*.5);
    const edges=[add(flank,top),add(mul(flank,-1),top),mul(add(flank,top),-1),add(flank,mul(top,-1))];
    const u=edges.map(p=>add(p,a)), v=edges.map(p=>add(p,b));
    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      this.quad(u[i],u[j],v[j],v[i],col);
    }
    if(closed) {
      this.quad(u[3],u[2],u[1],u[0],col);
      this.quad(v[0],v[1],v[2],v[3],col);
    }
  }
  // Entries are [height, radius, colour of band above, optional snow flag].
  lathe(n,profile,x=0,z=0,caps=true) {
    const rings=profile.map(([y,r])=> Array.from({length:n},(_,i)=>add([x,0,z],point((2*i-1)*PI/n,r,y))));
    for(let i=0;i<n;i++) {
      const j=(i+1)%n;
      if(caps) {
        const end=rings.at(-1);
        this.tri([x,profile[0][0],z],rings[0][j],rings[0][i],profile[0][2]);
        this.tri([x,profile.at(-1)[0],z],end[i],end[j],profile.at(-1)[2]??profile.at(-2)[2],profile.at(-1)[3]);
      }
      for(let k=0;k<rings.length-1;k++) {
        const low=rings[k], high=rings[k+1];
        this.quad(low[i],low[j],high[j],high[i],profile[k][2],profile[k][3]);
      }
    }
  }
}

function railing(b,n,r,y,h,count,post,rail,foot,open=false) {
  for(let i=0;i<n;i++) {
    if(open && i%(n/2)===0) continue;
    const p=(t,z)=>side(n,i,r,y+z*h,t);
    b.bar(p(0,.87),p(1,.87),h*.19,h*.15,rail,false);
    b.bar(p(0,.28),p(1,.28),h*.13,h*.13,foot,false);
    for(let k=0;k<count;k++) {
      const t=k/count, main=(k%2===0);
      const w=h*(main ? .205 : .11);
      b.bar(p(t,0),p(t,main?1.09:.88),w,w,post,main);
    }
  }
}

// Segmented pitched roof. The edge curves up at the corner and the pitch
// increases towards the cap. Ridge tiles follow the same sampled surface.
function eaves(b,n,y,inner,outer,rise,turn,glaze=false,scale=1) {
  const tiles=glaze?[0xc8792e,0xe49534,0xd78a34,0xedac51]:[0x304348,tile,0x435b60,0x4a6264];
  const rafter=glaze?0xcd7331:0x617975;
  const rim=glaze?gold:0xb49368;
  const bands=[0,.2,.48,.8,1], cuts=[0,.10,.24,.50,.76,.90,1];
  for(let i=0;i<n;i++) {
    const p=(t,f,h=0)=>{
      const tip=abs(t*2-1)**3;
      return side(n,i,inner+(outer-inner)*f+turn*.35*tip*f**3,
        y+h+rise*(1-f)**1.75+turn*tip*f**3,t);
    };
    for(let j=0;j<cuts.length-1;j++) {
      const a=cuts[j], c=cuts[j+1];
      for(let k=0;k<bands.length-1;k++) {
        const u=bands[k], v=bands[k+1];
        b.quad(p(a,v),p(c,v),p(c,u),p(a,u),tiles[k],true);
      }
      const strip=(top,bottom,col)=>b.quad(p(a,1,bottom*scale),p(c,1,bottom*scale),p(c,1,top*scale),p(a,1,top*scale),col);
      strip(0,-.16,rim); strip(-.16,-.4,oxblood);
      b.quad(p(a,1,-.4*scale),p(c,1,-.4*scale),p(c,0,-rise-.4*scale),p(a,0,-rise-.4*scale),beam);
    }
    for(let k=1;k<bands.length;k++) {
      const a=bands[k-1],c=bands[k];
      b.bar(p(0,a),p(0,c),.34*scale,.37*scale,rafter);
    }
    const end=p(0,1);
    const tip=add(end,point((2*i-1)*PI/n,.40*scale,.54*scale));
    b.bar(end,tip,.29*scale,.27*scale,rim);
    // Bronze bells suspended from the lifted corners.
    const [x,h,z]=end;
    b.lathe(5,[[h-1.30*scale,.23*scale,ochre],[h-1.02*scale,.16*scale,gold],
                 [h-.91*scale,.06*scale,beam],[h-.22*scale,.034*scale]],x,z);
  }
}

function brackets(b,n,r,y,s,bays) {
  for(let i=0;i<n;i++) {
    const p=(t,height=0,d=0)=>side(n,i,r+d*s,y+height*s,t);
    b.bar(p(0),p(1),.58*s,.49*s,redLight,false);
    b.bar(p(0,.33,.24),p(1,.33,.24),.34*s,.19*s,ochre,false);
    for(let k=0;k<bays;k++) {
      const t=k/bays;
      b.bar(p(t,.32),p(t,.84,1.28),.43*s,.50*s,red);
      b.bar(p(t-.068,.75,.96),p(t+.068,.75,.96),.41*s,.40*s,redLight);
      b.bar(p(t,.93,.55),p(t,1.36,2.18),.35*s,.40*s,ochre);
    }
  }
}

function column(b,p,top,w) {
  const [x,y,z]=p;
  b.lathe(6,[[y,w*.79,rock],[y+w*.53,w*.79,stone],[y+w*.84,w*.52,red],
             [top-w*.57,w*.49,ochre],[top,w*.52]],x,z,false);
}

export function leifeng() {
  return buildLeifeng(model);
}

// Seven solid, tapering octagonal brick storeys, with shallow blind panels.
// https://wbdl.hzwbzx.cn/house?id=44
// https://www.chinanews.com/m/tp/hd/2023/1007/163071.shtml
export function baochu(){
  return stoneLOD('保俶塔',baochuBrick,[365,1050],[287,770]);
}
function baochuBrick(b,lod){
  const near=lod===2,ash=0x817668,mortar=0x776658,shade=0x574a3e;
  const clay=[0xa18a72,0xb49c81,0xb1977d,0xb69f89,0x94836d,0xaa927a,0xb29c82];
  const rim=0xc1ad92,lintel=0x93775e,iron=0x493e33;
  b.lathe(8,[[-.3,6.62,ash],[.34,6.62,stone],[.63,6.39,stone,true],[.63,4.82,mortar],
    [.92,4.82,rock],[1.22,4.58,ash],[1.32,4.33,mortar],[1.4,4.19,lintel],
    [1.92,4.55,ash],[2.04,4.65,rim],[2.23,4.64,stone,true],[2.34,4.29,clay[3]]]);
  const levels=[2.32,11.31,16.83,21.85,26.43,30.57,34.31,37.69];
  const radii=[3.26/(2*sin(PI/8)),3.56,3.16,2.79,2.43,2.08,1.74,1.35];
  for(let i=0;i<7;i++){
    const y=levels[i],end=levels[i+1],r=radii[i],u=radii[i+1],scale=1-i*.053;
    const top=end-1.28*scale,h=top-y,s=u+.145;
    b.lathe(i===6?24:8,[[y,r,near&&i<6?mortar:clay[(i+2)%4]],[top,s,shade],[top+.14*scale,s+.105,lintel],
      [top+.31*scale,s+.105,shade],[top+.39*scale,s+.31*scale,clay[1]],
      [top+.53*scale,s+.31*scale,mortar],[top+.65*scale,s+.48*scale,clay[3]],
      [top+.74*scale,s+.48*scale,shade],[top+.85*scale,s+.66*scale,lintel],
      [top+.96*scale,s+.66*scale,ash,true],[end-.12*scale,u+.2,clay[2]],[end,u+.2,rim,true],[end,u,rim]]);
    if(!lod||i===6)continue;
    const rows=Math.round(h/.156),cols=Math.max(4,Math.round(r*2.17));
    for(let j=0;j<8;j++){
      const p=(t,f,d=0)=>side(8,j,r+(s-r)*f+d,y+h*f,t);
      const crossbar=(t,v,f,d,w,c)=>b.bar(p(t,f,d),p(v,f,d),w,w,c,false);
      if(near)for(let k=0;k<rows;k++){
        const f=k/rows,q=(k+.902)/rows;
        for(let l=0;l<cols+(k%2);l++){
          const t=(l-(k%2)/2)/cols,lo=Math.max(0,t),hi=Math.min(1,t+.956/cols);
          const d=.019+.004*((k*5+l*3)%4);
          b.quad(p(lo,f,d),p(hi,f,d),p(hi,q,d),p(lo,q,d),clay[(j*17+k*13+l*11+k*l*5)%7]);
        }
      }
      const w=.104*scale;
      // Shallow round corner shafts and brick imitations of lintels and sills.
      const [x,,z]=p(0,0,.015),[tx,,tz]=p(0,1,.015);
      const col=(t,f)=>[x+(tx-x)*f+w*sin(t),y+h*f,z+(tz-z)*f+w*cos(t)];
      for(let k=0;k<8;k++){
        const a=k*PI/4,c=a+PI/4;
        b.quad(col(a,0),col(c,0),col(c,1),col(a,1),clay[3]);
      }
      crossbar(0,1,.052,.06,.14*scale,clay[1]);
      crossbar(0,1,1-.15/h,.038,.184*scale,lintel);
      if(i===0&&j===4){
        const face=(a,c,f,g,d,col)=>b.quad(p(a,f,d),p(c,f,d),p(c,g,d),p(a,g,d),col);
        face(.21,.79,.09,.52,.06,rim);
        face(.24,.76,.105,.506,.066,0x534d46);
        continue;
      }
      if((j+i)%2===0 || i===0){
        const lo=i===0?.036:.146,hi=i===0?.60:.82;
        const a=i===0?.263:.285,c=1-a;
        const rect=(l,v,f,g,d,col)=>b.quad(p(l,f,d),p(v,f,d),p(v,g,d),p(l,g,d),col);
        rect(a,c,lo,hi,.042,shade);
        rect(a+.06,c-.06,lo+.038,hi-.05,.047,0x6a5948);
        for(const t of [a,c])b.bar(p(t,lo,.071),p(t,hi,.071),.128*scale,.136*scale,clay[3]);
        for(const f of [lo,hi])crossbar(a-.045,c+.045,f,.08,.145*scale,rim);
        if(near){
          for(let q of [.34,.66]){
            const t=a+(c-a)*q;
            b.bar(p(t,lo,.058),p(t,hi,.058),.075*scale,.082*scale,clay[2],false);
            crossbar(a,c,lo+(hi-lo)*q,.074,.09*scale,clay[2]);
          }
          crossbar(a-.075,c+.075,hi+.125*scale/h,.105,.085*scale,lintel);
        }
      }
      if(near){
        // Corbelled brickwork and alternating dentils under each narrow eave.
        const q=(t,dh,d)=>side(8,j,s+d*scale,top+dh*scale,t);
        for(let k=0;k<3;k++){
          const t=k/3;
          b.bar(q(t,-.05,.04),q(t,.35,.27),.2*scale,.19*scale,clay[0]);
          b.bar(q(t-.082,.30,.21),q(t+.082,.30,.21),.15*scale,.117*scale,rim);
        }
        const count=2*Math.round(s*1.65)+1;
        for(let k=0;k<count;k++){
          const t=k/count,v=(k+.57)/count;
          b.bar(q(t,.60,.44),q(v,.60,.44),.123*scale,.149*scale,clay[(k+j)%4]);
          // Staggered header course under the drip edge and sloped coping.
          b.bar(q(t+.3/count,.79,.575),q(v+.3/count,.79,.575),.15*scale,.105*scale,clay[(k+j+2)%4],false);
          const ridge=(a,e)=>side(8,j,e?u+.19:s+.68*scale,e?end-.101*scale:top+.97*scale,a);
          b.quad(ridge(t,0),ridge(v,0),ridge(v,1),ridge(t,1),clay[(i+k)%4],true);
        }
      }
    }
  }
  // Short brick crown and a slender, dark iron mast with diminishing rings.
  b.lathe(8,[[37.67,1.48,ash,true],[38.12,.97,lintel],[38.19,.91,mortar],
    [38.31,.98,rim,true],[38.42,.7,ash],[38.72,.62,iron],[38.94,.48,0x76604c],
    [39.16,.33,iron],[43.77,.13,ash],[43.89,.235,iron],[44.11,.22,0x80664c],[44.31,.104,iron],[45.3,.014]]);
  for(let k=0;k<5;k++){
    const y=39.31+k*.66,r=.86-k*.093;
    b.lathe(lod?16:8,[[y,r*.32,iron],[y+.105,r,0x957a59],[y+.176,r,0x64523f],[y+.28,r*.36]]);
  }
  b.lathe(lod?16:8,[[42.51,.21,iron],[42.68,.69,0x876747],[42.8,.68,iron],[43.1,.24,iron],
    [43.3,.32,0x987c56],[43.53,.29,iron],[43.69,.14]]);
}

export function pavilion(glazed=true) {
  return model(glazed?'湖心亭':'重檐亭',b=>{
    b.lathe(8,[[0,5.87,rock],[.65,5.9,chalk],[.81,6.07,stone,true]]);
    railing(b,8,5.7,.8,.91,4,red,redLight,oxblood,true);
    b.lathe(8,[[5.21,4.64,oxblood],[5.37,4.91,ochre],[5.50,4.97,beam]]);
    for(let i=0;i<8;i++) {
      column(b,side(8,i,4.54,.82),4.74,.48);
      column(b,side(8,i,2.43,5.68),7.95,.34);
      if(i%4!==0) b.bar(side(8,i,4.51,1.46,.12),side(8,i,4.51,1.46,.88),.59,.15,timber);
      if(i%2===1) {
        const [x,,z]=side(8,i,5.12,0,.5);
        lantern(b,x,4.079,z,1.08,5.48);
      }
    }
    brackets(b,8,4.54,4.71,.61,2);
    eaves(b,8,5.68,2.15,6.84,1.59,.94,glazed,.56);
    b.lathe(8,[[6.86,2.27,windowBlue],[7.71,2.27,ochre],[8.58,2.82,beam],[8.85,2.82]]);
    brackets(b,8,2.43,7.99,.51,2);
    eaves(b,8,8.87,.33,4.62,2.76,.72,glazed,.47);
    b.lathe(8,[[11.58,.45,ochre],[11.84,.3,gold],[12.03,.36,gold],[12.26,.18,ochre],[12.66,.03]]);
  });
}

// Square waterside shelter at Huagang and an open hexagon under the willows.
export function gardenPavilion(n){
  const square=n===4,wood=square?timber:red,trim=square?beam:oxblood;
  const rise=square?2.63:3.52,top=5.94+rise;
  return stoneLOD(square?'花港方亭':'柳浪六角亭',(b,lod)=>{
    b.lathe(n,[[0,5.87,rock],[.65,5.9,chalk],[.81,6.07,stone,true]]);
    if(lod)railing(b,n,5.52,.82,.95,square?8:4,wood,trim,trim,true);
    for(let i=0;i<n;i++){
      const pos=side(n,i,4.54,.82);
      if(lod)column(b,pos,5.1,.48);
      else b.bar(pos,side(n,i,4.54,5.87),.48,.48,wood,false);
      const p=(f,h)=>side(n,i,4.54,h,f);
      b.bar(p(0,5.45),p(1,5.45),.49,.38,trim,false);
      if(!lod)continue;
      b.bar(p(0,4.76),p(1,4.76),.17,.14,wood,false);
      if(i%(n/2))b.bar(p(.03,1.49),p(.97,1.49),.73,.19,wood);
      const m=square?12:8;
      for(let j=0;j<m;j++)b.bar(p(j/m,4.78),p((j+1)/m,5.37),.09,.1,wood,false);
    }
    if(lod===2)brackets(b,n,4.54,4.97,.61,2);
    eaves(b,n,5.94,.28,7.12,rise,square?.93:1.16,false,.54);
    b.lathe(8,[[top-.12,.51,beam],[top+.13,.48,ochre],[top+.31,.23,trim],
      [top+.61,.33,ochre],[top+.89,.16,beam],[top+1.25,.03]]);
  },[170,560],[105,375]);
}

// One cached mesh per detail level, shared by all three lanterns.
// https://zjnews.zjol.com.cn/system/2011/09/29/017883651.shtml
export function stupa(){
  return stoneLOD('三潭印月石塔',moonStone,[165,445],[109,320]);
}
function moonStone(b,lod){
  const n=[15,30,60][lod],near=lod===2;
  const ash=0x999b8e,stone=0xb7b7a8,light=0xd1d0bf,edge=0xe1deca,cut=0x71766e,wet=0x525f53;
  // The drum is open at both collars, which sit inside the lotus bands.
  b.lathe(n,[[-.08,.8,wet],[.084,.8,0x677360],[.112,.796,ash],[.135,.762,cut],
    [.147,.76,stone],[.194,.784,light,true],[.219,.756,stone,true],[.232,.61,ash,true],
    [.242,.444,cut],[.28,.41,light],[.318,.452,stone],[.348,.433,cut],[.36,.319,ash],
    [.415,.311,cut],[.45,.348,light],[.474,.338,ash],[.493,.288,0x222924]]);
  b.lathe(n,[[1.132,.296,0x373c35],[1.159,.343,light],[1.197,.347,cut],[1.21,.303,ash],
    [1.242,.357,stone],[1.27,.45,cut],[1.288,.478,ash],[1.342,.581,cut],
    [1.357,.656,light],[1.386,.681,stone],[1.403,.685,cut],[1.424,.676,light,true],
    [1.447,.659,light,true],[1.456,.565,stone,true],[1.485,.467,stone,true],
    [1.535,.324,ash,true],[1.58,.232,cut],[1.604,.249,light,true],[1.626,.21,stone],
    [1.65,.161,cut],[1.667,.16,stone],[1.694,.188,light],[1.722,.174,cut],
    [1.739,.139,ash],[1.775,.178,stone],[1.803,.195,stone],[1.84,.202,stone],[1.873,.201,stone],[1.902,.194,light],
    [1.937,.178,light,true],[1.966,.156,light,true],[1.993,.122,light,true],[2.009,.092,stone],[2.025,.076,ash],[2.04,.079,ash],[2.078,.117,stone],
    [2.116,.134,stone],[2.14,.136,light],[2.165,.132,light],[2.188,.124,light,true],[2.207,.111,light,true],[2.25,.065,stone,true],
    [2.274,.034,ash],[2.303,.028,light,true],[2.32,.012,edge,true]]);
  // Five equal spherical patches. Interpolate from a true circular throat
  // to the four edges of each patch; the aperture has no front polygon.
  const radius=.46,cy=.81,holes=[8,16,32][lod],rings=[2,3,6][lod];
  const surface=(a,v,r=radius)=>point(a,r*cos(v),cy+r*sin(v));
  for(let k=0;k<5;k++){
    const a=k*2*PI/5;
    const sample=(j,t,inner=false)=>{
      const h=j*2*PI/holes,c=cos(h),s=sin(h),m=Math.max(abs(c),abs(s));
      const v=Math.asin(.119*s/radius),u=Math.asin(.119*c/(radius*cos(v)));
      return surface(a+u*(1-t)+t*c/m*PI/5,v*(1-t)+t*s/m*.96,inner?.394:radius);
    };
    const lip=(j,r,d)=>add(point(a,d,cy+r*sin(j*2*PI/holes)),point(a+PI/2,r*cos(j*2*PI/holes),0));
    for(let j=0;j<holes;j++){
      for(let i=0;i<rings;i++){
        const t=i/rings,q=(i+1)/rings;
        const tone=i===0?ash:j>=holes/2?0xa4a498:stone;
        b.quad(sample(j,t),sample(j+1,t),sample(j+1,q),sample(j,q),tone);
        if(lod)b.quad(sample(j,t,true),sample(j+1,t,true),sample(j+1,q,true),sample(j,q,true),0x232d2b);
      }
      const rim=[[.102,.366,0x343d39],[.102,.449,cut],[.112,.466,light],
        [.132,.464,ash],[.14,.448,cut],[.147,.445,light],[.16,.428,stone],[.17,.419]];
      const profile=near?rim:[rim[0],rim[1],rim[3],rim.at(-1)];
      for(let i=1;i<profile.length;i++){
        const [r,d,c]=profile[i-1],[u,z]=profile[i];
        b.quad(lip(j,r,d),lip(j+1,r,d),lip(j+1,u,z),lip(j,u,z),c);
      }
    }
    if(!near)continue;
    // Small carved leaves on the solid ribs between openings.
    for(let row of [-1,1])for(let i=-2;i<=2;i++){
      const p=(x,y,h)=>surface(a+PI/5+i*.117+x+i*y*.22,row*(.062+.048*abs(i)+y),radius+h);
      const leaf=(t,w)=>{
        const rise=sin(t*PI);
        return p(w*.064*rise,t*(.47-.057*abs(i)),.004+rise*(w===0?.021:.004));
      };
      for(let q=0;q<6;q++)for(let side of [-1,1]){
        const t=q/6,v=(q+1)/6;
        b.quad(leaf(t,0),leaf(t,side),leaf(v,side),leaf(v,0),side===1?ash:light);
      }
    }
  }
  if(!lod)return;
  // Radiating scallops under the cover, paired lotus petals and fluted base.
  for(let i=0;i<n;i++){
    const a=2*PI*i/n,da=PI/n;
    for(const [y,r,h,u] of [[1.294,.481,.059,.632],[.362,.319,.078,.352],[1.466,.526,.105,.265]]){
      const base=point(a,r,y),tip=point(a,u,y+h),mid=point(a,(r+u)/2+.023,y+h*.52);
      for(const s of [-1,1]){
        const wing=point(a+s*da,(r+u)/2+.006,y+h*.45);
        b.tri(base,wing,mid,s===1?ash:stone,y>1.45);b.tri(mid,wing,tip,s===1?light:stone,y>1.45);
      }
    }
    if(near){
      b.quad(point(a,.454,.277),point(a+da*.42,.454,.277),point(a+da*.42,.454,.328),point(a,.454,.328),cut);
      b.quad(point(a,.759,.221),point(a+.006,.759,.221),point(a+.006,.46,.245),point(a,.46,.245),ash,true);
    }
  }
}

// Normalised to the existing causeway ends (±12, 1). Each bridge keeps its
// mapped length. Width, rise, half-span, opening height and bays vary by site.
// These proportions are visual approximations in the miniature's scale.
const stoneSpans={
  断桥:   [4.30,2.94,2.60,2.88,22],
  西泠桥: [4.30,3.05,3.05,2.87,14],
  跨虹桥: [4.13,3.48,4.13,3.42,14],
  东浦桥: [4.06,2.92,3.32,2.81,16],
  压堤桥: [4.37,3.27,4.32,3.18,12],
  望山桥: [4.16,3.21,3.62,3.07,18],
  锁澜桥: [4.08,3.04,3.49,2.98,18],
  映波桥: [4.24,2.78,3.48,2.65,14]
};
function stoneBridge(name){
  return stoneLOD(name,(b,level)=>archStone(b,stoneSpans[name],name==='断桥',level),[180,620],[118,410]);
}

// Small garden buildings at the three springs. The same baked geometry
// contains the shaded underside, corner rafters and the individual tile rolls.
export function gardenRoof(b,l,x,y,z,w,d,rise,hip,wood=0x634331,slate=0x414d4c){
  const W=w/2,D=d/2,R=Math.max(0,Math.min(W-.12,hip)),cuts=l?5:2;
  const across=l===2?16:8;
  for(let face=0;face<4;face++){
    const s=face<2?1:-1,axis=face%2;
    const surf=(u,v,offset=0)=>{
      const a=(1-v),peak=Math.pow(Math.abs(u),4);
      const px=axis?s*(W*a+R*v):u*(W*a+R*v),pz=axis?u*D*a:s*D*a;
      return [x+px,y+rise*(.58*v+.42*v*v)+.19*rise*peak*a*a+offset,z+pz];
    };
    const ray=(u,offset,width,depth,c)=>{
      for(let j=0;j<cuts;j++)b.bar(surf(u,j/cuts,offset),surf(u,(j+1)/cuts,offset),width,depth,c,false);
    };
    for(let i=0;i<across;i++){
      const u=2*i/across-1,t=2*(i+1)/across-1;
      for(let j=0;j<cuts;j++){
        const v=j/cuts,h=(j+1)/cuts;
        const a=surf(u,v),c=surf(t,v),e=surf(t,h),f=surf(u,h);
        if(h===1&&(axis||!R))b.tri(a,c,e,slate,true);
        else b.quad(a,c,e,f,slate,true);
        if(l){
          const lo=p=>[p[0],p[1]-.118,p[2]];
          if(h===1&&(axis||!R))b.tri(lo(a),lo(c),lo(e),0x513325);
          else b.quad(lo(a),lo(c),lo(e),lo(f),0x513325);
        }
      }
      b.bar(surf(u,0,-.086),surf(t,0,-.086),.116,.163,wood,false);
      if(l)b.bar(surf(u,0,.012),surf(t,0,.012),.137,.066,0x696f65,false);
    }
    if(l===2){
      const count=Math.round((axis?d:w)/.24);
      for(let j=1;j<count;j++){
        const t=2*j/count-1;
        for(let k=0;k<cuts;k++){
          const p=surf(t,k/cuts,.016),q=surf(t,(k+1)/cuts,.016);
          const side=(p,s,h)=>[p[0]+(axis?0:s*.035),p[1]+h,p[2]+(axis?s*.035:0)];
          for(const s of [-1,1])b.quad(side(p,s,-.018),side(q,s,-.018),side(q,0,.028),side(p,0,.028),j%3?0x606766:0x556059,.932);
        }
        if(!(j%2))ray(t,-.141,.083,.082,wood);
      }
    }
    const dir=axis?s:-s;
    ray(dir,.067,.168,.142,0x63706b);
    const p=surf(dir,0,.068),u=p[0]-x,v=p[2]-z;
    b.bar(p,[p[0]+.042*u,p[1]+.186,p[2]+.042*v],.156,.16,0x59605c);
  }
  if(R){
    b.bar([x-R-.06,y+rise+.079,z],[x+R+.06,y+rise+.079,z],.22,.188,0x505954);
    for(const s of [-1,1])b.bar([x+s*R,y+rise+.092,z],[x+s*(R+.22),y+rise+.31,z],.14,.145,0x626962);
  }else b.lathe(10,[[y+rise-.08,.23,slate],[y+rise+.115,.207,0x777d71],[y+rise+.154,.114,slate],[y+rise+.31,.137,slate],[y+rise+.56,.024]],x,z);
}

export function post(b,l,x,y,z,h,r,tone){
  b.lathe(l===2?12:7,[[y-.06,r*1.4,0x7a7970],[y+.068,r*1.45,0x9e9c8e],[y+.199,r*1.37,0xb5b1a1],
    [y+.251,r,tone],[y+h-.152,r*.915,0x543226],[y+h,r*1.13]],x,z);
  if(l)b.lathe(9,[[y+.242,r*1.07,0x443328],[y+.29,r*1.07,tone]],x,z);
}

export function stoneLOD(name,build,desktop,mobile,extras){
  const lod=new T.LOD(),small=globalThis.matchMedia?.('(max-width: 700px), (pointer: coarse)').matches;
  lod.name=name;
  lod.farGeometry=()=>model(name+' · 2',b=>build(b,0)).children[0].geometry;
  for(const distance of [0,...(small?mobile:desktop)])lod.addLevel(new T.Group(),distance,.086);
  lod.update=function(camera){
    T.LOD.prototype.update.call(this,camera);
    const i=this.getCurrentLevel(),node=this.levels[i].object;
    if(!node.children.length){
      node.add(model(name+' · '+i,b=>build(b,2-i)));
      extras?.(node,2-i);
      node.updateMatrixWorld(true);
    }
  };
  return lod;
}
// Cluster only static, opaque far levels. A cluster dissolves into its
// original meshes before any one member can request finer geometry.
export function districts(scene){
  const bins=new Map(),units=[];
  for(const o of scene.children){
    if(!o.farGeometry||o.userData.reflect||o.name==='吴山 · 城隍阁')continue;
    const id=Math.floor(o.position.x/980)+32*Math.floor(o.position.z/980);
    if(!bins.has(id))bins.set(id,[]);
    bins.get(id).push(o);
  }
  for(const list of bins.values()){
    if(list.length<3)continue;
    const group=new T.Group();
    scene.add(group);group.add(...list);
    const node=new T.Mesh(new T.BufferGeometry(),finish);
    node.name='远景建筑组';node.visible=false;scene.add(node);
    units.push({list,group,node});
  }
  return camera=>{
    for(const {list,group,node} of units){
      const far=list.every(o=>camera.position.distanceTo(o.position)>o.levels[2].distance+65);
      if(far&&!node.geometry.attributes.position){
        const parts=list.map(o=>{
          o.updateMatrix();
          return o.farGeometry().clone().applyMatrix4(o.matrix);
        });
        const n=parts.reduce((v,g)=>v+g.attributes.position.count,0);
        for(const key of ['position','normal','color','snowMask']){
          const mask=key==='snowMask',array=mask?new Uint8Array(n):new Float32Array(n*3);
          let offset=0;
          for(const g of parts){
            const a=g.attributes[key].array;
            array.set(a,offset);offset+=a.length;
          }
          node.geometry.setAttribute(key,new T.BufferAttribute(array,mask?1:3,mask));
        }
        node.geometry.computeBoundingSphere();
      }
      group.visible=!far;node.visible=far;
    }
  };
}

function archStone(b,[w,rise,span,clear,bays],broken,lod){
  const close=lod===2, mid=lod>=1,step=24/bays;
  const deck=x=>1+rise*(broken?(1-(x/12)**2)**1.4:cos(x*PI/24));
  const stone=[0xb7b4a6,0xb0aca0,0xbab8ae,0xc7c3b7,0xa5a299,0xbebbae,0xb5b4aa];
  const pale=0xdad6c9,cap=0xe4dfcf,grey=0xa09d91,joint=0x6c6c62,shade=0x56594f;
  const rock=(i,j)=>stone[Math.abs(i*11+j*19+i*j)%7];
  const xRad=span+(broken?.4:.54), yRad=clear+.545;
  const arc=(t,r,h,z)=>[r*sin(t),h*cos(t),z];
  const panels=close?29:mid?19:11;
  // Barrel vault. The dark backing also supplies the joints between voussoirs.
  for(let i=0;i<panels;i++){
    const a=(i/panels-.5)*PI,c=((i+1)/panels-.5)*PI;
    const p=(t,z)=>arc(t,span,clear,z),q=(t,z)=>arc(t,xRad,yRad,z);
    const n=close?7:1;
    for(let k=0;k<n;k++){
      const u=w*(2*k/n-1),v=w*(2*(k+1)/n-1);
      b.quad(p(a,u),p(a,v),p(c,v),p(c,u),k===0||k===n-1?(i%2?0x716e64:0x817d71):i%2?0x454542:0x4a4946);
    }
    for(const s of [-1,1]){
      const z=s*w,front=z+s*.09, gap=close?.0032:0;
      b.quad(p(a,z),p(c,z),q(c,z),q(a,z),joint);
      const u=a+gap,v=c-gap,key=i===(panels-1)/2;
      b.quad(p(u,z),p(v,z),p(v,front),p(u,front),0x89857b);
      b.quad(p(u,front),p(v,front),q(v,front),q(u,front),key?cap:rock(i,1));
      b.quad(q(u,z),q(v,z),q(v,front),q(u,front),pale);
      if(mid){
        const lip=t=>arc(t,xRad+.085,yRad+.084,front);
        b.quad(q(a,front),q(c,front),lip(c),lip(a),0xd1ccb8);
        b.quad(lip(a),lip(c),offsetZ(lip(c),-s*.087),offsetZ(lip(a),-s*.087),grey);
      }
      const upper=t=>{const x=xRad*sin(t);return [x,deck(x)-.13,z]};
      b.quad(q(a,z),q(c,z),upper(c),upper(a),mid?joint:grey);
    }
  }
  // Staggered coursed masonry clipped to the arch ring and curved coping.
  for(const s of [-1,1]){
    const z=s*w;
    for(const side of [-1,1])for(let i=0;i<12;i++){
      const x=side*(xRad+(12-xRad)*i/12),u=side*(xRad+(12-xRad)*(i+1)/12);
      b.quad([x,-.12,z],[u,-.12,z],[u,deck(u)-.12,z],[x,deck(x)-.12,z],mid?joint:grey);
    }
    if(!mid)continue;
    const dh=close?.355:.63,dx=dh*(broken?2.42:3.07);
    const cut=y=>xRad*Math.sqrt(Math.max(0,1-(y/yRad)**2));
    for(let row=0;row*dh<rise+1;row++){
      const y=row*dh,h=y+dh-.014;
      for(const d of [-1,1])for(let j=0;j*dx<12+dx;j++){
        const a=(j-(row%2)*.5)*dx, c=Math.min(12,a+dx-.012);
        if(c<=cut(h)||a>=12||deck(Math.max(0,a))-.17<=y)continue;
        const face=(x,t)=>{
          const arch=yRad*Math.sqrt(Math.max(0,1-(x/xRad)**2));
          return [x*d,Math.max(y,arch-.018,Math.min(t,deck(x)-.16)),z+s*.014];
        };
        const u=Math.max(a,cut(h));
        const col=row===0?(j%2?0x686f5b:0x77796b):row===1?(j%2?0x969484:0x979589):rock(j+row,row+1);
        const boundary=Math.min(c,Math.max(u,cut(y)));
        if(boundary>u)b.tri(face(u,h),face(boundary,y),face(boundary,h),col);
        b.quad(face(boundary,y),face(c,y),face(c,h),face(boundary,h),col);
        if(close&&c-boundary>.14)b.quad(face(boundary,y),face(c,y),face(c,y+.022),face(boundary,y+.022),row<2?joint:grey);
      }
    }
    if(close){
      // Projecting keystone and a small carved blossom in a recessed roundel.
      const pt=(x,y,d)=>[x,clear+y,z+s*d];
      b.quad(pt(-.145,-.025,.105),pt(.145,-.025,.105),pt(.227,.64,.105),pt(-.227,.64,.105),pale);
      for(let i=0;i<16;i++){
        const end=(k,r)=>pt(r*cos(k*PI/8),.31+r*1.16*sin(k*PI/8),.112);
        b.tri(pt(0,.31,.113),end(i,.128),end(i+1,.128),joint);
        const tip=k=>offsetZ(end(k,k%2?.05:.11),s*.009);
        b.tri(pt(0,.31,.137),tip(i),tip(i+1),cap);
      }
    }
  }
  // Paving slabs follow the same profile as the cornice and balustrades.
  const rows=close?bays*(broken?4:3):bays,cols=close?(broken?13:9):3;
  // 断桥残雪：桥顶向阳的一段雪先化，整段横向露出石面，边缘参差、渐薄，栏杆脚下留着残雪；雪也盖住石板之间的缝
  const snowAt=(x,z)=>{
    if(!broken)return 1;
    const k=z/w,lo=-2.2+.6*sin(k*3.1+.7),hi=3.4+.8*sin(k*2.3+1.9)+.5*sin(k*5.7);
    const inside=Math.min(x-lo,hi-x,(1-abs(k))*w-.22)+.25*sin(x*6.1+k*4.3)*cos(x*2.7-k*7.9);
    const t=Math.min(1,Math.max(0,.5-inside/.8));return t*t*(3-2*t);
  };
  const cover=(x,u,a,c)=>[snowAt(x,a),snowAt(x,c),snowAt(u,c),snowAt(u,a)];
  for(let i=0;i<rows;i++){
    const x=-12+24*i/rows,u=-12+24*(i+1)/rows;
    const surface=(a,z,h=0)=>[a,deck(a)+h,z];
    if(!broken)b.quad(surface(x,-w),surface(x,w),surface(u,w),surface(u,-w),0x87867b,true);
    else for(let j=0;j<cols;j++){const a=-w+2*w*j/cols,c=-w+2*w*(j+1)/cols;b.quad(surface(x,a),surface(x,c),surface(u,c),surface(u,a),0x87867b,cover(x,u,a,c))}
    for(let j=0;j<cols;j++){
      const a=-w+2*w*j/cols,c=-w+2*w*(j+1)/cols-.016;
      const frost=broken?cover(x,u-.014,a,c):true;
      b.quad(surface(x,a,.014),surface(x,c,.014),surface(u-.014,c,.014),surface(u-.014,a,.014),[0xbbb6aa,0xc1bcb1,0xb5b2aa,0xc4bfb3,0xbab6ae][(i*13+j*17+i*j)%5],frost);
    }
    for(const s of [-1,1]){
      const z=s*w;
      b.bar(surface(x,z,-.115),surface(u,z,-.115),.32,.23,pale,false);
      if(mid)b.bar(surface(x,z,-.247),surface(u,z,-.247),.157,.055,grey,false);
      if(close){
        b.bar(surface(x,z,-.048),surface(u,z,-.048),.374,.058,cap,false);
        b.bar(surface(x,z-s*.41,.037),surface(u,z-s*.41,.037),.085,.075,grey,false);
      }
    }
  }
  for(const x of [-12,12])b.quad([x,-.1,-w],[x,-.1,w],[x,1,w],[x,1,-w],grey);
  for(const s of [-1,1]){
    const z=s*(w-.135),height=broken?1.02:1.12;
    for(let j=0;j<=bays;j++){
      const x=-12+j*step,y=deck(x);
      const p=(t,h,d=0)=>[x+step*t,y+h*height+t*(deck(x+step)-y),z+s*d];
      const width=(broken?.216:.249)*(j===0||j===bays||j===bays/2?1.19:1);
      if(mid){
        b.bar([x,y-.045,z],[x,y+height*1.10,z],width,width,pale);
        if(close){
          b.bar([x,y-.03,z],[x,y+.23,z],width*1.3,width*1.3,grey);
          const top=y+height*1.05;
          b.lathe(4,[[top-.07,width*.75,grey],[top,width*.89,pale],[top+.086,width*.87,stone[2]],
            [top+.12,width*.62,cap],[top+.165,width*.75,pale,true],[top+.266,width*.51,cap,true],
            [top+.315,width*.21,cap,true]],x,z);
        }
      }
      if(j===bays)continue;
      b.bar(p(0,.125),p(1,.125),.285,.216,stone[3],false);
      b.bar(p(0,.94),p(1,.94),.224,.142,pale,false);
      b.quad(p(0,1.017,-.12),p(1,1.017,-.12),p(1,1.017,.12),p(0,1.017,.12),cap,true);
      if(!mid){b.quad(p(0,.17),p(1,.17),p(1,.91),p(0,.91),stone[3]);continue}
      b.bar(p(0,.486),p(1,.486),.147,.524,rock(j,2),false);
      b.bar(p(0,.744),p(1,.744),.206,.09,cap,false);
      if(close){
        // Carved inset panels with a raised border and a shallow lozenge.
        for(const d of [-1,1]){
          const f=(u,h,t=.079)=>p(u,h,d*t);
          b.quad(f(.159,.298),f(.841,.298),f(.841,.676),f(.159,.676),grey);
          b.quad(f(.178,.326,.084),f(.822,.326,.084),f(.822,.648,.084),f(.178,.648,.084),stone[3]);
          for(const sign of [-1,1]){
            const v=.5+.145*sign;
            b.tri(f(.5,.338,.09),f(v,.486,.09),f(.5,.486,.123),sign>0?stone[0]:pale);
            b.tri(f(.5,.638,.09),f(v,.486,.09),f(.5,.486,.123),sign>0?pale:cap);
          }
        }
        for(const t of [.23,.77])b.bar(p(t,.765),p(t,.916),.126,.113,pale,false);
        if(broken){
          for(const d of [-1,1])for(const hand of [-1,1]){
            const edge=.5+hand*.3;
            b.bar(p(edge,.36,d*.09),p(edge,.61,d*.09),.027,.031,pale,false);
            for(const h of [.36,.61])b.bar(p(edge,h,d*.09),p(edge-hand*.12,h,d*.09),.027,.031,pale,false);
          }
        }
      }
    }
  }
}
function offsetZ([x,y,z],dz){return [x,y,z+dz]}


// Retain the existing geometry for Jindai Bridge.
export function bridge(name) {
  if(stoneSpans[name])return stoneBridge(name);
  return model('单孔石拱桥',b=>{
    const dz=4.3, span=3.05;
    const deck=x=>1+3.05*Math.cos(x*PI/24);
    const arc=(t,w,z)=>[(span+w)*sin(t),(.94*span+w)*cos(t),z];
    const stones=[0xa09989,0xaca595,0xbcb2a2,0x968e81,0xb3ad9d,0xc4bbab];
    const xs=[-12,-10,-8,-6,-4.8];
    const segments=21;
    for(let i=0;i<=segments;i++) xs.push((span+.61)*sin(PI*(i/segments-.5)));
    xs.push(4.8,6,8,10,12);
    for(let k=0;k<segments;k++) {
      const u=PI*(k/segments-.5), v=u+PI/segments;
      b.quad(arc(u,0,-dz),arc(v,0,-dz),arc(v,0,dz),arc(u,0,dz),k%2?0x696762:0x756f62);
      for(const sign of [-1,1]) {
        const z=sign*(dz+.035),a=arc(u,.61,z),c=arc(v,.61,z);
        b.quad(arc(u,0,z),arc(v,0,z),c,a,k===10?chalk:stones[(k*5+2)%6]);
        b.quad(a,c,[c[0],deck(c[0])-.26,z],[a[0],deck(a[0])-.26,z],0x938f81);
      }
    }
    for(let i=0;i<xs.length-1;i++) {
      const x=xs[i],q=xs[i+1];
      b.quad([x,deck(x),-dz],[x,deck(x),dz],[q,deck(q),dz],[q,deck(q),-dz],i%2?0xc8bfaf:0xcfc5b5,true);
      for(const s of [-1,1]) {
        const z=dz*s,p=(x,d)=>[x,deck(x)+d,z];
        if(x>=span+.609 || q<=-span-.609) {
          const base=t=>[t,0,z];
          b.quad(base(x),base(q),p(q,-.25),p(x,-.25),stones[(i+1)%6]);
        }
        b.bar(p(x,-.135),p(q,-.135),.28,.29,stone,false);
      }
    }
    for(const sign of [-1,1]) {
      for(let k=0;k<=14;k++) {
        const step=24/14, x=-12+k*step, z=sign*(dz-.18);
        const p=(t,h)=>[t,deck(t)+h,z];
        const wide=k%2===0;
        const w=wide ? .32 : .23;
        b.bar(p(x,-.05),p(x,1.13),w,w,stone);
        b.lathe(4,[[deck(x)+1.105,w*.79,stone],[deck(x)+1.2,w*.84,chalk,true],[deck(x)+1.28,w*.42]],x,z);
        if(k<14) {
          b.bar(p(x,1.01),p(x+step,1.01),.25,.18,chalk,false);
          b.bar(p(x,.223),p(x+step,.223),.207,.27,stone,false);
          for(let j=1;j<=2;j++) {
            const t=x+step*j/3;
            b.bar(p(t,.34),p(t,.96),.135,.15,stone,false);
          }
        }
      }
    }
    for(const x of [-12,12]) b.quad([x,0,-dz],[x,0,dz],[x,1,dz],[x,1,-dz],rock);
  });
}

function lantern(b,x,y,z,r,top){
  const rows=[[-.62,.025,ochre],[-.395,.053,red],[-.361,.116,gold],[-.317,.132,red],
    [-.25,.213,red],[-.132,.271,0xbd3d24],[0,.289,0xc84628],[.132,.271,red],
    [.246,.214,0x9f2b1d],[.311,.137,gold],[.345,.123,timber],[.368,.054,beam]];
  const bands=rows.map(([h,w,c])=>[y+r*h,r*w,c]);
  bands.push([top,.019,beam]);
  b.lathe(10,bands,x,z);
}

export function boat(far=false) {
  return model(far?'画舫远景':'西湖画舫',b=>{
    let hull=[[-6.83,.52,1.22],[-5.7,1.26,.87],[-4,1.54,.77],[0,1.59,.75],[4,1.54,.77],[5.68,1.18,.86],[7.17,.24,1.34]];
    const edge=([x,w,y],s,h)=>[x*(.84+h*.16),h*y-.36*(1-h),s*w*(.70+h*.30)];
    if(far){
      for(let i=0;i<6;i++){
        const a=hull[i],c=hull[i+1];
        b.quad(edge(a,-1,1),edge(a,1,1),edge(c,1,1),edge(c,-1,1),0xb97449);
        for(const s of [-1,1])b.quad(edge(a,s,0),edge(c,s,0),edge(c,s,1),edge(a,s,1),0x9c4130);
      }
      b.bar([-4,1.78,0],[4,1.78,0],2.67,2.32,0x6e4030);
      for(const s of [-1,1]){
        b.quad([-4.64,3.72,0],[4.64,3.72,0],[4.64,3,s*1.85],[-4.64,3,s*1.85],0x416861,true);
        b.bar([-4.64,2.94,s*1.78],[4.64,2.94,s*1.78],.21,.18,ochre,false);
      }
      return;
    }
    // A continuous chine and curved stem meet the raised gunwale.
    hull=[[-6.83,.052,1.15],[-6.77,.355,1.132],[-6.56,.72,1.053],[-6.2,1,.964],
      ...hull.slice(1,-1),[6.21,.973,.976],[6.69,.741,1.13],[7.03,.437,1.237],[7.16,.174,1.269],[7.17,.04,1.272]];
    for(let i=0;i<hull.length-1;i++) {
      const a=hull[i],c=hull[i+1];
      b.quad(edge(a,-1,1),edge(a,1,1),edge(c,1,1),edge(c,-1,1),0xae704b);
      for(let k=1;k<10;k++){
        const seam=(section,dt)=>lift(lerp(edge(section,-1,1),edge(section,1,1),k/10+dt),.006);
        b.quad(seam(a,0),seam(a,.006),seam(c,.006),seam(c,0),0x704734);
      }
      for(const s of [-1,1]) {
        const u=h=>edge(a,s,h),v=h=>edge(c,s,h);
        b.quad(u(0),v(0),v(.52),u(.52),0x57352f);
        b.quad(u(.52),v(.52),v(.95),u(.95),red);
        b.quad(u(.95),v(.95),v(1),u(1),gold);
        b.bar(u(1),v(1),.092,.077,ochre,false);
        if((a[0]>=4||c[0]<=-4)&&Math.abs(a[0])<6.6&&Math.abs(c[0])<6.8) {
          b.bar(lift(u(1),.5),lift(v(1),.5),.12,.08,redLight);
          for(const t of (c[0]-a[0]>1?[0,.5,1]:[0,1])) {
            const p=lerp(u(1),v(1),t);
            b.bar(p,lift(p,.6),.086,.089,red,false);
          }
        }
      }
    }
    for(const a of [hull[0],hull.at(-1)]) b.quad(edge(a,-1,0),edge(a,1,0),edge(a,1,1),edge(a,-1,1),timber);
    // Passengers' cabin: vermilion frames, woven blinds, hanging silk lanterns.
    for(const s of [-1,1]) {
      const z=s*1.29;
      b.bar([-4,.99,z],[4,.99,z],.15,.56,red);
      b.bar([-4,1.29,z],[4,1.29,z],.19,.10,ochre);
      b.bar([-4,2.77,z],[4,2.77,z],.18,.26,red);
      b.bar([-4,2.63,z],[4,2.63,z],.21,.07,gold);
      b.bar([s*4,2.77,-1.32],[s*4,2.77,1.32],.18,.26,red);
      for(let k=-4;k<=4;k+=2) {
        b.bar([k,.73,z],[k,2.98,z],.16,.17,red,false);
        if(k<4) {
          // Rolled bamboo blinds leave an open band through the cabin.
          const bottom=k===-4?1.59:k===2?1.93:2.32;
          b.quad([k,bottom,z*.93],[k+2,bottom,z*.93],[k+2,2.72,z*.93],[k,2.72,z*.93],k===-4?0xa57949:0xb99562);
          for(const h of [bottom,2.61])b.bar([k,h,z*.93],[k+2,h,z*.93],.061,.063,beam,false);
          b.bar([k+.26,bottom,z*.957],[k+.26,2.67,z*.957],.045,.06,0x795437,false);
          b.bar([k+1,1.27,z],[k+1,2.69,z],.097,.078,timber,false);
        }
      }
      for(const x of [-4.14,4.14]) {
        lantern(b,x,2.426,1.51*s,.847,2.988);
      }
    }
    // Tie beams, braces and the underside of the roof.
    for(const x of [-4,-2,0,2,4]){
      b.bar([x,2.85,-1.32],[x,2.85,1.32],.15,.16,timber,false);
      b.bar([x,2.9,0],[x,3.57,0],.14,.14,ochre,false);
      for(const s of [-1,1]){
        b.bar([x,2.32,s*1.27],[x,2.827,s*.79],.12,.096,0x73372a,false);
        b.bar([x,2.875,s*1.54],[x,3.442,0],.094,.102,timber,false);
      }
    }
    for(const s of [-1,1]){
      b.bar([-4.13,3.097,s*.74],[4.13,3.097,s*.74],.124,.12,0xa55d38,false);
      const t=2.02*s;
      // A narrow aisle on each side, two tables and four matching benches.
      const board=(x,y,w,d,c)=>b.bar([x-w*.5,y,0],[x+w*.5,y,0],d,.094,c);
      board(t,1.55,1.02,1.39,0x744026);
      board(t,1.606,.957,1.322,0xbf8952);
      for(const a of [-1,1]){
        const u=t+.898*a;
        board(u,1.199,.357,1.345,0x9b5938);
        board(u+.155*a,1.573,.076,1.357,0x854129);
        for(const c of [-1,1]){
          const leg=(X,top)=>b.bar([X,.745,.537*c],[X,top,.537*c],.103,.097,0x653621,false);
          leg(t+.386*a,1.526);
          leg(u+.11*a,1.598);leg(u-.11*a,1.168);
        }
      }
      b.lathe(8,[[1.655,.203,0x603a2b],[1.69,.215,0x724735],[1.702,.192,0x825038]],t,0);
      b.lathe(9,[[1.702,.086,0x81a197],[1.784,.11,0xabc2ae],[1.833,.074,0x608d84],[1.86,.066,0x94b6ab],[1.886,.027]],t,0);
      for(const a of [-1,1])b.lathe(7,[[1.655,.056,0xbfcec1],[1.739,.069,0x4d372b],[1.742,.056,0x563523]],t+a*.236,.132*a);
    }
    const roof=(x,z)=>[x,2.99+.73*(1-abs(z))**1.6+.38*(abs(x)/4.6)**7,z*1.82];
    const length=[-4.6,-3.86,-2.5,0,2.5,3.86,4.6];
    for(let i=1;i<length.length;i++) {
      const u=length[i-1],v=length[i];
      b.bar(roof(u,0),roof(v,0),.16,.16,ochre,false);
      for(const s of [-1,1]) {
        b.bar(roof(u,s),roof(v,s),.13,.15,gold,false);
        for(let j=0;j<3;j++) {
          const a=s*j/3,c=s*(j+1)/3;
          b.quad(roof(u,a),roof(u,c),roof(v,c),roof(v,a),[0x3b5b5b,0x48746d,0x538778][j],true);
        }
      }
    }
    for(const x of [-4.6,4.6]) {
      for(const s of [-1,1]) {
        for(let j=0;j<3;j++) {
          const a=s*j/3,c=s*(j+1)/3;
          b.bar(roof(x,a),roof(x,c),.11,.15,redLight,false);
          b.tri([x,3.02,0],roof(x,a),roof(x,c),timber);
        }
      }
    }
  });
}
