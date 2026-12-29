import {getStore} from "@netlify/blobs";
import {randomBytes,timingSafeEqual} from "node:crypto";
export const config={path:"/api/*"};
const J=(d,s=200)=>Response.json(d,{status:s,headers:{"cache-control":"no-store"}});
const txt=(v,n=200)=>String(v??"").trim().slice(0,n);
const tel=v=>{const d=txt(v).replace(/\D/g,"").replace(/^502/,"");return /^[2-7]\d{7}$/.test(d)?d:null};
const isAdmin=r=>{const a=Buffer.from(r.headers.get("x-admin")||""),b=Buffer.from(process.env.ADMIN_PASSWORD||"");return b.length>=8&&a.length===b.length&&timingSafeEqual(a,b)};
const img=s=>{const m=/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(s||"");return m&&m[1].length<2e6?Buffer.from(m[1],"base64"):null};
const id=()=>randomBytes(5).toString("hex");
export default async req=>{
 const db=getStore({name:"zuvyka",consistency:"strong"});
 const [a,b]=new URL(req.url).pathname.slice(5).split("/"), post=req.method==="POST", admin=isAdmin(req);
 let q={}; if(post){try{q=await req.json()}catch{return J({error:"Datos no válidos"},400)}}
 if(a==="catalog"&&!post) return J(await db.get("catalog",{type:"json"}));
 if(a==="img"){ if(!/^[po]-[a-f0-9]+$/.test(b)||(b[0]==="o"&&!admin)) return J({},404);
  const f=await db.get("img/"+b,{type:"arrayBuffer"}); return f?new Response(f,{headers:{"content-type":"image/jpeg"}}):J({},404) }
 if(a==="claim"&&post){
  const t=tel(q.tel), nombre=txt(q.nombre,60); if(!t||!nombre) return J({error:"Escribe tu nombre y un WhatsApp de 8 dígitos"},400);
  const prev=await db.get("tel/"+t,{type:"json"});
  if(prev) return J({error:"Este número ya reclamó su cupón. Escríbenos por WhatsApp si lo perdiste."},409);
  const code="ZVK-"+randomBytes(4).toString("hex").toUpperCase();
  const r=await db.setJSON("tel/"+t,{code},{onlyIfNew:true});
  if(!r.modified) return J({error:"Este número ya reclamó su cupón"},409);
  await db.setJSON("code/"+code,{code,nombre,tel:t,valor:45,creado:new Date().toISOString()});
  return J({code}) }
 if(a==="order"&&post){
  const t=tel(q.tel), nombre=txt(q.nombre,60), producto=txt(q.producto,80); if(!t||!nombre||!producto) return J({error:"Completa nombre, WhatsApp y producto"},400);
  const code=txt(q.code,20).toUpperCase();
  if(code&&(!/^ZVK-[A-F0-9]{8}$/.test(code)||!(await db.get("code/"+code))||await db.get("used/"+code))) return J({error:"Cupón no válido o ya usado"},400);
  const o={id:"ZP-"+id(),nombre,tel:t,producto,cantidad:Math.max(1,Math.min(999,parseInt(q.cantidad)||1)),nota:txt(q.nota,500),code,fecha:new Date().toISOString()};
  const f=img(q.imagen); if(f){o.img="o-"+id(); await db.set("img/"+o.img,f)}
  await db.setJSON("order/"+o.id,o);
  if(process.env.NTFY_TOPIC) await fetch("https://ntfy.sh/"+process.env.NTFY_TOPIC,{method:"POST",body:`Nuevo pedido ${o.id}: ${o.cantidad} x ${producto}`}).catch(()=>{});
  return J({id:o.id}) }
 if(!admin) return J({error:"Contraseña incorrecta"},401);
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
