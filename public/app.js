const $ = s => document.querySelector(s), modal = $('dialog'), main = $('main'), types = ['note', 'listen', 'read'], labels = { home: 'เป้าหมาย', calendar: 'ปฏิทิน', feed: 'ฟีด', media: 'ฟัง อ่าน จด', growth: 'โปรไฟล์' }, sub = { listen: 'ฟัง', read: 'อ่าน', note: 'จด' }, units = ['เรื่อง', 'ครั้ง', 'หน้า'], titles = ['จดบันทึก', 'ฟังคลิป', 'อ่านหนังสือ'], key = 'better.v1'
const paths = {
  comment: 'M21 11.5a9 9 0 0 1-13 8L3 21l1.5-5A9 9 0 1 1 21 11.5Z',
  heart: 'M12 21C10 19 2 14 2 8.5C2 3 9 1 12 6C15 1 22 3 22 8.5C22 14 14 19 12 21Z',
  goal: 'M20.5 13A8.5 8.5 0 1 1 11 3.5M16.5 12A4.5 4.5 0 1 1 12 7.5M12 12L21 3M17 3V7H21',
  feed: 'M9 11A4 4 0 1 0 9 3A4 4 0 1 0 9 11M2 21V19Q2 14 9 14Q16 14 16 19V21M16 3Q22 7 16 11M18 14Q22 15 22 20', home: 'M3 10L12 3L21 10V21H15V14H9V21H3Z', note: 'M19 12V21H3V5H12M9 15L10 11L19 2L22 5L13 14Z', listen: 'M3 16V12A9 9 0 0 1 21 12V16M3 13H7V21H5Q3 21 3 19ZM21 13H17V21H19Q21 21 21 19Z', read: 'M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21', plus: 'M5 12H19M12 5V19', gear: 'M3 6H8M12 6H21M3 18H13M17 18H21M8 4H12V8H8ZM13 16H17V20H13Z', date: 'M3 5H21V21H3ZM3 10H21M7 3V7M17 3V7', close: 'M6 6L18 18M18 6L6 18', leaf: 'M4 21L15 10M6 19Q0 6 21 3Q23 23 6 19Z',
  music: 'M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'
}
const icon = k => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + paths[k] + '"/></svg>', badge = k => '<span class="icon ' + k + '">' + icon(k) + '</span>', esc = x => String(x ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;'), day = (d = new Date()) => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'), uid = () => crypto.randomUUID(), find = id => db.items.find(v => v.id === id)
let db = { items: [], goals: Array(16).fill(0) }, tab = 'home', mediaTab = 'listen', timer, me, roster = [], busy = false
if ($('#gear')) $('#gear').innerHTML = icon('gear')
if ($('#members')) { $('#members').innerHTML = icon('feed'); $('#members').setAttribute('aria-label', 'จัดการสมาชิก'); $('#members').title = 'จัดการสมาชิก' }
;(() => {
  const btn = $('#bgmBtn'), host = $('#bgmHost')
  if (!btn || !host) return
  btn.innerHTML = icon('music')
  const ID = 'GVv4kCa9jj8', START = 2764
  let player = null, want = false, loading = false
  const setUI = on => {
    btn.classList.toggle('on', on)
    btn.setAttribute('aria-pressed', String(on))
    btn.setAttribute('aria-label', on ? 'หยุดเพลงพื้นหลัง' : 'เปิดเพลงพื้นหลัง')
  }
  const boot = () => {
    if (player || !window.YT?.Player) return
    const slot = document.createElement('div')
    host.appendChild(slot)
    player = new window.YT.Player(slot, {
      height: '135', width: '240', videoId: ID,
      playerVars: { autoplay: 0, controls: 0, disablekb: 1, fs: 0, loop: 1, playlist: ID, playsinline: 1, rel: 0, start: START, origin: location.origin },
      events: {
        onReady: e => { e.target.unMute(); e.target.setVolume(35); if (want) e.target.playVideo() },
        onError: e => { want = false; setUI(false); toast('เล่นเพลงไม่สำเร็จ (รหัส ' + e.data + ')') },
        onStateChange: e => {
          const st = window.YT?.PlayerState
          if (!st) return
          const on = e.data === st.PLAYING
          setUI(on)
          if (on && !want) { e.target.pauseVideo(); setUI(false); return }
          if (want && e.data === st.ENDED) { e.target.seekTo(0); e.target.playVideo() }
        }
      }
    })
  }
  const loadApi = () => {
    if (window.YT?.Player) return boot()
    if (loading) return
    loading = true
    const prev = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => { prev?.(); boot() }
    const s = document.createElement('script')
    s.src = 'https://www.youtube.com/iframe_api'
    s.onerror = () => {
      window.onYouTubeIframeAPIReady = prev
      s.remove()
      loading = false
      want = false
      setUI(false)
      toast('โหลดระบบเพลงไม่สำเร็จ ลองกดอีกครั้ง')
    }
    document.head.appendChild(s)
  }
  btn.addEventListener('gt:quiet', () => {
    want = false
    player?.pauseVideo?.()
    setUI(false)
  })
  btn.onclick = () => {
    if (!player?.playVideo) { want = true; loadApi(); toast('กำลังเปิดเพลงพื้นหลัง…'); return }
    const playing = player.getPlayerState?.() === window.YT?.PlayerState?.PLAYING
    want = !playing
    if (playing) player.pauseVideo()
    else { player.unMute?.(); player.setVolume?.(35); player.playVideo() }
  }
})()
function toast(t) { $('#toast').textContent = t; clearTimeout(timer); timer = setTimeout(() => $('#toast').textContent = '', 2600) }

const touchModal = () => window.matchMedia?.('(pointer: coarse) and (hover: none)').matches
const reduceModalMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const rawClose = modal.close.bind(modal)
let lastTap = null, modalAnim = null
const setTap = e => { const p = e.touches?.[0] || e; if (p && typeof p.clientX === 'number') lastTap = { x: p.clientX, y: p.clientY } }
document.addEventListener('pointerdown', setTap, { capture: true, passive: true })
document.addEventListener('touchstart', setTap, { capture: true, passive: true })
modal.close = (releaseSpeed) => {
  if (modal.classList.contains('quietFocus')) return
  if (busy || !modal.open || modal.classList.contains('closing')) return
  const touch = touchModal()
  const instant = reduceModalMotion() || !modal.animate || modal.classList.contains('modalPrep')
  // Snapshot before cancelling an entrance or clearing a swipe.
  const style = getComputedStyle(modal)
  const transform = style.transform === 'none' ? '' : style.transform
  const opacity = Number(style.opacity)
  const distance = Math.max(0, window.innerHeight - modal.getBoundingClientRect().top + 12)
  modalAnim?.cancel(); modalAnim = null
  modal.classList.remove('showing', 'modalPrep')
  if (instant) return rawClose()
  modal.classList.add('closing')
  const slide = (y, alpha) => ({ opacity: alpha, transform: `translate3d(0, ${y}px, 0) ${transform}` })
  const swiped = touch && Number.isFinite(releaseSpeed)
  // Match the starting slope to px/ms at release, then decelerate to rest.
  const duration = swiped
    ? Math.max(145, Math.min(350, 140 + distance * 0.38 - releaseSpeed * 48))
    : touch ? 260 : 380
  const slope = swiped ? Math.min(0.95, releaseSpeed * duration * 0.32 / Math.max(1, distance)) : 0
  const closing = modal.animate(touch ? [
    slide(0, opacity),
    { ...slide(distance * 0.65, opacity * 0.9), offset: 0.65 },
    slide(distance, 0)
  ] : [slide(0, opacity), slide(120, 0)], {
    duration,
    easing: swiped ? 'cubic-bezier(0.32, ' + slope + ', 0.58, 1)'
      : touch ? 'cubic-bezier(0.22, 0.55, 0.32, 1)' : 'cubic-bezier(0.32, 0.72, 0, 1)',
    fill: 'both'
  })
  modalAnim = closing
  closing.onfinish = () => {
    if (modalAnim !== closing) return
    modal.classList.remove('closing')
    closing.cancel(); modalAnim = null; rawClose()
  }
}
modal.addEventListener('cancel', e => { e.preventDefault(); modal.close() })
modal.addEventListener('click', e => { if (e.target === modal) modal.close() })

// Keep one feed in memory for the current session, never in browser storage.
let savedFeed = null
function cachedFeed() {
  return savedFeed?.session === me ? savedFeed : null
}
function go(k) {
  if (k !== 'feed') {
    feedRequest?.abort()
    if (tab === 'feed') {
      const node = main.querySelector('#feedBody')
      savedFeed = node ? {session:me, node, y:window.scrollY} : null
      if (node?.hasAttribute('aria-busy')) {
        node.removeAttribute('aria-busy')
        const date = node.querySelector('#feedDate')
        if (date) date.value = date.defaultValue
      }
    }
  }
  if (k === 'media') k = mediaTab
  if (k === 'listen' || k === 'read' || k === 'note') mediaTab = k
  const y = k === 'feed' ? cachedFeed()?.y : 0
  tab = k
  render()
  window.scrollTo(0, y ?? 0)
}
// Keep the same focusable buttons and dock indicator across page changes.
function syncNav() {
  const nav = $('nav')
  const navKey = (tab === 'listen' || tab === 'read' || tab === 'note') ? 'media' : tab
  if (!nav.querySelector('button')) {
    nav.innerHTML = Object.keys(labels).map(k => `<button class="${navKey === k ? 'active' : ''}" aria-label="${labels[k]}" title="${labels[k]}" aria-current="${navKey === k ? 'page' : 'false'}" onclick="go('${k}')">${icon(k === 'home' ? 'goal' : k === 'feed' ? 'home' : k === 'growth' ? 'profile' : k)}</button>`).join('')
    return
  }
  const keys = Object.keys(labels)
  nav.querySelectorAll('button').forEach((button, i) => {
    const active = keys[i] === navKey
    button.classList.toggle('active', active)
    if (active !== (button.getAttribute('aria-current') === 'page')) {
      button.setAttribute('aria-current', active ? 'page' : 'false')
    }
  })
}
function render() {
  if (me?.status !== 'active') return;
  syncNav()
  if (tab === 'admin') return dashboard();
  if (tab === 'profile') return openProfile(profileUid)
  if (tab === 'feed') {
    const cached = cachedFeed()
    savedFeed = null
    if (!cached) return feedPage()
    main.replaceChildren(cached.node)
    return
  }
  if (tab === 'growth') return growth()
  if (tab === 'calendar') { main.innerHTML = ''; return }
  if (tab === 'home') return home()
  const groups = [...new Set(db.items.filter(x => x.type === tab).map(x => x.cat).filter(Boolean))]
  const segKeys = ['listen', 'read', 'note'], seg = segKeys.includes(tab) ? `<div class="segment">${segKeys.map(k => `<button class="${tab === k ? 'on' : ''}" aria-pressed="${tab === k}" onclick="go('${k}')" aria-label="${sub[k]}" title="${sub[k]}">${icon(k)}</button>`).join('')}</div>` : ''
  main.innerHTML = `${seg}<div class="row section"><h1>${labels[tab] || sub[tab]}</h1><button class="primary" onclick="edit('${tab}')">${icon('plus')}${['เพิ่มโน้ต', 'เพิ่มคลิป', 'เพิ่มหนังสือ'][types.indexOf(tab)]}</button></div><div class="searchBar"><input id="q" placeholder="ค้นหา" oninput="list()"><select aria-label="หมวดหมู่" id="filter" onchange="list()"><option value="">ทุกหมวด</option>${groups.map(c => '<option>' + esc(c) + '</option>').join('')}</select></div><div id="list"></div>`; list()
}
function count(k, p) { return db.items.filter(x => x.type === k).reduce((a, x) => a + x.log.reduce((b, l) => b + (l.d.startsWith(p) ? l.n : 0), 0), 0) }
const bar = (v, m) => `<progress value="${Math.min(v, m)}" max="${m}"></progress>`
function list() {
  const q = $('#q').value.toLowerCase(), f = $('#filter').value
  $('#list').innerHTML = db.items.filter(x => x.type === tab && (!f || x.cat === f) && [x.title, x.cat, x.body, x.author, x.url].join(' ').toLowerCase().includes(q)).sort((a, b) => Number(!!b.pin) - Number(!!a.pin)).map(x => {
    let id = x.id, src = find(x.src), rem = x.total - x.page, days = Math.round((Date.parse(x.due) - Date.parse(day())) / 86400000) + 1
    return `<article class="item ${tab}"><div class="row"><small>${x.pin ? '★ ' : ''}${esc(x.cat || labels[tab] || sub[tab])}</small><button class="text" onclick="edit('${tab}','${id}')">แก้ไข</button></div><h2>${esc(x.title)}</h2><small>${esc(x.author || src?.title || x.updated)}</small><p class="body">${esc(x.body)}</p>
 ${tab === 'read' && !x.total ? `<p>อ่านแล้ว ${Number(x.page)} หน้า</p>` : tab === 'read' ? `<p>${x.page} / ${x.total} หน้า · ${rem ? Math.floor(x.page / x.total * 100) + '%' : 'อ่านจบแล้ว'}</p>${bar(x.page, x.total)}<small>${rem && x.due ? (days > 0 ? 'อ่านวันละ ' + Math.ceil(rem / days) + ' หน้า เพื่อจบภายใน ' + esc(x.due) : 'เลยกำหนดแล้ว เหลือ ' + rem + ' หน้า') : ''}</small>` : tab === 'listen' ? (x.log.length ? 'ฟังแล้ว ' + x.log.length + ' ครั้ง' : 'ยังไม่ได้ฟัง') : ''}
 <div class="actions">${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${tab === 'listen' ? 'เปิด YouTube' : 'เปิดลิงก์'}</a>` : ''}${tab === 'listen' ? `<button onclick="listen('${id}')">${x.log.length ? 'ฟังซ้ำแล้ว' : 'ฟังจบแล้ว'}</button>${x.log.length ? '<button onclick="undo(this)" data-id="' + id + '">ย้อนครั้งล่าสุด</button>' : ''}` : tab === 'read' && (!x.total || rem) ? `<button onclick="edit('read','${id}',true)">บันทึกการอ่าน</button>` : ''}${tab !== 'note' ? `<button onclick="edit('note','',false,'${id}')">จดบทเรียน</button>` : src ? `<button onclick="edit('${src.type}','${src.id}')">ดูต้นทาง</button>` : ''}</div>${db.items.filter(n => n.src === id).map(n => `<button class="text" onclick="edit('note','${n.id}')">${icon('note')}${esc(n.title)}</button>`).join('')}</article>`
  }).join('') || '<div class="empty">' + icon('leaf') + (q || f ? 'ไม่พบรายการ' : 'ยังไม่มีรายการ กดปุ่มเพิ่มด้านบนเพื่อเริ่มต้น') + '</div>'
}
function show(title, html) {
  modalAnim?.cancel(); modalAnim = null
  if (modal.classList.contains('closing')) modal.classList.add('showing')
  modal.classList.remove('closing')
  const wasOpen = modal.open
  modal.style.translate = ''
  modal.scrollTop = 0
  modal.innerHTML = `<div class="row"><h2>${title}</h2><button aria-label="ปิด" onclick="modal.close()">${icon('close')}</button></div>` + html
  if (!wasOpen) {
    modal.classList.remove('showing')
    modal.classList.add('modalPrep')
    modal.showModal()
    syncMesh()
    const r = modal.getBoundingClientRect()
    let ox = r.width / 2, oy = r.height / 2, dx = 0, dy = 24
    const touch = touchModal()
    if (touch && lastTap) {
      dx = lastTap.x - (r.left + ox)
      dy = lastTap.y - (r.top + oy)
    } else if (lastTap) {
      ox = Math.max(0, Math.min(r.width, lastTap.x - r.left))
      oy = Math.max(0, Math.min(r.height, lastTap.y - r.top))
      dx = Math.max(-160, Math.min(160, lastTap.x - (r.left + r.width / 2))) * 0.45
      dy = Math.max(-220, Math.min(220, lastTap.y - (r.top + r.height / 2))) * 0.45
    }
    modal.style.transformOrigin = ox + 'px ' + oy + 'px'
    requestAnimationFrame(() => {
      if (!modal.open || !modal.classList.contains('modalPrep')) return
      modal.classList.remove('modalPrep')
      modal.classList.add('showing')
      if (!reduceModalMotion() && modal.animate) {
        // Keep the zoom continuous while the content becomes readable early.
        const zoom = (progress, opacity) => ({
          offset: progress, opacity,
          transform: `translate3d(${dx * (1 - progress)}px, ${dy * (1 - progress)}px, 0) scale(${1 - (touch ? 0.48 : 0.36) * (1 - progress)})`
        })
        const opening = modal.animate(touch
          ? [zoom(0, 0), zoom(0.32, 0.94), zoom(1, 1)]
          : [zoom(0, 0), zoom(1, 1)], {
          duration: touch ? 470 : 620,
          easing: touch ? 'cubic-bezier(0.2, 0.72, 0.26, 1)' : 'cubic-bezier(0.16, 1.04, 0.3, 1)',
          fill: 'both'
        })
        modalAnim = opening
        opening.onfinish = () => {
          if (modalAnim === opening) { opening.cancel(); modalAnim = null }
        }
      }
    })
  }
  modal.scrollTop = 0
}
function choose() { show('เพิ่มรายการ', types.map((k, i) => `<button class="choice" onclick="quick('${k}')">${badge(k)}${titles[i]}</button>`).join('')) }
function quick(k) {
  let rows = db.items.filter(x => x.type === k && (k !== 'read' || (x.shelf !== 'done' && (!x.total || x.page < x.total)))); if (k === 'note' || !rows.length) return edit(k)
  show(titles[types.indexOf(k)], `<button class="choice" onclick="edit('${k}')">${icon('plus')}เพิ่ม${k === 'read' ? 'หนังสือ' : 'คลิป'}</button>` + rows.map(x => `<button class="choice" onclick="${k === 'read' ? "edit('read','" + x.id + "',true)" : "modal.close();go('listen');$('#q').value=this.textContent.trim();list()"}">${badge(k)}${esc(x.title)}</button>`).join(''))
}
function checkpointKey(x) {
  return key + '.listen.' + JSON.stringify([me?.guest ? 'guest' : (me?.identity || me?.email || ''), x.id])
}
function validCheckpoint(point, x) {
  return point && point.url === x.url && point.count === x.log.length &&
    Number.isSafeInteger(point.time) && point.time > 0 ? point : null
}
function checkpointData(x) {
  let local = null
  try { local = validCheckpoint(JSON.parse(localStorage.getItem(checkpointKey(x))), x) } catch {}
  const remote = validCheckpoint(x?.listenPos, x)
  if (local && remote) return (Number(local.at) || 0) >= (Number(remote.at) || 0) ? local : remote
  return local || remote
}
function checkpoint(x) {
  return checkpointData(x)?.time || 0
}
function listenTime(t) {
  const pad = n => String(n).padStart(2,'0')
  return (t >= 3600 ? Math.floor(t/3600) + ':' : '') + pad(Math.floor(t/60)%60) + ':' + pad(t%60)
}
function resumeUrl(url, t) {
  if (!t) return url
  try {
    const link = new URL(url)
    if (!/(^|\.)(youtube\.com|youtu\.be)$/i.test(link.hostname)) return url
    link.searchParams.delete('start')
    link.searchParams.set('t', t + 's')
    if (link.hash.startsWith('#t=')) link.hash = ''
    return link.href
  } catch { return url }
}
let currentClip
function transport(x, time) {
  const length = time ? (Number(checkpointData(x)?.duration) || 0) : 0
  const skip = n => `<button type="button" data-step="${n}" aria-label="${n<0?'ย้อน':'ข้าม'} 15 วินาที"><svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true"><path transform="${n>0?'translate(36 0) scale(-1 1)':''}" d="M17 6a13 13 0 1 1-11 8M17 1l-5 5 5 5" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="2"/><text x="18" y="24" text-anchor="middle" fill="currentColor" font-size="13" font-weight="700">15</text></svg></button>`
  return `<div class="gtDeck" data-id="${esc(x.id)}" onclick="clipControl(event,this)">
    <div class="gtVideo"></div>
    <div class="gtSeek" style="--at:${length?Math.min(100,time/length*100):0}%">
      <div class="gtTrack"><i></i></div>
      <input class="gtScrub" type="range" min="0" step="1" value="${time}" max="${length||1}" disabled aria-label="เลื่อนไปยังเวลา">
      <output aria-hidden="true"></output>
    </div>
    <div class="gtTimes"><span>${listenTime(time)}</span><span>${length?listenTime(length):"–:––"}</span></div>
    <div class="gtKeys">${skip(-15)}<button type="button" class="gtPlay" aria-label="${time?'เล่นต่อ':'เล่น'}"><svg width="32" height="32" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M9 4L28 16 9 28Z"/><path d="M7 5h6v22H7zm12 0h6v22h-6z"/></svg></button>${skip(15)}</div></div>`
}
function clipMenu(id) {
  const x = find(id)
  show(esc(x.title), `<button class="choice" onclick="edit('listen','${id}')">แก้ไขคลิป</button>
    <button class="choice" onclick="edit('note','',false,'${id}')">จดบทเรียน</button>
    <button class="choice" onclick="listen('${id}')">${x.log.length?'ฟังซ้ำแล้ว':'ฟังจบแล้ว'}</button>
    ${x.log.length?`<button class="choice" data-id="${id}" onclick="undo(this)">ย้อนครั้งล่าสุด</button>`:''}
    ${x.url?`<a class="choice" target="_blank" rel="noopener noreferrer" href="${esc(resumeUrl(x.url,checkpoint(x)))}">เปิด YouTube</a>`:''}`)
}
function clipControl(event, deck) {
  const button = event.target.closest('button')
  if (!button) return
  const x = find(deck.dataset.id)
  if (!x.url) return edit('listen',x.id)
  const step = Number(button.dataset.step || 0)
  if (currentClip?.deck === deck) return currentClip.command(step)
  let videoId
  try {
    const url = new URL(x.url)
    videoId = url.searchParams.get('v') || url.pathname.split('/').filter(Boolean).pop()
  } catch {}
  if (!/^[\w-]{11}$/.test(videoId || '')) return toast('ตรวจสอบลิงก์ YouTube ในเมนู ⋯')
  currentClip?.stop()
  const host = deck.querySelector('.gtVideo'), play = deck.querySelector('.gtPlay')
  const storage = checkpointKey(x), count = x.log.length
  const initialPoint = checkpointData(x)
  let t = initialPoint?.time || 0, duration = Number(initialPoint?.duration) || 0, player, ready = false, playing = false, ended = false
  let lastSavedTime = validCheckpoint(x.listenPos, x)?.time || 0, lastSavedAt = 0, seekSaveTimer = 0
  const rail=deck.querySelector('.gtSeek'), slider=rail.querySelector('input'), tip=rail.querySelector('output')
  let dragging=false, tipTimer
  function timeline(value,preview=false) {
    rail.style.setProperty('--at',(duration ? Math.min(100,value/duration*100) : 0)+'%')
    slider.max=duration||1
    slider.disabled=!ready || !duration
    slider.value=value
    slider.setAttribute('aria-valuetext',listenTime(value))
    deck.querySelector('.gtTimes span').textContent=listenTime(value)
    if(preview){
      clearTimeout(tipTimer)
      tip.textContent=listenTime(value)
      rail.classList.add('preview')
    }
  }
  function hideTip(){
    clearTimeout(tipTimer)
    tipTimer=setTimeout(()=>rail.classList.remove('preview'),480)
  }
  slider.oninput=()=>{dragging=true;timeline(slider.valueAsNumber,true)}
  slider.onchange=()=>{
    const next=slider.valueAsNumber
    dragging=false
    seek(next-t)
  }
  slider.onpointercancel=slider.onblur=()=>{dragging=false;hideTip();paint()}
  slider.onpointerup=()=>{
    // A drag back to its start can end without a change event.
    requestAnimationFrame(()=>{
      if(dragging && currentClip===session){dragging=false;hideTip();paint()}
    })
  }
  function paint() {
    if(!dragging)timeline(t)
    deck.querySelector('.gtTimes span:last-child').textContent = duration ? listenTime(duration) : '–:––'

    if (playing && !play.classList.contains('playing')) window.gtPop?.(play.querySelector('svg'))
    play.classList.toggle('playing',playing)
    play.setAttribute('aria-label',playing?'พัก':t?'เล่นต่อ':'เล่น')
  }
  function remember() {
    const at = Date.now()
    if (t > 0) x.listenPos = { time: t, duration, url: x.url, count, at }
    else delete x.listenPos
    try {
      if (t) localStorage.setItem(storage,JSON.stringify({time:t,url:x.url,count,duration,at}))
      else localStorage.removeItem(storage)
    } catch {}
    paint()
  }
  function persistClip(force = false, keepalive = false) {
    const changed = force ? t !== lastSavedTime : (Math.abs(t - lastSavedTime) >= 30 && Date.now() - lastSavedAt >= 60000)
    if (!changed) return
    lastSavedTime = t
    lastSavedAt = Date.now()
    saveQuiet(keepalive)
  }
  function sync(persistNow = false) {
    if (!ready || ended || dragging) return
    duration = Math.floor(player.getDuration() || 0)
    t = Math.floor(player.getCurrentTime() || 0)
    remember()
    if (persistNow) persistClip(true)
    else persistClip(false)
  }
  function onPageHide() {
    if (ready && !ended && !dragging) sync(false)
    persistClip(true, true)
  }
  function seek(delta) {
    t = Math.min(duration || Infinity,Math.max(0,t+delta))
    ended=false
    if (ready) player.seekTo(t,true)
    timeline(t,true)
    hideTip()
    remember()
    clearTimeout(seekSaveTimer)
    seekSaveTimer = setTimeout(() => persistClip(true), 1200)
  }
  function stop(opts) {
    if (currentClip!==session) return
    if (ready && !ended && !dragging) sync(false)
    clearTimeout(seekSaveTimer)
    if (opts?.persist !== false) persistClip(true)
    currentClip=null
    slider.disabled=true
    slider.oninput=slider.onchange=slider.onpointerup=slider.onpointercancel=slider.onblur=null
    clearTimeout(timeout);clearInterval(timer);watch.disconnect()
    window.removeEventListener('pagehide',onPageHide)
    player?.destroy?.()
    host.replaceChildren()
    playing=false;paint()
  }
  function fail() {
    if (currentClip!==session) return
    stop()
    toast('เล่นในหน้านี้ไม่ได้ เปิด YouTube ได้ที่เมนู ⋯')
  }
  const session = currentClip = {deck,stop,isPlaying:()=>playing,command(delta) {
    if (delta) seek(delta)
    else if (ready) playing ? player.pauseVideo() : player.playVideo()
  }}
  const watch = new MutationObserver(()=>{if(!deck.isConnected)stop()})
  watch.observe(document.body,{childList:true,subtree:true})
  const timer = setInterval(()=>{if(playing)sync(false)},1000)
  const timeout = setTimeout(fail,15000)
  window.addEventListener('pagehide',onPageHide)
  if (step) {
    seek(step);stop();return
  }
  function boot() {
    if (currentClip!==session || player) return
    const slot = document.createElement('div')
    host.append(slot)
    player = new YT.Player(slot,{videoId,width:'100%',height:'210',
      playerVars:{autoplay:0,controls:0,disablekb:1,fs:0,playsinline:1,rel:0,start:t,origin:location.origin},events:{
        onReady(e){if(currentClip!==session)return;clearTimeout(timeout);ready=true;if(t>0)e.target.seekTo(t,true);e.target.playVideo()},
        onStateChange(e){
          if(currentClip!==session)return
          playing=e.data===1
          if(playing) {
            ended=false
            duration=Math.floor(player.getDuration()||0)
          }
          if(e.data===0){ended=true;t=0;remember();persistClip(true);toast('ฟังจบแล้ว · บันทึกได้ที่ ⋯')}
          else if(e.data===2)sync(true)
          paint()
        },
        onAutoplayBlocked(){toast('แตะเล่นอีกครั้งเพื่อเริ่มฟัง')},
        onError:fail
      }})
  }
  if (window.YT?.Player) boot()
  else {
    const previous = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady=()=>{window.onYouTubeIframeAPIReady=previous;previous?.();boot()}
    const script=document.createElement('script')
    script.src='https://www.youtube.com/iframe_api'
    script.onerror=fail
    document.head.append(script)
  }
}
function listen(id) { currentClip?.stop({ persist: false }); const x = find(id); delete x.listenPos; try { localStorage.removeItem(checkpointKey(x)) } catch {} x.log.push({ d: day(), n: 1 }); touch(x); save('บันทึกการฟังแล้ว') }
function undo(el) { currentClip?.stop({ persist: false }); let x = find(el.dataset.id); delete x.listenPos; try { localStorage.removeItem(checkpointKey(x)) } catch {} x.log.pop(); save('ย้อนการฟังแล้ว') }
function touch(x) { x.updated = day(); db.items = [x, ...db.items.filter(y => y.id !== x.id)] }
const field = (name, label, v = '', attrs = '') => `<label>${label}${attrs.includes('type="number"') ? `<div class="stepper"><button type="button" class="stepBtn" onclick="stepVal(this,-1)" aria-label="ลด ${esc(label)}">−</button><input name="${name}" value="${esc(v)}" ${attrs}><button type="button" class="stepBtn" onclick="stepVal(this,1)" aria-label="เพิ่ม ${esc(label)}">+</button></div>` : `<input name="${name}" value="${esc(v)}" ${attrs}>`}</label>`
function stepVal(btn, dir) {
  const inp = btn.closest('.stepper')?.querySelector('input')
  if (!inp || inp.disabled) return
  const min = inp.min !== '' ? Number(inp.min) : 0, max = inp.max !== '' ? Number(inp.max) : Infinity, step = inp.step !== '' && Number(inp.step) > 0 ? Number(inp.step) : 1
  const cur = inp.value === '' ? min : Number(inp.value)
  const next = Math.min(max, Math.max(min, (Number.isFinite(cur) ? cur : min) + dir * step))
  inp.value = String(next)
  inp.dispatchEvent(new Event('input', { bubbles: true }))
}
function form(title, contents, action, extra = '') { show(title, '<form>' + contents + '<button class="primary">บันทึก</button></form>' + extra); modal.querySelector('form').onsubmit = e => { e.preventDefault(); action(Object.fromEntries(new FormData(e.target))) } }
function validUrl(url) { try { return ['http:', 'https:'].includes(new URL(url).protocol) } catch { return false } }
function readingFields(x, progress) {
  const quick = (days, label) => `<button type="button" class="secondary" data-read-day="${days}">${label}</button>`
  return (progress ? '<b>' + esc(x.title) + ' · อ่านแล้ว ' + Number(x.page || 0) + ' หน้า</b>' : '') +
    field('pagesRead', 'จำนวนหน้าที่อ่าน' + (progress ? 'ครั้งนี้' : ''), '', 'type="number" inputmode="numeric" placeholder="0" min="' + (progress ? '1" required' : '0"')) +
    '<div class="readingDay">' + quick(0,'วันนี้') + quick(-1,'เมื่อวาน') +
    field('readDate','',day(),'aria-label="วันที่อ่าน" type="date" required max="' + day() + '"') + '</div>' +
    '<details id="chapterFields"><summary>รายละเอียดบทและช่วงหน้า</summary>' +
    field('chapter','บทที่อ่าน','','maxlength="80" placeholder="เช่น บท 5"') +
    '<div class="pair">' + ['fromPage','toPage'].map((n,i) => '<label>' + (i ? 'ถึงหน้า' : 'จากหน้า') + '<input type="number" min="1" inputmode="numeric" name="' + n + '"></label>').join('') +
    '</div><small>หน้า 81–90 นับ 10 หน้า</small></details>'
}

function bookFields(x, id) {
  return (id ? field('page','จำนวนหน้าที่อ่านสะสม',x.page || 0,'type="number" min="0" required') : readingFields(x,false)) +
    '<details' + (id ? ' open' : '') + '><summary>ข้อมูลเล่มและเป้าหมาย</summary>' +
    field('author','ผู้เขียน',x.author) + field('total','ความยาวเล่ม (หน้า)',x.total || '','type="number" min="1" placeholder="เว้นว่างได้"') +
    '<div class="actions">' + [7,14,30,0].map(n=>`<button type="button" class="secondary" data-due="${n}">${n ? n+' วัน' : 'ไม่กำหนด'}</button>`).join('') +
    field('due','วันที่อยากอ่านจบ',x.due,'type="date"') + '</details>'
}

function bindReadingFields() {
  const f = modal.querySelector('form').elements
  const shift = n => { const d = new Date(); d.setDate(d.getDate()+n); return day(d) }
  const presets = modal.querySelectorAll('[data-read-day]')
  const mark = () => presets.forEach(btn => {
    const selected = f.readDate.value === shift(+btn.dataset.readDay)
    btn.setAttribute('aria-pressed', String(selected))
    btn.textContent = (selected ? '✓ ' : '') + (+btn.dataset.readDay ? 'เมื่อวาน' : 'วันนี้')
  })
  presets.forEach(btn => { btn.onclick = () => { f.readDate.value = shift(+btn.dataset.readDay); mark() } })
  modal.querySelectorAll('[data-due]').forEach(btn => { btn.onclick = () => {
    f.due.value = +btn.dataset.due ? shift(+btn.dataset.due) : ''
  } })
  if (!f.readDate) return
  mark()
  f.readDate.onchange = mark
  let manual = ''
  f.fromPage.oninput = f.toPage.oninput = () => {
    const a = +f.fromPage.value, b = +f.toPage.value
    if (!f.pagesRead.readOnly) manual = f.pagesRead.value
    f.pagesRead.readOnly = !!(a || b)
    f.pagesRead.closest('.stepper').querySelectorAll('button').forEach(btn => { btn.disabled = f.pagesRead.readOnly })
    f.pagesRead.value = f.pagesRead.readOnly ? (a && b >= a ? b-a+1 : '') : manual
  }
}

function updateReading(x,v) {
  const total = Number(v.total ?? x.total) || 0
  const old = Number(x.page) || 0
  const from = +v.fromPage, to = +v.toPage
  const chapter = v.chapter?.trim()
  if (from || to) {
    if (!from || !to || to < from || (total && to > total)) return 'ตรวจสอบหน้าเริ่มต้นและหน้าสุดท้าย'
    if (x.log.some(l => from <= l.to && to >= l.from)) return 'ช่วงนี้ซ้ำกับที่บันทึกไว้ เลือกเฉพาะหน้าที่ยังไม่ได้บันทึก'
  }
  const page = v.page !== undefined ? +v.page : old + (from ? to-from+1 : Number(v.pagesRead))
  if (chapter && !v.pagesRead && !from) return 'ระบุจำนวนหน้าที่อ่านในบทนี้'
  if (!Number.isSafeInteger(page) || (total && (page > total || x.log.some(l=>l.to>total)))) return 'จำนวนหน้าเกินความยาวเล่ม'
  let diff = page-old
  if (diff > 0) x.log.push({d:v.readDate || day(), n:diff, ...(chapter ? {chapter} : {}), ...(from ? {from,to} : {})})
  while (diff < 0 && x.log.length) {
    const last = x.log.at(-1), n = Math.min(last.n,-diff)
    last.n -= n
    if (last.to) last.to -= n
    diff += n
    if (!last.n) x.log.pop()
  }
  for (const key of ['pagesRead','readDate','chapter','fromPage','toPage']) delete v[key]
  Object.assign(v,{page,total})
}

function readingHistory(x) {
  if (!x.log?.length) return ''
  const groups = new Map()
  for (const l of x.log) {
    const name = l.chapter || 'ไม่ระบุบท'
    if (!groups.has(name)) groups.set(name,[])
    groups.get(name).push(l)
  }
  return '<details><summary>ประวัติการอ่านแยกบท</summary>' + Array.from(groups, ([name,logs]) =>
    '<p><b>' + esc(name) + ' · ' + logs.reduce((n,l)=>n+Number(l.n),0) + ' หน้า</b><br>' +
    logs.map(l=>esc(l.d) + ' · ' + (l.from ? 'หน้า ' + Number(l.from) + '–' + Number(l.to) : Number(l.n) + ' หน้า')).join('<br>') + '</p>').join('') + '</details>'
}

function edit(k, id = '', progress = false, source = '') {
  const srcItem = find(source)
  const x = find(id) || { id: uid(), type: k, log: [], cat: srcItem?.cat || '', url: k === 'note' ? (srcItem?.url || '') : '', src: source }, book = k === 'read', note = k === 'note'
  const cats = [...new Set(db.items.flatMap(it => [it.cat, ...(Array.isArray(it.chapters) ? it.chapters.map(c => c.cat) : [])]).filter(Boolean))]
  const noteChapters = note ? (Array.isArray(x.chapters) && x.chapters.length ? x.chapters : [{ id: uid(), title: x.title || '', cat: x.cat || '', body: x.body || '' }]) : []
  const catChipsHtml = cats.length ? `<div class="noteCatChips" role="group" aria-label="เลือกหมวดหมู่ด่วน">${cats.map(c => `<button type="button" class="choice" data-pick-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''
  const noteCatOpts = note ? [...new Set([...cats, x.cat].filter(Boolean))] : []
  const noteCatHtml = `<div class="noteCatBox" data-note-cat><label>หมวดหมู่<select name="cat"><option value="">ไม่ระบุ</option>${noteCatOpts.map(c => `<option value="${esc(c)}"${c === x.cat ? ' selected' : ''}>${esc(c)}</option>`).join('')}<option value="">+ เพิ่มหมวดหมู่ใหม่</option></select></label></div>`
  const chapterRowHtml = (ch, idx, total) => `<div class="noteChapterRow" data-ch-id="${esc(ch.id || uid())}">
    <div class="noteChapterHead"><b>บทที่ ${idx + 1}</b><button type="button" class="text danger noteDelChap"${total <= 1 ? ' hidden' : ''}>ลบบท</button></div>
    <label>หัวข้อบท<input data-ch-title maxlength="120" value="${esc(ch.title || '')}" placeholder="เช่น การออมเงิน / ความสัมพันธ์"></label>
    <label>หมวดหมู่บท (เว้นว่างใช้หมวดหลัก)<input data-ch-cat list="cats" maxlength="50" value="${esc(ch.cat || '')}" placeholder="เลือกหรือพิมพ์หมวดหมู่"></label>
    <label>สิ่งที่อยากจด<textarea data-ch-body placeholder="วันนี้ได้เรียนรู้อะไรบ้าง">${esc(ch.body || '')}</textarea></label>
  </div>`
  form(progress ? 'บันทึกการอ่าน' : (id ? 'แก้ไข' : 'เพิ่ม') + ({ note: 'โน้ต', listen: 'คลิป', read: 'หนังสือ' })[k],
    progress ? readingFields(x,true) :
      field('title', note ? 'หัวข้อหลัก' : book ? 'ชื่อหนังสือ' : 'ชื่อคลิป (เว้นว่างได้)', x.title, k === 'listen' ? '' : 'required') +
      (book ? bookFields(x,id) : note ? '' : field('url', 'ลิงก์ YouTube', x.url || '', 'type="url" required')) +
      (note ? noteCatHtml : field('cat', k === 'listen' ? 'เพลย์ลิสต์ / หมวดหมู่' : 'หมวดหมู่', x.cat || '', 'list="cats" placeholder="เลือกหรือพิมพ์หมวดใหม่"') + catChipsHtml) + '<datalist id="cats">' + cats.map(c => '<option>' + esc(c) + '</option>').join('') + '</datalist>' +
      (note ? `<div class="noteChaptersWrap"><div class="noteChaptersHead"><b>เนื้อหาแยกบท</b><button type="button" class="secondary noteAddChap">+ เพิ่มบทใหม่</button></div><div class="noteChapters">${noteChapters.map((ch, i) => chapterRowHtml(ch, i, noteChapters.length)).join('')}</div></div><label class="checkInline"><input type="checkbox" name="pin" ${x.pin ? 'checked' : ''}> ปักหมุด</label>` : ''),
    v => {
      v.url = note ? (x.url || '') : (v.url || '').trim()
      v.cat = (v.cat || '').trim()
      if (!note && v.url && (!validUrl(v.url) || k === 'listen' && !/(^|\.)(youtube\.com|youtu\.be)$/i.test(new URL(v.url).hostname))) return alert('กรุณาตรวจสอบลิงก์')
      if (note) {
        const catSel = modal.querySelector('select[name="cat"]')
        const newCatInp = modal.querySelector('[data-new-cat]')
        v.cat = catSel && catSel.selectedIndex === catSel.options.length - 1 ? (newCatInp?.value || '').trim() : (catSel?.value || '').trim()
        const rows = Array.from(modal.querySelectorAll('.noteChapterRow')).map(row => ({
          id: row.dataset.chId || uid(),
          title: (row.querySelector('[data-ch-title]')?.value || '').trim(),
          cat: (row.querySelector('[data-ch-cat]')?.value || '').trim(),
          body: (row.querySelector('[data-ch-body]')?.value || '').trim()
        })).filter((c, i, arr) => arr.length === 1 || c.title || c.body || c.cat)
        const chapters = rows.length ? rows : [{ id: uid(), title: v.title.trim(), cat: v.cat, body: '' }]
        v.chapters = chapters
        v.body = chapters.map(c => (chapters.length > 1 && c.title ? c.title + ': ' : '') + c.body).filter(Boolean).join('\n\n')
        v.title = (v.title || '').trim() || chapters[0]?.title || v.url
        if (!v.title) return alert('กรุณาใส่ชื่อ')
        v.pin = !!v.pin
      } else if (!progress) {
        v.title = v.title.trim() || v.url; if (!v.title) return alert('กรุณาใส่ชื่อ'); v.pin = !!v.pin
      }
      if (book) {
        const error = updateReading(x,v)
        if (error) return alert(error)
      }
      if (!id && note) x.log.push({ d: day(), n: 1 })
      if (book && v.page && (progress || (v.shelf==='want' && v.page>Number(x.page||0)))) v.shelf='reading'
      touch(Object.assign(x, v))
      save()
    }, id && !progress ? `<button class="danger" onclick="removeItem('${id}')">ลบรายการ</button>` : '')
  if (!progress) {
    const catInp = modal.querySelector('input[name="cat"]')
    modal.querySelectorAll('[data-pick-cat]').forEach(btn => {
      btn.onclick = () => { if (catInp) catInp.value = btn.dataset.pickCat }
    })
  }
  if (note) {
    const catSel = modal.querySelector('select[name="cat"]')
    const catBox = modal.querySelector('[data-note-cat]')
    catSel?.addEventListener('change', () => {
      const isNew = catSel.selectedIndex === catSel.options.length - 1
      const existing = modal.querySelector('[data-new-cat]')
      if (isNew && !existing && catBox) {
        const tmp = document.createElement('div')
        tmp.innerHTML = '<label>ชื่อหมวดหมู่ใหม่<input data-new-cat maxlength="50" placeholder="พิมพ์ชื่อหมวดหมู่ใหม่"></label>'
        const lbl = tmp.firstElementChild
        catBox.after(lbl)
        lbl.querySelector('input')?.focus()
      } else if (!isNew && existing) {
        existing.closest('label')?.remove()
      }
    })
  }
  if (note) {
    const wrap = modal.querySelector('.noteChapters')
    const syncChapters = () => {
      const rows = Array.from(wrap.querySelectorAll('.noteChapterRow'))
      rows.forEach((row, idx) => {
        const b = row.querySelector('.noteChapterHead b')
        if (b) b.textContent = 'บทที่ ' + (idx + 1)
        const del = row.querySelector('.noteDelChap')
        if (del) {
          del.hidden = rows.length <= 1
          del.onclick = () => { row.remove(); syncChapters() }
        }
      })
    }
    const addBtn = modal.querySelector('.noteAddChap')
    if (addBtn) {
      addBtn.onclick = () => {
        wrap.insertAdjacentHTML('beforeend', chapterRowHtml({ id: uid(), title: '', cat: '', body: '' }, wrap.children.length, wrap.children.length + 1))
        syncChapters()
        wrap.lastElementChild?.querySelector('[data-ch-title]')?.focus()
      }
    }
    syncChapters()
  }
  if (book) {
    bindReadingFields()
    if (!progress) window.bookExtras?.(x)
  }
}
function removeItem(id) { if (confirm('ลบรายการและสถิติของรายการนี้? โน้ตที่เชื่อมไว้จะยังอยู่')) { db.items = db.items.filter(x => x.id !== id); save('ลบแล้ว') } }

function backup(data = db) { let a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' })); a.download = 'GT-Community-' + day() + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000) }
let date = day(); setInterval(() => { if (me?.status === 'active' && date !== day()) { date = day(); if (tab === 'home' || tab === 'growth') render() } }, 30000)
const all = [...types, 'exercise', 'post', 'frog', 'emotion', 'income'], names = [...titles, 'ออกกำลังกาย', 'ลงคอนเทนต์', 'กินกบ · เอาชนะความกลัว', 'จัดการอารมณ์', 'เพิ่มรายได้'], measures = [...units, 'นาที', 'โพสต์', 'เรื่อง', 'ครั้ง', 'บาท']
Object.assign(paths, { growth: 'M3 20V15H7V20ZM10 20V11H14V20ZM17 20V7H21V20ZM3 10L15 2M10 2H15V6', exercise: 'M3 9V15M6 6V18M6 12H18M18 6V18M21 9V15', post: 'M3 9H8L20 4V19L8 14H3ZM7 14L9 21H12L10 15', frog: 'M2 21L12 7L22 21ZM12 7V2H20L17 4L20 6H12', emotion: 'M12 21L4 13C-3 5 7 0 12 7C17 0 27 5 20 13Z', moon: 'M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401', sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41' })
paths.income = paths.growth
let meshTimer = 0, meshStart = 0
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
function syncMesh() {
  clearTimeout(meshTimer)
  const mesh = $('#bgMesh')
  if (!mesh || document.hidden || modal.open || motionPreference.matches) return
  const now = performance.now()
  if (!meshStart) meshStart = now
  const t = (now - meshStart) / 1000
  const dark = document.documentElement.classList.contains('dark')
  const angle = 90 + Math.sin(t * (dark ? 0.6 : 0.144)) * (dark ? 24 : 5.04)
  mesh.style.setProperty(dark ? '--mesh-dark-angle' : '--mesh-angle', angle + 'deg')
  meshTimer = setTimeout(syncMesh, 90)
}
document.addEventListener('visibilitychange', syncMesh)
motionPreference.addEventListener?.('change', syncMesh)
modal.addEventListener('close', syncMesh)
function theme(dark) { document.documentElement.classList.toggle('dark', dark); let el = $('#theme'); if (el) { el.innerHTML = icon(dark ? 'sun' : 'moon'); el.title = dark ? 'เปลี่ยนเป็นธีมสว่าง' : 'เปลี่ยนเป็นธีมมืด'; el.setAttribute('aria-label', el.title) } $('meta[name="theme-color"]').content = dark ? '#020617' : '#f3f2ec'; meshStart = 0; syncMesh() }
let themeTimer
function toggleTheme() {
  document.documentElement.classList.add('themeFade')
  clearTimeout(themeTimer)
  themeTimer = setTimeout(() => document.documentElement.classList.remove('themeFade'), 560)
  let d = !document.documentElement.classList.contains('dark')
  theme(d)
  try { localStorage.setItem('gtTheme', d ? 'dark' : 'light') } catch { /* storage optional */ }
}
paths.camera = 'M3 7H7L9 4H15L17 7H21V20H3ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13Z'
paths.media = 'M3 14V11A9 9 0 0 1 21 11V14M3 14H7V20H3ZM21 14H17V20H21Z'
paths.calendar = 'M3 5H21V21H3ZM7 3V7M17 3V7M3 10H21'
paths.profile = 'M12 12A4 4 0 1 0 12 4A4 4 0 1 0 12 12M4 21Q4 15 12 15Q20 15 20 21'
paths.custom = 'M12 3l2.6 5.3 5.9.9-4.3 4.2 1 5.9L12 16.5 6.8 19.3l1-5.9-4.3-4.2 5.9-.9Z'
let initialDark = true
try { initialDark = localStorage.getItem('gtTheme') !== 'light' } catch { /* storage optional */ }
theme(initialDark)
const customs = () => Array.isArray(db.custom) ? db.custom : []
const findCustom = id => customs().find(c => c.id === id)
const index = (i, j) => i < 3 ? i + j * 3 : 6 + (i - 3) * 2 + j, goal = (i, j) => db.goals[index(i, j)] || 0
function goals() {
  const presets = [
    ['สายเริ่มต้น', { note: 1, read: 10, exercise: 15 }],
    ['สายอ่าน-เรียนรู้', { read: 20, listen: 1, note: 1 }],
    ['สายลุยครบด้าน', { read: 15, exercise: 30, frog: 1, post: 1 }]
  ]
  const numbers = [[1, 2, 3], [1, 2, 3], [5, 10, 20, 30], [15, 30, 45, 60], [1, 2], [1, 2], [1, 2], [500, 1000, 3000]]
  const active = i => !!(goal(i, 0) || goal(i, 1))
  let draftCustom = customs().map(c => ({ ...c }))
  const renderCustomRows = () => draftCustom.map(c => `<div class="goal customRow" data-cid="${c.id}"><div class="row"><b>${esc(c.name)} · ${esc(c.unit)} <small class="tagPill">${pillars[c.pillar]?.[0] || 'จิตใจ'}</small></b><button type="button" class="danger text" data-del-custom="${c.id}">ลบ</button></div><div class="pair"><label>ต่อวัน<div class="stepper"><button type="button" class="stepBtn" onclick="stepVal(this,-1)" aria-label="ลด ต่อวัน">−</button><input data-cd="${c.id}" type="number" inputmode="numeric" min="0" max="999999999" value="${c.daily || 0}"><button type="button" class="stepBtn" onclick="stepVal(this,1)" aria-label="เพิ่ม ต่อวัน">+</button></div></label><label>ต่อเดือน<div class="stepper"><button type="button" class="stepBtn" onclick="stepVal(this,-1)" aria-label="ลด ต่อเดือน">−</button><input data-cm="${c.id}" type="number" inputmode="numeric" min="0" max="999999999" value="${c.monthly || 0}"><button type="button" class="stepBtn" onclick="stepVal(this,1)" aria-label="เพิ่ม ต่อเดือน">+</button></div></label></div></div>`).join('')
  form('เป้าหมายของฉัน', `<h3>ชุดเป้าหมายแนะนำ</h3>
 <div class="actions">${presets.map(([label], i) => `<button type="button" data-preset="${i}">${label}</button>`).join('')}</div>
 <p class="muted">เลือกด้านที่อยากตั้งเป้า กดซ้ำเพื่อพักเป้าเมื่อบันทึก ประวัติยังอยู่</p>
 <div class="actions goalTopics">${all.map((k, i) => `<button type="button" data-topic="${i}" aria-pressed="${active(i)}" aria-controls="goal-${k}">${names[i]}</button>`).join('')}</div>
 ${all.map((k, i) => `<div class="goal" id="goal-${k}" ${active(i) ? '' : 'hidden'}>
 <b>${names[i]} · ${measures[i]}</b>
 <div class="actions">${numbers[i].map(n => `<button type="button" data-daily="${n}" data-index="${i}">${n.toLocaleString('th-TH')}</button>`).join('')}</div>
 <div class="pair">${['ต่อวัน', 'ต่อเดือน'].map((l, j) => field('v' + index(i, j), l, goal(i, j) || '', 'type="number" inputmode="numeric" min="0" max="999999999" placeholder="ยังไม่ตั้ง"' + (active(i) ? '' : ' disabled'))).join('')}</div></div>`).join('')}
 <h3>เป้าหมายกำหนดเอง (Custom)</h3>
 <div id="customList">${renderCustomRows()}</div>
 <div class="customAdd"><div class="pair"><label>ชื่อหัวข้อ<input id="cName" maxlength="40" placeholder="เช่น นั่งสมาธิ"></label><label>หน่วย<input id="cUnit" maxlength="16" placeholder="เช่น นาที / ครั้ง"></label></div><div class="pair"><label>เชื่อมด้าน KPI<select id="cPillar">${pillars.map(([pName], pi) => `<option value="${pi}">${pName}</option>`).join('')}</select></label><label>เป้าต่อวัน<input id="cDaily" type="number" inputmode="numeric" min="1" max="999999999" value="15"></label></div><button type="button" id="addCustomBtn">${icon('plus')}เพิ่มหัวข้อเป้าหมายเอง</button></div>`, v => {
    db.goals = Array.from({ length: 16 }, (_, i) => Number(v['v' + i] || 0))
    db.custom = draftCustom.map(c => {
      const d = Math.max(0, Math.floor(Number($(`[data-cd="${c.id}"]`)?.value ?? c.daily) || 0))
      const m = Math.max(0, Math.floor(Number($(`[data-cm="${c.id}"]`)?.value ?? c.monthly) || 0))
      return { id: c.id, name: c.name, unit: c.unit, pillar: c.pillar, daily: d, monthly: m }
    })
    save()
  })
  const wireCustom = () => {
    modal.querySelectorAll('[data-del-custom]').forEach(b => b.onclick = () => {
      draftCustom = draftCustom.filter(c => c.id !== b.dataset.delCustom)
      $('#customList').innerHTML = renderCustomRows()
      wireCustom()
    })
  }
  wireCustom()
  $('#addCustomBtn').onclick = () => {
    if (draftCustom.length >= 12) return toast('เพิ่มเป้าหมายกำหนดเองได้สูงสุด 12 หัวข้อ')
    const name = $('#cName').value.trim(), unit = $('#cUnit').value.trim() || 'ครั้ง'
    const pillar = Number($('#cPillar').value || 2)
    const daily = Math.max(1, Math.floor(Number($('#cDaily').value) || 1))
    if (!name) return toast('กรุณาใส่ชื่อหัวข้อ')
    draftCustom.push({ id: 'c_' + uid().replaceAll('-', '').slice(0, 8), name: name.slice(0, 40), unit: unit.slice(0, 16), pillar, daily, monthly: daily * 30 })
    $('#cName').value = ''; $('#cUnit').value = ''
    $('#customList').innerHTML = renderCustomRows()
    wireCustom()
  }
  const topics = modal.querySelectorAll('[data-topic]')
  function expand(i, on, daily) {
    const card = $('#goal-' + all[i])
    topics[i].setAttribute('aria-pressed', String(on))
    card.hidden = !on
    card.querySelectorAll('input').forEach((input, j) => {
      input.disabled = !on
      if (daily !== undefined) input.value = daily * (j ? 30 : 1)
    })
  }
  topics.forEach((btn, i) => btn.onclick = () => expand(i, btn.getAttribute('aria-pressed') !== 'true'))
  modal.querySelectorAll('[data-daily]').forEach(btn => btn.onclick = () => expand(+btn.dataset.index, true, +btn.dataset.daily))
  modal.querySelectorAll('[data-preset]').forEach(btn => btn.onclick = () => {
    for (const [key, n] of Object.entries(presets[btn.dataset.preset][1])) expand(all.indexOf(key), true, n)
  })
}
function record(i, id) {
  if (i < 3) return quick(all[i])
  const x = find(id) || { id: uid(), type: all[i], log: [] }
  form(names[i], field('n', 'จำนวน (' + measures[i] + ')', x.log[0]?.n ?? ([3, 7].includes(i) ? '' : 1), 'type="number" min="1" max="999999999" inputmode="numeric" required') + `<label>${['วันนี้ออกกำลังกายอะไร', 'โพสต์เรื่องอะไร', 'วันนี้กล้าทำอะไร', 'รู้สึกอย่างไร รับมือยังไง', 'รายได้มาจากไหน'][i - 3]}<textarea name="detail" placeholder="จดเพิ่มได้ตามต้องการ">${esc(x.detail)}</textarea></label>`, v => { x.log = [{ d: x.log[0]?.d || day(), n: +v.n }]; x.title = names[i] + ' · ' + Number(v.n).toLocaleString() + ' ' + measures[i]; x.detail = v.detail; touch(x); save() }, id ? `<button class="danger" onclick="removeItem('${id}')">ลบรายการ</button>` : '')
}
function recordCustom(cid, id) {
  const c = findCustom(cid)
  const x = find(id) || { id: uid(), type: cid, log: [] }
  const label = c?.name || 'กิจกรรมกำหนดเอง', unit = c?.unit || 'ครั้ง'
  form(esc(label), field('n', 'จำนวน (' + esc(unit) + ')', x.log[0]?.n ?? (c?.daily || 1), 'type="number" min="1" max="999999999" inputmode="numeric" required') + `<label>รายละเอียดเพิ่มเติม<textarea name="detail" placeholder="จดเพิ่มได้ตามต้องการ">${esc(x.detail)}</textarea></label>`, v => { x.log = [{ d: x.log[0]?.d || day(), n: +v.n }]; x.title = label + ' · ' + Number(v.n).toLocaleString() + ' ' + unit; x.detail = v.detail; touch(x); save() }, id ? `<button class="danger" onclick="removeItem('${id}')">ลบรายการ</button>` : '')
}
function recent(x) {
  let i = all.indexOf(x.type)
  if (i >= 0) return `<button class="recent" onclick="${i < 3 ? "edit('" + x.type + "','" + x.id + "')" : "record(" + i + ",'" + x.id + "')"}">${badge(x.type)}<span>${esc(x.title)}<br><small>${esc(x.detail || x.cat || names[i])} · ${esc(x.log[0]?.d || x.updated)}</small></span></button>`
  const c = findCustom(x.type)
  return `<button class="recent" onclick="recordCustom('${esc(x.type)}','${x.id}')">${badge('custom')}<span>${esc(x.title)}<br><small>${esc(x.detail || c?.name || 'กำหนดเอง')} · ${esc(x.log[0]?.d || x.updated)}</small></span></button>`
}
function activity(i, j, totals) {
  let k = all[i], g = goal(i, j), n = totals ? (totals[k] || 0) : count(k, day().slice(0, j ? 7 : 10)), d = new Date(), left = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate() + 1
  return `<div class="activity ${k}">${badge(k)}<div class="flex1"><div class="row"><b>${names[i]}</b><span>${n.toLocaleString()}${g ? ' / ' + g.toLocaleString() : ''} ${measures[i]}</span></div>${g ? bar(n, g) : ''}${g && j && n < g ? '<small>เหลือเฉลี่ยวันละ ' + Math.ceil((g - n) / left).toLocaleString() + ' ' + measures[i] + '</small>' : ''}</div><button class="plus" aria-label="เพิ่ม${names[i]}" onclick="record(${i})">${icon('plus')}</button></div>`
}
function customActivity(c, j, totals) {
  let k = c.id, g = j ? c.monthly : c.daily, n = totals ? (totals[k] || 0) : count(k, day().slice(0, j ? 7 : 10)), d = new Date(), left = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate() + 1
  return `<div class="activity custom">${badge('custom')}<div class="flex1"><div class="row"><b>${esc(c.name)}</b><span>${n.toLocaleString()}${g ? ' / ' + g.toLocaleString() : ''} ${esc(c.unit)}</span></div>${g ? bar(n, g) : ''}${g && j && n < g ? '<small>เหลือเฉลี่ยวันละ ' + Math.ceil((g - n) / left).toLocaleString() + ' ' + esc(c.unit) + '</small>' : ''}</div><button class="plus" aria-label="เพิ่ม${esc(c.name)}" onclick="recordCustom('${c.id}')">${icon('plus')}</button></div>`
}
function panel(j, totals) {
  const a = all.map((_, i) => i).filter(i => goal(i, j))
  const ac = customs().filter(c => j ? c.monthly : c.daily)
  const body = a.map(i => activity(i, j, totals)).join('') + ac.map(c => customActivity(c, j, totals)).join('')
  return `<article><div class="row"><h2>${j ? 'เป้าหมายเดือนนี้' : 'เป้าหมายวันนี้'}</h2><button class="text" onclick="goals()">${icon('gear')}ตั้งเป้า</button></div>${body || '<div class="empty">' + icon(j ? 'growth' : 'leaf') + (j ? 'ตั้งเป้ารวมทั้งเดือนเมื่อพร้อม' : 'เริ่มจากเรื่องเล็ก ๆ วันละอย่าง') + '<br><button class="text" onclick="goals()">เลือกเป้าหมายของฉัน</button></div>'}</article>`
}
let profileTab = 'log', calMonth = day().slice(0, 7), calDay = day()
const pillars = [
  ['ความคิด', ['note', 'listen', 'read']], ['สุขภาพ', ['exercise']],
  ['จิตใจ', ['emotion', 'frog']], ['การเงิน', ['income']], ['ผลงาน', ['post']]
]
function monthDate(month, offset = 0, n = 1) {
  const [year, m] = month.split('-').map(Number)
  return new Date(year, m - 1 + offset, n)
}
function shiftMonth(offset) {
  calMonth = day(monthDate(calMonth, offset)).slice(0, 7)
  calDay = calMonth === day().slice(0, 7) ? day() : calMonth + '-01'
  growth()
}
function growthStats() {
  const days = new Map(), current = day().slice(0, 7), previous = day(monthDate(current, -1)).slice(0, 7)
  const now = {}, before = {}
  for (const item of db.items) {
    for (const { d, n } of item.log) {
      if (!days.has(d)) days.set(d, {})
      const daily = days.get(d), k = item.type
      daily[k] = (daily[k] || 0) + n
      const totals = d.startsWith(current) ? now : d.startsWith(previous) ? before : null
      if (totals) totals[k] = (totals[k] || 0) + n
    }
  }
  const dailyMap = {}, monthlyMap = {}
  all.forEach((k, i) => { dailyMap[k] = goal(i, 0); monthlyMap[k] = goal(i, 1) || dailyMap[k] * 30 })
  for (const c of customs()) { dailyMap[c.id] = c.daily || 0; monthlyMap[c.id] = c.monthly || (c.daily || 0) * 30 }
  const pillarKeys = pillars.map(([name, keys], pi) => [name, [...keys, ...customs().filter(c => c.pillar === pi).map(c => c.id)]])
  const average = values => values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0
  function score(totals, goalMap) {
    const rows = pillarKeys.map(([name, keys]) => {
      const configured = keys.filter(k => goalMap[k])
      const pct = average(configured.map(k => Math.min(100, 100 * (totals[k] || 0) / goalMap[k])))
      return { name, pct, configured: !!configured.length, logged: keys.some(k => totals[k] > 0) }
    })
    return { rows, pct: Math.round(average(rows.filter(r => r.configured).map(r => r.pct))) }
  }
  const hasDaily = Object.values(dailyMap).some(Boolean)
  const dailyScore = values => hasDaily ? score(values, dailyMap).pct : Math.round(100 * Object.keys(values).length / (all.length + customs().length))
  const t = new Date()
  let streak = 0
  if (!days.has(day(t))) t.setDate(t.getDate() - 1)
  while (days.has(day(t))) { streak++; t.setDate(t.getDate() - 1) }
  return {
    days, monthTotals: now, streak, dailyScore, active: [...days.keys()].filter(d => d.startsWith(current)).length,
    current: score(now, monthlyMap), previous: score(before, monthlyMap),
    hasGoals: Object.values(monthlyMap).some(Boolean), hasPrevious: !!Object.keys(before).length
  }
}
function radarChart({ current, previous, hasPrevious }) {
  function point(i, r) {
    const angle = i * 2 * Math.PI / 5
    return [130 + r * Math.sin(angle), 120 - r * Math.cos(angle)].map(Math.round)
  }
  const points = rows => rows.map((row, i) => point(i, row.pct * .8)).join(' ')
  return `<section class="radarCard"><h2>การเติบโต 5 ด้าน</h2>
 <svg class="radarSvg" viewBox="0 0 260 240" role="img" aria-label="กราฟเรดาร์การเติบโต 5 ด้าน">
 <g fill="none" stroke="var(--line)">
 ${[20, 40, 60, 80].map(r => `<polygon points="${pillars.map((_, i) => point(i, r)).join(' ')}"/>`).join('')}
 ${pillars.map((_, i) => `<path d="M130 120L${point(i, 80)}"/>`).join('')}</g>
 <polygon points="${points(current.rows)}" stroke="var(--ink)" fill="var(--ink)" fill-opacity="0.22"/>
 ${hasPrevious ? `<polygon points="${points(previous.rows)}" stroke="var(--muted)" stroke-dasharray="4 3" fill="none"/>` : ''}
 ${current.rows.map(({ name, pct }, i) => {
    const [x, y] = point(i, 106)
    return `<circle cx="${point(i, pct * .8)[0]}" cy="${point(i, pct * .8)[1]}" r="2" fill="var(--ink)"/><text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" fill="var(--ink)">${name}</text>`
  }).join('')}</svg>
 <small>เส้นทึบ เดือนนี้${hasPrevious ? ' · เส้นประ เดือนก่อน' : ''}</small></section>`
}
function growthCalendar({ days, dailyScore }) {
  const books = db.items.filter(x => x.type === 'read' && x.due?.startsWith(calMonth))
  const first = monthDate(calMonth), length = monthDate(calMonth, 1, 0).getDate()
  const values = days.get(calDay) || {}
  const details = all.map((k, i) => values[k] ? `<p>${names[i]} · ${values[k].toLocaleString('th-TH')} ${measures[i]}</p>` : '').join('') + customs().map(c => values[c.id] ? `<p>${esc(c.name)} · ${values[c.id].toLocaleString('th-TH')} ${esc(c.unit)}</p>` : '').join('')
  const due = books.filter(x => x.due === calDay).map(x => `<p>ครบกำหนดอ่าน · ${esc(x.title)}</p>`).join('')
  return `<section class="calCard"><div class="calHead">
 <button class="text" aria-label="เดือนก่อน" onclick="shiftMonth(-1)">&lt;</button>
 <h2>${first.toLocaleDateString('th-TH', { month: 'long', year: 'numeric' })}</h2>
 <button class="text" aria-label="เดือนถัดไป" onclick="shiftMonth(1)">&gt;</button></div>
 <div class="calGrid">${['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'].map(w => `<span class="calWd">${w}</span>`).join('')}
 ${'<span></span>'.repeat(first.getDay())}
 ${Array.from({ length }, (_, i) => {
    const d = calMonth + '-' + String(i + 1).padStart(2, '0'), logs = days.get(d) || {}
    const pct = dailyScore(logs), deadline = books.some(x => x.due === d)
    const level = (all.some((_, j) => goal(j, 0)) || customs().some(c => c.daily > 0)) ? Math.ceil(pct / 25) : Math.min(4, Object.keys(logs).length)
    return `<button class="calCell lvl${level}${d === calDay ? ' calSelected' : ''}" aria-pressed="${d === calDay}" aria-label="${i + 1} · ${pct}%${deadline ? ' · ครบกำหนดอ่าน' : ''}" onclick="calDay='${d}';growth()">${i + 1}${deadline ? '<span class="dueDot"></span>' : ''}</button>`
  }).join('')}</div>
 <div class="calDetail" aria-live="polite"><h3>${dailyDate(calDay)}</h3>${details || '<small>ยังไม่มีกิจกรรมที่บันทึกไว้</small>'}${due}</div></section>`
}
function kpiView() {
  const stats = growthStats(), { current, previous, hasGoals, hasPrevious, active, streak } = stats
  const delta = current.pct - previous.pct
  const signed = n => (n > 0 ? '+' : '') + n + '%'
  return `<section class="kpiHero"><div class="row"><h2>คะแนนเติบโตเดือนนี้</h2>
 <button class="${hasGoals ? 'text' : 'primary'}" onclick="goals()">ตั้งเป้าหมาย</button></div>
 ${hasGoals ? `<strong class="kpiScore">${current.pct}%</strong>
 <small>${hasPrevious ? `${delta > 0 ? '▲ ' : delta < 0 ? '▼ ' : ''}${signed(delta)} เทียบกับเดือนก่อน` : 'เดือนแรกของการเก็บสถิติ'}</small>` : '<small>ตั้งเป้าหมายเพื่อเริ่มวัดการเติบโต</small>'}
 <div class="kpiStats"><span>ต่อเนื่อง ${streak} วัน</span><span>บันทึกเดือนนี้ ${active} วัน</span></div></section>
 ${radarChart(stats)}${growthCalendar(stats)}
 <section class="kpiList"><h2>ความคืบหน้ารายด้าน</h2>
 ${current.rows.map(({ name, pct, configured }, i) => {
    const prev = previous.rows[i], value = Math.round(pct)
    return `<div class="kpiRow"><div class="row"><strong>${name}</strong>
  ${configured ? `<span>${value}% <small class="tagPill">${prev.logged ? signed(value - Math.round(prev.pct)) : 'ใหม่'}</small></span>` : '<small>ยังไม่ตั้งเป้า</small>'}</div>
  <progress aria-label="${name}" max="100" value="${pct}"></progress></div>`
  }).join('')}</section>`
}

function home() {
  const { days, monthTotals, streak, current } = growthStats()
  main.innerHTML = `<section class="hero ${db.cover ? "custom" : ""}"><button class="coverButton" onclick="editCover()">${icon("camera")}${db.cover ? "เปลี่ยนภาพ" : "ภาพเป้าหมาย"}</button><div class="line">${icon('date')}${new Date().toLocaleDateString('th-TH', { dateStyle: 'full' })}</div><h1>${esc(db.cover?.title || "สวัสดี " + me.nickname + "")}</h1><button class="primary" onclick="showPicker()">${icon('plus')}เพิ่มรายการ</button><div class="heroPct"><strong>${current.pct}%</strong><small>เติบโตเดือนนี้</small></div></section>
 <div class="lower">${panel(0, days.get(day()) || {})}${panel(1, monthTotals)}</div><article class="mt-4"><div class="row"><h2>รายการล่าสุด</h2><small>ต่อเนื่อง ${streak} วัน</small></div>${db.items.slice(0, 5).map(recent).join('') || '<div class="empty">ยังไม่มีรายการวันนี้<br><button class="text" onclick="edit(\'note\')">เขียนโน้ตแรก</button></div>'}</article>`
  coverImage(db.cover)
}
function showPicker() { show('เพิ่มรายการ', all.map((k, i) => `<button class="choice" onclick="record(${i})">${badge(k)}${names[i]}</button>`).join('') + customs().map(c => `<button class="choice" onclick="recordCustom('${c.id}')">${badge('custom')}${esc(c.name)}</button>`).join('')) }
function growth() {
  main.innerHTML = `<section class="profileHead"><div class="initial big">${esc(Array.from(me.nickname || 'G')[0])}</div><div><h2>${esc(me.nickname || 'Guest')}</h2><small>${me.guest ? 'โหมด Guest' : esc(me.email)}</small></div><button class="iconBtn" aria-label="ตั้งค่า" title="ตั้งค่า" onclick="settings()">${icon('gear')}</button></section>${me.guest ? `<button class="primary wide" onclick="openAuth('login')">เข้าสู่ระบบ / สมัครสมาชิก</button>` : ''}${me.admin ? `<button class="choice" onclick="dashboard()">จัดการสมาชิก</button>` : ''}
 <div class="segment mt-4">${[['log', 'บันทึก'], ['kpi', 'KPI เติบโต']].map(([k, label]) => `<button class="${profileTab === k ? 'on' : ''}" aria-pressed="${profileTab === k}" onclick="profileTab='${k}';growth()">${label}</button>`).join('')}</div>
 ${profileTab === 'kpi' ? kpiView() : `<div class="row section"><h2>การเติบโตของฉัน</h2><button class="primary" onclick="goals()">ตั้งเป้าหมาย</button></div><article><h3>กิจกรรมวันนี้</h3>${all.map((_, i) => activity(i, 0)).join('')}${customs().map(c => customActivity(c, 0)).join('')}</article><article class="mt-4"><h3>ประวัติกิจกรรม GT</h3>${db.items.filter(x => !types.includes(x.type)).map(recent).join('') || '<p class="muted">กิจกรรมที่บันทึกเพิ่มเติมจะแสดงที่นี่</p>'}</article>`}`
}

function validCover(c) {
  return c === undefined || (c && typeof c.photo === 'string' && c.photo.length < 900000 && /^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(c.photo) && typeof c.title === 'string' && c.title.length <= 70 && [c.x, c.y].every(n => Number.isInteger(n) && n >= 0 && n <= 100))
}
function coverImage(c, target = main) {
  if (!c) return
  const image = new Image()
  image.className = 'goalPhoto'
  image.alt = 'ภาพเป้าหมายของฉัน'
  image.style.objectPosition = c.x + '% ' + c.y + '%'
  image.src = c.photo
  target.querySelector('.hero').prepend(image)
}
async function compressCover(file, maxBytes = 900000, sizes = [1920, 1440, 1080, 800]) {
  const url = URL.createObjectURL(file)
  try {
    const photo = new Image(); photo.src = url; await photo.decode()
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d')
    for (let size of sizes) {
      const ratio = Math.min(1, size / Math.max(photo.naturalWidth, photo.naturalHeight))
      canvas.width = Math.max(1, Math.round(photo.naturalWidth * ratio)); canvas.height = Math.max(1, Math.round(photo.naturalHeight * ratio))
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(photo, 0, 0, canvas.width, canvas.height)
      const jpeg = canvas.toDataURL('image/jpeg', .84)
      if (jpeg.startsWith('data:image/jpeg;base64,') && jpeg.length < maxBytes) return jpeg
    }
    throw Error()
  } finally { URL.revokeObjectURL(url) }
}
function coverHint(width, height) {
  const w = width <= 600 ? 1200 : 1920
  const h = Math.round(w * height / width / 10) * 10
  return 'ขนาดแนะนำสำหรับจอนี้ ' + w + ' × ' + h + ' พิกเซล'
}
function editCover() {
  const draft = { x: 50, y: 50, title: '', ...db.cover }
  show('ภาพเป้าหมาย', `<p class="muted">เลือกรูปที่อยากเห็นทุกครั้งที่เปิดหน้าวันนี้</p>
 <div id="sample" class="hero"><h1></h1></div>
 <div class="sizeTip"><b id="sizeHint"></b><small>ใช้รูปขนาดอื่นได้ ขอบภาพอาจถูกตัดตามหน้าจอ</small></div>
 <label class="choice pick">${icon('camera')}เลือกรูปจากเครื่อง<input id="photo" type="file" accept="image/*"></label>
 <div role="status" id="feedback" class="muted"></div>
 <label>ข้อความบนภาพ (ไม่บังคับ)<input id="caption" maxlength="70" placeholder="เช่น พาครอบครัวไปเที่ยวญี่ปุ่น" value="${esc(draft.title)}"></label>
 <label id="position">ตำแหน่งภาพ<input type="range" aria-label="ตำแหน่งภาพ" min="0" max="100" value="50"></label>
 <small>รูปจะบันทึกในบัญชีของคุณและไฟล์สำรอง</small>
 <button class="primary" id="applyCover">บันทึกภาพเป้าหมาย</button>
 ${db.cover ? '<button class="danger" id="resetCover">กลับไปใช้ภาพเดิมของแอป</button>' : ''}`)
  const sample = $('#sample'), file = $('#photo'), apply = $('#applyCover'), caption = $('#caption'), slider = $('#position input'), feedback = $('#feedback'), position = $('#position')
  let axis = 'y'
  const ratio = $('main .hero').getBoundingClientRect()
  sample.style.aspectRatio = ratio.width + '/' + ratio.height
  $('#sizeHint').textContent = coverHint(ratio.width, ratio.height)
  function update() {
    sample.querySelector('h1').textContent = caption.value.trim() || 'สวัสดี ' + me.nickname
    const image = sample.querySelector('img')
    if (image) image.style.objectPosition = draft.x + '% ' + draft.y + '%'
  }
  function preview() {
    sample.classList.toggle('custom', !!draft.photo)
    sample.innerHTML = '<h1></h1>'; position.hidden = true; apply.disabled = !draft.photo
    if (draft.photo) {
      const image = new Image(); image.className = 'goalPhoto'
      image.onload = () => {
        axis = image.naturalWidth / image.naturalHeight > ratio.width / ratio.height ? 'x' : 'y'
        position.firstChild.nodeValue = axis === 'x' ? 'เลื่อนภาพซ้าย–ขวา' : 'เลื่อนภาพขึ้น–ลง'
        position.hidden = false; slider.value = draft[axis]
      }
      image.src = draft.photo; sample.prepend(image)
    }
    update()
  }
  caption.oninput = update
  slider.oninput = () => { draft[axis] = Number(slider.value); update() }
  file.onchange = async () => {
    if (!file.files.length) return
    file.disabled = apply.disabled = true; feedback.textContent = 'กำลังเตรียมรูป…'
    try { draft.photo = await compressCover(file.files[0]); draft.x = draft.y = 50; feedback.textContent = ''; preview() }
    catch { feedback.textContent = 'เปิดรูปนี้ไม่ได้ ลองเลือกรูป JPG หรือ PNG ครับ' }
    finally { file.value = ''; file.disabled = false; apply.disabled = !draft.photo }
  }
  apply.onclick = () => { draft.title = caption.value.trim(); if (validCover(draft)) { db.cover = draft; save('เปลี่ยนภาพเป้าหมายแล้ว') } }
  if (db.cover) $('#resetCover').onclick = () => { if (confirm('ลบรูปกับข้อความเป้าหมายแล้วกลับไปใช้ภาพเดิมของแอป?')) { delete db.cover; save('กลับไปใช้ภาพเดิมแล้ว') } }
  preview()
}
const states = { pending: 'รออนุมัติ', active: 'ใช้งานอยู่', suspended: 'ระงับสิทธิ์', rejected: 'ไม่อนุมัติ' }
async function api(action, data = {}, controller = new AbortController(), opts = {}) {
  const timeout = setTimeout(() => controller.abort(), action === 'save' ? 30000 : 15000)
  try {
    const r = await fetch('/api', { signal: controller.signal, method: 'POST', cache: 'no-store', ...(opts.keepalive ? { keepalive: true } : {}), headers: { 'Content-Type': 'application/json', 'X-GT': '1' }, body: JSON.stringify({ action, identity: me?.identity, ...data }) })
    if (!r.ok) { let msg = ''; try { msg = (await r.json())?.message || '' } catch { }; throw Object.assign(new Error(msg), { code: r.status }) }
    return await r.json()
  } catch (e) {
    if (controller.signal.aborted) throw Error('การเชื่อมต่อใช้เวลานาน กรุณาตรวจสอบข้อมูลก่อนลองอีกครั้ง')
    throw e
  } finally {
    clearTimeout(timeout)
  }
}
function leave() { return '<button class="text" onclick="signOut()">ออกจากระบบ</button>' }
async function signOut() {
  let subscription
  try { subscription = await (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription() } catch {}
  try {
    await api('logout', {subscription})
  } catch {
    toast('ออกจากระบบไม่สำเร็จ กรุณาลองใหม่')
    return
  }
  try { await subscription?.unsubscribe() } catch {}
  location.reload()
}
let guestGuideShown = false
function openAuth(mode = 'login') {
  const isReg = mode === 'register'
  show(isReg ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ', `<div class="actions authTabs"><button type="button" class="${!isReg ? 'primary' : ''}" onclick="openAuth('login')">เข้าสู่ระบบ</button><button type="button" class="${isReg ? 'primary' : ''}" onclick="openAuth('register')">สมัครสมาชิกใหม่</button></div><form id="authForm">${field('email', 'อีเมล', '', 'type="email" required maxlength="120" autocomplete="email"')}${field('password', 'รหัสผ่าน (อย่างน้อย 6 ตัวอักษร)', '', 'type="password" required minlength="6" maxlength="128" autocomplete="' + (isReg ? 'new-password' : 'current-password') + '"')}${isReg ? field('nickname', 'ชื่อเล่น', '', 'required maxlength="50" autocomplete="nickname"') + field('ref', 'ผู้แนะนำ (ถ้ามี)', '', 'maxlength="80"') + '<p class="muted">บัญชีแรกที่สมัครจะได้รับสิทธิ์ผู้ดูแล (Admin) ทันที · บัญชีถัดไปจะเข้าสู่สถานะรออนุมัติ</p>' : ''}<p id="authErr" class="errText" role="alert"></p><button class="primary wide">${isReg ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ'}</button></form>`)
  $('#authForm').onsubmit = async e => {
    e.preventDefault()
    const btn = e.target.querySelector('button[type="submit"],button:not([type])')
    const v = Object.fromEntries(new FormData(e.target))
    $('#authErr').textContent = ''
    btn.disabled = true
    if (isReg && guestGuideShown) v.guideShown = true
    try { await api(isReg ? 'register' : 'login', v); location.reload() }
    catch (err) { $('#authErr').textContent = err.message || (isReg ? 'สมัครไม่สำเร็จ กรุณาตรวจสอบข้อมูล' : 'อีเมลหรือรหัสผ่านไม่ถูกต้อง'); btn.disabled = false }
  }
}
function gate(title, content) {
  modal.close()
  for (const s of ['nav', '#members', '#gear']) { const el = $(s); if (el) el.hidden = true }
  main.innerHTML = `<article class="gate"><div class="crest"><i class="mark"></i></div><small>GT COMMUNITY</small><h1>${title}</h1>${content}</article>`
}
async function start() {
  const requested = new URLSearchParams(location.search).has('members')
  try {
    // Start the request immediately, but let the selected view install its renderers first.
    const session = await api('session')
    if (document.readyState === 'loading') {
      await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }))
    }
    savedFeed = null
    me = session
    if (me.guest) {
      if (requested) return gate('เฉพาะผู้ดูแลระบบ', '<p>กรุณาเข้าสู่ระบบด้วยบัญชีผู้ดูแลเพื่อจัดการสมาชิก</p><button class="primary" onclick="openAuth(\'login\')">เข้าสู่ระบบ</button><a href="/">ใช้งานต่อแบบ Guest</a>')
      try {
        const stored = JSON.parse(localStorage.getItem(key + '.guest') || 'null')
        if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
          db = { ...stored, items: Array.isArray(stored.items) ? stored.items : [],
            goals: Array.isArray(stored.goals) ? stored.goals : Array(16).fill(0) }
        }
      } catch { /* Leave unreadable storage untouched on startup. */ }
      $('nav').hidden = false; if ($('#gear')) $('#gear').hidden = false; if ($('#members')) $('#members').hidden = true; render()
      window.showGuestGuide?.()
      return
    }
    if (requested && !me.admin) return gate('เฉพาะเจ้าของระบบ', '<p>บัญชี ' + esc(me.email) + ' ไม่มีสิทธิ์อนุมัติ กรุณาเข้าสู่ระบบด้วยบัญชีผู้ดูแล GT Community</p>' + leave() + '<a href="/">กลับหน้าหลัก</a>')
    if (me.status === 'new') {
      gate('สมัครสมาชิก', `<p>${esc(me.email)}</p><form id="request">${field('nickname', 'ชื่อเล่น', '', 'required maxlength="50" autocomplete="nickname"')}${field('ref', 'ผู้แนะนำ (ถ้ามี)', '', 'maxlength="80"')}<p class="muted">ผู้ดูแลจะเห็นอีเมล ชื่อเล่น และผู้แนะนำเพื่อพิจารณาคำขอ เมื่ออนุมัติแล้ว ข้อมูลการใช้งานจะบันทึกออนไลน์ในบัญชีของคุณ การแชร์สถิติปิดไว้ทุกด้าน</p><button class="primary">ส่งคำขอเข้าใช้งาน</button></form>${leave()}`)
      $('#request').onsubmit = async e => { e.preventDefault(); const v = Object.fromEntries(new FormData(e.target)); if (!v.nickname.trim()) return alert('กรุณาใส่ชื่อเล่น'); try { await api('apply', v); location.reload() } catch { alert('ส่งไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อ') } }
      return
    }
    if (me.status !== 'active') return gate(states[me.status] || 'ตรวจสอบสิทธิ์', `<p>${esc(me.nickname)} · ${esc(me.email)}</p><p>${me.status === 'pending' ? 'ส่งคำขอแล้ว เมื่อผู้ดูแลอนุมัติ คุณจะเริ่มใช้งานได้' : 'กรุณาติดต่อผู้ดูแลหากต้องการสอบถามเรื่องสิทธิ์'}</p><button class="choice" onclick="location.reload()">ตรวจสอบสถานะอีกครั้ง</button>${leave()}`)
    db = me.data || db
    $('nav').hidden = false; if ($('#gear')) $('#gear').hidden = false; if ($('#members')) $('#members').hidden = !me.admin; render()
    if (requested && me.admin) return dashboard()
    if (me.admin && !me.data && localStorage.getItem(key)) legacy()
    else if (me.guidePending && window.showFirstGuide) {
      // A failed claim leaves the guide available on the next visit.
      window.showFirstGuide().catch(() => {})
    }
  } catch {
    gate('เชื่อมต่อไม่ได้', '<button class="primary" onclick="location.reload()">ลองใหม่</button>')
  }
}
function legacy() {
  show('พบข้อมูลเดิมบนเครื่องนี้', `<p>ย้ายสำเนาบันทึก เป้าหมาย และรูปเดิมไปยังบัญชี ${esc(me.email)} เพื่อใช้ข้ามอุปกรณ์ได้ ข้อมูลเดิมยังอยู่ในเครื่อง</p><button class="choice" onclick="importOld()">นำเข้าข้อมูลเดิม</button><button class="choice" onclick="modal.close()">ไว้ภายหลัง</button>`)
}
function importOld() {
  if (me.revision && !confirm('แทนที่ข้อมูลออนไลน์ด้วยข้อมูลเดิมจากเครื่องนี้?')) return
  try { db = JSON.parse(localStorage.getItem(key)); save('นำเข้าข้อมูลแล้ว') } catch { alert('อ่านข้อมูลเดิมไม่ได้') }
}
function saveFailed(error, msg) {
  // The quick-log UI may roll back immediately. Retry and export the attempted data.
  const attempted = db
  const reason = me.guest
    ? 'เครื่องนี้เก็บข้อมูลเพิ่มไม่ได้ ลองตรวจสอบพื้นที่ว่างหรือสิทธิ์จัดเก็บข้อมูล'
    : error.code === 409 ? 'มีการแก้ไขจากอีกหน้าต่าง กรุณาสำรองข้อมูลก่อนโหลดข้อมูลล่าสุด'
      : error.code === 413 ? 'ข้อมูลเกินขนาดที่รองรับ กรุณาสำรองแล้วลดขนาดรูปหรือรายการ'
        : 'ยังยืนยันการบันทึกไม่ได้ ตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง'
  const retry = me.guest || !error.code || error.code >= 500
  show('ยังไม่ได้บันทึก', `<p>${reason}</p>${retry ? '<button class="choice" id="retrySave">ลองบันทึกอีกครั้ง</button>' : ''}<button class="choice" id="exportSave">สำรองข้อมูลที่เพิ่งแก้ไข</button>${me.guest ? '' : '<button class="choice" onclick="location.reload()">โหลดข้อมูลจากบัญชี</button>'}`)
  $('#exportSave').onclick = () => backup(attempted)
  if (retry) $('#retrySave').onclick = async () => {
    if (busy) return
    const previous = db
    db = attempted
    if (!await save(msg)) db = previous
  }
}
// Capture taps and keyboard submits even when the browser does not focus the button.
let saveTrigger
function rememberTrigger(button) {
  saveTrigger = button
  setTimeout(() => { if (saveTrigger === button) saveTrigger = null }, 0)
}
document.addEventListener('click', e => rememberTrigger(e.target.closest('button')), true)
document.addEventListener('submit', e => rememberTrigger(e.submitter), true)

function beginSaveFeedback() {
  const trigger = saveTrigger
  const inDialog = modal.open
  const host = inDialog ? modal : $('#toast')
  const status = document.createElement('span')
  status.id = 'saveStatus'
  status.setAttribute('role', 'status')
  const controls = inDialog ? [...modal.children] : [...document.querySelectorAll('header, nav, main, #focusFloat')]
  const locked = controls.filter(el => !el.inert)
  if (!inDialog) {
    clearTimeout(timer)
    host.classList.remove('hasUndo')
    host.replaceChildren()
  }
  trigger?.setAttribute('aria-busy', 'true')
  locked.forEach(el => { el.inert = true })
  const pending = setTimeout(() => {
    host.append(status)
    status.textContent = 'กำลังบันทึก…'
  }, 350)
  const slow = setTimeout(() => { status.textContent = 'ยังรอการยืนยัน ไม่ต้องกดซ้ำ' }, 2500)
  return () => {
    clearTimeout(pending)
    clearTimeout(slow)
    status.remove()
    trigger?.removeAttribute('aria-busy')
    locked.forEach(el => { el.inert = false })
  }
}
function renderSaved() {
  let finish
  try { finish = window.beforeSavedRender?.() } catch {}
  modal.close()
  render()
  try { finish?.() } catch { /* Feedback must never roll back a successful save. */ }
}
let quietSavePromise = null
async function saveQuiet(keepalive = false) {
  if (!me || me.status !== 'active') return false
  if (me.guest) {
    try { localStorage.setItem(key + '.guest', JSON.stringify(db)) } catch {}
    return true
  }
  if (busy || quietSavePromise) return false
  const task = (async () => {
    try {
      const result = await api('save', { data: db, revision: me.revision }, new AbortController(), { keepalive })
      if (Number.isInteger(result?.revision)) me.revision = result.revision
      return true
    } catch { return false }
    finally { if (quietSavePromise === task) quietSavePromise = null }
  })()
  quietSavePromise = task
  return task
}
let memberSyncing = false, lastMemberSync = 0
function isEditingDraft() {
  if (modal.open || busy || quietSavePromise || currentClip?.isPlaying?.()) return true
  const el = document.activeElement
  if (!el || el === document.body) return false
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)
}
async function syncMemberSession(force = false) {
  if (!me || me.guest || me.status !== 'active' || memberSyncing || document.hidden) return
  if (isEditingDraft()) return
  const now = Date.now()
  if (!force && now - lastMemberSync < 5000) return
  memberSyncing = true
  lastMemberSync = now
  try {
    const session = await api('session')
    if (!me || me.guest) return
    if (session.guest || session.identity !== me.identity || session.status !== 'active') {
      location.reload()
      return
    }
    if (isEditingDraft()) return
    if (Number.isInteger(session.revision) && session.revision > (me.revision ?? -1)) {
      me = session
      db = session.data || { items: [], goals: Array(16).fill(0) }
      savedFeed = null
      if (tab !== 'feed' && tab !== 'profile' && tab !== 'admin') render()
    }
  } catch { /* ignore transient offline errors */ }
  finally { memberSyncing = false }
}
window.addEventListener('focus', () => syncMemberSession(true))
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncMemberSession(true) })
setInterval(() => { if (!document.hidden) syncMemberSession(false) }, 30000)

async function save(msg = 'บันทึกแล้ว') {
  if (quietSavePromise) { try { await quietSavePromise } catch {} }
  if (busy) return false
  if (me.guest) {
    try { localStorage.setItem(key + '.guest', JSON.stringify(db)) }
    catch (error) { saveFailed(error, msg); return false }
    renderSaved(); toast(msg + ' (Guest)')
    return true
  }
  busy = true
  const finishFeedback = beginSaveFeedback()
  try {
    const result = await api('save', { data: db, revision: me.revision })
    me.revision = result.revision
  } catch (e) {
    if ([401, 403].includes(e.code)) { location.reload(); return false }
    saveFailed(e, msg)
    return false
  } finally {
    finishFeedback()
    busy = false
  }
  renderSaved(); toast(msg)
  return true
}
function settings() {
  if (me.guest) {
    show('โปรไฟล์ Guest', `<p>กำลังใช้งานในโหมด Guest (บันทึกข้อมูลเฉพาะในเบราว์เซอร์นี้)</p><button class="primary wide" onclick="openAuth('login')">เข้าสู่ระบบ</button><button class="choice" onclick="openAuth('register')">สมัครสมาชิก</button><button class="choice" onclick="goals()">ตั้งเป้าหมาย</button>`)
    return
  }
  show('บัญชีของฉัน', `<p>${esc(me.nickname)} · ${esc(me.email)}</p><small>บันทึกออนไลน์ เปิดหน้าใหม่เพื่อโหลดข้อมูลล่าสุด</small><button class="choice" onclick="goals()">ตั้งเป้าหมาย</button>${me.admin ? '<button class="choice" onclick="dashboard()">จัดการสมาชิก</button>' : '<button class="choice" onclick="sharing()">เลือกสิ่งที่แชร์กับผู้ดูแล</button>'}${me.admin && localStorage.getItem(key) ? '<button class="choice" onclick="legacy()">นำเข้าข้อมูลเดิมจากเครื่องนี้</button>' : ''}${leave()}`)
}
function sharing() {
  form('เลือกสถิติที่แชร์', `<p>ผู้ดูแลจะเห็นเฉพาะยอดรวมเดือนนี้ของข้อที่เลือก รวมถึงยอดใหม่ที่บันทึกในเดือนนี้ ตามเวลาไทย</p><small>ไม่แสดงข้อความ รูป หรือประวัติรายครั้ง ปิดทุกข้อแล้วบันทึกเพื่อหยุดแชร์ทั้งหมด</small>` + all.map((k, i) => `<label class="line"><input type="checkbox" name="${k}" ${me.share.includes(k) ? 'checked' : ''}>${names[i]} (${measures[i]})</label>`).join(''), async v => {
    try { const share = Object.keys(v); await api('share', { share }); me.share = share; modal.close(); toast(share.length ? 'บันทึกการแชร์แล้ว' : 'หยุดแชร์แล้ว') } catch { alert('บันทึกไม่สำเร็จ กรุณาลองใหม่') }
  })
}
let group = 'pending'
async function dashboard() {
  if (!me.admin) return
  try {
    roster = (await api('list')).members
    modal.close(); tab = 'admin'
    document.querySelectorAll('nav button').forEach(b => { b.classList.remove('active'); b.setAttribute('aria-current', 'false') })
    main.innerHTML = `<div class="row section"><h2>จัดการสมาชิก</h2><button class="text" onclick="dashboard()">รีเฟรช</button></div><div class="actions" id="groups"></div><input type="search" id="lookup" placeholder="ค้นหาชื่อ อีเมล หรือผู้แนะนำ" oninput="membersList()"><div id="results"></div>`
    membersList(); window.scrollTo(0, 0)
  } catch { alert('ดึงรายชื่อไม่ได้ กรุณาโหลดหน้าใหม่') }
}
function membersList() {
  $('#groups').innerHTML = Object.keys(states).map(s => `<button aria-pressed="${group === s}" onclick="group='${s}';membersList()">${states[s]} ${roster.filter(r => r.status === s).length}</button>`).join('')
  const q = $('#lookup').value.trim().toLowerCase()
  $('#results').innerHTML = roster.map((r, i) => {
    if (group !== r.status || ![r.nickname, r.email, r.ref].join(' ').toLowerCase().includes(q)) return ''
    const act = (s, t) => `<button onclick="manage(${i},'${s}','${t}')">${t}</button>`
    return `<article class="item"><h3>${esc(r.nickname)}</h3><p>${esc(r.email)}</p><small>สมัคร ${new Date(r.joined).toLocaleDateString('th-TH')} · ผู้แนะนำ ${esc(r.ref || 'ไม่ระบุ')}</small>${group === 'active' ? '<p>แชร์เดือนนี้ · ' + (r.stats.map(([k, n]) => esc(names[all.indexOf(k)]) + ' ' + Number(n).toLocaleString() + ' ' + measures[all.indexOf(k)]).join(' · ') || 'ไม่ได้แชร์') + '</p>' : ''}<div id="review${i}" class="actions">${group === 'active' ? act('suspended', 'ระงับสิทธิ์') : act('active', group === 'suspended' ? 'เปิดสิทธิ์อีกครั้ง' : 'อนุมัติ')}${group === 'pending' ? act('rejected', 'ปฏิเสธ') : ''}</div></article>`
  }).join('') || '<div class="empty">ไม่มีรายการในกลุ่มนี้</div>'
}
function manage(i, to, title) {
  const r = roster[i]
  if (!me.admin || !r) return
  const card = $('#review' + i)
  card.innerHTML = `<section class="review"><b>ยืนยันการ${title} ${esc(r.nickname)}?</b><p>${esc(r.email)}</p><div class="actions"><button class="accept">ยืนยัน${title}</button><button class="cancel">ยกเลิก</button></div></section>`
  card.querySelector('.cancel').onclick = membersList
  const accept = card.querySelector('.accept')
  accept.onclick = async () => {
    if (accept.disabled) return
    card.querySelectorAll('button').forEach(b => b.disabled = true)
    accept.textContent = 'กำลังบันทึก…'
    try {
      const result = await api('manage', { target: r.uid, from: r.status, to })
      if (!result.ok) throw Error()
      group = to
      await dashboard()
      toast(title + 'แล้ว')
    } catch (e) {
      const msg = ({ 401: 'กรุณาเข้าสู่ระบบอีกครั้ง', 403: 'กรุณาเปิดด้วยบัญชีเจ้าของระบบ', 409: 'สถานะเปลี่ยนไปแล้ว กรุณาตรวจสอบรายชื่อใหม่' })[e.code] || 'ยังยืนยันผลไม่ได้ กรุณาตรวจสอบสถานะก่อนกดซ้ำ'
      card.innerHTML = '<p role="alert">' + msg + '</p><a href="/?members=1">โหลดสถานะล่าสุด</a>'
    }
  }
  card.scrollIntoView({ block: 'nearest' })
}
window.addEventListener('pageshow', e => { if (e.persisted) location.reload() })
start()

function reportRows(stats) {
  return Object.entries(stats).map(([k, n]) => {
    const i = all.indexOf(k)
    return `<div class="reportStat">${badge(k)}<span>${names[i]}</span><b>${Number(n).toLocaleString()} ${measures[i]}</b></div>`
  }).join('')
}
function dailyDate(d) { return new Date(d + 'T12:00:00+07:00').toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Bangkok' }) }
function authorLink(a) {
  return `<button class="authorLink" data-uid="${esc(a.author)}" onclick="openProfile(this.dataset.uid)"><span class="initial">${esc(Array.from(a.nickname)[0])}</span>${esc(a.nickname)}${a.mine ? ' · คุณ' : ''}</button>`
}
function postActions(p) {
  return `<button class="heart" aria-pressed="${!!p.liked}" onclick="togglePostLike(this,'${p.id}',${!p.liked})">${icon('heart')}${p.liked ? 'ถูกใจแล้ว' : 'ถูกใจ'} · ${p.likes}</button><span class="metaCount">${icon('comment')} ${p.commentCount ?? p.comments.length} ความคิดเห็น</span>`
}
let profileUid, returnDate, returnY
function backToFeed() {
  tab = 'feed'
  feedPage(returnDate, returnY)
}
async function openProfile(targetUid) {
  const y = tab === 'profile' ? window.scrollY : 0
  if (tab === 'feed') {
    returnDate = $('#feedDate')?.value || ''
    returnY = window.scrollY
  }
  tab = 'profile'
  profileUid = targetUid
  main.innerHTML = `<button class="text" onclick="backToFeed()">← กลับ</button><section id="memberProfile" aria-live="polite">กำลังโหลด…</section>`
  const page = $('#memberProfile')
  try {
    const data = await api('profile', { target: targetUid })
    if (!page.isConnected || tab !== 'profile') return
    const joined = new Date(data.joined).toLocaleDateString('th-TH', { dateStyle: 'long', timeZone: 'Asia/Bangkok' })
    page.innerHTML = `<div class="profileHead"><span class="initial big">${esc(Array.from(data.nickname)[0])}</span><div><h1>${esc(data.nickname)}</h1><small>เข้าร่วมเมื่อ ${joined}</small></div></div>
   <p>${data.postCount} โพสต์ · ได้รับ ${data.totalLikes} ถูกใจ</p>
   <div class="feedStream">${data.posts.map(p => `<article class="report postCard"><div class="row"><small>${postTime(p.created)}</small>${p.tag ? `<span class="tagPill">${esc(p.tag)}</span>` : ''}</div><p class="body postBody">${esc(p.body)}</p><div class="row">${postActions(p)}</div></article>`).join('') || '<p class="empty">ยังไม่มีโพสต์</p>'}</div>`
    window.scrollTo(0, y)
  } catch (e) {
    page.className = 'errText'
    page.textContent = e.code === 404 ? 'ไม่พบสมาชิก' : 'โหลดโปรไฟล์ไม่สำเร็จ'
  }
}
function reportCard(r) {
  const time = new Date(r.updated).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' })
  return `<article class="report"><div class="line">${authorLink(r)}<div><small>อัปเดต ${time} น.</small></div></div><div class="stats">${reportRows(r.stats)}</div><div class="row">${r.mine ? `<small class="metaCount">${icon('heart')} ${r.hearts} กำลังใจ</small>` : `<button class="heart" aria-pressed="${!!r.liked}" onclick="cheer(this,'${r.id}',${!r.liked})">${icon('heart')}${r.liked ? 'ส่งแล้ว' : 'ให้กำลังใจ'} · ${r.hearts}</button>`}${me.admin || r.mine ? `<button class="text danger" onclick="withdraw('${r.id}',${!!r.mine})">${r.mine ? 'ถอนโพสต์' : 'นำออก'}</button>` : ''}</div></article>`
}
function postTime(iso) {
  const d = new Date(iso)
  return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', timeZone: 'Asia/Bangkok' }) + ' · ' + d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' }) + ' น.'
}
function commentHtml(c) {
  return `<div class="commentItem"><div class="row">${authorLink(c)}<small>${postTime(c.created)}${me.admin || c.mine ? ` · <button class="text miniBtn" onclick="removeComment('${c.id}',this)">ลบ</button>` : ''}</small></div><p class="body">${esc(c.body)}</p></div>`
}
function postCard(p) {
  const comments = (p.comments || []).map(commentHtml).join('')
  return `<article class="report postCard"><div class="line">${authorLink(p)}<div class="flex1"><div class="row">${p.tag ? `<span class="tagPill">${esc(p.tag)}</span>` : ''}</div><small>${postTime(p.created)}</small></div></div><p class="body postBody">${esc(p.body)}</p><div class="row">${postActions(p)}${me.admin || p.mine ? `<button class="text danger" onclick="removePost('${p.id}',this)">ลบโพสต์</button>` : ''}</div><div class="commentsBox">${comments}<form class="commentForm" onsubmit="submitComment(event,'${p.id}')"><input name="body" aria-label="ความคิดเห็น" maxlength="280" placeholder="${me.guest ? 'เข้าสู่ระบบเพื่อแสดงความคิดเห็น...' : 'เขียนความคิดเห็น (เฉพาะข้อความ)...'}" required><button type="submit">ส่ง</button></form></div></article>`
}
async function submitPost(e) {
  e.preventDefault()
  if (me.guest) { openAuth('login'); return toast('กรุณาเข้าสู่ระบบหรือสมัครสมาชิกเพื่อโพสต์ข้อความ') }
  const formEl = e.target, btn = formEl.querySelector('button[type="submit"]')
  const v = Object.fromEntries(new FormData(formEl))
  if (!v.body.trim()) return toast('กรุณาพิมพ์ข้อความก่อนโพสต์')
  if (posting) return
  posting = true
  btn.disabled = true
  try {
    await api('createPost', v)
    if (draft.body === v.body && draft.tag === v.tag) {
      draft.body = ''; draft.tag = ''
      if ($('.composer form')) { $('.composer form').reset(); restoreComposer() }
    }
    if (tab === 'feed') await feedPage($('#feedDate')?.value || '')
    toast('โพสต์ข้อความแล้ว')
  } catch (err) { toast(err.message || 'โพสต์ไม่สำเร็จ') }
  finally {
    posting = false
    btn.disabled = false
    const current = $('.composer button[type="submit"]')
    if (current) current.disabled = false
  }
}
function syncCommentCount(card) {
  const box = card?.querySelector('.commentsBox'), meta = card?.querySelector('.metaCount')
  if (box && meta) meta.innerHTML = `${icon('comment')} ${box.querySelectorAll('.commentItem').length} ความคิดเห็น`
}
async function togglePostLike(btn, id, like) {
  if (me.guest) { openAuth('login'); return toast('กรุณาเข้าสู่ระบบเพื่อกดถูกใจ') }
  btn.disabled = true
  try {
    const r = await api('likePost', { id, like })
    const liked = !!r.liked
    btn.setAttribute('aria-pressed', String(liked))
    btn.setAttribute('onclick', `togglePostLike(this,'${id}',${!liked})`)
    btn.innerHTML = `${icon('heart')}${liked ? 'ถูกใจแล้ว' : 'ถูกใจ'} · ${r.likes ?? 0}`
    if (liked) window.gtPop?.(btn.querySelector("svg"))
  } catch { toast('กดถูกใจไม่สำเร็จ') }
  finally { btn.disabled = false }
}
async function submitComment(e, id) {
  e.preventDefault()
  if (me.guest) { openAuth('login'); return toast('กรุณาเข้าสู่ระบบเพื่อแสดงความคิดเห็น') }
  const formEl = e.target, btn = formEl.querySelector('button[type="submit"]')
  const body = new FormData(formEl).get('body')?.toString().trim() || ''
  if (!body || btn.disabled) return
  btn.disabled = true
  try {
    const r = await api('commentPost', { id, body })
    if (r.comment) {
      formEl.insertAdjacentHTML('beforebegin', commentHtml(r.comment))
      syncCommentCount(formEl.closest('.postCard'))
    }
    if (formEl.elements.body.value.trim() === body) formEl.reset()
    toast('ส่งความคิดเห็นแล้ว')
  }
  catch (err) { toast(err.message || 'ส่งความคิดเห็นไม่สำเร็จ') }
  finally { btn.disabled = false }
}
async function removePost(id, btn) {
  if (!confirm('ลบโพสต์นี้?')) return
  try { await api('deletePost', { id }); const card = btn?.closest('.postCard'); if (card) card.remove(); else await feedPage($('#feedDate')?.value || ''); toast('ลบโพสต์แล้ว') }
  catch { toast('ลบโพสต์ไม่สำเร็จ') }
}
async function removeComment(id, btn) {
  if (!confirm('ลบความคิดเห็นนี้?')) return
  try { await api('deleteComment', { id }); const item = btn?.closest('.commentItem'), card = item?.closest('.postCard'); if (item) { item.remove(); syncCommentCount(card) } else await feedPage($('#feedDate')?.value || ''); toast('ลบความคิดเห็นแล้ว') }
  catch { toast('ลบความคิดเห็นไม่สำเร็จ') }
}
// A date change only replaces the reports. Keep the composer and threads mounted.
let feedRequest = null
let posting = false
const draft = { body: '', tag: '' }
main.addEventListener('input', e => {
  if (!e.target.closest('.composer')) return
  const form = e.target.form
  draft.body = form.elements.body.value
  draft.tag = form.elements.tag.value
})
function restoreComposer() {
  const form = $('.composer form')
  form.elements.body.value = draft.body
  if (draft.tag) form.elements.tag.value = draft.tag
  $('#postLen').textContent = draft.body.length + ' / 500'
  form.querySelector('button[type="submit"]').disabled = posting
}
function dailyMarkup(data) {
  return document.documentElement.classList.contains('v2')
    ? `<div class="v2Section"><h2 lang="en">Daily Progress</h2><small>${data.rows.length} รายงาน</small></div>
        <div class="feedTools v2FeedTools"><input aria-label="วันที่ในฟีด" type="date" max="${data.today}" value="${data.date}" id="feedDate" onchange="feedPage(this.value, undefined, true)"><button type="button" class="secondary" onclick="feedPage('', undefined, true)">วันนี้</button><button type="button" class="secondary" onclick="feedPage($('#feedDate').value)">รีเฟรช</button></div>
        <div class="v2RecentHead"><b>${dailyDate(data.date)}</b></div>
        <div class="reports v2Reports">${data.rows.map(reportCard).join('')}</div>
        ${data.rows.length ? '' : `<div class="v2GroupCard"><div class="empty">${icon('feed')}<span>ยังไม่มีใครแชร์ผลในวันนี้</span></div></div>`}
      `
    : `<div class="row section"><h2 lang="en">Daily Progress</h2><small>${data.rows.length} รายงาน</small></div><div class="feedTools"><input aria-label="วันที่ในฟีด" type="date" max="${data.today}" value="${data.date}" id="feedDate" onchange="feedPage(this.value, undefined, true)"><button onclick="feedPage('', undefined, true)">วันนี้</button><button onclick="feedPage($('#feedDate').value)">รีเฟรช</button></div><div class="row"><b>${dailyDate(data.date)}</b></div><div class="reports">${data.rows.map(reportCard).join('')}</div>${data.rows.length ? '' : '<article class="empty">' + icon('feed') + 'ยังไม่มีใครแชร์ผลในวันนี้</article>'}`
}
function feedMarkup(data, posted, posts) {
  return document.documentElement.classList.contains('v2')
    ? `<section id="feedBody">
        <div class="v2ViewHead"><h1 lang="en">Feed</h1><div class="v2HeadActions"><button type="button" class="choice v2AdminBtn" onclick="openGroups()">${icon('goal')}กลุ่มชาเลนจ์</button><button type="button" class="primary" id="shareReport" onclick="composeReport()">${posted ? 'อัปเดตผลวันนี้' : 'แชร์ผลวันนี้'}</button></div></div>
        <article class="composer v2Composer"><form onsubmit="submitPost(event)"><div class="row mb-2"><b>เขียนโพสต์ใหม่</b><select name="tag" aria-label="หมวดหมู่โพสต์" class="tagSelect"><option value="แชร์ไอเดีย">แชร์ไอเดีย</option><option value="เป้าหมาย">เป้าหมาย</option><option value="รีวิวหนังสือ">รีวิวหนังสือ</option><option value="คำถาม">คำถาม</option><option value="">ทั่วไป</option></select></div><textarea name="body" maxlength="500" placeholder="${me.guest ? 'ทดลองอ่านฟีดได้ทันที หรือเข้าสู่ระบบเพื่อโพสต์ข้อความของคุณ...' : 'วันนี้ได้เรียนรู้อะไร หรือมีเป้าหมายอะไรอยากแชร์กับเพื่อนๆ?'}" oninput="$('#postLen').textContent=this.value.length+' / 500'" required></textarea><div class="row composerActions"><small id="postLen">0 / 500</small><button type="submit" class="primary">${me.guest ? 'เข้าสู่ระบบเพื่อโพสต์' : 'โพสต์ข้อความ'}</button></div></form></article>
        <div class="feedStream v2FeedStream">${posts.map(postCard).join('') || `<div class="v2GroupCard"><div class="empty">${icon('feed')}<span>ยังไม่มีโพสต์ข้อความในคอมมูนิตี้</span></div></div>`}</div>
        <div id="dailySection">${dailyMarkup(data)}</div></section>`
    : `<section id="feedBody"><div class="row"><h1>ฟีด GT</h1><button class="primary" id="shareReport" onclick="composeReport()">${posted ? 'อัปเดตผลวันนี้' : 'แชร์ผลวันนี้'}</button></div><article class="composer"><form onsubmit="submitPost(event)"><div class="row mb-2"><b>เขียนโพสต์ใหม่</b><select name="tag" aria-label="หมวดหมู่โพสต์" class="tagSelect"><option value="แชร์ไอเดีย">แชร์ไอเดีย</option><option value="เป้าหมาย">เป้าหมาย</option><option value="รีวิวหนังสือ">รีวิวหนังสือ</option><option value="คำถาม">คำถาม</option><option value="">ทั่วไป</option></select></div><textarea name="body" maxlength="500" placeholder="${me.guest ? 'ทดลองอ่านฟีดได้ทันที หรือเข้าสู่ระบบเพื่อโพสต์ข้อความของคุณ...' : 'วันนี้ได้เรียนรู้อะไร หรือมีเป้าหมายอะไรอยากแชร์กับเพื่อนๆ?'}" oninput="$('#postLen').textContent=this.value.length+' / 500'" required></textarea><div class="row composerActions"><small id="postLen">0 / 500</small><button type="submit" class="primary">${me.guest ? 'เข้าสู่ระบบเพื่อโพสต์' : 'โพสต์ข้อความ'}</button></div></form></article><div class="feedStream">${posts.map(postCard).join('') || '<article class="empty">' + icon('feed') + 'ยังไม่มีโพสต์ข้อความในคอมมูนิตี้</article>'}</div><div id="dailySection">${dailyMarkup(data)}</div></section>`
}
function feedSkeleton() { return `<div class="v2FeedSkel" style="pointer-events:none" aria-label="กำลังโหลดฟีด"><div class="v2SkelCard"></div><div class="v2SkelCard"></div><div class="v2SkelCard"></div></div>` }
async function feedPage(date = '', scrollY, reportsOnly = false) {
  const current = $('#feedBody')
  const partial = !!current && reportsOnly
  const y = scrollY ?? (date || partial ? window.scrollY : 0)
  feedRequest?.abort()
  const request = new AbortController()
  feedRequest = request
  if (!current) main.innerHTML = !document.documentElement.classList.contains('v2')
    ? '<div class="empty">กำลังโหลดฟีด…</div>'
    : feedSkeleton()
  else current.setAttribute('aria-busy', 'true')
  try {
    const data = await api('feed', { date, reportsOnly: partial }, request)
    if (tab !== 'feed' || feedRequest !== request) return
    const posted = data.today === data.date && data.rows.some(r => r.mine)
    if (partial && current.isConnected) {
      $('#dailySection').innerHTML = dailyMarkup(data)
      $('#shareReport').textContent = posted ? 'อัปเดตผลวันนี้' : 'แชร์ผลวันนี้'
    } else {
      main.innerHTML = feedMarkup(data, posted, data.posts || [])
      restoreComposer()
    }
    window.scrollTo(0, y)
  } catch {
    if (tab !== 'feed' || feedRequest !== request) return
    if (current?.isConnected) {
      const input = $('#feedDate')
      input.value = input.defaultValue
      toast('โหลดไม่สำเร็จ ยังแสดงข้อมูลเดิมอยู่')
    } else main.innerHTML = `<div class="v2FeedError"><b>โหลดฟีดไม่สำเร็จ</b><p class="muted">กรุณาตรวจสอบการเชื่อมต่อแล้วลองใหม่</p><div class="actions"><button type="button" class="secondary" onclick="feedPage()">ลองใหม่อีกครั้ง</button><button type="button" class="text" onclick="location.reload()">ตรวจสอบสิทธิ์อีกครั้ง</button></div></div>`
  } finally {
    if (feedRequest === request) {
      feedRequest = null
      current?.removeAttribute('aria-busy')
    }
  }
}
async function composeReport() {
  if (me.guest) { openAuth('login'); return toast('กรุณาเข้าสู่ระบบหรือสมัครสมาชิกเพื่อแชร์ผลเข้าฟีด') }
  let data
  try { data = await api('feed', {}) } catch { return toast('โหลดข้อมูลไม่ได้ กรุณาลองใหม่') }
  const mine = data.rows.find(r => r.mine), today = data.today
  const available = all.slice(0, 7).filter(k => count(k, today) > 0)
  if (!available.length) return show('แชร์ผลวันนี้', `<p>ยังไม่มีผลที่แชร์ได้สำหรับวันที่ ${dailyDate(today)} ตามเวลาไทย ลองบันทึกกิจกรรมก่อนครับ</p><button class="choice" onclick="showPicker()">บันทึกกิจกรรม</button>`)
  show('เลือกผลที่จะแชร์', `<p class="muted">สมาชิกที่ผ่านอนุมัติจะเห็นชื่อเล่นและยอดที่คุณเลือกเท่านั้น ไม่มีข้อความส่วนตัว รูป หรือรายได้</p>${available.map(k => `<label class="reportStat"><input type="checkbox" value="${k}" ${mine?.stats[k] ? 'checked' : ''}><span>${names[all.indexOf(k)]}</span><b>${count(k, today)} ${measures[all.indexOf(k)]}</b></label>`).join('')}<button class="primary wide" id="reviewPost">ดูตัวอย่าง</button>`)
  const draft = modal.innerHTML
  function wire() {
    $('#reviewPost').onclick = () => {
      const chosen = [...modal.querySelectorAll('input:checked')].map(el => el.value)
      if (!chosen.length) { $('#reviewPost').textContent = 'เลือกอย่างน้อย 1 รายการเพื่อดูตัวอย่าง'; return }
      show('ตัวอย่างก่อนแชร์', `<h3>${esc(me.nickname)}</h3><small>${dailyDate(today)} · เวลาไทย</small><div class="stats">${reportRows(Object.fromEntries(chosen.map(k => [k, count(k, today)])))}</div><p class="muted">สมาชิก GT ทุกคนที่ผ่านอนุมัติจะเห็นรายงานนี้ ${mine ? 'รายงานนี้จะแทนที่โพสต์เดิมของวันนี้' : ''} ยอดจะไม่เปลี่ยนจนกว่าคุณจะแชร์ใหม่</p><button id="sendPost" class="primary wide">${mine ? 'ยืนยันอัปเดตรายงาน' : 'ยืนยันแชร์เข้าฟีด'}</button><button id="editPost" class="wide">กลับไปเลือกใหม่</button>`)
      $('#editPost').onclick = () => { modal.innerHTML = draft; modal.querySelectorAll('input').forEach(el => el.checked = chosen.includes(el.value)); wire() }
      $('#sendPost').onclick = async e => {
        const btn = e.currentTarget; btn.disabled = true
        try { await api('publish', { chosen, date: today, revision: me.revision }); modal.close(); go('feed'); toast('แชร์ผลวันนี้แล้ว') }
        catch (err) { show('แชร์ไม่สำเร็จ', '<p>' + (err.code === 409 ? 'วันหรือข้อมูลเปลี่ยนไป กรุณาโหลดใหม่และตรวจยอดอีกครั้ง' : 'กรุณาตรวจสอบการเชื่อมต่อและสิทธิ์สมาชิก') + '</p><button class="choice" onclick="location.reload()">โหลดใหม่</button>') }
      }
    }
  }
  wire()
}
async function cheer(btn, id, like) {
  if (me.guest) { openAuth('login'); return toast('กรุณาเข้าสู่ระบบเพื่อส่งกำลังใจ') }
  btn.disabled = true
  try {
    const r = await api('cheer', { id, like })
    const liked = !!r.liked
    btn.setAttribute('aria-pressed', String(liked))
    btn.setAttribute('onclick', `cheer(this,'${id}',${!liked})`)
    btn.innerHTML = `${icon('heart')}${liked ? 'ส่งแล้ว' : 'ให้กำลังใจ'} · ${r.hearts ?? 0}`
    if (liked) window.gtPop?.(btn.querySelector("svg"))
  } catch { toast('ส่งกำลังใจไม่สำเร็จ') }
  finally { btn.disabled = false }
}
function withdraw(id, mine) {
  show(mine ? 'ถอนโพสต์ของคุณ?' : 'นำโพสต์นี้ออกจากฟีด?', `<p>รายงานและกำลังใจจะหายจากฟีด ข้อมูลที่บันทึกไว้ส่วนตัวยังอยู่ครบ</p><button class="danger wide" id="removeReport">ยืนยันนำออก</button><button class="wide" onclick="modal.close()">ยกเลิก</button>`)
  $('#removeReport').onclick = async e => {
    e.currentTarget.disabled = true
    try { await api('withdraw', { id }); modal.close(); await feedPage($('#feedDate').value); toast('นำออกแล้ว') }
    catch { show('นำออกไม่สำเร็จ', 'กรุณารีเฟรชฟีดแล้วลองใหม่') }
  }
}
