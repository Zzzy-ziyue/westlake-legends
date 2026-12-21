import {CatmullRomCurve3, Vector3} from '../vendor/three.module.min.js';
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
    strip(19,85,0,0,0xb7a67c,.36);
    // The exposed curb keeps an octagonal outline when the crops are covered.
    for(const side of [-1,1]){
      const end=(r,y)=>p(r,1.25*side/(r*.76537),y);
      b.bar(end(21,.16),end(84,.16),.41,.32,0x798268);
      b.quad(p(21,0,.21),p(84,0,.21),end(84,.21),end(21,.21),path,.52);
    }
    strip(85,86,0,-.8,bank);strip(86,93,-.8,-.8,0x528988);
    strip(93,94,-.8,0,bank);strip(94,97,0,0,path,true);strip(97,102,0,-1.8,bank,true);
    strip(102,105,-1.8,-5.8,bank);
    for(let k=0;k<4;k++){
      const s=[23,38,53,68][k],t=[36.5,51.5,66.5,82.5][k],idx=(i+2*k)%8;
      const corners=(r,f,y)=>p(r,mix(1.38/(r*.76537),1-1.38/(r*.76537),f),y);
      b.quad(corners(s,0,.07),corners(s,1,.07),corners(t,1,.07),corners(t,0,.07),green[idx],.62);
      if(!lod)continue;
      const n=lod===2?10:5;
      for(let j=0;j<n;j++){
        const l=mix(s,t,j/n),m=mix(s,t,(j+.38)/n),r=mix(s,t,(j+.8)/n);
        const count=lod===2?4:1;
        for(let c=0;c<count;c++){
          const u=c/count,v=(c+1)/count,h=.28+.08*sin(17*c+j*3+i);
          b.quad(corners(l,u,.08),corners(l,v,.08),corners(m,v,h),corners(m,u,h),grain[idx],.92);
          b.quad(corners(m,u,h),corners(m,v,h),corners(r,v,.08),corners(r,u,.08),c%3?grain[idx]:green[idx],.77);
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
    for(let j=0;j<n;j++)b.quad(pt(j,0),pt(j,1),pt(j+1,1),pt(j+1,0),s>0?dark:light,s>0?.23:.9);
    b.lathe(lod?24:8,[[1.7,2.9,bank],[1.9,2.75,s>0?dark:light,s>0?.23:.9]],0,s*8.5);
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
    // Keep the same rows and outline in every LOD. Solve a partial height
    // correction on the centre contour, shared by the whole family of curves.
    const spacing=3.1,step=[11,6,3.45][lod];
    const sample=(u,d)=>east?height(cx+u,cz+d):height(cx+d,cz+u);
    const center=sample(0,0);
    for(let j=0;j<rows;j++){
      const v=j/(rows-1)-.5,offset=v*spacing*(rows-1);
      const span=length*(1-.72*v*v+.014*sin(j*.9)),slices=Math.ceil(span/step);
      // Build both consecutive bands from the identical cross-section.
      const at=i=>{
        const u=span*(i/slices-.5),t=u/length;
        const h=sample(u,0),g=(sample(u,6)-sample(u,-6))/12;
        const drift=13*Math.tanh((center-h)*g/(.09+g*g)/13);
        const d=offset+.76*drift+bow*(t*t-.06)+wave*sin(5*t)+1.2*sin(11*t);
        const x=east?cx+u:cx+d,z=east?cz+d:cz+u;
        const y=height(x,z),shoulder=1.72+.07*sin(.7*i+j);
        const tip=(i===0||i===slices);
        const leaf=leaves[(3*j+Math.floor(i/3))%5];
        const ring=lod===2?
          [[-1.23,.39,0x3b6636],[-1.16,1.12,0x4c7839],[-.89,1.51,0x60933e,.65],[-.46,1.73,leaf,.93],
           [.15,1.78,leaf,.97],[.69,1.63,0x6d9943,.86],[1.04,1.4,0x57803c,.49],[1.21,.94,0x3a6631],[1.24,.4]]:
          lod?[[ -1.22,.4,0x416c32],[-1,1.43,leaf,.8],[0,1.77,leaf,.92],[1,1.43,0x426d39],[1.22,.4]]:
          [[-1.4,.24,0x547e34,.57],[0,1.67,leaf,.79],[1.4,.24]];
        const pt=(r,h)=>[x+(east?0:r),y+h,z+(east?r:0)];
        const verts=ring.map(([r,H])=>pt(r*(tip?.62:1),H*(tip?.74:1)+shoulder-1.72));
        return {ring,verts,pt};
      };
      let a=at(0);
      for(let i=1;i<=slices;i++){
        const d=at(i);
        for(let k=0;k<d.verts.length-1;k++){
          b.quad(a.verts[k],a.verts[k+1],d.verts[k+1],d.verts[k],d.ring[k][2],d.ring[k][3]);
        }
        const w=spacing*.501;
        b.quad(a.pt(-w,.62),a.pt(w,.62),d.pt(w,.62),d.pt(-w,.62),0x9e875e,.78);
        for(const sign of [-1,1]){
          const r=w*sign;
          b.quad(a.pt(r,-1.45),a.pt(r,.62),d.pt(r,.62),d.pt(r,-1.45),0x88754c);
        }
        for(const e of [i===1?a:null,i===slices?d:null])if(e){
          const {pt,verts}=e;
          b.quad(pt(-w,-2),pt(w,-2),pt(w,.62),pt(-w,.62),soil);
          for(let k=1;k<verts.length;k++)b.tri(verts[k-1],verts[k],pt(0,.44),0x4d7839);
        }
        a=d;
      }
    }
  }
  parcel(-81,-41,27,137,false,26,2);
  parcel(-60,68,17,103,true,-18,2);
  parcel(62,-66,20,129,true,18,2);
  parcel(64,57,21,125,true,-22,2);
  const trail=[[-28,-116],[-25,-74],[-29,-32],[-25,-8],[-13,3],[6,5],[23,2],[46,-2],[75,0],[111,-1]];
  footpath(b,trail,height,2.55);
  if(lod)garden(b,lod,height,rocks);
  springPool(b,lod,height);
  for(const [x,z,w] of homes){
    const r=w*.5,y=houseLevel(height,x,z,w);
    const p=(i,h,d)=>[x+i,y+h,z+d];
    const side=z>0?-1:1;
    b.bar(p(-r-.5,-2.7,4.9*side),p(r+.5,-2.7,4.9*side),3.75,5.47,0x9a957e);
    b.bar(p(-r-.5,.04,4.9*side),p(r+.5,.04,4.9*side),3.8,.14,0xc6bba3);
    if(lod){
      // Bonded limestone courses on the exposed downhill return.
      const coursed=(pt,len)=>{
        for(let j=0;j<8;j++){
          const top=.028-.54*j;
          for(let i=0;i<10;i++){
            const a=Math.max(0,(i-.5*(j%2))*1.42),d=Math.min(len,(i+1-.5*(j%2))*1.42-.026);
            if(a>=d)break;
            const c=[0x9e9d91,0xb8b4a6,0xaba99c,0xa4a392][(i*13+j*3+i*j)%4];
            b.quad(pt(a,top),pt(d,top),pt(d,top-.504),pt(a,top-.504),c);
          }
        }
      };
      for(const t of [-1,1]){
        coursed((a,h)=>p(t*(r+.019),h,a-3.87),7.74);
        coursed((a,h)=>p(t*(r+.52),h,(a+3.024)*side),3.75);

        b.bar(p((r+.033)*t,.24,-3.91),p((r+.033)*t,.24,3.91),.19,.22,0x777c73);
        b.bar(p(r*t,.31,-3.8),p(r*t,4.89,-3.8),.17,.17,0x73503a);
      }
      coursed((a,h)=>p(a-r,h,-side*3.89),w);
      coursed((a,h)=>p(a-r-.5,h,6.797*side),w+1);
    }
    const target=z>0?4:x<0?2.9:x>15?1.6:-8.25;
    const rise=x===2?1.67:height(x,target)+.23;
    const n=Math.ceil(Math.abs(z+6.45*side-target)/.68);
    for(let j=0;j<n;j++){
      const t=(j+.5)/n,Y=mix(y,rise,t),Z=mix(z+6.45*side,target,t);
      b.bar([x-1.18,Y-2.51,Z],[x+1.18,Y-2.51,Z],.75,5,j%2?0xc1b59a:0xb5aa94);
      b.quad([x-1.19,Y,Z-.38],[x+1.19,Y,Z-.38],[x+1.19,Y,Z+.38],[x-1.19,Y,Z+.38],0xc7c3ae,true);
    }
    b.bar(p(-r,2.54,0),p(r,2.54,0),7.6,4.92,0xf6e8ca);
    b.bar(p(-r,-2.65,0),p(r,-2.65,0),7.74,5.94,0x948974);
    b.quad(p(-r-.51,.12,3*side),p(r+.51,.12,3*side),p(r+.51,.12,6.8*side),p(-r-.51,.12,6.8*side),0xc4bdaa,true);
    b.bar(p(-r-.85,7,0),p(r+.85,7,0),.42,.42,0x273c40);
    for(let s of [-1,1]){
      b.quad(p(-r-.9,7,0),p(r+.9,7,0),p(r+.9,4.79,4.7*s),p(-r-.9,4.79,4.7*s),0x364e50,true);
      b.tri(p(r*s,7,0),p(r*s,5,-4.33),p(r*s,5,4.33),0xe3d7ba);
      b.bar(p(-r-.9,4.68,s*4.7),p(r+.9,4.68,s*4.7),.23,.27,0x4e392b);
      if(!lod)continue;
      // Whitewashed gables, slate verges, tiled porch, half-height shutters.
      b.bar(p(r*s,4.94,-4.24),p(r*s,7.44,0),.39,.28,0x394e50);
      b.bar(p(r*s,7.44,0),p(r*s,4.94,4.24),.39,.28,0x394e50);
      b.bar(p(r*s,4.71,-3.87),p(r*s,4.71,3.87),.12,.21,0x73503a);
      const g=(y,z)=>p((r+.15)*s,y,z);
      for(let i=0;i<4;i++){
        const q=j=>g(5.69+.49*cos(PI*j*.5),.49*sin(PI*j*.5));
        b.tri(g(5.69,0),q(i),q(i+1),0x364c4b);
        b.bar(q(i),q(i+1),.115,.11,0x875335);
      }
      b.bar(g(5.28,0),g(6.13,0),.09,.09,0x895336);
      b.bar(g(5.69,-.46),g(5.69,.46),.09,.09,0x895336);
      b.bar(p(s*(r+.33),7.17,0),p(s*(r+.88),7.58,0),.27,.21,0x62726d);
      for(const a of [-2.15,2.15]){
        for(const h of [1.8,2.36,3.12,3.68])b.bar(g(h,a-.69),g(h,a+.69),.129,.098,0x895336);
        b.bar(g(1.72,a-.81),g(1.72,a+.81),.29,.125,0x757970);
        for(const t of [-1,1])b.bar(g(2.73,a+t*.8),g(2.73,a+t*1.03),.12,1.85,t<0?0x844c2d:0x995b38);
        b.bar(p((r+.03)*s,2.77,a-.6),p((r+.03)*s,2.77,a+.6),.13,1.62,0x4c5c58);
        for(const c of [-.59,-.29,0,.29,.59])b.bar(p((r+.13)*s,1.88,a+c),p((r+.13)*s,3.66,a+c),.13,.13,0x945d39);
      }
      if(lod===2)for(let i=-r;i<r;i+=.52)b.bar(p(i,7.05,0),p(i,4.84,s*4.7),.1,.09,0x536668,false);
      const n=2*Math.round(w/6)+1;
      if(s===side){
        b.quad(p(-r-.4,4.36,3.72*s),p(r+.4,4.36,3.72*s),p(r+.4,3.57,6.63*s),p(-r-.4,3.57,6.63*s),0x405453,true);
        b.bar(p(-r-.4,3.52,6.58*s),p(r+.4,3.52,6.58*s),.25,.24,0x785035);
        for(let i=0;i<=n;i++)b.bar(p(i*w/n-r,0,6.23*s),p(i*w/n-r,3.71,6.23*s),.23,.24,0x7a432b);
      }
      for(let j=0;j<n;j++){
        const a=w*((j+.5)/n-.5),door=j===Math.floor(n/2);
        b.bar(p(a-.72,door?1.42:2.5,3.81*s),p(a+.72,door?1.42:2.5,3.81*s),.15,door?3.5:1.82,door?0x85442f:0x3b5051);
        for(const d of [-.71,-.36,0,.36,.71])b.bar(p(a+d,door?.23:1.55,3.91*s),p(a+d,3.42,3.91*s),.1,.1,0x835737);
        for(const h of [1.6,2.12,2.93,3.46])b.bar(p(a-.83,h,3.91*s),p(a+.83,h,3.91*s),.12,.095,0x915936);
      }
    }
  }
}

const homes=[[-15,-14,13],[2,-18,14],[21,-14,11],[-6,17,12]];
function houseLevel(h,x,z,w){
  const r=w/2;
  return Math.max(...[-1,1].flatMap(i=>[-1,1].map(j=>h(x+r*i,z+4*j))))-.41;
}

// Wind-bent stone around the Longjing spring. The masonry lip faces the path.
function springPool(b,l,height){
  const n=l===2?32:16,stone=0xaaa99c,light=0xd6d2c1,edge=0x807f76;
  const x=1,z=-2.5;
  const p=(i,r,h)=>[x+sin(2*PI*i/n)*r,h,z+cos(2*PI*i/n)*r];
  const slab=(u,v,w,d,y,c)=>{
    b.bar([u-w/2,y-3.02,v],[u+w/2,y-3.02,v],d,6,edge);
    b.quad([u-w/2,y,v-d/2],[u+w/2,y,v-d/2],[u+w/2,y,v+d/2],[u-w/2,y,v+d/2],c,true);
  };
  slab(x,z,11.8,11.7,1.67,stone);
  for(let i=0;i<n;i++){
    const side=(r,h,R,H,c,snow=false)=>b.quad(p(i,r,h),p(i+1,r,h),p(i+1,R,H),p(i,R,H),c,snow);
    side(4.9,1.68,4.9,1.96,edge);
    side(4.9,1.96,3.79,1.96,i%3?stone:light,true);
    side(3.8,1.96,3.8,2.29,stone);
    side(3.8,2.29,3.53,2.29,light,true);
    side(3.53,2.29,3.53,2.9,i%2?stone:0xb5b7ad);
    side(3.67,2.9,3.67,3.12,edge);
    side(3.67,3.12,3.05,3.12,i%4?light:0xbfbfb9,true);
    side(3.05,3.12,3.05,2.4,0x747768);
    side(3.05,2.4,2.69,2.4,0x679d94);
    b.tri(p(i,2.69,2.4),p(i+1,2.69,2.4),p(0,0,2.4),0x33716f);
    if(l&&i%9<6)side(1.83,2.42,1.92,2.42,0x8ac1b0);
  }
  // Continuous, stepped foundation into the natural slope.
  for(let j=0;j<8;j++){
    const t=(j+.5)/8,u=6.86+t*4.4;
    slab(u,-2.5,.566,6.4,mix(1.67,height(11.26,-2.5)+.25,t),j%3?stone:light);
  }
  for(let i=0;i<6;i++){
    const y=1.22-i*.56;
    for(const u of [-4.911,6.911]){
      b.quad([u,y,-8.4],[u,y,3.4],[u,y+.048,3.4],[u,y+.048,-8.4],0x68665d);
    }
  }
  // The two square basins are shown schematically on the west.
  for(const v of [-6.4,-1.88]){
    slab(-7.1,v,4.39,4.38,2.86,stone);
    for(const t of [-1,1]){
      b.bar([-9.3,3,v+t*2],[-4.9,3,v+t*2],.39,.47,light);
      b.bar([-7.1+t*2,3,v-1.8],[-7.1+t*2,3,v+1.8],.39,.47,light);
    }
    b.quad([-9,2.96,v-1.9],[-5.2,2.96,v-1.9],[-5.2,2.96,v+1.9],[-9,2.96,v+1.9],0x4e9187);
  }
  for(const [u,v,r,h] of [[-2.2,-6.4,1.5,4],[-.3,-7,1.61,6],[2,-7.1,2.1,7.9],[3.6,-6.3,1.49,5.8],[5.4,-4.5,1.19,4.2],[4.85,-5.54,.84,5.8]]){
    const q=(i,y,f)=>[1-(u-1)*.62+r*f*cos(i*PI/3)-.12*y,y+.37*sin(3*(i%6)+u),-2.5-(v+2.5)*.95+r*f*sin(i*PI/3)];
    for(let i=0;i<6;i++){
      const a=q(i,h,.62),d=q(i+1,h,.62);
      const mid=j=>q(j,h*.68,1+.18*sin(j%6+u));
      b.quad(q(i,.1,1.1),q(i+1,.1,1.1),mid(i+1),mid(i),[0x8e8c7a,0x767c70,0x9e9b8a][i%3]);
      b.quad(mid(i),mid(i+1),d,a,[0x8e8c7a,0x767c70,0x9e9b8a][(i+1)%3],.42);
      b.tri(a,d,[1-(u-1)*.62-.12*h,h+.22,-2.5-(v+2.5)*.95],0xa6a594,true);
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
    [-6,28,5],[14,19,6],[31,-14,5],[14,-25,5],[34,16,6],[49,-15,7],
    [-34,18,5],[-41,-42,7],[-14,-32,5],[-19,-75,6],[7,-11,4],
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
  for(const [u,v,w] of homes){
    for(let j=0;j<6;j++){
      plant(u+w*(j/5-.5),v-5.6-rand(),1.8+rand()*2.6,6+j%2);
    }
    for(let j=0;j<7;j++){
      const a=u+w/2+1.34+rand(),d=v-4.6+j*1.48;
      plant(a,d,2.45+rand()*2,6+j%2);
    }
  }
  const clear=(x,z)=>!homes.some(([u,v,w])=>abs(x-u)<w/2+1.1&&(z-v)*(v>0?-1:1)<7.6&&(z-v)*(v>0?-1:1)>-5.15)&&!(abs(x)<11&&abs(z+2)<9);
  geo.teaPlants=geo.teaPlants.filter(([x,,z])=>clear(x-cx,z-cz));
  return rocks.filter(([x,z])=>clear(x,z));
}

// The edges are sampled independently: even across a side slope the
// entire path follows the terrain, without vertical sides or broken joints.
function footpath(b,points,height,w){
  const curve=new CatmullRomCurve3(points.map(([x,z])=>new Vector3(x,0,z)));
  const steps=Math.ceil(curve.getLength()/1.42);
  const ring=i=>{
    const {x,z}=curve.getPointAt(i/steps),t=curve.getTangentAt(i/steps);
    const r=w*(.5+.024*sin(i*.49)+.012*sin(i*1.1));
    return [-1.33,-.91,0,.91,1.33].map(k=>{
      const u=x+k*r*t.z,v=z-k*r*t.x;
      return [u,height(u,v)+(abs(k)>1?-.055:k?.093:.128),v];
    });
  };
  let prev=ring(0);
  for(let i=1;i<=steps;i++){
    const next=ring(i);
    for(let k=0;k<4;k++){
      const edge=k===0||k===3;
      b.quad(prev[k],next[k],next[k+1],prev[k+1],edge?0xa0946e:i%4?0xc1ac86:0xbca881,edge?.52:.82);
    }
    prev=next;
  }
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
      [[111,-1],[124,-4],[136,-22],[131,-50]],[[7,4],[5,9],[7,27],[-2,37],[-3,76]]]){
    footpath(b,way,height,1.59);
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
    if(build===tea){
      geo.travel.mark(x,z,9,base+8.4);
      for(const [u,v,w] of homes){
        geo.travel.mark(x+u,z+v,w*.7,base+houseLevel(h,u,v,w)+7.6);
        geo.shadow(x+u,z+v,w*.72);
      }
    }
    const piece=stoneLOD(name,(b,lod)=>build(b,lod,h,rocks),[345,920],[225,580]);
    piece.position.set(x,base,z);scene.add(piece);
  }
}
