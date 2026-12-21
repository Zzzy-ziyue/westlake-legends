const $=s=>document.querySelector(s),B=window.BASE,map=$('#map'),base=$('#base'),over=$('#over'),calm=matchMedia('(prefers-reduced-motion:reduce)');
// ---- 配色：天青和胭脂红取自元·影青釉里红高足瓷杯，荷花粉、杨柳青取自西湖的夏天和春天 ----
const C={bg:'#f1f6f5',land:'#f8f5ec',green:'#dfead2',tea:'#ecefd6',hills:['#deead2','#d1e3c3','#c3d9b3','#b3cda3'],water:'#a3cdd2',shore:'#7fb2b9',bld:'#ebcfc6',bldLine:'#d9aea4',road:'#ffffff',
 outWater:'#dbe8ea',outBld:'#e0e8e7',outRoad:'#fafcfc',line:'#25404a',red:'#c2455a'};
const path=(list,close=true)=>{const p=new Path2D();for(const a of list){let x=a[0],y=a[1];p.moveTo(x,y);for(let i=2;i<a.length;i+=2)p.lineTo(x+=a[i],y+=a[i+1]);if(close)p.closePath()}return p};
const P={scope:path(B.scope),water:path(B.water),waterOut:path(B.waterOut),green:path(B.green),tea:path(B.tea),hills:B.hills.map(h=>path(h)),bld:path(B.bld),bldOut:path(B.bldOut),
 r:Object.fromEntries(Object.entries(B.roads).map(([k,v])=>[k,{in:path(v.in,false),out:path(v.out,false)}]))};
const zones=B.zones.map(z=>({...z,path:path(z.d)}));
{const z=zones.find(z=>z.name==='环湖景区');z.at=[z.at[0]+820,z.at[1]-1080]} // 避开三潭印月插图
let W=0,H=0,dpr=1,V={k:.07,x:0,y:0},R={...V},hot=null,sel=null,who=null,timer=0,anim=0,openT=0,minK=.03;
const PAD=.2,MAXK=1.6;

// 范围外的城市向四周淡出
const [bx0,by0,bx1,by1]=B.bounds,F={x:bx0-6000,y:by0-6000,w:bx1-bx0+12000,h:by1-by0+12000};
const fade=(()=>{const c=document.createElement('canvas'),s=700/F.w;c.width=700;c.height=F.h*s;const g=c.getContext('2d');g.fillStyle=C.bg;g.fillRect(0,0,c.width,c.height);
  g.globalCompositeOperation='destination-out';g.setTransform(s,0,0,s,-F.x*s,-F.y*s);g.shadowColor='#000';g.shadowBlur=62;g.lineWidth=900;g.lineJoin='round';g.globalAlpha=.8;g.stroke(P.scope);g.fill(P.scope);return c})();

function drawBase(){ // 画布比窗口大一圈，拖动时先移动画布，停下后重绘
  R={...V};const pw=W*PAD,ph=H*PAD,w=Math.ceil((W+2*pw)*dpr),h=Math.ceil((H+2*ph)*dpr);
  if(base.width!==w||base.height!==h){base.width=w;base.height=h;base.style.width=w/dpr+'px';base.style.height=h/dpr+'px'}
  const g=base.getContext('2d'),k=V.k,px=1/k;g.setTransform(1,0,0,1,0,0);g.fillStyle=C.bg;g.fillRect(0,0,w,h);
  g.setTransform(k*dpr,0,0,k*dpr,(V.x+pw)*dpr,(V.y+ph)*dpr);g.lineJoin=g.lineCap='round';
  const line=(p,c,m,lo)=>{g.strokeStyle=c;g.lineWidth=Math.max(m,lo*px);g.stroke(p)};
  g.fillStyle=C.outWater;g.fill(P.waterOut,'evenodd');
  line(P.r.minor.out,C.outRoad,7,.5);line(P.r.major.out,C.outRoad,18,1.3);g.fillStyle=C.outBld;g.fill(P.bldOut);
  g.drawImage(fade,F.x,F.y,F.w,F.h);
  g.save();g.shadowColor='#25404a44';g.shadowBlur=22*dpr;g.shadowOffsetY=5*dpr;g.fillStyle=C.land;g.fill(P.scope);g.restore();
  g.save();g.clip(P.scope);
  g.fillStyle=C.green;g.fill(P.green,'evenodd');P.hills.forEach((p,i)=>{g.fillStyle=C.hills[i];g.fill(p,'evenodd')});
  g.fillStyle=C.tea;g.globalAlpha=.75;g.fill(P.tea,'evenodd');g.globalAlpha=1;
  g.fillStyle=C.water;g.fill(P.water,'evenodd');g.strokeStyle=C.shore;g.lineWidth=.7*px;g.stroke(P.water);
  if(k>.1){g.globalAlpha=Math.min(1,(k-.1)/.12)*.85;line(P.r.path.in,C.road,2.2,.55);g.globalAlpha=1}
  line(P.r.minor.in,C.road,6,.8);line(P.r.major.in,C.road,14,1.7);
  g.fillStyle=C.bld;g.fill(P.bld,'evenodd');if(k>.22){g.strokeStyle=C.bldLine;g.lineWidth=.6*px;g.stroke(P.bld)}
  g.restore();place()}
function drawOver(){const g=over.getContext('2d'),k=V.k,px=1/k;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,over.width,over.height);g.setTransform(k*dpr,0,0,k*dpr,V.x*dpr,V.y*dpr);g.lineJoin='round';
  if(sel){const q=new Path2D(P.scope);g.save();g.clip(P.scope);g.fillStyle='#f4f2efb0';const inv=new Path2D();inv.rect(F.x,F.y,F.w,F.h);inv.addPath(sel.path);g.fill(inv,'evenodd');g.restore()}
  g.strokeStyle='#25404a60';g.lineWidth=1.1*px;zones.forEach(z=>g.stroke(z.path)); // 用实线：虚线在缩放时间隔会跳动，看起来像闪烁
 
  g.strokeStyle=C.line;g.lineWidth=1.5*px;g.stroke(P.scope);
  if(who?.route){const l=who.list.map(o=>spotAt(o.s));g.beginPath();l.forEach((s,i)=>i?g.lineTo(s.x,s.y):g.moveTo(s.x,s.y));g.lineCap='round';g.strokeStyle='#fbfdfc';g.lineWidth=6*px;g.stroke();g.strokeStyle='#9a2f45';g.lineWidth=2.4*px;g.stroke()} // 推荐线路的连线
  for(const z of new Set([hot,sel]))if(z){if(z===hot&&z!==sel){g.fillStyle='#c2455a22';g.fill(z.path)}g.strokeStyle=C.red;g.lineWidth=2.2*px;g.stroke(z.path)}}

// ---- 地名 ----
const box=$('#labels'),mk=(c,t,tag='span')=>{const e=document.createElement(tag);e.className=c;e.textContent=t;box.append(e);return e};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const rad=Math.PI/180,cs=Math.cos(30.23*rad),my=l=>Math.log(Math.tan(Math.PI/4+l*rad/2));
const project=(lon,lat)=>[(lon-120.12)*111320*cs,-(my(lat)-my(30.23))*6378137*cs];
// 一个景点一个标记，颜色越深故事越多；数据由 工具/生成故事点.py 生成
const LEVEL=[[1,'#efb9b8','1'],[2,'#e08d92','2'],[3,'#c2455a','3–4'],[5,'#9a2f45','5–7'],[8,'#621a2b',L('8 以上','8+')]];
const tone=n=>LEVEL.findLast(l=>n>=l[0])[1];
const zs=z=>tr(z.replace('景区','')),sid=t=>EN?TITLES_EN[t.id]:t.title; // 景区短名、条目题名
const SITES=(window.SITES||[]).map(s=>({...s,n:s.stories.length}));
const count=ss=>new Set(ss.flatMap(s=>s.stories.map(t=>t.id))).size; // 一个条目算一个故事，不重复计
// 坐标相同的景点共用一个标记
const SPOT=new Map();SITES.forEach(s=>{if(s.lon!=null){const k=s.lon+','+s.lat;SPOT.has(k)?SPOT.get(k).push(s):SPOT.set(k,[s])}});
const onMap=[...SPOT.values()].map(all=>{const s=all[0],n=count(all),name=all.map(a=>tr(a.name)).join(L('、',', '));
  const [x,y]=project(s.lon,s.lat),e=el('button','pin'+(s.acc==='推定'?' guess':''));e.style.setProperty('--c',tone(n));e.ariaLabel=L(`${name}，${n} 个故事${s.acc==='推定'?'，推定位置':''}`,`${name}, ${pl(n,'story','stories')}${s.acc==='推定'?', likely position':''}`);
  e.innerHTML='<svg viewBox="0 0 24 32" aria-hidden="true"><path d="M12 31C10 23 1.5 19.500 1.5 11.500a10.500 10.500 0 0 1 21 0C22.500 19.500 14 23 12 31Z"/></svg>';
  e.onclick=()=>visit(all);
  let a=null;if(s.art){a=el('button','art');a.ariaLabel=e.ariaLabel;a.onclick=e.onclick}
  return{...s,key:s.name,name,n,x,y,e,a,on:false}});
onMap.sort((a,b)=>a.y-b.y).forEach(s=>{if(s.a)$('#pins').append(s.a)});onMap.forEach(s=>$('#pins').append(s.e));
const labels=[...zones.map(z=>({e:mk('zn',zs(z.name)),x:z.at[0],y:z.at[1],lv:0,z})),
  ...[...onMap.map(s=>({e:mk('p site',EN?s.name.replace(/ \(.*/,''):s.name),x:s.x,y:s.y,lv:s.n>=4?1:s.n>1?2:3,n:s.n,zone:s.zone,s})),
  ...B.places.filter(p=>!onMap.some(s=>Math.hypot(s.x-p.x,s.y-p.y)<(s.key.slice(0,2)===p.name.slice(0,2)?500:100))).map(p=>({e:mk(`p ${p.k}`,tr(p.name)),x:p.x,y:p.y,lv:p.lv===1?2:3.5,n:0,zone:p.zone}))].sort((a,b)=>a.lv-b.lv||b.n-a.n)];
labels.forEach(l=>{if(l.s?.a){l.e.style.setProperty('--c',tone(l.n));l.s.label=l}});
// 小插图：平时只在地图放到最大时出现；点开的景点和所选线路的各站，放大到 NEAR 就出现。互相挡住时，故事多的先出现
const NEAR=.3,ARTS=onMap.filter(s=>s.a).sort((a,b)=>b.n-a.n);
const dlgW=()=>Math.min(440,W*.38);
const artBox=s=>{const q=W<=760?.4:.46,w=s.art[1]*q,h=s.art[2]*q;return[s.x*V.k+V.x-w/2,s.y*V.k+V.y-h*.9,w,h]};
function loadArt(s){if(s.a.firstChild)return;const i=new Image();i.src=`主页/插图/${s.art[0]}.webp?v=${s.art[3]}`;i.alt='';i.draggable=false;s.a.append(i)}
// 线路上，图案连同下面的地名不能盖住别的站
const hides=(s,r)=>[...who.spots].some(o=>{const X=o.x*V.k+V.x,Y=o.y*V.k+V.y;return o!==s&&X+9>r[0]&&X-9<r[2]&&Y>r[1]&&Y-24<r[3]+artBox(s)[3]*.1+22});
let artK=0,artSel=null,artWho=null,lead=null; // lead：刚点过的景点，图案优先显示
function arts(){if(V.k===artK&&sel===artSel&&who===artWho)return;artK=V.k;artSel=sel;artWho=who;const used=[];
  for(const s of lead?.a?[lead,...ARTS.filter(s=>s!==lead)]:ARTS){const [x,y,w,h]=artBox(s),r=[x+w*.12,y+h*.12,x+w*.88,y+h*.9],on=V.k>(s===lead||who?.route&&who.spots.has(s)?NEAR:MAXK)*.97&&!(who?.route&&(!who.spots.has(s)||s!==lead&&hides(s,r)))&&!used.some(u=>r[0]<u[2]&&r[2]>u[0]&&r[1]<u[3]&&r[3]>u[1]);
    if(on)used.push(r);if(on===s.on)continue;s.on=on;
    if(on)loadArt(s);
    s.a.classList.toggle('on',on);s.e.classList.toggle('off',on);s.label.e.classList.toggle('arted',on);s.label.w=undefined}}
const at=l=>{const X=l.x*V.k+V.x,Y=l.y*V.k+V.y;return l.lv===0?[X-l.w/2,Y-l.h/2]:l.s?.on?[X-l.w/2+6,Y+artBox(l.s)[3]*.1+4]:l.s?[X+12,Y-23]:[X+9,Y-l.h/2]};

// ---- 故事窗口：先选故事，再读正文；正文由 工具/生成正文.py 生成，第一次打开故事时才载入 ----
const clearHash=()=>{if(location.hash)history.replaceState(null,'',location.pathname)};
// 第一次来时提示点图钉，打开过故事后不再出现
const seen=()=>{$('#hint').hidden=true;try{localStorage.setItem('看过故事','1')}catch{}};
// 3D 漫游里有的二十处（和 漫游/js/app.js 的 AT 对应）：景点名 → 3D 里的地点
const IN3D={白堤:'断桥',宝石山:'保俶塔','岳王庙（岳坟）':'岳王庙',运木古井:'净慈寺','净慈寺（南屏晚钟）':'净慈寺',孤山:'平湖秋月','五仙石（南高峰）':'双峰插云',灵隐寺:'灵隐寺与飞来峰',飞来峰:'灵隐寺与飞来峰',吴山城隍庙:'吴山城隍阁',虎跑泉:'虎跑',西湖:'西湖全景',...Object.fromEntries('断桥 保俶塔 平湖秋月 苏小小墓 曲院风荷 龙井 六和塔 八卦田 柳浪闻莺 雷峰塔 花港观鱼 苏堤 湖心亭 三潭印月'.split(' ').map(n=>[n,n]))};
const to3D=(...ss)=>{const n=ss.map(s=>IN3D[s.name]).find(Boolean);if(!n)return[];const a=el('a','to3d',n==='西湖全景'?L('在 3D 里看西湖全景','See the whole lake in 3D'):L('在 3D 里看'+n,`See ${tr(n)} in 3D`));a.href='漫游/index.html#'+encodeURIComponent('景点='+n);return[a]};
let NOW=null; // 现在开着的窗口，切换语言时用
function openSite(...all){NOW={d:'site',all:all.map(s=>s.name)};seen();clearHash();const c=$('#sc');c.replaceChildren();
  const same=(a,b)=>a.stories.map(t=>t.id).join()===b.stories.map(t=>t.id).join(); // 同一标记下列表相同的景点只列一次
  all.filter((s,i)=>all.findIndex(o=>same(o,s))===i).forEach((s,i)=>{const ul=el('ol','list'),h=el('h2','',all.filter(o=>same(o,s)).map(o=>tr(o.name)).join(L('、',', ')));if(!i)h.id='sh';
    s.stories.forEach(t=>{const li=el('li'),b=el('button');b.append(el('b','',sid(t)));b.onclick=()=>openStory(all,s,t);li.append(b);ul.append(li)});
    c.append(h,el('p','',[tr(s.zone),L(`收录 ${s.n} 篇故事，点击篇名阅读`,`${pl(s.n,'story','stories')}, click a title to read`),{大致:L('位置为大致范围','position is approximate'),推定:L('位置为推定','position is our best guess'),待查:L('位置待查','position unknown'),查不到:L('位置待考','position unknown')}[s.acc]].filter(Boolean).join(' · ')));
    if(s.note)c.append(el('p','note',L('推定依据：'+s.note,'How we placed it: '+(EN&&NOTES_EN[s.name]))));c.append(ul)});c.append(...to3D(...all));
  if(!$('#story').open)$('#story').showModal();$('#story').classList.remove('read');c.scrollTop=0}
const textsURL=document.currentScript.dataset[EN?'textsEn':'texts'];let texts;const loadTexts=()=>texts??=new Promise((ok,no)=>{const e=document.createElement('script');e.src=textsURL;e.onload=()=>ok(window.TEXTS);e.onerror=()=>{e.remove();texts=null;no()};document.head.append(e)});
// 字体里没有的生僻字用左右两个部件拼出来，文字本身仍是原字
const RARE={'𥆧':['目','充']};
const glyphs=x=>[...x].some(c=>RARE[c])?x.split(/(𥆧)/).map(c=>{if(!RARE[c])return c;const e=el('span','rare');e.append(el('i','',c));[e.dataset.l,e.dataset.r]=RARE[c];return e}):[x];
// 原书疑误和词语注释：正文里带虚线的词，点一下弹出小窗
const tip=el('div');tip.id='tip';tip.popover='auto';$('#story').append(tip);$('#sc').addEventListener('scroll',()=>tip.matches(':popover-open')&&tip.hidePopover(),{passive:true});
function withNotes(x,err){const p=el('p');let rest=x;for(const [a,b] of err){const i=rest.indexOf(a);if(i<0)continue;const k=el('button','err');k.append(...glyphs(a));k.ariaLabel=`${a}，查看备注`;k.popoverTargetElement=tip;
    k.addEventListener('click',()=>{tip.replaceChildren(...glyphs(b));requestAnimationFrame(()=>{const r=k.getClientRects()[0],w=tip.offsetWidth,h=tip.offsetHeight;tip.style.left=Math.max(12,Math.min(innerWidth-w-12,r.left+r.width/2-w/2))+'px';tip.style.top=(r.top-h-8>60?r.top-h-8:r.bottom+8)+'px'})});
    p.append(...glyphs(rest.slice(0,i)),k);rest=rest.slice(i+a.length)}p.append(...glyphs(rest));return p}
async function openStory(all,s,t,n){NOW={d:'story',from:all===FOUND?'FOUND':all===WAY?'WAY':all===WHO?'WHO':all===FROM?'FROM':'',all:all.map(x=>x.name),s:s.name,t:t.id,way:[WAY.i,WAY.j],n:typeof n==='number'?n:NOW?.t===t.id&&EN?NOW.n:n};const c=$('#sc'),back=el('button','back','← '+L('回到','Back to ')+(all===FOUND?L('检索结果','results'):all===WHO||all===WAY?tr(who.name):all===FROM?FROM.name:tr(s.name)));seen();back.onclick=()=>all===FROM?goBack():all===FOUND?openSearch():all===WHO||all===WAY?$('#story').close():openSite(...all);window.CSS?.highlights?.delete('hit');
  const top=()=>{$('#story').classList.add('read');c.scrollTop=0},bare=x=>{const h=el('h2','',sid(t));h.id='sh';const f=el('section','from');f.append(el('h3','','出处'),el('p','',t.src.join('；')));c.replaceChildren(back,h,el('p','todo',x),...(EN?[]:[f]));top()};
  history.replaceState(null,'','#故事='+t.id);const mine=c.token={};let list;const wait=!window.TEXTS;if(wait)bare(L('正在载入…','Loading…'));
  try{const T=await loadTexts();list=(EN?[t.id]:t.ids||[t.id]).flatMap(id=>(T[id]||[]).map(x=>({...x,id})))}catch{if(c.token===mine&&c.contains(back))bare(L('正文加载失败，请检查网络连接后重试','The story did not load. Please check your connection and try again.'));return}
  if(c.token!==mine||(wait&&!c.contains(back)))return;
  if(!list.length){bare('正文校对中');return}
  if(EN)return enStory(c,back,s,t,list[0],top,all);
  if(typeof n!=='number')n=Math.max(0,list.findIndex(x=>x.id===(n||t.at)));NOW.n=n;const d=list[n],part=partOf(all),h=el('h2','',t.ids?t.title:d.title);h.id='sh';c.replaceChildren(back,...stepOf(all),h);
  if(list.length>1&&!part){const g=el('div',t.ids?'ver many':'ver');g.role='group';g.ariaLabel='选择版本';c.append(el('p','vt',t.ids?`本传说收录 ${list.length} 种异文，点击篇名切换对比`:'两部典籍均有收录，点击年份切换版本'));list.forEach((x,i)=>{const b=el('button','',t.ids?x.title+(x.v.startsWith('1978')?' · 1978':''):x.v);b.ariaPressed=i===n;b.onclick=()=>{openStory(all,s,t,i).then(()=>$('.ver [aria-pressed=true]').focus({preventScroll:true}))};g.append(b)});c.append(g)}
  if(d.err.length)c.append(el('p','vt','点击带虚线下划线的字词，可查看校勘与注释'));const body=el('article');d.text.split('\n').forEach((x,i)=>{if(part&&(i<part[0]||i>part[1]))return;body.append(withNotes(x,d.err));
    for(const [at,k,name] of d.ill||[])if(at===i){const g=el('img','ill');g.width=1000;g.height=750;g.loading='lazy';g.alt='插画：'+name;g.src=`主页/故事插画/${k}.webp`;body.append(g)}});
  const f=el('section','from');f.append(el('h3','','出处'),...list.filter(x=>x.id===d.id).map(x=>el('p','',x.cite)));c.append(body,...onward(all),...to3D(s,...all),f);top();if(all===FOUND)mark(body)}

// 英文版：每个条目一篇译文。P 为段落，p 正文、h 小标题、v 诗；星号之间是斜体
const it=(e,x)=>{x.split(/\*([^*]+)\*/).forEach((s,i)=>e.append(i%2?el('em','',s):s));return e};
function enStory(c,back,s,t,d,top,all){const part=partOf(all),h=el('h2','',d.title),body=el('article'),z=el('p','vt',d.zh);h.id='sh';z.lang='zh-CN';
  d.P.forEach(([k,x],i)=>{if(part&&(i<part[0]||i>part[1]))return;if(k==='v'){const q=el('blockquote');x.split('\n').forEach(l=>{if(l.trim())q.append(it(el('p'),l.trim()))});body.append(q)}else body.append(it(el(k==='h'?'h3':'p'),x));
    for(const [at,f] of d.ill)if(at===i){const g=el('img','ill');g.width=1000;g.height=750;g.loading='lazy';g.alt='Illustration for “'+d.title+'”';g.src=`主页/故事插画/${f}.webp`;body.append(g)}});
  const f=el('section','from');if(d.note.length)f.append(el('h3','','Translator’s note'),...d.note.map(x=>it(el('p'),x)));f.append(el('h3','','Source'),el('p','',d.cite));
  if(t.ids)f.append(el('p','',`The Chinese site has ${t.ids.length} tellings of this legend.`));c.replaceChildren(back,...stepOf(all),h,z,body,...onward(all),...to3D(s,...all),f);top();if(all===FOUND)mark(body)}

// ---- 检索：先找完全匹配；一条也没有时，再找只差一个字的 ----
const WHO=[]; // 从人物名单打开故事时的标记
const WAY=[]; // 沿推荐线路读故事时的标记，i 是第几站，j 是这一站的第几篇
const stop1=all=>all===WAY&&who?.route?who.list[WAY.i]:null,partOf=all=>stop1(all)?.part;
const stepOf=all=>{const o=stop1(all);return o?[el('p','step',`${WAY.i+1} / ${who.list.length} · ${tr(o.s.name)}`)]:[]};
// 读完一篇：这一站还有就接着读，没有就去下一站
function onward(all){const o=stop1(all);if(!o)return[];const more=o.tales[WAY.j+1],next=who.list[WAY.i+1];if(!more&&!next)return[];const b=el('button','onto');
  b.append(el('small','',more?L('下一篇','Next story'):L('下一站','Next stop')),el('b','',more?sid(more.t):tr(next.s.name)));b.onclick=()=>more?openStop(WAY.i,WAY.j+1):openStop(WAY.i+1);return[b]}
function openStop(i,j=0,wait){WAY.i=i;WAY.j=j;const o=who.list[i],a=o.tales[j],go=()=>{openStory(WAY,o.s,a.t,a.id);if(!$('#story').open)$('#story').showModal()};if(wait)focusOn([o.s],go);else{if(!j)focusOn([o.s]);go()}}
const FROM=[]; // 从故事列表或首页打开故事时的标记，返回键回到原来那一页
const FOUND=[]; // 从检索结果打开故事时的标记，返回键据此回到结果
const ALIAS=[['济公','济颠','道济'],['苏东坡','苏轼'],['白娘子','白素贞','白蛇'],['小青','青蛇'],['观音','观世音'],['钱王','钱镠','吴越王'],['赵构','康王','高宗'],['白居易','白乐天'],['林和靖','林逋'],['保俶','保叔'],['王母','皇母'],['抲鱼','柯鱼','捉鱼','抓鱼','捕鱼'],['岳坟','岳王庙'],['jigong','jidian','daoji'],['bodhisattva','guanyin']].filter(a=>/[a-z]/.test(a[0])===EN);
// 英文按词头匹配，不分大小写；中文照原样找
const rx=(w,f)=>new RegExp((/^\w/.test(w)?'\\b':'')+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),f),idx=(x,w)=>EN?x.search(rx(w,'i')):x.indexOf(w),cnt=(x,w)=>EN?(x.match(rx(w,'gi'))||[]).length:x.split(w).length-1;
const words=q=>[...new Set(q.toLowerCase().replace(/\bsu shi\b/g,'su dongpo').split(/[\s,，、。；;]+/).filter(Boolean))].map(w=>[w,...ALIAS.filter(g=>g.some(a=>w.includes(a))).flatMap(g=>{const a=g.filter(a=>w.includes(a)).sort((a,b)=>b.length-a.length)[0];return g.filter(b=>b!==a).map(b=>w.replace(a,b))})]);
const ENTRY=new Map();SITES.forEach(s=>s.stories.forEach(t=>{const e=ENTRY.get(t.id)||{t,at:[]};e.at.push({s,t});ENTRY.set(t.id,e)}));
let DOCS,hits=0,query='';
const docs=T=>DOCS??=[...ENTRY.values()].flatMap(e=>{if(EN){const d=T[e.t.id][0];return[{e,d:{...d,id:e.t.id},n:0,title:d.title+' '+e.t.title+' '+d.zh,place:e.at.map(a=>[tr(a.s.name),a.s.name,tr(a.s.zone)].join(' ')).join(' '),by:d.cite}]}
  const L=(e.t.ids||[e.t.id]).flatMap(id=>(T[id]||[]).map(x=>({...x,id}))),place=e.at.map(a=>a.s.name+' '+a.s.zone).join(' ');
  return L.map((d,n)=>({e,d,n,title:e.t.title+' '+d.title,place,by:d.by||''}))});
// 同样长度的一段文字里只差一个字，如“雷锋塔”对“雷峰塔”；两个字的词差一个字就不像了，不算
const near=(x,w)=>{const n=w.length;if(EN){if(n<4)return'';return(x.toLowerCase().match(/[\p{L}]+/gu)||[]).find(y=>{if(Math.abs(y.length-n)>1)return false;let i=0,a=y.length-1,b=n-1;while(i<=a&&i<=b&&y[i]===w[i])i++;while(a>=i&&b>=i&&y[a]===w[b]){a--;b--}return Math.max(a,b)-i<1})||''}if(n<3)return'';for(let i=0;i+n<=x.length;i++){let k=0;for(let j=0;j<n&&k<2;j++)if(x[i+j]!==w[j])k++;if(k<2&&!/[^\p{L}\p{N}]/u.test(x.slice(i,i+n)))return x.slice(i,i+n)}return''};
function find(T,q,fuzzy){const ws=words(q),best=new Map();
  for(const o of docs(T)){let score=0;const terms=[];
    for(const g of ws){const hit=fuzzy?[...new Set([o.title,o.place,o.d.text].map(x=>near(x,g[0])).filter(Boolean))]:g;let k=0;
      for(const w of hit){const c=cnt(o.d.text,w),v=(cnt(o.title,w)?100:0)+(cnt(o.place,w)?40:0)+(cnt(o.by,w)?20:0)+Math.min(c,20);if(v){terms.push(w);k+=w===g[0]?v:v*.8}}
      if(!k){score=0;break}score+=k}
    if(score&&!(best.get(o.e)?.score>=score))best.set(o.e,{...o,score,terms})}
  return[...best.values()].sort((a,b)=>b.score-a.score)}
// 把匹配的词标出来
const marked=(x,terms)=>{const out=[];while(x){const m=terms.map(w=>[idx(x,w),w]).filter(a=>a[0]>=0).sort((a,b)=>a[0]-b[0]||b[1].length-a[1].length)[0];if(!m){out.push(...glyphs(x));break}out.push(...glyphs(x.slice(0,m[0])),el('mark','',x.slice(m[0],m[0]+m[1].length)));x=x.slice(m[0]+m[1].length)}return out};
function snippet(o){const x=o.d.text.replace(/\n/g,' '),i=Math.min(...o.terms.map(w=>idx(x,w)).filter(i=>i>=0));if(EN){const a=isFinite(i)?x.lastIndexOf(' ',Math.max(0,i-40))+1:0;return(a?'… ':'')+x.slice(a,a+150).replace(/\s\S*$/,'')+' …'}if(!isFinite(i))return(o.terms.some(w=>o.by.includes(w))?o.by+'。':'')+x.slice(0,44)+'……';const a=Math.max(0,i-16);return(a?'……':'')+x.slice(a,a+52)+(a+52<x.length?'……':'')}
let hitTerms=[];
function mark(body){if(!window.CSS?.highlights||!hitTerms.length)return;const R=[],w=document.createTreeWalker(body,4);let n;while(n=w.nextNode())for(const t of hitTerms)for(const m of n.data.matchAll(EN?rx(t,'gi'):new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g'))){const i=m.index;const r=new Range();r.setStart(n,i);r.setEnd(n,i+t.length);R.push(r)}
  CSS.highlights.set('hit',new Highlight(...R))}
function openSearch(){NOW={d:'search'};clearHash();const c=$('#sc'),h=el('h2','',L('传说名录','Search stories')),i=el('input'),n=el('p','n'),ul=el('ol','list found');h.id='sh';c.token={};window.CSS?.highlights?.delete('hit');
  i.type='search';i.value=query;i.placeholder=L('输入篇名、地名或人物','e.g. Lady White, Broken Bridge');i.ariaLabel=tr('检索故事');i.enterKeyHint='search';i.autocomplete='off';n.role='status';
  let turn=0;const run=async()=>{const q=query=i.value.trim(),me=++turn;if(!q){ul.replaceChildren();n.textContent=L('支持故事名、地名与人物检索，支持模糊匹配。','Type a title, place or name. Part of it is enough.');return}
    let T;if(!window.TEXTS)n.textContent=L('正在载入…','Loading…');try{T=await loadTexts()}catch{if(me===turn)n.textContent=L('正文加载失败，请检查网络连接后重试','The stories did not load. Please check your connection and try again.');return}if(me!==turn)return;
    let r=find(T,q),fz=false;if(!r.length){r=find(T,q,true);fz=r.length>0}
    n.textContent=!r.length?L('未找到匹配结果，请尝试更换关键词。','Nothing found. Try another word.'):fz?L(`未找到完全匹配项，以下为 ${r.length} 条相近结果。`,`No exact match. ${pl(r.length,'story has','stories have')} a similar word.`):L(`${r.length} 个故事`,pl(r.length,'story','stories'));
    ul.replaceChildren(...r.map(o=>{const a=o.e.at.find(a=>a.t.at===o.d.id)||o.e.at[0],li=el('li'),b=el('button'),t=el('b'),p=el('span','snip');t.append(...marked(!EN&&o.e.t.ids?o.e.t.title:o.d.title,o.terms));
      p.append(...marked((!EN&&o.e.t.ids&&o.d.title!==o.e.t.title?`《${o.d.title}》`:'')+snippet(o),o.terms));const w=el('small');w.append(...marked(tr(a.s.name)+' · '+tr(a.s.zone),o.terms));b.append(t,w,p);
      b.onclick=()=>{hitTerms=o.terms;hits=c.scrollTop;if(a.s.lon!=null)focusOn([a.s]);openStory(FOUND,a.s,a.t,o.n)};li.append(b);return li}))};
  i.oninput=e=>{if(!e.isComposing)run()};i.addEventListener('compositionend',run);i.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)i.blur()};
  c.replaceChildren(h,i,n,ul);$('#story').classList.remove('read');if(!$('#story').open)$('#story').showModal();$('#story').classList.add('seek');
  const back0=hits;hits=0;run().then(()=>{c.scrollTop=back0});if(!back0)i.focus({preventScroll:true})}
$('#find').onclick=()=>{hits=0;openSearch()};
$('#story').addEventListener('close',()=>{$('#story').classList.remove('seek');hitTerms=[];clearHash()});

// ---- 手机上的图例：点“图例”弹出，再点别处收起 ----
$('#how').onclick=()=>$('#how').ariaExpanded=document.body.classList.toggle('key');
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#how,#legend')){document.body.classList.remove('key');$('#how').ariaExpanded=false}},true);
$('#sx').onclick=()=>$('#story').close();$('#story').onclick=e=>{if(e.target===$('#story'))$('#story').close()};
LEVEL.forEach(([,c,t])=>{const li=el('li');li.style.setProperty('--c',c);li.append(el('i'),t);$('#scale').append(li)});
const rank=l=>l.s?.on?0:who&&l.s&&who.spots.has(l.s)?1:2;
function place(){ // 按重要程度依次放置，重叠的先隐藏
  const used=[],small=W<=760;arts();for(const s of ARTS)if(s.on){const [x,y,w,h]=artBox(s);used.push([x+w*.08,y+h*.08,x+w*.92,y+h*.95])}
  for(const l of [...labels].sort((a,b)=>rank(a)-rank(b))){const X=l.x*V.k+V.x,Y=l.y*V.k+V.y,f=l.lv===0;
    l.w??=l.e.offsetWidth;l.h??=l.e.offsetHeight;const [ax,ay]=at(l),r=[ax-(f?2:l.s?4:14),ay-4,ax+l.w+4,ay+l.h+4];
    const lit=who&&l.s&&who.spots.has(l.s),want=f?V.k<.19&&(!sel||sel===l.z):lit||!(who&&(V.k<.19||who.route&&l.s))&&(l.s?.on||V.k>(l.lv===1?(small?.06:.055):l.lv===2?.085:l.lv===3?.12:.17))&&(!sel||l.zone===sel.name||V.k>.19);
    const ok=want&&X>-80&&X<W+80&&Y>-30&&Y<H+30&&!used.some(u=>r[0]<u[2]&&r[2]>u[0]&&r[1]<u[3]&&r[3]>u[1]);
    l.ok=ok;l.e.style.visibility=ok?'visible':'hidden';if(ok)used.push(r)}move()}
function move(){arts();for(const l of labels)if(l.ok){const [x,y]=at(l);l.e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`}
  for(const s of onMap){const X=s.x*V.k+V.x,Y=s.y*V.k+V.y,dim=who?!who.spots.has(s):!!sel&&s.zone!==sel.name;s.e.classList.toggle('lit',!!who&&!dim);s.e.classList.toggle('gone',dim&&!!who?.route);s.a?.classList.toggle('gone',dim&&!!who?.route);s.e.classList.toggle('now',s===lead);s.e.style.transform=`translate(${X-12}px,${Y-31}px)`;s.e.classList.toggle('dim',dim);
    if(s.on){const [x,y,w]=artBox(s);s.a.style.width=w+'px';s.a.style.transform=`translate(${x}px,${y}px)`;s.a.classList.toggle('dim',dim)}}}
let raf=0;const paint=()=>{raf||=requestAnimationFrame(paintNow)};function paintNow(){raf=0;const q=V.k/R.k;
  base.style.transform=`translate(${V.x-(R.x+W*PAD)*q}px,${V.y-(R.y+H*PAD)*q}px) scale(${q})`;drawOver();move()}
function changed(){paint();clearTimeout(timer);timer=setTimeout(()=>{drawBase();paint()},110)}
function clamp(v){v.k=Math.min(MAXK,Math.max(minK*.85,v.k));const mx=W*.5,myy=H*.5;v.x=Math.min(mx-bx0*v.k,Math.max(mx-bx1*v.k,v.x));v.y=Math.min(myy-by0*v.k,Math.max(myy-by1*v.k,v.y));return v}
function room(){return W>760?{l:330,r:60,t:88,b:52}:{l:10,r:10,t:160,b:sel||who?330:112}}
function fitBox([x0,y0,x1,y1],m=1){const r=room(),w=W-r.l-r.r,h=H-r.t-r.b,k=Math.min(w/(x1-x0),h/(y1-y0))*m;return{k,x:r.l+w/2-(x0+x1)/2*k,y:r.t+h/2-(y0+y1)/2*k}}
const stop=()=>{cancelAnimationFrame(anim);clearTimeout(openT)};
function fly(t,ms=650,done){stop();clearTimeout(timer);t=clamp({...t});if(calm.matches){V=t;drawBase();paint();done?.();return}
  const a={...V},t0=performance.now(),cx=W/2,cy=H/2,wa=[(cx-a.x)/a.k,(cy-a.y)/a.k],wb=[(cx-t.x)/t.k,(cy-t.y)/t.k];
  const f=n=>{const u=Math.min(1,(n-t0)/ms),e=1-(1-u)**3,k=a.k*(t.k/a.k)**e,s=Math.abs(t.k-a.k)<1e-6?e:(1/a.k-1/k)/(1/a.k-1/t.k);
    V={k,x:cx-(wa[0]+(wb[0]-wa[0])*s)*k,y:cy-(wa[1]+(wb[1]-wa[1])*s)*k};if(u<1){paint();anim=requestAnimationFrame(f)}else{V=t;drawBase();paint();done?.()}};anim=requestAnimationFrame(f)}
function zoomAt(q,cx=W/2,cy=H/2){stop();const k=Math.min(MAXK,Math.max(minK*.85,V.k*q)),s=k/V.k;V=clamp({k,x:cx-(cx-V.x)*s,y:cy-(cy-V.y)*s});changed()}
// 点图钉：放大到看得见周围一带（NEAR），把景点移到弹窗旁边的空处，再弹出故事。已经放得更大时不缩回去
function focusOn(all,done){const s=all[0],[sx,sy]=project(s.lon,s.lat),m=onMap.find(o=>o.x===sx&&o.y===sy);if(m.a)loadArt(m);if(m!==lead){lead=m;artK=0}
  if(sel&&sel.name!==s.zone)pick(zones.find(z=>z.name===s.zone));
  const small=W<=760,X=small?W/2:(330+W-dlgW()-40)/2,Y=small?H*.36:H*.56,k=Math.max(NEAR,V.k),t=clamp({k,x:X-sx*k,y:Y-sy*k});
  const near=Math.hypot(t.x-V.x,t.y-V.y)<4&&Math.abs(t.k-V.k)<1e-6;
  fly(t,near?1:V.k>=NEAR?600:1000,()=>{if(done)openT=setTimeout(done,near?0:350)})}
const visit=all=>{const i=who?.route?who.list.findIndex(o=>all.includes(o.s)):-1;i<0?focusOn(all,()=>openSite(...all)):openStop(i,0,true)};

// ---- 景区 ----
const btn=new Map();zones.forEach(z=>{const b=document.createElement('button');b.textContent=tr(z.name);b.onclick=()=>pick(sel===z?null:z);b.onpointerenter=e=>{if(e.pointerType==='mouse'){hot=z;paint()}};b.onpointerleave=e=>{if(e.pointerType==='mouse'){hot=null;paint()}};$('#zones').append(b);btn.set(z,b)});
function pick(z){number(who=null);browse(z?1:by);sel=z;if(!z)lead=null;document.body.classList.toggle('picked',!!z);document.body.classList.remove('onroute');btn.forEach((b,k)=>b.setAttribute('aria-pressed',k===z));const i=$('#info');i.hidden=!z;i.replaceChildren();
  if(z){const s=z.name.replace('景区',''),n=(window.MAPS||[]).filter(m=>m.zones.includes(s)||m.zones.includes('全域')).length,a=document.createElement('a');
    a.href='地图瀑布流/index.html#'+encodeURIComponent(s);a.textContent=L(`查看${z.name}的 ${n} 种历代地图`,`See ${pl(n,'old map')} of this area`);const ss=SITES.filter(s=>s.zone===z.name).sort((a,b)=>b.n-a.n),ul=el('ul');ss.forEach(s=>{const li=el('li'),b=el('button','',tr(s.name));b.style.setProperty('--c',tone(s.n));b.append(el('small','',s.n+(s.lon!=null?'':L(' · 位置待考',' · not located'))));b.onclick=()=>s.lon==null?openSite(s):visit([s]);li.append(b);ul.append(li)});
    const bk=el('button','back','← '+tr('九大景区'));bk.onclick=()=>pick(null);i.append(bk,el('h2','',tr(z.name)),el('p','',L(`${ss.length} 个景点，${count(ss)} 个故事`,`${pl(ss.length,'place')}, ${pl(count(ss),'legend')}`)),ul,a);btn.get(z).scrollIntoView({block:'nearest',inline:'center'});fly(fitBox(z.box,.92))}
  else fly(fitBox(B.bounds))}

// ---- 人物：名单在 主页/人物.js ----
const spotAt=s=>onMap.find(m=>m.lon===s.lon&&m.lat===s.lat),topic=p=>({...p,spots:new Set(p.list.flatMap(o=>o.all).filter(s=>s.lon!=null).map(spotAt))});
const PEOPLE=(window.PEOPLE||[]).map(p=>{const own=new Set(p.ids),list=[...ENTRY.values()].map(e=>{const hit=(e.t.ids||[e.t.id]).filter(i=>own.has(i));if(!hit.length)return null;
    const a=e.at.find(a=>hit.includes(a.t.at))||e.at[0];return{...a,all:[a.s],id:hit.includes(a.t.at)?a.t.at:hit[0]}}).filter(Boolean).sort((a,b)=>p.ids.indexOf(a.id)-p.ids.indexOf(b.id));
  return topic({...p,list})});
// ---- 题材：名单在 主页/题材.js，以这个题材为主的故事排在前面 ----
const THEMES=(window.THEMES||[]).map(p=>topic({...p,theme:true,list:[...p.ids,...p.also].map(id=>{const e=ENTRY.get(id),a=e.at.find(a=>a.s.lon!=null)||e.at[0];return{...a,all:e.at.map(a=>a.s)}})}));
// ---- 推荐线路：名单在 主页/线路.js。tales 是这一站要读的故事 ----
const ROUTES=(window.ROUTES||[]).map(r=>topic({...r,route:true,list:(EN&&r.en||r.stops).map(o=>{const s=SITES.find(s=>s.name===o.at);return{...o,s,all:[s],tales:o.ids.map(id=>({id,t:(s.stories.find(t=>t.id===id||t.ids?.includes(id))||[...ENTRY.values()].find(e=>e.t.id===id).t)}))}})}));
const number=r=>onMap.forEach(s=>{const i=r?.route?r.list.findIndex(o=>spotAt(o.s)===s):-1;for(const e of [s.e,s.label?.e])if(e){if(i<0)delete e.dataset.n;else e.dataset.n=i+1}s.label&&(s.label.w=undefined)});
// 浏览方式：0 推荐线路，1 按地点，2 按题材，3 按人物
let by=0;const TABS=[['#routes',ROUTES],['#zones'],['#themes',THEMES],['#people',PEOPLE]],pbtn=new Map();
TABS.forEach(([q,l=[]],n)=>l.forEach(p=>{const b=el('button','',tr(p.name));if(p.mark)b.append(el('em','mk',tr(p.mark)));if(p.route)b.append(el('small','',L(`${p.list.length} 站`,pl(p.list.length,'stop'))));b.onclick=()=>who===p?(pick(null),browse(n)):pickWho(p);$(q).append(b);pbtn.set(p,b)}));
function browse(n){by=n;TABS.forEach(([q],i)=>$(q).hidden=i!==n);[...$('#by').children].forEach((b,i)=>b.ariaPressed=i===n);pbtn.forEach((b,p)=>b.ariaPressed=p===who)}
[...$('#by').children].forEach((b,i)=>b.onclick=()=>{if(sel||who)pick(null);browse(i)});
function whoBox(){const X=[...who.spots].map(s=>s.x),Y=[...who.spots].map(s=>s.y),x=(Math.min(...X)+Math.max(...X))/2,y=(Math.min(...Y)+Math.max(...Y))/2,m=who.route?1300:3600,w=Math.max(m,(Math.max(...X)-Math.min(...X))*1.35)/2,h=Math.max(m,(Math.max(...Y)-Math.min(...Y))*1.35)/2,all=fitBox(B.bounds),f=who.spots.size?fitBox([x-w,y-h,x+w,y+h]):all;return f.k<all.k?all:f}
const tales=p=>new Set(p.list.flatMap(o=>o.ids)).size;
function pickWho(p){const n=p.route?0:p.theme?2:3;sel=lead=null;btn.forEach(b=>b.setAttribute('aria-pressed',false));number(who=p);browse(n);document.body.classList.add('picked');document.body.classList.toggle('onroute',!!p.route);const i=$('#info'),ul=el('ul'),bk=el('button','back','← '+tr(p.route?'推荐线路':p.theme?'故事题材':'传说人物')),sites=new Set(p.list.flatMap(o=>o.all)).size;i.hidden=false;bk.onclick=()=>{pick(null);browse(n)};
  if(p.route)p.list.forEach((o,k)=>{const li=el('li'),b=el('button','',tr(o.s.name));b.dataset.n=k+1;if(o.tales.length>1)b.append(el('small','',L(`${o.tales.length} 篇`,pl(o.tales.length,'story','stories'))));b.onclick=()=>openStop(k,0,true);li.append(b);ul.append(li)});
  else p.list.forEach(o=>{const li=el('li'),b=el('button','',sid(o.t));b.style.setProperty('--c',o.s.lon==null?'#fbfdfc':C.red);b.append(el('small','',EN?(o.s.lon==null?'not located':''):o.s.name.replace(/（.*/,'')+(o.s.lon==null?' · 位置待考':'')));
    b.onclick=()=>{const go=()=>{openStory(WHO,o.s,o.t,o.id);if(!$('#story').open)$('#story').showModal()};o.s.lon==null?go():focusOn([o.s],go)};li.append(b);ul.append(li)});
  const h=el('h2','',tr(p.name));if(p.mark)h.append(el('em','mk',tr(p.mark)));i.replaceChildren(bk,h,el('p','',(p.note?tr(p.note)+L('。','. '):'')+(p.route?L(`${p.list.length} 站，${tales(p)} 个故事`,`${pl(p.list.length,'stop')}, ${pl(tales(p),'legend')}`):L(`${p.list.length} 个故事，${sites} 处景点`,`${pl(p.list.length,'legend')}, ${pl(sites,'place')}`))),...(p.intro?[el('p','intro',tr(p.intro))]:[]),ul,...(p.hint?[el('p','hint',tr(p.hint))]:[]));
  if(p.in3d){const a=el('a','',L('在 3D 里走这条线路','Follow this route in 3D'));a.href='漫游/index.html#'+encodeURIComponent('线路='+p.name);i.append(a)}
  if(p.now){const a=el('a','',L(`${p.now}${p.now==='白蛇传'?'':'传说'}在当代的新生`,'See modern retellings'));a.href='传说新生/index.html#'+encodeURIComponent(p.now);i.append(a)}
  i.scrollTop=0;pbtn.get(p).scrollIntoView({block:'nearest',inline:'center'});fly(whoBox())}
const hit=(X,Y)=>{const g=over.getContext('2d');g.save();g.setTransform(1,0,0,1,0,0);const r=zones.find(z=>g.isPointInPath(z.path,(X-V.x)/V.k,(Y-V.y)/V.k));g.restore();return r||null};
const setHot=z=>{if(z!==hot){btn.get(hot)?.classList.remove('hot');hot=z;btn.get(z)?.classList.add('hot');paint()}};

// ---- 操作 ----
const pts=new Map();let moved=0,multi=false;
map.addEventListener('pointerdown',e=>{if(e.target.closest('#pins button')||e.button)return;stop();map.setPointerCapture(e.pointerId);if(!pts.size){moved=0;multi=false}pts.set(e.pointerId,[e.clientX,e.clientY]);multi||=pts.size>1;map.classList.add('drag')});
map.addEventListener('pointermove',e=>{const o=pts.get(e.pointerId);if(!o){if(e.pointerType==='mouse')setHot(hit(e.clientX,e.clientY));return}
  const n=[e.clientX,e.clientY],q=[...pts].find(([k])=>k!==e.pointerId)?.[1];pts.set(e.pointerId,n);moved+=Math.hypot(n[0]-o[0],n[1]-o[1]);
  if(q)zoomAt(Math.hypot(n[0]-q[0],n[1]-q[1])/Math.max(1,Math.hypot(o[0]-q[0],o[1]-q[1])),(n[0]+q[0])/2,(n[1]+q[1])/2);
  else if(moved>4){V=clamp({k:V.k,x:V.x+n[0]-o[0],y:V.y+n[1]-o[1]});changed()}});
for(const t of['pointerup','pointercancel'])map.addEventListener(t,e=>{if(!pts.delete(e.pointerId))return;if(!pts.size){map.classList.remove('drag');
  if(t==='pointerup'&&moved<=4&&!multi){const z=hit(e.clientX,e.clientY);if(z!==sel)pick(z)}}});
map.addEventListener('pointerleave',()=>setHot(null));
map.addEventListener('wheel',e=>{e.preventDefault();zoomAt(Math.exp(-e.deltaY*(e.ctrlKey?.01:.0022)),e.clientX,e.clientY)},{passive:false});
map.addEventListener('keydown',e=>{const d={ArrowLeft:[80,0],ArrowRight:[-80,0],ArrowUp:[0,80],ArrowDown:[0,-80]}[e.key];if(d){e.preventDefault();stop();V=clamp({k:V.k,x:V.x+d[0],y:V.y+d[1]});changed()}else if(e.key==='+'||e.key==='=')zoomAt(1.4);else if(e.key==='-')zoomAt(1/1.4);else if(e.key==='Escape')pick(null)});
$('#zi').onclick=()=>zoomAt(1.5);$('#zo').onclick=()=>zoomAt(1/1.5);$('#zf').onclick=()=>who?fly(whoBox()):pick(null);
function size(){const w=W,h=H,keep=w===innerWidth&&Math.abs(h-innerHeight)<180&&{...V};W=innerWidth;H=innerHeight;dpr=Math.min(2,devicePixelRatio||1);over.width=W*dpr;over.height=H*dpr;over.style.width=W+'px';over.style.height=H+'px';labels.forEach(l=>{l.w=l.h=undefined});artK=0;
  const f=fitBox(B.bounds);minK=f.k;seat();stop();V=keep?clamp(keep):sel?fitBox(sel.box,.92):who?whoBox():f;drawBase();paintNow()}
// 全图时给景区名挑一个标记少的位置：在本景区里试一圈，压到标记越少、离原处越近越好
function seat(){const k=minK,F0=fitBox(B.bounds),g=over.getContext('2d');g.save();g.setTransform(1,0,0,1,0,0);const done=[];
  for(const l of labels)if(l.lv===0){l.at0??=[l.x,l.y];const [ox,oy]=l.at0,w=l.e.offsetWidth+8,h=l.e.offsetHeight+4;let best=null;
    for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++){const x=ox+i*220,y=oy+j*220;if(!g.isPointInPath(l.z.path,x,y))continue;const X=x*k+F0.x;let c=Math.hypot(i,j)*24+(X-w/2<4||X+w/2>W-4?400:0);
      for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]])if(!g.isPointInPath(l.z.path,x+a*w/2/k,y+b*h/2/k))c+=90;
      for(const s of onMap){const dx=(s.x-x)*k,dy=(s.y-y)*k-16,p=W<=760?7:11,ax=Math.min(w/2,dx+p)-Math.max(-w/2,dx-p),ay=Math.min(h/2,dy+15)-Math.max(-h/2,dy-15);if(ax>0&&ay>0)c+=60+ax*ay}
      for(const d of done)if(Math.abs(d[0]-x)*k<(d[2]+w)/2+4&&Math.abs(d[1]-y)*k<(d[3]+h)/2+4)c+=500;
      if(!best||c<best[0])best=[c,x,y]}
    if(best){l.x=best[1];l.y=best[2];done.push([l.x,l.y,w,h])}}
  g.restore()}
addEventListener('resize',size);size();
// 从别的页面跳来：地图.html#人物=济公、#题材=爱情、#景区=北山景区、#故事=TM-01（条目编号或故事编号）
let jumped=false;
function jump(){let h='';try{h=decodeURIComponent(location.hash)}catch{}const [k,v]=h.slice(1).split('=');
  if(k==='线路'){const p=ROUTES.find(p=>p.name===v);if(p)pickWho(p)}
  else if(k==='人物'){const p=PEOPLE.find(p=>p.name===v);if(p)pickWho(p)}
  else if(k==='题材'){const p=THEMES.find(p=>p.name===v);if(p)pickWho(p)}
  else if(k==='景区'){const z=zones.find(z=>z.name===v);if(z)pick(z)}
  else if(k==='故事'){const e=[...ENTRY.values()].find(e=>e.t.id===v||e.t.ids?.includes(v));if(!e)return;const a=e.at.find(a=>a.t.at===v)||e.at[0];if(a.s.lon!=null)focusOn([a.s]);    FROM.name=tr(cameFrom());openStory(FROM.name&&!jumped?FROM:[a.s],a.s,a.t,v.startsWith('XH')?v:undefined);jumped=true;if(!$('#story').open)$('#story').showModal()}}
addEventListener('hashchange',jump);
// 切换语言后照原样打开：地图位置、景区或人物、开着的窗口
window.keepNow=()=>({V,sel:sel?.name,who:who?.name,by,q:zhOf(query),now:$('#story').open?{...NOW,spot:spotOf('#sc')}:null});
if(KEPT){const k=KEPT,n=k.now;if(k.sel)pick(zones.find(z=>z.name===k.sel));else if(k.who)pickWho(TABS[k.by][1].find(p=>p.name===k.who));else browse(k.by);
  stop();V=clamp({...k.V});drawBase();paint();query=EN?window.TITLES_EN[[...ENTRY.values()].find(e=>e.t.title===k.q)?.t.id]||tr(k.q):k.q;jumped=true;
  const S=x=>SITES.find(s=>s.name===x),back=p=>{if(!$('#story').open)$('#story').showModal();Promise.resolve(p).then(()=>settle('#sc',n.spot))};
  if(n?.d==='search')openSearch();else if(n?.d==='site')back(openSite(...n.all.map(S)));
  else if(n?.d==='story'&&n.from==='WAY'){const at=(n.way||[])[0]||0,has=who.list[at]?.tales.some(a=>a.t.id===n.t),i=has?at:Math.max(0,who.list.findIndex(o=>o.tales.some(a=>a.t.id===n.t))); // 中英文的站点可能不同
    WAY.i=i;WAY.j=Math.max(0,who.list[i].tales.findIndex(a=>a.t.id===n.t));const o=who.list[i],a=o.tales[WAY.j];back(openStory(WAY,o.s,a.t,a.id))}
  else if(n?.d==='story'){FROM.name=tr(cameFrom());const s=S(n.s),t=s.stories.find(t=>t.id===n.t);NOW={t:n.t,n:n.n};back(openStory({FOUND,WHO,FROM}[n.from]||n.all.map(S),s,t,n.n))}
}else{browse(0);jump()}
try{$('#hint').hidden=!!localStorage.getItem('看过故事')||$('#story').open}catch{$('#hint').hidden=$('#story').open}
// 切换语言时记住正在看的景区或人物；故事本来就在网址里
window.whereNow=()=>$('#story').open?'':sel?'景区='+sel.name:who?(who.route?'线路=':who.theme?'题材=':'人物=')+who.name:'';
document.fonts?.ready.then(()=>{labels.forEach(l=>{l.w=l.h=undefined});seat();place()});
