import {stoneLOD} from './architecture.js';

const {sin,cos,PI,abs}=Math;
const pale=0xd6c8a9,stone=0xaea495,rock=0x8c8271,gold=0xd49d52;
const red=0x9c3f2d,vermilion=0xb44e33,beam=0x632e22,dark=0x402922;
const tiles=[0x3d5352,0x475655,0x4e605d,0x425352];
const edge=(n,i,cx=0,cz=0)=>(t,r,y)=>{
  const a=(2*i-1)*PI/n,d=a+2*PI/n;
  return [cx+r*(sin(a)*(1-t)+sin(d)*t),y,cz+r*(cos(a)*(1-t)+cos(d)*t)];
};

// Sample the curve from the ridge out to the lifted corners. Closest levels
// carry interlocking tile runs, eave caps, shallow soffits and hip ridges.
function roof(b,l,n,y,r,inner,h,turn,x=0,z=0){
  const small=r<6,tower=n===8,w=small?.68:tower?.84:1;
  const N=l===2?(small?10:tower?12:24):l?6:4,M=l===2?(tower&&inner>1?3:5):l?3:1;
  for(let i=0;i<n;i++){
    const side=edge(n,i,x,z);
    const p=(t,f,d=0)=>{
      const wing=turn*abs(2*t-1)**3*f**3;
      return side(t,inner+(r-inner)*f+.31*wing,y+d+h*(1-f)**1.67+wing);
    };
    for(let j=0;j<N;j++){
      const a=j/N,c=(j+1)/N;
      for(let k=0;k<M;k++){
        const u=k/M,v=(k+1)/M;
        b.quad(p(a,v),p(c,v),p(c,u),p(a,u),tiles[(j+2*k)%4],true);
        if(!j&&l)b.bar(p(a,u,.1*w),p(a,v,.1*w),.22*w,.24*w,0x75847b,false);
        if(j&&l===2){
          const off=.20/N;
          b.quad(p(a-off,v,.006),p(a,v,.068),p(a,u,.068),p(a-off,u,.006),0x647571,true);
          b.quad(p(a,v,.068),p(a+off,v,.006),p(a+off,u,.006),p(a,u,.068),0x304744,true);
        }
      }
      const face=(top,bot,col)=>b.quad(p(a,1,top*w),p(c,1,top*w),p(c,1,bot*w),p(a,1,bot*w),col);
      face(0,-.31,beam);
      if(l)face(-.31,-.407,tower?0x976342:gold);
      b.quad(p(a,1,-.41*w),p(c,1,-.41*w),side(c,inner,y-.41*w),side(a,inner,y-.41*w),dark);
      if(l===2) b.quad(p(a,1,.08),p(a+.41/N,1,.05),p(a+.41/N,1,-.083),p(a,1,-.094),0x637873);
    }
    if(l){
      const tip=side(0,r+.31*turn+.34*w,y+turn+.47*w);
      b.bar(p(0,1,.04),tip,.18*w,.23*w,tower?0x666857:gold);
      if(tower&&l===2){
        const [u,a,v]=p(0,.993);
        b.lathe(6,[[a-1.2,.11,0x917545],[a-1.12,.22,0x72593e],[a-.9,.147,0x93734a],
          [a-.82,.06,0x5c482d],[a-.25,.021]],u,v);
      }
    }
  }
}

// Recessed dark screen, external timber gallery and balustrade.
function storey(b,l,n,base,top,r,bays,open=true,x=0,z=0){
  const tall=top-base>3,forTower=n===8;
  const core=r-(tall?1.26:.86),scarlet=forTower?0x8f422d:vermilion;
  const post=forTower?.32:.47,accent=forTower?0xae7446:gold;
  const wall=open?0x60463a:0x794c39;
  b.lathe(n,[[base-.19,r+.51,beam],[base+.01,r+.51,accent],[base+.15,r+.34,stone,true],
    [base+.15,core,wall],[top-.55,core,beam],[top-.5,r+.27,beam],[top,r+.27]],x,z);
  if(!l)return;
  for(let i=0;i<n;i++){
    const side=edge(n,i,x,z);
    const p=(t,h,d=0)=>side(t,r+d,h);
    const cross=(height,delta,w,h,col)=>b.bar(p(0,height,delta),p(1,height,delta),w,h,col,false);
    cross(top-.62,.06,.38,.29,scarlet);
    if(l===2)cross(top-.8,.05,.24,.09,accent);
    if(tall&&open){
      cross(base+1.08,.23,.15,.12,forTower?0xb25836:vermilion);
      cross(base+.46,.23,.13,.14,beam);
      if(l===2)for(let k=0;k<bays*4;k++){
        const t=(k+.5)/(bays*4);
        const a=.044/(r*sin(PI/n)*2);
        b.quad(p(t-a,base+.48,.23),p(t+a,base+.48,.23),
          p(t+a,base+1.06,.23),p(t-a,base+1.06,.23),scarlet);
      }
    }
    for(let j=0;j<bays;j++){
      const t=j/bays,mid=(j+.5)/bays;
      b.bar(p(t,base+.08),p(t,top-.58),post,post,scarlet,false);
      // Set the screens behind the gallery. Keep the transom visible at mid-range.
      const frame=(s,f,rise=.106)=>side(t+s/bays,core+rise,base+.21+(top-base-1.02)*f);
      const panel=(u,v,h,H,rise,c)=>b.quad(frame(u,h,rise),frame(v,h,rise),frame(v,H,rise),frame(u,H,rise),c);
      const cool=(i+j)%3===1,wood=forTower?0xac6944:0xb85837;
      panel(.07,.93,.07,.98,.064,open?(cool?0x72847c:0x8b8270):0x815442);
      panel(.07,.93,.07,.32,.076,open?0x814332:0x65422f);
      for(const f of [.31,.76,.96])panel(.06,.94,f-.018,f+.018,.102,wood);
      for(const s of [.08,.5,.92])panel(s-.018,s+.018,.05,.99,.112,wood);
      if(l<2)continue;
      b.bar(p(t,top-.85),p(t,top-.31,.79),.28,.32,red,false);
      b.bar(p(t-.24/bays,top-.55,.43),p(t+.24/bays,top-.55,.43),.19,.19,accent,false);
      if(open){
        for(const s of [.185,.29,.395,.605,.71,.815])panel(s-.008,s+.008,.32,.96,.092,0xb77748);
        for(const f of [.44,.62,.855])panel(.08,.92,f-.009,f+.009,.095,0xa36f48);
        for(const u of [.12,.54]){
          panel(u,u+.34,.115,.26,.088,0x965038);
          panel(u,u+.34,.264,.278,.092,accent);
        }
      }
      if(!forTower&&tall){
        b.bar(p(mid,top-.8),p(mid,top-.33,.95),.28,.31,red,false);
        b.bar(p(t,base+.12),p(t,base+.56),post*1.34,post*1.34,stone);
      }
    }
  }
}


// Gourd-shaped finials, in cast iron on Liuhe and gilt tones on Chenghuang.
function gourd(b,l,y,h,r,c,light){
  b.lathe(l?16:8,[[y,r*.64,c],[y+.09*h,r,light],[y+.15*h,r*.91,c],
    [y+.2*h,r*.49,c],[y+.25*h,r*.4,c],[y+.36*h,r*.84,light],
    [y+.46*h,r*.77,c],[y+.58*h,r*.29,c],[y+.67*h,r*.53,light],
    [y+.74*h,r*.43,c],[y+.8*h,r*.17,c],[y+h,.015]]);
}

// https://z.hangzhou.com.cn/2021/syjy/content/content_8159557.html
// Seven open galleries alternate with six sealed levels. Roof lines and
// fenestration are schematic. The iron crowning element tops out at 59.89 m.
function liuhe(b,l){
  b.lathe(8,[[-13,18.25,rock],[-.21,18.25,stone],[.07,18.46,stone,true],
    [.07,16.84,rock],[.32,16.84,pale,true],[.32,15.62,stone],[.58,15.62,pale,true],
    [.58,14.57,rock],[.88,14.57,stone,true],[.88,13.73,stone],[1.16,13.73,pale,true]]);
  let base=1.16;
  for(let j=0;j<13;j++){
    const open=j%2===0,final=j===12;
    const r=12.74-j*.436,top=base+(open?4.24:2.37)+(j===0?.95:0);
    storey(b,l,8,base,top,r,3,open);
    const h=final?5.46:1.21;
    roof(b,l,8,top,r+2.49,final?.32:r-1.58,h,final?1.13:.78);
    if(final){
      const y=top+h-.24;
      gourd(b,l,y,59.89-y,1.13,0x3a3a34,0x726344);
    }
    base=top+.39;
  }
}

// https://www.jjckb.cn/2022-05/24/c_1310602941.htm
// https://hznews.hangzhou.com.cn/chengshi/content/2024-10/12/content_8799290.htm
// Six above-ground levels. Four subsidiary roofs flank the lantern.
function chenghuang(b,l){
  b.lathe(8,[[-16,23.7,rock],[-.34,23.7,stone],[.01,23.87,pale,true],
    [.01,22.71,rock],[.34,22.71,stone,true],[.34,21.67,rock],[.63,21.67,pale,true],
    [.63,20.4,stone],[.97,20.4,pale,true]]);
  const hall=[
    [1.04,6.65,18.71,6],[7.15,11.93,17.15,6],[12.53,17.19,15.36,5],
    [17.74,22.82,14.34,5],[23.25,27.94,10.02,4],[28.45,32.56,7.97,3]
  ];
  for(const [i,[base,top,r,bays]] of hall.entries()){
    const peak=i===5;
    storey(b,l,4,base,top,r,bays);
    roof(b,l,4,top,r+(peak?3.07:3.89),peak?.42:hall[i+1][2]-1.67,
      peak?5.96:2.6,peak?2.44:1.96);
  }
  gourd(b,l,38.27,3.33,.96,0xa56c38,gold);
  for(let sx of [-1,1])for(let sz of [-1,1]){
    const x=sx*8.25,z=sz*8.25;
    storey(b,l,4,23.82,28.05,3.82,2,true,x,z);
    roof(b,l,4,28.05,5.87,.23,4.04,1.44,x,z);
    b.lathe(l?8:4,[[31.93,.48,beam],[32.23,.48,gold],[32.55,.18,gold],[32.8,.13]],x,z);
    // The four bronze phoenix ornaments are reduced to a head and swept wings.
    const pt=(t,d,h)=>[x+sx*(d+t),32.64+h,z+sz*(d-t)];
    b.bar(pt(0,-.44,0),pt(0,.37,.11),.31,.39,gold);
    b.bar(pt(0,.34,.08),pt(0,.49,.71),.16,.15,gold);
    b.bar(pt(0,.49,.71),pt(0,.74,.68),.17,.14,gold);
    for(const s of [-1,1]){
      b.tri(pt(0,.16,.06),pt(s*.77,-.52,.91),pt(0,-.65,.39),gold);
      if(l)b.bar(pt(0,-.17,0),pt(s*.18,-.98,.72),.1,.13,0xb07c43,false);
    }
  }
}

export function southern(scene,geo){
  for(const [name,build,x,z,scale,angle,r] of [
    ['月轮山 · 六和塔',liuhe,-1769,5180,2,.14,41],
    ['吴山 · 城隍阁',chenghuang,1455,745,2.15,-1.35,54]
  ]){
    const y=geo.ground(x,z);
    const node=stoneLOD(name,build,[345,1010],[177,730]);
    node.position.set(x,y,z);node.scale.setScalar(scale);node.rotation.y=angle;
    scene.add(node);
    geo.reserves.push([x,z,r,r]);
    if(x>0)geo.shadow(x,z,64);
  }
}

