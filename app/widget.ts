type Query=(sql:string,...params:unknown[])=>D1PreparedStatement
type Journal={
 goals?:number[]
 items?:{type:string;log:{d:string;n:number}[]}[]
 custom?:{id:string;name:string;daily:number}[]
 goalTimes?:Record<string,string>
 todos?:{id:string;title:string;done:boolean;due:string}[]
}
const labels=[
 ['note','จดบันทึก'],['listen','ฟังคลิป'],['read','อ่านหนังสือ'],['exercise','ออกกำลังกาย'],
 ['post','ลงคอนเทนต์'],['frog','กินกบ · เอาชนะความกลัว'],['emotion','จัดการอารมณ์'],['income','เพิ่มรายได้']
]
export function summary(j:Journal,date:string,names:boolean){
 const totals=new Map<string,number>()
 for(const item of j.items||[])for(const log of item.log)
  if(log.d===date)totals.set(item.type,(totals.get(item.type)||0)+log.n)
 const goals=labels.map(([id,name],i)=>({id,name,daily:j.goals?.[i<3?i:6+(i-3)*2]||0}))
 const rows:{name:string;time:string;rank:string}[]=[]
 for(const g of goals.concat(j.custom||[])){
  if((totals.get(g.id)||0)>=g.daily)continue
  const t=j.goalTimes?.[g.id]
  const time=typeof t==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t)?t:''
  rows.push({name:g.name,time,rank:date+'T'+(time||'24:00')})
 }
 for(const t of Array.isArray(j.todos)?j.todos:[]){
  if(!t||t.done!==false||typeof t.id!=='string'||!/^[a-f0-9-]{36}$/.test(t.id)||
    typeof t.title!=='string'||!t.title.trim()||t.title.length>120||typeof t.due!=='string')continue
  if(t.due&&(!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(t.due)||!Number.isFinite(Date.parse(t.due))||t.due.slice(0,10)>date))continue
  rows.push({name:t.title,time:t.due.slice(11),rank:t.due||date+'T24:00'})
 }
 const lines=names?rows.sort((a,b)=>a.rank.localeCompare(b.rank)).slice(0,2).map(r=>
  (r.time||'—')+'  '+Array.from(r.name.replace(/[\p{Cc}\u2028-\u202e]/gu,' ')).slice(0,25).join('')):[]
 return {date,count:Math.min(500,rows.length),lines}
}
const hex=(bytes:Uint8Array)=>Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('')
const random=(n:number)=>hex(crypto.getRandomValues(new Uint8Array(n)))
const hash=async(value:string)=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))))
export async function widgetAction(query:Query,action:string,body:Record<string,unknown>,uid:string,authorization:string){
 const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private,no-store'}})
 const denied=()=>reply({error:true},401)
 const now=Date.now()
 const day=86400000
 if(action==='widgetRead'){
  if(!/^Bearer [a-f0-9]{64}$/.test(authorization))return denied()
  const digest=await hash(authorization.slice(7))
  const row=await query("SELECT m.journal,w.names,w.expires FROM widget_links w JOIN members m ON m.uid=w.uid WHERE w.digest=? AND w.state='active' AND w.expires>? AND m.status='active'",digest,now).first<{journal:string|null;names:number;expires:number}>()
  if(!row)return denied()
  // Renew only on use. A concurrent revoke or replacement cannot recreate a link.
  if(row.expires<=now+30*day){
   await query("UPDATE widget_links SET expires=? WHERE digest=? AND state='active' AND expires=? AND expires>?",now+90*day,digest,row.expires,now).run()
  }
  const date=new Date(now+25200000).toISOString().slice(0,10)
  return reply(summary(JSON.parse(row.journal||'{}'),date,row.names===1))
 }
 if(action==='widgetPair'){
  if(typeof body.code!=='string'||! /^[a-f0-9]{32}$/.test(body.code))return denied()
  const token=random(32)
  const digest=await hash(body.code)
  const row=await query(`UPDATE widget_links SET digest=?, state='active', expires=?,
   names=COALESCE(pending_names,names), pending_digest=NULL, pending_until=NULL, pending_names=NULL
   WHERE ((state='pending' AND digest=? AND expires>?) OR
          (state='active' AND pending_digest=? AND pending_until>?))
   AND EXISTS (SELECT 1 FROM members WHERE members.uid=widget_links.uid AND status='active') RETURNING uid`,
   await hash(token),now+90*day,digest,now,digest,now).first()
  return row?reply({token}):denied()
 }
 if(!uid)return reply({error:true},403)
 if(action==='widgetStatus'){
  const link=await query("SELECT names FROM widget_links WHERE uid=? AND state='active' AND expires>?",uid,now).first<{names:number}>()
  return reply({connected:!!link,names:link?.names===1})
 }
 if(action==='widgetRevoke'){
  await query("DELETE FROM widget_links WHERE uid=?",uid).run()
  return reply({ok:true})
 }
 if(action==='widgetIssue'){
  const code=random(16)
  const digest=await hash(code)
  const row=await query(`INSERT INTO widget_links(uid,digest,state,expires,names)
   SELECT uid,?,'pending',?,? FROM members WHERE uid=? AND status='active'
   ON CONFLICT(uid) DO UPDATE SET
    digest=CASE WHEN widget_links.state='active' THEN widget_links.digest ELSE excluded.digest END,
    expires=CASE WHEN widget_links.state='active' THEN widget_links.expires ELSE excluded.expires END,
    pending_digest=excluded.digest,pending_until=excluded.expires,pending_names=excluded.names
   RETURNING uid`,
   digest,now+300000,body.names===true?1:0,uid).first()
  return row?reply({code}):reply({error:true},403)
 }
 return denied()
}
