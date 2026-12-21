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
  const flights=slope>=18?4:slope>=9?2:1;
  const rest=flights>1?3.6:0,len=(run-rest*(flights-1))/flights;
  const climb=slope/flights,steps=l?Math.ceil(climb/.235):5;
  // Each landing interrupts the side masonry as well as the handrail.
  function piece(start,end,high,low,n){
    for(let i=0;i<n;i++){
      const z=start+(i+.5)*(end-start)/n,h=high-(high-low)*i/n;
      const fill=h+slope+2.1;
      block(b,0,h-fill*.5-.032,z,2*a,fill,(end-start)/n+.006,base);
      pad(b,0,h-.004,z,2*a,(end-start)/n,high===low?base:chalk);
      if(l&&flights>1)for(const side of [-1,1]){
        const x=side*(a+.014),p=(d,t)=>[x,h-t,d];
        const u=start+i*(end-start)/n,v=start+(i+1)*(end-start)/n;
        const seam=h-Math.floor(h);
        for(let j=seam+.12;j<fill;j++)b.quad(p(u,j),p(v,j),p(v,j+.048),p(u,j+.048),0x807c74);
        if(i%3===0)for(let j=0;j<fill-1;j+=2){
          const k=j+(i%2)+seam+.12;
          b.quad(p(u,k),p(u+.036,k),p(u+.036,k+1),p(u,k+1),0x968d7c);
        }
      }
    }
    if(l)for(const side of [-1,1]){
      const x=side*a;
      for(const [h,w,d,c] of [[.22,.72,.84,base],[.68,.82,.14,chalk],[1.08,.37,.27,chalk]])
        b.bar([x,h+high,start],[x,h+low,end],w,d,c);
      const pairs=Math.ceil((end-start)/4);
      for(let i=0;i<=pairs;i++){
        if(i===0&&start>d/2+.001)continue;
        const q=i/pairs,H=.56+high+q*(low-high),Z=start+(end-start)*q;
        block(b,x,H,Z,.71,1.78,.71,chalk);
        block(b,x,H+.79,Z,.87,.16,.87,base);
        b.lathe(6,[[H+.88,.32,base],[H+1,.26,chalk],[H+1.17,.12]],x,Z);
      }
    }
  }
  for(let f=0;f<flights;f++){
    const z=d/2+f*(len+rest),y=-f*climb;
    piece(z,z+len,y,y-climb,steps);
    if(f<flights-1)piece(z+len,z+len+rest,y-climb,y-climb,1);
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

// Low-poly stone and iron sculpture. Horizontal rings let shoulders, feet,
// wrists and the receding folds of the robe keep distinct silhouettes.
function sculpture(b,l){
  return (x,y,z,w,h,d,col,snow=0)=>{
    const n=l===2?8:5;
    const ring=(a,r,t)=>[x+w*r*Math.sin(a*2*Math.PI/n),y+h*t,z+d*r*Math.cos(a*2*Math.PI/n)];
    for(let i=0;i<n;i++){
      const a=ring(i,.79,-.62),c=ring(i+1,.79,-.62),e=ring(i,.96,.31),f=ring(i+1,.96,.31);
      b.tri(a,c,[x,y-h,z],col);b.quad(a,c,f,e,col);
      b.tri(e,f,[x,y+h,z],col,snow);
    }
  };
}

function kneeling(b,l,x,z,index){
  const iron=0x424747,light=0x535856,fold=0x313c3d,tie=0x8c8270;
  const shape=sculpture(b,l);
  const part=(a,y,c,w,h,d,k)=>shape(x+a,y,z+c,w,h,d,k);
  const limb=(a,c,w,k)=>b.bar([x+a[0],a[1],z+a[2]],[x+c[0],c[1],z+c[2]],w,w,k);
  block(b,x,.18,z,1.51,.34,1.89,ash);
  pad(b,x,.36,z,1.53,1.91,base);
  // Hips are raised above the heels, the thighs angle down to the knees.
  for(const t of [-1,1]){
    part(.19*t,.53,.16,.145,.17,.56,fold);
    part(.19*t,.45,.72,.13,.13,.18,iron);
    part(.19*t,.545,-.33,.18,.23,.22,light);
    limb([.175*t,.52,-.33],[.16*t,.88,.12],.296,iron);
  }
  part(0,.86,.12,.385,.28,.33,iron);
  part(0,1.19,-.015,.354,.47,.235,iron);
  part(0,1.395,-.12,.435,.27,.25,iron);
  part(0,1.59,-.228,.14,.24,.15,fold);
  part(0,1.785,-.289,.206,.275,.215,light);
  part(0,1.954,-.26,.219,.154,.217,fold);
  if(index===1)part(0,2.075,-.2,.102,.092,.11,fold);
  for(const t of [-1,1]){
    part(t*.345,1.393,-.086,.162,.19,.188,light);
    limb([t*.36,1.39,-.071],[t*.37,1.073,.305],.201,iron);
    part(t*.37,1.073,.305,.13,.13,.139,iron);
    limb([t*.37,1.073,.305],[t*.093,.976,.468],.155,light);
    part(t*.066,.927,.484,.094,.113,.101,light);
    limb([t*.14,.94,.554],[t*.143,1.031,.54],.044,tie);
  }
  for(const h of [.957,1.002])limb([-.166,h,.55],[.166,h,.55],.034,tie);
}

function honorGuard(b,l,x,z,s,i){
  const form=sculpture(b,l),dark=0x938b79;
  const part=(a,y,c,w,h,d,k=base)=>form(x-s*a,y,z+c,w,h,d,k,.52);
  const p=(a,y,c=0)=>[x-s*a,y,z+c];
  block(b,x,.22,z,i<3?1.26:2.44,.42,1.39,grey);
  pad(b,x,.445,z,i<3?1.28:2.46,1.4,base);
  if(i<3){
    const general=i===1;
    b.lathe(l===2?12:6,[[.44,.47,ash],[.64,.48,base],[1.47,.31,dark],[1.6,.36,base],[2.12,.41,ash],[2.21,.19]],x,z);
    part(.03,2.39,0,.227,.31,.213);
    if(general){
      b.lathe(9,[[2.48,.265,grey],[2.58,.279,dark],[2.75,.19,ash],[2.85,.052,base]],x,z);
      for(let j=0;j<3;j++)b.lathe(9,[[1.69+j*.119,.396,dark],[1.765+j*.119,.376]],x,z,false);
      b.bar(p(.5,.45),p(.5,1.85),.121,.145,dark);
    }else{
      b.lathe(8,[[2.54,.233,ash],[2.7,.247,grey],[2.91,.184,base]],x,z);
      b.bar(p(.46,1.61),p(.537,2.27),.22,.1,chalk);
    }
    for(const t of [-1,1]){
      part(.01,2.051,t*.364,.235,.24,.213,general?dark:base);
      b.bar(p(.074,2,t*.368),p(.25,1.61,t*.364),.26,.3,base);
      b.bar(p(.25,1.61,t*.364),p(.47,1.78,t*.08),.25,.232,ash);
      part(.46,1.77,t*.092,.121,.12,.127);
    }
    return;
  }
  const horse=i===3,tiger=i===4,h=horse?1.57:tiger?1.02:.94;
  part(-.14,h,0,.88,.46,.415);
  for(const t of [-1,1]){
    for(const a of [-.67,.39]){
      b.bar(p(a,.51,t*.2),p(a+.03,h,t*.2),horse?.17:.24,horse?.17:.26,ash);
      part(a,.548,t*.2,.15,.12,.137,dark);
    }
    part(-.68,h-.11,t*.116,.294,.396,.316);
  }
  if(horse){
    b.bar(p(.38,h),p(.61,2.43),.395,.43,base);
    part(.58,2.4,0,.29,.36,.205);
    b.bar(p(.62,2.46),p(1.04,2.09),.327,.315,ash);
    b.bar(p(.09,h),p(.381,2.51),.21,.17,dark);
    b.bar(p(-.9,h),p(-1.09,.71),.185,.174,dark);
    part(-.182,h+.361,0,.44,.17,.467,dark);
    for(const t of [-1,1])part(.52,2.69,t*.14,.07,.22,.072);
  }else{
    part(.449,h+.085,0,.387,.421,.342);
    part(.699,h+.37,0,.339,.395,.341);
    part(.95,h+.25,0,.243,.18,.231,ash);
    for(const t of [-1,1]){
      if(tiger)part(.57,h+.62,t*.224,.145,.152,.09,dark);
      else{
        for(let j=0;j<7;j++){
          const horn=j=>p(.644+.225*Math.cos(j*.78),h+.517+.207*Math.sin(j*.78),t*.3);
          b.bar(horn(j),horn(j+1),.105,.112,dark);
        }
      }
    }
    if(tiger)b.bar(p(-.89,h),p(-.97,.56,.33),.12,.14,dark);
  }
}

function graves(b,l){
  podium(b,l,34,44,10,3.8,6);
  pad(b,0,.03,1,7.4,42,base);
  if(l)for(let i=-4;i<22;i+=2)pad(b,0,.05,i,6.8,1.91,0xcac3ac);
  const form=sculpture(b,l);
  let seed=441;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const tuft=([x,y,z])=>{
    const h=.13+rnd()*.28;
    for(let k=0;k<6;k++){
      const a=6.28*rnd(),u=x+.064*Math.sin(a),v=z+.08*Math.cos(a);
      b.tri([u-.058,y-.062,v],[u+.06,y-.05,v],[u+h*.49*Math.cos(a),y+h*(.58+rnd()*.52),v+h*.41*Math.sin(a)],k%2?0x7c9147:0x9bab55);
    }
  };
  for(const s of [-1,1]){
    const slope=(u,z)=>[s*(5.73+10.6*u),.072+Math.sin(u*Math.PI)*(.79+.29*Math.cos(z*.59)),z];
    const m=l?10:4;
    for(let i=0;i<m;i++)for(let j=0;j<2*m;j++){
      const u=i/m,v=(i+1)/m,z=-1+j*10/m,t=z+10/m;
      b.quad(slope(u,z),slope(v,z),slope(v,t),slope(u,t),0x7b9554,.88);
      if(l===2&&i>0&&rnd()>.46){
        const a=u+rnd()*.07,c=z+rnd()*.8;
        for(let k=0;k<1+4*rnd();k++)tuft(slope(a+.027*rnd(),c+.2*rnd()));
      }
    }
    for(const x of [4,14]){
      block(b,s*x,1,-10,.21,.24,19,chalk);
      if(l)for(let z=-19;z<=-1;z+=2)block(b,s*x,.75,z,.3,1.6,.3,base);
    }
    if(!l)continue;
    for(let i=0;i<4;i++){
      const [x,y,z]=slope(.55+.16*Math.sin(i*7),2+i*4.8),h=3.44+Math.cos(2*i);
      b.bar([x,y-.72,z],[x,y+2,z],.28,.27,wood);
      for(let k=0;k<16;k++){
        const t=k/16,r=1.09-.57*t,a=k*2.4;
        form(x+r*.45*Math.sin(a),y+1.37+(h-.7)*t,z+r*.45*Math.cos(a),r,1.15,r*.96,
          [0x395a41,0x467253,0x406343,0x4b7146][k%4],k<10?.12:.79);
      }
      for(let k=1;k<=21;k++){
        const r=1+1.33*Math.sin(k*7.3),u=x+r*Math.cos(k*2.4),v=z+r*Math.sin(k*2.4);
        form(u,y+.085+.31*Math.sin(k*4),v,.86,.72,.788,k%3?0x688344:0x5a7946,.81);
      }
    }
    // Paired at each side of the entrance, facing the mounds.
    for(let i=0;i<2;i++)kneeling(b,l,s*(2.69+1.64*i),13.28,i);
    for(let i=0;i<6;i++)honorGuard(b,l,s*4.42,.47+i*2.19,s,i);
  }
  if(l)for(const s of [-1,1]){
    for(const [u,v,w,d] of [[s*8,-19.1,7,2],[s*15.44,-7.86,1.32,8.8],...(s>0?[[9.96,-10,5.5,8.13]]:[])]){
      const n=l===2?12:6;
      const p=(i,j)=>{
        const a=2*i/n-1,c=2*j/n-1;
        return [u+a*w,.053+.61*(1-a*a)*(1-c*c),v+c*d];
      };
      for(let i=0;i<n;i++)for(let j=0;j<n;j++){
        b.quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),0x809852,.86);
        if(l===2&&rnd()>.69)tuft(p(i+rnd(),j+rnd()));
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
  put('岳飞与岳云墓园',-1505,18,-1060,24,7,Math.PI/2,graves);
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
        block(b,X,y-10.03,Z,w,20,d,ash);
        if(l&&d>1.5&&w>1.5){
          const rows=Math.floor(Math.min(y-1,16)/.8);
          for(let j=0;j<rows;j++){
            const h=y-.08-j*.8;
            for(const side of [-1,1]){
              face(b,X,h,Z+side*(d/2+.018),w,.043,grey);
              const u=X+side*(w/2+.018);
              b.quad([u,h,Z-d*.5],[u,h,Z+d*.5],[u,h+.043,Z+d*.5],[u,h+.043,Z-d*.5],grey);
              if(l===2){
                for(let k=1+j%2;k<w;k+=2)face(b,X-w/2+k,h-.8,Z+side*(d/2+.019),.034,.8,grey);
                for(let k=1+j%2;k<d;k+=2){
                  const v=Z-d*.5+k;
                  b.quad([u,h,v],[u,h,v+.034],[u,h-.8,v+.034],[u,h-.8,v],grey);
                }
              }
            }
          }
        }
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
        court(-117.05,1513.4,-101,1519.6,18.52);
        // Carry the landing beneath the flight's first riser and cap the
        // returns on both sides, up to the lateral staircase.
        court(-124.08,1519.42,-115.92,1526.52,18.445);
        court(-130,1513.4,-122.95,1519.6,18.54);
        court(-101,1513.4,-94.02,1518,18.49);
        court(-101,1524,-93.77,1533,18.51);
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
