import {stoneLOD} from './architecture.js';
import {island} from './island.js';
import {north} from './north.js';
import {temples} from './temples.js';
// Local work is limited to the eight scenic stops. Coordinates are east/south.
export function stages(scene,geo,footprints){
  Object.assign(geo.pts,{
    苏小小墓:[-1090,-1015],岳王庙:[-1465,-1081],苏堤中段:[-1004,309],
    净慈寺:[-63,1518],运木古井:[-120,1523]
  });
  promenade(scene,geo);
  north(scene,geo,footprints);
  island(scene,geo,footprints);
  temples(scene,geo,footprints);
}

const plots=[
  // x, z, half-width, half-depth (for anonymous building footprints)
  [-1465,-1081,90,83],[-97,1521,96,82],[-1086,-1019,16,15],[-1059,-1037,26,14],[-1469,-988,27,36],[235,-1824,25,24]
];
export function displaced(x,z,width,depth){
  return plots.some(([cx,cz,w,d])=>Math.abs(cx-x)<w+width*.38&&Math.abs(cz-z)<d+depth*.38);
}

// A local clearance field costs one float per 4 m cell. Include the footprint
// of the full crown, not only the trunk. Zooming by hand is still unrestricted.
export function travelField(geo){
  const width=680,depth=1050,data=new Float32Array(width*depth);
  const ox=1940,oz=2340;
  function mark(x,z,r,y){
    if(x< -ox-r||x>780+r||z< -oz-r||z>1860+r)return;
    x=(x+ox)/4;z=(z+oz)/4;r=r/4+.76;
    const end=Math.min(depth-1,Math.floor(z+r));
    for(let j=Math.max(0,Math.ceil(z-r));j<=end;j++){
      const dx=Math.sqrt(Math.max(0,r*r-(j-z)**2));
      for(let k=Math.max(0,Math.ceil(x-dx))+j*width,last=Math.min(width-1,Math.floor(x+dx))+j*width;k<=last;k++){
        if(y>data[k])data[k]=y;
      }
    }
  }
  function floor(x,z){
    const u=Math.round((x+ox)/4),v=Math.round((z+oz)/4);
    const objects=u>=0&&v>=0&&u<width&&v<depth?data[u+v*width]:0;
    return Math.max(objects+4,geo.ground(x,z)+8);
  }
  return {mark,floor};
}

export function trimTree(x,z,h,footprints){
  if(x< -1830||x>375||z< -2200||z>1720)return false;
  const margin=h*.32;
  if(footprints.some(([u,v,r])=>(u-x)**2+(v-z)**2<(r+margin)**2))return true;
  if(plots.some(([u,v,w,d])=>Math.abs(u-x)<w+margin&&Math.abs(v-z)<d+margin))return true;
  return false;
}

// Abutments follow the surveyed approach axis. The east bank starts a few
// metres beyond the end of the mapped centreline.
export function approaches(scene,geo,x,z,rot){
  const sand=[0xb7b5a8,0xbdb9ae,0xc5c1b5,0xb8b7ad,0xc1bdaf],edge=0xd4d0bd;
  const bridge=stoneLOD('断桥 · 白堤接坡',(b,l)=>{
    for(const s of [-1,1]){
      const start=32.43,end=s>0?78:73,n=l?Math.round((end-start)/2.8):4;
      const t=i=>start+(end-start)*i/n;
      const w=d=>9.85+Math.max(0,d-50)*.052;
      // The northeast corner terminates on the bank's tangent.
      const p=(d,u,h=0)=>{
        const trim=s>0?Math.max(0,(d-66)/12)*Math.max(0,u-3)*.88:0;
        return [(d-trim)*s,2.03-(d-start)*.0085+h,u];
      };
      for(let i=0;i<n;i++){
        const a=t(i),c=t(i+1),m=l===2?11:l?4:1;
        const strip=(d,j,h=0)=>p(d,w(d)*(j/m*2-1),h);
        b.quad(strip(a,0),strip(c,0),strip(c,m),strip(a,m),0x837f73);
        for(let j=0;j<m;j++){
          const g=l===2?.012:0;
          b.quad(strip(a,j,.018),strip(c-g,j,.018),strip(c-g,j+1-g,.018),strip(a,j+1-g,.018),sand[(i+j*3)%5],true);
        }
        for(const e of [-1,1]){
          const k=(d,h,off=0)=>p(d,(w(d)+off)*e,h);
          if(s>0&&i===n-1){
            const tip=(u,y)=>p(c,u,y);
            for(let j=0;j<m;j++){
              const u=w(c)*(2*j/m-1),v=w(c)*(2*(j+1)/m-1);
              b.quad(tip(u,-1.4),tip(v,-1.4),tip(v,.02),tip(u,.02),0xa5a195);
              b.bar(tip(u,.055),tip(v,.055),.39,.11,edge);
            }
          }
          b.quad(k(a,-2.6),k(c,-2.6),k(c,0),k(a,0),0x676860);
          if(l)for(let row=0;row<4;row++){
            const low=-2.25+row*.51;
            b.quad(k(a,low,.035),k(c-.04,low,.035),k(c-.04,low+.474,.035),k(a,low+.474,.035),[0x8d897f,0x9f9a91,0xb2afa1,0xa39f94][(row+i)%4]);
          }
          b.bar(k(a,-.07,-.13),k(c,-.07,-.13),.63,.32,0xb6b2a7);
          if(a>(s>0?66:61))continue;
          b.bar(k(a,.36,-.38),k(c,.36,-.38),.33,.69,0xbdb8aa);
          b.bar(k(a,1.04,-.38),k(c,1.04,-.38),.36,.23,edge);
          if(l){
            for(let f of [.18,.5,.82]){let d=a+f*(c-a);b.bar(k(d,.6,-.38),k(d,1,-.38),.145,.145,0xbebaae)}
            b.bar(k(a,.18,-.185),k(c,.18,-.185),.058,.09,0x9b9a90);
            b.bar(k(c,.02,-.38),k(c,1.31,-.38),.51,.51,edge);
            let [u,y,v]=k(c,1.3,-.38);
            b.lathe(8,[[y,.292,0xaca999],[y+.095,.31,edge],[y+.27,.21,edge,true],[y+.34,.075,edge,true]],u,v);
          }
        }
      }
    }
  },[190,640],[133,460]);
  bridge.position.set(x,0,z);bridge.rotation.y=rot;scene.add(bridge);
}

// Break the avenue into short meshes so only nearby paving gets stone joints.
function promenade(scene,geo){
  const stone=[0xbbb6a7,0xc3bba9,0xbcb6a8,0xb1aea1],lines=[];
  let id=0;
  for(const {name,coords} of geo.ways){
    if(name!=='苏堤')continue;
    for(let j=1;j<coords.length;j++){
      const [x,z]=coords[j-1],[u,v]=coords[j],dx=u-x,dz=v-z;
      const len=Math.hypot(dx,dz),dx1=dx/len,dz1=dz/len;
      lines.push([x,z,dx1,dz1,len]);
      const count=Math.ceil(len/210);
      for(let k=0;k<count;k++){
        const cx=x+dx*(k+.5)/count,cz=z+dz*(k+.5)/count,span=len/count;
        const path=stoneLOD('苏堤 · 青石径 '+(++id),(b,l)=>{
          const n=l===2?Math.ceil(span/2.57):1;
          const p=(d,side,h=0)=>[d,h,side];
          const a=-span/2-.12,c=span/2+.12;
          b.quad(p(a,-4.24),p(c,-4.24),p(c,4.24),p(a,4.24),l===2?0x827e73:0xb8b19e,true);
          if(!l)return;
          for(let e of [-4.16,4.16])b.bar(p(a,e),p(c,e),.35,.16,0xd2cebb);
          if(l===2)for(let i=0;i<n;i++)for(let q=0;q<5;q++){
            const from=a+(c-a)*i/n,to=a+(c-a)*(i+1)/n-.032,left=-4+1.6*q;
            b.quad(p(from,left,.026),p(to,left,.026),p(to,left+1.574,.026),p(from,left+1.574,.026),stone[(i+q*3)%4],true);
          }
        },[208,504],[149,358]);
        path.position.set(cx,1.613,cz);path.rotation.y=-Math.atan2(dz,dx);scene.add(path);
      }
    }
  }
  geo.byAvenue=(x,z)=>x< -491&&x> -1388&&z> -1022&&z<1586&&lines.some(([u,v,dx,dz,len])=>{
    const s=(x-u)*dx+(z-v)*dz;
    return s>=-5&&s<=len+5&&Math.abs((x-u)*dz-(z-v)*dx)<13.6;
  });
}
