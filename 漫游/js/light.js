import * as T from '../vendor/three.module.min.js';

// Colours are picked in display space. Shaders convert to linear at the render boundary.
export const schemes=[
  // sky, horizon, atmospheric perspective, water, near mountains, distant ridge, meadow, sunlight
  ['8ec9de','fdeee8','dbe8e6','52a3ac','6c9560','4f8886','b7cd8c','ffe6c4'],
  ['6bb5dc','f6f9ef','cfe5ea','3a959e','47805c','3c7376','8db565','fff3cc'],
  ['73a5c3','ffe0b8','f0d8bd','387d86','a47435','605d51','cda362','ffbd73'],
  ['83aaca','fff5eb','d4e1ec','467994','b5ccda','738da8','f4f6f9','ffe9c0']
];
export function rgb(hex){return new T.Vector3(...hex.match(/../g).map(n=>parseInt(n,16)/255))}
export const uniform=x=>({value:x});
export const U={time:uniform(0), winter:uniform(0), summer:uniform(0),autumn:uniform(0),spring:uniform(1), shore:uniform(null),region:uniform(null),
  far:uniform(1), sun:uniform(new T.Vector3(-.83,.105,-.64).normalize()),...Object.fromEntries(['skyC','horizon','mist','aqua','nearHill','farHill','grass','lightC'].map(k=>[k,uniform(new T.Vector3())]))};
export function colours(weights){
  ['skyC','horizon','mist','aqua','nearHill','farHill','grass','lightC'].forEach((key,i)=>{
    let v=U[key].value;v.setScalar(0);
    weights.forEach((w,s)=>v.addScaledVector(rgb(schemes[s][i]),w));
  });
  ['spring','summer','autumn','winter'].forEach((key,i)=>U[key].value=weights[i]);
}
export const base=`
  uniform vec3 skyC,horizon,mist,aqua,nearHill,farHill,grass,lightC,sun;
  uniform float time,winter,summer,spring,autumn,far;
  uniform sampler2D shore,region;
  vec2 outerUV(vec2 p){return ((p+vec2(8160.,3936.))/6.+.5)/vec2(2688.,2432.);}
  float boundary(vec2 p){
    vec2 a=smoothstep(vec2(6600.,7670.),vec2(7880.,9340.),abs(p));
    return max(max(a.x,a.y),smoothstep(2980.,3900.,-p.y));
  }
  vec2 atlas(vec2 p){return vec2((p.x+3372.)/6144.,(p.y+3072.)/6144.);}
  float hash(vec2 p){
    vec3 p3=fract(vec3(p.xyx)*.1031);
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  float fbm(vec2 p){
    mat2 rot=mat2(1.6,1.2,-1.2,1.6);
    return noise(p)*.53+noise(rot*p)*.26+noise(rot*rot*p)*.14+noise(rot*rot*rot*p)*.07;
  }
  vec3 haze(vec3 col,vec3 world){
    float d=length(cameraPosition-world)*far;
    float h=clamp(world.y/520.,0.,1.);
    float a=1.-exp(-max(0.,d-38.)*(.00065-.00012*h));
    vec3 aerial=mix(mist,vec3(.42,.63,.69),(.54+.13*summer-.16*autumn)*smoothstep(100.,1300.,d)*(1.-smoothstep(1700.,5400.,d)));
    return mix(col,aerial,a);
  }
`;
// Same slope light, soil and litter under the temple as on the DEM.
export const hillside=`
      float softness=fbm(world.xz*.008);
      float rough=fbm(world.xz*.097);
      float light=dot(normalize(norm),normalize(vec3(-.7,.77,.42)));
      vec3 turf=mix(grass,nearHill,softness*.64);
      vec3 mountain=mix(nearHill,farHill,smoothstep(14.,300.,world.y)*.6+softness*.42);
      vec3 col=mix(turf,mountain,smoothstep(1.,47.,world.y));
      col*=.66+.48*light+(rough-.5)*.3+softness*.15;
      float close=1.-smoothstep(310.,1120.,d);
      float meadow=smoothstep(7.,49.,world.y)*close;
      // Warm patches of loam, flecks of gravel and fallen leaves, in metres.
      if(close>0.){
        vec2 p=world.xz;
        float clump=noise(p*.38+rough*2.5);
        float grain=noise(p*2.3)*.6+noise(p*5.3)*.4;
        vec3 soil=mix(vec3(.47,.392,.285),vec3(.72,.63,.418),clump);
        vec3 herbs=mix(vec3(.385,.50,.244),vec3(.65,.722,.367),rough);
        herbs+=autumn*vec3(.186,-.08,-.065)-summer*vec3(.119,.07,.032);
        float bareSoil=smoothstep(.465,.759,.33*softness+.37*rough+.3*clump);
        vec3 mat=mix(herbs,soil,bareSoil);
        mat=mix(mat,vec3(.744,.685,.57),smoothstep(.746,.901,grain)*.69);
        mat+=.144*(grain-.5)+.13*(clump-.5);
        col=mix(col,mat*(.68+.40*light),(.15*close+.57*meadow)*(1.-winter));
      }
`;
export const output=`
  gl_FragColor=sRGBTransferEOTF(vec4(clamp(col,0.,1.),1.));
  #include <colorspace_fragment>
`;
// Positions in metres, in the long and short axes of the Huagang pond.
// Motion and collision solving run only while a viewer is near the pond.
function shoal(){
  const {sin,cos,hypot,min,max}=Math;
  const layout=[
    [-6.8,-1.15,0],[-5.42,-2.93,0],[-4.09,-1.52,0],[-6.7,1,0],
    [-3,2.36,1],[-1.23,3.65,1],[-3.88,3.93,1],[-.82,1.86,1],
    [1.62,-1.37,2],[3.63,-.82,2],[3.06,-3.18,2],[5.27,-2.46,2],
    [4.7,2.72,3],[6.97,1.61,3],[2.77,3.27,3],
    [-.66,-3.92,4],[-2.03,-.43,5],[7.35,-1.03,6],[.56,.2,7]
  ];
  const fish=layout.map(([x,y,g],i)=>({
    x,y,g,r:[.94,.67,.811,.57][(i*7+Math.floor(i/5))%4],a:[.41,-.12,2.85,-2.14,1.7,-1.82,2.26,-.9][g]+.28*sin(8*i),
    seed:2.39*i+.04*i*i,bend:0,phase:3*i,pose:new T.Vector4(),motion:new T.Vector4()
  }));
  let age=0,last;
  function step(dt,winter){
    age+=dt;
    for(const f of fish){
      const {x,y,seed,g}=f;
      let a=1.62*g+.42*age*(g%2?1:-1)+.88*sin(.77*age+g)+.46*cos(seed+age);
      let dx=cos(a),dy=sin(a);
      const u=x/8.52,v=y/5.36,d=hypot(u,v),wall=9*max(0,d-.69);
      dx-=wall*u;dy-=wall*v*1.65;
      for(const h of fish)if(h!==f){
        const X=h.x-x,Y=h.y-y,dist=hypot(X,Y);
        const close=dist-f.r-h.r;
        const steer=(g===h.g?.05*max(0,dist-3):0)-max(0,1.09-close)*1.68/dist;
        dx+=X*steer;dy+=Y*steer;
        if(g===h.g&&dist<5){dx+=.72*cos(h.a);dy+=.72*sin(h.a)}
      }
      const turn=Math.atan2(dy,dx)-f.a;
      const w=Math.atan2(sin(turn),cos(turn));
      const cruise=.53+.52*sin(age*.71+seed)+.14*sin(age*1.31-seed);
      const speed=(.57+.29*cos(seed))*min(1,max(0,1.36*cruise));
      const rate=min(1.34,max(-1.34,1.45*w))*(.19+.91*speed);
      f.bend+=(rate-f.bend)*min(1,dt*4);
      f.a+=rate*dt;
      f.phase+=dt*(1.08+4.66*speed+Math.abs(f.bend));
      f.oldX=x;f.oldY=y;
      f.x+=dt*speed*cos(f.a);f.y+=dt*speed*sin(f.a);
    }
    // Each envelope encloses even the outer tips of the moving fins.
    // Keep an extra gap and reject a substep if projection fails to converge.
    for(let pass=0;pass<16;pass++){
      let settled=true;
      for(let i=0;i<fish.length;i++){
        const f=fish[i],d=hypot(f.x/8.55,f.y/5.36);
        if(d>1){f.x/=d;f.y/=d;settled=false}
        for(let j=0;j<i;j++){
          const h=fish[j],u=f.x-h.x,v=f.y-h.y,sep=f.r+h.r+.18;
          const sq=u*u+v*v;
          if(sq>=sep*sep)continue;
          const push=.5*((sep+.002)/Math.sqrt(sq)-1);
          f.x+=push*u;f.y+=push*v;h.x-=push*u;h.y-=push*v;settled=false;
        }
      }
      if(settled)break;
      if(pass===15)for(const f of fish){f.x=f.oldX;f.y=f.oldY}
    }
    for(const f of fish){
      const depth=.245+.211*sin(f.seed+age*.38);
      f.pose.set(f.x,f.y,f.r*cos(f.a),f.r*sin(f.a));
      f.motion.set(f.phase,f.bend,depth+(.74-depth)*winter,((age+7.72*f.seed)%19)/1.67);
    }
  }
  step(0,0);
  return {
    poses:uniform(fish.map(f=>f.pose)),motions:uniform(fish.map(f=>f.motion)),
    swim(t,w){
      const dt=min(.12,max(0,t-(last??t)))*(1-.68*w);
      last=t;
      const sub=max(1,Math.ceil(dt/.034));
      for(let n=0;n<sub;n++)step(dt/sub,w);
    }
  };
}
const carp=`
  uniform vec4 poses[19],motions[19];
  float lens(vec2 p,vec2 radii,float angle,float aa){
    float c=cos(angle),s=sin(angle);
    return 1.-smoothstep(1.-aa,1.+aa,length(mat2(c,-s,s,c)*p/radii));
  }
  vec3 pondColour(vec3 pool,vec2 p,float pixel){
    for(int i=0;i<19;i++){
      vec4 pose=poses[i],m=motions[i];
      vec2 delta=p-pose.xy;
      if(dot(delta,delta)>2.65)continue;
      float r=length(pose.zw),f=float(i);
      vec2 dir=pose.zw/r;
      vec2 q=vec2(dot(delta,dir),dot(delta,vec2(-dir.y,dir.x)))/r;
      float x=q.x,t=clamp(.61-x,0.,1.58);
      float y=q.y-.081*t*t*sin(m.x-3.48*t)-.154*m.y*t*(t-.71);
      float z=abs(y),aa=clamp(pixel/r*.61,.009,.084);
      float depth=m.z;
      float shadow=lens(vec2(x+.045,y)+vec2(dir.x-dir.y,dir.x+dir.y)*(.129-.08*depth),vec2(.806,.265),0.,.62);
      pool*=1.-(.156+.082*depth)*shadow;
      if(m.w<1.){
        float ring=abs(length(delta-.43*pose.zw)-(.19+.81*m.w));
        pool+=.125*(1.-smoothstep(.004,.044+pixel,ring))*(1.-m.w)*smoothstep(0.,.25,m.w);
      }
      if(dot(q,q)>=1.)continue;
      // Deep rounded shoulder, narrow caudal peduncle, a single scalloped fan.
      float width=.05+.196*smoothstep(-.511,.281,x);
      width*=sqrt(max(0.,1.-pow(max(0.,(x-.36)*2.339),2.)));
      float body=(1.-smoothstep(width-aa,width+aa,z))*smoothstep(-.584,-.479,x)*(1.-smoothstep(.763,.793,x));
      float tail=clamp((-x-.428)/.449,0.,1.);
      float span=.031+tail*(.228+.021*sin(m.x-4.));
      float end=-.854-.03*smoothstep(.02,.189,z)+.015*cos(19.*y);
      float fan=(1.-smoothstep(span-aa,span+aa,z))*smoothstep(end-aa,end+aa,x)*(1.-smoothstep(-.49,-.39,x));
      float fin=lens(vec2(x-.17,z-.26),vec2(.209,.085),-.64+.13*sin(m.x),aa*8.);
      fin+=.75*lens(vec2(x+.235,z-.15),vec2(.112,.055),-.67,aa*9.);
      vec3 red=vec3(.942+.045*cos(13.*f),.118+.072*sin(f*4.3),.048);
      vec3 cream=vec3(1.,.952,.831),gold=vec3(1.,.557+.128*sin(f),.09);
      float kind=mod(f,8.);
      vec3 primary=kind==2.||kind==5.?gold:red;
      vec2 skin=vec2(x,y);
      float dye=noise(skin*vec2(4.,5.)+f*12.92)*.82+noise(skin*10.3-f)*.18;
      float patchiness=smoothstep(.406,.47,dye);
      vec3 dyeCol=primary;
      if(kind==0.||kind==4.)dyeCol=mix(cream,red,patchiness);
      if(kind==3.||kind==6.)dyeCol=mix(cream,red,max(lens(skin-vec2(.512,.012),vec2(.159,.15),.23,.11),smoothstep(.55,.63,dye)));
      if(kind==7.)dyeCol=mix(cream,vec3(.155,.183,.192),smoothstep(.42,.52,dye));
      if(kind==7.||kind==4.)dyeCol=mix(dyeCol,red,lens(skin-vec2(.52,-.059),vec2(.154,.12),-.48,.2));
      // Soft fin rays, flanks and a translucent dorsal crest follow the spine.
      vec3 membrane=mix(cream,primary,.62+.175*cos(19.*atan(y,max(.05,-x-.36))));
      vec3 ink=mix(pool,membrane,min(.872,.823*fan+.704*fin));
      float arched=z/max(.051,width);
      dyeCol*=1.015-.27*arched*arched+.066*y+.035*noise(skin*37.);
      dyeCol+=.096*lens(vec2(x-.44,y+.085),vec2(.225,.067),.1,.28);
      float eye=length(vec2(x-.565,z-.176));
      dyeCol=mix(dyeCol,vec3(.13,.088,.065),1.-smoothstep(.02,.029+aa,eye));
      float dorsal=lens(vec2(x+.083,y-.022-.029*sin(8.*x+m.x*.46)),vec2(.285,.039),.08,aa*9.);
      dyeCol=mix(dyeCol,mix(cream,primary,.66),.575*dorsal);
      pool=mix(pool,mix(ink,dyeCol,body),.966-.45*depth);
    }
    return pool;
  }
`;

export function atmosphere(scene,renderer,bands){
  let skydome=new T.Mesh(new T.SphereGeometry(18300,32,18),new T.ShaderMaterial({
    uniforms:U,depthWrite:false,side:T.BackSide,
    vertexShader:`varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }`,
    fragmentShader:base+`
    varying vec3 ray;
    void main(){
      vec3 v=normalize(ray);
      float elev=max(v.y,0.);
      float radius=length(v-sun);
      float warmth=exp(-3.*radius);
      vec3 col=mix(horizon,skyC,1.-exp(-elev*5.6));
      vec2 p=(v.xz/(elev+.055))*vec2(1.2,2.8);
      p+=vec2(time*.002,0.);
      float cloud=fbm(p+fbm(p*.7)*2.);
      float wisps=fbm(p*vec2(1.1,3.5));
      col=mix(col,vec3(1.,.99,.955),smoothstep(.45,.81,cloud*.76+wisps*.24)*.78*smoothstep(.01,.29,elev));
      col=mix(col,lightC,warmth*.65);
      col+=vec3(.19,.14,.11)*exp(-radius*10.);
      col=mix(col,vec3(1.,.99,.88),1.-smoothstep(.026,.028,radius));
      col=mix(mist,col,smoothstep(mix(-.09,0.,smoothstep(2800.,5800.,length(cameraPosition.xz))),.085,v.y));
      `+output+`}`
  }));skydome.frustumCulled=false;skydome.renderOrder=12;scene.add(skydome);

  const target=new T.WebGLRenderTarget(768,512,{type:T.UnsignedByteType,colorSpace:T.SRGBColorSpace});
  const mirror=new T.PerspectiveCamera(), matrix=new T.Matrix4();
  // Each band covers a horizontal run of water cells with a 96 m guard.
  // Retain one shared reflection, lighting model and draw call.
  const g=new T.BufferGeometry(),vertices=[];
  for(const [x,z,u,v] of bands)vertices.push(x,0,z,x,0,v,u,0,z,u,0,z,x,0,v,u,0,v);
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  const group=shoal();
  const water=new T.Mesh(g,new T.ShaderMaterial({
    uniforms:{...U,poses:group.poses,motions:group.motions,reflectMap:uniform(target.texture),reflectMatrix:uniform(matrix)},
    vertexShader:`varying vec3 world;
    void main(){world=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader: base+carp+`
    varying vec3 world;
    uniform sampler2D reflectMap;
    uniform mat4 reflectMatrix;
    void main(){
      vec3 eye=world-cameraPosition;
      vec3 ray=normalize(eye);
      float dist=length(eye);
      float close=1.-smoothstep(60.,1400.,dist);
      vec2 drift=vec2(time*.29,-time*.52);
      vec2 across=normalize(vec2(-ray.z,ray.x)+.00001);
      vec2 zone=world.xz;
      vec2 t=vec2(dot(zone,across),dot(zone,ray.xz));
      // Two wind systems. Filter short waves as the camera climbs.
      float broad=fbm(zone*.008+drift*.026);
      vec2 wind=zone*vec2(.094,.29)+drift*.6;
      float n1=noise(wind)+noise(wind*2.13-drift*1.3)*.48;
      float n2=noise(zone*vec2(.37,.7)+drift*1.7);
      float rip=(n1-.74)*.7+(n2-.5)*(.26+.39*close);
      vec4 proj=reflectMatrix*vec4(world,1.);
      vec2 uv=proj.xy/proj.w*.5+.5;
      vec2 perturb=vec2(n2-.5,rip)*vec2(.004,.022)*(.58+close);
      vec3 refl=sRGBTransferOETF(texture2D(reflectMap,clamp(uv+perturb,.002,.998))).rgb;
      float ndv=clamp(-ray.y+.048*rip,0.,1.);
      float fresnel=.13+.72*pow(1.-ndv,3.8);
      vec2 atlasUV=atlas(zone);
      bool outer=any(lessThan(atlasUV,vec2(0.)))||any(greaterThan(atlasUV,vec2(1.)));
      float side=outer?texture2D(region,outerUV(zone)).g:texture2D(shore,atlasUV).g;
      float shoreT=smoothstep(.29,.505,side);
      vec3 bottom=mix(aqua*.75,aqua+vec3(.18,.15,.105),broad*.92+shoreT*.35);
      bottom+=vec3(.045,.056,.042)*(n1-.5)+rip*.063;
      bottom*=1.-smoothstep(.46,.51,side)*.23;
      if(outer)bottom=mix(bottom,vec3(.42,.57,.51)+.08*broad+winter*.13,.36);
      vec2 pond=zone-vec2(-742.8,1164.3);
      float footprint=max(length(dFdx(pond)),length(dFdy(pond)));
      if(dist<277.&&dot(pond,pond)<137.){
        vec2 p=mat2(.916,.401,-.401,.916)*pond+.068*vec2(n2-.5,rip);
        bottom=pondColour(bottom,p,footprint);
      }
      vec3 col=mix(bottom,refl,fresnel);
      col+=.022*(n2-.5)+(.028*close)*sin(2.4*length(eye)+rip*5.+time);
      vec3 reflected=reflect(ray,vec3(0,1,0));
      float power=pow(max(0.,dot(reflected,sun)),38.);
      float spark=noise(vec2(dot(zone,across)*.4,dot(zone,normalize(ray.xz))*2.9+time));
      float glitter=smoothstep(.48,.75,rip*.73+spark*.36)*(.23+.56*close);
      glitter*=mix(.14,1.,smoothstep(10.,17.,length(pond)));
      col+=lightC*(power*(.13+glitter*3.)+glitter*.38);
      col+=vec3(.12,.14,.12)*smoothstep(.49,.5,side);
      col=mix(col,mist,clamp(1.-exp(-dist*far*.000245),0.,.86));
      if(outer)col=mix(col,mist,boundary(zone));
      `+output+`}`
  }));
  water.onBeforeRender=(_r,_s,c)=>{
    const a=c.position;
    if(Math.hypot(a.x+742.8,a.z-1164.3,a.y)<295)group.swim(U.time.value,U.winter.value);
  };
  water.renderOrder=1;scene.add(water);
  mirror.layers.enable(1);
  const hidden=[];
  const direction=new T.Vector3(),focus=new T.Vector3();
  // Reflected water occupies only the part of the mirror above its horizon.
  // Allow headroom for the displacement of the sampled wave coordinates.
  target.scissorTest=true;
  function reflect(camera){
    mirror.position.copy(camera.position);mirror.position.y*=-1;
    camera.getWorldDirection(direction);direction.y*=-1;
    mirror.lookAt(focus.copy(mirror.position).add(direction));mirror.updateMatrixWorld();
    mirror.projectionMatrix.copy(camera.projectionMatrix);mirror.projectionMatrix.elements[9]*=-1; // 画面上移时倒影要反向
    matrix.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    const slope=direction.y/Math.max(.001,Math.hypot(direction.x,direction.z));
    const pixel=Math.max(0,Math.floor(target.height*(.451-.5*slope*camera.projectionMatrix.elements[5]+.5*camera.projectionMatrix.elements[9])));
    target.scissor.set(0,pixel,target.width,target.height-pixel);
    // Keep silhouettes, bank woodland and skyline. The mirror has its own
    // coarse terrain layer, and never submits window grids or ground cover.
    for(const o of scene.children){
      if(!o.visible||o.isLight||o===skydome||o.userData.reflect||o.name==='吴山 · 城隍阁')continue;
      hidden.push(o);o.visible=false;
    }
    const previous=renderer.getRenderTarget();
    try{renderer.setRenderTarget(target);renderer.render(scene,mirror)}
    finally{renderer.setRenderTarget(previous);for(const o of hidden)o.visible=true;hidden.length=0}
  }
  return {reflect,resize(w,h){const s=Math.min(1,832/w,624/h);target.setSize(Math.round(w*s),Math.round(h*s))}};
}
