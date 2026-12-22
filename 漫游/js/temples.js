// The two compounds use the same detail levels and exposed surfaces as the bridges.
import * as T from '../vendor/three.module.min.js';
import {stoneLOD,gardenRoof,post} from './architecture.js';

const ash=0xa49985, chalk=0xddd7c2, grey=0x827d71, base=0xb7b29e, red=0xa43824,
  lacquer=0x721f16, wood=0x4f2a20, teal=0x28605e, ink=0x182d30, brass=0xeeb35e;
function block(b,x,y,z,w,h,d,c){
  b.bar([x-w/2,y,z],[x+w/2,y,z],d,h,c);
}
function face(b,x,y,z,w,h,c){
  b.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c);
}
function pad(b,x,y,z,w,d,c,snow=true){
  b.quad([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],c,snow);
}
function podium(b,l,w,d,drop,slope,run,snow=true){
  // The rear platform embeds into the hillside. The stair descends to the forecourt.
  block(b,0,-drop/2-.06,0,w-.4,drop,d-.4,ash);
  block(b,0,-.19,0,w,.31,d,base);
  pad(b,0,0,0,w,d,snow===true?chalk:grey,snow);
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
function banner([text,y,z,w,h,offset=0],level){
  const tablet=text==='泉跑虎';
  const canvas=document.createElement('canvas');
  canvas.width=w>h?768:180;canvas.height=tablet?292:w>h?182:720;
  const ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height,vertical=h>w;
  ctx.fillStyle=tablet?'#353a35':'#18232a';ctx.fillRect(0,0,W,H);
  ctx.strokeStyle=tablet?'#474940':'#edbd5e';ctx.lineWidth=7;ctx.strokeRect(8,8,W-16,H-16);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=tablet?'#b7b6a7':'#ffe09b';
  ctx.font='bold '+Math.min(vertical?W*.81:H*.81,(vertical?H:W)*.86/text.length)+'px "Kaiti SC","STKaiti","Songti SC",serif';
  Array.from(text).forEach((ch,i)=>{
    const f=.06+.88*(i+.5)/text.length;
    ctx.fillText(ch,W*(vertical?.5:f),H*(vertical?f:.525));
  });
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const plaque=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map}));
  plaque.position.set(offset,y,z);level.add(plaque);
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

// The well sits beneath an open timber canopy, inside the Jigong courtyard.
// All heights use the existing paved landing as their zero.
function spring(b,l){
  const {PI,cos,sin,abs,max}=Math;
  const timber=0x56382b,bracket=0x765037;
  podium(b,l,8,7,7,3.2,5,.68);
  for(let i=-4;i<=4;i++)for(let j=-3;j<=3;j++){
    const u=j*8/7,v=i*7/9,r=Math.hypot(u*.9,v);
    pad(b,u,.016+.003*cos(7*i+j),v,1.127,.759,
      (r<2.76?[0x8d897c,0x999587,0x8d8b83,0x96958a]:[0xafad9f,0xb9b6a7,0xb8b5a7,0xa8a79d])[(i+2*j+12)%4],
      -15);
  }
  // An octagonal foot transitions to a circular opening. Several rope
  // grooves cut the edge at different depths, including the inner bevel.
  const n=[16,48,128][l];
  const section=i=>{
    const a=i*2*PI/n,c=cos(a),s=sin(a),oct=.924/max(abs(c),abs(s),abs(c+s)*.707107,abs(c-s)*.707107);
    const pt=(r,h)=>[r*c,h,r*s];
    let wear=0;
    for(const j of [3,7,22,33,35,38,61,81,84,105,116,118]){
      const u=(a-PI*j/64)*.5;
      wear+=Math.exp(-2100*sin(u)**2)*(.024+.068*sin(j)**2);
    }
    const wav=.012*sin(5*a)+.004*cos(19*a),h=.827+wav;
    return [pt(.837*oct,.019),pt(.775*oct,.138),pt(.68*oct,.71+wav),
      pt(.652*oct,h-.016-.24*wear),pt(.598*oct,h-.34*wear),
      pt(.431+wav,h-.014-wear),pt(.397+.31*wear,h-.057-1.04*wear),
      pt(.371+.2*wear,.535+wav),pt(.347,.274),pt(.312,.031)];
  };
  for(let i=0;i<n;i++){
    const a=section(i),c=section(i+1);
    for(const [j,col] of [0x63625a,0x87877e,0x928f84,0xaaa698,0xb0aa9c,0x898477,0x534f44,0x38352d,0x211f1f].entries()){
      b.quad(a[j],c[j],c[j+1],a[j+1],col,j<7?-13:false);
    }
    b.tri(a[9],c[9],[0,.03,0],0x121a19);
  }
  // A small edge of the timber stays down the shaft.
  b.lathe(16,[[.027,.153,0x241e18],[.258,.135,0x473527],[.273,.122,0x38281d],[.277,.069,0x573d28]],-.081,-.093);
  const r=1.83;
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      const x=s*r,z=t*r;
      post(b,l,x,0,z,4.056,.178,timber);
      block(b,x,3.417,z,.501,.213,.49,bracket);
      for(let k=0;k<2;k++){
        const y=3.589+.319*k,w=.849+.436*k;
        block(b,x,y,z,w,.16,.278,timber);
        block(b,x,y+.116,z,.276,.163,w,bracket);
        if(l)for(const d of [-1,1]){
          block(b,x+w*.388*d,y+.139,z,.203,.164,.288,0x72472e);
          block(b,x,y+.254,z+w*.388*d,.264,.167,.222,timber);
          if(!k){
            b.bar([x,3.021,z],[x+.837*d,3.473,z],.152,.138,bracket);
            b.bar([x,3.01,z],[x,3.467,z+.837*d],.154,.138,bracket);
          }
        }
      }
      b.bar([x,3.958,z],[s*2.623,4.242,t*2.623],.198,.223,bracket);
    }
    for(const y of [3.635,4.097]){
      block(b,0,y,s*r,4.37,.192,.165,timber);
      block(b,s*r,y,0,.163,.192,4.37,timber);
    }
    if(l)for(let i=-7;i<=7;i++){
      block(b,.193*i,3.871,r*s,.071,.319,.085,bracket);
      block(b,r*s,3.871,.193*i,.084,.319,.071,bracket);
    }
  }
  gardenRoof(b,l,0,3.967,0,5.62,5.62,1.926,0,timber);
  // Nested framing seen when looking up from the well.
  if(l)for(let i=0;i<5;i++){
    const w=1.43-.219*i,y=4.379+i*.194;
    for(const s of [-1,1]){
      block(b,0,y,w*s,2*w+.103,.133,.115,i%2?timber:bracket);
      block(b,w*s,y,0,.121,.133,2*w+.112,i%2?bracket:timber);
    }
  }
  // Low sloping bronze panel with a shadow line under the lip.
  const edge=(u,t,h=0)=>[-1.153+u,.361-.074*t+h,1.41+.173*t];
  for(const s of [-1,1])block(b,-1.153+s*.159,.175,1.378,.058,.328,.139,0x4d473a);
  for(const h of [0,.016]){
    const w=h?.216:.253,d=h?.816:1;
    b.quad(edge(-w,-d,h),edge(w,-d,h),edge(w,d,h),edge(-w,d,h),h?0x6a593f:0x96774e);
  }
  // Recessed doors and sash windows of the neighbouring hall.
  block(b,0,.174,-7.33,15.62,.443,5.16,0x84847c);
  pad(b,0,.406,-7.33,15.62,5.16,0xb9b4a2);
  for(let j=0;j<3;j++){
    block(b,0,.168-.066*j,-4.585+j*.337,3.86,.368-j*.132,.351,0x93948c);
    pad(b,0,.359-.129*j,-4.585+j*.337,3.886,.347,0xb1b1a6);
  }
  block(b,0,2.454,-8,14.673,4.136,3.416,0xddd9c7);
  for(let i=-2;i<=2;i++){
    const x=i*2.776;
    block(b,x,2.431,-6.268,2.76,4.002,.174,timber);
    block(b,x,2.761,-6.173,2.578,2.861,.074,0x302922);
    for(const t of [-1,1]){
      const u=x+1.388*t;
      if(t>0||i===-2)post(b,l,u,.393,-5.406,4.161,.174,0x817c70);
      block(b,x+.826*t,1.012,-6.11,.599,1.16,.128,0x63412e);
      block(b,x+.255*t,1.012,-6.11,.491,1.16,.128,0x704b33);
    }
    if(l){
      for(let k=-8;k<=8;k++)block(b,x+k*.154,2.741,-6.097,.042,2.822,.074,k%4?0x78553b:0x97704b);
      for(const y of [.529,1.151,1.572,2.04,3.315,3.621,3.956,4.197])block(b,x,y,-6.015,2.662,.073,.112,bracket);
      for(const s of [-1,1])block(b,x+s*.083,1.37,-6.013,.062,.114,.121,0xac8950);
    }
  }
  block(b,0,4.243,-5.42,14.888,.387,.296,timber);
  gardenRoof(b,l,0,4.518,-7.271,16.671,6.274,2.392,6.71,timber);
  const foliage=greenery(b,l);
  // Leave the passage to the stairs open on the east side.
  for(let j=0;j<5;j++){
    const v=1.71-2.22*j;
    block(b,-8.22,1.16,v,.334,2.39,2.24,0xdddacb);
    block(b,-8.22,.231,v,.412,.496,2.24,0x818172);
    block(b,-8.22,2.385,v,.65,.17,2.243,0x454d47);
    pad(b,-8.22,2.48,v,.654,2.23,0x5c675d);
    if(j>=3)continue;
    for(let k=0;k<8;k++){
      const a=j*8+k,x=-7.462+.396*sin(a*3.4),z=v-.92+k*.247,h=.409+.263*cos(a*3)**2;
      foliage(x,.54,z,.655,h,.705,a%3?0x486139:0x61774d,.81);
      if(l)foliage(x+.53,.312,z+.07,.466,h*.636,.431,a%2?0x647d47:0x445e40,.69);
    }
  }
  for(const s of [-1,1]){
    const x=3.158*s;
    b.lathe(10,[[.036,.319,0x564638],[.153,.316,0x705841],[.623,.501,0x513e34],[.702,.49,0x4a3b32]],x,-4.041);
    b.bar([x,.589,-4.04],[x+.089,1.68,-4.06],.126,.129,timber);
    for(let i=0;i<6;i++)foliage(x+.303*sin(i*2.4),1.414+.103*i,-4.033+.316*cos(i*2.4),.47,.368,.376,i%2?0x476044:0x4c6943,.63);
  }
}

// Small tiers overlap to soften the edges of the clipped shrubs.
function greenery(b,l){
  return (x,y,z,w,h,d,col,snow=0)=>{
    const n=l===2?8:5;
    const ring=(a,r,t)=>{
      const u=a*2*Math.PI/n,phase=x*.91+z*1.77;
      const radius=r*(1+.085*Math.sin(3*u+phase));
      return [x+w*radius*Math.sin(u),y+h*(t+.115*Math.cos(2*u+phase)),z+d*radius*Math.cos(u)];
    };
    for(let i=0;i<n;i++){
      const a=ring(i,.72,-.62),c=ring(i+1,.72,-.62),e=ring(i,.96,.14),f=ring(i+1,.96,.14);
      const u=ring(i,.72,.67),v=ring(i+1,.72,.67);
      b.tri(a,c,[x,y-h,z],col);b.quad(a,c,f,e,col);
      b.quad(e,f,v,u,col,snow*.72);
      b.tri(u,v,[x,y+h,z],col,snow);
    }
  };
}

// Local sculpture coordinates are forward, up, across. Elliptical sections
// define the spine and drapery. Sweeps use a transported section for details.
function carving(b,l,p,stone=false){
  const near=l===2,n=near?12:6;
  const coat=s=>stone?(s>.43?-7:-8):s;
  function loft(col,rows,side=false,snow=0,N=n,pos=p){
    snow=coat(snow);
    let last,tip;
    for(const [u,v,w,r,t] of rows){
      const ring=[];
      for(let k=0;k<N;k++){
        const a=k*2*Math.PI/N,d=r*Math.cos(a),z=w+t*Math.sin(a);
        ring.push(pos(side?u:u+d,side?v+d:v,z));
      }
      if(last)for(let k=0;k<N;k++){
        const j=(k+1)%N;
        if(tip)b.tri(last[k],ring[j],ring[k],col,snow);
        else if(!r)b.tri(last[k],last[j],ring[k],col,snow);
        else b.quad(last[k],last[j],ring[j],ring[k],col,snow);
      }
      last=ring; tip=!r;
    }
    for(const i of [0,rows.length-1]){
      const [u,v,w,r,t]=rows[i];
      if(!r||!t)continue;
      for(let k=0;k<N;k++){
        const q=j=>{const a=j*Math.PI*2/N,d=r*Math.cos(a);return pos(side?u:u+d,side?v+d:v,w+t*Math.sin(a))};
        b.tri(pos(u,v,w),q(k),q(k+1),col,snow);
      }
    }
  }
  function oval(c,x,y,z,a,h,w,snow=0){
    const rows=near?[[-1,0],[-.71,.71],[0,1],[.71,.71],[1,0]]:[[-1,0],[0,1],[1,0]];
    loft(c,rows.map(([u,r])=>[x,y+h*u,z,a*r,w*r]),false,snow,near?8:5);
  }
  function sweep(c,rows,snow=0,N=near?7:4){
    snow=coat(snow);
    const pts=rows.map(r=>new T.Vector3(...r)),end=pts.length-1;
    let axis,prev;
    for(let i=0;i<=end;i++){
      const d=pts[Math.min(end,i+1)].clone().sub(pts[Math.max(0,i-1)]).normalize();
      if(!axis||Math.abs(axis.dot(d))>.99)axis=new T.Vector3(0,0,1-Math.round(Math.abs(d.z))).addScalar(.0001);
      axis.addScaledVector(d,-axis.dot(d)).normalize();
      const ortho=new T.Vector3().crossVectors(d,axis),rad=rows[i][3];
      const ring=Array.from({length:N},(_,k)=>{
        const a=k*2*Math.PI/N;
        return p(...pts[i].clone().addScaledVector(axis,rad*Math.cos(a)).addScaledVector(ortho,rad*Math.sin(a)).toArray());
      });
      for(let k=0;k<N;k++){
        const j=(k+1)%N;
        if(i)b.quad(prev[k],prev[j],ring[j],ring[k],c,snow);
        if(!i||i===end)b.tri(p(...pts[i].toArray()),ring[k],ring[j],c,snow);
      }
      prev=ring;
    }
  }
  return {near,loft,oval,sweep,p};
}
function bust(g,x,y,k,stone,shade,sunken,beard,bow){
  const {loft,oval,sweep,near}=g;
  const at=(a,h,t)=>[x+k*(a-h*bow),y+k*(h+a*-bow),k*t];
  loft(stone,[[-.05,-.22,0,.12,.12],[.025,-.155,0,.154,.148],
    [0,-.073,0,.184,.176],[0,.09,0,.183,.177],[-.015,.155,0,.157,.156]],false,0,near?12:6,(u,v,t)=>g.p(...at(u,v,t)));
  if(!near)return;
  const line=(c,pts)=>sweep(c,pts.map(([a,h,t,r])=>[...at(a,h,t),k*r]),0,5);
  for(const s of [-1,1]){
    oval(shade,...at(-.021,-.027,s*.168),.046*k,.081*k,.035*k);
    line(shade,[[.193,.019,.017*s,.023],[.178,.037,.065*s,.024],[.129,.021,.127*s,.012]]);
    line(sunken,[[.178,-.002,.035*s,.006],[.166,-.009,.074*s,.008],[.149,-.002,.104*s,.004]]);
    if(beard)line(shade,[[.194,-.091,0,.015],[.181,-.105,.073*s,.019],[.151,-.153,.104*s,.007]]);
  }
  line(stone,[[.173,.022,0,.021],[.201,-.066,0,.037],[.177,-.084,0,.021]]);
  line(sunken,[[.163,-.123,-.064,.005],[.182,-.125,0,.007],[.163,-.123,.064,.005]]);
  if(beard)loft(shade,[[.124,-.135,0,.07,.118],[.117,-.209,0,.055,.09],[.101,-.316,0,.025,.019]],false,0,9,(u,v,t)=>g.p(...at(u,v,t)));
}
function kneeling(b,l,x,z,index){
  const g=carving(b,l,(u,y,t)=>[x+t,y,z-u]),{loft,oval,sweep,near}=g;
  const iron=0x515653,relief=0x63655f,shade=0x393f40,dark=0x252f30;
  block(b,x,.174,z,1.48,.31,1.85,ash);
  block(b,x,.322,z,1.53,.075,1.9,base);
  pad(b,x,.361,z,1.53,1.9,base);
  // Both knees touch the slab. The shins lie flat behind the bent thighs.
  for(const t of [-1,1]){
    const d=t*.17;
    loft(iron,[[-.65,.458,d,.085,.091],[-.47,.475,d,.114,.126],[-.12,.501,d,.145,.153],
      [.21,.52,d,.176,.16],[.427,.514,d,.155,.164],[.526,.507,d,.086,.092],[.539,.5,d,.016,.024]],true);
    loft(iron,[[.362,.36,d,.102,.105],[.357,.49,d,.179,.173],[.264,.654,d,.185,.169],
      [.118,.847,d,.194,.174],[-.015,.974,d,.198,.171],[-.047,1.036,d,.147,.136]]);
    loft(shade,[[-.819,.405,d,.033,.056],[-.782,.425,d,.069,.105],[-.61,.462,d,.103,.105],[-.56,.482,d,.072,.096]],true);
    if(near)for(let j=0;j<2;j++){
      const h=.585+j*.078;
      sweep(relief,[[.35,h-.046,d+t*.15,.016],[.416,h,d+t*.11,.026],[.478-j*.07,h+.045,d,.011]]);
    }
  }
  // The upper body leans from the hips, leaving the shins visible in profile.
  loft(iron,[[-.072,.757,0,.171,.265],[-.07,.881,0,.252,.329],[-.041,1.012,0,.248,.32],
    [.042,1.196,0,.219,.286],[.144,1.381,0,.222,.303],[.24,1.56,0,.203,.329],
    [.264,1.605,0,.174,.296],[.287,1.654,0,.123,.16]]);
  loft(shade,[[.014,1.09,0,.245,.311],[.05,1.191,0,.233,.297]]);
  const dh=index===1?-.029:.011;
  oval(iron,.317,1.65,0,.139,.147,.132);
  bust(g,.406,1.787+dh,.88,relief,iron,dark,index===0,.39);
  loft(shade,[[.371,1.844+dh,0,.172,.172],[.341,1.925+dh,0,.181,.172],[.31,1.987+dh,0,.121,.138],[.304,2.017+dh,0,.06,.074]]);
  if(index===1)oval(shade,.222,1.988,0,.103,.086,.107);
  for(const t of [-1,1]){
    sweep(iron,[[.255,1.53,t*.23,.109],[.185,1.499,t*.308,.13],[.054,1.355,t*.353,.128],
      [-.126,1.128,t*.356,.118],[-.218,1.077,t*.279,.103],[-.327,1.061,t*.096,.078]]);
    oval(relief,-.363,1.034,t*.071,.088,.099,.081);
    if(near){
      sweep(relief,[[.316,1.636,t*.133,.024],[.395,1.55,t*.139,.029],[.397,1.437,t*.047,.025],[.365,1.366,-t*.036,.013]]);
      sweep(shade,[[.094,1.427,t*.427,.018],[.048,1.389,t*.474,.026],[-.049,1.323,t*.452,.012]]);
    }
  }
  for(const h of [1.041,1.089])sweep(0x8d8270,[[-.361,h,-.17,.022],[-.447,h,0,.024],[-.361,h,.17,.022]]);
}

function official(b,g,martial){
  const {loft,oval,sweep,near}=g;
  const robe=0xb9b5a7,trim=0x958f80,tint=0xcac5b6,dark=0x685f53;
  for(const t of [-1,1])oval(trim,.175,.536,t*.172,.249,.096,.133);
  loft(robe,[[0,.515,0,.326,.402],[0,.63,0,.348,.412],[0,.923,0,.332,.397],
    [0,1.35,0,.266,.328],[0,1.55,0,.234,.313],[0,1.815,0,.262,.355],
    [0,2.009,0,.232,.351],[0,2.128,0,.18,.244],[0,2.187,0,.141,.14]],false,.31);
  loft(trim,[[0,1.35,0,.293,.346],[0,1.44,0,.276,.351]]);
  bust(g,.021,2.312,1.04,tint,trim,dark,!martial,.042);
  if(martial){
    loft(trim,[[0,2.386,0,.222,.243],[0,2.414,0,.264,.26],[0,2.524,0,.229,.242],
      [0,2.694,0,.152,.153],[0,2.749,0,.066,.067],[0,2.817,0,.034,.035]],false,.74);
    loft(trim,[[.451,.445,0,.032,.036],[.451,.644,0,.047,.073],[.451,1.49,0,.047,.097]]);
    sweep(dark,[[.451,1.452,0,.041],[.451,1.867,0,.039]]);
    oval(trim,.451,1.899,0,.065,.062,.07);
    sweep(trim,[[.451,1.58,-.229,.033],[.451,1.528,-.174,.044],[.451,1.5,0,.058],
      [.451,1.528,.174,.044],[.451,1.58,.229,.033]]);
    if(near){
      sweep(tint,[[.483,.504,0,.007],[.495,.674,0,.011],[.495,1.496,0,.012]]);
      loft(robe,[[0,2.451,0,.256,.255],[0,2.482,0,.248,.258]]);
      oval(robe,0,2.816,0,.046,.066,.05,.78);
    }
    if(near)for(let j=0;j<4;j++){
      const y=.86+.121*j;
      loft(trim,[[0,y,0,.36-.021*j,.419-.016*j],[0,y+.095,0,.335-.021*j,.397-.016*j]]);
    }
  }else{
    loft(trim,[[0,2.397,0,.201,.201],[-.006,2.502,0,.216,.212],
      [-.043,2.735,0,.185,.199],[-.05,2.822,0,.16,.15]],false,.68);
    loft(tint,[[0,2.45,0,.22,.218],[0,2.489,0,.228,.222]]);
    for(const t of [-1,1])sweep(trim,[[-.061,2.49,t*.165,.034],[-.103,2.457,t*.318,.038],[-.179,2.39,t*.49,.032]]);
    b.bar(g.p(.437,1.565,0),g.p(.565,2.129,0),.179,.046,chalk);
  }
  for(const t of [-1,1]){
    if(martial){
      for(let k=0;k<3;k++)oval(k===2?trim:robe,.025,2.019-.111*k,t*(.353+.034*k),.288,.18,.196,.34);
      sweep(trim,[[.001,1.88,t*.362,.143],[.076,1.658,t*.394,.148],[.131,1.605,t*.379,.134],[.298,1.627,t*.219,.127],[.398,1.713,t*.08,.086]]);
    }else{
      loft(robe,[[.216,1.155,t*.314,.124,.102],[.206,1.287,t*.314,.24,.168],
        [.174,1.58,t*.332,.259,.181],[.036,1.959,t*.342,.175,.13],[0,2.069,t*.266,.117,.086]]);
      sweep(robe,[[.182,1.479,t*.359,.172],[.306,1.625,t*.272,.193],[.374,1.707,t*.122,.141]]);
    }
    const h=1.72+t*.053;
    oval(tint,.448,h,t*.059,.089,.069,.102);
    if(near){
      const r=martial?.105:.151;
      sweep(trim,[[.339,h-.019,t*.183,r],[.384,h-.01,t*.139,r*.99]]);
      sweep(tint,[[.477,h+.019,t*.095,.028],[.53,h+.037,t*.049,.032],[.518,h+.049,-t*.011,.021]]);
    }
    if(near){
      sweep(trim,[[.125,2.164,t*.131,.022],[.234,2.013,t*.102,.024],[.269,1.926,t*.023,.016]]);
      sweep(tint,[[.19,1.379,t*.174,.019],[.24,1.052,t*.191,.024],[.28,.636,t*.21,.035]]);
    }
  }
}

// Distinguish the raised withers and arched neck of the horse, the ram's
// helical horns and the crouching tiger with its paws and returning tail.
const pale=0xc6c3b6,grain=0xb2b0a3,grit=0x908e82,cut=0x655f58;
function horse(g){
  const {near,loft,oval,sweep}=g;
  loft(grain,[[-.987,1.502,0,.127,.157],[-.903,1.524,0,.303,.31],[-.665,1.517,0,.36,.335],
    [-.39,1.484,0,.313,.321],[-.169,1.476,0,.355,.363],[.107,1.484,0,.42,.397],
    [.38,1.491,0,.44,.355],[.592,1.5,0,.29,.29],[.654,1.57,0,.143,.17]],true,.65);
  loft(grain,[[.398,1.368,0,.221,.208],[.363,1.671,0,.327,.297],[.366,1.965,0,.311,.25],
    [.447,2.212,0,.218,.178],[.561,2.408,0,.176,.15],[.658,2.54,0,.111,.135]],false,.66);
  loft(pale,[[.471,2.348,0,.101,.09],[.555,2.371,0,.219,.155],[.723,2.371,0,.243,.19],
    [.845,2.309,0,.166,.143],[.98,2.211,0,.125,.117],[1.132,2.136,0,.131,.132],
    [1.219,2.102,0,.087,.107],[1.234,2.091,0,.045,.054]],true,.54);
  // The mane follows the neck rather than rising vertically off the poll.
  sweep(grit,[[.05,1.814,0,.103],[.026,1.98,0,.098],[.17,2.271,0,.086],
    [.34,2.478,0,.103],[.54,2.583,0,.101],[.685,2.565,0,.067]],.67);
  sweep(grit,[[-.784,1.738,0,.104],[-1.026,1.653,0,.12],[-1.071,1.326,0,.085],
    [-1.112,1.018,0,.124],[-1.144,.787,0,.105],[-1.081,.611,0,.029]]);
  for(const t of [-1,1]){
    const w=t*.201;
    for(const front of [true,false]){
      const f=(front?.44:-.687)+t*(front?.04:-.071);
      const leg=front?[[f+.014,.51,w,.071,.072],[f-.027,.704,w,.071,.073],[f+.02,.975,w,.087,.08],
        [f,1.098,w,.075,.069],[f-.027,1.315,w,.133,.123],[f-.052,1.566,w,.185,.158]]:
        [[f,.52,w,.068,.073],[f-.08,.753,w,.067,.071],[f-.122,.977,w,.098,.085],
          [f+.041,1.206,w,.174,.135],[f+.035,1.431,w,.263,.16],[f,1.678,w,.171,.13]];
      loft(grain,leg);
      loft(grit,[[f+.041,.447,w,.128,.101],[f+.036,.509,w,.118,.094],[f,.598,w,.075,.071]]);
    }
    sweep(grain,[[.627,2.5,t*.108,.072],[.587,2.674,t*.142,.059],[.619,2.805,t*.193,.009]]);
    oval(cut,.807,2.4,t*.159,.047,.024,.019);
    oval(grit,1.159,2.163,t*.124,.047,.026,.015);
    if(near){
      sweep(grit,[[.714,2.48,t*.149,.023],[.798,2.44,t*.171,.03],[.859,2.401,t*.148,.014]]);
      sweep(cut,[[1.217,2.073,t*.074,.01],[1.143,2.094,t*.133,.009],[1.072,2.127,t*.121,.005]]);
      sweep(grit,[[.624,2.556,t*.11,.025],[.667,2.338,t*.194,.037],[.885,2.244,t*.159,.028],[1.094,2.151,t*.137,.022]]);
      sweep(grit,[[.7,2.292,t*.17,.021],[.34,1.95,t*.306,.021],[-.209,1.569,t*.421,.024]]);
      sweep(grit,[[-.459,1.751,t*.295,.059],[-.306,1.585,t*.387,.073],[-.153,1.424,t*.402,.05],[.067,1.716,t*.377,.039]]);
    }
  }
  oval(grit,-.242,1.823,0,.416,.113,.414,.63);
  loft(pale,[[-.626,1.94,0,.075,.297],[-.524,1.932,0,.086,.32],
    [-.303,1.879,0,.046,.336],[-.033,1.932,0,.056,.332],[.074,1.986,0,.064,.289]],true,.81);
}

function ram(g){
  const {loft,oval,sweep}=g;
  loft(pale,[[-.802,1.046,0,.107,.147],[-.703,1.047,0,.296,.307],[-.474,1.038,0,.39,.378],
    [-.085,1.059,0,.399,.417],[.182,1.063,0,.411,.399],[.405,1.102,0,.356,.324],[.558,1.17,0,.251,.227]],true,.81);
  loft(grain,[[.344,.952,0,.231,.222],[.398,1.267,0,.247,.27],[.526,1.413,0,.195,.219],[.614,1.568,0,.156,.198]]);
  loft(pale,[[.41,1.513,0,.126,.128],[.549,1.521,0,.245,.202],[.696,1.51,0,.211,.219],
    [.839,1.428,0,.175,.151],[.951,1.341,0,.11,.125],[1.014,1.321,0,.076,.078],[1.04,1.324,0,.041,.05]],true,.66);
  for(const t of [-1,1]){
    for(const f of [-.484,.301]){
      const w=t*.2;
      loft(grain,[[f,.51,w,.071,.068],[f-.062,.672,w,.092,.077],
        [f,.918,w,.146,.108],[f,1.167,w,.205,.163]]);
      loft(grit,[[f+.034,.445,w,.112,.098],[f+.017,.526,w,.093,.081],[f,.575,w,.071,.068]]);
    }
    const n=g.near?18:10;
    const horn=Array.from({length:n},(_,i)=>{
      const f=i/(n-1),a=.601+f*5.32,r=.281-.147*f;
      return [.492+r*Math.cos(a),1.468+r*Math.sin(a),t*(.143+.236*Math.sin(f*2.16)),.102-.067*f];
    });
    sweep(grit,horn,.55);

    sweep(grain,[[.561,1.624,t*.139,.071],[.301,1.517,t*.281,.054],[.269,1.414,t*.283,.017]]);
    oval(cut,.764,1.537,t*.178,.037,.02,.02);
    oval(grit,1.007,1.352,t*.082,.025,.015,.016);
    if(g.near)sweep(grit,[[1.021,1.287,t*.044,.008],[.958,1.28,t*.102,.009],[.896,1.298,t*.115,.006]]);
    if(g.near)for(let j=0;j<9;j++){
      const a=-.571+j*.093,H=1.07+.141*Math.cos(4*j);
      const w=.358-.325*(a+.096)**2-1.16*(H-1.05)**2;
      oval(pale,a,H,t*w,.14,.131,.078,.43);
    }
  }
  sweep(grain,[[-.667,1.229,0,.093],[-.793,1.127,0,.068],[-.831,.891,0,.029]]);
}

function stoneTiger(g){
  const {loft,oval,sweep,near}=g;
  loft(grain,[[-.882,.791,0,.146,.205],[-.66,.788,0,.355,.359],[-.36,.812,0,.362,.357],
    [-.058,.883,0,.382,.324],[.26,1.036,0,.413,.416],[.499,1.114,0,.364,.399],[.626,1.198,0,.254,.271]],true,.48);
  loft(grain,[[.39,1.062,0,.269,.331],[.497,1.357,0,.279,.35],[.563,1.519,0,.282,.28]]);
  loft(pale,[[.385,1.435,0,.185,.206],[.546,1.497,0,.32,.3],[.72,1.494,0,.307,.321],
    [.852,1.466,0,.252,.284],[.952,1.423,0,.16,.226],[1.041,1.385,0,.098,.169]],true,.69);
  for(const t of [-1,1]){
    const w=t*.238;
    oval(grain,-.49,.778,w,.372,.334,.19,.42);
    oval(grain,-.193,.539,w,.338,.097,.122,.37);
    loft(pale,[[.579,.478,w,.139,.139],[.49,.684,w,.125,.119],[.416,.913,w,.13,.133],
      [.319,1.089,w,.206,.161],[.332,1.288,w,.214,.157]]);
    oval(pale,.665,.54,w,.241,.108,.164,.74);
    for(const d of [-1,0,1])oval(grain,.826,.501,w+d*.085,.095,.061,.054,.48);
    oval(grain,.501,1.665,t*.224,.095,.112,.099,.53);
    oval(cut,.899,1.554,t*.185,.039,.019,.036);
    sweep(pale,[[.904,1.578,t*.047,.037],[.871,1.596,t*.137,.051],
      [.838,1.604,t*.199,.046],[.785,1.599,t*.247,.027],[.704,1.587,t*.245,.019]],.48);
    oval(grain,.969,1.39,t*.108,.124,.097,.119);
    if(near){
      sweep(grit,[[.704,1.793,t*.018,.007],[.704,1.764,t*.141,.016],[.682,1.699,t*.217,.008]]);
      sweep(grit,[[.795,1.745,t*.014,.008],[.789,1.727,t*.13,.017],[.753,1.667,t*.226,.005]]);
      for(let k=0;k<2;k++)sweep(grit,[[.545+.093*k,1.631,t*.26,.011],[.594+.089*k,1.557,t*.301,.02],
        [.701+.083*k,1.472,t*(.316-.016*k),.012],[.754+.066*k,1.43,t*(.293-.031*k),.005]]);
      for(let i=0;i<3;i++)sweep(grit,[[-.514+i*.158,1.127+i*.024,t*.131,.007],[-.57+i*.158,1.071+i*.022,t*.235,.022],
        [-.573+i*.158,.997+i*.013,t*.345,.017],[-.509+i*.158,.883,t*(.419-.012*i),.006]]);
      sweep(grit,[[1.053,1.367,t*.014,.008],[1.076,1.356,t*.1,.009],[1.043,1.333,t*.154,.005]]);
    }
  }
  oval(grit,1.045,1.461,0,.064,.041,.084);
  sweep(grain,[[-.755,.863,0,.079],[-.945,.702,.125,.08],[-.995,.547,.323,.077],
    [-.848,.509,.494,.071],[-.51,.508,.538,.059],[-.271,.512,.499,.051],[-.138,.558,.435,.03]],.46);
}

function honorGuard(b,l,x,z,s,i){
  const w=i<3?1.26:2.48;
  block(b,x,.195,z,w,.36,1.39,grey);
  block(b,x,.383,z,w+.04,.118,1.42,ash);
  pad(b,x,.445,z,w+.04,1.42,base);
  const g=carving(b,l,(u,y,t)=>[x-s*u,y,z+t],true);
  if(i<3)official(b,g,i===1);
  else [horse,stoneTiger,ram][i-3](g);
}

function graves(b,l){
  podium(b,l,34,44,10,3.8,6);
  pad(b,0,.03,1,7.4,42,base);
  if(l)for(let i=-4;i<22;i+=2)pad(b,0,.05,i,6.8,1.91,0xcac3ac);
  const form=greenery(b,l);
  let seed=441;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const tuft=([x,y,z])=>{
    const h=.13+rnd()*.28,buried=rnd()>.19;
    for(let k=0;k<6;k++){
      const a=6.28*rnd(),u=x+.064*Math.sin(a),v=z+.08*Math.cos(a);
      b.tri([u-.058,y-.062,v],[u+.06,y-.05,v],[u+h*.49*Math.cos(a),y+h*(.58+rnd()*.52),v+h*.41*Math.sin(a)],buried?(k%2?0x7c9147:0x9bab55):k%2?0x8a8f6e:0xa39d76,buried?-1:-2);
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
      if(l)for(let z=-19;z<=-1;z+=2){
        block(b,s*x,.75,z,.3,1.6,.3,base);
        if(l===2)b.lathe(8,[[1.51,.169,ash],[1.552,.202,base],[1.63,.152,chalk,true],[1.697,.068,chalk,true]],s*x,z);
      }
    }
    if(!l)continue;
    for(let i=0;i<4;i++){
      const [x,y,z]=slope(.55+.16*Math.sin(i*7),2+i*4.8),h=3.44+Math.cos(2*i);
      b.bar([x,y-.72,z],[x,y+2,z],.28,.27,wood);
      for(let k=0;k<16;k++){
        const t=k/16,r=1.09-.57*t,a=k*2.4;
        form(x+r*.45*Math.sin(a),y+1.37+(h-.7)*t,z+r*.45*Math.cos(a),r,1.15,r*.96,
          [0x395a41,0x467253,0x406343,0x4b7146][k%4],k<10?.36:.79);
      }
      for(let k=1;k<=21;k++){
        const r=1+1.33*Math.sin(k*7.3),u=x+r*Math.cos(k*2.4),v=z+r*Math.sin(k*2.4);
        form(u,y+.085+.31*Math.sin(k*4),v,.86,.72,.788,k%3?0x516a4a:0x49623e,.85);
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
  put('运木古井',-120,18.5,1523,3.8,6.46,Math.PI,spring);
  geo.travel.mark(-120,1530.27,9,25.82);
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
        const well=!north&&x1<=-94&&z1>1512&&y>18&&y<19;
        pad(b,X,y,Z,w,d,0x817e76,well?.68:1);
        if(!l)return;
        const nx=Math.ceil(w/(l===2?2.3:4)),nz=Math.ceil(d/(l===2?1.38:3));
        for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
          const c=[0xaaa893,0xb6b6a8,0xb1b1a4,0xa4a697][(i*i+3*j+i*j)%4];
          pad(b,x1-x+w*(i+.5)/nx,y+.014+(well?.005*Math.sin(i+4*j):0),z1-z+d*(j+.5)/nz,
            w/nx-.038,d/nz-.037,c,well?.957+.034*Math.sin(7*i-13*j):1);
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
        // A continuous datum at the well prevents a step edge extending
        // from the rail post. Butt the surrounding paving into the 8 × 7 pad.
        court(-130,1519.5,-124,1533,18.5);
        court(-124,1526.5,-101,1533,18.5);
        court(-116,1519.5,-101,1526.5,18.5);
        court(-117.52,1513.4,-101,1519.5,18.5);
        court(-130,1513.4,-122.48,1519.5,18.5);
        court(-101,1513.4,-94.02,1518,18.5);
        court(-101,1524,-93.77,1533,18.5);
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
