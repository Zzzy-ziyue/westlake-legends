// 雷峰塔 · One facet is instanced round the octagon. Dimensions in local metres.
// Reference: reconstruction elevation / section, https://imagepphcloud.thepaper.cn/pph/image/93/925/381.jpg
// The deck and lip stations are readings from the elevation. The joinery,
// ornament, bracket distribution and tile pitches are artistic approximations.
import * as T from '../vendor/three.module.min.js';
const compact=globalThis.matchMedia?.('(max-width: 700px), (pointer: coarse)').matches ?? false;
const {sin,cos,abs,PI}=Math, A=PI/8, S=sin(A), C=cos(A);
const red=0x913d2d,lacquer=0x772e22,crimson=0xb04c33,brown=0x502620,shadow=0x301b1a,
      patina=0x364044,slate=0x485458,dark=0x202629,bronze=0x986334,
      gold=0xdba553,bright=0xf2cc78,buff=0xdfd3bc,granite=0x918d83;
const wall=(r,y,t=.5)=>[(2*t-1)*S*r,y,C*r];
const offset=([x,y,z],dx,dy,dz)=>[x+dx,y+dy,z+dz];
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function face(b,r,l,h,col,t=0,u=1){
  b.quad(wall(r,l,t),wall(r,l,u),wall(r,h,u),wall(r,h,t),col);
}
function band(b,y0,r0,y1,r1,col,snow=false){
  b.quad(wall(r0,y0,0),wall(r0,y0,1),wall(r1,y1,1),wall(r1,y1,0),col,snow);
}
function beam(b,r,y,h,w,col){
  b.bar(wall(r,y,0),wall(r,y,1),w,h,col,false);
}
// Floor, external column ring, tower core, tile lip, roof radius, ridge
// radius, ridge height, main brackets and flat-deck brackets per facet.
const storeys=[
 [9.85,17.72,13.58,15.78,22.12,9.19,19.46,6,0],
 [21.26,11.58,9.25,26.07,14.76,8.65,27.28,6,5],
 [28.93,10.87,8.69,33.77,13.92,8.08,34.93,5,5],
 [36.57,10.10,8.12,41.42,13.12,7.50,42.56,5,4],
 [44.18,9.39,7.54,49.04,12.35,1.53,55.65,4,4]
];

// A small local atlas keeps tiny pierced and painted patterns sharp under
// magnification, and lets mipmaps filter them out at oblique viewing angles.
let paper;
function ornament(){
  if(paper)return paper;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d');
  function rect(x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h)}
  function line(x,y,w,h,s,color){c.lineWidth=s;c.strokeStyle=color;c.strokeRect(x,y,w,h)}
  function gradient(x,y,w,h,colors){
    const g=c.createLinearGradient(x,y,x,y+h);
    colors.forEach((a,i)=>g.addColorStop(i/(colors.length-1),a));rect(x,y,w,h,g);
  }
  function bloom(x,y,r){
    c.save();c.translate(x,y);c.lineWidth=r*.085;c.strokeStyle='#e6b973';
    for(let i=0;i<8;i++){
      c.rotate(PI/4);c.beginPath();c.ellipse(0,r*.55,r*.17,r*.38,0,0,2*PI);c.stroke();
    }
    c.fillStyle='#e3b264';c.beginPath();c.arc(0,0,r*.22,0,PI*2);c.fill();c.restore();
  }
  // Copper lattice door with two framed panels, an engraved waist and a fanlight.
  rect(0,0,384,640,'#401e19');
  gradient(10,10,364,620,['#401f18','#976133','#744227','#4d281d']);
  for(let col=0;col<2;col++){
    const x=18+col*176;
    line(x,19,171,594,5,'#bc8c4a');
    for(const [a,h,n] of [[31,80,2],[133,276,7]]){
      gradient(x+11,a,147,h,['#191718','#253032','#131b20']);line(x+11,a,147,h,5,'#d4a562');
      for(let j=0;j<4;j++)for(let k=0;k<n;k++){
        const cx=x+12+j*36.4,cy=a+k*h/n;
        line(cx,cy,36.4,h/n,3.4,'#a5763b');
        c.save();c.translate(cx+18.2,cy+.5*h/n);c.rotate(PI/4);
        line(-12.5,-12.5,25,25,2.8,'#d0a55d');c.restore();
      }
    }
    rect(x+10,428,150,168,'#512a1d');line(x+15,433,140,158,4,'#c59355');
    line(x+22,441,126,142,2,'#af7c43');bloom(x+85,509,48);
  }
  gradient(0,0,384,640,['#14090ad8','#180e0e44','#170c0b0e','#11070777']);
  // Painted fascia. Gold scrolls, lozenges and rosettes.
  gradient(0,650,1024,126,['#321b17','#7a3721','#692a20','#2b1915']);
  for(let i=0;i<8;i++){
    const x=i*128+64;
    line(x-62,659,124,107,3,'#a56436');line(x-56,664,112,96,1.5,'#d2934d');
    c.save();c.translate(x,712);c.rotate(PI/4);line(-31,-31,62,62,3,'#dca85e');c.restore();
    bloom(x,712,29);
    for(let j of [-1,1])for(let k of [-1,1]){
      c.save();c.translate(x,712);c.scale(j,k);c.beginPath();c.moveTo(10,41);
      c.bezierCurveTo(45,34,20,10,48,10);c.bezierCurveTo(57,24,35,29,45,18);
      c.lineWidth=3;c.strokeStyle='#dbad62';c.stroke();c.restore();
    }
  }
  // A pierced balustrade panel, with a continuous fret and open bars.
  for(let i=0;i<16;i++){
    const x=i*64;
    rect(x,785,10,233,'#702e24');rect(x,785,3,233,'#b66b3d');
    line(x+4,798,64,65,7,'#763626');line(x+17,811,38,39,5,'#ba803d');
    if(i%2===0){rect(x+32,864,8,143,'#733628');rect(x+32,864,2,143,'#b37543')}
    rect(x+4,981,64,8,'#763326');rect(x+4,1007,64,8,'#9c5732');
  }
  // The eastern entrance plaque is read from right to left.
  gradient(401,0,620,240,['#1e2730','#16273b','#0d1725']);
  for(const [gap,w,color] of [[4,9,'#754321'],[12,4,'#f3cd79'],[25,3,'#bd8840'],[31,1.7,'#edc771']])
    line(401+gap,gap,620-2*gap,240-2*gap,w,color);
  for(const y of [19,221])for(let i=0;i<32;i++)bloom(428+i*18.3,y,6);
  for(const x of [424,998])for(let i=0;i<9;i++)bloom(x,40+i*20,8);
  c.textAlign='center';c.textBaseline='middle';
  c.font='bold 153px "Kaiti SC","STKaiti","KaiTi",Lake,"Songti SC",serif';
  c.fillStyle='#ffda83';c.shadowColor='#04050a';c.shadowBlur=4;c.shadowOffsetY=4;
  [...'塔峰雷'].forEach((ch,i)=>c.fillText(ch,537+i*174,127));c.shadowColor='transparent';
  // Carved circular tile ends on black copper flashing.
  rect(404,260,610,80,'#2b3030');
  for(let i=0;i<8;i++){
    const x=429+75*i;
    c.beginPath();c.arc(x,300,30,0,PI*2);c.fillStyle='#303739';c.fill();
    c.strokeStyle='#8f8b73';c.lineWidth=4;c.stroke();bloom(x,300,21);
  }
  // Recessed stone panels and joints.
  rect(400,360,623,272,'#958e82');
  for(let j=0;j<4;j++)for(let k=-1;k<4;k++){
    const x=405+k*153+(j%2)*76.5,y=360+j*68;
    if(x<398){rect(405,y,73,65,'#b4ae9f');continue}
    rect(x,y,150,65,['#c1b8a6','#bdb5a8','#c5beae','#b4ae9f'][(k+j*7+4)%4]);
    rect(x,y,150,2,'#e1d9c9');
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  paper=new T.MeshLambertMaterial({map,alphaTest:.48,side:T.DoubleSide});
  return paper;
}
const areas={door:[2,2,382,638],paint:[2,652,1022,774],rail:[1,787,1023,1015],
  sign:[403,2,1019,238],blocks:[405,361,1017,630]};
for(let i=0;i<8;i++)areas['disc'+i]=[392+i*75,263,467+i*75,338];
class Inlays {
  pos=[];uv=[];
  add(key,a,b,c,d){
    const [x,y,z,w]=areas[key];
    for(const [v,u,t] of [[a,x,w],[b,z,w],[d,x,y],[d,x,y],[b,z,w],[c,z,y]]){
      this.pos.push(...v);this.uv.push(u/1024,1-t/1024);
    }
  }
  strip(key,r,y,h,a=0,u=1){
    this.add(key,wall(r,y,a),wall(r,y,u),wall(r,y+h,u),wall(r,y+h,a));
  }
  mesh(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
    g.computeVertexNormals();return new T.Mesh(g,ornament());
  }
}

// The sleeves and blocks project progressively. At the corners the main
// member follows the hip bisector, instead of the normal to the facade.
function brackets(b,r,base,depth,H,n,level,deck=false){
  const h=H, size=Math.min(1.06,2*S*r/n*.66);
  const post=deck?0x6d2d20:red;
  for(let i=0;i<n;i++){
    const t=i/n,corner=i===0;
    function p(x,y,z){
      const a=corner?-A:0,d=depth*z/(corner?C:1);
      return offset(wall(r,base,t),cos(a)*x*size+sin(a)*d,h*y+z*(deck?0:.24)*abs(2*t-1)**3,d*cos(a)-sin(a)*x*size);
    }
    const bar=(x,y,d,x2,y2,d2,w,thick,c,cap=true)=>b.bar(p(x,y,d),p(x2,y2,d2),w,h*thick,c,cap);
    if(!level)continue;
    if(level===1){
      bar(0,.04,0,0,.85,.93,.26,.23,post);
      bar(-.49,.76,.78,.49,.76,.78,.27,.18,crimson,false);
      continue;
    }
    if(compact){
      bar(0,.04,0,0,.72,.89,.22,.16,post,false);
      bar(-.39,.36,.38,.39,.36,.38,.22,.15,red,false);
      bar(-.57,.66,.71,.57,.66,.71,.27,.15,crimson,false);
      bar(0,.83,.46,0,.56,1.03,.16,.13,bronze);
      bar(-.61,.86,.88,.61,.86,.88,.24,.13,lacquer,false);
      continue;
    }
    const block=(x,y,d,w,c)=>bar(x-w*.5,y,d,x+w*.5,y,d,w*.89,.115,c);
    const arm=(y,d,l)=>{
      const shape=[[-l,y+.061],[-l,y-.026],[-l*.68,y-.044],[-l*.47,y-.112],[l*.47,y-.112],[l*.68,y-.044],[l,y-.026],[l,y+.061]];
      const front=shape.map(([x,y])=>p(x,y,d+.07)),back=shape.map(([x,y])=>p(x,y,d-.07));
      for(let k=0;k<8;k++){
        const j=(k+1)%8;
        b.quad(front[k],front[j],back[j],back[k],k===7?red:brown);
        if(k>0&&k<7)b.tri(front[0],front[k],front[j],k%2?post:red);
      }
      for(const s of [-1,1])block(s*l*.78,y+.11,d,.195,crimson);
    };
    block(0,.053,.035,.43,post);
    bar(0,.158,-.08,0,.28,.48,.23,.149,post);
    arm(.30,.30,.45);
    bar(0,.48,.045,0,.49,.76,.19,.13,red);
    arm(.58,.61,.59);
    // Sloping angs with a brass end cap and the outer carrying arm.
    bar(0,.73,.20,0,deck?.69:.45,.94,.18,.109,brown);
    bar(0,deck?.69:.455,.92,0,deck?.69:.43,.97,.194,.113,bronze);
    bar(0,.78,.39,0,.86,.99,.22,.129,red);
    arm(.87,.90,.69);
    if(!deck){
      bar(0,.93,.48,0,.67,1.09,.145,.107,lacquer);
      bar(0,.69,1.06,0,.656,1.115,.158,.113,gold);
    }
  }
}

function balcony(b,a,r,core,y,n,level){
  const deck=r+.69;
  // Recessed waist between the previous roof and the projecting balcony.
  face(b,core,y-1.92,y-.33,shadow);
  band(b,y-1.33,core,y-.4,deck-.27,brown);
  face(b,deck-.26,y-.42,y-.22,red);
  face(b,deck,y-.24,y,0x9f7d57);
  paving(b,y,deck,core,0xb69b7c,0x564138,level===2?10:1,false);
  if(level){
    beam(b,core+.13,y-1.62,.21,.30,lacquer);
    beam(b,deck-.46,y-.5,.22,.29,lacquer);
    beam(b,deck-.14,y-.32,.15,.32,bronze);
    beam(b,deck,y-.08,.135,.13,buff);
    brackets(b,core,y-1.53,(deck-core-.32)*C,1.04,n,level,true);
    for(let i=0;i<4;i++){
      const t=i/4;
      b.bar(wall(deck-.09,y,t),wall(deck-.09,y+1.17,t),.131,.131,lacquer);
      a.strip('rail',deck-.105,y+.08,.91,t,t+.25);
      if(level===2){
        b.lathe(6,[[y+1.1,.108,red],[y+1.2,.098,bronze],[y+1.27,.036,gold]],...xz(wall(deck-.09,0,t)));
      }
    }
    beam(b,deck-.08,y+.21,.11,.13,red);
    beam(b,deck-.09,y+.74,.079,.118,bronze);
  }else face(b,deck-.15,y+.14,y+.95,lacquer);
  beam(b,deck-.085,y+1.02,.12,.15,red);
}
const xz=([x,,z])=>[x,z];
function gallery(b,a,floor,level){
  const [f,r,core,lip,,,,n,m]=storeys[floor],base=floor===0;
  const lintel=lip-(base?2.09:1.88), eave=base?2.72:1.91, head=lintel+.36;
  if(!base)balcony(b,a,r,core,f,m,level);
  face(b,core,f-.02,head-.18,base?0x79533e:0xdfd0b2);
  face(b,core,head-.18,lip+.36,shadow);
  // Recessed timber doors sit behind a second ring of gallery columns.
  for(let j=0;j<3;j++){
    const lo=(j+.09)/3,hi=(j+.91)/3;
    if(level){
      const count=base?3:2;
      for(let k=0;k<count;k++){
        const t=lo+(hi-lo)*k/count,u=t+(hi-lo)/count;
        a.strip('door',core+.048,f+.055,lintel-f-.1,t,u);
        if(level===2)b.bar(wall(core+.085,f,t),wall(core+.085,lintel,t),.094,.082,brown,false);
      }
      beamAt(b,core+.095,lintel-.54,lo,hi,.105,bronze);
      beamAt(b,core+.13,lintel-.07,lo,hi,.16,brown);
    }else{
      face(b,core+.05,f+.01,lintel,j===1?0x281918:0x3a302b,lo,hi);
    }
    let t=j/3;
    const [x,z]=xz(wall(r,0,t)),w=base?.342:.232;
    if(level===2){
      b.lathe(base?12:8,[[f,w*1.49,granite],[f+.093,w*1.49,buff],[f+.14,w*1.22,granite],
        [f+.22,w*1.21,0x61534a],[f+.27,w,brown],[f+.34,w,red],
        [lintel-.28,w*.938,lacquer],[lintel-.155,w*.97,bronze],[lintel-.103,w,brown],[head,w]],x,z,false);
      const d=base?.28:.20;
      b.bar(wall(core,f,t),wall(core,head,t),d,d,lacquer,false);
      b.bar(wall(core,lintel-.08,t),wall(r,lintel-.08,t),.25,.32,brown,false);
    }else b.bar([x,f,z],[x,head,z],w*1.8,w*1.8,red,false);
  }
  beam(b,r,lintel+.07,.40,.36,lacquer);
  beam(b,r+.025,head-.045,.142,.48,red);
  if(level){
    beam(b,r+.075,lintel-.12,.07,.37,bronze);
    if(level===2){
      for(let j=0;j<3;j++)a.strip('paint',r+.215,lintel-.074,.283,j/3,(j+1)/3);
      beam(b,r+.17,head+.015,.046,.26,bronze);
    }
    brackets(b,r,head,eave,lip-head-.49,n,level);
  }
  // A dark ceiling with a projecting purlin behind the brackets.
  band(b,lip-.9,core,lip-.47,r+eave-.15,shadow);
  beam(b,r+eave-.13,lip-.59,.25,.3,brown);
  if(!level)band(b,head,r,lip-.55,r+eave,lacquer);
  roof(b,a,floor,level);
}
function beamAt(b,r,y,lo,hi,h,color){b.bar(wall(r,y,lo),wall(r,y,hi),h,h,color,false)}

// Vertex shading on the arcade paving simulates the eave's penumbra.
// The outside paving shares the app's snow interpolation.
function paving(b,h,r,u,start,end,count,snow){
  const a=new T.Color(start).toArray(),d=new T.Color(end).toArray();
  for(let t=0;t<count;t++){
    const p=wall(r,h,t/count),q=wall(r,h,(t+1)/count),v=wall(u,h,t/count),w=wall(u,h,(t+1)/count);
    const col=b.layers[+snow].colors,i=col.length;
    b.quad(p,q,w,v,start,snow);
    const s=count>1?.977+((t*7)%11)*.006:1;
    let n=i;
    for(const color of [a,a,d,d,a,d])for(const value of color)col[n++]=value*s;
  }
}

// Low stone podium around the protected brick remains.
function terrace(b,a,level){
  const r=28.6,y=9.85;
  // Return the stone apron below the hillside. Close each wedge at the
  // entrance sill as well as below it so neither orbit exposes the interior.
  b.tri([0,-.28,0],wall(30,-.28,0),wall(30,-.28,1),granite);
  b.tri([0,-14,0],wall(35,-14,1),wall(35,-14,0),0x73736a);
  const layers=[[-14,35,0x858174],[-1.6,31.54,granite],[-.71,31.54,0xb1a999],
    [-.44,30.71,0x948e7e],[-.28,30,0x70695f],[.36,30,granite],[.71,29.3,0xaaa396],
    [1.06,29.3,granite],[1.23,28.7,0xaaa397],[8.72,28.7,0x656158],[8.98,29.24,0xbcb5a6],
    [9.30,29.24,granite],[9.44,29.52,0xd7cfbc],[9.71,29.52,0x9e9789],[y,29.33,0xc8c1af]];
  for(let i=0;i<layers.length-1;i++){
    const [l,u,c]=layers[i],[h,v]=layers[i+1];
    band(b,l,u,h,v,c);
  }
  if(level)for(let i=0;i<4;i++){
    const h=1.36+i*.14;
    beamAt(b,28.87,h,0,1,.11,i%2?granite:0xb3ab9c);
  }
  const cuts=level===2?24:1;
  paving(b,y,29.33,24.4,0xcfc8b9,0xbfb8ac,cuts,true);
  paving(b,y,24.4,22.4,0xbfb8ac,0xb9afa0,cuts,true);
  paving(b,y,22.4,18.5,0xb9afa0,0x706457,cuts,true);
  paving(b,y,18.5,13.5,0x706457,0x473830,cuts,false);
  if(level===2){
    for(let j=0;j<3;j++){
      const [x,z]=xz(wall(17.72,0,j/3));
      for(let t=0;t<12;t++){
        const k=(t/6)*PI,q=k+PI/6;
        b.tri([x,y+.014,z],[x+.79*sin(k),y+.014,z+.68*cos(k)],[x+.79*sin(q),y+.014,z+.68*cos(q)],0x514637);
      }
    }
    // Shallow steps in the sheltered walkway, up to the inner thresholds.
    for(let j=0;j<2;j++){
      const r=14.91-j*.51;
      face(b,r,y+.072*j,y+.072*(j+1),0x645447);
      paving(b,y+.072*(j+1),r,r-(j?.88:.51),0x988574,0x615248,15,false);
    }
  }
  if(!level)return;
  for(let j=0;j<3;j++){
    if(level===2){
      for(let k=0;k<2;k++)a.strip('blocks',28.74,1.236+k*3.725,3.724,j/3,(j+1)/3);
      for(let k=0;k<3;k++)a.strip('door',28.81,2.07,5.61,(j+.215+k*.19)/3,(j+.405+k*.19)/3);
    }else{
      face(b,28.75,2.07,7.65,0x64544a,(j+.215)/3,(j+.785)/3);
      for(let k=0;k<=6;k++)face(b,28.79,2.07,7.65,0x937150,(j+.209+k*.095)/3,(j+.223+k*.095)/3);
    }
    beamAt(b,28.94,7.75,(j+.185)/3,(j+.815)/3,.28,granite);
    beamAt(b,28.94,2.00,(j+.185)/3,(j+.815)/3,.24,buff);
  }
  for(let j=0;j<10;j++){
    const t=j/10,p=h=>wall(r,y+h,t);
    b.bar(p(0),p(1.26),.244,.244,buff);
    if(level===2){
      b.lathe(6,[[y+1.18,.174,granite],[y+1.25,.198,buff],[y+1.36,.12,0xeee4d1],[y+1.48,.05]],...xz(p(0)));
      for(let k=1;k<6;k++){
        const a=t+k/60;
        b.bar(wall(r,y+.13,a),wall(r,y+.95,a),.087,.092,0xcdc6b6,false);
      }
    }
  }
  beam(b,r,y+.16,.17,.25,0xaea99f);
  beam(b,r,y+.96,.175,.227,buff);
}

// Sweep each tile course over the same rising roof surface. The last few
// tiles fan upwards to the hip. The soffit and bell clappers stay snow-free.
function roof(b,a,k,level){
  const [,r,,y,R,inner,top]=storeys[k], high=k===4,big=k===0;
  const turn=big?1.14:high?1.07:.82;
  function p(t,f,h=0){
    const lift=abs(2*t-1)**3.4*turn*f**3;
    return wall(inner+(R-inner)*f+lift*.42,y+h+lift+(top-y)*(1-f)**(high?2.03:1.66),t);
  }
  const tiles=level===2?Math.round(R*.765/(compact?.388:.309)):level===1?18:4;
  const rows=level===2?(compact?(big||high?5:3):high?9:big?7:5):level===1?4:2;
  const clay=[0x3c474b,0x394448,0x404b4e,0x364348,0x394549];
  for(let i=0;i<tiles;i++){
    const l=i/tiles,u=(i+1)/tiles;
    for(let j=0;j<rows;j++){
      const f=j/rows,g=(j+1)/rows,shade=level?clay[(i*3+Math.floor(j/3))%5]:patina;
      const pa=p(l,g),pb=p(u,g),pc=p(u,f),pd=p(l,f);
      if(level<2){
        b.quad(pa,pb,pc,pd,shade,true);
      }else{
        // Taper the crown height as the roof narrows. No coplanar polygons
        // underneath: grazing views should see individual tile channels.
        const cap=(a,c,s,h)=>offset(mix(a,c,s),0,(c[0]-a[0])*h,0);
        const e=cap(pa,pb,.195,.175),v=cap(pd,pc,.195,.175);
        const q=cap(pa,pb,.408,0),w=cap(pd,pc,.408,0);
        const faded=(i+j)%4===0;
        b.quad(pa,e,v,pd,faded?0x647175:0x607073,true);
        b.quad(e,q,w,v,faded?0x293236:0x2c383b,true);
        b.quad(q,pb,pc,w,shade,true);
      }
    }
    const edge=(lo,hi,c)=>b.quad(p(l,1,lo),p(u,1,lo),p(u,1,hi),p(l,1,hi),c);
    edge(-.205,.017,slate);
    edge(-.39,-.205,lacquer);
    if(level){
      edge(-.239,-.18,0xaf8a58);
      if(level===2){
        const q=(x,h)=>offset(p(x,1,h),0,0,.012);
        // Disc reliefs are grouped by eight; narrow strips follow the wing.
        a.add('disc'+i%8,q(l,-.18),q(u,-.18),q(u,.04),q(l,.04));
        b.tri(q(l+.13/tiles,-.20),q(l+.49/tiles,-.28),q(l+.85/tiles,-.20),0x4b5250);
        const from=1-(big?2.92:2.37)/(R-inner);
        // Exposed rafter tails have two warm wood tones and a gilded cut end.
        const t=(l+u)/2;
        if(!compact||i%2===0){
          const anchor=p(t,from,-.65-(top-y)*(1-from)**(high?2.03:1.66));
          b.bar(anchor,p(t,.999,-.426),.128,.139,i%2?0x985339:0x763824,false);
        }
        const tip=p(t,1,-.426);
        b.quad(offset(tip,-.06,-.064,.005),offset(tip,.06,-.064,.005),offset(tip,.06,.064,.005),offset(tip,-.06,.064,.005),0xbe8c51);
      }
    }
    const root=(t)=>wall(r-.19,y-.87,t);
    b.quad(root(l),root(u),p(u,1,-.385),p(l,1,-.385),0x4a241c);
  }
  for(let j=0;j<rows;j++){
    let f=j/rows,g=(j+1)/rows;
    b.bar(p(0,f,.081),p(0,g,.081),.35,.31,0x4e5b5e,false);
    if(level)b.bar(p(0,f,.271),p(0,g,.271),.151,.112,0x748181,false);
  }
  const corner=p(0,1), at=(d,h)=>offset(corner,-S*d,h,C*d);
  b.bar(at(-.32,.09),at(.22,.32),.29,.31,slate);
  if(level){
    b.bar(at(.20,.26),at(.35,.58),.206,.21,patina);
    b.bar(at(.34,.55),at(.42,.64),.15,.148,bronze);
    b.bar(at(-1.98,-1.12),at(.06,-.27),.273,.35,red);
    if(level===2){
      for(let j=0;j<3;j++){
        const v=p(0,1-(.26+.36*j)/(R-inner)),h=v[1];
        b.lathe(6,[[h+.26,.103,slate],[h+.41,.14,0x798581],[h+.53,.056,0x515956],[h+.59,.018]],...xz(v));
      }
    }
    for(let i of level===2?[-1,0,1]:[0]){
      const [x,h,z]=offset(at(i?-.40:-.094,i?-.53:-.34),i*.21,0,0),L=i?.56:.91;
      b.lathe(6,[[h-L-.28,.037,bright],[h-L-.17,.056,bronze],[h-L-.14,.016,bronze],
        [h-L,.018,gold],[h-L,.181,bronze],[h-L+.08,.145,gold],[h-L+.29,.096,bronze],
        [h-L+.34,.026,brown],[h,.019]],x,z,false);
    }
  }
}

function finial(b,level){
  const n=level===2?32:level?16:8;
  const ring=(...rows)=>b.lathe(n,rows);
  ring([55.43,1.68,brown],[55.81,1.89,bronze],[55.9,1.89,gold],[56.15,1.41,bronze],
    [56.49,1.29,0xa5641e],[56.77,1.75,gold],[57.28,1.97,0xeab558],[57.62,1.95,bright],
    [58.07,1.67,gold],[58.41,1.08,bronze],[58.56,1.39,bright],[58.8,1.33,bronze],
    [59.03,.81,0xb17932],[65.88,.46,bronze],[66.05,1.48,gold],[66.26,1.51,bright],
    [66.71,.69,0xd39234],[66.92,.36,gold],[67.08,.46,bronze],[67.31,.23,gold],
    [68.03,.16,bright],[68.4,.36,gold],[68.86,.13,bronze],[69.84,.145,bright],
    [70.06,.34,gold],[70.36,.14,gold],[71.75,.026]);
  for(let i=0;i<7;i++){
    const y=59.09+i*.925,r=2.05-i*.122;
    ring([y,r*.43,bronze],[y+.176,r,0xd39136],[y+.287,r,bright],
      [y+.376,r*.94,gold],[y+.575,r*.43]);
  }
  // The pierced flame is modelled with two crossed hoops.
  for(let axis of [0,1])for(let s of [-1,1]){
    const hoop=[[.18,66.93],[.68,67.32],[.84,67.94],[.675,68.55],[.28,69.31],[.128,69.88]];
    const p=([r,h])=>axis?[0,h,r*s]:[r*s,h,0];
    for(let i=1;i<hoop.length;i++)b.bar(p(hoop[i-1]),p(hoop[i]),.124,.144,gold,false);
  }
  if(level===2)for(let i=0;i<24;i++){
    const w=2*PI*i/24;
    const petal=(t,r,y)=>[r*sin(w+t),y,r*cos(w+t)];
    const a=petal(0,1.55,56.56), tip=petal(0,1.90,57.95),mid=petal(0,2.15,57.35);
    for(let s of [-1,1]){
      const edge=petal(s*.13,1.97,57.27);
      b.tri(a,mid,edge,s===1?0xb57924:gold);b.tri(mid,tip,edge,s===1?gold:bright);
    }
  }
}
function chain(b){
  for(let i=0;i<12;i++){
    const p=t=>[(1.14+11.37*t)*-S,66.14-15.69*t-1.52*4*t*(1-t),C*(1.14+11.37*t)];
    b.bar(p(i/12),p((i+1)/12),.042,.041,0x443b2d,false);
  }
}

function entrance(){
  const group=new T.Group(), a=new Inlays();
  a.strip('sign',18.40,12.39,1.73,.331,.669);
  const plaque=a.mesh();plaque.name='雷峰塔 · 匾额';group.add(plaque);
  const trim=new T.Mesh(new T.BoxGeometry(4.81,1.84,.20),new T.MeshLambertMaterial({color:bronze}));
  trim.position.set(0,13.25,18.4*C-.114);group.add(trim);
  group.rotation.y=PI/2;
  return group;
}

function repeat(facet){
  const m=new T.InstancedMesh(facet.geometry,facet.material,8);
  const rotation=new T.Matrix4();
  for(let i=0;i<8;i++)m.setMatrixAt(i,rotation.makeRotationY(i*2*A));
  m.name=facet.name;m.computeBoundingSphere();
  return m;
}

const cache=new Map();
function geometry(model,level){
  if(cache.has(level))return cache.get(level).clone();
  const group=new T.Group(),a=new Inlays();
  const name='雷峰塔 · '+['远','中','近'][level];
  const section=model(name,b=>{
    terrace(b,a,level);
    for(let k=0;k<5;k++)gallery(b,a,k,level);
    if(level)chain(b);
  });
  for(const mesh of section.children)group.add(repeat(mesh));
  if(a.pos.length)group.add(repeat(a.mesh()));
  if(level)group.add(entrance());
  const cap=model(name+' · 塔刹',b=>finial(b,level));
  if(level)cap.children[0].material=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x997035,shininess:19});
  group.add(cap);
  group.position.y=-35.875;
  cache.set(level,group);
  return group;
}

// Three's LOD performs selection for both the main and reflected cameras.
// Materialise a level only when it becomes visible. Reuse the application's
// snow-aware buffers, including when a tier is first visited during winter.
export function buildLeifeng(model){
  const root=new T.Group(),lod=new T.LOD();
  root.name='雷峰塔';lod.name='雷峰塔 · 距离分级';
  lod.position.y=35.875;root.add(lod);
  for(const r of [0,compact?332:374,compact?760:1180])lod.addLevel(new T.Group(),r,.086);
  lod.update=function(camera){
    T.LOD.prototype.update.call(this,camera);
    const index=this.getCurrentLevel(),node=this.levels[index].object;
    if(!node.children.length){
      node.add(geometry(model,2-index));
      node.updateMatrixWorld(true);
    }
  };
  return root;
}
