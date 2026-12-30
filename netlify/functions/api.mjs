import {getStore} from "@netlify/blobs";
import {randomBytes,timingSafeEqual} from "node:crypto";
export const config={path:"/api/*"};
const J=(d,s=200)=>Response.json(d,{status:s,headers:{"cache-control":"no-store"}});
const txt=(v,n=200)=>String(v??"").trim().slice(0,n);
const tel=v=>{const raw=txt(v).replace(/\D/g,""),d=raw.length===11&&raw.startsWith("502")?raw.slice(3):raw;return /^[2-7]\d{7}$/.test(d)?d:null};
const isAdmin=r=>{const a=Buffer.from(r.headers.get("x-admin")||""),b=Buffer.from(process.env.ADMIN_PASSWORD||"");return b.length>=8&&a.length===b.length&&timingSafeEqual(a,b)};
const img=s=>{const m=/^data:image\/(jpeg|png);base64,([A-Za-z0-9+/=]+)$/.exec(s||"");if(!m||m[2].length>2e6)return null;const f=Buffer.from(m[2],"base64");return (f[0]===255&&f[1]===216)||(f[0]===137&&f[1]===80&&f[2]===78&&f[3]===71)?f:null};
const id=()=>randomBytes(12).toString("hex");
const findOrder=async(db,q)=>{const k=txt(q.id,80).toLowerCase().replace(/^zp-/,"ZP-");if(!/^ZP-[a-f0-9]+$/.test(k))return null;const o=await db.get("order/"+k,{type:"json"});return o&&tel(q.tel)&&o.tel===tel(q.tel)?o:null};
const all=async(db,p)=>Promise.all((await db.list({prefix:p})).blobs.map(x=>db.get(x.key,{type:"json"})));
const ESTADOS=["Recibido","Confirmado","En producción","Enviado","Entregado","Cancelado"];
function estimate(p,v,q,t,r){const raw=v?.precio||p?.precio;if(raw==null||String(raw).trim()===""||!Number.isFinite(Number(raw)))return null;let n=Number(raw);const rules=String(p.tallaExtra||"").split(",").map(x=>x.split(":"));n+=Number(rules.find(x=>x[0]?.trim()===t)?.[1])||0;if(r==="si"){if(p.pedreriaExtra==null||String(p.pedreriaExtra).trim()==="")return null;n+=Number(p.pedreriaExtra)||0}if(Number(p.mayoreoMin)>0&&q>=Number(p.mayoreoMin)&&String(p.mayoreoPrecio??"").trim()!=="")n=Number(p.mayoreoPrecio)+(n-Number(raw));return Math.max(0,n)*q}
export default async req=>{
 const db=getStore({name:"zuvyka",consistency:"strong"});
 const [a,b]=new URL(req.url).pathname.slice(5).split("/"), post=req.method==="POST", admin=isAdmin(req);
 let q={}; if(post){try{q=await req.json()}catch{return J({error:"Datos no válidos"},400)}}
 if(a==="marketing"&&!post){const m=await db.get("marketing",{type:"json"})||{};return J({promo:m.promo||"",end:m.end||"",wheel:!!m.wheel,points:!!m.points,referral:!!m.referral,minimo:Number(m.minimo)||0,prizes:m.wheel?m.prizes||[]:[]})}
 if(a==="reviews"&&!post){return J((await all(db,"review/")).filter(x=>x.approved).map(x=>({id:x.id,name:x.name,stars:x.stars,text:x.text,photo:!!x.photo,product:x.product})))}
 if(a==="reviewimg"&&!post){if(!/^ZP-[a-f0-9]+$/.test(b))return J({},404);const x=await db.get("review/"+b,{type:"json"});if(!x?.approved||!x.photo)return J({},404);const f=await db.get("img/"+x.photo,{type:"arrayBuffer"});return f?new Response(f,{headers:{"content-type":new Uint8Array(f)[0]===137?"image/png":"image/jpeg","cache-control":"no-store","x-content-type-options":"nosniff"}}):J({},404)}
 if(a==="review"&&post){const o=await findOrder(db,q);if(!o||o.estado!=="Entregado")return J({error:"Se requiere un pedido entregado y su WhatsApp"},403);const r={id:o.id,product:o.producto,name:txt(q.name,30)||"Cliente",stars:Math.min(5,Math.max(1,parseInt(q.stars)||5)),text:txt(q.text,400),approved:false,fecha:new Date().toISOString()};if(!r.text)return J({error:"Escribe tu opinión"},400);if(await db.get("review/"+o.id))return J({error:"Este pedido ya tiene una reseña"},409);if(q.photo){const f=img(q.photo);if(!f)return J({error:"Foto no válida"},400);r.photo="o-"+id();await db.set("img/"+r.photo,f)}const x=await db.setJSON("review/"+o.id,r,{onlyIfNew:true});return x.modified?J({ok:true}):J({error:"Este pedido ya tiene una reseña"},409)}
 if(a==="loyalty"&&post){const o=await findOrder(db,q),m=await db.get("marketing",{type:"json"})||{};if(!o||o.estado!=="Entregado")return J({error:"Se requiere un pedido entregado y su WhatsApp"},403);const delivered=(await all(db,"order/")).filter(x=>x.tel===o.tel&&x.estado==="Entregado");return J({points:m.points?new Set(delivered.map(x=>x.batch||x.id)).size*10:0,enabled:!!m.points})}
 if(a==="spin"&&post){const o=await findOrder(db,q),m=await db.get("marketing",{type:"json"})||{};if(!m.wheel||!Array.isArray(m.prizes)||!m.prizes.length)return J({error:"No hay una promoción activa"},400);if(!o||o.estado!=="Entregado")return J({error:"Se requiere un pedido entregado"},403);const key="spin/"+(o.batch&&/^[a-f0-9-]{36}$/.test(o.batch)?o.batch:o.id),prev=await db.get(key,{type:"json"});if(prev)return J(prev);const valor=m.prizes[randomBytes(4).readUInt32LE(0)%m.prizes.length],code="ZVK-"+randomBytes(4).toString("hex").toUpperCase(),r={code,valor};const claim=await db.setJSON(key,r,{onlyIfNew:true});if(!claim.modified)return J(await db.get(key,{type:"json"}));await db.setJSON("code/"+code,{code,nombre:o.nombre,tel:o.tel,valor,creado:new Date().toISOString(),minimo:m.minimo||0});return J(r)}
 if(a==="catalog"&&!post) return J(await db.get("catalog",{type:"json"}));
 if(a==="img"){ if(!/^[po]-[a-f0-9]+$/.test(b)||(b[0]==="o"&&!admin)) return J({},404);
  const f=await db.get("img/"+b,{type:"arrayBuffer"}); return f?new Response(f,{headers:{"content-type":new Uint8Array(f)[0]===137?"image/png":"image/jpeg","cache-control":b[0]==="o"?"no-store":"public, max-age=86400","x-content-type-options":"nosniff"}}):J({},404) }
 if(a==="claim"&&post){
  const t=tel(q.tel), nombre=txt(q.nombre,60); if(!t||!nombre) return J({error:"Escribe tu nombre y un WhatsApp de 8 dígitos"},400);
  const prev=await db.get("tel/"+t,{type:"json"});
  if(prev) return J({error:"Este número ya reclamó su cupón. Escríbenos por WhatsApp si lo perdiste."},409);
  const code="ZVK-"+randomBytes(4).toString("hex").toUpperCase();
  const r=await db.setJSON("tel/"+t,{code},{onlyIfNew:true});
  if(!r.modified) return J({error:"Este número ya reclamó su cupón"},409);
  await db.setJSON("code/"+code,{code,nombre,tel:t,valor:45,creado:new Date().toISOString()});
  return J({code}) }
 if(a==="tracking"&&post){const k=txt(q.id,80).toUpperCase();if(!/^ZP-[A-F0-9]+$/.test(k))return J({error:"Pedido no encontrado"},404);const o=await db.get("order/"+k.toLowerCase().replace(/^zp-/,"ZP-"),{type:"json"});if(!o||!tel(q.tel)||o.tel!==tel(q.tel))return J({error:"Pedido no encontrado"},404);return J({id:o.id,estado:o.estado||"Recibido",guia:o.guia||"",transportista:o.transportista||""})}
 if(a==="order"&&post){
  const t=tel(q.tel), nombre=txt(q.nombre,60), producto=txt(q.producto,80); if(!t||!nombre||!producto) return J({error:"Completa nombre, WhatsApp y producto"},400);
  const code=txt(q.code,20).toUpperCase();
  if(code){const coupon=/^ZVK-[A-F0-9]{8}$/.test(code)?await db.get("code/"+code,{type:"json"}):null;if(!coupon||coupon.tel!==t||await db.get("used/"+code))return J({error:"Cupón no válido, utilizado o de otro número"},400)}
  const o={id:"ZP-"+id(),nombre,tel:t,producto,cantidad:Math.max(1,Math.min(999,parseInt(q.cantidad)||1)),nota:txt(q.nota,500),color:txt(q.color,50),talla:txt(q.talla,30),code,fecha:new Date().toISOString()};
  const C=await db.get("catalog",{type:"json"}),p=C?.productos?.find(x=>x.nombre===producto);if(C&&!p)return J({error:"Producto no disponible"},400);if(p?.active===false)return J({error:"Producto no disponible"},400);
  if(p?.stock!==undefined&&p.stock!==""&&o.cantidad>Number(p.stock))return J({error:"Cantidad superior al inventario disponible"},400);
  if(p&&o.color&&!p.variantes?.some(v=>v.color===o.color))return J({error:"Color no disponible"},400);
  o.acabado=q.acabado==="si"?"Con pedrería":q.acabado==="no"?"Sin pedrería":"";o.estado="Recibido";o.batch=txt(q.batch,60);o.total=p?estimate(p,p.variantes?.find(v=>v.color===o.color),o.cantidad,o.talla,q.acabado):null;
  if(code&&Math.max(Number(C?.minimo)||0,Number((await db.get("code/"+code,{type:"json"}))?.minimo)||0)>0&&o.total!==null&&o.total<Math.max(Number(C?.minimo)||0,Number((await db.get("code/"+code,{type:"json"}))?.minimo)||0))return J({error:"El artículo con cupón no alcanza el mínimo de compra"},400);
  if(Array.isArray(q.disenos)){if(q.disenos.length>4)return J({error:"Demasiadas vistas"},400);o.disenos=[];for(const d of q.disenos){if(!["front","back","left","right"].includes(d.lado))return J({error:"Vista inválida"},400);const z={lado:d.lado,texto:txt(d.texto,60),font:txt(d.font,30),ink:txt(d.ink,20),x:Number(d.x)||0,y:Number(d.y)||0,w:Number(d.w)||0,angle:Number(d.angle)||0};for(const k of ["imagen","original","vista"]){if(!d[k])continue;const f=img(d[k]);if(!f)return J({error:"Imagen no válida o demasiado grande"},400);z[k]="o-"+id();await db.set("img/"+z[k],f)}o.disenos.push(z)}}
  const entries=[["imagen","img"],["imagenTrasera","imgBack"],["previewFront","previewFront"],["previewBack","previewBack"]]; for(const [field,key] of entries){if(!q[field])continue;const f=img(q[field]);if(!f)return J({error:"Imagen no válida o demasiado grande"},400);o[key]="o-"+id();await db.set("img/"+o[key],f)}
  await db.setJSON("order/"+o.id,o);
  if(process.env.NTFY_TOPIC) await fetch("https://ntfy.sh/"+process.env.NTFY_TOPIC,{method:"POST",body:`Nuevo pedido ${o.id}: ${o.cantidad} x ${producto}`}).catch(()=>{});
  return J({id:o.id}) }
 if(!admin) return J({error:"Contraseña incorrecta"},401);
 if(a==="marketing-save"&&post){const values=String(q.prizes||"").split(",").map(Number).filter(x=>Number.isFinite(x)&&x>0&&x<=500).slice(0,10);const m={promo:txt(q.promo,200),end:txt(q.end,40),wheel:!!q.wheel&&values.length>0,points:!!q.points,referral:!!q.referral,prizes:values,minimo:Math.max(0,Number(q.minimo)||0)};await db.setJSON("marketing",m);return J({ok:true})}
 if(a==="reviews-admin"){return J(await all(db,"review/"))}
 if(a==="review-approve"&&post){if(!/^ZP-[a-f0-9]+$/.test(q.id))return J({error:"ID inválido"},400);const r=await db.get("review/"+q.id,{type:"json"});if(!r)return J({error:"No existe"},404);r.approved=!!q.approved;await db.setJSON("review/"+q.id,r);return J({ok:true})}
 if(a==="order-meta"&&post){if(!/^ZP-[a-f0-9]+$/.test(q.id))return J({error:"ID inválido"},400);const o=await db.get("order/"+q.id,{type:"json"});if(!o)return J({error:"No existe"},404);o.guia=txt(q.guia,80);o.transportista=txt(q.transportista,50);for(const k of ["pagado","costo"]){if(q[k]===""||q[k]==null){o[k]=null;continue}const n=Number(q[k]);if(!Number.isFinite(n)||n<0||n>1e8)return J({error:"Importe inválido"},400);o[k]=Math.round(n*100)/100}await db.setJSON("order/"+q.id,o);return J({ok:true})}
 if(a==="manual-coupon"&&post){const t=tel(q.tel),nombre=txt(q.nombre,60),valor=Number(q.valor);if(!t||!nombre||!Number.isFinite(valor)||valor<=0||valor>5000)return J({error:"Completa nombre, teléfono y monto válido"},400);const code="ZVK-"+randomBytes(4).toString("hex").toUpperCase();await db.setJSON("code/"+code,{code,nombre,tel:t,valor,creado:new Date().toISOString(),tipo:txt(q.tipo,40)});return J({code})}
 if(a==="status"&&post){const k=txt(q.id,80);if(!/^ZP-[a-f0-9]+$/.test(k)||!ESTADOS.includes(q.estado))return J({error:"Estado inválido"},400);const o=await db.get("order/"+k,{type:"json"});if(!o)return J({error:"Pedido no encontrado"},404);o.estado=q.estado;await db.setJSON("order/"+k,o);return J({ok:true})}
 if(a==="admin"){
  const list=async p=>Promise.all((await db.list({prefix:p})).blobs.map(x=>db.get(x.key,{type:"json"})));
  const cupones=await Promise.all((await list("code/")).map(async c=>({...c,usado:await db.get("used/"+c.code)})));
  return J({pedidos:(await list("order/")).sort((x,y)=>y.fecha.localeCompare(x.fecha)),cupones}) }
 if(a==="redeem"&&post){
  const code=txt(q.code,20).toUpperCase(); if(!/^ZVK-[A-F0-9]{8}$/.test(code)||!(await db.get("code/"+code))) return J({error:"Ese código no existe"},404);
  const r=await db.set("used/"+code,new Date().toISOString(),{onlyIfNew:true});
  return r.modified?J({ok:true}):J({error:"Este cupón YA fue usado"},409) }
 if(a==="save"&&post&&Array.isArray(q.productos)){ await db.setJSON("catalog",q); return J({ok:true}) }
 if(a==="photo"&&post){ const f=img(q.imagen); if(!f) return J({error:"Imagen no válida"},400); const k="p-"+id(); await db.set("img/"+k,f); return J({url:"/api/img/"+k}) }
 return J({error:"No encontrado"},404);
};
