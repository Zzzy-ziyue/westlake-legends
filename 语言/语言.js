// 中英文切换。每页 <head> 里最先载入；右上角按钮记住所选语言并重新载入当前页。
// 写法：L('中文','English') 取当前语言；tr('中文') 查词条（界面.js 手写，名称.js 由 工具/生成英文版.py 生成）。
// 网页里写死的中文不用标记，词条里有一样的文字就会自动换掉。网址加 ?lang=en 可直接打开英文版。
(()=>{const me=document.currentScript,root=document.documentElement;let l;
  try{const p=new URLSearchParams(location.search).get('lang');if(p==='en'||p==='zh')localStorage.setItem('语言',p);l=p||localStorage.getItem('语言')}catch{}
  const EN=window.EN=l==='en';root.lang=EN?'en':'zh-CN';
  // 切换语言后回到原处：KEPT 是切换前记下的内容，page 由各页自己的 keepNow() 提供
  let K=null;try{K=JSON.parse(sessionStorage.getItem('换语言'));sessionStorage.removeItem('换语言');if(K&&(K.path!==location.pathname||Date.now()-K.time>2e4))K=null}catch{K=null}
  window.KEPT=K?.page||null;
  // 检索词也跟着换：有对应译名的换成另一种语言，没有的照旧
  window.zhOf=x=>EN?[UI_EN,NAMES_EN,window.TITLES_EN||{}].flatMap(o=>Object.entries(o)).find(([,v])=>v.toLowerCase()===x.toLowerCase())?.[0]||x:x;
  const TAG='h1,h2,h3,p,li,dt,dd,tr,figure,blockquote,.card,img.ill',box=s=>s?document.querySelector(s):document.scrollingElement,
    parts=s=>{const r=s?box(s):document.querySelector('main:not([hidden])')||document.body,g=[r,...r.querySelectorAll('section,article')];return g.map(a=>[...a.querySelectorAll(TAG)].filter(e=>(e.parentElement.closest('section,article')||r)===a||(g.indexOf(e.parentElement.closest('section,article'))<0&&a===r)).filter(e=>e.getClientRects().length))},
    line=s=>(s?box(s).getBoundingClientRect().top:0)+90,into=(e,y)=>{const r=e.getBoundingClientRect();return(y-r.top)/Math.max(1,r.height)};
  window.spotOf=s=>{const b=box(s);if(!b||b.scrollTop<4)return null;const y=line(s),P=parts(s);let best=null;
    P.forEach((l,a)=>l.forEach((e,i)=>{if(getComputedStyle(e.parentElement).position==='sticky')return;const r=e.getBoundingClientRect(),d=r.top<=y&&r.bottom>y?0:r.bottom<=y?y-r.bottom:1e4+r.top-y;if(!best||d<=best.d)best={d,a,i,n:l.length,e}}));if(!best)return null;
    const l=P[best.a],heads=l.filter(e=>/^H/.test(e.tagName)),h=heads.findLastIndex(e=>e.getBoundingClientRect().top<=y),t0=(heads[h]||l[0]).getBoundingClientRect().top,t1=heads[h+1]?.getBoundingClientRect().top??l.at(-1).getBoundingClientRect().bottom;
    return{a:best.a,i:best.i,n:best.n,f:into(best.e,y),h,g:(y-t0)/Math.max(1,t1-t0)}};
  window.goSpot=(s,k)=>{const b=box(s);if(!b)return;if(!k){b.scrollTop=0;return}const l=parts(s)[k.a];if(!l?.length)return;const y=line(s);let at;
    if(l.length===k.n){const r=l[k.i].getBoundingClientRect();at=r.top+k.f*r.height}
    else{const heads=l.filter(e=>/^H/.test(e.tagName)),t0=(heads[k.h]||l[0]).getBoundingClientRect().top,t1=heads[k.h+1]?.getBoundingClientRect().top??l.at(-1).getBoundingClientRect().bottom;at=t0+k.g*(t1-t0)}
    b.scrollTo({top:b.scrollTop+at-y,behavior:'instant'})};
  // 图片和字体载入会让版面移动，所以多对几次；读者自己动了就停
  window.settle=(s,k)=>{let on=true;const off=()=>on=false,go=()=>on&&goSpot(s,k);for(const t of['wheel','touchstart','pointerdown','keydown'])addEventListener(t,off,{once:true,passive:true});go();requestAnimationFrame(go);document.fonts?.ready.then(go);if(document.readyState!=='complete')addEventListener('load',()=>{go();requestAnimationFrame(go)});setTimeout(()=>{go();off()},500)};
  if(K)history.scrollRestoration='manual';
  window.L=(zh,en)=>EN?en:zh;window.UI_EN={};window.NAMES_EN={};
  window.tr=x=>EN?(UI_EN[x]??NAMES_EN[x]??x):x;window.pl=(n,one,many=one+'s')=>`${n} ${n===1?one:many}`;
  if(EN)for(const k of['ui','names','more'])if(me.dataset[k])document.write(`<script src="${me.dataset[k]}"><\/script>`);
  const strip=()=>document.querySelectorAll('[data-lang]').forEach(e=>{if(e.dataset.lang!==(EN?'en':'zh'))e.remove()});
  // 返回：点正文里的链接去了别的页面，顶栏就出现“返回某某页”，回去时恢复原来的位置。点顶栏栏目算重新开始，不出现
  const here=p=>decodeURIComponent(p||location.pathname).replace(/index\.html$/,''),NAMES=[['/漫游/','3D 漫游'],['/地图瀑布流/','历代地图'],['/传说新生/','传说新生'],['地图.html','故事地图'],['故事.html','传说名录'],['说明.html','项目说明']],
    trail=t=>{try{if(t)sessionStorage.setItem('来路',JSON.stringify(t));return JSON.parse(sessionStorage.getItem('来路'))||[]}catch{return[]}},last=()=>{const t=trail();while(t.length&&t.at(-1).to!==here())t.pop();return t};
  window.cameFrom=()=>last().at(-1)?.name||'';
  window.goBack=()=>{const t=last(),f=t.pop();if(!f)return;trail(t);try{sessionStorage.setItem('换语言',JSON.stringify({path:new URL(f.href).pathname,time:Date.now(),spot:f.spot,page:f.page}))}catch{}location.href=f.href};
  document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!a||a.target||a.origin!==location.origin||here(a.pathname)===here()||e.ctrlKey||e.metaKey||e.shiftKey)return;
    if(a.closest('.sitebar')){try{sessionStorage.removeItem('来路')}catch{}return}
    const u=new URL(location);u.searchParams.delete('lang');const h=window.whereNow?.();if(h)u.hash=h;
    trail([...last(),{to:here(a.pathname),href:u.href,name:(NAMES.find(n=>here().includes(n[0]))||[,'首页'])[1],spot:spotOf(''),page:window.keepNow?.()||null}].slice(-8))});
  const backButton=()=>{document.querySelector('.return')?.remove();const n=cameFrom();if(!n)return;const b=document.createElement('button'),s=document.createElement('span');b.className='return';b.type='button';s.textContent=EN?' to '+tr(n):n;const w=document.createElement('i');w.textContent=EN?' Back':' 返回';b.append('←',w,s);b.ariaLabel=EN?'Back to '+tr(n):'返回'+n;b.onclick=goBack;document.querySelector('.sitebar>a').before(b)};
  addEventListener('pageshow',e=>{if(e.persisted)backButton()});
  function page(){const b=document.querySelector('.lang');b.textContent=EN?'中文':'English';b.lang=EN?'zh-CN':'en';b.ariaLabel=EN?'切换到中文':'Switch to English';
    b.onclick=()=>{try{localStorage.setItem('语言',EN?'zh':'en')}catch{}try{sessionStorage.setItem('换语言',JSON.stringify({path:location.pathname,time:Date.now(),spot:spotOf(''),page:window.keepNow?.()||null}))}catch{}const u=new URL(location);u.searchParams.delete('lang');const h=window.whereNow?.();if(h)u.hash=h;history.replaceState(null,'',u);location.reload()};
    strip();
    if(EN)document.querySelectorAll('[data-id]').forEach(e=>e.textContent=TITLES_EN[e.dataset.id]);
    if(EN){document.title=tr(document.title);const w=document.createTreeWalker(document.body,4,n=>n.parentElement.closest('script,[data-lang],[lang="zh-CN"]')?2:1);let n;
      while(n=w.nextNode()){const x=n.data.trim(),y=x&&tr(x);if(y&&y!==x)n.data=n.data.replace(x,()=>y)}
      for(const a of['aria-label','placeholder','alt'])document.querySelectorAll(`[${a}]`).forEach(e=>{const x=e.getAttribute(a),y=tr(x);if(y!==x)e.setAttribute(a,y)})}
    backButton();root.classList.add('ready');
    if(K){settle('',K.spot);setTimeout(()=>history.scrollRestoration='auto',900)}
    else if(location.hash&&document.querySelector('[data-lang]'))try{document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView()}catch{}}
  document.addEventListener('DOMContentLoaded',page)})();
