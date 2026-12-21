import {stoneLOD} from './architecture.js';

// OSM way 30086285. The outer eave follows the mapped 14.8 × 12.1 m
// footprint at the old island's 2.2 scale. Heights and joinery are illustrative.
// https://www.hangyouquan.com/scenic/2019112649.html
// https://www.sohu.com/a/356784673_99956795
const ash=0x8e8879,stone=0xb9b29f,pale=0xe2d9c4;
const red=0xaa3924,bright=0xcb4d28,beam=0x692e20,shade=0x452b25;
const green=0x30615a,jade=0x699382,gold=0xeaba60,umber=0xb66922;
const glazes=[0xd9902c,0xe59e34,0xe8a740,0xce8725,0xe49a35];
const side=(i,t,w,d,y)=>{
  const a=(2*t-1)*(i%2?d:w),s=i<2?1:-1;
  return i%2?[s*w,y,-s*a]:[s*a,y,s*d];
};

function terrace(b,l){
  const base=(w,d,y,h,color,exposed=false)=>{
    b.bar([-w,y-h/2,0],[w,y-h/2,0],d*2,h,color);
    if(exposed)b.quad([-w,y+.01,-d],[w,y+.01,-d],[w,y+.01,d],[-w,y+.01,d],color,true);
  };
  base(15.74,12.97,.09,2.57,ash);
  base(15.91,13.09,.31,.25,stone,true);
  base(15.26,12.48,1.11,.81,ash);
  base(15.58,12.77,1.32,.24,pale,true);
  for(let i=0;i<4;i++){
    const p=(t,h,r=0)=>side(i,t,14.96+r,12.16+r,1.34+h);
    for(let j=0;j<4;j++){
      const k=.62*j;
      const q=(t,d,h)=>p(t,-.25*j+h,k+d);
      b.quad(q(.335,.09,0),q(.665,.09,0),q(.665,.73,0),q(.335,.73,0),stone,true);
      b.quad(q(.335,.73,0),q(.665,.73,0),q(.665,.73,-.31),q(.335,.73,-.31),ash);
    }
    for(const s of [-1,1]){
      const t=.5+s*.17;
      b.bar(p(t,.12,.3),p(t,-.88,3.33),.46,.54,pale);
    }
    if(!l)continue;
    for(let j=0;j<12;j++){
      if(j>=4&&j<8)continue;
      const u=j/12,v=(j+1)/12;
      b.bar(p(u,1.29),p(v,1.29),.3,.22,pale,false);
      b.bar(p(u,.39),p(v,.39),.37,.24,stone,false);
      for(let t of j===3?[u,v]:[u]){
        const [x,,z]=p(t,0);
        b.bar(p(t,0),p(t,1.53),.43,.43,stone);
        if(l===2)b.lathe(4,[[2.77,.37,ash],[2.9,.42,pale,true],[3.01,.34,stone,true],[3.17,.13,pale,true]],x,z);
      }
      if(l===2)for(let k=1;k<4;k++){
        const t=u+(v-u)*k/4;
        b.bar(p(t,.45),p(t,1.28),.16,.17,stone,false);
      }
    }
  }
}

function timber(b,l,upper){
  const [y,h,w,d]=upper?[13.11,18.71,8.27,6.35]:[1.34,10.44,12.39,9.54];
  const post=upper?.36:.46;
  for(let i=0;i<4;i++){
    const p=(t,a,r=0)=>side(i,t,w+r,d+r,a);
    const tie=(a,r,width,depth,col)=>b.bar(p(0,a,r),p(1,a,r),width,depth,col,false);
    const bays=3,back=upper?1.24:2.83;
    tie(h-.65,0,.82,1.13,beam);
    tie(h-.72,.38,.09,.56,green);
    tie(h-.35,.43,.14,.13,gold);
    tie(h-1.09,.41,.16,.19,bright);
    if(upper){
      tie(y+.18,.27,.69,.49,red);
      tie(y+1.6,.34,.26,.23,bright);
      tie(y+.69,.34,.21,.18,beam);
    }
    for(let j=0;j<bays;j++){
      const t=j/bays,[x,,z]=p(t,y);
      b.lathe(l?10:5,[[y,.74,ash],[y+.23,.74,stone],[y+.48,.64,pale],
        [y+.61,post,red],[h-1.49,post,gold],[h-1.32,post+.06,red],[h-.59,post+.1]],x,z,false);
      const screen=(u,f,off=0)=>p((j+u)/bays,y+(h-y)*f,off-back);
      const fill=(u,v,f,g,off,c)=>b.quad(screen(u,f,off),screen(v,f,off),screen(v,g,off),screen(u,g,off),c);
      fill(0,1,0,1,0,shade);
      fill(.04,.96,.05,.78,.023,beam);
      fill(.08,.92,.26,.76,.052,upper?0x26413c:0x323d36);
      if(!l)continue;
      const strut=(a,z)=>p(t+a/bays,h+z);
      b.bar(strut(0,-2.34),strut(.21,-1.09),.39,.32,red);
      b.bar(strut(1,-2.34),strut(.79,-1.09),.39,.32,red);
      for(let k=0;k<2;k++){
        const a=t+k/(2*bays),q=(u,f,r)=>p(a+u/bays,h+f,r);
        b.bar(q(0,-.77,.22),q(0,-.12,1.79),.42,.43,bright);
        b.bar(q(-.153,-.38,1.19),q(.153,-.38,1.19),.44,.31,jade);
        if(l===2){
          b.bar(q(-.086,-.67,.61),q(.086,-.67,.61),.41,.27,gold);
          b.bar(q(-.18,-.18,1.61),q(.18,-.18,1.61),.32,.24,red);
        }
      }
      if(upper)for(let k=0;k<6;k++){
        const u=t+k/18;
        b.bar(p(u,y+.29,.35),p(u,y+1.58,.35),.14,.13,red,false);
      }
      if(l===2){
        for(let k=0;k<=10;k++){
          const u=.08+.084*k;
          fill(u-.008,u+.008,.26,.76,.081,k%5?0xa35a32:bright);
        }
        for(let f of [.26,.41,.61,.72,.76])fill(.07,.93,f-.007,f+.007,.091,gold);
        for(let k=0;k<4;k++){
          fill(.087+k*.21,.277+k*.21,.079,.226,.064,red);
          fill(.103+k*.21,.261+k*.21,.094,.211,.087,beam);
        }
        for(let k=0;k<7;k++){
          const a=t+(k+.5)/21;
          b.bar(p(a,h-.83,.49),p(a,h-.61,.49),.12,.12,k%2?jade:gold,false);
        }
      }
    }
  }
}


// Lower canopy, four-sided skirts and the upper gabled crown meet at
// coincident vertices. The clay ridges follow the same upturned profile.
function surface(b,l,p,count,steps){
  const n=l===2?count:l?8:4,m=l===2?steps:l?3:2;
  for(let j=0;j<n;j++){
    const a=j/n,c=(j+1)/n;
    for(let k=0;k<m;k++){
      const u=k/m,v=(k+1)/m;
      b.quad(p(a,u),p(a,v),p(c,v),p(c,u),glazes[(j+2*k)%5],true);
      if(l===2&&j){
        const w=.21/n;
        b.quad(p(a-w,u,.012),p(a-w,v,.012),p(a,v,.115),p(a,u,.115),gold,true);
        b.quad(p(a,u,.115),p(a,v,.115),p(a+w,v,.012),p(a+w,u,.012),umber,true);
      }
      if(!j)b.bar(p(0,u,.13),p(0,v,.13),.36,.32,gold,false);
    }
    const fascia=(top,low,col)=>b.quad(p(a,1,top),p(c,1,top),p(c,1,low),p(a,1,low),col);
    fascia(.015,-.19,umber);fascia(-.19,-.46,beam);
    if(l)fascia(-.46,-.53,gold);
    if(l===2&&j%2===0)b.bar(p(a,.62,-.45),p(a,1,-.47),.15,.17,red,false);
  }
}

function roof(b,l,upper){
  const [w,d,insideW,insideD,y,rise,bend]=upper?
    [12.64,10.51,6.53,4.61,18.89,3.07,2.33]:
    [16.28,13.31,8.1,6.19,10.61,3.22,2.09];
  for(let i=0;i<4;i++){
    const p=(a,t,dy=0)=>{
      const wing=Math.abs(a*2-1)**3*t**3*bend;
      return side(i,a,insideW+t*(w-insideW)+wing*.25,insideD+t*(d-insideD)+wing*.25,
        y+rise*(1-t)**1.66+wing+dy);
    };
    surface(b,l,p,upper?30:36,6);
    const n=l?10:4;
    for(let j=0;j<n;j++){
      const a=j/n,c=(j+1)/n;
      b.quad(p(a,1,-.52),p(c,1,-.52),p(c,0,-rise-.39),p(a,0,-rise-.39),beam);
      b.tri([0,y-.39,0],p(a,0,-rise-.39),p(c,0,-rise-.39),shade);
    }
    const tip=side(i,0,w+1.06,d+1.06,y+bend+1.07);
    b.bar(p(0,.974,.17),tip,.36,.37,umber);
    if(l){
      b.bar(tip,p(0,.96,.89),.28,.25,gold);
      b.bar(p(0,.81,.19),p(0,.93,.61),.34,.35,gold);
    }
  }
  if(!upper)return;
  const bottom=y+rise;
  for(let s of [-1,1]){
    const crown=(a,t,dy=0)=>[(a*2-1)*insideW,bottom+4.46*(1-t)**1.28+dy,s*insideD*t];
    surface(b,l,crown,23,6);
    for(let j=0;j<6;j++){
      const a=j/6,c=(j+1)/6;
      const g=(t,h)=>[s*(insideW-.09),h,t*insideD];
      const up=t=>bottom+4.46*(1-t)**1.28;
      for(let side of [-1,1]){
        const A=g(side*a,up(a)),C=g(side*c,up(c));
        b.quad(A,C,g(side*c,bottom-.09),g(side*a,bottom-.09),green);
        b.bar(A,C,.44,.39,bright,false);
        if(l&&j<5)b.bar(g(side*a,bottom),A,.14,.16,j?jade:gold,false);
      }
    }
    b.bar([s*insideW,bottom,-insideD],[s*insideW,bottom,insideD],.52,.39,gold);
  }
  b.bar([-6.76,26.56,0],[6.76,26.56,0],.63,.58,umber);
  b.bar([-6.84,26.91,0],[6.84,26.91,0],.72,.17,gold);
  for(let s of [-1,1]){
    b.bar([s*6.02,26.81,0],[s*7.02,27.81,0],.62,.46,gold);
    b.bar([s*7.02,27.81,0],[s*6.08,27.59,0],.51,.43,umber);
  }
}

export function huxin(){
  const pavilion=stoneLOD('湖心亭 · 重檐歇山',(b,l)=>{
    terrace(b,l);
    for(const upper of [false,true]){
      timber(b,l,upper);
      roof(b,l,upper);
    }
  },[195,579],[124,432],node=>{node.rotation.y=.211});
  return pavilion;
}

