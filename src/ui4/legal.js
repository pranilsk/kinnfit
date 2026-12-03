// KinnFit 4.0 in-app legal viewer (F14-04). Fetches terms.html / privacy.html / guidelines.html (same origin, cached by the
// service worker so it works offline) and shows the main text inside the app, so people don't leave the app shell (F1-G12).
// The fetched page is parsed with DOMParser and rebuilt from a short allow-list of tags: no scripts, styles, inline handlers or foreign links.
export const DOCS={terms:['terms.html','Terms of Use'],privacy:['privacy.html','Privacy Policy'],guidelines:['guidelines.html','Community guidelines']};
const OK_TAGS=new Set(['H1','H2','H3','H4','P','UL','OL','LI','B','STRONG','I','EM','A','BR','TABLE','THEAD','TBODY','TR','TH','TD','SPAN','DIV','SECTION']);
function clean(node,doc,cfg){
  if(node.nodeType===3) return doc.createTextNode(node.nodeValue);
  if(node.nodeType!==1) return null;
  if(!OK_TAGS.has(node.tagName)){
    // Unknown tags (script, style, iframe, img...) are dropped, but their plain text is not.
    if(/^(SCRIPT|STYLE|LINK|IFRAME|OBJECT|EMBED|IMG|SVG|FORM|INPUT|BUTTON)$/.test(node.tagName)) return null;
  }
  const tag=OK_TAGS.has(node.tagName)?node.tagName.toLowerCase():'span';
  const out=doc.createElement(tag);
  if(tag==='a'){
    const h=node.getAttribute('href')||'', dc=node.getAttribute('data-c');
    if(dc==='contactEmail'&&cfg&&cfg.contactEmail){out.setAttribute('href','mailto:'+cfg.contactEmail);}
    else if(/^(terms|privacy|guidelines)\.html(#.*)?$/.test(h)){out.setAttribute('href',h);out.setAttribute('data-act','k4');out.setAttribute('data-k4','legal');out.setAttribute('data-doc',h.replace(/\.html.*/,''));}
    else if(/^(https:\/\/|mailto:)/.test(h)){out.setAttribute('href',h);out.setAttribute('target','_blank');out.setAttribute('rel','noopener');}
  }
  if(node.id&&/^[A-Za-z0-9_-]+$/.test(node.id)) out.id='lg-'+node.id;
  if(node.hasAttribute('data-c')&&cfg&&cfg[node.getAttribute('data-c')]&&tag==='span'){out.textContent=String(cfg[node.getAttribute('data-c')]);return out;}
  node.childNodes.forEach(c=>{const k=clean(c,doc,cfg);if(k)out.appendChild(k);});
  return out;
}
// Returns {title, html}. html is a serialised, sanitised string safe to put in innerHTML.
export async function loadLegal(key,cfg,fetchFn){
  const d=DOCS[key]; if(!d) throw new Error('unknown');
  const r=await (fetchFn||fetch)(d[0],{credentials:'same-origin'}); if(!r.ok) throw new Error('http '+r.status);
  const src=new DOMParser().parseFromString(await r.text(),'text/html');
  const main=src.querySelector('main')||src.body, doc=document.implementation.createHTMLDocument('');
  const wrap=doc.createElement('div');
  main.childNodes.forEach(c=>{
    if(c.nodeType===1&&c.tagName==='A'&&c.classList.contains('wm')) return; // the page's own wordmark link
    if(c.nodeType===1&&c.tagName==='H1') return; // the page header already shows the title
    const k=clean(c,doc,cfg); if(k) wrap.appendChild(k);
  });
  return {title:d[1],file:d[0],html:wrap.innerHTML};
}
