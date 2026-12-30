// Idiomas. El juego se escribe en español; aquí se traduce cada texto justo antes de pintarse.
// # = número, % = otro texto (que también se traduce). Tabla en textos.txt, se une con hace_textos.py
(function(){
const LS=__LS__,T=__T__,NOM=__NOM__;
const lee=()=>{try{const g=localStorage.getItem('isla.idioma');if(g&&LS.includes(g))return g}catch{}
 const q=new URLSearchParams(location.search).get('lang');if(LS.includes(q))return q;
 for(const l of navigator.languages||[navigator.language]){const c=(l||'').toLowerCase().split('-')[0];if(LS.includes(c))return c}return'en'};
const L=lee(),i=LS.indexOf(L),M=new Map(),P=[];
const NUM=/\d+(?:[.,\u202f\u00a0’]\d{3})*/g,esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
if(i>0)for(const f of T){const a=f[0],b=f[i]||f[1];M.set(a,b);if(a.includes('%'))P.push([new RegExp('^'+esc(a).replace(/%/g,'(.+?)').replace(/#/g,'(\\d[\\d.,\\u202f\\u00a0]*)')+'$'),a,b])}
P.sort((x,y)=>y[1].replace(/[#%]/g,'').length-x[1].replace(/[#%]/g,'').length);
const falta=new Set();
function TR(s,n=0){if(i<=0||!s||!/[^\W\d_]/u.test(s))return s;const m=s.match(/^(\s*)([\s\S]*?)(\s*)$/),t=m[2].replace(/\s+/g,' ');let r=M.get(t);
 if(r==null){const ns=[];const k=t.replace(NUM,x=>(ns.push(x),'#'));r=M.get(k);if(r!=null){let j=0;r=r.replace(/#(\d)?/g,(_,d)=>d?ns[d-1]:ns[j++])}}
 if(r==null&&n<4)for(const[re,a,b]of P){const g=t.match(re);if(!g)continue;const tipos=a.match(/[#%]/g),tx=[],nu=[];tipos.forEach((c,q)=>c==='%'?tx.push(TR(g[q+1],n+1)):nu.push(g[q+1]));r=b.replace(/%(\d)?/g,(_,d)=>d?tx[d-1]:tx.shift()).replace(/#(\d)?/g,(_,d)=>d?nu[d-1]:nu.shift());break}
 if(r==null&&t.includes(', ')&&n<4){const p=t.split(', ').map(x=>TR(x,n+1));if(p.some((x,q)=>x!==t.split(', ')[q]))r=p.join(', ')}
 if(r==null){if(!/^Wobbly Turtle$/.test(t))falta.add(t.replace(NUM,'#'));return s}return m[1]+r+m[3]}
const hecho=new WeakMap(),nodo=n=>{const p=n.parentNode;if(!p||/^(STYLE|SCRIPT)$/.test(p.nodeName)||p.closest?.('[data-no]')||hecho.get(n)===n.data)return;const r=TR(n.data);if(r!==n.data)n.data=r;hecho.set(n,r)};
const AT=['aria-label','alt'],atr=e=>{for(const a of AT){const v=e.getAttribute?.(a);if(!v)continue;const h=hecho.get(e)||{};if(h[a]===v)continue;const r=TR(v);h[a]=r;hecho.set(e,h);if(r!==v)e.setAttribute(a,r)}};
const anda=e=>{if(e.nodeType===3)return nodo(e);if(e.nodeType!==1)return;atr(e);const w=document.createTreeWalker(e,5);while(w.nextNode())w.currentNode.nodeType===3?nodo(w.currentNode):atr(w.currentNode)};
document.documentElement.lang=L;
if(i>0){anda(document.body);new MutationObserver(l=>{for(const m of l)if(m.type==='childList')m.addedNodes.forEach(anda);else if(m.type==='attributes')atr(m.target);else nodo(m.target)}).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:AT})}
window.IDIOMA={L,LS,NOM,TR,falta,pon:l=>{try{localStorage.setItem('isla.idioma',l)}catch{}location.reload()}};
})();
