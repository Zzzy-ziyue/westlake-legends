// 故事列表：条目取自 主页/故事点.js，人物取自 主页/人物.js
const $=s=>document.querySelector(s),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const ENTRY=new Map();SITES.forEach(s=>s.stories.forEach(t=>{const e=ENTRY.get(t.id)||{t,at:[]};e.at.push(s);ENTRY.set(t.id,e)}));
const ZONES=['环湖景区','吴山景区','凤凰山景区','灵竺景区','北山景区','虎跑龙井景区','钱江景区','五云景区','植物园景区'];
const rows=[...ENTRY.values()].map(e=>{const ids=e.t.ids||[e.t.id],who=PEOPLE.filter(p=>p.ids.some(i=>ids.includes(i)));return{...e,zones:[...new Set(e.at.map(s=>s.zone))],
  key:[e.t.title,...e.at.flatMap(s=>[s.name,s.zone]),...who.flatMap(p=>[p.name,p.note||'']),...(EN?[TITLES_EN[e.t.id],...e.at.flatMap(s=>[tr(s.name),tr(s.zone)]),...who.flatMap(p=>[tr(p.name),tr(p.note||'')])]:[])].join(' ').toLowerCase()}});
let zone='',q='';
function card(r){const li=el('li'),a=el('a'),i=el('img'),b=el('div');a.href='地图.html#故事='+r.t.id;i.loading='lazy';i.alt='';i.width=160;i.height=120;
  if(EN?PICS_IN_EN.includes(r.t.id):r.t.pic)i.src=`主页/故事插画/小图/${r.t.id}-1.webp`;else{i.src=`主页/插图/${r.at[0].art[0]}.webp?v=${r.at[0].art[3]}`;i.className='icon'}
  b.append(el('b','',EN?TITLES_EN[r.t.id]:r.t.title),el('span','',r.at.map(s=>tr(s.name)).join(L('、',', '))));if(r.t.ids&&!EN)b.append(el('small','',`${r.t.ids.length} 篇说法不同的故事`));a.append(i,b);li.append(a);return li}
function draw(){const ws=q.toLowerCase().split(/\s+/).filter(Boolean),hit=rows.filter(r=>(!zone||r.zones.includes(zone))&&ws.every(w=>r.key.includes(w)));
  [...$('#z').children].forEach(b=>b.ariaPressed=b.value===zone);$('#n').replaceChildren(hit.length?L(`${hit.length} 个条目`,pl(hit.length,'legend')):L('暂无匹配条目，可','Nothing matches. '));
  if(!hit.length){const a=el('a','',L('前往地图页进行全文检索','Search the full text on the map page'));a.href='地图.html';$('#n').append(a,L('。',''))}
  $('#all').replaceChildren(...ZONES.filter(z=>!zone||z===zone).map(z=>{const l=hit.filter(r=>zone?r.zones.includes(z):r.zones[0]===z);if(!l.length)return'';const s=el('section'),ul=el('ul');ul.append(...l.map(card));s.append(el('h2','',tr(z)),ul);return s}));
  const p=new URLSearchParams();if(zone)p.set('景区',zone);if(q)p.set('找',q);history.replaceState(null,'',location.pathname+(p.size?'?'+p:''))}
['',...ZONES].forEach(z=>{const b=el('button','',tr(z.replace('景区','')||'全部'));b.value=z;b.onclick=()=>{zone=z;draw()};$('#z').append(b)});
$('#q').oninput=e=>{q=e.target.value.trim();if(!e.isComposing)draw()};$('#q').addEventListener('compositionend',e=>{q=e.target.value.trim();draw()});
{const p=new URLSearchParams(location.search);if(ZONES.includes(p.get('景区')))zone=p.get('景区');$('#q').value=q=KEPT?.q??p.get('找')??''}
window.keepNow=()=>({q:zhOf(q)});
draw();
