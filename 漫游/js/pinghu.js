// Pinghu Qiuyue. A south-facing upper reading room and its stone moon terrace.
import {stoneLOD} from './architecture.js';
import {banner,block,pad} from './temples.js';

const stone=0xbfb9a8,cap=0xe0d9c6,grey=0x8d8c82,post=0x9c3121,wood=0x69271e,
      rim=0xb47037,dark=0x362523,tile=0x405353,crest=0x647473;
const sides=[-1,1];

function canopy(b,l,upper){
  const w=upper?13:15,d=upper?6.82:8.73,y=upper?11.78:5.61;
  const hip=upper?3.14:3.53,a=w-hip,c=d-hip;
  const h=upper?1.84:2.02,tall=upper?3.4:0,rows=l?4:2;
  const colors=[0x354949,0x46595a,0x3d5052,0x34464a];
  // Skirt meets the vertical gables at the upper corners.
  function slope(side,s,high){
    const n=l===2?Math.ceil((side?d:w)*4.8):l?14:6;
    function p(u,v,off=0){
      const turn=high?0:Math.abs(u)**3*(1-v)**3;
      const X=u*(high?a:(side?d:w)-hip*v),Z=s*(high?c*(1-v):(side?w:d)-hip*v);
      const Y=y+off+(high?h+tall*v**1.25:h*v**1.54+turn*1.49);
      return side?[Z,Y,X]:[X,Y,Z];
    }
    for(let i=0;i<n;i++){
      const u=i*2/n-1,v=u+2/n;
      for(let j=0;j<rows;j++){
        const e=j/rows,f=(j+1)/rows;
        b.quad(p(u,e),p(v,e),p(v,f),p(u,f),colors[j],true);
        if(l===2){
          const m=(u+v)*.5,r=.37/n;
          b.quad(p(m-r,e),p(m,e,.085),p(m,f,.085),p(m-r,f),crest,true);
          b.quad(p(m,e,.085),p(m+r,e),p(m+r,f),p(m,f,.085),tile,true);
        }
      }
      if(high)continue;
      b.quad(p(u,0),p(v,0),p(v,0,-.23),p(u,0,-.23),crest);
      b.quad(p(u,0,-.23),p(v,0,-.23),p(v,0,-.42),p(u,0,-.42),wood);
      b.quad(p(u,0,-.42),p(v,0,-.42),p(v,1,-h-.41),p(u,1,-h-.41),dark);
      if(l===2)b.bar(p(u,0,-.44),p(u,.88,-h-.21),.116,.113,rim,false);
    }
    if(side)return;
    for(const u of sides){
      for(let j=0;j<rows;j++)b.bar(p(u,j/rows,.14),p(u,(j+1)/rows,.14),.31,.34,crest);
      if(!high){
        const [x,y,z]=p(u,0,.14);
        b.bar([x,y,z],[x+u*.54,y+.56,z+s*.54],.27,.35,crest);
      }
    }
  }
  for(const s of sides){
    slope(false,s,false);slope(true,s,false);
    if(!upper)continue;
    slope(false,s,true);
    const X=s*(a-.18);
    b.tri([X,y+h,-c],[X,y+h,c],[X,y+h+tall,0],cap);
    for(const t of sides)b.bar([X,y+h,c*t],[X,y+h+tall,0],.23,.23,wood);
    block(b,X,y+h+.12,0,.22,.27,2*c,post);
    block(b,X,y+h+tall*.46,0,.26,tall*.96,.25,post);
    b.bar([s*a,y+h+tall+.22,0],[s*(a+.61),y+h+tall+.92,0],.37,.46,crest);
  }
  if(upper)block(b,0,y+h+tall+.24,0,2*a+.78,.47,.58,crest);
}

function storey(b,l,upper){
  const w=upper?9.44:11.85,d=upper?4.09:5.9,y=upper?6.08:.53,H=upper?5.24:4.72;
  block(b,0,y+H*.5,0,2*w-1.54,H,2*d-1.54,dark);
  for(const side of [false,true])for(const s of sides){
    const half=side?d:w,z=side?w:d,count=side?3:5,step=2*half/count;
    const p=(x,h,o=0)=>side?[s*(z+o),y+h,x]:[x,y+h,s*(z+o)];
    const strip=(x,h,o,W,D,c)=>b.quad(p(x,h,o),p(x+W,h,o),p(x+W,h+D,o),p(x,h+D,o),c);
    b.bar(p(-half-.45,H-.23),p(half+.45,H-.23),.68,.51,wood);
    if(l)b.bar(p(-half-.55,H-.33,.35),p(half+.55,H-.33,.35),.068,.091,rim);
    for(let i=0;i<=count;i++){
      const x=-half+i*step,[X,Y,Z]=p(x,0);
      if(!side||i>0&&i<count)b.lathe(l?9:5,[[Y,.39,stone],[Y+.27,.38,cap],[Y+.36,.26,post],[Y+H,.26]],X,Z);
      if(l)for(let k=0;k<3;k++){
        const o=.54+k*.43,j=H-.71+k*.32;
        b.bar(p(x,j,-.11),p(x,j+.24,o+.38),.31,.28,k===1?rim:post,false);
        b.bar(p(x-o*.74,j+.15,o),p(x+o*.74,j+.15,o),.27,.23,wood);
      }
      if(i===count||!l)continue;
      const lo=x+.2,W=step-.4,color=upper?0x527178:0x293e43;
      strip(lo,.09,-.73,W,H-.52,wood);
      strip(lo+.12,1.04,-.7,W-.24,H-1.81,color);
      for(let k=0;k<5;k++)strip(lo+.15+(W-.3)*k/4,.16,-.59,.095,H-.61,post);
      if(l===2){
        for(let j=0;j<4;j++){
          const u=lo+.19+(W-.3)*j/4,r=(W-.3)/4;
          strip(u+.08,.21,-.64,r-.18,.66,post);
          for(const t of [.24,.5,.76])strip(u+t*r,1.05,-.65,.04,H-1.8,rim);
          if(r>.71)for(const t of [-1,1]){
            const h=H*.52;
            b.bar(p(u+r*.5,h-.39,-.55),p(u+r*(.5+t*.34),h,-.55),.055,.055,rim);
            b.bar(p(u+r*.5,h+.39,-.55),p(u+r*(.5+t*.34),h,-.55),.055,.055,rim);
          }
        }
        for(let j=0;j<=7;j++)strip(lo+.07,1.01+j*(H-1.8)/7,-.615,W-.14,.046,post);
      }
    }
  }
  canopy(b,l,upper);
}

function terrace(b,l){
  const W=19,D=14,Z=4.5;
  block(b,0,-1.62,Z,2*W,2.72,2*D,0x85847a);
  block(b,0,-.16,Z,2*W+.35,.28,2*D+.35,stone);
  pad(b,0,0,Z,2*W+.39,2*D+.39,stone);
  if(l===2)for(let j=0;j<16;j++)for(let i=0;i<15;i++){
    const x=W*((2*i+1)/15-1),z=Z+D*((2*j+1)/16-1);
    if(Math.abs(x)<12&&z<6)continue;
    pad(b,x,.015,z,2*W/15-.044,2*D/16-.044,[0xd2cebf,0xd8d4c7,0xcfcbbd][(i*i+j)%3]);
  }
  block(b,0,.25,0,26.5,.46,13.54,grey);
  block(b,0,.5,0,26.7,.11,13.81,cap);
  for(let i=0;i<3;i++)block(b,0,.125+i*.169,8.16-i*.51,12,.25,.53,cap);
  function rail(a,c,e,f){
    const n=Math.ceil(Math.hypot(e-a,f-c)/2.44),p=(t,y)=>[a+(e-a)*t,y,c+(f-c)*t];
    b.bar(p(0,1.14),p(1,1.14),.195,.174,cap);
    if(l)b.bar(p(0,.29),p(1,.29),.2,.15,stone);
    for(let i=0;i<=n;i++){
      const [x,,z]=p(i/n,0);
      block(b,x,.72,z,.33,1.43,.33,stone);
      if(!l)continue;
      b.lathe(6,[[1.36,.235,cap],[1.54,.17,cap,true],[1.68,.074]],x,z);
      if(i<n)for(const t of [.27,.5,.73])b.bar(p((i+t)/n,.29),p((i+t)/n,1.16),.105,.129,cap,false);
    }
  }
  rail(-18.7,18.16,18.7,18.16);
  for(const s of sides){
    rail(s*18.7,-9.12,s*18.7,18.16);
    rail(s*11,-9.12,-1+s*2,-9.12);
    rail(s*18.7,-9.12,s*15,-9.12);
  }
  if(l)for(let k=0;k<4;k++){
    const y=-.62-k*.53;
    for(let i=0;i<18;i++)block(b,-17.85+i*2.1,y,18.515,2.07,.5,.085,(i+k)%3?0x999689:0xaba899);
    for(const s of sides)for(let i=0;i<14;i++)block(b,s*19.018,y,-8.5+2*i,.1,.49,1.96,(i+k)%3?0xa09f92:0x989688);
  }
  function span(a,c,e,f){
    const L=Math.hypot(e-a,f-c),x=(f-c)/L,z=(a-e)/L;
    b.bar([a,-.29,c],[e,-.29,f],3.96,.56,stone);
    const p=(t,h,s)=>[a+(e-a)*t+x*s,h,c+(f-c)*t+z*s];
    b.quad(p(0,.01,-1.98),p(0,.01,1.98),p(1,.01,1.98),p(1,.01,-1.98),cap,true);
    for(const s of sides){
      const [u,,v]=p(0,0,s*1.71),[q,,r]=p(1,0,s*1.71);
      rail(u,v,q,r);
      b.bar(p(.89,-.33,s*1.35),p(.89,-3.1,s*1.35),.71,.76,grey);
    }
  }
  // The east bridge turns towards the shore. Keep the rail open at each bend.
  span(-1,-9.43,-1,-16.12);
  span(-13,-9.43,-17.9,-17.6);
  span(13,-9.43,13,-16.12);
  block(b,6,-.29,-18.08,17.96,.56,3.96,stone);
  pad(b,6,.01,-18.08,17.96,3.96,cap);
  rail(.71,-16.37,11.29,-16.37);
  rail(14.71,-16.37,14.71,-19.79);
  rail(14.71,-19.79,-2.71,-19.79);
  // Descend from the raised terrace to the existing path along the bank.
  function steps(x,z,dx,dz){
    const n=l?6:3;
    for(let i=0;i<n;i++){
      const p=t=>[x+dx*t,-.38-(i+1)*.89/n,z+dz*t];
      b.bar(p(i/n-.01),p((i+1)/n),3.96,.76,stone);
      const a=p(i/n),c=p((i+1)/n),d=Math.hypot(dx,dz);
      const edge=(p,s)=>[p[0]+s*dz/d,p[1]+.393,p[2]-s*dx/d];
      b.quad(edge(a,-1.98),edge(a,1.98),edge(c,1.98),edge(c,-1.98),cap,true);
    }
  }
  steps(-2.96,-18.08,-3.6,0);
  steps(-17.9,-17.6,-1.85,-3.08);
  b.bar([-6.5,-1.12,-18.08],[-19.8,-1.12,-20.8],3.9,.48,stone);
  b.bar([-19.6,-1.12,-20],[-21.8,-1.12,-31.8],3.94,.48,stone);
}

export function pinghu(){
  return stoneLOD('平湖秋月 · 御书楼',(b,l)=>{
    terrace(b,l);
    storey(b,l,false);
    block(b,0,7.32,0,23.12,.48,10.48,wood);
    pad(b,0,7.574,0,23.12,10.48,tile);
    storey(b,l,true);
  },[186,565],[117,416],(node,l)=>{
    if(l)banner(['平湖秋月',9.98,4.68,5.07,1.34],node);
  });
}
