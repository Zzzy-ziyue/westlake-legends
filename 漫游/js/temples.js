// The two compounds use the same detail levels and exposed surfaces as the bridges.
import * as T from '../vendor/three.module.min.js';
import {stoneLOD} from './architecture.js';

const ash=0xa49985, chalk=0xddd7c2, grey=0x827d71, base=0xb7b29e, red=0xa43824,
  lacquer=0x721f16, wood=0x4f2a20, teal=0x28605e, ink=0x182d30, brass=0xeeb35e;
function block(b,x,y,z,w,h,d,c){
  b.bar([x-w/2,y,z],[x+w/2,y,z],d,h,c);
}
function face(b,x,y,z,w,h,c){
  b.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c);
}
function pad(b,x,y,z,w,d,c){
  b.quad([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],c,true);
}
function podium(b,l,w,d,drop,slope,run){
  // The rear platform embeds into the hillside. The stair descends to the forecourt.
  block(b,0,-drop/2-.06,0,w-.4,drop,d-.4,ash);
  block(b,0,-.19,0,w,.31,d,base);
  pad(b,0,0,0,w,d,chalk);
  const a=w*.31;
  if(l){
    for(let i=1;i<drop;i++){
      face(b,0,-i,d/2-.18,w-.4,.034,grey);
      if(l===2)for(let j=-w/2+1.25+(i%2);j<w/2-.5;j+=2)
        face(b,j,-i,d/2-.17,.034,.99,grey);
    }
    for(let i=0;i<2;i++)for(const s of [-1,1]){
      const k=(w/2-a)/2;
      block(b,s*(a+k),-.72-i*.35,d/2-.1,2*k,.18,.4,i?grey:chalk);
    }
  }
  if(!run)return;
  const n=l?Math.ceil(slope/.26):4;
  for(let i=0;i<n;i++){
    const z=d/2+(i+.5)*run/n,h=-i*slope/n;
    const fill=h+slope+1.1;
    block(b,0,h-fill*.5-.032,z,2*a,fill,run/n+.022,base);
    pad(b,0,h-.01,z,2*a,run/n,chalk);
  }
  if(l)for(const s of [-1,1]){
    const x=s*a;
    b.bar([x,.22,d/2],[x,.22-slope,d/2+run],.72,.84,base);
    b.bar([x,.68,d/2],[x,.68-slope,d/2+run],.82,.14,chalk);
    const pairs=Math.ceil(run/3.5);
    for(let i=0;i<=pairs;i++){
      const q=i/pairs,H=.56-q*slope,Z=d/2+run*q;
      block(b,x,H,Z,.71,1.78,.71,chalk);
      block(b,x,H+.79,Z,.87,.16,.87,base);
      b.lathe(6,[[H+.88,.32,base],[H+1,.26,chalk],[H+1.17,.12]],x,Z);
    }
    b.bar([x,1.08,d/2],[x,1.08-slope,d/2+run],.37,.27,chalk);
  }
}

// Four skirt panels meet a narrower two-slope roof and triangular gables.
function roof(b,l,w,d,y,rise,upper,gold){
  const tiles=gold?[0xcb7725,0xdb8727,0xe19630,0xc77225]:[0x334448,0x425456,0x45575a,0x3b5152];
  const edge=gold?0xf4b550:0x667a79, ridge=gold?0xffcf6c:0x899993;
  const inset=Math.min(upper?d*.47:2.9,w*.51),lip=upper?rise*.35:rise,turn=Math.min(d*.168,1.72);
  const a=w-inset,c=d-inset;
  function plane(side,s,top=false){
    const pos=(u,t,h=0)=>{
      const f=1-t,k=top?0:Math.abs(u)**3*f**3,m=side?d:w,n=side?w:d;
      const x=u*(top?a:m-inset*t),z=s*(top?c*f:n-inset*t);
      const v=y+h+(top?lip+(rise-lip)*t**1.16:lip*t**1.42+k*turn);
      return side?[z,v,x]:[x,v,z];
    };
    const steps=l===2?(top?Math.ceil(a/.28):Math.ceil((side?d:w)/.26)):l?12:4;
    const rows=l===2?4:l?3:1;
    for(let i=0;i<steps;i++){
      const u=i*2/steps-1,v=(i+1)*2/steps-1;
      for(let j=0;j<rows;j++){
        const p=j/rows,q=(j+1)/rows;
        b.quad(pos(u,p),pos(v,p),pos(v,q),pos(u,q),tiles[j],true);
        if(l===2){
          const m=(u+v)/2,r=(v-u)*.17;
          b.quad(pos(m-r,p),pos(m,p,.078),pos(m,q,.078),pos(m-r,q),edge,true);
          b.quad(pos(m,p,.078),pos(m+r,p),pos(m+r,q),pos(m,q,.078),tiles[0],true);
        }
      }
      if(top)continue;
      b.quad(pos(u,0),pos(v,0),pos(v,0,-.19),pos(u,0,-.19),edge);
      b.quad(pos(u,0,-.19),pos(v,0,-.19),pos(v,0,-.46),pos(u,0,-.46),lacquer);
      if(l)b.quad(pos(u,0,-.46),pos(v,0,-.46),pos(v,1,-lip-.46),pos(u,1,-lip-.46),wood);
      if(l===2&&i%2===1)b.bar(pos(u,0,-.395),pos(u,.88,-lip-.4),.17,.21,brass,false);
    }
    if(side)return;
    for(const u of [-1,1]){
      for(let i=0;i<rows;i++)b.bar(pos(u,i/rows,.14),pos(u,(i+1)/rows,.14),.32,.4,ridge,false);
      if(!top&&l){
        const [x,h,z]=pos(u,0,.13);
        b.bar([x,h,z],[x+u*.33,h+.52,z+s*.33],.32,.41,ridge);
      }
    }
  }
  for(const s of [-1,1]){
    plane(false,s);plane(true,s);
    if(upper){
      plane(false,s,true);
      const x=s*(a-.14);
      b.tri([x,y+lip,-c],[x,y+lip,c],[x,y+rise,0],0xe6cc98);
      if(l){
        b.bar([x,y+lip,0],[x,y+rise,0],.24,.26,red);
        b.bar([x,y+lip,-c],[x,y+lip,c],.26,.32,lacquer);
      }
    }
  }
  if(upper){
    block(b,0,y+rise+.17,0,a*2+.83,.52,.58,edge);
    for(const s of [-1,1]){
      b.bar([s*a,y+rise+.3,0],[s*(a+.45),y+rise+1,0],.42,.42,ridge);
      if(l)b.bar([s*(a+.45),y+rise+1,0],[s*(a-.14),y+rise+1.24,0],.31,.33,ridge);
    }
  }
}

function timber(b,l,half,depth,bays,y,h,open,gold,gate){
  const step=2*half/bays,beamY=y+h-.87;
  if(gate){
    const wing=half-step*.49;
    for(const s of [-1,1]){
      block(b,s*(half-wing*.5),h*.5,0,wing,h,depth*2-2.4,red);
      block(b,s*step*.43,2,0,.25,4,depth*2-2.52,wood);
    }
    block(b,0,h-.48,0,step,1.34,depth*2-.5,wood);
  }else if(!open)block(b,0,y+h/2,0,2*half-.8,h,2*depth-2.4,gold?0xe8a947:0xad4530);
  for(const s of [-1,1]){
    const z=depth*s;
    block(b,0,beamY,z,2*half+.72,.77,.62,lacquer);
    if(l){
      block(b,0,beamY+.04,z,2*half+.92,.33,.73,teal);
      block(b,0,beamY-.37,z,2*half+.91,.074,.71,brass);
      block(b,s*half,beamY,0,.54,.76,depth*2,red);
    }
    for(let i=0;i<=bays;i++){
      const x=i*step-half;
      if(l)b.lathe(l===2?10:6,[[y,.45,grey],[y+.34,.42,chalk],[y+.47,.31,red],[beamY-.57,.31,brass],[beamY-.46,.32,red],[beamY,.32]],x,z);
      else block(b,x,y+h/2,z,.61,h,.61,red);
      if(l===2)for(let k=0;k<3;k++){
        // Interlock each outward cantilever with a transverse arm.
        const j=beamY+.14+k*.29;
        block(b,x,j,z+s*(.35+k*.19),.38,.32,1.4+k*.47,k===1?red:teal);
        block(b,x,j+.03,z+s*(.88+k*.45),.98+k*.52,.23,.34,k===1?teal:red);
        block(b,x,j-.1,z+s*(1.04+k*.45),.34,.16,.15,brass);
      }
      if(i===bays||open||!l||(gate&&i===(bays-1)/2))continue;
      const cx=x+step*.5,w=step-.33,f=z-s*1.16;
      face(b,cx,y,f,w,h-.7,wood);
      face(b,cx,y+.2,f+s*.04,w-.34,h*.3,red);
      face(b,cx,y+h*.38,f+s*.04,w-.34,h*.42,ink);
      if(l===2){
        for(let j=1;j<12;j++){
          const post=j%3===0;
          face(b,x+.32+(step-.64)*j/12,y+(post?0:h*.38),f+s*.071,post?.14:.055,h*(post?.86:.42),post?red:0xb96639);
        }
        for(let j=0;j<=6;j++)
          face(b,cx,y+h*(.38+.07*j),f+s*.094,w-.31,j===0||j===6?.14:.062,0xb96639);
        for(const t of [-1,1])face(b,cx+t*.22,y+h*.27,f+s*.081,.12,.24,brass);
      }
    }
    if(l)for(let i=1;i<4;i++){
      const t=depth*(i/2-1);
      b.lathe(7,[[y,.44,base],[y+.44,.34,red],[beamY,.31]],s*half,t);
    }
  }
}
function banner([text,y,z,w,h],level){
  const canvas=document.createElement('canvas');
  canvas.width=w>h?768:180;canvas.height=w>h?182:720;
  const ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height,vertical=h>w;
  ctx.fillStyle='#18232a';ctx.fillRect(0,0,W,H);
  ctx.strokeStyle='#edbd5e';ctx.lineWidth=7;ctx.strokeRect(8,8,W-16,H-16);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ffe09b';
  ctx.font='bold '+Math.min(vertical?W*.81:H*.81,(vertical?H:W)*.86/text.length)+'px "Kaiti SC","STKaiti","Songti SC",serif';
  Array.from(text).forEach((ch,i)=>{
    const f=.06+.88*(i+.5)/text.length;
    ctx.fillText(ch,W*(vertical?.5:f),H*(vertical?f:.525));
  });
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const plaque=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map}));
  plaque.position.set(0,y,z);level.add(plaque);
}
function bell(b,l){
  block(b,0,6.43,0,.67,.68,10,wood);
  b.lathe(l===2?18:8,[[2.83,.7,0x523e25],[3,.76,brass],[3.09,.67,0x675132],[3.31,.6,brass],
    [3.36,.6,0x685134],[4.6,.54,brass],[4.69,.54,0x685134],[5.2,.49,0xb48038],
    [5.43,.19,0x3f3026],[8.21,.13]].map(([h,r,c])=>[h-1.91,r*1.32,c]));
  b.bar([-1.72,1.71,1.14],[1.72,1.71,1.14],.36,.39,wood);
  for(const x of [-1.38,1.38])b.bar([x,1.71,1.14],[x,6.39,.14],.053,.064,brass);
  for(const s of [-1,1]){
    block(b,0,7.07,s*4.84,10,.16,.2,red);
    if(l)for(let i=-7;i<=7;i++)block(b,i*.66,6.57,s*4.84,.15,1,.16,red);
  }
}
function sanctuary(b,l,opt){
  const {width,depth,count,tiers,yellow,tower,stairs}=opt;
  podium(b,l,width+1.6,depth+1.4,...stairs);
  const top=tiers.length-1;
  for(let i=0;i<=top;i++){
    const [y,rise]=tiers[i],start=i?tiers[i-1][0]+.36:0,
      w=width/2-i*1.52,d=depth/2-i*1.52;
    timber(b,l,w-2.12,d-1.89,count,start,y-start,tower&&i===0,opt.ochre??yellow,width===31&&i===0);
    roof(b,l,w,d,y,rise,i===top,yellow);
  }
  if(tower)bell(b,l);
}

function spring(b,l){
  podium(b,l,8,7,7,3.2,5);
  if(l)for(let i=-4;i<=4;i++)for(let j=-2;j<=2;j++)
    pad(b,j*1.59,.018,i*.774,1.565,.757,[0x9f9f92,0xb9b6a7,0xb8b5a7,0xa8a79d][(i+2*j+8)%4]);
  b.lathe(l===2?24:12,[[0,1.68,grey],[.18,1.68,base],[.24,1.55,chalk,true],[.32,1.46,chalk,true]]);
  const count=l===2?16:8;
  const point=(i,r,y)=>[Math.cos(i*2*Math.PI/count)*r,y,Math.sin(i*2*Math.PI/count)*r];
  for(let i=0;i<count;i++){
    const u=i+.012,v=i+.988;
    b.quad(point(u,1.03,.32),point(v,1.03,.32),point(v,1.03,1.15),point(u,1.03,1.15),i%2?base:ash);
    b.quad(point(u,1.13,1.05),point(v,1.13,1.05),point(v,1.13,1.26),point(u,1.13,1.26),ash);
    b.quad(point(u,1.13,1.26),point(v,1.13,1.26),point(v,.78,1.26),point(u,.78,1.26),i%2?chalk:base,true);
    b.quad(point(i,.78,1.26),point(i+1,.78,1.26),point(i+1,.78,.38),point(i,.78,.38),0x584d40);
  }
  b.lathe(count,[[.33,.995,grey],[.395,.995,0x152f30]]);
  b.lathe(12,[[.4,.265,0x724027],[1.08,.272,0x8c4b2b],[1.38,.268,0xba854d],[1.4,.245,0x865129],[1.41,.188,0xe1ac72]],.17,.16);
}

function graves(b,l){
  podium(b,l,34,44,10,3.8,6);
  pad(b,0,.03,1,7.4,42,base);
  for(const s of [-1,1]){
    pad(b,s*10,.04,8,11,21,0x647d42);
    if(l)for(let i=-4;i<22;i+=2)pad(b,0,.05,i,6.8,1.91,0xcac3ac);
    for(const x of [4,14]){
      block(b,s*x,1,-10,.21,.24,19,chalk);
      if(l)for(let z=-19;z<=-1;z+=2)block(b,s*x,.75,z,.3,1.6,.3,base);
    }
    if(!l)continue;
    for(const z of [13,15.2]){
      const x=s*3.4,c=0x383d3c;
      block(b,x,.18,z,1.8,.34,1.82,ash);
      block(b,x,.54,z,.71,.38,1.12,c);
      b.bar([x,.57,z+.18],[x,1.36,z-.18],.69,.5,c);
      b.lathe(8,[[1.29,.14,c],[1.48,.248,c],[1.77,.21,c],[1.83,.13]],x,z-.31);
      for(const t of [-1,1])b.bar([x+t*.31,1.28,z-.09],[x+t*.12,.89,z+.56],.2,.23,c);
    }
    for(let i=0;i<4;i++){
      const x=s*4.43,z=1.5+i*3;
      block(b,x,.24,z,1.89,.48,1.42,grey);
      if(!i){
        b.lathe(8,[[.48,.53,ash],[1.54,.34,base],[2.04,.43,ash],[2.2,.19,base],[2.49,.25,grey],[2.77,.22]],x,z);
        b.bar([x-s*.44,1.38,z],[x-s*.36,2.18,z],.23,.18,chalk);
      }else{
        const h=[0,1.47,1.05,.89][i];
        for(const t of [-1,1])block(b,x+t*.54,h/2+.28,z,.27,h-.39,.44,ash);
        block(b,x,h,z,1.51,.54,.58,ash);
        b.lathe(8,[[h-.24,.34,ash],[h+.14,.42,base],[h+.36,.19]],x-.45*s,z);
        b.lathe(8,[[h-.22,.31,ash],[h+.17,.37,base],[h+.33,.17]],x+.46*s,z);
        b.bar([x+s*.65,h+.11,z],[x+s*.97,h*.59,z],.11,.15,grey);
        for(const t of [-1,1])b.bar([x-s*.79,h+1/i,z+.12*t],[x-s*.64,h+1/i+.22,z+.16*t],.13,.14,grey);
        b.bar([x-s*.53,h,z],[x-s*.72,h+.98/i,z],.54,.45,ash);
        block(b,x-s*.92,h+.96/i,z,.65,.4,.35,base);
      }
    }
  }
  for(const [x,r] of [[0,4.68],[-9.4,3.3]]){
    const z=-10;
    b.lathe(l?32:10,[[.07,r,grey],[.32,r,ash],[1.3,r*.96,chalk],[1.43,r,0x60773d,true],[2.66,r*.77,0x738844,true],[3.18,r*.28,0x788947,true],[3.26,.05]],x,z);
    block(b,x,.48,z+r,2.33,.93,1.02,ash);
    block(b,x,2.15,z+r,1.33,3.27,.48,base);
    block(b,x,3.82,z+r,1.55,.31,.64,chalk);
    face(b,x,1.05,z+r+.25,.94,2.47,grey);
  }
}

export function temples(scene,geo,anchors){
  function put(name,x,y,z,r,h,angle,build,label){
    const model=stoneLOD(name,build,[197,630],[96,380],(node,l)=>{if(l&&label)banner(label,node)});
    model.rotation.y=angle;
    model.position.set(x,y,z);
    scene.add(model);
    anchors.push([x,z,r]);
    geo.travel.mark(x,z,r,y+h);
    geo.shadow(x,z,r*.91);
  }
  courts(scene,geo);
  function hall(name,x,y,z,opt,label){
    const {width,depth,tiers,yellow}=opt,[eave,rise]=tiers.at(-1);
    put(name,x,y,z,Math.hypot(width,depth)*.5,eave+rise+1.28,yellow?Math.PI:0,
      (b,l)=>sanctuary(b,l,opt),label);
  }
  hall('岳王庙门楼',-1451,16,-1038,{width:31,depth:15,count:5,stairs:[10,6,11],tiers:[[5.8,1.58],[10.82,4.3]]},['岳王庙',8.53,5.51,1.72,3.89]);
  hall('忠烈庙',-1451,27,-1095,{width:39,depth:25,count:5,stairs:[15,11,23],tiers:[[8,1.97],[12.89,5.74]]},['心昭天日',10.72,10.12,7.21,2.21]);
  put('岳飞与岳云墓园',-1505,18,-1060,24,4,Math.PI/2,graves);
  hall('净慈寺金刚殿',-70,8,1467,{width:31,depth:17,count:5,stairs:[8,5.9,11],tiers:[[6.53,4.86]],yellow:true},['敕建净慈禅寺',4.06,7.12,1.42,4.59]);
  hall('净慈寺大雄宝殿',-70,30,1540,{width:46,depth:34,count:7,stairs:[22,22,44],tiers:[[9.42,2.12],[15,6.03]],yellow:true},['具平等相',12.48,14.18,8.04,2.63]);
  hall('南屏晚钟钟楼',-120,11,1485,{width:17,depth:16,count:3,stairs:[8,6.4,11],tiers:[[6.1,1.46],[11.45,1.38],[16.44,4.12]],yellow:true,tower:true});
  put('运木古井',-120,18.5,1523,3.8,1.44,Math.PI,spring);
}


// Connect both hillside groups with terraced courts and stepped tile-capped walls.
// Layout follows the local terrain. These boundaries are schematic.
function courts(scene,geo){
  for(const [x,z,north] of [[-1476,-1068,true],[-94,1510,false]]){
    function layout(b,l){
      function wall(x1,z1,x2,z2){
        const count=Math.ceil(Math.hypot(x2-x1,z2-z1)/5);
        const dx=(x2-x1)/count,dz=(z2-z1)/count,clr=north?0xb95133:0xe6a43a;
        for(let i=0;i<count;i++){
          const X=x1+i*dx-x,Z=z1+i*dz-z;
          const y=3.35+Math.max(geo.ground(x+X,z+Z),geo.ground(x+X+dx,z+Z+dz));
          const beam=(h,w,d,c)=>b.bar([X,h,Z],[X+dx,h,Z+dz],w,d,c);
          beam(y-3,.68,6,clr);
          beam(y+.09,1.16,.24,0x37494b);
          if(!l)continue;
          beam(y+.24,.64,.13,0x62706c);
          beam(y-2.69,.78,.67,grey);
          block(b,X,y-2.21,Z,.88,4.83,.88,clr);
          block(b,X,y+.17,Z,1.36,.43,1.36,0x465455);
          if(l===2)for(let j=1;j<9;j++){
            block(b,X+dx*j/9,y+.19,Z+dz*j/9,dx?.13:1.15,.08,dx?1.15:.13,0x677876);
          }
        }
      }
      function court(x1,z1,x2,z2,y){
        const w=x2-x1,d=z2-z1,X=(x1+x2)/2-x,Z=(z1+z2)/2-z;
        block(b,X,y-5.03,Z,w,10,d,ash);
        pad(b,X,y,Z,w,d,0x817e76);
        if(!l)return;
        const nx=Math.ceil(w/(l===2?2.3:4)),nz=Math.ceil(d/(l===2?1.38:3));
        for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
          const c=[0xaaa893,0xb6b6a8,0xb1b1a4,0xa4a697][(i*i+3*j+i*j)%4];
          pad(b,x1-x+w*(i+.5)/nx,y+.014,z1-z+d*(j+.5)/nz,w/nx-.04,d/nz-.038,c);
        }
      }
      if(north){
        court(-1483,-1059,-1430,-1046.1,16.03);
        court(-1483,-1078,-1464,-1059,16.03);
        court(-1478,-1046,-1467,-1031,15.96);
        wall(-1534,-1036,-1467,-1036);
        wall(-1435,-1036,-1422,-1036);
        wall(-1534,-1036,-1534,-1116);
        wall(-1422,-1036,-1422,-1116);
        wall(-1534,-1116,-1422,-1116);
        for(const s of [-1,1]){
          const X=-1451-x+s*16.4;
          block(b,X,16.34,-1052-z,6.7,.59,7.8,chalk);
          pad(b,X,16.67,-1052-z,6.3,7.4,0x658148);
        }
      }else{
        court(-94,1476,-48,1478.6,8.06);
        court(-110.9,1482,-88,1489,11.41);
        court(-126,1493.5,-114,1498,11.1);
        court(-130,1513.4,-110,1519.6,15.46);
        court(-130,1519.6,-124,1533,18.54);
        court(-124,1526.4,-101,1533,18.51);
        court(-116,1519.6,-101,1526.4,18.52);
        court(-116,1513.4,-101,1519.6,15.49);
        for(let i=0;i<22;i++)court(-123,1498+i*.7,-117,1498.71+i*.7,11.32+i*.196);
        const n=l?42:10;
        for(let i=0;i<n;i++)court(-101+i*17/n,1518,-101+(i+1)*17/n,1524,18.54+(i+1)*10.9/n);
        wall(-138,1467,-127,1467);
        wall(-113,1467,-86,1467);
        wall(-54,1467,-35,1467);
        wall(-138,1467,-138,1565);
        wall(-35,1467,-35,1565);
        wall(-138,1565,-35,1565);
      }
    }
    const court=stoneLOD(north?'岳庙庭院':'净慈寺庭院',layout,[186,585],[94,360]);
    court.position.set(x,0,z);
    scene.add(court);
  }
}


// Shared mesh helpers for the smaller mountain compounds.
export {sanctuary,banner,block,pad};
