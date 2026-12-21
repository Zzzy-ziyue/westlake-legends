import {stoneLOD} from './architecture.js';

const {sin,cos,PI,abs,sqrt}=Math,soil=0x957452,path=0xd7bd8e,bank=0x81875a;
const mix=(a,b,t)=>a+(b-a)*t;

// Eight strips of paths separate the plots. The central planting has two lobes
// formed by opposed semicircles, not an image printed on the ground.
function bagua(b,lod){
  const grain=[0xb1c554,0xe5c95c,0x8dba65,0xacba4b,0xdaba64,0x9ab45c,0xced066,0x86af60];
  const green=[0x698e40,0xd2a846,0x629956,0x8eaa37,0xc99540,0x719242,0xb4bc47,0x508a48];
  for(let i=0;i<8;i++){
    const a=i*PI/4;
    // r measures distance to a corner, t traverses a straight side.
    const p=(r,t,y=0)=>{
      const u=r*.9238795,v=r*.3826834*(2*t-1);
      return [u*sin(a)+v*cos(a),y,u*cos(a)-v*sin(a)];
    };
    const strip=(s,t,u,v,col,snow=false)=>b.quad(p(s,0,u),p(s,1,u),p(t,1,v),p(t,0,v),col,snow);
    strip(19,85,0,0,path,true);
    strip(85,86,0,-.8,bank);strip(86,93,-.8,-.8,0x528988);
    strip(93,94,-.8,0,bank);strip(94,97,0,0,path,true);strip(97,102,0,-1.8,bank,true);
    strip(102,105,-1.8,-5.8,bank);
    for(let k=0;k<3;k++){
      const s=[24,43,64][k],t=[41.5,62.7,82][k],idx=(i+2*k)%8;
      const corners=(r,f,y)=>p(r,mix(1.38/(r*.76537),1-1.38/(r*.76537),f),y);
      b.quad(corners(s,0,.07),corners(s,1,.07),corners(t,1,.07),corners(t,0,.07),green[idx],true);
      if(!lod)continue;
      const n=lod===2?13:6;
      for(let j=0;j<n;j++){
        const l=mix(s,t,j/n),m=mix(s,t,(j+.38)/n),r=mix(s,t,(j+.8)/n);
        const count=lod===2?7:1;
        for(let c=0;c<count;c++){
          const u=c/count,v=(c+1)/count,h=.28+.08*sin(17*c+j*3+i);
          b.quad(corners(l,u,.08),corners(l,v,.08),corners(m,v,h),corners(m,u,h),grain[idx],true);
          b.quad(corners(m,u,h),corners(m,v,h),corners(r,v,.08),corners(r,u,.08),c%3?grain[idx]:green[idx],true);
        }
      }
    }
    if(i%2===0){
      b.bar(p(84,.5,.10),p(95,.5,.10),2.6,.28,path);
      if(lod)for(const side of [-1,1]){
        const end=(r,y)=>p(r,.5+side*1.51/r,y);
        b.bar(end(84,.99),end(95,.99),.12,.14,0x9d825d);
        for(const k of [84,87.5,91,95])b.bar(end(k,0),end(k,1.1),.16,.16,soil);
      }
    }
    if(lod)for(let h=0;h<18;h++){
      const u=(h+.5)/18;
      b.bar(p(86.3,u,-.77),p(86.3,u,-.49+.22*sin(h*1.4)),.19,.14,0x92ac5b,false);
      b.bar(p(92-(h%3),u,-.77),p(92-(h%3),u+.027,-.77),.049,.024,0x85b3a2,false);
    }
  }
  b.lathe(lod?64:24,[[-.1,21,bank],[1.57,19.2,0x869958,true],[1.64,17.9,path,true]]);
  const n=lod?46:16;
  for(let s of [-1,1]){
    const light=0xd1c563,dark=0x3e743e;
    const pt=(j,f)=>{
      const z=17*cos(j*PI/n);
      return [mix(Math.sign(z)*sqrt(Math.max(0,72.25-(abs(z)-8.5)**2)),s*17*sin(j*PI/n),f),1.78,z];
    };
    for(let j=0;j<n;j++)b.quad(pt(j,0),pt(j,1),pt(j+1,1),pt(j+1,0),s>0?dark:light,true);
    b.lathe(lod?24:8,[[1.7,2.9,bank],[1.9,2.75,s>0?dark:light,true]],0,s*8.5);
  }
}

// Evaluate the actual triangle split in the terrain grid. A bilinear sample
// alone can sink a low hedge into the steep crease of a 40 m terrain cell.
function slope(geo,x,z){
  const i=Math.floor(x/40)*40,j=Math.floor(z/40)*40;
  const t=(x-i)/40,u=(z-j)/40;
  const a=geo.ground(i,j),b=geo.ground(i+40,j),c=geo.ground(i,j+40),d=geo.ground(i+40,j+40);
  return t+u<=1?a+(b-a)*t+(c-a)*u:d+(c-d)*(1-t)+(b-d)*(1-u);
}


function tea(b,lod,height,rocks){
  const leaves=[0x68943c,0x799f40,0x8ba844,0x78a34d,0x699846];
  function parcel(cx,cz,rows,length,east,bow,wave){
    const spacing=lod?3.1:6.2,step=[16,7,3.8][lod];
    const count=lod?rows:Math.ceil(rows/2);
    for(let j=0;j<count;j++){
      const v=j/(count-1)-.5;
      const offset=v*spacing*(count-1);
      const span=length*(1-.88*v*v+.034*sin(j*.9));
      const slices=Math.ceil(span/step);
      const at=i=>{
        const t=i/slices-.5,d=offset+bow*(t*t-.10)+wave*sin(5*t+v)+2.1*sin(11*t+.3*v);
        const x=east?cx+span*t:cx+d,z=east?cz+d:cz+span*t;
        const y=height(x,z);
        return (r,h)=>[x+(east?0:r),y+h,z+(east?r:0)];
      };
      let a=at(0);
      for(let i=1;i<=slices;i++){
        const d=at(i),top=leaves[(i+3*j)%5],w=spacing*.49;
        const band=(r,h,s,k,c,snow=false)=>b.quad(a(r,h),a(s,k),d(s,k),d(r,h),c,snow);
        // Benches have a narrow level tread and a visible riser on the low side.
        band(-w,.67,w,.67,lod?0x947748:0x5b843e,true);
        band(-w,-2.7,-w,.67,soil);
        band(w,.67,w,-2.7,0x826a46);
        if(lod){
          const h=1.78+.11*sin(.7*i+j);
          band(-1.16,.64,-1.08,h-.22,0x386837);
          band(1.08,h-.22,1.16,.64,0x416c32);
          if(lod===2){
            band(-1.08,h-.22,-.7,h,0x568238,true);
            band(-.7,h,.7,h,top,true);
            band(.7,h,1.08,h-.22,0x659138,true);
          }else band(-1.08,h-.22,1.08,h-.22,top,true);
        }
        for(const end of [i===1?a:null,i===slices?d:null])if(end){
          b.quad(end(-w,-2),end(w,-2),end(w,.67),end(-w,.67),soil);
          if(lod)b.quad(end(-1.13,.66),end(1.13,.66),end(1.07,1.64),end(-1.07,1.64),0x476f31);
        }
        a=d;
      }
    }
  }
  parcel(-78,-39,27,142,false,53,4);
  parcel(-56,65,18,101,true,-35,6);
  parcel(55,-56,21,137,true,36,4);
  parcel(60,50,24,141,true,-24,5);
  const trail=[[-28,-116],[-25,-74],[-29,-32],[-25,-8],[-13,0],[7,4],[46,-2],[75,0],[111,-1]];
  for(let i=1;i<trail.length;i++){
    const [x,z]=trail[i-1],[u,v]=trail[i],steps=Math.ceil(Math.hypot(x-u,z-v)/3);
    const p=t=>{
      const X=mix(x,u,t),Z=mix(z,v,t);
      return [X,height(X,Z)+.24,Z];
    };
    for(let j=0;j<steps;j++)b.bar(p(j/steps),p((j+1)/steps),2.6,.54,j%5?0xc4aa7d:0xb39c74);
  }
  if(lod)garden(b,lod,height,rocks);
  for(const [x,z,w] of [[-10,-12,13],[9,-11,17],[24,-14,9],[5,14,11]]){
    const y=height(x,z)+.75,r=w*.5;
    const p=(i,h,d)=>[x+i,y+h,z+d];
    const side=z>0?-1:1;
    b.bar(p(-r-.5,-1,4.9*side),p(r+.5,-1,4.9*side),3.75,2.04,0x9a957e);
    b.bar(p(-r-.5,.04,4.9*side),p(r+.5,.04,4.9*side),3.8,.14,0xc6bba3);
    const target=z>0?4:x<0?.6:x>15?1.4:3.7;
    const rise=height(x,target)+.23;
    for(let j=0;j<6;j++){
      const t=j/6,Y=mix(y,rise,t),Z=mix(z+6.45*side,target,t);
      b.bar([x-1.18,Y-.26,Z],[x+1.18,Y-.26,Z],1.05,.61,j%2?0xc1b59a:0xb5aa94);
    }
    b.bar(p(-r,1,0),p(r,1,0),7.6,8,0xf6e8ca);
    b.bar(p(-r,0,0),p(r,0,0),7.74,1.25,0x948974);
    b.bar(p(-r-.85,7,0),p(r+.85,7,0),.42,.42,0x273c40);
    for(let s of [-1,1]){
      b.quad(p(-r-.9,7,0),p(r+.9,7,0),p(r+.9,4.79,4.7*s),p(-r-.9,4.79,4.7*s),0x364e50,true);
      b.tri(p(r*s,7,0),p(r*s,5,-4.33),p(r*s,5,4.33),0xe3d7ba);
      b.bar(p(-r-.9,4.68,s*4.7),p(r+.9,4.68,s*4.7),.23,.27,0x4e392b);
      if(!lod)continue;
      const n=2*Math.round(w/6)+1;
      for(let j=0;j<n;j++){
        const a=w*((j+.5)/n-.5),door=j===Math.floor(n/2);
        b.bar(p(a-.72,door?1.42:2.5,3.81*s),p(a+.72,door?1.42:2.5,3.81*s),.15,door?3.5:1.82,door?0x85442f:0x3b5051);
        b.bar(p(a,1.55,3.91*s),p(a,3.42,3.91*s),.1,.1,0x835737);
      }
    }
  }
}

function teaBorder(geo,cx,cz){
  let seed=11391;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rocks=[];
  geo.teaPlants=[];
  const plant=(u,v,h,type)=>{
    const x=cx+u,z=cz+v;
    geo.teaPlants.push([x,slope(geo,x,z)-(type>5?.21:.045)*h,z,h,type,rand()]);
  };
  // Scatter low plants on the margins, away from the plucking paths.
  for(const [x,z,r] of [[-34,-95,7],[-21,-56,6],[-19,-24,7],[-37,-14,5],[-55,35,6],
    [-110,28,14],[-123,-69,12],[-96,-114,11],[-55,-116,13],[-8,-109,11],[66,-101,16],
    [128,-70,14],[140,-13,12],[135,44,15],[110,101,11],[36,107,18],[-24,90,12],
    [-88,98,11],[110,8,8],[72,8,5],[67,-13,7],[-14,18,9],[-27,26,8],[0,28,6],
    [19,8,4],[34,-15,5],[-20,4,4],[43,-10,4]]){
    const count=10;
    for(let i=0;i<count;i++){
      const a=i*2.4,d=r*Math.sqrt(i/count),u=x+cos(a)*d,v=z+sin(a)*d;
      const w=(.25+rand()*.31)*r;
      plant(u,v,Math.max(1.6,w*(1.58+.44*rand())),6+i%2);
      if(i%3===1){
        const s=u+w*.88,t=v+w*.58;
        rocks.push([s,t,w*.53,rand()*6.28]);
      }
    }
  }
  for(const [x,z,h] of [[-26,11,10],[-16,8,7],[-8,21,11],[18,11,7],[33,-9,9],
    [-20,-18,8],[-32,-45,11],[-39,-106,13],[82,-12,9],[119,7,11],[-72,35,9],
    [-113,28,15],[60,-106,12],[136,26,16],[125,36,10],[12,105,13],[-83,97,10]])plant(x,z,h,1);
  return rocks;
}

function garden(b,lod,height,rocks){
  const n=lod===2?7:5;
  for(let j=0;j<rocks.length;j+=lod===2?1:2){
    const [x,z,r,theta]=rocks[j],y=height(x,z);
    const high=[x+r*.19,y+r*.62,z-.17*r],foot=[x,y-r*.76,z];
    const ring=Array.from({length:n},(_,i)=>{
      const a=theta+i*2*PI/n,w=r*(1+.14*sin(7.3*a));
      return [x+w*cos(a),y+r*(.14+.16*sin(a*5.1)),z+w*.83*sin(a)];
    });
    for(let i=0;i<n;i++){
      const a=ring[i],d=ring[(i+1)%n];
      b.tri(a,d,high,0xada48b,true);
      b.tri(d,a,foot,0x807360);
    }
  }
  for(const way of [[[-25,-8],[-40,8],[-48,30],[-59,35],[-94,34]],[[-28,-116],[-6,-114],[16,-98],[45,-91]],
      [[111,-1],[124,-4],[136,-22],[131,-50]],[[7,4],[-6,9],[-11,27],[-2,37],[-3,76]]]){
    for(let i=1;i<way.length;i++){
      const [x,z]=way[i-1],[u,v]=way[i],n=Math.ceil(Math.hypot(x-u,z-v)/2);
      const p=t=>{const a=mix(x,u,t),d=mix(z,v,t);return [a,height(a,d)+.14,d]};
      for(let j=0;j<n;j++)b.bar(p(j/n),p((j+1)/n),1.5,.48,0xb8a275);
    }
  }
}

export function fields(scene,geo){
  for(const [name,x,z,rx,rz,build] of [
    ['八卦田',189,3514,108,108,bagua],
    ['龙井茶园',-3671,2339,155,139,tea]
  ]){
    geo.reserves.push([x,z,rx,rz]);
    const base=build===bagua?geo.ground(x,z)+3.15:geo.ground(x,z);
    const h=(u,v)=>slope(geo,u+x,v+z)-base;
    const rocks=build===tea?teaBorder(geo,x,z):null;
    const piece=stoneLOD(name,(b,lod)=>build(b,lod,h,rocks),[345,920],[225,580]);
    piece.position.set(x,base,z);scene.add(piece);
  }
}
