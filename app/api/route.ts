import { env } from 'cloudflare:workers'
import { getChatGPTUser } from '../chatgpt-auth'
export const dynamic='force-dynamic'
const ownerHash=env.GT_OWNER_SHA256
const kinds=['note','listen','read','exercise','post','frog','emotion','income']
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private,no-store'}})
const fail=(status=400)=>reply({error:true},status)
const month=()=>new Date(Date.now()+25200000).toISOString().slice(0,7)
const now=()=>new Date().toISOString()
export async function POST(req:Request){
 if(req.headers.get('x-gt')!=='1'||req.headers.get('content-type')!=='application/json'||(req.headers.get('sec-fetch-site')&&req.headers.get('sec-fetch-site')!=='same-origin'))return fail(403)
 const user=await getChatGPTUser()
 if(!user)return fail(401)
 const uid=user.userId,email=user.email
 const db=env.DB!
 const query=(sql:string,...args:any[])=>args.length?db.prepare(sql).bind(...args):db.prepare(sql)
 const body=await req.json() as any
 if(!body||typeof body.action!=='string')return fail()
 const {action}=body
 if(action!=='session'&&body.identity!==uid)return fail(403)
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(email.trim().toLowerCase()))),n=>n.toString(16).padStart(2,'0')).join('')
 let admin=false
 if(hash===ownerHash){
  await query('INSERT OR IGNORE INTO owner(slot,uid) VALUES(1,?)',uid).run()
  admin=!!await query('SELECT slot FROM owner WHERE slot=1 AND uid=?',uid).first()
  if(admin)await query("INSERT OR IGNORE INTO members(uid,email,nickname,ref,status,joined,changed) VALUES(?,?,'ผู้ดูแล','','active',?,?)",uid,email,now(),now()).run()
 }
 const member=await query('SELECT status,nickname,share,revision FROM members WHERE uid=?',uid).first<any>()
 if(action==='session'){
  const status=member?.status||'new'
  const journal=status==='active'?await query("SELECT journal,revision FROM members WHERE uid=? AND status='active'",uid).first<any>():null
  return reply({identity:uid,email,status,admin,nickname:member?.nickname,share:JSON.parse(member?.share||'[]'),revision:journal?.revision,data:journal?.journal?JSON.parse(journal.journal):null})
 }
 if(action==='apply'&&!member){
  const {nickname,ref}=body
  if(typeof nickname!=='string'||!nickname.trim()||nickname.length>50||typeof ref!=='string'||ref.length>80)return fail()
  await query("INSERT OR IGNORE INTO members(uid,email,nickname,ref,status,joined,changed) VALUES(?,?,?,?,'pending',?,?)",uid,email,nickname.trim(),ref.trim(),now(),now()).run()
  return reply({ok:true})
 }
 if(member?.status!=='active')return fail(403)
 const today=new Date(Date.now()+25200000).toISOString().slice(0,10)
 if(action==='feed'){
  const date=body.date||today
  if(typeof date!=='string'||!/^\d{4}-\d\d-\d\d$/.test(date)||date>today)return fail()
  const rows=await query(`SELECT r.id,m.nickname,r.updated,r.stats,r.author=? AS mine,
    (SELECT count(*) FROM cheers c JOIN members a ON a.uid=c.actor WHERE c.report=r.id AND a.status='active') AS hearts,
    EXISTS(SELECT 1 FROM cheers WHERE report=r.id AND actor=?) AS liked
    FROM reports r JOIN members m ON r.author=m.uid
    WHERE r.day=? AND m.status='active' ORDER BY mine DESC,r.updated DESC`,uid,uid,date).all<any>()
  return reply({today,date,rows:rows.results.map(r=>({...r,stats:JSON.parse(r.stats)}))})
 }
 if(action==='publish'){
  const chosen=body.chosen
  if(!Array.isArray(chosen)||!chosen.length||chosen.length>7||chosen.some(k=>!kinds.slice(0,7).includes(k)))return fail()
  const src=await query("SELECT journal,revision FROM members WHERE uid=? AND status='active'",uid).first<any>()
  if(body.date!==today||!src?.journal||src.revision!==body.revision)return fail(409)
  const stats:Record<string,number>={}
  for(const item of JSON.parse(src.journal).items){
   if(chosen.includes(item.type))for(const l of item.log)if(l.d===today)stats[item.type]=(stats[item.type]||0)+l.n
  }
  if(chosen.some(k=>!Number.isSafeInteger(stats[k])||stats[k]<=0))return fail()
  const result=await query(`INSERT INTO reports(id,author,day,stats,updated)
    SELECT ?,uid,?,?,? FROM members WHERE uid=? AND status='active' AND revision=?
    ON CONFLICT(author,day) DO UPDATE SET stats=excluded.stats,updated=excluded.updated`,crypto.randomUUID(),today,JSON.stringify(stats),now(),uid,src.revision).run()
  return result.meta.changes?reply({ok:true}):fail(409)
 }
 if(action==='withdraw'&&typeof body.id==='string'){
  const r=await query('DELETE FROM reports WHERE id=? AND (author=? OR ?=1)',body.id,uid,admin?1:0).run()
  return r.meta.changes?reply({ok:true}):fail(403)
 }
 if(action==='cheer'&&typeof body.id==='string'&&typeof body.like==='boolean'){
  if(body.like)await query(`INSERT OR IGNORE INTO cheers(report,actor) SELECT r.id,? FROM reports r JOIN members m ON m.uid=r.author WHERE r.id=? AND r.author<>? AND m.status='active'`,uid,body.id,uid).run()
  else await query('DELETE FROM cheers WHERE report=? AND actor=?',body.id,uid).run()
  return reply({ok:true})
 }
 if(action==='list'&&admin){
  const rows=await query('SELECT uid,email,nickname,ref,status,joined,changed,share,totals FROM members WHERE uid<>? ORDER BY joined DESC',uid).all<any>()
  return reply({members:rows.results.map(({share,totals,...r})=>{
   const t=JSON.parse(totals)
   return {...r,stats:r.status==='active'?JSON.parse(share).map((k:string)=>[k,t.month===month()?t[k]||0:0]):[]}
  })})
 }
 if(action==='manage'&&admin&&typeof body.target==='string'&&body.target!==uid){
  const {from,to,target}=body
  if(!['pending:active','pending:rejected','active:suspended','suspended:active','rejected:active'].includes(from+':'+to))return fail()
  const r=await query("UPDATE members SET status=?,changed=?,share='[]' WHERE uid=? AND status=? AND uid NOT IN (SELECT uid FROM owner)",to,now(),target,from).run()
  return r.meta.changes?reply({ok:true}):fail(409)
 }
 if(action==='share'){
  if(!Array.isArray(body.share)||body.share.length>8||!body.share.every((k:string)=>kinds.includes(k)))return fail()
  const r=await query("UPDATE members SET share=? WHERE uid=? AND status='active'",JSON.stringify([...new Set(body.share)]),uid).run()
  return r.meta.changes?reply({ok:true}):fail(403)
 }
 if(action==='save'){
  const d=body.data
  if(!Number.isInteger(body.revision)||!Array.isArray(d?.items)||!Array.isArray(d.goals)||![6,16].includes(d.goals.length)||!d.goals.every((n:number)=>Number.isSafeInteger(n)&&n>=0))return fail()
  const raw=JSON.stringify(d)
  if(new TextEncoder().encode(raw).length>1700000)return fail(413)
  const totals:any={month:month()}
  for(const item of d.items){
   if(!kinds.includes(item?.type)||typeof item.id!=='string'||!/^[a-f0-9-]{36}$/.test(item.id)||!Array.isArray(item.log))return fail()
   for(const l of item.log){
    if(typeof l?.d!=='string'||!Number.isSafeInteger(l.n)||l.n<=0)return fail()
    if(l.d.slice(0,7)===totals.month)totals[item.type]=(totals[item.type]||0)+l.n
   }
  }
  const r=await query("UPDATE members SET journal=?,totals=?,revision=revision+1 WHERE uid=? AND status='active' AND revision=?",raw,JSON.stringify(totals),uid,body.revision).run()
  return r.meta.changes?reply({revision:body.revision+1}):fail(409)
 }
 return fail(403)
}
