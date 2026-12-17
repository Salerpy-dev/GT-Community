import { pushAction } from '../push'
import { widgetAction } from '../widget'
import { groupAction } from '../groups'
import { searchBooks } from '../books'
import { env } from 'cloudflare:workers'
import { clearSessionCookie, createSessionCookie, getSessionUser, hashPassword, verifyPassword } from '../auth'
export const dynamic='force-dynamic'

type EnvVars={
 EXTERNAL_BOOKS_ENABLED?:boolean
 GOOGLE_BOOKS_API_KEY?:string
 DB?:D1Database
 GT_OWNER_SHA256?:string
 GT_SESSION_SECRET?:string
 GT_VAPID_JWK?:string
}
type AccountRow={uid:string;email:string;password_hash:string}
type MemberRow={status:string;nickname:string;share:string;revision:number;journal?:string|null}
type AdminMemberRow={uid:string;email:string;nickname:string;ref:string;status:string;joined:string;changed:string;share:string;totals:string}
type FeedRow={id:string;author:string;nickname:string;updated:string;stats:string;mine:number;hearts:number;liked:number}
type PostRow={id:string;author:string;nickname:string;body:string;tag:string;created:string;mine:number;likes:number;liked:number}
type CommentRow={id:string;author:string;post_id:string;nickname:string;body:string;created:string;mine:number}
type JournalLog={d:string;n:number}
type JournalItem={id:string;type:string;log:JournalLog[]}

const workerEnv=env as unknown as EnvVars
const ownerHash=workerEnv.GT_OWNER_SHA256
const kinds=['note','listen','read','exercise','post','frog','emotion','income']
const reply=(data:unknown,status=200,cookie?:string)=>{
 const headers:Record<string,string>={'Cache-Control':'private,no-store'}
 if(cookie)headers['Set-Cookie']=cookie
 return Response.json(data,{status,headers})
}
const fail=(status=400)=>reply({error:true},status)
const month=()=>new Date(Date.now()+25200000).toISOString().slice(0,7)
const now=()=>new Date().toISOString()

async function matchesOwnerEmail(email:string){
 if(!ownerHash)return false
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(email.trim().toLowerCase()))
 return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')===ownerHash
}

function validCover(cover:unknown){
 if(cover===undefined)return true
 if(!cover||typeof cover!=='object')return false
 const {photo,title,x,y}=cover as Record<string,unknown>
 return typeof photo==='string'&&photo.length<900000&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(photo)
  &&typeof title==='string'&&title.length<=70&&Number.isInteger(x)&&Number.isInteger(y)
}

function validGhost(ghost:unknown){
 if(ghost===undefined||ghost===null)return true
 if(typeof ghost!=='object'||Array.isArray(ghost))return false
 const g=ghost as Record<string,unknown>
 if(typeof g.active!=='boolean')return false
 if(typeof g.startDay!=='string'||!/^\d{4}-\d\d-\d\d$/.test(g.startDay))return false
 if(typeof g.days!=='number'||!Number.isInteger(g.days)||g.days<1||g.days>90)return false
 if(typeof g.goal!=='string'||g.goal.trim().length<1||g.goal.length>100)return false
 if(!Array.isArray(g.tasks)||g.tasks.length<1||g.tasks.length>5||g.tasks.some(t=>typeof t!=='string'||!t.trim()||t.length>80))return false
 if(!g.checks||typeof g.checks!=='object'||Array.isArray(g.checks))return false
 for(const [k,v] of Object.entries(g.checks as Record<string,unknown>)){
  if(!/^\d{4}-\d\d-\d\d$/.test(k)||!Array.isArray(v)||v.length>5||v.some(idx=>!Number.isInteger(idx)||idx<0||idx>=(g.tasks as unknown[]).length))return false
 }
 if(g.bg!==undefined&&g.bg!==''){
  if(typeof g.bg!=='string'||g.bg.length>=380000||!/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(g.bg))return false
 }
 if(g.completedAt!==undefined&&g.completedAt!==''){
  if(typeof g.completedAt!=='string'||!/^\d{4}-\d\d-\d\d$/.test(g.completedAt))return false
 }
 return true
}

export async function POST(req:Request){
 if(req.headers.get('x-gt')!=='1'||req.headers.get('content-type')!=='application/json'||(req.headers.get('sec-fetch-site')&&req.headers.get('sec-fetch-site')!=='same-origin'))return fail(403)
 const db=workerEnv.DB!
 const query=(sql:string,...args:unknown[])=>args.length?db.prepare(sql).bind(...args):db.prepare(sql)
 let body:Record<string,unknown>
 try{body=await req.json() as Record<string,unknown>}catch{return fail(400)}
 if(!body||typeof body.action!=='string')return fail()
 const {action}=body
 if(action==='widgetRead'||action==='widgetPair')return widgetAction(query,action,body,'',req.headers.get('authorization')||'')
 const sessionSecret=workerEnv.GT_SESSION_SECRET

 if(action==='searchBooks'){
  if(workerEnv.EXTERNAL_BOOKS_ENABLED!==true)return fail(403)
  const q=typeof body.query==='string'?body.query.trim().replace(/\s+/g,' '):''
  if(q.length<2||q.length>120)return fail()
  try{return reply(await searchBooks(q,workerEnv.GOOGLE_BOOKS_API_KEY,body.openOnly===true))}
  catch{return reply({error:true,message:'ค้นหาหนังสือไม่ได้ชั่วคราว'},503)}
 }

 if(action==='register'){
  const {email,password,nickname,ref=''}=body
  if(typeof email!=='string'||typeof password!=='string'||typeof nickname!=='string'||typeof ref!=='string')return fail()
  const cleanEmail=email.trim().toLowerCase(),cleanNick=nickname.trim(),cleanRef=ref.trim()
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)||cleanEmail.length>120||password.length<6||password.length>128||!cleanNick||cleanNick.length>50||cleanRef.length>80)return fail()
  const existing=await query('SELECT uid FROM accounts WHERE email=?',cleanEmail).first<{uid:string}>()
  if(existing)return reply({error:true,message:'อีเมลนี้ถูกใช้งานแล้ว'},409)
  const uid=crypto.randomUUID(),pwHash=await hashPassword(password),t=now()
  const cookie=await createSessionCookie({uid,email:cleanEmail},req,sessionSecret)
  await query('INSERT INTO accounts(uid,email,password_hash,created) VALUES(?,?,?,?)',uid,cleanEmail,pwHash,t).run()
  let admin=false,status='pending'
  if(!ownerHash||await matchesOwnerEmail(cleanEmail)){
   await query('INSERT OR IGNORE INTO owner(slot,uid) VALUES(1,?)',uid).run()
   const isOwner=await query('SELECT slot FROM owner WHERE slot=1 AND uid=?',uid).first<{slot:number}>()
   if(isOwner){admin=true;status='active'}
  }
  await query('INSERT OR IGNORE INTO members(uid,email,nickname,ref,status,joined,changed,guide_pending) VALUES(?,?,?,?,?,?,?,?)',uid,cleanEmail,cleanNick,cleanRef,status,t,t,body.guideShown===true?0:1).run()
  return reply({ok:true,status,admin},200,cookie)
 }

 if(action==='login'){
  const {email,password}=body
  if(typeof email!=='string'||typeof password!=='string')return fail()
  const cleanEmail=email.trim().toLowerCase()
  const acc=await query('SELECT uid,email,password_hash FROM accounts WHERE email=?',cleanEmail).first<AccountRow>()
  if(!acc||!(await verifyPassword(password,acc.password_hash)))return reply({error:true,message:'อีเมลหรือรหัสผ่านไม่ถูกต้อง'},401)
  const cookie=await createSessionCookie({uid:acc.uid,email:acc.email},req,sessionSecret)
  return reply({ok:true},200,cookie)
 }

 if(action==='logout'){
  if(body.subscription){
   const owner=await getSessionUser(req,sessionSecret)
   if(owner)await pushAction(workerEnv,owner.uid,'pushDisable',body)
  }
  return reply({ok:true},200,clearSessionCookie(req))
 }

 const user=await getSessionUser(req,sessionSecret)
 if(action==='session'&&!user){
  return reply({identity:'guest',email:'guest@local',status:'active',admin:false,guest:true,nickname:'Guest',share:[],revision:0,data:null})
 }

 const uid=user?.uid||'',email=user?.email||''
 let admin=false
 let member:MemberRow|null=null
 if(user){
  if(action!=='session'&&body.identity!==uid)return fail(403)
  if(await matchesOwnerEmail(email)){
   await query('INSERT OR IGNORE INTO owner(slot,uid) VALUES(1,?)',uid).run()
  }
  admin=!!await query('SELECT slot FROM owner WHERE slot=1 AND uid=?',uid).first<{slot:number}>()
  if(admin){
   await query("INSERT OR IGNORE INTO members(uid,email,nickname,ref,status,joined,changed) VALUES(?,?,'ผู้ดูแล','','active',?,?)",uid,email,now(),now()).run()
  }
  member=await query('SELECT status,nickname,share,revision FROM members WHERE uid=?',uid).first<MemberRow>()
 }

 if(action==='session'){
  const status=member?.status||'new'
  const journal=status==='active'?await query("SELECT journal,revision,guide_pending FROM members WHERE uid=? AND status='active'",uid).first<{journal:string|null;revision:number;guide_pending:number}>():null
  return reply({guidePending:journal?.guide_pending===1,identity:uid,email,status,admin,guest:false,nickname:member?.nickname,share:JSON.parse(member?.share||'[]'),revision:journal?.revision,data:journal?.journal?JSON.parse(journal.journal):null})
 }

 if(['pushConfig','pushStatus','pushEnable','pushDisable','pushTest'].includes(action)){
  if(!user||member?.status!=='active')return fail(403)
  return pushAction(workerEnv,uid,action,body)
 }
 if(action==='widgetIssue'||action==='widgetRevoke'||action==='widgetStatus'){
  if(!user||member?.status!=='active')return fail(403)
  return widgetAction(query,action,body,uid,'')
 }
 if(action==='books'){
  if(user && member?.status!=='active')return fail(403)
  const q=typeof body.q==='string'?body.q.trim().toLowerCase():''
  if(q.length<2||q.length>180)return fail()
  const rows=await query('SELECT title,author,total,cover AS bookCover FROM library_books WHERE instr(search_text,?)>0 ORDER BY title LIMIT 8',q).all()
  return reply({books:rows.results})
 }
 if(action==='shareBook'){
  if(!user||member?.status!=='active')return fail(403)
  const {title,author,total,bookCover}=body
  if(typeof title!=='string'||!title.trim()||title.length>180||typeof author!=='string'||author.length>120||
    typeof total!=='number'||!Number.isSafeInteger(total)||total<0||total>100000||
    typeof bookCover!=='string'||bookCover.length>65000||(bookCover&&!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(bookCover)))return fail()
  const search=(title.trim()+' '+author.trim()).toLowerCase()
  const result=await query("INSERT OR IGNORE INTO library_books (title,author,total,cover,search_text,contributor) SELECT ?,?,?,?,?,? WHERE (SELECT count(*) FROM library_books WHERE contributor=?)<500",title.trim(),author.trim(),total,bookCover,search,uid,uid).run()
  return reply({added:result.meta.changes===1})
 }
 if(action==='claimGuide' && user && member?.status==='active'){
  const claim=await query("UPDATE members SET guide_pending=0 WHERE uid=? AND status='active' AND guide_pending=1",uid).run()
  return reply({showGuide:claim.meta.changes===1})
 }

 const today=new Date(Date.now()+25200000).toISOString().slice(0,10)
 if(['groupList','groupCreate','groupJoin','groupLeave','groupDetail','groupChallengeCreate','groupChallengeCheckin'].includes(action)){
  if(!user||member?.status!=='active')return fail(403)
  return groupAction(query,action,body,uid,today)
 }
 if(action==='profile'&&(!user||member?.status==='active')){
  const {target}=body
  if(typeof target!=='string')return fail()
  const profile=await query(`SELECT m.nickname,m.joined,
    (SELECT count(*) FROM posts p WHERE p.author=m.uid) AS postCount,
    (SELECT count(*) FROM posts p JOIN post_likes l ON l.post_id=p.id
      JOIN members a ON a.uid=l.actor WHERE p.author=m.uid AND a.status='active') AS totalLikes
    FROM members m WHERE m.uid=? AND m.status='active'`,target)
    .first<{nickname:string;joined:string;postCount:number;totalLikes:number}>()
  if(!profile)return fail(404)
  const posts=await query(`SELECT p.id,p.body,p.tag,p.created,
    (SELECT count(*) FROM post_likes l JOIN members a ON a.uid=l.actor WHERE l.post_id=p.id AND a.status='active') AS likes,
    EXISTS(SELECT 1 FROM post_likes WHERE post_id=p.id AND actor=?) AS liked,
    (SELECT count(*) FROM post_comments c JOIN members a ON a.uid=c.author WHERE c.post_id=p.id AND a.status='active') AS commentCount
    FROM posts p JOIN members m ON m.uid=p.author WHERE p.author=? AND m.status='active'
    ORDER BY p.created DESC LIMIT 30`,uid,target).all()
  return reply({...profile,posts:posts.results})
 }
 if(action==='feed'&&(!user||member?.status==='active')){
  const date=typeof body.date==='string'&&body.date?body.date:today
  if(!/^\d{4}-\d\d-\d\d$/.test(date)||date>today)return fail()
  const rows=await query(`SELECT r.id,r.author,m.nickname,r.updated,r.stats,r.author=? AS mine,
    (SELECT count(*) FROM cheers c JOIN members a ON a.uid=c.actor WHERE c.report=r.id AND a.status='active') AS hearts,
    EXISTS(SELECT 1 FROM cheers WHERE report=r.id AND actor=?) AS liked
    FROM reports r JOIN members m ON r.author=m.uid
    WHERE r.day=? AND m.status='active' ORDER BY mine DESC,r.updated DESC`,uid,uid,date).all<FeedRow>()
  const reports=rows.results.map(r=>({...r,stats:JSON.parse(r.stats)}))
  if(body.reportsOnly===true)return reply({today,date,rows:reports})
  const postRows=await query(`SELECT p.id,p.author,m.nickname,p.body,p.tag,p.created,p.author=? AS mine,
    (SELECT count(*) FROM post_likes l JOIN members a ON a.uid=l.actor WHERE l.post_id=p.id AND a.status='active') AS likes,
    EXISTS(SELECT 1 FROM post_likes WHERE post_id=p.id AND actor=?) AS liked
    FROM posts p JOIN members m ON p.author=m.uid
    WHERE m.status='active' ORDER BY p.created DESC LIMIT 50`,uid,uid).all<PostRow>()
  const postIds=postRows.results.map(p=>p.id)
  const commentsByPost:Record<string,CommentRow[]>={}
  if(postIds.length){
   const placeholders=postIds.map(()=>'?').join(',')
   const cRows=await query(`SELECT c.id,c.author,c.post_id,m.nickname,c.body,c.created,c.author=? AS mine
     FROM post_comments c JOIN members m ON c.author=m.uid
     WHERE c.post_id IN (${placeholders}) AND m.status='active' ORDER BY c.created ASC`,uid,...postIds).all<CommentRow>()
   for(const c of cRows.results){
    (commentsByPost[c.post_id] ||= []).push(c)
   }
  }
  return reply({today,date,rows:reports,posts:postRows.results.map(p=>({...p,comments:commentsByPost[p.id]||[]}))})
 }

 if(!user)return fail(401)
 if(action==='apply'&&!member){
  const {nickname,ref}=body
  if(typeof nickname!=='string'||!nickname.trim()||nickname.length>50||typeof ref!=='string'||ref.length>80)return fail()
  await query("INSERT OR IGNORE INTO members(uid,email,nickname,ref,status,joined,changed) VALUES(?,?,?,?,'pending',?,?)",uid,email,nickname.trim(),ref.trim(),now(),now()).run()
  return reply({ok:true})
 }
 if(member?.status!=='active')return fail(403)
 if(action==='publish'){
  const chosen=body.chosen
  if(!Array.isArray(chosen)||!chosen.length||chosen.length>7||chosen.some((k):k is string=>typeof k!=='string'||!kinds.slice(0,7).includes(k)))return fail()
  const src=await query("SELECT journal,revision FROM members WHERE uid=? AND status='active'",uid).first<{journal:string|null;revision:number}>()
  if(body.date!==today||!src?.journal||src.revision!==body.revision)return fail(409)
  const stats:Record<string,number>={}
  for(const item of (JSON.parse(src.journal) as {items:JournalItem[]}).items){
   if(chosen.includes(item.type))for(const l of item.log)if(l.d===today)stats[item.type]=(stats[item.type]||0)+l.n
  }
  if((chosen as string[]).some(k=>!Number.isSafeInteger(stats[k])||stats[k]<=0))return fail()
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
  const row=await query(`SELECT count(*) AS n FROM cheers c JOIN members a ON a.uid=c.actor WHERE c.report=? AND a.status='active'`,body.id).first<{n:number}>()
  return reply({ok:true,hearts:row?.n??0,liked:body.like})
 }
 if(action==='createPost'){
  const text=typeof body.body==='string'?body.body.trim():''
  const tag=typeof body.tag==='string'?body.tag.trim():''
  if(!text||text.length>500||tag.length>30||/(data:(image|video)\/|<img\b|<video\b)/i.test(text))return reply({error:true,message:'รองรับเฉพาะข้อความไม่เกิน 500 ตัวอักษร'},400)
  await query('INSERT INTO posts(id,author,body,tag,created) VALUES(?,?,?,?,?)',crypto.randomUUID(),uid,text,tag,now()).run()
  return reply({ok:true})
 }
 if(action==='deletePost'&&typeof body.id==='string'){
  const r=await query('DELETE FROM posts WHERE id=? AND (author=? OR ?=1)',body.id,uid,admin?1:0).run()
  return r.meta.changes?reply({ok:true}):fail(403)
 }
 if(action==='likePost'&&typeof body.id==='string'&&typeof body.like==='boolean'){
  if(body.like)await query(`INSERT OR IGNORE INTO post_likes(post_id,actor) SELECT p.id,? FROM posts p JOIN members m ON m.uid=p.author WHERE p.id=? AND m.status='active'`,uid,body.id).run()
  else await query('DELETE FROM post_likes WHERE post_id=? AND actor=?',body.id,uid).run()
  const row=await query(`SELECT count(*) AS n FROM post_likes l JOIN members a ON a.uid=l.actor WHERE l.post_id=? AND a.status='active'`,body.id).first<{n:number}>()
  return reply({ok:true,likes:row?.n??0,liked:body.like})
 }
 if(action==='commentPost'&&typeof body.id==='string'){
  const text=typeof body.body==='string'?body.body.trim():''
  if(!text||text.length>280||/(data:(image|video)\/|<img\b|<video\b)/i.test(text))return reply({error:true,message:'คอมเมนต์ต้องเป็นข้อความ 1–280 ตัวอักษร'},400)
  const exists=await query(`SELECT p.id FROM posts p JOIN members m ON m.uid=p.author WHERE p.id=? AND m.status='active'`,body.id).first<{id:string}>()
  if(!exists)return fail(404)
  const cid=crypto.randomUUID(),t=now()
  await query('INSERT INTO post_comments(id,post_id,author,body,created) VALUES(?,?,?,?,?)',cid,body.id,uid,text,t).run()
  return reply({ok:true,comment:{id:cid,post_id:body.id,author:uid,nickname:member.nickname,body:text,created:t,mine:1}})
 }
 if(action==='deleteComment'&&typeof body.id==='string'){
  const r=await query('DELETE FROM post_comments WHERE id=? AND (author=? OR ?=1)',body.id,uid,admin?1:0).run()
  return r.meta.changes?reply({ok:true}):fail(403)
 }
 if(action==='list'&&admin){
  const rows=await query('SELECT uid,email,nickname,ref,status,joined,changed,share,totals FROM members WHERE uid<>? ORDER BY joined DESC',uid).all<AdminMemberRow>()
  return reply({members:rows.results.map(({share,totals,...r})=>{
   const t=JSON.parse(totals) as Record<string,unknown>
   return {...r,stats:r.status==='active'?(JSON.parse(share) as string[]).map((k:string)=>[k,t.month===month()?t[k]||0:0]):[]}
  })})
 }
 if(action==='manage'&&admin&&typeof body.target==='string'&&body.target!==uid){
  const {from,to,target}=body
  if(typeof from!=='string'||typeof to!=='string'||!['pending:active','pending:rejected','active:suspended','suspended:active','rejected:active'].includes(from+':'+to))return fail()
  const r=await query("UPDATE members SET status=?,changed=?,share='[]' WHERE uid=? AND status=? AND uid NOT IN (SELECT uid FROM owner)",to,now(),target,from).run()
  return r.meta.changes?reply({ok:true}):fail(409)
 }
 if(action==='share'){
  if(!Array.isArray(body.share)||body.share.length>8||!body.share.every((k):k is string=>typeof k==='string'&&kinds.includes(k)))return fail()
  const r=await query("UPDATE members SET share=? WHERE uid=? AND status='active'",JSON.stringify([...new Set(body.share)]),uid).run()
  return r.meta.changes?reply({ok:true}):fail(403)
 }
 if(action==='save'){
  const d=body.data as {items?:unknown;goals?:unknown;cover?:unknown;custom?:unknown;ghost?:unknown}|undefined
  if(!Number.isInteger(body.revision)||!Array.isArray(d?.items)||!Array.isArray(d.goals)||![6,16].includes(d.goals.length)||!d.goals.every((n):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0))return fail()
  if(d.custom!==undefined){
   if(!Array.isArray(d.custom)||d.custom.length>12)return fail()
   const seen=new Set<string>()
   for(const c of d.custom as Array<{id?:unknown;name?:unknown;unit?:unknown;pillar?:unknown;daily?:unknown;monthly?:unknown}>){
    if(typeof c?.id!=='string'||!/^c_[a-f0-9]{8}$/.test(c.id)||seen.has(c.id))return fail()
    seen.add(c.id)
    if(typeof c.name!=='string'||c.name.trim().length<1||c.name.trim().length>40)return fail()
    if(typeof c.unit!=='string'||c.unit.trim().length<1||c.unit.trim().length>16)return fail()
    if(typeof c.pillar!=='number'||!Number.isInteger(c.pillar)||c.pillar<0||c.pillar>4)return fail()
    if(typeof c.daily!=='number'||!Number.isSafeInteger(c.daily)||c.daily<0||c.daily>999999999)return fail()
    if(typeof c.monthly!=='number'||!Number.isSafeInteger(c.monthly)||c.monthly<0||c.monthly>999999999)return fail()
   }
  }
  if(!validCover(d.cover)||!validGhost(d.ghost))return fail()
  const raw=JSON.stringify(d)
  if(new TextEncoder().encode(raw).length>1700000)return fail(413)
  const totals:Record<string,string|number>={month:month()}
  for(const item of d.items as JournalItem[]){
   const validType=kinds.includes(item?.type)||(typeof item?.type==='string'&&/^c_[a-f0-9]{8}$/.test(item.type))
   if(!validType||typeof item.id!=='string'||!/^[a-f0-9-]{36}$/.test(item.id)||!Array.isArray(item.log))return fail()
   for(const l of item.log){
    if(typeof l?.d!=='string'||!Number.isSafeInteger(l.n)||l.n<=0)return fail()
    if(l.d.slice(0,7)===totals.month)totals[item.type]=(Number(totals[item.type])||0)+l.n
   }
  }
  const r=await query("UPDATE members SET journal=?,totals=?,revision=revision+1 WHERE uid=? AND status='active' AND revision=?",raw,JSON.stringify(totals),uid,body.revision).run()
  return r.meta.changes?reply({revision:(body.revision as number)+1}):fail(409)
 }
 return fail(403)
}
