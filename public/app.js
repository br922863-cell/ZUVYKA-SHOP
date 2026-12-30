export const $=s=>document.querySelector(s);
export const esc=s=>String(s??"").replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
export async function api(path,body,pass){const r=await fetch("/api/"+path,{method:body?"POST":"GET",headers:pass?{"x-admin":pass}:{},body:body&&JSON.stringify(body)});const d=await r.json().catch(()=>({error:"Error del servidor"}));if(!r.ok)throw Error(d?.error||"Error del servidor");return d}
export async function catalog(){try{const c=await api("catalog");if(c)return c}catch{}return (await fetch("/catalog.json")).json()}
export function photo(file,max=1200){return new Promise((ok,no)=>{const i=new Image;i.onload=()=>{const k=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement("canvas");c.width=i.width*k;c.height=i.height*k;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);ok(c.toDataURL("image/jpeg",.82))};i.onerror=()=>no(Error("No se pudo leer la imagen"));i.src=URL.createObjectURL(file)})}
export function show(C,el){
 const featuredKeys=[["playera","playeras"],["sudadera","sudaderas"],["taza","tazas"],["espinillera","espinilleras"]];
 const products=C.productos,featured=featuredKeys.map(([k])=>products.find(p=>String(p.nombre).toLowerCase().includes(k))).filter(Boolean);
 function card(p){
 const sample=featuredKeys.find(([k])=>String(p.nombre).toLowerCase().includes(k))?.[1];
 const real=p.foto||p.variantes?.find(v=>v.foto)?.foto;
 const src=real||(sample?"/media/"+sample+".webp":"");
 return `<article class="product-card"><div class="product-photo">${src?`<img loading="lazy" src="${esc(src)}" alt="${esc(p.nombre)}${real?"":" (imagen de referencia)"}">`:'<span>Foto próximamente</span>'}${!real&&src?'<small>Imagen de referencia</small>':""}</div><div class="product-info"><b>${esc(p.nombre)}</b><span>${p.precio?"Q"+esc(p.precio):"Precio a consultar"}</span>${p.promo?`<em>${esc(p.promo)}</em>`:""}<a class="btn" href="/?p=${encodeURIComponent(p.nombre)}#personaliza">Personalizar</a></div></article>`;
 }
 const rest=products.filter(p=>!featured.includes(p)),cats=[...new Set(rest.map(p=>p.cat))];
 el.innerHTML=(C.aviso?`<p class="aviso">${esc(C.aviso)}</p>`:"")+(featured.length?`<div class="grid featured-grid">${featured.map(card).join("")}</div>`:"")+cats.map(c=>`<h3>${esc(c)}</h3><div class="grid">${rest.filter(p=>p.cat===c).map(card).join("")}</div>`).join("");
}
