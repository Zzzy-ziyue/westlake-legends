import {CatmullRomCurve3, Vector3} from '../vendor/three.module.min.js';
import {stoneLOD,gardenRoof,post} from './architecture.js';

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
    strip(85,86,0,-.8,bank);strip(86,93,-.8,-.8,0x528988,-4);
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
  const leaves=[0x619039,0x6e9a3e,0x7a9f44,0x739949,0x689842];
  function parcel(cx,cz,rows,length,east,bow,wave){
    // Keep the same rows and outline in every LOD. Solve a partial height
    // correction on the centre contour, shared by the whole family of curves.
    const spacing=3.1,step=[9,5,2.78][lod];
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
        const shoulder=1.72+.07*sin(.7*i+j);
        const tip=(i===0||i===slices);
        const leaf=leaves[(j+Math.floor(i/6))%5];
        // Sloping benches face in different directions. The upper flanks
        // receive a dusting independent of the camera and the axial grade.
        const ring=lod===2?
          [[-1.23,.39,0x3b6636,-6],[-1.16,1.12,0x4c7839,-6],[-.89,1.51,0x60933e,.93],[-.46,1.73,leaf,.97],
           [.15,1.78,leaf,.97],[.69,1.63,0x6d9943,.93],[1.04,1.4,0x57803c,-6],[1.21,.94,0x3a6631,-6],[1.24,.4]]:
          lod?[[-1.22,.4,0x416c32,-6],[-1,1.43,leaf,.95],[0,1.77,leaf,.95],[1,1.43,0x426d39,-6],[1.22,.4]]:
          [[-1.4,.24,0x547e34,.89],[0,1.67,leaf,.89],[1.4,.24]];
        const pt=(r,h)=>{
          const X=x+(east?0:r),Z=z+(east?r:0);
          return [X,height(X,Z)+h,Z];
        };
        const verts=ring.map(([r,H])=>pt(r*(tip?.66:1+.036*sin(32*i+18*j)),H*(tip?.57:.846)+shoulder-1.857+.079*sin(j+11*i+12*r)));
        return {ring,verts,pt};
      };
      let a=at(0);
      for(let i=1;i<=slices;i++){
        const d=at(i);
        for(let k=0;k<d.verts.length-1;k++){
          b.quad(a.verts[k],a.verts[k+1],d.verts[k+1],d.verts[k],d.ring[k][2],-6);
        }
        // A few untrimmed tips along the crowns at the highest LOD.
        if(lod===2){
          for(let g=0;g<4;g++){
            const k=17*i+49*j+11*g+cx,t=.104+.259*g+.087*sin(k*71);
            const edge=3+(g+i+2*j)%3;
            const c=a.verts[edge].map((u,h)=>mix(u,d.verts[edge][h],t));
            const f=k*1.672,L=.178+.119*cos(k)**2;
            for(let n=0;n<2;n++){
              const u=cos(f+2.551*n),v=sin(f+2.551*n);
              const low=[c[0],c[1]-.042,c[2]],end=[c[0]+L*u,c[1]+L*(.38+.226*sin(k)),c[2]+L*v];
              for(const s of [-1,1])b.tri(low,[c[0]+.48*L*u+.056*v*s,c[1]+L*.366,c[2]+.48*L*v-.056*u*s],end,
                  s>0?0x6d9a46:0x9eba55,-1);
            }
          }
        }
        const w=spacing*.492;
        b.quad(a.pt(-w,.235),a.pt(w,.235),d.pt(w,.235),d.pt(-w,.235),0x907e59,.88);
        for(const sign of [-1,1]){
          const r=w*sign;
          b.quad(a.pt(r,-1.45),a.pt(r,.235),d.pt(r,.235),d.pt(r,-1.45),0x88754c,-6);
        }
        for(const e of [i===1?a:null,i===slices?d:null])if(e){
          const {pt,verts}=e;
          b.quad(pt(-w,-2),pt(w,-2),pt(w,.235),pt(-w,.235),soil,-6);
          for(let k=1;k<verts.length;k++)b.tri(verts[k-1],verts[k],pt(0,.227),0x4d7839,-6);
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
  footpath(b,[[-12.19,-3.38],[-12.75,-3.2],[-12.588,-.71],[-12.565,2.88]],height,1.558);
  footpath(b,[[14.17,-2.44],[14.879,-1.857],[15.728,.607],[15.679,3.248]],height,1.71);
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
    const target=z>0?4:x<0?2.9:x>15?1.6:-22.941;
    const rise=x===2?.389:height(x,target)+.23;
    const n=Math.max(2,Math.ceil(abs(z+6.45*side-target)/.547));
    const start=z+6.59*side;
    const stairD=abs(start-target)/n;
    for(const s of [-1,1]){
      b.bar([x+1.24*s,y+.095,start],[x+1.24*s,rise+.051,target],.203,.167,0x85887e);
    }
    for(let j=0;j<n;j++){
      const t=(j+.5)/n,Y=mix(y,rise,t),Z=mix(start,target,t);
      b.bar([x-1.18,Y-2.51,Z],[x+1.18,Y-2.51,Z],stairD+.013,5,0x9e9b8c);
      b.quad([x-1.19,Y,Z-stairD*.507],[x+1.19,Y,Z-stairD*.507],[x+1.19,Y,Z+stairD*.507],[x-1.19,Y,Z+stairD*.507],0xc7c3ae,true);
    }
    // The whitewashed walls follow the other village houses in winter.
    for(const s of [-1,1]){
      b.quad(p(-r,.08,s*3.8),p(r,.08,s*3.8),p(r,5,s*3.8),p(-r,5,s*3.8),0xf6e8ca,-9);
      b.quad(p(s*r,.08,-3.8),p(s*r,.08,3.8),p(s*r,5,3.8),p(s*r,5,-3.8),0xf6e8ca,-9);
    }
    b.bar(p(-r,-2.65,0),p(r,-2.65,0),7.74,5.94,0x948974);
    b.quad(p(-r-.51,.12,3*side),p(r+.51,.12,3*side),p(r+.51,.12,6.8*side),p(-r-.51,.12,6.8*side),0xc4bdaa,true);
    b.bar(p(-r-.85,7,0),p(r+.85,7,0),.42,.42,0x273c40);
    for(let s of [-1,1]){
      b.quad(p(-r-.9,7,0),p(r+.9,7,0),p(r+.9,4.79,4.7*s),p(-r-.9,4.79,4.7*s),0x364e50,true);
      b.tri(p(r*s,7,0),p(r*s,5,-4.33),p(r*s,5,4.33),0xe3d7ba,-9);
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
        for(let i=0;i<=n;i++)b.bar(p(i*w/n-r,0,6.23*s),p(i*w/n-r,3.586,6.23*s),.23,.24,0x7a432b);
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

const homes=[[-15,-14,13],[2,-31,14],[21,-14,11],[-6,17,12]];
function houseLevel(h,x,z,w){
  const r=w/2;
  const e=Math.max(...[-1,1].flatMap(i=>[-1,1].map(j=>h(x+r*i,z+4*j))))-.41;
  return x===2?Math.max(1.017,e):e;
}

// Longjing at the former temple. The documented clear diameter here is 2.4 m.
// The nearby Old Longjing by Hugong Temple has a different setting.
function springPool(b,l,height){
  const grey=0x888b83,timber=0x634830;
  const top=1.67,lower=.389;
  const box=(x,y,z,w,h,d,c)=>b.bar([x-w/2,y,z],[x+w/2,y,z],d,h,c);
  const cap=(x,y,z,w,d,c,mask=true)=>b.quad([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],c,mask);
  const stone=[0x9f9e91,0xa6a597,0x939389,0xa5a59d,0xb2afa0,0x949689];
  function terrace(a,c,v,w,y){
    const X=(a+c)/2,Z=(v+w)/2,W=c-a,D=w-v;
    box(X,y-2.532,Z,W,5,D,0x706f64);
    if(!l){cap(X,y,Z,W,D,stone[1]);return}
    const n=Math.ceil(W/1.33),m=Math.ceil(D/.737);
    for(let j=0;j<m;j++)for(let k=0;k<n+j%2;k++){
      const u=Math.max(0,k-.5*(j%2)),p=Math.min(n,k+1-.5*(j%2));
      const x=a+W*.5*(u+p)/n,z=v+D*(j+.5)/m;
      cap(x,y,z,W*(p-u)/n-.013,D/m-.016,stone[(j*29+k*17+j*k)%6],-14);
    }
    // Staggered courses on each exposed return.
    for(const [u,z,t,f,L] of [[c+.006,v,0,1,D],[a,w+.008,1,0,W],[a-.006,v,0,1,D],[a,v-.012,1,0,W]]){
      const end=(i,h)=>[u+t*i,y-h,z+f*i];
      const count=Math.ceil(L/1.308);
      for(let j=0;j<10;j++)for(let k=0;k<count+j%2;k++){
        const h=.373*j,A=Math.max(0,k-.5*(j%2))*L/count,B=Math.min(count,k+1-.5*(j%2))*L/count-.021;
        b.quad(end(A,h),end(B,h),end(B,h+.355),end(A,h+.355),stone[1+(j+k*5)%4],-13);
      }
    }
  }
  terrace(-8.85,8.032,-8.434,1.381,top);
  // Stone treads follow the change of level between paved areas.
  function flight(x,z,X,Z,w,h,H,count){
    const side=x===X;
    for(let i=0;i<count;i++){
      const t=(i+.5)/count,y=mix(h,H,(i+.56)/count),a=mix(x,X,t),v=mix(z,Z,t);
      const W=side?w:abs(X-x)/count,D=side?abs(Z-z)/count:w;
      box(a,y-2.58,v,W,5.143,D,grey);
      cap(a,y,v,W+.002,D+.002,stone[(i*7+1)%6]);
    }
  }
  // A lower terrace north of the well. The two small settling basins have
  // a notch in the common wall, with a separate, larger pond downstream.
  terrace(-3.62,12.03,-23.17,-14.17,lower);
  terrace(-2.15,3.476,-14.17,-11.604,lower);
  flight(.672,-8.434,.672,-11.604,4.516,top,lower,8);
  for(const s of [-1,1]){
    const u=.672+2.304*s;
    b.bar([u,top+.077,-8.434],[u,lower+.082,-11.604],.217,.187,0x787d71);
  }
  flight(.475,1.38,.475,4.621,2.705,top,height(.475,4.62)+.111,12);
  flight(8.027,-2.467,14.224,-2.467,3.276,top,height(14.224,-2.467)+.148,22);
  flight(-8.85,-3.4,-12.28,-3.4,2.218,top,height(-12.28,-3.4)+.182,5);
  const coping=(x,z,w,d,h)=>{
    const n=l?Math.ceil(Math.max(w,d)/.968):1;
    box(x,(lower+h)*.5-.019,z,w,h-lower+.027,d,0x49584e);
    for(let i=0;i<n;i++){
      const u=x+(w>d?w:0)*((i+.5)/n-.5),v=z+(w>d?0:d)*((i+.5)/n-.5);
      const W=w>d?w/n-.011:w,D=w>d?d:d/n-.011;
      box(u,h-.083,v,W,.177,D,stone[(i+2)%6]);
      cap(u,h+.011,v,W+.003,D+.003,i%2?0xbab9ad:0xb1b1a2);
      if(!l)continue;
      const Y=h-.154;
      for(const s of [-1,1]){
        const p=(t,f)=>[u+(w>d?t*W*.5:s*(W*.5+.002)),Y+f,v+(w>d?s*(D*.5+.002):t*D*.5)];
        b.quad(p(-1,-.066),p(1,-.066),p(1,.047),p(-1,.051),0x697264,-13);
      }
    }
  };
  const end=.81;
  for(const s of [-1,1]){
    if(s<0)coping(-1.617,-19,.185,1.982,end);
    coping(1.617,-19+s*.551,.185,.88,end);
    coping(0,-19+s*.892,3.061,.198,end);
    coping(0,-19+s*.449,.186,.695,end);
    cap(s*.806,.688,-19,1.444,1.618,0x52837c,-11);
  }
  box(0,.482,-19,.179,.237,.229,0x546259);
  cap(0,.688,-19,.176,.208,0x4d7e69,-11);
  // Damp streaks and a quiet inlet. No exposed pipe across the site.
  if(l)for(let i=0;i<12;i++){
    const u=-1.36+.086*i;
    b.tri([u,.662,-18.212],[u+.073,.663,-18.212],[u+.042,.726+.04*sin(27*i),-18.212],0x4b5945,-13);
  }
  const X=6.573;
  cap(X,.521,-19,8.033,6.019,0x478a7b,-11);
  for(const s of [-1,1]){
    if(s>0)coping(X+4.142,-19,.288,6.59,.669);
    coping(X-4.142,-19+s*1.703,.288,3.187,.669);
    coping(X,-19+s*3.142,8.01,.291,.669);
  }
  // A recessed, stone-lined connection towards the pond.
  box(2.046,.423,-19,1.07,.166,.299,0x475c51);
  for(const s of [-1,1]){
    coping(2.005,-19+s*.169,.592,.114,.665);
    const rim=(x,h)=>[x,h,-19+s*.112];
    b.quad(rim(1.512,.688),rim(2.575,.52),rim(2.575,.492),rim(1.512,.492),0x4f6656,-13);
  }
  b.quad([1.516,.688,-19.112],[1.516,.688,-18.888],[2.592,.521,-18.888],[2.592,.521,-19.112],0x526e61,-11);
  if(l)for(let i=0;i<17;i++){
    const t=2.946+i*.441;
    cap(t,.526,-19+2.488*cos(i*4.322),.069+.133*sin(i)**2,.018,0x6b9a87,-4);
  }
  // The spring coping is a curved stone grille. The two sides of each
  // volute follow concentric cylinders, with open space around the curls.
  const n=[24,48,96][l],tau=2*PI;
  const pos=(a,r,h)=>[-r*cos(a),h,-2+r*sin(a)];
  const w=1.905;
  for(let i=0;i<n;i++){
    const p=(r,h)=>pos(i*tau/n,r,h),q=(r,h)=>pos((i+1)*tau/n,r,h);
    const part=(r,h,R,H,c,f=false)=>b.quad(p(r,h),q(r,h),q(R,H),p(R,H),c,f);
    const a=Math.floor(12*i/n),shade=stone[(a+1)%5];
    if(abs(i-n/2+.5)>n/24){
      part(1.643,1.658,1.643,1.785,0x696e64,-13);
      part(1.643,1.785,1.536,1.849,shade,.49);
      part(1.536,1.849,1.514,1.963,0x878980,-13);
      part(1.514,1.963,1.437,2.034,0xb3b1a7);
      part(1.437,2.034,1.2,2.034,shade,.69);
      part(1.2,2.034,1.2,1.941,0x777b72,-13);
      part(1.2,1.941,1.2,1.873,0x3e5144,-13);
    }else{
      part(1.2,1.875,1.643,1.875,0x48564a,-13);
      part(1.2,w,1.643,w+.002,0x355249,-11);
    }
    b.tri(p(1.2,w),q(1.2,w),[0,w,-2],0x408178,-11);
    if(i<n/3||i>=n-n/3){
      part(1.244,2.466,1.437,2.466,grey);
      part(1.437,2.466,1.471,2.53,shade,-13);
      part(1.471,2.53,1.448,2.591,0xc0bfb1);
      part(1.448,2.591,1.231,2.591,a%3?0xb4b5ad:0xc2bfb5,true);
      part(1.231,2.591,1.201,2.532,shade);
      part(1.201,2.532,1.244,2.466,0x787c73,-13);
    }
  }
  const scroll=(theta,path,r,colour)=>{
    let prev;
    for(let j=0;j<path.length;j++){
      const [u,v]=path[j],a=path[Math.max(0,j-1)],d=path[Math.min(path.length-1,j+1)];
      const dx=d[0]-a[0],dy=d[1]-a[1],f=r/Math.hypot(dx,dy)*(j===path.length-1?.79:1);
      const p=(s,t)=>pos(theta+(u+s*dy*f)/1.34,1.34+t,2.252+v-dx*f*s);
      const ring=[p(1,.061),p(.68,.09),p(-.68,.09),p(-1,.061),p(-1,-.084),p(1,-.084)];
      if(prev)for(let i=0;i<6;i++){
        const k=(i+1)%6;
        b.quad(prev[i],prev[k],ring[k],ring[i],i===2?0xa7a89d:colour,-13);
      }
      if(!j||j===path.length-1)b.quad(ring[0],ring[3],ring[4],ring[5],colour);
      prev=ring;
    }
  };
  for(let i=-4;i<=4;i++){
    const a=i*PI/6;
    scroll(a,[[0,-.229],[0,.242]],.056,0x9a9d94);
    for(const s of [-1,1])if(l&&i*s<4){
      scroll(a,[[0,-.193],[s*.142,-.151],[s*.261,-.092],[s*.291,.024],
        [s*.258,.124],[s*.174,.17],[s*.085,.124],[s*.081,.052],[s*.147,.015],[s*.188,.062]],.039,0xa6a8a0);
      if(l===2)scroll(a,[[s*.15,-.21],[s*.29,-.165],[s*.352,-.052]],.033,0x8f938c);
    }
    if(i%2===0)b.lathe(8,[[1.936,.135,grey],[2.119,.101,0xa6a799],[2.533,.088,grey],
      [2.565,.111,0xaaa99e],[2.638,.123,0xbbbfb3,true],[2.679,.062]],-1.344*cos(a),-2+1.344*sin(a));
  }
  gardenStone(b,l,height);
  teaRoom(b,l);
}

// Irregular, bedded garden stones with ferns and a few slender bamboo culms.
function gardenStone(b,l,height){
  const colors=[0x686d63,0x82877e,0x858a7d,0x919086,0x737c71,0x7b8275];
  const rock=(x,y,z,w,h,d,k)=>{
    const n=l?9:6;
    const p=(i,j)=>{
      const a=i*2*PI/n+.083*j+.29*k;
      const f=[.874,1,.81,.534][j]*(1+.152*cos(7*a+k)+.093*sin(4*a-j));
      return [x+w*(f*cos(a)-j*.05),y+h*([-.46,.389,.816,1][j]+.076*cos(3*a+k)),z+d*(f*sin(a)+j*.049)];
    };
    for(let i=0;i<n;i++){
      for(let j=0;j<3;j++){
        b.tri(p(i,j),p(i+1,j),p(i,j+1),colors[(k+i+2*j)%6],j===2?.52:-13);
        b.tri(p(i+1,j),p(i+1,j+1),p(i,j+1),colors[(k+i+3*j)%6],-13);
      }
      b.tri(p(i,3),p(i+1,3),[x-.16*w,y+h*1.047,z+.127*d],k%3?0x949687:0x74805e,.891);
    }
  };
  const leaves=(x,y,z,r,k)=>{
    const n=l===2?27:10;
    for(let i=0;i<n;i++){
      const a=i*2.4+k,c=cos(a),s=sin(a),w=r*(.52+.57*sin(k+i*.625)**2);
      const pa=(u,f,h)=>[x+w*u*c-r*f*s,y+w*h,z+w*u*s+r*f*c];
      const h=.51+.28*cos(i*19),e=pa(.96,0,h*.54),q=pa(.48,0,h);
      for(const t of [-1,1]){
        const v=pa(.51,.139*t,h*.81),col=[0x315a35,0x53743c,0x718c48,0x446f42][(k+i+(t>0?1:0))%4];
        b.tri([x,y,z],q,v,col,i%3?-2:-1);b.tri(v,q,e,col,i%3?-2:-1);
      }
    }
  };
  // Keep the stone lips behind the opening, just at its upstream end.
  for(const [i,[x,y,z,w,h,d]] of [
    [-3.47,1.557,-2.634,1.722,3.615,1.323],[-2.718,1.64,-3.743,1.231,2.18,1.181],
    [-2.17,1.642,-2.073,.735,1.94,1.071],[-1.657,1.722,-2.557,.42,.656,.428],
    [-1.718,1.723,-1.402,.506,.683,.373],[-2.718,2.578,-1.845,1.026,.956,1.11],
    [-2.754,1.554,-.576,1.103,1.049,1.146],[-3.685,1.464,-1.307,1.038,1.877,1.163],
    [-4.724,1.448,-2.387,1.687,2.167,1.482],[-4.637,1.414,-.595,1.056,1.219,1.309],
    [-1.742,2.163,-1.898,.519,.452,.678],[-1.985,1.613,-3.446,.665,.86,.591],
    [-1.777,1.627,-.662,.734,.559,.707],[-6,1.171,-2.942,1.543,1.342,.948],
    [-1.39,1.736,-3.191,.495,.962,.52],[-1.306,1.645,-.883,.497,.859,.556],[-3.724,4.77,-2.47,.934,1.118,.987],[-3.236,4.35,-2.848,.642,.671,.94]
  ].entries()){
    rock(-x,y,z,w,h,d,i);
    if(l)leaves(-x+.113*w,y+.965*h,z+.083*d,w*.541,i);
  }
  if(l){
    // A shaded cleft on the upstream side, with a small wet sill at water level.
    for(const sign of [-1,1]){
      const pt=(r,h)=>[r*cos(PI/12),h,-2+sign*r*sin(PI/12)];
      b.quad(pt(1.2,1.874),pt(1.2,2.034),pt(1.43,2.034),pt(1.643,1.873),0x727b6d,-13);
    }
    b.quad([1.371,1.917,-2.252],[1.366,1.917,-1.651],[1.362,2.263,-1.631],[1.367,2.206,-2.231],0x344037,-13);
    for(let i=0;i<22;i++){
      const x=-2.06-.313*(i%10),z=-.472+.146*(i%5);
      leaves(-x,1.68,z,.376+.298*cos(i)**2,i);
    }
    for(let j=0;j<9;j++){
      const x=6.337+.577*sin(2.2*j),z=-2.684+.282*j;
      rock(x,1.648,z,.533,.292+.214*sin(3.577*j),.426,j);
      leaves(x,1.758,z,.627,j);
    }
    for(const [i,[u,v]] of [[-6.63,-2.244],[-5.937,-.89],[-7.191,-1.923],[-6.49,-1.682],
          [-6.911,-2.64],[-6.312,-1.433],[-4.126,-2.473],[-3.963,-3.141]].entries()){
      const h=3.447+2.486*sin(i*5)**2,dx=cos(3*i)*.732;
      const at=t=>[-u+dx*t*t,1.658+h*t,v+.414*sin(i*3.7)*t*t];
      const nodes=14;
      for(let j=0;j<nodes;j++){
        const a=at(j/nodes),c=at((j+1)/nodes);
        b.bar(a,c,.087-.003*j,.087-.003*j,j%2?0x586037:0x676e3f);
        if(l===2)b.lathe(6,[[c[1]-.016,.068-.002*j,0x9b9c66],[c[1]+.008,.056-.002*j]],c[0],c[2]);
        if(j<4)continue;
        const t=3.72*i+2.39*j,px=cos(t),pz=sin(t),f=1.294-.058*j;
        const tip=[c[0]+px*f,c[1]+.43,c[2]+pz*f];
        b.bar(c,tip,.027,.023,0x546040,false);
        for(let k=0;k<(l===2?19:8);k++){
          const g=.36+.64*k/19,x=c[0]+px*g*f,z=c[2]+pz*g*f,y=c[1]+.43*g,r=t+1.717*sin(k*5);
          const S=sin(r),C=cos(r),L=.278+.349*cos(i+j+k)**2;
          const m=[x+.416*L*C-.061*S,y+.018,z+.416*L*S+.061*C],p=[x+L*C,y-L*(.45+.469*cos(k)),z+L*S];
          b.tri([x,y,z],m,p,k%2?0x547a46:0x3b6242,-2);
          b.tri([x,y,z],[x+.436*L*C+.041*S,y+.019,z+.436*L*S-.041*C],p,k%2?0x6b884d:0x466e43,k%3?-2:-1);
        }
      }
    }
  }
  const shrub=(u,v,y,w,h,k)=>{
    const n=l===2?8:5;
    const pt=(i,j)=>{
      const a=i*2*PI/n+.156*j+k,t=w*[.62,1,.72][j]*(1+.122*sin(a*5+k));
      return [u+t*sin(a),y+h*([-.36,.39,.83][j]+.115*sin(a*3+k+j)),v+t*cos(a)];
    };
    const c=[0x4d6b36,0x4d7439,0x697e41,0x526e3c,0x658145][k%5];
    for(let i=0;i<n;i++){
      b.quad(pt(i,0),pt(i+1,0),pt(i+1,1),pt(i,1),0x42523a,-6);
      b.quad(pt(i,1),pt(i+1,1),pt(i+1,2),pt(i,2),c,-6);
      b.tri(pt(i,2),pt(i+1,2),[u,y+h,v],c,-6);
    }
  };
  for(const [k,[x,z,r,dx,dz]] of [[-12.38,-3,1.18,.51,1],[-11.42,-6.43,1.44,1,.37],
      [-16.993,-1.447,1.12,.35,1.41],[-13.293,.106,.871,.28,1.03],[-10.152,.43,.775,1,.91],
      [11.47,-7.191,1.269,.976,.8],[7.839,-9.731,1.472,1.31,.39],[15.034,-5.873,1.058,1.339,.452],
      [19.02,-4.081,.888,.475,1.231],[22.911,-2.163,.89,.413,1.645],[9.693,.612,.87,1.68,.618],
      [-4.379,8.653,.779,.447,1.133],[-1.078,9.276,1.047,1.35,.392],[-10.673,8.923,1.232,1.3,.341],
      [-8.278,1.847,.843,1.733,.252],[4.312,2.145,.876,1.59,.33],[13.207,-10.243,1.15,1,1.7]].entries()){
    for(let i=0;i<(l?13:4);i++){
      const t=2.407*i+k,u=x+r*dx*cos(t)*sqrt(i/4),v=z+r*dz*sin(t)*sqrt(i/4);
      if((abs(u+15)<1.39||abs(u-21)<1.59)&&(v> -7&&v<3))continue;
      if(abs(u+12.65)<1.144&&v> -4.4&&v<3.22)continue;
      if(abs(u+6)<1.32&&v>4)continue;
      if(abs(v+3.4)<1.327&&u> -12.4&&u< -8.7)continue;
      if(abs(v+2.467)<1.712&&u>7.6&&u<14.093)continue;
      if(v>2.98&&v<6.5&&u> -11&&u<12)continue;
      if(u>7.73&&u<14.6&&v> -5.04&&v<.17)continue;
      const R=r*(.616+.372*sin(i*11+k)**2);
      shrub(u,v,height(u,v),R,R*(1.16+.45*cos(i*7)**2),i+k);
    }
  }
  // Blend the north and east banks into the existing hillside.
  for(let i=0;i<55;i++){
    const x=i<13?12.34+.438*cos(5*i):i<25?-3.926+.356*cos(i*3):i<38?3.362+.717*(i-25):i<48?3.349+.513*(i-38):-2.563-.938*(i-48);
    const z=i<13?-22.873+.739*i:i<25?-22.543+.758*(i-13):i<38?-13.916+.381*sin(i):i<48?-8.771:-8.825;
    const y=height(x,z),Y=i>=38?1.594:.436,r=Y-y+.376+.326*sin(i*2.584);
    rock(x,y-.15,z,.723+.221*sin(i),r,.809,i+3);
    shrub(x,z,Y-.257,.775+.279*sin(i*12),.493+.667*cos(3*i)**2,i+39);
    if(l&&i%2)leaves(x+.266,Y+.01,z+.484,.714,i);
  }
  for(const s of [-1,1])for(let i=0;i<7;i++){
    const z=-13.76+i*.837,x=.672+s*(2.927+.255*sin(i*4)),y=height(x,z),h=.75+.236*i;
    rock(x,y-.26,z,.747,h-y,.836,i+29);
    shrub(x,z,h-.478,.692,.508+.707*cos(i*3.384)**2,i);
  }
  for(let i=0;i<8;i++){
    const z=-21.584+.769*i,x=10.99+.136*cos(i*17);
    if(i!==3)rock(x,.288,z,.59,.696+.448*sin(i)**2,.703,i+84);
    if(l)leaves(x-.253,.682,z,.737+.291*cos(i*5),i+6);
  }
  // Conceal exposed terrace foundations without covering the approach.
  for(let i=0;i<38;i++){
    const x=i<20?-8.58+i*.372:i<33?2.244+(i-20)*.484:9.024+1.037*(i-33);
    const z=i<33?1.921+.262*cos(i*.8):-.115+.112*cos(i);
    const y=height(x,z),h=(x<8.032?1.789:1.54-.646*(x-8))-y;
    rock(x,y-.246,z,.843+.156*cos(i*34),h+.34+.475*cos(i*19),.676+.19*sin(i*3),i);
    if(l){
      const root=y+h*.17;
      shrub(x,z+.514,root,.61+.235*sin(i*3),.817+.648*cos(i*6.7)**2,i+7);
      if(i%3)shrub(x-.184,z+.18,root+.438,.728,h*.687+.286,i);
    }
    if(l)leaves(x,y+h+.131,z+.039,.716+.3*sin(i)**2,i);
  }
  for(let i=0;i<18;i++){
    const x=8.342+.409*(i%3),z=i<12?-8.23+i*.379:-.56+.319*(i-12);
    if(z<-.81&&z> -4.858)continue;
    const y=height(x,z),h=1.673-y+.41*sin(i)**2;
    rock(x,y-.2,z,.814,h,.822,i);
    shrub(x+.364,z,y,.897,h*.697,i+5);
    if(l)leaves(x,y+h-.276,z,.73,i);
  }
}

function teaRoom(b,l){
  const oak=0x664432,base=1.683;
  const beam=(x,y,z,w,h,d,c)=>b.bar([x-w/2,y,z],[x+w/2,y,z],d,h,c);
  // An open veranda on the uphill approach, kept clear of the path.
  gardenRoof(b,l,-4.237,4.778,-7.233,9.214,4.914,1.783,3.211,oak,0x414d49);
  beam(-4.237,3.165,-8.251,8.38,3.031,.278,0xd7d3c3);
  beam(-8.282,3.166,-6.898,.204,3,2.757,0xcac9b9);
  for(const s of [-1,1]){
    beam(-4.206,4.571,-6.843+s*1.308,8.593,.303,.211,oak);
    beam(-4.206+s*4.032,4.537,-6.843,.211,.281,3.061,oak);
  }
  for(let i=0;i<4;i++){
    const u=-8.217+i*2.667;
    post(b,l,u,base,-5.563,3.245,.119,oak);
    post(b,l,u,base,-8.119,3.245,.119,oak);
    if(i===3)break;
    beam(u+1.337,3.324,-8.055,2.446,1.888,.184,0x3f4742);
    beam(u+1.337,2.367,-7.956,2.552,.142,.228,0x775139);
    if(l){
      for(let j=0;j<15;j++)beam(u+.214+.16*j,3.409,-7.917,.038,1.958,.071,oak);
      for(const y of [2.636,3.056,3.892,4.296])beam(u+1.33,y,-7.917,2.419,.062,.088,0x8e6b48);
    }
    const x=u+1.319,z=-6.461;
    b.lathe(12,[[base,.24,oak],[1.75,.246,oak],[1.818,.119,oak],[2.231,.109,oak],[2.293,.313,oak],
      [2.342,.452,0x4a3226],[2.406,.458,0x885f3f],[2.43,.434,0x946c47]],x,z);
    for(const s of [-1,1]){
      b.lathe(9,[[base,.183,0x634630],[1.769,.171,oak],[1.938,.122,oak],[2.021,.196,oak],[2.069,.208,0x865f3e]],x+.757*s,z-.021);
    }
    if(l!==2)continue;
    const clay=0x8d4b32;
    b.lathe(12,[[2.43,.084,clay],[2.501,.139,clay],[2.569,.113,clay],[2.608,.083,0x683b29],[2.615,.103,clay],[2.642,.042,clay],[2.674,.024]],x,z);
    b.bar([x-.095,2.479,z],[x-.207,2.576,z+.058],.057,.065,clay);
    b.bar([x-.193,2.561,z+.054],[x-.249,2.584,z+.061],.044,.037,clay);
    for(let k=0;k<8;k++){
      const at=q=>[x+.111+.086*sin(.3927*q),2.533+.066*cos(.3927*q),z];
      b.bar(at(k),at(k+1),.017,.02,clay);
    }
    for(const s of [-1,1]){
      b.lathe(12,[[2.434,.049,0xe5e2ce],[2.443,.088,0xb3bfae],[2.454,.074,0xe8ebdb],
        [2.462,.043,0xd5dac7],[2.518,.063,0xf7f3dc],[2.519,.053,0xb1a862],[2.512,.053,0xb1a862]],x+s*.199,z+.169);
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
  const clear=(x,z)=>!(x> -5&&x<13.2&&z< -7.6&&z> -23.65)&&!homes.some(([u,v,w])=>abs(x-u)<w/2+1.1&&(z-v)*(v>0?-1:1)<7.6&&(z-v)*(v>0?-1:1)>-5.15)&&!(abs(x)<11&&abs(z+2)<9);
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
      geo.travel.mark(x-4.15,z-7.216,5.26,base+6.98);
      for(const [u,v,w] of homes){
        geo.travel.mark(x+u,z+v,w*.7,base+houseLevel(h,u,v,w)+7.6);
        geo.shadow(x+u,z+v,w*.72);
      }
    }
    const piece=stoneLOD(name,(b,lod)=>build(b,lod,h,rocks),[345,920],[225,580]);
    piece.position.set(x,base,z);scene.add(piece);
  }
}
