// 3D 漫游页的界面。场景和镜头在 view.js、route.js；故事直接用网站的 主页/故事点.js 和正文，这里不另存一份。
import {stations,bridges} from './route.js';
import {createView} from './view.js';
import {local} from './land.js';
import {Vector3} from '../vendor/three.module.min.js';
const $=id=>document.getElementById(id),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
// 3D 里的地点对应网站上的哪些景点（写 主页/故事点.js 里的全名），先写的故事先列；没写的按同名景点找
const AT={断桥:['断桥','白堤'],保俶塔:['保俶塔','宝石山'],岳王庙:['岳王庙（岳坟）'],净慈寺:['运木古井','净慈寺（南屏晚钟）'],平湖秋月:['平湖秋月','孤山'],双峰插云:['五仙石（南高峰）'],灵隐寺与飞来峰:['灵隐寺','飞来峰'],吴山城隍阁:['吴山城隍庙'],虎跑:['虎跑泉'],西湖全景:['西湖']};
const first={岳王庙:'XH-082',苏堤:'XH-020',三潭印月:'XH-026'},title=t=>EN?TITLES_EN[t.id]:t.title;
const storiesAt=n=>{const l=(AT[n]||[n]).flatMap(k=>SITES.find(s=>s.name===k)?.stories||[]);return l.sort((a,b)=>(b.id===first[n])-(a.id===first[n]))};
// 显示的站名：保俶塔一站并入了宝石山的故事，两个地名都写出来
const nameOf=n=>n==='保俶塔'?L('宝石山·保俶塔','Baoshi Hill and Baochu Pagoda'):tr(n);
// 故事属于并进来的另一处景点（如断桥一站里的白堤），篇名又看不出来时，写出那处的地名
const whereOf=(t,n)=>{const s=SITES.find(s=>s.stories.includes(t)),k=s?.name.replace(/（.*/,'');return!k||n==='西湖全景'||(n==='保俶塔'?'宝石山·保俶塔':n).includes(k)||t.title.includes(k)||AT[n]?.[0]===s.name?'':EN?tr(s.name):k};
const hash=()=>{try{return decodeURIComponent(location.hash.slice(1))}catch{return''}};
// 二十处都在路线上，次序照 route.js。值为 [名称, 坐标名, 标记离地的高度]
const TIP={断桥:12,保俶塔:100,平湖秋月:18,苏小小墓:14,岳王庙:32,曲院风荷:17,双峰插云:29,灵隐寺与飞来峰:['灵隐寺',68],龙井:28,虎跑:29,六和塔:125,八卦田:13,吴山城隍阁:['城隍阁',98],柳浪闻莺:29,雷峰塔:151,净慈寺:30,花港观鱼:17,苏堤:['压堤桥',10],湖心亭:28,三潭印月:8};
// 自动漫游时各站的季节：0 春 1 夏 2 秋 3 冬。断桥残雪、平湖秋月、曲院风荷、苏堤春晓照景名；龙井是春茶，六和塔是钱塘秋潮，湖心亭是张岱看雪；其余各站和前后保持一致，免得来回换
const SEASON={断桥:3,保俶塔:3,平湖秋月:2,苏小小墓:2,岳王庙:1,曲院风荷:1,双峰插云:1,灵隐寺与飞来峰:1,龙井:0,虎跑:0,六和塔:2,八卦田:2,吴山城隍阁:2,柳浪闻莺:0,雷峰塔:0,净慈寺:0,花港观鱼:0,苏堤:0,湖心亭:3,三潭印月:2};
const PLACES=stations.map(([n])=>[n,...[TIP[n]].flat().length>1?TIP[n]:[n,TIP[n]]]);
// 沿线漫游走哪条线路：全线二十站，或 主页/线路.js 里写了 in3d 的线路。way 是各站在 stations 里的序号
const FULL={name:'全线二十站',in3d:stations.map(([at])=>({at}))},LINES=[FULL,...(window.ROUTES||[]).filter(r=>r.in3d)];
let line=FULL,way=stations.map((_,i)=>i),END=way.length;
const nth=i=>stations[way[i]][0],stopOf=n=>free?null:line.in3d.find(s=>s.at===n);
// 线路指定了故事的站，只列那几篇；没指定就列那里的全部故事
const listAt=n=>{const ids=stopOf(n)?.ids;return ids?ids.map(id=>SITES.flatMap(s=>s.stories).find(t=>t.id===id||t.ids?.includes(id))):storiesAt(n)};
const OLD={断桥残雪:'断桥',苏堤春晓:'苏堤',小瀛洲:'三潭印月',南屏晚钟:'净慈寺',雷峰夕照:'雷峰塔'}; // 以前用过的名称
// 自由探索的操作说明，拖过一次就收起
let dragged=false;$('tip').textContent=matchMedia('(pointer:coarse)').matches?L('单指拖动，双指缩放和转动','Drag with one finger to move. Use two to zoom and turn.'):L('按住左键拖动，按住右键或 Shift 键转动','Drag to move. Right-drag or Shift-drag to turn.');
let view,here='',story=null,texts,free=false,at=0,seen=0; // free：自由探索；at：第几站，END 为终点的全湖

// ---- 左下：地点和那里的故事 ----
const thumb=t=>{const i=el('img');i.width=56;i.height=42;i.alt='';i.loading='lazy';i.src=`data/小图/${t.id}.webp`;i.onerror=()=>i.remove();return i};
function card(){const going=!!view&&!view.arrived&&!!view.start,all=free&&here==='西湖全景';
  $('card').classList.toggle('going',going);$('ordinal').textContent=going?L('前往','Heading to'):!free&&at<END?L(`第 ${at+1} 站，共 ${END} 站`,`Stop ${at+1} of ${END}`):'';$('place').textContent=nameOf(here);$('back').hidden=!free||all;
  const about=!free&&at===0&&(line.intro3d||line.intro);$('intro').hidden=!about;$('intro').textContent=about?tr(about):'';
  $('places').hidden=!all||going;$('stories').hidden=all||going;
  const of=here+(free?'':line.name);if($('stories').dataset.of!==of){$('stories').dataset.of=of;$('stories').replaceChildren(...listAt(here).map(t=>{const li=el('li'),b=el('button');b.append(...(t.pic?[thumb(t)]:[]),el('span','',title(t)));const w=whereOf(t,here);if(w)b.lastChild.append(el('small','',w));b.onclick=()=>read(t);li.append(b);return li}));$('stories').scrollTop=$('stories').scrollLeft=0}}

// ---- 下方：路线 ----
let dots=[];
function lay(){dots=way.map((_,i)=>{const n=nth(i),b=el('button');b.ariaLabel=`${i+1} ${nameOf(n)}`;b.title=nameOf(n);b.onclick=()=>go(i);return b});$('dots').replaceChildren(...dots)}
function setLine(l){line=l;way=l.in3d.map(s=>stations.findIndex(([n])=>n===s.at));END=way.length;$('line').textContent=tr(l.name);[...$('lines').children].forEach((li,i)=>li.firstChild.setAttribute('aria-pressed',LINES[i]===l));lay()}
// 线路选单：点开后列出各条线路和站数，选好、点别处或按 Esc 就收起
const unfold=on=>{$('lines').hidden=!on;$('line').ariaExpanded=on};
$('lines').append(...LINES.map(l=>{const li=el('li'),b=el('button');b.append(el('span','',tr(l.name)),...(l.mark?[el('em','mk',tr(l.mark))]:[]),el('small','',L(l.in3d.length+' 站',l.in3d.length+' stops')));b.onclick=()=>{unfold(false);$('line').focus({preventScroll:true});halt();begun=picked=false;setLine(l);go(0)};li.append(b);return li}));
$('line').onclick=()=>unfold($('lines').hidden);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#route'))unfold(false)},true);
$('route').addEventListener('keydown',e=>{const l=[...$('lines').querySelectorAll('button')],i=l.indexOf(document.activeElement);
  if(e.key==='Escape'){unfold(false);$('line').focus()}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){unfold(true);l[(i+(e.key==='ArrowDown'?1:i<0?0:-1)+l.length)%l.length].focus();e.preventDefault()}else return;e.stopPropagation()});
// 下一步去哪里：还在路上就继续去那一站，走完最后一站看全湖，再往后从头走
const onward=()=>view?.arrived===false&&!view.moving?at:at<END?at+1:0;
const ahead=()=>{const n=onward();return n===0&&at===END?L('再走一遍','Start again'):n===END?L('看全湖','See the whole lake'):L('下一站 ','Next: ')+nameOf(nth(n))};
function bar(){$('route').hidden=free;if(free)unfold(false);document.body.classList.toggle('free',free);$('tip').hidden=!free||dragged;$('toTour').ariaPressed=!free;$('toFree').ariaPressed=free;
  dots.forEach((b,i)=>{b.classList.toggle('past',i<at);i===at?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current')});$('prev').disabled=at===0;$('next').firstChild.textContent=ahead();mini()}

// ---- 右侧：读故事 ----
const load=()=>texts??=new Promise((ok,no)=>{const e=el('script'),d=$('texts').dataset;e.src=EN?d.textsEn:d.texts;e.onload=()=>ok(window.TEXTS);e.onerror=()=>{e.remove();texts=null;no()};document.head.append(e)});
const it=(e,x)=>{x.split(/\*([^*]+)\*/).forEach((s,i)=>e.append(i%2?el('em','',s):s));return e};
let resume=false;
async function read(t){if(!story)resume=!!view?.tour;halt();story=t;const b=$('rb'),h=el('h2','',title(t));h.id='rh';b.replaceChildren(h,el('p','wait',L('正在载入…','Loading…')));$('read').hidden=false;document.body.classList.add('reading');inset();b.scrollTop=0;b.focus({preventScroll:true});
  history.replaceState(null,'','#故事='+t.id);
  let T;try{T=await load()}catch{if(story===t)b.lastChild.textContent=L('正文加载失败，请检查网络连接后重试','The story did not load. Please check your connection and try again.');return}
  if(story!==t)return;const d=T[EN?t.id:t.at||t.ids?.[0]||t.id][0],a=el('article'),s=stopOf(here),part=s?.ids?.includes(t.id)&&(EN&&s.en||s.part),skip=i=>part&&(i<part[0]||i>part[1]),put=i=>{for(const x of d.ill||[])if(x[0]===i){const g=el('img');g.width=1000;g.height=750;g.loading='lazy';g.alt=EN?'Illustration for “'+d.title+'”':'插画：'+x[2];g.src=`../主页/故事插画/${x[1]}.webp`;a.append(g)}};
  if(EN)d.P.forEach(([k,x],i)=>{if(skip(i))return;if(k==='v'){const q=el('blockquote');x.split('\n').forEach(l=>{if(l.trim())q.append(it(el('p'),l.trim()))});a.append(q)}else a.append(it(el(k==='h'?'h3':'p'),x));put(i)});
  else d.text.split('\n').forEach((x,i)=>{if(skip(i))return;a.append(el('p','',x));put(i)});
  const m=el('a','go',t.ids?L('到地图上看其他异文','Open on the map'):L('在地图上打开','Open on the map'));m.href='../地图.html#故事='+t.id;b.replaceChildren(h,a,el('p','cite',d.cite),m,...onto(t))}
// 读完以后：同一处还有故事就接着读，没有就去下一站
function onto(t){const l=listAt(here),n=l[l.indexOf(t)+1],b=el('button','onto');if(n&&l.includes(t)){b.append(el('small','',L('下一篇','Next story')),el('b','',title(n)));b.onclick=()=>read(n)}
  else if(free||!document.body.classList.contains('ready3d')&&at===END-1)return[];else{b.append(el('b','',ahead()));b.onclick=()=>{const r=resume;go(onward());if(r)play(true)}}return[b]}
function shut(){if($('read').hidden)return;story=null;$('read').hidden=true;document.body.classList.remove('reading');inset();history.replaceState(null,'',location.pathname);$('lake').focus({preventScroll:true});if(resume&&!free)play(true);resume=false}
const inset=()=>{const r=$('read'),small=innerWidth<=856;view?.inset?.(r.hidden?0:small?r.offsetHeight:r.offsetWidth+32,small)};addEventListener('resize',inset);
$('read').querySelector('.x').onclick=()=>shut();

// ---- 镜头 ----
const play=on=>{if(view?.toggleTour)playing(view.toggleTour(on))},halt=()=>{view?.hold?.();playing(false)},playing=t=>{$('tour').textContent=tr(t?'暂停':'自动漫游');$('tour').ariaPressed=t};
// 沿线漫游：去第 i 站，自动漫游的状态不变
function go(i,now){if(!view)return;resume=false;shut();free=false;at=i;if(i<END){here=nth(i);view.station(way[i]*2,now)}else{here='西湖全景';halt();view.overview(now)}bar();card()}
// 自由探索：去 PLACES 里的一处，不写就看全湖
function visit(p,now){if(!view?.overview)return;resume=false;shut();halt();begun=picked=false;free=true;here=p?p[0]:'西湖全景';const i=PLACES.indexOf(p),j=way.indexOf(i);if(i>=0&&j>=0)at=j;p?view.visitStop(i,now):view.overview(now);bar();card()}
$('prev').onclick=()=>go(Math.max(0,at-1));$('next').onclick=()=>go(onward());
$('tour').onclick=()=>{if(!view)return;const on=!view.tour;if(on){if(at===END){picked=false;go(0)}begun=true}play(on)};
$('toTour').onclick=()=>free&&go(at===END?0:at);$('toFree').onclick=()=>free||visit();$('back').onclick=()=>visit();
$('in').onclick=()=>view?.zoom?.(.76);$('out').onclick=()=>view?.zoom?.(1.31);
$('places').append(...PLACES.map(p=>{const b=el('button','',nameOf(p[0]));b.onclick=()=>visit(p);return b}));

// ---- 画面上的标记：和故事地图一样的水滴，颜色越深故事越多，尖端落在景点上 ----
const DROP='<svg viewBox="0 0 24 32" aria-hidden="true"><path d="M12 31C10 23 1.5 19.500 1.5 11.500a10.500 10.500 0 0 1 21 0C22.500 19.500 14 23 12 31Z"/></svg>';
const tone=n=>[[1,'#efb9b8'],[2,'#e08d92'],[3,'#c2455a'],[5,'#9a2f45'],[8,'#621a2b']].findLast(l=>n>=l[0])[1]; // 同 主页.js 的 LEVEL
const marks=PLACES.map((p,i)=>{const b=el('button','mark'),t=el('span','',nameOf(p[0]));b.innerHTML=DROP;b.append(t);b.style.setProperty('--c',tone(storiesAt(p[0]).length||1));b.ariaLabel=b.title=nameOf(p[0]);b.tabIndex=-1;b.onclick=()=>free?visit(p):go(way.indexOf(i));$('markers').append(b);
  return{b,p,v:new Vector3(),on:false,text:false,side:1,seen:null,miss:0,off:-1e3}}),v=new Vector3();
const UI=['mode','route','top','zoom','seasons','card','walk','mini','read'].map($);
let was='',last,from=null; // from：自由探索时到达的位置，拖离这里就不再算在这一处
function redraw(s){last=s;const{camera,pose,map,flight,arrived}=s;suit();
  view.moving=flight;const key=[flight,arrived,at,here,free].join();if(key!==was){was=key;card();bar()}
  if(flight||!free)from=null;else if(here!=='西湖全景'){from||=pose.slice();const q=map.pts[PLACES.find(p=>p[0]===here)[1]];if(Math.hypot(pose[0]-from[0],pose[2]-from[2])>450||Math.hypot(pose[0]-q[0],pose[2]-q[1])>1500){here='西湖全景';card();bar();was=''}}
  place();
  if(me){const c=camera.position,[l,t,W,H]=MAP,k=H/267*1.25,m=k*8;me.setAttribute('transform',`translate(${Math.max(l+m,Math.min(l+W-m,c.x))} ${Math.max(t+m,Math.min(t+H-m,c.z))}) rotate(${-pose[4]}) scale(${k})`)}}
// 被挡住的不显示；互相重叠、压到界面的，先换名称的左右位置，再收起名称，最后才整个隐藏
const hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
function place(){const {camera,pose,map,flight}=last,w=$('lake').clientWidth,h=$('lake').clientHeight,all=here==='西湖全景',k=innerWidth<=856?.72:all?.85:1,near=[],ask=[];
  if(!flight&&(free||all))for(const [i,m] of marks.entries()){if(!free&&!way.includes(i))continue;const {p}=m,[x,z]=map.pts[p[1]];m.v.set(x,map.ground(x,z)+p[2],z);const d=m.v.distanceTo(camera.position);
    m.lit=p[0]===here;if(m.lit&&d<900||!all&&!m.lit&&d>3200)continue;v.copy(m.v).project(camera);m.x=w*(v.x+1)/2;m.y=h*(1-v.y)/2;
    if(v.z>1||v.z<0||m.x<12||m.x>w-12||m.y<30||m.y>h-4)continue;m.w||=m.b.lastChild.offsetWidth;m.d=d*(m.on?.8:1);near.push(m);const W=m.w;
    ask.push({id:m,at:m.v.clone(),points:[[0,-1],[0,-20*k],[-7*k,-22*k],[7*k,-22*k],[14*k+4,-20*k],[14*k+W,-20*k],[-14*k-4,-20*k],[-14*k-W,-20*k]]})}
  view.watch(ask);
  const o=$('markers').getBoundingClientRect(),taken=near.length?UI.map(e=>e.getBoundingClientRect()).filter(r=>r.width).map(r=>[r.left-o.left-4,r.top-o.top-4,r.right-o.left+4,r.bottom-o.top+4]):[],ui=taken.length;
  near.sort((a,b)=>b.lit-a.lit||a.d-b.d);const show=new Map();
  // 先放水滴，再放名称，名称不会挤掉别处的水滴
  const now=performance.now();for(const m of near){const {x,y}=m,r=[x-9*k,y-30*k,x+9*k,y];if(!m.seen||now-m.off<400||!m.seen.drop||taken.some((t,i)=>hit(r,i<ui||!all?t:[t[0]+5,t[1]+8,t[2]-5,t[3]-8])))continue;taken.push(r);show.set(m,0)}
  for(const m of show.keys())for(const s of [m.side,-m.side]){const a=m.x+s*(13*k+2),b=a+s*m.w,r=[Math.min(a,b),m.y-31*k,Math.max(a,b),m.y-31*k+21];if(r[0]<6||r[2]>w-6||!m.seen[s]||taken.some(t=>hit(r,t)&&!(t[0]===m.x-9*k&&t[3]===m.y)))continue;taken.push(r);m.side=s;show.set(m,1);break}
  for(const m of marks){const on=show.has(m),c=m.b.classList;if(near.includes(m))m.b.style.transform=`translate(${m.x-12}px,${m.y-31}px)`;
    if(on!==m.on){m.on=on;if(!on){m.off=performance.now();setTimeout(()=>last&&place(),420)}c.toggle('on',on);m.b.tabIndex=on?0:-1}if(!near.includes(m))m.seen=null;if(!on)continue;m.b.style.setProperty('--k',k);c.toggle('named',!!show.get(m));c.toggle('left',m.side<0);c.toggle('lit',m.lit)}}
// 遮挡查询的结果：第一次直接用；以后要连续两次不同才改，免得在树梢屋角来回闪
function sight(seen){for(const [m,q] of seen){const now={drop:q[0]&&q[1]&&q[2]+q[3]>0,1:q[4]&&q[5],[-1]:q[6]&&q[7]};if(!m.seen){m.seen=now;m.miss=0;continue}
    const same=['drop',1,-1].every(k=>now[k]===m.seen[k]);if(same)m.miss=0;else if(++m.miss>1){m.seen=now;m.miss=0}}
  if(last)place();return marks.some(m=>m.miss)}

// ---- 四季、景点表、其他按钮 ----
const tint=['#e7a3a8','#8fb98a','#d9924f','#a9c4d4'],season=[...'春夏秋冬'].map((x,i)=>{const b=el('button','',tr(x));b.style.setProperty('--c',tint[i]);b.ariaPressed=!i;b.onclick=()=>pick(i);$('seasons').append(b);return b});
function change(i,now,slow){if(!view?.setSeason)return;view.setSeason(i,now,slow);season.forEach((b,j)=>b.ariaPressed=j===i)}
// 自动漫游按 SEASON 换季节，飞到半路时慢慢变；开始以后用户自己选过季节，就一直用用户选的，直到换线路、从头再走或去自由探索
let begun=false,picked=false;
const pick=i=>{picked=begun;change(i)};
function suit(){if(!view?.tour||free||picked||at>=END||!view.arrived&&view.progress<.4)return;const s=SEASON[here];if(s!=null&&s!==view.season)change(s,false,2.6)}
// 右下角的小地图：自由探索时画全部二十处，沿线漫游时画所选线路的各站；虚线是路线，深色扇形是镜头的位置和方向
const MAP=[-5150,-2560,6950,8080],NUDGE={断桥:[60,40],保俶塔:[-70,-40],苏小小墓:[60,0],岳王庙:[-40,-60],曲院风荷:[-60,40],雷峰塔:[40,-40],净慈寺:[40,90],柳浪闻莺:[0,0]};let me,drawn=''; // NUDGE：圆点挨得太近，稍微挪开
const shown=()=>free?PLACES:way.map(i=>PLACES[i]);
function chart(){const LIST=shown();drawn=LIST.map(p=>p[0]).join();const {lake,pts}=view.map,d=lake.polygons.flat().map(r=>'M'+r.map(p=>local(p).map(Math.round).join(',')).join('L')+'Z').join('')+view.map.region.map.water[0].map(r=>'M'+r.map(p=>p.join(',')).join('L')+'Z').join('');
  const spot=([n,p])=>{const [x,z]=pts[p],[a,b]=NUDGE[n]||[0,0];return[x+a,z+b]},road=LIST.flatMap(p=>p[0]==='苏堤'?[...bridges].reverse().map(b=>pts[b]):[spot(p)]).map(p=>p.join(',')).join(' ');
  $('map').innerHTML=`<svg viewBox="${MAP.join(' ')}" aria-hidden="true"><path d="${d}" fill-rule="evenodd"/><polyline points="${road}"/><path id="me" d="M0 0L-9 -19A21 21 0 0 1 9 -19Z"/>${LIST.map((p,i)=>{const [x,z]=spot(p);return `<g transform="translate(${x} ${z})"><title>${nameOf(p[0])}</title><circle/><text>${i+1}</text></g>`}).join('')}</svg>`;
  me=$('me');[...$('map').querySelectorAll('g')].forEach((g,i)=>{g.onclick=()=>free?visit(LIST[i]):go(i);g.onmouseenter=()=>$('spot').textContent=nameOf(LIST[i][0]);g.onmouseleave=()=>$('spot').textContent=''});mini()}
function mini(){if(!$('map').firstChild)return;const l=shown();if(l.map(p=>p[0]).join()!==drawn)return chart();const g=$('map').querySelector('svg');[...g.querySelectorAll('g')].forEach((e,i)=>{e.classList.toggle('on',l[i][0]===here);e.classList.toggle('past',!free&&i<at)})}
for(const d of document.querySelectorAll('dialog')){d.querySelector('.x').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()}}
$('help').onclick=()=>$('about').showModal();$('expand').hidden=!document.fullscreenEnabled;
$('expand').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('stage').requestFullscreen();
document.addEventListener('fullscreenchange',()=>$('expand').textContent=tr(document.fullscreenElement?'退出全屏':'全屏'));
addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))shut();if(!view?.overview||document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('#read'))return;if(e.key===' '&&e.target.closest('button,a'))return;
  const f={1:()=>pick(0),2:()=>pick(1),3:()=>pick(2),4:()=>pick(3),ArrowUp:()=>view.rotate(0,32),ArrowDown:()=>view.rotate(0,-32),ArrowLeft:()=>view.rotate(-38,0),ArrowRight:()=>view.rotate(38,0),'-':$('out').onclick,'+':$('in').onclick,'=':$('in').onclick,' ':()=>free||$('tour').onclick()}[e.key];if(f){e.preventDefault();f()}});

// ---- 打开页面：#景点=断桥、#故事=XH-013、#线路=西湖十景 直接到那里 ----
const placeOf=id=>PLACES.findIndex(([n])=>storiesAt(n).some(t=>t.id===id)),[k,q]=hash().split('=');
let goal=k==='故事'?placeOf(q):k==='景点'?PLACES.findIndex(([n])=>n===(OLD[q]||q)):-1;const whole=q==='西湖全景'||k==='故事'&&goal<0&&storiesAt('西湖全景').some(t=>t.id===q);
if(goal<0)goal=0;setLine(LINES.find(l=>l.name===(KEPT?.line||k==='线路'&&q))||FULL);at=line===FULL?goal:Math.min(KEPT?.at||0,END-1);here=nth(at);
const want=k==='故事'&&SITES.flatMap(s=>s.stories).find(t=>t.id===q),still=i=>$('still').style.backgroundImage=`url("data/stops/${i+1}.jpg?v=5")`;
window.whereNow=()=>story?'故事='+story.id:here?'景点='+here:'';
window.keepNow=()=>({line:line.name,free,at,here,arrived:view?.arrived,pose:view?.pose,season:view?.season||0,story:story?.id,spot:story?spotOf('#rb'):null,open:document.querySelector('dialog[open]')?.id});
still(way[at]);bar();
try{view=await createView($('lake'),{manual:()=>playing(false),next(){go(at+1)},dragged(){if(!dragged){dragged=true;$('tip').hidden=true}},sight},redraw);chart();
  const k=KEPT;if(k?.pose){if(!k.free)go(k.at,true);else {at=k.at;visit(PLACES.find(p=>p[0]===k.here),true)}if(k.arrived){view.setPose(k.pose)}change(k.season,true)}
  else if(whole)visit(null,true);else go(goal,true);
  view.start();requestAnimationFrame(()=>requestAnimationFrame(()=>document.body.classList.add('ready3d')));if(want)read(want).then(()=>KEPT?.spot&&settle('#rb',KEPT.spot));if(KEPT?.open)$('help').click()
}catch(error){console.error(error); // 打不开三维时，用各站的静态图，故事照样能读
  document.body.classList.add('stills');view={arrived:true,station(s){still(s>>1);$('next').disabled=at===END-1}};go(at);if(want)read(want)}
