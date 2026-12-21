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

function monastery(scene,geo){
  const x=-4635;
  // Axial sequence from south to north. Only the main hall's seven bays,
  // triple eaves and full height are dimensioned from the temple account.
  const rows=[
    ['天王殿',303,111,31,18,5,[[6.4,1.88],[11,5]],4,8],
    ['大雄宝殿',244,120,50,34,7,[[10,2.7],[16,2.6],[23.8,8.56]],9,18],
    ['药师殿',184,131,41,25,5,[[8,2.29],[14,6.1]],11,19],
    ['直指堂',134,152,34,20,5,[[7.8,2.21],[13,5.2]],21,23.5],
    ['华严殿',84,180,38,23,5,[[8.2,2.14],[14,6.2]],28,27]
  ];
  for(let i=0;i<rows.length;i++){
    const [name,z,h,width,depth,count,tiers,drop,run]=rows[i];
    const sign=i===1?['大雄宝殿',20.12,12.66,9.5,3]:null;
    const rear=z-depth*.5-.66;
    const start=i<rows.length-1?rows[i+1][1]+rows[i+1][4]*.5+.62+rows[i+1][8]:rear;
    geo.reserves.push([x,z,width*.65+2,depth*.6+9],[x,z+depth*.5+run*.5,width*.44,run*.5+10]);
    install(scene,'灵隐寺 · '+name,x,h,z,(b,l)=>{
      sanctuary(b,l,{width,depth,count,tiers,ochre:true,stairs:[drop+10,drop,run]});
      bank(b,l,geo,x,h,z,0,0,width*.5+.8,depth*.5+.7,width*.33);
      if(rear>start)floor(b,l,0,-.06,(rear+start)*.5-z,width*.77,rear-start,drop+8);
    },sign,i===1?173:106);
  }
  // Courtyard wings follow the slope independently on either side.
  for(const side of [-1,1])for(const [j,z] of [163,214,270].entries()){
    const X=x+side*(j===0?33:41),d=j===0?21:28;
    const h=Math.ceil(geo.ground(X-5,z-d*.5))+1;
    geo.reserves.push([X,z,11,d*.79]);
    install(scene,'灵隐寺 · 侧院 '+side+' / '+j,X,h,z,(b,l)=>{
      floor(b,l,0,0,0,10,d+2,20);
      gallery(b,l,0,.03,0,d,-side);
      bank(b,l,geo,X,h,z,0,0,5,d*.5+1,0);
    },null,90);
  }
}

function springCourt(scene,geo){
  const x=-1897,z=3531,h=124;
  geo.reserves.push([x,z,32,30],[x,z-15,27,14],[x+6,z+17,14,13]);
  install(scene,'虎跑 · 山堂',x,h,z-12,(b,l)=>{
    bank(b,l,geo,x,h,z-12,0,0,12.8,6.2,8.5);
    sanctuary(b,l,{width:24,depth:11,count:5,tiers:[[5.7,4.4]],stairs:[14,3,5.5]});
  },['虎跑泉',4.36,4.17,4.36,1.22]);
  install(scene,'虎跑 · 泉院',x,h-3,z,(b,l)=>{
    floor(b,l,2,0,6,35,24,17);
    bank(b,l,geo,x,h-3,z,2,6,17.5,12,4.2);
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
          const r=1.76+i*.11;
          b.lathe(7,[[y-10,r,0x685f4f],[y-1.46,r*1.22,0x455f3d],[y-.27,r*.74,0x718847,true],[y+.16,r*.25]],X+s*1.56,Z+1.2);
        }
      }
      block(b,X,2.81,17.41,1.39,.36,1.29,red);
      block(b,X,3.07,17.41,1.92,.14,1.74,cream);
      b.quad([-2.64,3.51,17.38+s*1.72],[6.64,3.51,17.38+s*1.72],[6.64,4.51,17.38],[-2.64,4.51,17.38],tile,true);
      block(b,2,3.42,17.38+s*1.63,9.31,.21,.22,red);
    }
    block(b,2,4.53,17.38,9.79,.26,.31,tile);
    // Spring pool with a stone coping and separate water face.
    block(b,2,.28,7.12,12,.53,7.25,0x837e72);
    b.quad([-3.7,.57,3.85],[7.7,.57,3.85],[7.7,.57,10.39],[-3.7,.57,10.39],0x407f73);
    for(const s of [-1,1]){
      block(b,2,.61,7.12+3.34*s,12,.26,.53,cream);
      block(b,2+s*5.83,.61,7.12,.56,.26,6.21,cream);
    }
    if(l){
      for(const s of [-1,1]){
        for(let i=0;i<10;i++)block(b,-3.4+i*1.2,.78,7.12+3.34*s,1.163,.12,.71,stone);
        for(let i=0;i<5;i++)block(b,2+s*5.83,.78,4.77+i*1.174,.69,.12,1.14,stone);
      }
      for(let j=0;j<5;j++){
        const arc=(i,r)=>[-1.24+Math.cos(i*.225)*r,.593,5.89+Math.sin(i*.225)*r];
        const r=.81+j*.69;
        for(let i=0;i<12-j;i++)if((i+j)%5!==1)b.quad(arc(i,r),arc(i+1,r),arc(i+1,r+.052),arc(i,r+.052),0xb4d4bd);
      }
    }
    if(l)for(let i=0;i<11;i++){
      const a=i*2.4,r=.43+i%3*.21;
      b.lathe(6,[[.52,r,0x6f7463],[.7+r,r*.84,0x8b8b75,true],[.91+r,r*.42,stone,true]],-2+1.18*Math.cos(a),5.36+1.1*Math.sin(a));
    }
  });
}

// Bedded limestone outcrops on the existing hill, with a broken rim and
// moss-darkened seams. No excavation or changes to the elevation raster.
function ridge(scene,geo){
  const x=-4672,z=619,h=geo.ground(x,z);
  const outcrops=[
    [-57,32,19,17,22],[-34,38,21,29,23],[-24,16,14,14,19],[-10,23,15,15,23],
    [2,57,18,24,22],[19,44,13,26,19],[37,9,16,18,21],[24,-2,14,23,22],
    [-24,-37,21,18,18],[-1,-49,13,23,26],[14,-67,18,19,23],
    [-68,-158,16,22,23],[-44,-181,23,27,24],[-14,-198,17,21,22],[10,-184,13,27,18],
    [27,-180,11,12,17],[48,-187,11,16,19],[71,-173,19,15,18]
  ];
  for(const [u,v,w,d] of outcrops)geo.reserves.push([x+u,z+v,w*.85,d*.82]);
  install(scene,'飞来峰 · 灰岩露头',x,h,z,(b,l)=>{
    const tones=[0xb8ae98,0x898a7f,0xa09e90,0xc1bba7,0x999887,0xabaa9c];
    const n=[6,10,15][l];
    for(const [index,[u,v,w,d,r]] of outcrops.entries()){
      const y=geo.ground(x+u,z+v)-h;
      const strata=l?[[-1.83,1.23],[-.21,1.14],[.02,.91],[.12,.98],[.45,.87],[.51,.77],[.56,.85],[.85,.61],[1,.33]]:[[-1.86,1.24],[.46,.92],[.98,.41]];
      const rings=strata.map(([rise,radius],j)=>Array.from({length:n},(_,i)=>{
        const a=i*2*Math.PI/n+index*2.4;
        const q=radius*(1+.14*Math.sin(3*a+index)+.072*Math.cos(7*a+j));
        return [u+w*q*Math.cos(a)+rise*w*.18,y+r*(rise+.123*Math.cos(a+index)+.057*Math.sin(3*a+j*.34)),
          v+d*q*Math.sin(a)+rise*d*.07];
      }));
      for(let i=0;i<n;i++){
        const k=(i+1)%n;
        for(let j=1;j<rings.length;j++){
          const a=rings[j-1],c=rings[j];
          const col=l&&(j===3||j===6)?0x696f5e:tones[(i*3+j+index)%tones.length];
          b.quad(a[i],a[k],c[k],c[i],col,j===rings.length-1||j===5);
        }
        const top=rings.at(-1);
        b.tri(top[i],top[k],[u+w*.18,y+r*1.06,v+d*.07],index%5===0?0x788252:0xb7b5a4,true);
      }
    }
  },null,280);
}

export function sanctuaries(scene,geo){
  monastery(scene,geo);
  ridge(scene,geo);
  springCourt(scene,geo);
}

// The original terrain grid is too coarse for the corners of a courtyard.
// Build a sloped apron from the plinth down into the sampled hillside.
function bank(b,l,geo,X,Y,Z,x,z,w,d,gap){
  const corners=[[x-w,z-d],[x+w,z-d],[x+w,z+d],[x-w,z+d]];
  for(let k=0;k<4;k++){
    const [a,c]=corners[k],[e,f]=corners[(k+1)%4],length=Math.hypot(e-a,f-c);
    const n=Math.ceil(length/(l===2?2.65:l?3.6:5.1));
    const edge=t=>{
      const u=a+t*(e-a),v=c+t*(f-c),dx=(u-x)/w,dz=(v-z)/d;
      const drop=Math.max(0,Y-geo.ground(X+u,Z+v)),run=Math.min(15,3+drop*.98);
      const outer=(k===2?Math.min(7,run):run);
      const m=u+dx*outer,p=v+dz*outer;
      const foot=geo.ground(X+m,Z+p)-Y;
      return [[u,-.12,v],[u+dx*.22,-1.82,v+dz*.22],[m,Math.min(-1.87,foot-2.4),p]];
    };
    for(let j=0;j<n;j++){
      const p=edge(j/n),q=edge((j+1)/n);
      const u=(p[0][0]+q[0][0])/2,v=(p[0][2]+q[0][2])/2;
      if(k===2&&Math.abs(u-x)<gap)continue;
      const shade=(j*19+k*7)%5;
      b.quad(p[1],q[1],q[2],p[2],[0x6a7b4d,0x607443,0x677b54,0x627745,0x74764c][shade],true);
      b.quad(p[0],q[0],q[1],p[1],0x675f54);
      if(l===2)for(let i=0;i<3;i++){
        block(b,u+.17*(u-x)/w,-.36-i*.56,v+.17*(v-z)/d,k%2?.43:length/n-.045,.515,k%2?length/n-.045:.43,
          [0x96907d,0x8c846e,0xa39b84,0x99927c,0xa29984][(i+shade)%5]);
      }
      if(l===2||j%2===0){
        const r=(.94+shade*.28)*(Z>3000?1:1.52);
        const ux=u+(u-x)/w*r*.84,vz=v+(v-z)/d*r*.84;
        const base=-1.64-r*.69;
        b.lathe(l?7:5,[[base-r*1.67,r*.72,0x68675a],[base,r*1.21,0x848270],
          [base+r*.6,r*.86,0xa6a086,true],[base+r*.83,r*.52]],ux,vz);
        if(shade!==3)b.lathe(l?7:4,[[base+.23*r,r*.66,0x314a2d],[base+1.03*r,r*1.12,shade%2?0x456935:0x587a38,true],
          [base+1.54*r,r*.78,0x6b863e,true],[base+1.74*r,r*.27]],ux-.33,vz+.28);
      }
    }
  }
}
