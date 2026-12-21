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
export const output=`
  gl_FragColor=sRGBTransferEOTF(vec4(clamp(col,0.,1.),1.));
  #include <colorspace_fragment>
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
  const water=new T.Mesh(g,new T.ShaderMaterial({
    uniforms:{...U,reflectMap:uniform(target.texture),reflectMatrix:uniform(matrix)},
    vertexShader:`varying vec3 world;
    void main(){world=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader: base+`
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
      // Subsurface colour only, so waves, branch reflections and ripples
      // pass over the fish. The ellipses fit inside Huagang's mapped pool.
      vec2 pond=zone-vec2(-742.8,1164.3);
      if(dist<280.&&dot(pond,pond)<145.){
        vec2 p=mat2(.916,.401,-.401,.916)*pond+.12*vec2(n2,rip);
        for(int i=0;i<24;i++){
          float f=float(i),k=fract(.618*f),speed=(.16+.064*k)*(1.-.59*winter);
          float a=f*1.58+speed*time*(i<17?1.:-1.)+.11*sin(time*.7+f);
          vec2 e=vec2(8.68,5.86)*(.28+.72*k);
          vec2 q=p-e*vec2(cos(a),sin(a));
          if(dot(q,q)>2.4)continue;
          vec2 dir=normalize(e*vec2(-sin(a),cos(a)))*(i<17?1.:-1.);
          vec2 uv=vec2(dot(dir,q),dot(vec2(-dir.y,dir.x),q))/(.91+.4*fract(f*.3827));
          float x=uv.x,y=abs(uv.y+.2*max(0.,-x)*sin(time*5.+f+x*4.5));
          float body=length(vec2(x-.07,y*(2.37-x)));
          float fin=abs(y+.67*(x+.57))+.14*abs(x+1.);
          float mask=(1.-smoothstep(.56,.67,body))+.81*(1.-smoothstep(.067,.14,fin))*(smoothstep(-1.11,-.95,x)-smoothstep(-.69,-.47,x));
          vec3 dye=mix(vec3(.97,.115,.048),vec3(1.,.49,.083),k*k);
          dye+=vec3(.08,.33,.27)*(1.-smoothstep(.0,.078,y))*smoothstep(-.7,.2,x);
          bottom=mix(bottom,dye,min(.94,mask)*(.96-.135*k));
        }
      }
      vec3 col=mix(bottom,refl,fresnel);
      col+=.022*(n2-.5)+(.028*close)*sin(2.4*length(eye)+rip*5.+time);
      vec3 reflected=reflect(ray,vec3(0,1,0));
      float power=pow(max(0.,dot(reflected,sun)),38.);
      float spark=noise(vec2(dot(zone,across)*.4,dot(zone,normalize(ray.xz))*2.9+time));
      float glitter=smoothstep(.48,.75,rip*.73+spark*.36)*(.23+.56*close);
      col+=lightC*(power*(.13+glitter*3.)+glitter*.38);
      col+=vec3(.12,.14,.12)*smoothstep(.49,.5,side);
      col=mix(col,mist,clamp(1.-exp(-dist*far*.000245),0.,.86));
      if(outer)col=mix(col,mist,boundary(zone));
      `+output+`}`
  }));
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
