// 中英文切换。每页 <head> 里最先载入；右上角按钮记住所选语言并重新载入当前页。
// 写法：L('中文','English') 取当前语言；tr('中文') 查词条（界面.js 手写，名称.js 由 工具/生成英文版.py 生成）。
// 网页里写死的中文不用标记，词条里有一样的文字就会自动换掉。网址加 ?lang=en 可直接打开英文版。
(()=>{const me=document.currentScript,root=document.documentElement;let l;
  try{const p=new URLSearchParams(location.search).get('lang');if(p==='en'||p==='zh')localStorage.setItem('语言',p);l=p||localStorage.getItem('语言')}catch{}
  const EN=window.EN=l==='en';root.lang=EN?'en':'zh-CN';
  window.L=(zh,en)=>EN?en:zh;window.UI_EN={};window.NAMES_EN={};
  window.tr=x=>EN?(UI_EN[x]??NAMES_EN[x]??x):x;window.pl=(n,one,many=one+'s')=>`${n} ${n===1?one:many}`;
  if(EN)for(const k of['ui','names','more'])if(me.dataset[k])document.write(`<script src="${me.dataset[k]}"><\/script>`);
  const strip=()=>document.querySelectorAll('[data-lang]').forEach(e=>{if(e.dataset.lang!==(EN?'en':'zh'))e.remove()});
  function page(){const b=document.querySelector('.lang');b.textContent=EN?'中文':'English';b.lang=EN?'zh-CN':'en';b.ariaLabel=EN?'切换到中文':'Switch to English';
    b.onclick=()=>{try{localStorage.setItem('语言',EN?'zh':'en')}catch{}const u=new URL(location);u.searchParams.delete('lang');const h=window.whereNow?.();if(h)u.hash=h;history.replaceState(null,'',u);location.reload()};
    strip();
    if(EN)document.querySelectorAll('[data-id]').forEach(e=>e.textContent=TITLES_EN[e.dataset.id]);
    if(EN){document.title=tr(document.title);const w=document.createTreeWalker(document.body,4,n=>n.parentElement.closest('script,[data-lang],[lang="zh-CN"]')?2:1);let n;
      while(n=w.nextNode()){const x=n.data.trim(),y=x&&tr(x);if(y&&y!==x)n.data=n.data.replace(x,()=>y)}
      for(const a of['aria-label','placeholder','alt'])document.querySelectorAll(`[${a}]`).forEach(e=>{const x=e.getAttribute(a),y=tr(x);if(y!==x)e.setAttribute(a,y)})}
    root.classList.add('ready');
    if(location.hash&&document.querySelector('[data-lang]'))try{document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView()}catch{}}
  document.addEventListener('DOMContentLoaded',page)})();
