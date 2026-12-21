// Four small gardens. Ground plans follow the supplied points and shore.
// Orthogonal local coordinates: +z is the main entry, x the ridge line.
import {stoneLOD,pavilion} from './architecture.js';
const {sin,cos,PI,hypot}=Math;
const fill=0x938e80,stone=0xb9b8ac,pale=0xdad6c4,dark=0x62655e,wood=0x843f2c,
      beam=0x533227,gilt=0xc09657,tile=0x354b50;
const noise=i=>.5+.5*sin(i*312.7+cos(i*29)*21);
const turn=(x,z,r)=>[x*cos(r)+z*sin(r),z*cos(r)-x*sin(r)];
const willowYaw=-1.92,fishYaw=.49;
// Rejoin the stone path at the west shoulder of the fishpond.
const fishPath=[[0,6.62],[0,10.6],...[[1,16],[-9,19],[-19,16],[-28,9],[-29,-3],[-26,-9]].map(([u,v])=>turn(u,v,-fishYaw))];
const cap=(b,x,z,w,d,y,h,c,exposed=true)=>{
  b.bar([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],d,h,c);
  if(exposed)b.quad([x-w/2,y+.009,z-d/2],[x-w/2,y+.009,z+d/2],
    [x+w/2,y+.009,z+d/2],[x+w/2,y+.009,z-d/2],c,true);
};
function steps(b,from,top,low,count,width,depth,sign=1){
  for(let j=0;j<count;j++){
    const z=from+(j+.5)*depth,y=top-(j+1)*(top-low)/count;
    cap(b,0,z*sign,width,depth+.006,y,y-1.28,j%2?stone:0xcac6b7);
    for(let s of [-1,1])cap(b,s*(width/2+.15),z*sign,.31,depth+.006,y+.125,y-1.23,fill);
  }
}
// A mitred stone walk with no overlapping deck faces, even at the elbows.
export const bridgePath=[[11.84,0],[22,0],[28,-6],[28,-16],[34,-22],[34,-30],[26,-38],[15,-38]];
function walk(b,path,level,bridge=false,grade=()=>0){
  const nodes=path.map(([x,z],i)=>{
    const n=j=>{
      const [a,c]=path[j],[u,v]=path[j+1],l=hypot(a-u,c-v);
      return [(v-c)/l,(a-u)/l];
    };
    const p=n(Math.max(0,i-1)),q=n(Math.min(path.length-2,i)),d=1+p[0]*q[0]+p[1]*q[1];
    return (w,h=1.87)=>[x+(p[0]+q[0])*w/d,h+grade(z),z+(p[1]+q[1])*w/d];
  });
  const width=bridge?1.65:1.8;
  for(let k=1;k<nodes.length;k++){
    const a=nodes[k-1],c=nodes[k],len=hypot(a(0)[0]-c(0)[0],a(0)[2]-c(0)[2]);
    const at=(t,w,h)=>a(w,h).map((x,i)=>x+t*(c(w,h)[i]-x));
    const bottom=bridge&&k>1&&k<nodes.length-1?1.33:1.08;
    if(k===1||k===nodes.length-1){
      const end=k===1?a:c;
      b.quad(end(-width,bottom),end(width,bottom),end(width),end(-width),fill);
    }
    b.quad(a(-width,bottom),c(-width,bottom),c(width,bottom),a(width,bottom),dark);
    b.quad(a(-width),c(-width),c(width),a(width),fill,true);
    if(level){
      const n=Math.ceil(len/1.26);
      for(let j=0;j<n;j++)for(let s of [-1,1]){
        const x=j/n,z=(j+.985)/n,p=(t,w)=>at(t,s*w,1.888);
        b.quad(p(x,.01),p(z,.01),p(z,width-.25),p(x,width-.25),(j+s+k)%3?stone:0xccc9ba,true);
      }
    }
    for(let s of [-1,1]){
      const w=width*s;
      b.quad(a(w,bottom),a(w),c(w),c(w,bottom),fill);
      b.quad(a(w,1.893),a(w-.24*s,1.893),c(w-.24*s,1.893),c(w,1.893),pale,true);
      if(!bridge)continue;
      const n=Math.ceil(len/2.55),r=w-s*.145;
      const lo=k===1?.55:0,hi=k===nodes.length-1?.73:1;
      b.bar(at(lo,r,2.77),at(hi,r,2.77),.15,.15,wood);
      if(level)b.bar(at(lo,r,2.21),at(hi,r,2.21),.11,.12,beam);
      for(let j=0;j<n+(k===nodes.length-1);j++){
        const [x,,z]=at(lo+(hi-lo)*j/n,r);
        b.lathe(4,[[1.86,.19,fill],[2.09,.19,wood],[2.1,.125,wood],[2.91,.125,gilt],[2.96,.15,wood],[3.04,.04]],x,z);
        if(j%2===0)b.lathe(6,[[-.5,.38,dark],[.42,.36,fill],[1.14,.36,stone],[1.4,.55]],x-.21*s,z);
      }
    }
  }
}
function lotusCourt(b,l,y,s){
  b.lathe(8,[[.8,6.27*s,dark],[1.8,6.27*s,fill],[y-.21,6.11*s,stone],[y-.08,6.3*s,pale,true],[y,6.3*s,stone,true]]);
  for(const sign of [-1,1])steps(b,6.065*s*cos(PI/8),y+.81*s,1.91,9,3.98,.434,sign);
  walk(b,bridgePath.map(([x,z])=>[-z,x]),l,true);
}
function tablet(b,y,s=1){
  cap(b,0,0,1.6*s,.89*s,y+.24*s,.24*s,fill);
  cap(b,0,0,1.37*s,.67*s,y+.54*s,.31*s,stone);
  cap(b,0,0,.96*s,.23*s,y+2.58*s,2.05*s,0x57605c,false);
  cap(b,0,0,1.14*s,.42*s,y+2.72*s,.17*s,fill);
  cap(b,0,0,.96*s,.36*s,y+2.83*s,.12*s,stone);
  for(let sign of [-1,1]){
    for(let t of [-.43,.43])b.bar([t*s,y+.56*s,sign*.12*s],[t*s,y+2.56*s,sign*.12*s],.06*s,.06*s,fill);
  }
}
// Four-column timber hip-and-gable. Huagang has a rounded ridge and stone
// columns. Liulang uses a raised ridge and an open, long-eaved timber frame.
function pavilionCourt(b,l,fish){
  const y=fish?2.95:2.76,x=fish?4.25:3.88,z=fish?2.88:3.12;
  const w=x+2.76,d=z+2.42,h=y+(fish?5.92:5.12);
  const frame=fish?0x6e4031:0x9c4330;
  cap(b,0,0,x*2+3.3,z*2+3.24,1.96,2.14,fill);
  cap(b,0,0,x*2+2.89,z*2+2.84,y-.32,y-2.22,dark);
  cap(b,0,0,x*2+3.02,z*2+2.97,y-.2,.14,stone);
  cap(b,0,0,x*2+3.24,z*2+3.22,y,.21,0xcec9b6);
  steps(b,z+1.6,y,fish?1.92:2.07,5,3.8,.45);
  if(fish)steps(b,z+1.6,y,1.77,5,3.8,.352,-1);
  if(fish)walk(b,fishPath,l,false,v=>-.14*Math.min(1,Math.max(0,(v-4)/6)));
  else walk(b,[[0,6.9],[0,19],[3,28],[3,39]],l,false,v=>.157-.013*(v-7));
  tablet(b,y,fish?1.53:1.26);
  for(let s of [-1,1]){
    for(let t of [-1,1]){
      b.lathe(l?12:6,[[y,.53,dark],[y+.19,.55,fill],[y+.47,.45,stone],
        [y+.61,.33,fish?0x978f82:frame],[h-.62,.26,frame],[h-.21,.36]],s*x,t*z);
      if(l)for(let r of [0,PI/2]){
        const p=(k,u)=>[s*(x+k*sin(r)),h+u,t*(z+k*cos(r))];
        b.bar(p(-.9,-.76),p(.7,-.76),.3,.22,frame);
        b.bar(p(-.29,-.78),p(1,-.24),.24,.25,gilt);
        b.bar(p(-1.27,-.43),p(1.3,-.43),.38,.32,beam);
        b.bar(p(.37,-.21),p(1.72,.18),.23,.2,frame);
      }
    }
    b.bar([-x-.75,h-.37,s*z],[x+.75,h-.37,s*z],.51,.48,frame);
    b.bar([-x-.52,h+.036,s*z],[x+.52,h+.036,s*z],.54,.48,beam);
    b.bar([s*x,h-.38,-z-.69],[s*x,h-.38,z+.69],.48,.43,wood);
    b.bar([s*x,h+.02,-z-.55],[s*x,h+.02,z+.55],.58,.59,beam);
    b.bar([s*x,y+.77,-z],[s*x,y+.77,z],.86,.24,wood);
    b.bar([s*x,y+1.45,-z],[s*x,y+1.45,z],.15,.17,beam);
    for(let j=1;j<6;j++){
      const a=-z+2*z*j/6;
      b.bar([s*x,y,a],[s*x,y+1.45,a],.14,.14,frame);
    }
    if(l){
      const m=fish?16:14;
      b.bar([-x,h-1.24,s*z],[x,h-1.24,s*z],.2,.19,frame);
      for(let j=0;j<m;j++){
        const a=-x+2*x*j/m;
        b.bar([a,h-1.2,s*z],[a+x/m,h-.46,s*z],.09,.09,gilt);
        b.bar([a+x/m,h-.46,s*z],[a+2*x/m,h-1.2,s*z],.09,.09,gilt);
      }
    }
  }
  // Valley lines end at the gable feet. A continuous section sweeps over
  // the rounded front/back roof without a crest on the juanpeng version.
  const rise=fish?3.28:3.68,inner=x-.18;
  for(let s of [-1,1]){
    const point=(u,v,dh=0)=>{
      const span=inner+(w-inner)*Math.min(1,Math.max(0,(v-.49)/.51));
      const tip=Math.abs(u)**4*v**4;
      const curve=fish?(1-v)**2*(1+2*v)*(1-v*v*.76):(1-v)**1.81;
      return [u*span,h+dh+rise*curve+tip*1.23,s*(v*d+.34*tip)];
    };
    const cuts=l?[0,.13,.27,.39,.49,.64,.81,1]:[0,.27,.49,.81,1],n=l?14:6;
    for(let j=1;j<cuts.length;j++){
      const a=cuts[j-1],c=cuts[j];
      for(let i=0;i<n;i++){
        const u=2*i/n-1,v=u+2/n;
        b.quad(point(u,a),point(v,a),point(v,c),point(u,c),[0x34474d,0x42565a,0x405056][(i+j)%3],true);
        b.quad(point(u,a,-.26),point(v,a,-.26),point(v,c,-.26),point(u,c,-.26),beam);
        if(l===2)b.bar(point(u,a),point(u,c),.058,.089,0x54686a,false);
        if(j===cuts.length-1){
          b.quad(point(u,1),point(v,1),point(v,1,-.26),point(u,1,-.26),beam);
          b.bar(point(u,1),point(v,1),.12,.12,gilt);
        }
      }
      for(let t of [-1,1]){
        if(c<=.49){
          b.quad(point(t,a),point(t,c),[t*inner,h+.06,s*c*d],[t*inner,h+.06,s*a*d],0xe8d6b7);
          b.bar(point(t,a),point(t,c),.26,.26,frame);
        }else{
          const side=(v,k,drop=0)=>[t*Math.abs(point(t,v)[0]),point(k,v)[1]-drop,s*k*(v*d+.34*k**4*v**4)];
          for(let i=0;i<5;i++){
            const u=i/5,v=(i+1)/5;
            b.quad(side(a,u),side(a,v),side(c,v),side(c,u),tile,true);
            b.quad(side(a,u,.26),side(a,v,.26),side(c,v,.26),side(c,u,.26),beam);
            if(c===1){
              const edge=k=>[t*w,h-.26+1.23*k**4,s*k*(d+.34*k**4)];
              b.quad(side(1,u),side(1,v),edge(v),edge(u),beam);
              b.bar(side(1,u),side(1,v),.14,.14,gilt);
            }
          }
          b.bar(point(t,a),point(t,c),.29,.26,0x687771);
        }
      }
    }
    if(l){
      const q=(v,k)=>[s*(inner+.065),h+rise*v,k*d];
      b.bar(q(.38,-.38),q(.38,.38),.11,.16,wood);
      for(let i=-2;i<=2;i++){
        const t=i*.11;
        b.bar(q(.38,t),q(.85-Math.abs(t)*1.3,t),.13,.11,frame);
      }
    }
    if(!fish)b.bar([s*(inner-.42),h+rise,0],[s*(inner+.58),h+rise+.36,0],.31,.26,tile);
  }
  if(!fish)b.bar([-inner,h+rise,0],[inner,h+rise,0],.32,.38,tile);
}
export function waterside(scene,geo,name,s,y){
  const [x,z]=geo.pts[name],lotus=name==='曲院风荷',fish=name==='花港观鱼';
  const r=lotus?PI/2:fish?fishYaw:willowYaw;
  const node=stoneLOD(name+' · 亭与园路',(b,l)=>lotus?lotusCourt(b,l,y,s):pavilionCourt(b,l,fish),
    [185,530],[116,368]);
  node.position.set(x,0,z);node.rotation.y=r;node.userData.reflect=true;scene.add(node);
  geo.reserves.push([x,z,12,11]);
  if(lotus){
    const roof=pavilion(false);roof.position.set(x,y,z);roof.scale.setScalar(s);
    roof.rotation.y=r;roof.userData.reflect=true;scene.add(roof);
    for(const [dx,dz] of bridgePath){
      geo.travel.mark(x+dx,z+dz,7,3.3);geo.reserves.push([x+dx,z+dz,4,4]);
    }
  }else if(fish){
    for(const [u,v] of fishPath){
      const [a,c]=turn(u,v,fishYaw);geo.reserves.push([x+a,z+c,6.5,6.5]);
      geo.shadow(x+a,z+c,3.2);
    }
    geo.reserves.push([x-11,z-12,18,15],[x-10,z+24,11,6],[x+4,z+12,5,6]);
  }else{
    geo.reserves.push([x-19,z-6,26,15],[x+4,z+8,22,18]);
    for(let k=0;k<20;k++){
      const v=223+k*11.4;
      for(let u=409;u<493;u+=2)if(geo.field(u,v,0)<24){
        geo.willowRow??=[];geo.willowRow.push([u+5,v]);
        geo.reserves.push([u+5,v,5.7,5.7]);break;
      }
    }
  }
}

function steleHouse(b,l){
  b.lathe(6,[[-4,3.48,fill],[.22,3.48,stone,true],[.22,3.09,fill],[.48,3.07,pale,true]]);
  tablet(b,.48);
  const p=(a,r,y)=>[r*sin(a),y,r*cos(a)];
  for(let j=0;j<6;j++){
    const a=(2*j-1)*PI/6,c=a+PI/3,[x,,z]=p(a,2.21,0);
    b.lathe(8,[[.48,.25,dark],[.68,.23,stone],[.85,.16,fill],[3.98,.15,stone],[4.23,.27]],x,z);
    b.bar(p(a,2.21,4.02),p(c,2.21,4.02),.28,.32,dark);
    b.bar(p(a,2.21,4.08),p(a,2.89,4.57),.24,.18,fill);
    b.bar(p(a,2.44,4.21),p(c,2.44,4.21),.33,.22,fill);
    if(l)for(let i=0;i<6;i++){
      const panel=(t,y)=>p(a,2.21,y).map((k,m)=>k+(p(c,2.21,y)[m]-k)*t);
      b.bar(panel(i/6,3.65),panel((i+1)/6,3.65),.09,.09,fill);
      b.bar(panel(i/6,3.65),panel(i/6,4.03),.07,.08,stone);
    }
    const e=(t,r)=>{
      const h=6.41-2.14*(2*r-r*r)+.53*r**3*(2*t-1)**4;
      return p(a,3.43*r+.09,h).map((v,i)=>v+t*(p(c,3.43*r+.09,h)[i]-v));
    };
    for(let i=0;i<4;i++)for(let k=0;k<4;k++){
      const t=i/4,u=t+.25,r=k/4,q=r+.25;
      b.quad(e(t,r),e(t,q),e(u,q),e(u,r),tile,true);
      if(!i)b.bar(e(t,r),e(t,q),.15,.19,0x67726b);
      if(k===3)b.bar(e(t,q),e(u,q),.12,.15,fill);
    }
  }
  b.lathe(8,[[6.28,.21,stone],[6.51,.2,fill],[6.72,.13,dark],[6.91,.02]]);
}
const summits=[[-2640,2280],[-4400,-760]];
export function gardens(scene,geo){
  const [x,z]=geo.pts.双峰插云,y=geo.ground(x,z);
  const stele=stoneLOD('洪春桥 · 六角碑亭',steleHouse,[164,450],[128,340]);
  stele.position.set(x,y+.15,z);scene.add(stele);
  geo.shadow(x,z,6);geo.travel.mark(x,z,4,y+7.2);geo.reserves.push([x,z,9,9]);
  for(const [cx,cz] of summits){
    const north=cx< -4000,base=geo.ground(cx,cz);
    const rock=stoneLOD((north?'北':'南')+'高峰 · 峰石',(b,l)=>{
      for(let i=0;i<(l?22:11);i++){
        const t=i*.71,j=hypot(i%7,i*.8),a=north?0:.84;
        const [u,v]=turn(j*(north?2.7:7.5)*cos(t),j*(north?6.5:2.7)*sin(t),a);
        const h=geo.surface(cx+u,cz+v)-base,w=9+noise(i)*15;
        b.lathe(6,[[h-28,w*1.5,0x627167],[h+2,w,0x838574],
          [h+6+w*.36,w*.89,0x989b86,true],[h+7+w*.51,w*.32,stone,true]],u,v);
      }
    },[350,970],[222,760]);
    rock.position.set(cx,base,cz);scene.add(rock);geo.travel.mark(cx,cz,100,base+23);
  }
  // Add independent rows only after the old forest's seeds have been consumed.
  geo.plantGardens=(trees,spec)=>{
    const add=(u,v,h,k,r)=>{
      const base=geo.surface(u,v);
      trees.push(u,base-.4,v);spec.push(h,k,k===4?2:0,r);
      geo.travel.mark(u,v,h*.55,base+h*1.15);geo.shadow(u,v,h*.58);
    };
    for(const [u,v] of geo.willowRow)add(u,v,11.7+5*noise(v),4,noise(u*v));
    // Soft clusters set just outside paving. Independent from the forest RNG.
    for(const [site,r,clumps] of [
      ['花港观鱼',fishYaw,[[-9,-1],[10,-1],[-8,4],[-12,8],[9,8]]],
      ['双峰插云',0,[[-4,-4],[4,-4],[-4,2]]],
      ['柳浪闻莺',willowYaw,[[-8,2],[7,1],[-7,7],[8,9],[-5,-8],[6,-8]]],
      ['曲院风荷',PI/2,[[-10,5],[-6,9],[-14,7],[7,10],[10,6],[18,7]]]
    ]){
      const [x,z]=geo.pts[site];
      for(const [a,c] of clumps)for(let k=0;k<12;k++){
        const q=noise(a*20+k),[dx,dz]=turn(a+sin(k*2.4)*2.75*q,c+cos(k*2.4)*1.34*q,r);
        if(site==='双峰插云'&&hypot(dx,dz)<4.4)continue;
        add(x+dx,z+dz,1.1+1.36*noise(a*k+c),6+(k%2),q*.7);
      }
    }
    const [x,z]=geo.pts.柳浪闻莺;
    for(let j=-2;j<=3;j++)for(let s of [-1,1]){
      const r=noise(12*j+s),[u,v]=turn(s*(10.8+2*r),j*10.9+3*r,willowYaw);
      if(geo.field(x+u,z+v,0)<128)add(x+u,z+v,11.6+5.2*r,4,r);
    }
    for(const [cx,cz] of summits)for(let i=0;i<82;i++){
      const a=i*2.4,r=10+Math.sqrt(i)*10,k=noise(i+cx);
      const [u,v]=turn(r*cos(a)*(cx< -4000?.6:1.4),r*sin(a),.65);
      add(cx+u,cz+v,(33+28*k)*(1.17-r*.004),5,k);
    }
  };
}
