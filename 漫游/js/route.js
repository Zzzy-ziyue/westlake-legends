import * as T from '../vendor/three.module.min.js';
import {D,clamp,lerp,smooth} from './land.js';

// 沿线漫游的二十站，按地理位置绕一圈：北岸向西进山，南下钱塘江，经吴山回到南岸，沿苏堤北上，最后到湖心。
// 每行：名称、全貌镜头、近看镜头、竖屏时两个镜头各放远多少。镜头是六个数：
// 注视点东、高、南，距离，方位角，仰角（度），和 view.js 的 sites 相同。
export const stations=[
  ['断桥',[196,5,-1769,149,42,12],[201,5.6,-1772,74,84,12],[1.12,1.06]],
  ['保俶塔',[-156.28,180,-2033.36,236,97,13],[-156.28,198,-2033.36,154,105,8],[.7,.6]],
  ['平湖秋月',[-302,9,-1017,131,42,7],[-302,8,-1017,58,58,9],[.8,.95]],
  ['苏小小墓',[-1072,5,-1006,80,122,16],[-1090,7,-1015,29,128,10],[1,.9]],
  ['岳王庙',[-1476,24,-1068,178,-24,29],[-1507,19.2,-1060,34,94,14],[1.08,1.06]],
  ['曲院风荷',[-1733,8,-735,86,80,10],[-1735,8,-735,46,70,8],[.8,.75]],
  ['双峰插云',[-2605,70,200,2200,120,5],[-2605,80,200,1950,120,6],[.6,.6]],
  ['灵隐寺与飞来峰',[-4640,130,275,400,118,27],[-4650,112,375,150,140,20],[1.15,1.09]],
  ['龙井',[-3681,214,2330,341,117,35],[-3671,190,2339,150,117,22],[1.04,.9]],
  ['虎跑',[-1898,122,3531,66,27,27],[-1902.5,122.5,3529,25,28,17],[.83,.95]],
  ['六和塔',[-1769,105,5180,300,160,14],[-1769,115,5180,170,125,9],[.51,.55]],
  ['八卦田',[189,4,3514,304,6,63],[189,4,3514,170,40,38],[.94,1]],
  ['吴山城隍阁',[1455,187,745,174,100,14],[1455,200,745,115,75,8],[.65,.7]],
  ['柳浪闻莺',[485,18,344,277,-76,16],[584,8,343,34,-110,13],[.8,.8]],
  ['雷峰塔',[1.4,139,1232.08,310,74,10],[1.4,149,1232.08,232,74,8],[.65,.59]],
  ['净慈寺',[-92,24,1510,190,-171,29],[-119.5,19.8,1523,15,-105,13],[.83,.9]],
  ['花港观鱼',[-727,12,1177,159,-156,21],[-732,8,1177,62,-150,14],[.9,.85]],
  ['苏堤',[-1004,4,309,1305,16,3.5],[-1120,6,-146,96,110,10],[.56,.94]],
  ['湖心亭',[-515,11,-398,143,72,15],[-515,12,-398,68,55,12],[.8,.75]],
  ['三潭印月',[-454,3,487,389,-14,23],[-524.11,4.13,580.77,16.8,31,20],[.74,.61]]
];
export const bridges=['跨虹桥','东浦桥','压堤桥','望山桥','锁澜桥','映波桥'];
export const stop=name=>stations.findIndex(s=>s[0]===name);
export function tourPose(slot,aspect){
  const s=stations[slot>>1],p=s[1+slot%2].slice();
  if(aspect<1.17)p[3]*=Math.max(1,Math.min(1.88,s[3][slot%2]*(aspect<.85?.741:1)/aspect));
  return p;
}
export function eye(p){
  const [x,y,z,r,a,e]=p,l=r*Math.cos(e*D);
  return new T.Vector3(x+l*Math.sin(a*D),y+r*Math.sin(e*D),z+l*Math.cos(a*D));
}
const wrap=(a,b)=>((b-a+540)%360+360)%360-180;
// Intermediate positions of the moving eye, not the focus, keyed by the stop
// the flight starts from: "name" is its own push-in, "name>" the leg to the next stop.
const track={
  '断桥>':[[240,80,-1880]],
  '保俶塔>':[[130,150,-1650],[0,62,-1060]],
  '平湖秋月>':[[-210,60,-1240],[-480,62,-1310],[-800,45,-1230]],
  '苏小小墓>':[[-1065,30,-930],[-1190,55,-860],[-1400,85,-860]],
  '岳王庙>':[[-1470,70,-960]],
  '净慈寺':[[-156,65,1440],[-157,45,1490],[-143,33,1517]],
  '龙井>':[[-3150,430,2620],[-2500,430,3500],[-2050,300,3900]],
  '八卦田>':[[480,440,3050],[1150,450,1900],[1660,330,1150]],
  '柳浪闻莺':[[380,52,365],[470,46,352]],
  '吴山城隍阁>':[[900,250,250],[380,190,-60]],
  '湖心亭>':[[-330,70,-60],[-250,95,480]]
};
// The causeway is seen from over the water, from the south end up to the third bridge.
function avenue(map){
  return [5,4,3].map(k=>{const [x,z]=map.pts[bridges[k]];return [x+[150,170,170,165,150,120][k],[74,66,62,58,50,34][k],z]});
}
const pathPoints=(map,from,across)=>{const n=stations[from>>1][0];return across?track[n+'>']||[]:n==='苏堤'?avenue(map):track[n]||[]};

// Build a ground-following safety envelope before the first frame. The
// two passes start a climb before a tree or ridge and ease off after it.
export function passage(map,a,b,from,to){
  const across=(from>>1)!==(to>>1),causeway=!across&&stations[from>>1][0]==='苏堤';
  const checkpoints=pathPoints(map,from,across).map(p=>new T.Vector3(...p)),A=eye(a),B=eye(b);
  // Long legs climb over the woods; without points of their own they rise once in the middle.
  const direct=Math.hypot(B.x-A.x,B.z-A.z),far=across&&direct>700;
  if(far&&!checkpoints.length){
    let top=(A.y+B.y)/2+direct*.05;
    for(let i=1;i<40;i++)top=Math.max(top,map.ground(lerp(A.x,B.x,i/40),lerp(A.z,B.z,i/40))+100);
    for(const [t,k] of [[.13,.72],[.5,1],[.87,.72]]){const p=A.clone().lerp(B,t);p.y+=Math.max(0,top-p.y)*k;checkpoints.push(p)}
  }
  const inner=(x,z)=>x> -1900&&x<760&&z> -2300&&z<1840;
  const open=!across&&stations[from>>1][0]==='曲院风荷'; // 两个镜头之间只有水面，不用避让
  const floor=(x,z)=>open?0:far&&!inner(x,z)?map.ground(x,z)+62:map.travel.floor(x,z);
  const curve=new T.CatmullRomCurve3([A,...checkpoints,B],false,'centripetal');
  curve.arcLengthDivisions=Math.max(130,100*checkpoints.length);
  const length=curve.getLength(),n=Math.max(8,Math.ceil(length/(far?Math.max(2.6,length/500):2.6)));
  const pts=Array.from({length:n+1},(_,i)=>curve.getPointAt(i/n));
  const raw=pts.map(p=>Math.max(p.y,floor(p.x,p.z)+.75));
  // Sample between grid centres too, especially on the flanks of Baoshi Hill.
  for(let i=1;i<=n;i++){
    const q=pts[i-1].clone().lerp(pts[i],.5),h=floor(q.x,q.z)+.75;
    raw[i-1]=Math.max(raw[i-1],h);raw[i]=Math.max(raw[i],h);
  }
  const slope=Math.max(.1,length/n*(causeway?.37:.65));
  for(let i=n-1;i>=0;i--)raw[i]=Math.max(raw[i],raw[i+1]-slope);
  for(let i=1;i<=n;i++)raw[i]=Math.max(raw[i],raw[i-1]-slope);
  // Smoothed max; the actual floor remains a lower bound.
  const Y=raw.map((h,i)=>{
    let sum=0;
    for(let j=-6;j<=6;j++)sum+=raw[clamp(i+j,0,n)]*(7-Math.abs(j));
    return Math.max(h,sum/49);
  });
  const ease=far||!across&&checkpoints.length?n*.2:Math.min(7,n/2);
  for(let i=0;i<=n;i++){
    const reach=Math.min(i,n-i),edge=i<n/2?0:n;
    Y[i]=Math.max(pts[i].y,lerp(pts[edge].y,Y[i],smooth(reach/ease)));
  }
  const look=across||causeway||checkpoints.length;
  const bearing=[],tilt=[];
  if(look){
    // Keep the next sight in view all the way, so there is no swing on arrival.
    let previous=a[4];
    for(let i=0;i<=n;i++){
      const dx=pts[i].x-b[0],dz=pts[i].z-b[2];
      previous+=wrap(previous,causeway?32:Math.atan2(dx,dz)/D);
      bearing.push(previous);tilt.push(causeway?13:Math.atan2(Y[i]-b[1],Math.hypot(dx,dz))/D);
    }
    // Unwrapped moving average avoids snapping at bends or on a change of bearing.
    const angles=bearing.slice(),tilts=tilt.slice(),width=Math.min(Math.ceil(n*.064),31);
    for(let i=0;i<=n;i++){
      let sum=0,up=0;
      for(let k=-width;k<=width;k++){const j=clamp(i+k,0,n),w=width+1-Math.abs(k);sum+=angles[j]*w;up+=tilts[j]*w}
      bearing[i]=sum/((width+1)**2);if(!causeway)tilt[i]=up/((width+1)**2);
    }
  }
  const duration=causeway?15:across?clamp(3+length/140,4,9.5):checkpoints.length?8:clamp(1.55+length/82,2.5,6);
  // A wide turn away from the last sight gets more time.
  const turn=look?clamp(Math.abs(wrap(a[4],bearing[Math.round(n*.4)]))/75/duration,.34,.55):.34;
  function frame(t){
    if(t<=0)return a.slice();
    if(t>=1)return b.slice();
    const r=lerp(a[3],b[3],t),u=n*t,i=Math.min(n-1,Math.floor(u)),f=u-i;
    const p=pts[i].clone().lerp(pts[i+1],f);
    p.y=lerp(Y[i],Y[i+1],f);
    if(!open)p.y=Math.max(p.y,map.travel.floor(p.x,p.z));
    let yaw=a[4]+wrap(a[4],b[4])*t,pitch=lerp(a[5],b[5],t);
    if(look){
      const start=smooth(t/(causeway?.2:turn)),end=smooth((1-t)/(causeway?.24:across?.16:.31));
      yaw=lerp(a[4],lerp(bearing[i],bearing[i+1],f),start);
      yaw=lerp(bearing[n]+wrap(bearing[n],b[4]),yaw,end);
      pitch=lerp(pitch,lerp(tilt[i],tilt[i+1],f),start*end);
    }else{
      const focus=new T.Vector3(...a.slice(0,3)).lerp(new T.Vector3(...b.slice(0,3)),t);
      const dx=p.x-focus.x,dz=p.z-focus.z;
      yaw=Math.atan2(dx,dz)/D;pitch=Math.atan2(p.y-focus.y,Math.hypot(dx,dz))/D;
    }
    const span=r*Math.cos(pitch*D);
    return [p.x-span*Math.sin(yaw*D),p.y-r*Math.sin(pitch*D),p.z-span*Math.cos(yaw*D),r,yaw,pitch];
  }
  return {duration,frame};
}

// Any other change of place: rise, cross the lake from above and come down.
export function hop(a,b){
  const d=Math.hypot(b[0]-a[0],b[2]-a[2]),lift=d>120?Math.min(d*.5,1500):0,lean=Math.min(26,d/45);
  const turn=wrap(a[4],b[4]),top=Math.max(a[5],b[5],Math.min(72,(a[5]+b[5])/2+lean));
  return {duration:clamp(1.5+d/800+Math.abs(Math.log(b[3]/a[3]))*.35,1.6,5),frame(t){
    if(t<=0)return a.slice();if(t>=1)return b.slice();
    const arc=4*t*(1-t),e=lerp(a[5],b[5],t);
    return [lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t),a[3]*(b[3]/a[3])**t+lift*arc,a[4]+turn*t,e+(top-e)*arc];
  }};
}
