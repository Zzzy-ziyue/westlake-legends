import {stoneLOD} from './architecture.js';
import {sanctuary,banner,block,pad} from './temples.js';
const stone=0xaea797,cream=0xe5d7b6,red=0x972e1d,tile=0x384a4a;

function install(scene,name,x,h,z,build,sign,near=136){
  const model=stoneLOD(name,build,[near,820],[near*.62,545],
    sign?(node,l)=>{if(l)banner(sign,node)}:undefined);
  model.position.set(x,h,z);
  scene.add(model);
}

function floor(b,l,x,y,z,w,d,depth){
  block(b,x,y-depth/2-.03,z,w,depth,d,stone);
  pad(b,x,y,z,w,d,0xbeb9a6);
  if(l===2){
    const nx=Math.round(w/3),nz=Math.round(d/2);
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      pad(b,x+w*((i+.5)/nx-.5),y+.012,z+d*((j+.5)/nz-.5),w/nx-.048,d/nz-.04,
        [0xc9c6b9,0xc4bfac,0xd1cbb9][(i*i+j*j+i)%3]);
    }
  }
}

// Small edge buildings are schematic so the central halls remain legible.
function gallery(b,l,x,y,z,d,direction){
  const w=5.6;
  block(b,x,y+1.87,z,w,3.74,d,cream);
  for(const s of [-1,1]){
    const X=x+s*(w/2+.05);
    b.quad([x,y+5.74,z-d/2-.81],[X+s*.96,y+3.88,z-d/2-.81],
      [X+s*.96,y+3.88,z+d/2+.81],[x,y+5.74,z+d/2+.81],tile,true);
    block(b,X+s*.72,y+3.66,z,.48,.43,d+1.62,red);
    b.tri([x-w/2,y+3.68,z+s*d/2],[x+w/2,y+3.68,z+s*d/2],[x,y+5.78,z+s*d/2],cream);
  }
  block(b,x,y+5.83,z,.38,.38,d+2.12,0x5f6a67);
  if(!l)return;
  const k=Math.ceil(d/3.6);
  for(let j=0;j<k;j++){
    const Z=z+((j+.5)/k-.5)*d;
    block(b,x+direction*2.82,y+2,Z,.16,2.53,d/k-.37,0x472e21);
    block(b,x+direction*3.41,y+1.91,Z+d/k/2,.23,3.82,.23,red);
    if(l===2)for(let i=-2;i<=2;i++)block(b,x+direction*2.95,y+2,Z+.41*i,.11,2.55,.08,red);
  }
}


// Reuse the seasonal grove shader for trees rooted on the added surfaces.
function plant(geo,x,y,z,h,type){
  const seed=.11+.73*abs(sin(x*7.788+z*3.353));
  geo.templePlants.push([x,y,z,h,type,seed]);
  geo.travel.mark(x,z,h*.45,y+h*1.12);
}
// Each section is [fraction of height, radius, colour on its upper side, snow].
// Irregular perimeters keep the rock lips and leaves away from perfect circles.
const {cos,sin,PI,abs,max,min,ceil}=Math;
function strata(b,n,x,y,z,w,h,d,profile,seed=1,lean=0){
  const rings=profile.map(([p,r],j)=>Array.from({length:n},(_,i)=>{
    const a=i*PI*2/n+seed;
    const q=r*(1+.125*sin(a*3+seed)+.062*sin(a*7+j));
    return [x+w*(q*cos(a)+p*lean),y+h*(p+.043*sin(a*3+seed+j*.5)),z+d*q*sin(a)];
  }));
  for(let i=0;i<n;i++){
    const k=(i+1)%n,top=rings.at(-1);
    for(let j=1;j<rings.length;j++){
      const p=rings[j-1],q=rings[j];
      b.quad(p[i],p[k],q[k],q[i],profile[j-1][2],profile[j-1][3]);
    }
    b.tri(top[i],top[k],[x+w*lean,y+h*profile.at(-1)[0],z],profile.at(-1)[2],true);
  }
}
function brush(b,l,x,y,z,r,k){
  const tone=[0x557847,0x618448,0x476840,0x72934f,0x577945][k%5];
  strata(b,l?7:5,x,y,z,r,r,r*.84,[[-.24,.69,0x384e2d],[.35,1,tone],[.6,.7,tone,true],[.72,.33,0x809658]],k);
  if(l===2)for(let j=0;j<8;j++){
    const t=j*2.4+k,X=x+cos(t)*r*.67,Z=z+sin(t)*r*.57;
    for(let i=0;i<3;i++){
      const a=t+i*2.1,u=r*cos(a),v=r*sin(a),Y=y+r*(.4+.16*sin(t));
      b.quad([X,Y,Z],[X+u*.26+v*.12,Y+r*.23,Z+v*.26-u*.12],[X+u*.48,Y+r*.37,Z+v*.48],
        [X+u*.26-v*.12,Y+r*.16,Z+v*.26+u*.12],i?0x749052:0x4f7738);
    }
  }
}
function pine(b,l,x,y,z,r,k){
  const a=k*2.4;
  b.bar([x,y-.48*r,z],[x+r*.1,y+r*.91,z],.067*r,.069*r,0x594739);
  const n=l?5:3;
  for(let i=0;i<n;i++){
    const h=r*(.56+i*.45/n),w=r*(.37-i*.106/n),t=a+i*2.4;
    const X=x+.1*r+w*.64*cos(t),Z=z+w*.66*sin(t);
    b.bar([x+r*.05,y+h-r*.17,z],[X,y+h,Z],.045*r,.047*r,0x61482d);
    const tone=[0x426848,0x517548,0x456447,0x678956][(k+i)%4];
    strata(b,l?8:5,X,y+h,Z,w,w*1.06,w*.88,[[-.46,.27,0x374d38],[-.14,.91,0x3b5d3b],[.14,1,tone,true],[.42,.53,tone]],t);
  }
}

// Sample a bank in parallel strips. All four sides end below terrain.
// For a flight of terraces the short ends of the strips share their toes.
function slope(b,l,geo,X,Y,Z,a,c,s,t,run,base=0,grade){
  const n=ceil(Math.hypot(a[0]-c[0],a[1]-c[1])/(l?3.3:6));
  const point=(i,j)=>{
    const x=a[0]+(c[0]-a[0])*i/n,z=a[1]+(c[1]-a[1])*i/n;
    if(!j)return [x,base,z];
    const u=(j-1)/4,r=.24+u*(run-.24+1.3*sin(.2*z+.3*x));
    const U=x+s*r,V=z+t*r,foot=geo.ground(X+U,Z+V)-Y;
    const root=grade?grade(z)-2.94:base-1.85;
    const y=root*(1-u)+(base+foot-2.41)*u+(1.21*sin(.21*x+.26*z)+.57*cos(3*u+z+x))*sin(PI*u);
    return [U,y,V];
  };
  for(let i=0;i<n;i++){
    for(let j=0;j<5;j++){
      const p=point(i,j),q=point(i+1,j),r=point(i+1,j+1),v=point(i,j+1);
      const tone=[0x717e4a,0x6e7b47,0x798352,0x6b7947,0x76804e][(i+2*j)%5];
      b.quad(p,q,r,v,j?tone:0x968e7f,!!j);
      if(j===0&&l){
        for(let k=0;k<3;k++){
          const line=(u,h)=>[p[0]+(q[0]-p[0])*u+s*(.04+.13*h),base-h,p[2]+(q[2]-p[2])*u+t*(.04+.13*h)];
          const h=k*.61;
          b.quad(line(.01,h+.02),line(.99,h+.02),line(.99,h+.58),line(.01,h+.58),[0xa29e90,0xb3ac9b,0xaba592][(i+k)%3]);
        }
      }
      if(j>=1&&j<=4){
        const k=Math.floor(abs(p[0]*5+p[2]*17)+j*7);
        const [x,y,z]=p.map((v,t)=>v*.56+q[t]*.44),bend=sin(k*2.39);
        if(l&&(k%5<=1||j===2&&k%4!==0)){
          const size=(grade?2.9:1.87)+.6*bend;
          if(k%7===0)strata(b,7,x,y-size*1.35,z,size,size*1.89,size*.88,
            [[-.87,.97,0x727367],[.7,1,0x979688,true],[1,.64,stone]],k);
          else brush(b,1,x,y-size*.23,z,size,k);
        }
        if(grade&&j>1&&k%19===0)pine(b,l,x,y-.65,z,10.3+3*bend,k);
      }
    }
  }
  for(const i of [0,n])for(let j=0;j<5;j++){
    if(grade&&(i===0?a[1]>-135.99:c[1]<108.99))continue;
    const p=point(i,j),q=point(i,j+1);
    b.quad(p,q,[q[0],-50,q[2]],[p[0],-50,p[2]],j?0x707b4d:stone);
  }
}
function gardenWall(b,l,x,y,z,dx,dz){
  const end=(u,h)=>[x+dx*u,y+h,z+dz*u];
  b.bar(end(0,.99),end(1,.99),.57,2.02,0xe3c58a);
  b.bar(end(0,.22),end(1,.22),.68,.48,0x827b6e);
  for(const s of [-1,1]){
    const p=u=>[x+dx*u+(dz?.57*s:0),y+2,z+dz*u+(dx?.57*s:0)];
    b.quad(p(0),p(1),end(1,2.37),end(0,2.37),tile,true);
    if(l)b.bar(p(0),p(1),.12,.21,0x4d5957);
  }
  b.bar(end(0,2.35),end(1,2.35),.2,.19,0x596b66);
}
// Flights turn on level landings, keeping individual risers below 23 cm.
function flight(b,l,x,y,z,dx,dz,drop,width){
  const run=Math.hypot(dx,dz),n=l?ceil(drop/.22):3;
  const p=(t,k,h)=>[x+t*dx+k*dz/run,y+h,z+t*dz-k*dx/run],half=width/2;
  for(let j=0;j<n;j++){
    const a=j/n,c=(j+1)/n,h=-drop*a;
    b.quad(p(a,half,h),p(a,-half,h),p(c,-half,h),p(c,half,h),0xcac9bc,true);
    b.quad(p(c,half,h),p(c,-half,h),p(c,-half,-c*drop),p(c,half,-c*drop),0xa4a18d);
    for(const s of [-half,half])b.quad(p(a,s,h),p(c,s,h),p(c,s,-drop-.2),p(a,s,-drop-.2),0x999589);
  }
  for(const s of [-half,half]){
    b.bar(p(0,s,.04),p(1,s,.04-drop),.38,.51,0xb8b6aa);
    if(!l)continue;
    b.bar(p(0,s,.88),p(1,s,.88-drop),.21,.24,0xd1ccb9);
    const count=ceil(run/2.45);
    for(let i=0;i<=count;i++)b.bar(p(i/count,s,-drop*i/count),p(i/count,s,1.15-drop*i/count),.29,.29,0xc6c4b0);
  }
}

function monastery(scene,geo){
  const x=-4635,H=125,Z=220,w=38;
  // The five axial halls and seven-bay triple eaves follow Lingyin Temple's
  // account. Court levels and auxiliary ranges are fitted to the local DEM.
  const rows=[
    ['天王殿',302,115,31,18,5,[[6.4,1.88],[11,5]],286,320],
    ['大雄宝殿',244,125,50,34,7,[[10,2.7],[16,2.6],[23.8,8.56]],221,269],
    ['药师殿',189,137,41,25,7,[[8,2.29],[14,6.1]],172,208],
    ['直指堂',143,154,34,20,5,[[7.8,2.21],[13,5.2]],129,159],
    ['华严殿',99,175,38,23,5,[[8.2,2.14],[14,6.2]],84,115]
  ];
  for(const [i,[name,z,h,width,depth,count,tiers,a,c]] of rows.entries()){
    geo.reserves.push([x,z,46,(c-a)*.94+12]);
    geo.travel.mark(x,z,Math.hypot(width,depth)*.52,h+tiers.at(-1)[0]+tiers.at(-1)[1]+2);
    geo.shadow(x,z,width*.7,depth*.8);
    for(const s of [-1,1])geo.travel.mark(x+32*s,z,19,h+6.3);
    const sign=i===1?['大雄宝殿',20.12,12.66,9.5,3]:null;
    install(scene,'灵隐寺 · '+name,x,h,z,(b,l)=>{
      sanctuary(b,l,{width,depth,count,tiers,ochre:true,stairs:[1.6,1.28,2.66]});
    },sign,i===1?244:106);
  }
    const grades=[];
    for(const [i,[,z,h,,,,,a,c]] of rows.entries()){
      const stop=i?rows[i-1][7]:329,flights=[2,3,3,4,5][i];
      const rise=(h-(i?rows[i-1][2]:112))/flights;
      grades.push([a,h-1.28],[c,h-1.28-rise*.5]);
      for(let j=1;j<flights;j++)grades.push([c+(stop-c)*j/flights,h-1.28-rise*(j+.5)]);
    }
    grades.push([329,110.72]);grades.sort((a,b)=>a[0]-b[0]);
    const grade=z=>{
      const i=grades.findIndex(([a])=>a>=z+Z);
      if(i<=0)return grades[i<0?grades.length-1:0][1]-H;
      const [a,u]=grades[i-1],[c,v]=grades[i];
      return u+(v-u)*(z+Z-a)/(c-a)-H;
    };
  for(let i=0;i<212;i++){
    const z=88+(i*.618034%1)*239,s=i%2?1:-1;
    const u=.18+.7*abs(sin(i*7.64)),dx=w+.24+u*((s>0?27:15)-.24);
    const X=x+s*dx,foot=geo.ground(X,z),crest=grade(z-Z)+H-2.94;
    const h=(i%3===0?7.4:4.3)+(i%5===1?7:2.5)*abs(cos(i*2.167));
    plant(geo,X,max(foot-.73,crest*(1-u)+(foot-2.42)*u-1.54),z,h,i%4===1?5:i%3===1?1:6);
  }
  install(scene,'灵隐寺 · 连院台地',x,H,Z,(b,l)=>{
    const terrace=(a,c,y,drop)=>{
      const d=c-a,z=(c+a)/2;
      pad(b,0,y,z,2*w,d,0xb6b09e);
      b.quad([-w,y,c],[w,y,c],[w,y-drop-.1,c],[-w,y-drop-.1,c],0x88857b);
      if(l){
        const n=drop<.06?0:ceil(drop/.76);
        for(let i=0;i<n;i++){
          const h=y-drop*i/n,t=h-drop/n+.049;
          for(let j=-w;j<w;){
            const k=min(w,j+(j===-w&&i%2?1.52:3.1));
            b.quad([j,h,c+.02],[k-.036,h,c+.02],[k-.036,t,c+.02],[j,t,c+.02],
              [0x9b9484,0xada998,0xa8a18b,0xb0a894][(Math.floor(j+w)+i)%4]);j=k;
          }
        }
      }
      for(const s of [-1,1]){
        slope(b,l,geo,x,H+y,Z,[s*w,a],[s*w,c],s,0,s<0?15:27,y,grade);
        gardenWall(b,l,s*(w-1),y,a,0,d);
      }
    };
    for(const [i,[,z0,h,width,depth,,,a0,c0]] of rows.entries()){
      const a=a0-Z,c=c0-Z,y=h-H-1.28,z=z0-Z;
      const stop=i?rows[i-1][7]-Z:109;
      const flights=[2,3,3,4,5][i],rise=(h-(i?rows[i-1][2]:112))/flights,d=(stop-c)/flights;
      terrace(a,c,y,rise);
      for(const s of [-1,1]){
        gallery(b,l,s*32,y,z,min(31,c-a-9),-s);
        const g=width*.5+2.5;
        if(g<25){
          const u=s*(g+1);
          for(let j=0;j<3;j++){
            const v=z+(j-1)*depth*.38;
            pad(b,u,y+.035,v,3.8,depth*.37,0x778855);
            if(j===1)pine(b,l,u,y,v,7+i*.48,i*2+(s+1)/2);
            else brush(b,l,u,y,v,1.85,i+j);
          }
        }
        gardenWall(b,l,s*24,y,c-.4,s*13,0);
        if(i===0||i===4)gardenWall(b,l,s*(i?0:5),y,(i?a:c)+(i?.5:-.5),s*(i?37:18.65),0);
      }
      if(l){
        const v=z+depth/2+3.31,steps=ceil((c-v)/1.12);
        for(let j=0;j<steps;j++)for(let k=-3;k<=3;k++)
          pad(b,k*1.87,y+.04,v+(c-v)*(j+.5)/steps,1.82,(c-v)/steps-.045,0xd4cdb8);
        for(const s of [-1,1])pad(b,21*s,y+.04,c-2.18,16,2.56,0xc8c2ac);
      }
      // Low southern courts use short axial stairs. On the steep upper
      // hillside mirrored returning flights distribute the climb sideways.
      const transverse=i>=2;
      for(let j=0;j<flights;j++){
        const v=c+j*d,Y=y-rise*j;
        terrace(v,v+d,Y-rise,j+1===flights?.03:rise);
        if(!transverse){
          flight(b,l,0,Y,v,0,d-.76,rise,i?13:8.6);
        }else{
          for(const s of [-1,1]){
            const start=j%2?15:5,end=j%2?5:15;
            flight(b,l,s*start,Y,v+d*.5,s*(end-start),0,rise,d-.48);
            // A flush upper landing and a lower return on each side.
            const u=j%2?17:3;
            block(b,s*u,Y-rise*.5-.05,v+d*.5,4,rise,d-.03,stone);
            pad(b,s*u,Y,v+d*.5,4,d,0xcac7b7);
          }
        }
        for(const s of [-1,1]){
          const side=transverse?27:23;
          pad(b,s*side,Y-rise+.05,v+d*.5,transverse?13:24,d-.18,0x788756);
          if((j+i)%2===0)pine(b,l,s*side,Y-rise,v+d*.5,6.55+i*.5,i+j+(s+1)/2);
          for(let k=0;k<(l?3:1);k++)brush(b,l,s*(side+4.1*(k-1)),Y-rise,v+d*.48,1.65+.42*sin(i+j+k),i+j+k);
        }
      }
    }
    slope(b,l,geo,x,173.72,Z,[-w,-136],[w,-136],0,-1,13,48.72);
    slope(b,l,geo,x,110.72,Z,[-w,109],[w,109],0,1,4,-14.28);
  },null,248);
}

// The painted stone tiger at Dicui cliff, distinct from the group uphill.
function tiger(b,l,x,y,z){
  const ochre=0xb17758,light=0xce9674,dark=0x4a3834,pale=0xe6d4c1;
  const p=(u,v,w)=>[x+u,y+v,z+w],n=l===2?10:7;
  const ball=(u,v,w,a,h,d,c)=>{
    const pt=(i,j)=>p(u+a*cos(i*2*PI/n)*sin(j*PI/5),v+h*cos(j*PI/5),w+d*sin(i*2*PI/n)*sin(j*PI/5));
    for(let i=0;i<n;i++)for(let j=0;j<5;j++){
      const A=pt(i,j),B=pt(i+1,j),C=pt(i+1,j+1),D=pt(i,j+1);
      if(j!==0)b.tri(A,B,C,c);
      if(j!==4)b.tri(A,C,D,c);
    }
  };
  const sections=[[-1.48,1.13,.22,.22],[-1.24,1.16,.48,.42],[-.89,1.16,.53,.49],
    [-.42,1.16,.46,.45],[.02,1.14,.48,.46],[.54,1.18,.54,.51],[.92,1.26,.51,.47],[1.27,1.44,.39,.36]];
  const body=sections.flatMap((a,i)=>{
    if(!i||!l)return [a];
    return [a.map((v,k)=>(v+sections[i-1][k])*.5),a];
  });
  for(let i=1;i<body.length;i++){
    const pt=(j,k,f=0)=>{
      const [u,v,h,d]=body[j],a=k*PI*2/n;
      return p(u+f,v+h*cos(a),d*sin(a));
    };
    for(let k=0;k<n;k++){
      const end=k<n/2?k+1:n-k;
      const u=.046+.032*cos(end*.87+i);
      const a=pt(i-1,k),c=pt(i-1,k+1),v=pt(i-1,k,u),w=pt(i-1,k+1,u);
      b.quad(a,c,w,v,end<=3?dark:ochre);
      b.quad(v,w,pt(i,k+1),pt(i,k),end>=4?pale:ochre);
    }
  }
  ball(-1.32,1.12,0,.21,.31,.28,ochre);
  // The forepaw on the pond side reaches forward. The opposite hind leg
  // bends at the hock. Use tapered bands instead of vertical cylinders.
  for(const s of [-1,1])for(const f of [-1,1]){
    const rear=f<0,u=rear?-1.01:.82,w=s*.278;
    const ankle=rear?(s>0?-1.63:-.71):(s>0?1.37:.88);
    const elbow=rear?(s>0?-1.28:-.84):(s>0?.99:.72);
    ball(u,1.01,w,rear?.32:.285,.52,.225,ochre);
    const shape=[[u,1.16,.237,ochre],[u+.05,.87,.237,ochre],[elbow,.61,.159,dark],
      [elbow*.83+ankle*.17,.55,.15,light],[elbow*.51+ankle*.49,.39,.14,rear?dark:light],
      [elbow*.4+ankle*.6,.331,.135,light],[ankle,.135,.135,pale]];
    const leg=(j,k)=>{
      const [a,h,r]=shape[j],t=k*PI*2/n;
      return p(a+r*cos(t),h,w+r*sin(t));
    };
    for(let j=0;j<shape.length-1;j++)for(let k=0;k<n;k++)
      b.quad(leg(j,k),leg(j,k+1),leg(j+1,k+1),leg(j+1,k),shape[j][3]);
    ball(ankle+.073,.092,w,.219,.143,.165,pale);
  }
  ball(1.03,1.55,-.02,.43,.612,.418,ochre);
  ball(1.256,1.696,.179,.37,.443,.387,pale);
  ball(1.26,1.969,.12,.477,.461,.477,light);
  for(const s of [-1,1]){
    ball(1.26+s*.31,2.318,.056-s*.174,.129,.16,.111,dark);
    ball(1.276+s*.31,2.34,.109-s*.174,.092,.112,.091,light);
    ball(1.43+s*.16,1.903,.47-s*.064,.182,.126,.167,pale);
    ball(1.439+s*.195,2.088,.529-s*.111,.051,.053,.063,0x251c12);
    for(let i=0;i<3;i++)b.tri(p(1.26+s*.412,2.26-.13*i,.31-s*.204),p(1.31+s*.418,2.201-.13*i,.33-s*.204),
      p(1.4+s*.28,2.14-.1*i,.52-s*.173),dark);
  }
  ball(1.54,1.977,.604,.091,.057,.073,0x583636);
  ball(1.447,1.735,.512,.19,.179,.147,0x321f20);
  ball(1.433,1.585,.497,.172,.077,.138,pale);
  if(l)for(const s of [-1,1])
    b.lathe(6,[[y+1.708,.006,0xe6daba],[y+1.85,.033,0xf5ebd9]],x+1.519+.114*s,z+.621-.054*s);
  const tail=[[-1.29,1.28,0],[-1.76,1.09,.08],[-1.92,.46,.16],[-2.18,.22,.22],[-2.51,.33,.19],[-2.57,.57,.2]];
  for(let i=1;i<tail.length;i++)b.bar(p(...tail[i-1]),p(...tail[i]),.104,.12,i%2?dark:ochre);
}
// Complete the two exposed outer corners with rounded earth shoulders.
// Endpoints use exactly the same grading and elevations as slope().
function shoulder(b,l,geo,X,Y,Z,s,u,v,t,run,d){
  const point=(i,j)=>{
    if(!j)return [u,0,v];
    const a=i*PI/12,f=(j-1)*.25;
    const radius=(r)=>.24+f*(r-.24+1.3*sin(.2*v+.3*u));
    const x=u+s*radius(run)*cos(a),z=v+t*radius(d)*sin(a);
    const g=geo.ground(X+x,Z+z)-Y;
    const y=-1.85*(1-f)+(g-2.41)*f+(1.21*sin(.21*u+.26*v)+.57*cos(3*f+v+u))*sin(PI*f);
    return [x,y,z];
  };
  for(let i=0;i<6;i++)for(let j=0;j<5;j++){
    const p=point(i,j),q=point(i+1,j),r=point(i+1,j+1),a=point(i,j+1);
    if(!j)b.tri(p,r,a,0x978e79);
    else b.quad(p,q,r,a,[0x727f4a,0x718454,0x687e46][(i+j)%3],true);
    if(l&&j>1&&(i*j)%5<3)brush(b,l,p[0],p[1]-.36,p[2],1.58+.52*cos(i+j),i+j);
  }
}
function springCourt(scene,geo){
  const x=-1897,z=3531,h=124;
  geo.reserves.push([x,z,32,30],[x,z-15,27,14],[x+6,z+17,14,13]);
  geo.travel.mark(x,z-12,14,136);geo.travel.mark(x,z+6,21,128);
  geo.shadow(x,z,23,24);
  for(let i=0;i<84;i++){
    const u=28*cos(i*2.4)*(1.1+.28*sin(i*2.5)),v=27*sin(i*2.4);
    if(v>14&&u>-17||v>-4&&u>13||abs(u)<19&&v>-22)continue;
    const y=geo.ground(x+u,z+v);
    plant(geo,x+u,y-.38,z+v,7.5+5*sin(i*1.69),i%3===1?1:5);
  }
  install(scene,'虎跑 · 山堂',x,h,z-12,(b,l)=>{
    for(const s of [-1,1])slope(b,l,geo,x,h,z-12,[s*12.8,-6.2],[s*12.8,6.2],s,0,10);
    slope(b,l,geo,x,h,z-12,[-12.8,-6.2],[12.8,-6.2],0,-1,9);
    sanctuary(b,l,{width:24,depth:11,count:5,tiers:[[5.7,4.4]],stairs:[14,3,5.5]});
  },['虎跑泉',4.36,4.17,4.36,1.22]);
  install(scene,'虎跑 · 泉院',x,h-3,z,(b,l)=>{
    floor(b,l,2,0,6,35,24,17);
    for(const s of [-1,1]){
      const u=2+s*17.5;
      slope(b,l,geo,x,h-3,z,[u,-6],[u,18],s,0,14);
      slope(b,l,geo,x,h-3,z,[2+s*3.5,18],[u,18],0,1,17);
      slope(b,l,geo,x,h-3,z,[s*12.8,-6],[u,-6],0,-1,13);
    }
    for(const s of [-1,1]){
      shoulder(b,l,geo,x,h-3,z,s,2+s*17.5,18,1,14,17);
      shoulder(b,l,geo,x,h-3,z,s,2+s*17.5,-6,-1,14,13);
    }
    // The last tread fans out into a paved walk following the valley.
    const walk=(i,j)=>{
      const u=2+(i-3)*(1.16+.057*j),v=30+j*1.5;
      const f=j/6,y=-7.48*(1-f)+f*((geo.surface||geo.ground)(x+u,z+v)-h+3.19)-max(0,j-5)*.82;
      return [u,y,v];
    };
    for(let i=0;i<6;i++)for(let j=0;j<6;j++){
      const p=walk(i,j),q=walk(i+1,j),r=walk(i+1,j+1),a=walk(i,j+1);
      b.quad(p,q,r,a,[0xada793,0xbdb6a1,0xb7b19b][(i+j)%3],true);
    }
    for(const i of [0,6])for(let j=0;j<6;j++){
      const p=walk(i,j),a=walk(i,j+1);
      b.quad(p,a,[a[0],-25,a[2]],[p[0],-25,p[2]],0x8c866e);
      if(l){
        const u=p[0]+(i?1.28:-1.28),y=p[1],v=p[2];
        strata(b,7,u,y-4,v,1.36,4.52,1.58,[[ -1,.91,0x727463],[.8,1,0x919383,true],[1,.64,stone]],j);
        if(j%2===0)brush(b,l,u,y,v,1.26,j);
      }
    }
    gallery(b,l,-11.38,.04,6,17,1);
    gallery(b,l,15.44,.04,6,17,-1);
    for(const s of [-1,1]){
      block(b,2+s*10.7,1.17,17.38,13.64,2.39,.54,cream);
      block(b,2+s*10.7,2.46,17.38,13.75,.31,.86,tile);
      block(b,2+s*3.65,1.52,17.38,.58,3.12,.58,red);
    }
    const stairs=l?29:5;
    for(let i=0;i<stairs;i++)floor(b,0,2,-i*7.5/stairs,18+(i+.5)*12/stairs,7,12/stairs,11);
    block(b,2,3.16,17.38,8,.37,.73,red);
    for(const s of [-1,1]){
      const X=2+s*3.6;
      b.bar([X,.45,18],[X,-7.05,30],.64,.77,stone);
      b.bar([X,.99,18],[X,-6.51,30],.43,.22,cream);
      for(let i=0;i<=4;i++){
        const y=-i*1.875,Z=18+i*3;
        block(b,X,y+.41,Z,.62,1.69,.62,stone);
        block(b,X,y+1.23,Z,.71,.16,.71,cream);
        b.lathe(6,[[y+1.32,.29,stone],[y+1.56,.13]],X,Z);
        if(i<4){
          for(let k=0;k<3;k++){
            const v=i*3+k,t=2.21+.61*sin(v*2.4);
            const u=X+s*t,H=y-.68*k-.51;
            strata(b,6,u,H-6,Z+k,1.4,6.11,1.36,[[-1,.91,0x666c50],[.91,.99,0x576e3e],[1,.75,0x5d7646]],v);
            brush(b,l,u,H,Z+k,1.42+.25*sin(v),v);
          }
        }
      }
      block(b,X,2.81,17.41,1.39,.36,1.29,red);
      block(b,X,3.07,17.41,1.92,.14,1.74,cream);
      b.quad([-2.64,3.51,17.38+s*1.72],[6.64,3.51,17.38+s*1.72],[6.64,4.51,17.38],[-2.64,4.51,17.38],tile,true);
      block(b,2,3.42,17.38+s*1.63,9.31,.21,.22,red);
    }
    block(b,2,4.53,17.38,9.79,.26,.31,tile);
    // A spring emerges from the layered rock recess into a shallow pool.
    const n=l?39:18;
    const edge=(i,r,y)=>{
      const a=i*PI*2/n,q=r*(1+.068*cos(3*a)+.045*sin(5*a));
      return [2.03+q*6.58*cos(a),y,7.1+q*4.04*sin(a)];
    };
    for(let i=0;i<n;i++){
      const band=(u,h,v,k,tone,snow=false)=>b.quad(edge(i,u,h),edge(i+1,u,h),edge(i+1,v,k),edge(i,v,k),tone,snow);
      b.tri([2,.44,7.1],edge(i,.69,.44),edge(i+1,.69,.44),0x428f88);
      band(.69,.44,1,.44,0x549c8e);
      band(1,.44,1,.73,0x787b6d);
      band(1,.73,1.092,.73,[0xb8b3a0,0xc5beaa,0xc1bdad][i%3],true);
      band(1.092,.73,1.09,.02,0x89897c);
    }
    const cliff=[[-.15,1,0x63685b],[.41,.96,0x858371],[.46,.73,0x676555,true],[.5,.96,0x817e70],[.89,.81,0xa09e88,true],[1,.37,0x727b57]];
    for(const [i,[u,v,w,h,d]] of [[-4.7,5.1,2.21,4.4,1.74],[-2.14,3.71,2.48,5.25,1.68],[.4,3.68,2.27,4.24,1.52],
      [2.8,3.68,2.26,3.37,1.78],[5.38,4.16,2.14,2.42,1.46],[6.96,5.43,1.71,1.67,1.42]].entries()){
      strata(b,9,u,0,v,w,h,d,cliff,i,-.15);
      brush(b,l,u-.28*w,h-.14,v,.87+.32*cos(i),i);
      if(l&&i<=2)for(let k=0;k<7;k++){
        const a=k*2.4,v0=v+d*.71*sin(a),x0=u+w*.6*cos(a)-.24;
        b.tri([x0-.18,h*.92,v0],[x0+.16,h*.92,v0],[x0-.28,h*(.51+.26*cos(k)),v0+.55],0x567139);
      }
    }
    const ledge=[[-.18,1,0x676c5e],[.73,.99,0x898c78,true],[.98,.88,0x9a9a84,true],[1,.83,0xb3b29d]];
    strata(b,13,-2.43,0,6.29,3.49,1.36,1.75,ledge,4);
    // Recess behind the standing figure below Dicui cliff.
    const mouth=[[-4.74,1.27],[-4.45,2.43],[-4.24,3.37],[-3.56,3.6],[-2.12,4.21],[-1.06,4.11],[-.67,3.46],[-.21,2.1],[-.32,1.25]];
    const arch=(i,t)=>{
      const [a,h]=mouth[i];
      return [-2.54+(a+2.54)*t,1.23+(h-1.23)*t,5.79+.24*cos(i*.86)+.57*(t-1)];
    };
    for(let i=0;i<mouth.length-1;i++){
      b.tri([-2.7,1.24,5.58],arch(i,1),arch(i+1,1),i%3===0?0x35352b:0x303229);
      b.quad(arch(i,1),arch(i+1,1),arch(i+1,1.15),arch(i,1.15),0x676855);
      const rear=j=>{const [a,h,v]=arch(j,1.15);return [a,h+.16,v-1.61]};
      b.quad(arch(i,1.15),arch(i+1,1.15),rear(i+1),rear(i),i%2?0x848675:0x90947d,true);
    }
    tiger(b,l,-2.28,1.33,6.61);
    for(const s of [-1,1])strata(b,7,1.68+s*.73,0,5.4,.76,1.2+.25*s,.84,cliff,2+s);
    b.lathe(9,[[.45,.42,0x30594e],[.87,.57,0x668477],[1.08,.49,0x82bdae]],1.61,5.62);
    b.quad([1.29,.97,5.93],[1.89,.97,5.93],[1.99,.46,6.27],[1.18,.46,6.27],0x96cabc);
    if(l)for(let j=0;j<5;j++){
      const arc=(i,r)=>[1.65+cos(i*.174)*r,.459,6.29+sin(i*.174)*r];
      const r=.54+j*.77;
      for(let i=0;i<16-j;i++)if((i+j)%5!==1)b.quad(arc(i,r),arc(i+1,r),arc(i+1,r+.05),arc(i,r+.05),0xb1e1ce);
    }
    for(let i=0;i<15;i++){
      const [u,,v]=edge(i+n*.46,1.06,0);
      brush(b,l,u,.17,v,.85+.55*sin(i*2.4)**2,i);
    }
  });
}

// A deep reveal gives the cave mouth parallax. Smaller openings have only
// the abstract head, shoulders and base of the relief, never facial details.
function hollow(b,l,x,y,z,w,h,relief,k){
  const n=l?14:8,depth=relief?w*.16:w*.38;
  const arch=(i,r,d)=>{
    const a=i*PI/n,t=r*(1+(relief?0:.096*sin(3*a+k)+.069*cos(6*a+k)));
    return [x+w*t*cos(a),y+h*t*sin(a),z+d];
  };
  for(let i=0;i<n;i++){
    const p=(s,d)=>arch(i,s,d),q=(s,d)=>arch(i+1,s,d);
    b.tri(p(1,0),q(1,0),[x,y, z],relief?0x50504a:0x283335);
    b.quad(p(1,0),p(1.03,-depth),q(1.03,-depth),q(1,0),i<n*.66?0x51524c:0x66645c);
    b.quad(p(1.03,-depth),p(1.28,-depth*.76),q(1.28,-depth*.76),q(1.03,-depth),
      relief?0xbab5a2:[0x8b8b7f,0x9a998d,0xa7a498,0xa29d89][i%4],true);
    b.quad(p(1.28,-depth*.76),p(1.59,12),q(1.59,12),q(1.28,-depth*.76),0x858675,true);
  }
  if(!relief){
    // An irregular scree apron supports the sill and meets the trail.
    strata(b,11,x,y-19,z+3.8,w*1.64,18.67,11,[[-.52,.91,0x626850],[.73,1,0x77796a],[.93,.98,0x888973,true],[1,.82,0x938f80]],k);
    for(let i=0;i<6;i++){
      const side=i%2?1:-1;
      const t=1.11+.07*i;
      strata(b,8,x+w*t*side,y-4,z-depth+1.1,w*.41,6.5+i*1.53,w*.51,[[-1,.99,0x626850],[.73,.93,0x77796a],[.93,.78,0x9e9e90,true],[1,.42,0x929583]],i);
    }
  }
  block(b,x,y-h*.05,z+4-depth*.54,w*2.38,h*.11,depth*1.8+8,0x767971);
  if(relief){
    const u=z-depth*.65;
    b.lathe(l?8:5,[[y,.72*w,0x99907c],[y+h*.15,.69*w,0xbbb59f],[y+h*.31,.4*w,0xb7aa92],[y+h*.51,.42*w,0xc5b79f],[y+h*.61,.18*w]],x,u);
    b.lathe(l?7:4,[[y+h*.59,.15*w,stone],[y+h*.71,.25*w,0xcfc6af],[y+h*.82,.14*w]],x,u);
  }
}
function ridge(scene,geo){
  const X=-4672,Z=530,H=180;
  const ground=(u,v)=>(geo.surface||geo.ground)(X+u,v)-H;
  // Follow the valley between the north face and the temple. The short
  // stretch selected for display is graded down toward the west.
  const stream=u=>342+max(0,-u-42)*.54-max(0,u-46)*.26+2.2*sin(u*.06);
  const water=u=>115.1+.019*u+.25*sin(.04*u);
  for(let u=-154;u<=136;u+=20)geo.reserves.push([X+u,stream(u)+10,19,23]);
  for(let u=-110;u<=125;u+=38){
    geo.reserves.push([X+u,stream(u)+59,32,62]);
    geo.travel.mark(X+u,stream(u)+55,47,geo.ground(X+u,stream(u)+100)+35);
  }
  geo.travel.mark(X-29,625,125,333);
  // Sample the same exterior grid for rock and roots. A soft step in height
  // gives alternating beds and scarps while every bed still shares its edges.
  const skin=(i,j)=>{
    const u=-166+i*6+1.31*cos(i*2.8+j),v=388+j*6+1.34*sin(j*3-i);
    const r=Math.hypot((u+14+23*sin(v*.014))/158,(v-552)/175);
    const amplitude=min(1,max(0,(1-r)*4));
    const g=ground(u,v),seam=cos(u*.242+v*.074+.36*sin(.16*v));
    const q=(g+13+6.4*cos(.09*u+.052*v)+7.1*sin(u*.041-v*.03)+3.1*seam
      -8.3*max(0,seam)**6+2.1*sin(i*1.89-j*.65))/13;
    const f=q-Math.floor(q),t=max(0,min(1,(f-.33)*3.7));
    const bed=13*(Math.floor(q)+.21*f+.79*t*t*(3-2*t));
    return [u,g-6+amplitude*(bed-g+6),v-Z];
  };
  for(let i=2;i<53;i+=2)for(let j=2;j<59;j+=2){
    const [u,y,v]=skin(i,j),r=abs(sin(i*23.33-j*17.411));
    if(y<ground(u,v+Z)+1.2||r<.61||v+Z<414)continue;
    plant(geo,X+u,H+y-1.42,Z+v,6.5+8*r,(i+j)%6===0?5:1);
  }
  for(let i=0;i<145;i++){
    const u=-125+251*(i*.618%1),v=stream(u)+49+15*sin(i*1.33);
    const y=ground(u,v);
    plant(geo,X+u,H+y-1.8,v,10+6.5*cos(i*.79),i%2?5:2);
  }
  install(scene,'飞来峰 · 临溪岩壁',X,H,Z,(b,l)=>{
    const cuts=l?70:36;
    const bank=(i,f)=>{
      const u=292*i/cuts-154,z=stream(u)+f*(5.6+sin(.15*u)+.6*sin(.31*u)),h=water(u)-H;
      const t=abs(f);
      return [u,t<=1?h:t<2?h+.76+.64*sin(i*.7):min(h-5,ground(u,z)-4),z-Z];
    };
    for(let i=0;i<cuts;i++){
      const band=(a,c,tone,snow=false)=>b.quad(bank(i,a),bank(i+1,a),bank(i+1,c),bank(i,c),tone,snow);
      band(-1,1,0x559d94);
      for(const s of [-1,1]){
        band(s,s*1.35,0x82836a,true);band(s*1.35,s*3.42,0x647952,true);
        const [u,y,v]=bank(i,s*1.34);
        if(l&&i%3!==0)strata(b,6,u,y-1.23,v,2.33,1.5,1.48,[[0,1,0x6f786d],[.8,.93,0x939781,true],[1,.47,stone]],i);
        if(l&&i%5===1)brush(b,l,u,y,v,1.74,i);
      }
      if(l&&i%3){
        const [u,y,v]=bank(i,sin(i)*.7);
        b.tri([u,y+.1,v],[u+4,y+.13,v-.4],[u+2,y+.1,v+.21],0xb8dad2);
      }
    }
    // Connected broken ledges crest above the local terrain. Cracks are
    // drawn by stepping the front back in narrow vertical grooves.
    const front=u=>stream(u)+22+5*sin(.055*u)+2.6*cos(.134*u);
    const top=u=>ground(u,front(u))+(36+6*sin(.12*u)+8*cos(.066*u))*min(1,max(.05,(128-abs(u))/19));
    const count=l?67:39;
    const face=(i,j)=>{
      const u=-132+i*258/count,z=front(u),f=i%4===1?1:0;
      const drop=top(u)-ground(u,z);
      const [rise,indent]=[[-.51,5],[.16,0],[.48,1],[.53,4],[.58,-.4],[.94,3],[1,8],[.86,24],[.53,51]][j];
      const v=z+indent+f*4.4+1.62*sin(i+2*j);
      return [u+rise*2.1,ground(u,z)+rise*drop+.88*cos(i*.77+j),v-Z];
    };
    for(let i=0;i<count;i++){
      for(let j=0;j<8;j++){
        const tint=[0xa9a696,0x99998a,0xaaa89e,0x939589,0xb6b3a3,0x9f9d90][(j+i*5)%6];
        b.quad(face(i,j),face(i+1,j),face(i+1,j+1),face(i,j+1),j===3?0x5d6152:j===6?0x7a825e:tint,j>=5||j===2);
      }
      if(i%5===0){
        const [x,y,z]=face(i,6);
        pine(b,l,x,y-1,z,9+4*cos(i),i);
      }
      if(l&&i%3===0){
        const [u,y,v]=face(i,5);
        const k=4+2*sin(i*.92);
        strata(b,8,u,y-10.5,v+1.53,k,11,k*1.28,[[-.45,.37,0x747a6b],[.26,.86,0x9e9e8c],[.42,1,0xa5a49b,true],[1,.53,0x8b8b7b]],i);
      }
      if(l&&i%4===0){
        const [x,y,z]=face(i,2);
        strata(b,7,x,y-2.9,z+1.34,4.83,3.2,3.8,[[-.7,.67,0x7b786b],[.67,1,0x949186,true],[1,.79,0x6d8053]],i);
        brush(b,1,x-.44,y-.26,z+1.1,2.03,i);
        brush(b,1,x+1.78,y-.25,z+.76,1.47,i+1);
      }
    }
    for(const i of [0,count])for(let j=0;j<8;j++){
      const a=face(i,j),c=face(i,j+1);
      b.quad(a,c,[c[0],-94,c[2]],[a[0],-94,a[2]],0x787e6b);
    }
    // Talus below the openings and the irregular shoulders of the escarpment.
    const foot=(i,k)=>{
      const u=-128+252*i/count,v=front(u),h=ground(u,v-4),g=stream(u);
      const rise=sin(1.66*i);
      return [[u,h+3.3+rise,v+6-Z],[u,h+1.5+rise,v-6-Z],
        [u,water(u)-H+1.06,g+7.43-Z],[u,water(u)-H-3,g+6.01-Z]][k];
    };
    for(let i=0;i<count;i++){
      for(let j=0;j<3;j++)b.quad(foot(i,j),foot(i+1,j),foot(i+1,j+1),foot(i,j+1),
        [0x838477,0x929384,0x747e6b][(i+j)%3],true);
      const [x,y,z]=foot(i,2);
      if(l&&i%2===1)brush(b,1,x,y-.5,z,1.74+cos(i),i);
      if(l&&i%4===0)strata(b,7,x,y-2.4,z+1.65,2.38,4.1,2.27,
        [[-.46,1,0x71766b],[.63,1,0x878d80],[.87,.81,0x999a8a,true],[1,.52,stone]],i);
    }
    for(const [j,[u,w,h]] of [[-98,8,10],[-38,11,14],[23,7,11],[87,10,13]].entries()){
      const v=front(u)-4,y=ground(u,v)+3;
      hollow(b,l,u,y,v-Z,w,h,false,j);
    }
    for(const [i,u] of [-76,-69,-62,-14,-6,3,41,50,59,68,110].entries()){
      const v=front(u)-4.25;
      hollow(b,l,u,ground(u,v)+7+sin(i*.74)*4,v-Z,2.66+.37*cos(i),6+1.6*cos(i),true,i);
    }
    const step=l?1:2;
    for(let j=0;j<60;j+=step)for(let i=0;i<54;i+=step){
      const p=skin(i,j),q=skin(i+step,j),r=skin(i+step,j+step),s=skin(i,j+step);
      const slope=max(abs(q[1]-s[1]),abs(p[1]-r[1]))/step;
      const k=Math.floor(6+3*sin(i*.46+j*.37)+1.4*cos(j*.92-i*.54)+sin(i*2.35));
      const tone=[0xa9aaa2,0x97988d,0xa7a799,0x969689,0xb7b6a6,0x9f9d90][k%6];
      const colour=slope<4.5&&k%4!==2?0x738552:slope>14?0x727871:tone;
      b.quad(p,q,r,s,colour,true);
      if(l&&slope<7&&j%3===1&&(j*17+i)%5===0&&p[1]>ground(p[0],p[2]+Z)+2)
        brush(b,1,p[0],p[1]-1,p[2],4.45+sin(i),k);
    }
  },null,315);
}
export function sanctuaries(scene,geo){
  geo.templePlants=[];
  monastery(scene,geo);
  ridge(scene,geo);
  springCourt(scene,geo);
}


