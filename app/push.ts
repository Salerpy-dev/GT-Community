import { summary } from './widget'

type Env = { DB?: D1Database; GT_VAPID_JWK?: string }
type Device = {uid:string;endpoint:string;p256dh:string;auth:string;attempts:number}
const bytes = (s:string) => new TextEncoder().encode(s)
const encode = (a:Uint8Array) => btoa(String.fromCharCode(...a)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
const decode = (s:string) => Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
const join = (...parts:Uint8Array[]) => new Uint8Array(parts.flatMap(p=>Array.from(p)))
const ecdh = {name:'ECDH',namedCurve:'P-256'}
function validEndpoint(value:unknown):value is string {
 if(typeof value!=='string'||value.length>2048)return false
 try{
  const u=new URL(value)
  return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&u.href===value&&u.pathname.length>1&&
   ['web.push.apple.com','fcm.googleapis.com','updates.push.services.mozilla.com'].includes(u.hostname)
 }catch{return false}
}
const publicKey=(j:JsonWebKey)=>encode(join(new Uint8Array([4]),decode(j.x!),decode(j.y!)))
export async function pushAction(env:Env,uid:string,action:string,body:Record<string,unknown>){
 const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private,no-store'}})
 const bad=(status=400)=>reply({error:true},status)
 if(!uid)return bad(403)
 const db=env.DB!
 if(action==='pushConfig'){
  if(!env.GT_VAPID_JWK)return bad(503)
  return reply({publicKey:publicKey(JSON.parse(env.GT_VAPID_JWK))})
 }
 const sub=body.subscription as {endpoint?:string;keys?:{auth?:string;p256dh?:string}}|undefined
 const endpoint=sub?.endpoint
 if(!validEndpoint(endpoint))return bad()
 if(action==='pushDisable'){
  await db.prepare('DELETE FROM push_devices WHERE uid=? AND endpoint=?').bind(uid,endpoint).run()
  return reply({ok:true})
 }
 const {auth,p256dh}=sub?.keys||{}
 if(!auth||!p256dh||typeof auth!=='string'||typeof p256dh!=='string'||!/^[\w-]{22}$/.test(auth)||!/^[\w-]{87}$/.test(p256dh))return bad()
 if(action==='pushTest'){
  if(!env.GT_VAPID_JWK)return bad(503)
  const ids=[uid,endpoint,auth,p256dh]
  const now=Date.now()
  // Claim this device only, without touching the scheduled delivery state.
  const device=await db.prepare(`UPDATE push_devices SET test_after=?
    WHERE uid=? AND endpoint=? AND auth=? AND p256dh=? AND test_after<=?
    AND EXISTS(SELECT 1 FROM members WHERE uid=push_devices.uid AND status='active')
    RETURNING uid,endpoint,auth,p256dh,attempts`).bind(now+15000,...ids,now).first<Device>()
  if(!device){
   const owned=await db.prepare('SELECT 1 FROM push_devices WHERE uid=? AND endpoint=? AND auth=? AND p256dh=?').bind(...ids).first()
   return bad(owned?429:404)
  }
  try{
   const signature=await authorization(JSON.parse(env.GT_VAPID_JWK),new URL(device.endpoint).origin)
   const status=await sendPush(device,signature,{test:true})
   if(status===404||status===410){
    await db.prepare('DELETE FROM push_devices WHERE uid=? AND endpoint=? AND auth=? AND p256dh=?').bind(...ids).run()
    return bad(410)
   }
   if(status<200||status>=300)return bad(502)
   return reply({accepted:true})
  }catch{return bad(502)}
 }
 if(action==='pushStatus'){
  const device=await db.prepare('SELECT 1 FROM push_devices WHERE uid=? AND endpoint=? AND auth=? AND p256dh=?').bind(uid,endpoint,auth,p256dh).first()
  return reply({enabled:!!device})
 }
 if(action!=='pushEnable'||!env.GT_VAPID_JWK)return bad()
 try{await crypto.subtle.importKey('raw',decode(p256dh),ecdh,false,[])}catch{return bad()}
 const ok=await db.prepare(`INSERT INTO push_devices(endpoint,uid,p256dh,auth)
  SELECT ?,uid,?,? FROM members WHERE uid=? AND status='active'
   AND ((SELECT count(*) FROM push_devices WHERE uid=members.uid)<5
     OR EXISTS(SELECT 1 FROM push_devices WHERE uid=members.uid AND endpoint=?))
  ON CONFLICT(endpoint) DO UPDATE SET uid=excluded.uid,p256dh=excluded.p256dh,auth=excluded.auth
  RETURNING uid`).bind(endpoint,p256dh,auth,uid,endpoint).first()
 return ok?reply({ok:true}):bad(409)
}

async function expand(key:Uint8Array<ArrayBuffer>,salt:Uint8Array<ArrayBuffer>,info:Uint8Array<ArrayBuffer>,length:number){
 const input=await crypto.subtle.importKey('raw',key,'HKDF',false,['deriveBits'])
 return new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},input,length*8))
}

// RFC 8291: one small aes128gcm record, ephemeral ECDH key distinct from VAPID.
type Payload={count:number}|{test:true}
async function encrypt(d:Device,payload:Payload){
 const ua=decode(d.p256dh)
 const peer=await crypto.subtle.importKey('raw',ua,ecdh,false,[])
 const pair=await crypto.subtle.generateKey(ecdh,true,['deriveBits']) as CryptoKeyPair
 const pub=new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey))
 const secret=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:peer},pair.privateKey,256))
 const ikm=await expand(secret,decode(d.auth),join(bytes('WebPush: info\0'),ua,pub),32)
 const salt=crypto.getRandomValues(new Uint8Array(16))
 const raw=await expand(ikm,salt,bytes('Content-Encoding: aes128gcm\0'),16)
 const iv=await expand(ikm,salt,bytes('Content-Encoding: nonce\0'),12)
 const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt'])
 const plain=join(bytes(JSON.stringify(payload)),new Uint8Array([2]))
 const record=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,plain)
 return join(salt,new Uint8Array([0,0,16,0,65]),pub,new Uint8Array(record))
}
async function authorization(jwk:JsonWebKey,origin:string){
 const key=await crypto.subtle.importKey('jwk',jwk,{name:'ECDSA',namedCurve:'P-256'},false,['sign'])
 const json=(value:unknown)=>encode(bytes(JSON.stringify(value)))
 const jwt=json({typ:'JWT',alg:'ES256'})+'.'+json({aud:origin,exp:Math.floor(Date.now()/1000)+3600,sub:'https://growthogether.getaup.workers.dev/'})
 const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,bytes(jwt))
 return 'vapid t='+jwt+'.'+encode(new Uint8Array(sig))+', k='+publicKey(jwk)
}

async function sendPush(d:Device,signature:string,payload:Payload){
 const test='test' in payload
 const res=await fetch(d.endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),
  headers:{Authorization:signature,TTL:test?'60':'3600',Topic:test?'gt-test':'gt-today',
   ...(test?{Urgency:'high'}:{}),'Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream'},
  body:await encrypt(d,payload)})
 await res.body?.cancel()
 return res.status
}

export async function deliver(env:Env,at:number){
 const utc=new Date(at)
 if(utc.getUTCHours()!==12||!env.GT_VAPID_JWK||!env.DB)return
 const date=utc.toISOString().slice(0,10)
 const db=env.DB
 const jwk=JSON.parse(env.GT_VAPID_JWK)
 const devices=await db.prepare(`SELECT endpoint,uid,p256dh,auth,attempts FROM push_devices
   WHERE last_day<? AND retry_at<=? ORDER BY retry_at,endpoint LIMIT 12`).bind(date,at).all<Device>()
 const headers=new Map<string,Promise<string>>()
 let failures=0
 for(const d of devices.results){
  try{
   if(!validEndpoint(d.endpoint))continue
   const ids=[d.endpoint,d.uid,d.auth]
   const claimed=await db.prepare(`UPDATE push_devices SET last_day=?,retry_at=0,attempts=0
     WHERE endpoint=? AND uid=? AND auth=? AND last_day<? AND retry_at<=? RETURNING uid`).bind(date,...ids,date,at).first()
   if(!claimed)continue
   const member=await db.prepare(`SELECT m.journal FROM members m JOIN push_devices p ON p.uid=m.uid
     WHERE p.endpoint=? AND p.uid=? AND p.auth=? AND m.status='active'`).bind(...ids).first<{journal:string|null}>()
   if(!member?.journal)continue
   const {count}=summary(JSON.parse(member.journal),date,false)
   if(!count)continue
   const origin=new URL(d.endpoint).origin
   if(!headers.has(origin))headers.set(origin,authorization(jwk,origin))
   const status=await sendPush(d,await headers.get(origin)!,{count})
   if(status===410||status===404){
    await db.prepare('DELETE FROM push_devices WHERE endpoint=? AND uid=? AND auth=?').bind(...ids).run()
   }else if((status===429||status>=500)&&d.attempts<2){
    await db.prepare("UPDATE push_devices SET last_day='',retry_at=?,attempts=? WHERE endpoint=? AND uid=? AND auth=? AND last_day=?").bind(at+300000,d.attempts+1,...ids,date).run()
   }else if(status<200||status>=300)failures++
  }catch{failures++}
 }
 if(failures)console.warn('GT push failed count',failures)
}
