import * as T from '../vendor/three.module.min.js';

// 判断地名标记有没有被建筑、山或树挡住。画面画完以后，在标记的位置补画几个看不见的小点，
// 用显卡的遮挡查询问“这个点画得出来吗”，隔一两帧再取答案，不会拖慢画面。
// watch 给出要查的点：[{id, at:Vector3, points:[[右,下],…]}]，单位是屏幕像素；done(id → 每个点是否看得见)。
export function sightlines(renderer,done,still){
  const gl=renderer.getContext(),scene=new T.Scene(),pool=[];
  scene.matrixWorldAutoUpdate=false;
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute([0,0,0],3));
  const material=new T.ShaderMaterial({
    uniforms:{at:{value:new T.Vector3()},off:{value:new T.Vector2()},size:{value:2}},
    vertexShader:`uniform vec3 at;uniform vec2 off;uniform float size;
    void main(){gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);gl_Position.xy+=off*gl_Position.w;gl_PointSize=size;}`,
    fragmentShader:'void main(){gl_FragColor=vec4(1.);}',
    colorWrite:false,depthWrite:false,transparent:true
  });
  function probe(i){
    if(pool[i])return pool[i];
    const m=new T.Points(geometry,material),p=pool[i]={m,query:gl.createQuery(),at:null,x:0,y:0};
    m.frustumCulled=false;
    m.onBeforeRender=()=>{
      const u=material.uniforms;
      u.at.value.copy(p.at);u.off.value.set(p.x,p.y);material.uniformsNeedUpdate=true;
      gl.beginQuery(gl.ANY_SAMPLES_PASSED,p.query);
    };
    m.onAfterRender=()=>gl.endQuery(gl.ANY_SAMPLES_PASSED);
    scene.add(m);return p;
  }
  let list=[],asked=null,count=0,stale=true,last=0,frames=0;
  function look(camera,moved){
    if(moved)stale=true;
    if(asked){
      if(++frames<2||!gl.getQueryParameter(pool[count-1].query,gl.QUERY_RESULT_AVAILABLE))return still;
      const seen=new Map();let i=0;
      for(const {id,points} of asked)seen.set(id,points.map(()=>!!gl.getQueryParameter(pool[i++].query,gl.QUERY_RESULT)));
      asked=null;done(seen);
    }
    const now=performance.now();
    if(!list.length||!stale||now-last<120)return still&&stale&&!!list.length;
    last=now;stale=false;frames=0;count=0;asked=list;
    const w=renderer.domElement.clientWidth,h=renderer.domElement.clientHeight;
    material.uniforms.size.value=Math.max(1,2*renderer.getPixelRatio());
    for(const {at,points} of list)for(const [x,y] of points){
      const p=probe(count++);p.at=at;p.x=2*x/w;p.y=-2*y/h;
    }
    pool.forEach((p,i)=>p.m.visible=i<count);
    renderer.autoClear=false;renderer.render(scene,camera);renderer.autoClear=true;
    return still;
  }
  return {look,watch(l){if(l.length!==list.length||l.some((o,i)=>o.id!==list[i].id))stale=true;list=l}};
}
