type Book = { ref:string, title:string, author:string, pages:number, cover:string }
type GoogleItem = { id:string, volumeInfo?:{ title?:string, authors?:string[], pageCount?:number, imageLinks?:{thumbnail?:string} } }
type OpenItem = { key:string, title:string, author_name?:string[], cover_i?:number, number_of_pages_median?:number }
const cache = new Map<string,{until:number,books:Book[]}>()
let nextOpen = 0

async function lookup(query:string, google:boolean, key?:string) {
  const id = (google?'g:':'o:') + query.toLowerCase()
  const hit = cache.get(id)
  if (hit && hit.until > Date.now()) return hit.books
  if (!google) {
    if (Date.now() < nextOpen) throw Error('busy')
    nextOpen = Date.now()+1050
  }
  const url = new URL(google?'https://www.googleapis.com/books/v1/volumes':'https://openlibrary.org/search.json')
  url.searchParams.set('q',query)
  url.searchParams.set(google?'maxResults':'limit','12')
  url.searchParams.set('fields',google?'items(id,volumeInfo(title,authors,pageCount,imageLinks))':'key,title,author_name,cover_i,number_of_pages_median')
  const res = await fetch(url,{headers:google?{'X-Goog-Api-Key':key!}:{'User-Agent':'Growthogether/1.0 (https://growthogether.getaup.workers.dev)'},signal:AbortSignal.timeout(6000)})
  if (!res.ok) throw Error('catalog unavailable')
  const data = await res.json() as {items?:GoogleItem[],docs?:OpenItem[]}
  const rows:Book[] = google ? (data.items||[]).map(({id,volumeInfo:v})=>({
    ref:'g:'+id,title:v?.title||'',author:v?.authors?.join(', ')||'',pages:v?.pageCount||0,
    cover:v?.imageLinks?.thumbnail?'g:'+id:''
  })) : (data.docs||[]).map(v=>({
    ref:'o:'+v.key,title:v.title,author:v.author_name?.join(', ')||'',pages:v.number_of_pages_median||0,
    cover:v.cover_i?'o:'+v.cover_i:''
  }))
  const books=rows.filter(v=>v.title).sort((a,b)=>Number(!!b.cover)-Number(!!a.cover))
  if(cache.size>=150) cache.delete(cache.keys().next().value!)
  cache.set(id,{until:Date.now()+900000,books})
  return books
}

export async function searchBooks(query:string, key?:string, openOnly=false) {
  let fallback=false
  if(key && !openOnly) {
    try {
      const books=await lookup(query,true,key)
      if(books.some(b=>b.cover)) return {books,source:'Google Books'}
      try {
        const other=await lookup(query,false)
        if(other.length) return {books:other,source:'Open Library'}
      } catch { if(!books.length) throw Error('unavailable') }
      return {books,source:'Google Books'}
    } catch { fallback=true }
  }
  return {books:await lookup(query,false),source:'Open Library',fallback}
}
