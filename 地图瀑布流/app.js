const $=s=>document.querySelector(s), MAPS=window.MAPS;
// 颜色取自规划范围图的图例；灵竺与吴山在原图例中就几乎同色
const COLOR={全域:'#8c8a84',环湖:'#57bacf',北山:'#e3dcc0',植物园:'#b4b4d0',灵竺:'#d0da5d',虎跑龙井:'#79d781',钱江:'#cddfc5',五云:'#f1bda8',凤凰山:'#aed36d',吴山:'#d0da5d'},ZONES=Object.keys(COLOR);
const dot=z=>{const i=el('i','z');i.style.setProperty('--c',COLOR[z]);return i};
const ERAS=['全部','南宋','清','民国','1949年后'];
if(EN){MAPS.forEach(m=>{const [t,s,n='']=MAPS_EN[m.id];Object.assign(m,{zh:m.title,title:t,source:s,note:n})})}
const zname=z=>EN?tr(z):z==='全域'?'景区全域':z+'景区';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const yearText=m=>EN?tr(m.year):m.year===m.era?m.era:/^\d{4}$/.test(m.year)?m.year+'年':/^\d{4}–/.test(m.year)?m.year+'年':m.year;
const SCOPE={title:'杭州西湖风景名胜区规划范围图（含九大景区分区）',year:'2026年公布',era:'',source:'杭州网，2026年8月4日',note:'红色虚线为风景区边界，橙色线为外围保护地带，即世界文化遗产缓冲区，黑色虚线为世界文化遗产区。',zones:ZONES.slice(1),pages:[{src:'img/scope.jpg',thumb:'img/scope.jpg'}]};
if(EN)Object.assign(SCOPE,SCOPE_EN);
let view=[],era='全部',zone='',list=MAPS,cols=0,cur=0,page=0,opener=null;

function zoneRow(m){const d=el('span','zs');m.zones.forEach(z=>{const s=el('span');s.append(dot(z),zname(z));d.append(s)});return d}
function card(m,i){
  const b=el('button','card');b.type='button';
  const im=el('span','im'),p=new Image(m.cover.w,m.cover.h);p.loading='lazy';p.decoding='async';p.src=m.cover.src;p.alt='';
  im.append(p);const tag=[m.cover.part?L('局部','Detail'):'',m.pages.length>1?L(m.pages.length+' 幅',m.pages.length+' images'):''].filter(Boolean).join(' · ');if(tag)im.append(el('em','',tag));
  const t=el('span','tx');t.append(el('strong','',m.title),el('small','',yearText(m)),zoneRow(m));
  b.append(im,t);b.onclick=()=>{opener=b;view=list;open(i)};return b}
const colCount=()=>innerWidth<1000?(innerWidth<700?2:3):innerWidth<1500?4:5;
function layout(){ // 每张卡片放进当前最短的一列
  cols=colCount();const C=Array.from({length:cols},()=>({e:el('div','col'),h:0}));
  list.forEach((m,i)=>{const c=C.reduce((a,b)=>b.h<a.h-.01?b:a);c.e.append(card(m,i));c.h+=m.cover.h/m.cover.w+.5});
  $('#wall').replaceChildren(...C.map(c=>c.e))}
function filter(){
  const ws=$('#q').value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const all=MAPS.filter(m=>(!zone||m.zones.includes(zone)||(zone!=='全域'&&m.zones.includes('全域')))&&
    ws.every(w=>[m.title,m.zh||'',yearText(m),m.era,tr(m.era),m.source,m.note,...m.zones.map(zname)].join(' ').toLowerCase().includes(w)));
  list=all.filter(m=>era==='全部'||m.era===era);
  document.querySelectorAll('#eras button').forEach(b=>{const v=b.dataset.v,n=v==='全部'?all.length:all.filter(m=>m.era===v).length;b.setAttribute('aria-pressed',v===era);b.lastChild.textContent=n;b.classList.toggle('none',!n)});
  document.querySelectorAll('#zones button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===zone));
  $('#count').textContent=L(`共 ${list.length} 种地图`,pl(list.length,'map'));$('#none').hidden=!!list.length;layout()}
// 朝代时间轴紧贴图片墙；往下翻过之后再换朝代，回到这一朝的第一张
ERAS.forEach(v=>{const b=el('button');b.append(el('span','',tr(v)),el('small'));b.dataset.v=v;b.onclick=()=>{era=v;filter();const y=$('#wall').getBoundingClientRect().top+scrollY-$('#eras').offsetHeight-12;if(scrollY>y)scrollTo({top:y,behavior:'instant'})};$('#eras').append(b)});
ZONES.forEach(v=>{const b=el('button');b.append(dot(v),tr(v));b.dataset.v=v;b.onclick=()=>{zone=zone===v?'':v;filter()};$('#zones').append(b)});
$('#q').oninput=filter;
$('#scopeMap').onclick=e=>{opener=e.currentTarget;view=[SCOPE];open(0)};
$('#clear').onclick=()=>{era='全部';zone='';$('#q').value='';filter()};
addEventListener('resize',()=>{if(colCount()!==cols)layout();if($('#box').open)fit()});
addEventListener('scroll',()=>{$('#top').hidden=scrollY<600},{passive:true});
$('#top').onclick=()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});

// 详情与缩放
const pic=$('#pic'),stage=$('#stage');let s=1,x=0,y=0,min=1,token=0;
const draw=()=>{pic.style.transform=`translate(${x}px,${y}px) scale(${s})`};
function clamp(){const W=stage.clientWidth,H=stage.clientHeight,w=pic.naturalWidth*s,h=pic.naturalHeight*s;
  x=w<=W?(W-w)/2:Math.min(0,Math.max(W-w,x));y=h<=H?(H-h)/2:Math.min(0,Math.max(H-h,y))}
function fit(){if(!pic.naturalWidth)return;min=Math.min(stage.clientWidth/pic.naturalWidth,stage.clientHeight/pic.naturalHeight);s=min;clamp();draw()}
function zoom(k,cx=stage.clientWidth/2,cy=stage.clientHeight/2){const n=Math.min(Math.max(min,2),Math.max(min,s*k));x=cx-(cx-x)*n/s;y=cy-(cy-y)*n/s;s=n;clamp();draw()}
function show(){const m=view[cur],p=m.pages[page],t=++token;pic.alt=m.title;
  const put=src=>{pic.src=src;return pic.decode().catch(()=>{})};
  $('#state').textContent=L('正在载入大图…','Loading…');put(p.thumb).then(()=>{if(t!==token)return;fit();
    const big=new Image();big.onload=()=>{if(t===token)put(p.src).then(()=>{if(t===token){fit();$('#state').textContent=''}})};
    big.onerror=()=>{if(t===token)$('#state').textContent=L('高清大图加载失败，当前仅显示缩略图','The large image did not load. This is the small one.')};big.src=p.src});
  document.querySelectorAll('#pages button').forEach((b,i)=>b.setAttribute('aria-pressed',i===page))}
function open(i){cur=i;page=0;const m=view[i];$('#bt').textContent=`${m.title} · ${yearText(m)}`;$('#src').textContent=L('来源：','Source: ')+m.source;if(m.link){const l=el('a','',L('查看著录','Catalogue record'));l.href=m.link;l.target='_blank';l.rel='noopener';$('#src').append('　',l)}if(m.evidence)$('#src').append(el('small','','依据：'+m.evidence));$('#note').textContent=m.note;$('#bz').replaceChildren(zoneRow(m));
  $('#pages').replaceChildren(...(m.pages.length>1?m.pages.map((p,k)=>{const b=el('button'),g=new Image();g.src=p.thumb;g.alt='';b.ariaLabel=L(`第 ${k+1} 幅`,`Image ${k+1}`);b.append(g);b.onclick=()=>{page=k;show()};return b}):[]));
  $('#prev').hidden=i===0;$('#next').hidden=i===view.length-1;if(!$('#box').open){$('#box').showModal();document.documentElement.style.overflow='hidden'}show()}
const step=d=>{const n=cur+d;if(n>=0&&n<view.length)open(n)};
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);$('#close').onclick=()=>$('#box').close();
$('#zi').onclick=()=>zoom(1.5);$('#zo').onclick=()=>zoom(1/1.5);$('#zf').onclick=fit;
$('#box').onclick=e=>{if(e.target===$('#box'))$('#box').close()};
$('#box').addEventListener('close',()=>{token++;document.documentElement.style.overflow='';opener?.focus({preventScroll:true})});
$('#box').addEventListener('keydown',e=>{if(e.key==='ArrowLeft')step(-1);else if(e.key==='ArrowRight')step(1);else if(e.key==='+'||e.key==='=')zoom(1.5);else if(e.key==='-')zoom(1/1.5)});
stage.addEventListener('wheel',e=>{e.preventDefault();const r=stage.getBoundingClientRect();zoom(Math.exp(-e.deltaY*.0025),e.clientX-r.left,e.clientY-r.top)},{passive:false});
stage.addEventListener('dblclick',e=>{if(e.target.closest('button'))return;const r=stage.getBoundingClientRect();s>min*1.05?fit():zoom(3,e.clientX-r.left,e.clientY-r.top)});
const pts=new Map();
stage.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;stage.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);stage.classList.add('drag')});
stage.addEventListener('pointermove',e=>{const o=pts.get(e.pointerId);if(!o)return;const q=[...pts.entries()].find(([k])=>k!==e.pointerId)?.[1];
  if(q){const r=stage.getBoundingClientRect();zoom(Math.hypot(e.clientX-q[0],e.clientY-q[1])/Math.max(1,Math.hypot(o[0]-q[0],o[1]-q[1])),(e.clientX+q[0])/2-r.left,(e.clientY+q[1])/2-r.top)}
  else{x+=e.clientX-o[0];y+=e.clientY-o[1];clamp();draw()}
  pts.set(e.pointerId,[e.clientX,e.clientY])});
for(const t of ['pointerup','pointercancel'])stage.addEventListener(t,e=>{pts.delete(e.pointerId);if(!pts.size)stage.classList.remove('drag')});
const z0=decodeURIComponent(location.hash.slice(1));if(ZONES.includes(z0))zone=z0;
// 切换语言后照原样：筛选、检索词、正在看的大图
window.keepNow=()=>({era,zone,q:zhOf($('#q').value.trim()),box:$('#box').open?{id:view[cur].id||'',page}:null});
if(KEPT){({era,zone}=KEPT);$('#q').value=KEPT.q}
filter();
if(KEPT?.box){const b=KEPT.box;if(!b.id){view=[SCOPE];open(0)}else{view=list.some(m=>m.id===b.id)?list:MAPS;open(view.findIndex(m=>m.id===b.id));if(b.page){page=b.page;show()}}}
