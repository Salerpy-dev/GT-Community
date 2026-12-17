/* GT Community v2 — Sanctuary Edition (Apple HIG + Behavioral Psychology) */
;(() => {
  const LOW_KEY = 'gtLowEnergy'
  const FOCUS_KEY = 'gtFocusToday'
  const FOCUS_PRESETS = [15, 25, 45, 50]
  const BREAK_MINS = 5
  const STARTER_PRESETS = [
    { label: 'สายเริ่มต้น', desc: 'จดบันทึก 1 · อ่าน 10 หน้า · ออกกำลังกาย 15 นาที', goals: { note: 1, read: 10, exercise: 15 } },
    { label: 'สายอ่าน-เรียนรู้', desc: 'อ่าน 20 หน้า · ฟังคลิป 1 · จดบันทึก 1', goals: { read: 20, listen: 1, note: 1 } },
    { label: 'สายลุยครบด้าน', desc: 'อ่าน 15 · ออกกำลังกาย 30 น. · กินกบ 1 · คอนเทนต์ 1', goals: { read: 15, exercise: 30, frog: 1, post: 1 } }
  ]

  let audioCtx = null, lastSnapshot = null, v2Saving = false
  let lowEnergy = false
  try { lowEnergy = localStorage.getItem(LOW_KEY) === '1' } catch { /* storage optional */ }
  paths.check = 'M5 13l4 4L19 7'
  paths.chevron = 'M6 9l6 6 6-6'
  paths.clock = 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z'
  paths.ghost = 'M12 3a7 7 0 0 0-7 7v10.5l2.33-1.75 2.34 1.75L12 18.75l2.33 1.75 2.34-1.75L19 20.5V10a7 7 0 0 0-7-7ZM9.5 10.5h.01M14.5 10.5h.01'

  const playTick = complete => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext
      if (!Ctx) return
      if (!audioCtx) audioCtx = new Ctx()
      if (audioCtx.state === 'suspended') audioCtx.resume()
      const now = audioCtx.currentTime
      const osc = audioCtx.createOscillator()
      const gain = audioCtx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(complete ? 660 : 520, now)
      osc.frequency.exponentialRampToValueAtTime(complete ? 880 : 620, now + 0.055)
      gain.gain.setValueAtTime(0.055, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075)
      osc.connect(gain); gain.connect(audioCtx.destination)
      osc.start(now); osc.stop(now + 0.08)
    } catch { /* audio optional */ }
  }

  const scaledDaily = g => (!g ? 0 : lowEnergy ? Math.max(1, Math.ceil(g * 0.2)) : g)

  const greeting = () => {
    const h = new Date().getHours()
    return h < 12 ? 'อรุณสวัสดิ์ ' : h < 17 ? 'สวัสดีตอนบ่าย ' : h < 21 ? 'สวัสดีตอนเย็น ' : 'ค่ำคืนที่ดี '
  }

  const quickStep = (k, unit, target, cur) => {
    if (Number.isSafeInteger(db.quickSteps?.[k]) && db.quickSteps[k]>0) return db.quickSteps[k]
    const rem = target > 0 ? Math.max(0, target - cur) : 0
    if (k === 'read') return target ? Math.max(1, Math.min(5, rem || 1)) : 5
    if (k === 'exercise' || unit === 'นาที') return target ? Math.max(1, Math.min(10, rem || 5)) : 10
    if (k === 'income' || unit === 'บาท') return target ? Math.max(1, Math.min(100, rem || 100)) : 100
    return 1
  }

  const stepLabel = (step, unit) => {
    const shortUnit = unit === 'นาที' ? ' น.' : unit === 'หน้า' ? ' ห.' : ''
    return `+${step.toLocaleString()}${shortUnit}`
  }

  const motionOK = () => !matchMedia('(prefers-reduced-motion: reduce)').matches && !focusRunning
  window.gtPop = el => {
    if (el && motionOK()) el.animate?.([{transform:'scale(.84)'},{transform:'scale(1.14)',offset:.55},{transform:'scale(1)'}], {duration:330,easing:'ease-out'})
  }
  function celebrate(check, dayComplete) {
    window.gtPop(check.querySelector('svg'))
    const burst = document.createElement('span')
    burst.className = dayComplete ? 'gtBurst gtDayBurst' : 'gtBurst'
    burst.setAttribute('aria-hidden','true')
    check.append(burst)
    const count = dayComplete ? 12 : 8
    for (let i=0; i<count; i++) {
      const ray = document.createElement('i')
      burst.append(ray)
      const angle = 'rotate('+i*360/count+'deg)'
      ray.animate([
        { transform:angle+' translateY(-12px) scale(.4)', opacity:0 },
        { transform:angle+' translateY(-21px)', opacity:1, offset:.35 },
        { transform:angle+' translateY(-30px) scale(.35)', opacity:0 }
      ], {duration:dayComplete ? 740 : 580, delay:dayComplete ? i%2*130 : 0, easing:'ease-out'})
    }
    setTimeout(()=>burst.remove(),dayComplete ? 900 : 610)
  }
  function savedElements() {
    const map = new Map()
    for (const node of main.querySelectorAll('.v2Check[data-qkey],[data-saved-id]')) {
      const el = node.closest('.v2Row') || node
      const bar = el.querySelector('.pBar')
      const key = node.dataset.qkey ? 'goal:'+node.dataset.qkey : 'item:'+node.dataset.savedId
      map.set(key,{node,el,top:node.dataset.qkey ? el.getBoundingClientRect().top : 0,max:bar?.getAttribute('aria-valuemax'),n:Number(bar?.getAttribute('aria-valuenow')),
        label:el.textContent,pinned:el.classList.contains('pinned')})
    }
    return map
  }
  window.beforeSavedRender = () => {
    const previous = savedElements()
    return () => {
      const current = savedElements()
      const goals = [...current].filter(([,item]) => item.node.dataset.qkey)
      const dayComplete = goals.length === previous.size &&
        goals.every(([k,item]) => item.max && previous.get(k)?.max === item.max && item.n >= Number(item.max)) &&
        goals.some(([k,item]) => previous.get(k).n < item.n)
      if (dayComplete) {
        const stack = main.querySelector('.v2Stack')
        stack.dataset.dayComplete = 'true'
        queueMicrotask(() => {
          if (stack.isConnected && !$('#v2UndoBtn')) $('#toast').textContent = dayMessage
        })
      }
      if (!motionOK()) return
      if (dayComplete) main.querySelector('.v2Closure,.v2ClosureDone')?.animate(
        [{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],
        {duration:450,delay:240,fill:'backwards',easing:'ease-out'})

      for (const [key,item] of current) {
        const old = previous.get(key)
        const {node,el,max,n} = item
        if (old && node.dataset.qkey && old.max === max && old.top !== item.top && Math.abs(old.top-item.top)<innerHeight) {
          el.animate([{transform:'translateY('+(old.top-item.top)+'px)'},{transform:'translateY(0)'}],
            {duration:300,delay:400,fill:'backwards',easing:'cubic-bezier(.25,.75,.25,1)'})
        }
        if (old && max && old.max === max && n > old.n) {
          el.querySelector('.pFill')?.animate([{transform:'scaleX('+old.n/n+')'}, {transform:'scaleX(1)'}],
            {duration:490,easing:'cubic-bezier(.2,.75,.22,1)'})
          if (n >= Number(max) && node.dataset.qkey) celebrate(node, dayComplete)
        }
        if (node.hasAttribute('data-saved-id') && (!old || old.label !== item.label || old.pinned !== item.pinned)) {
          el.animate([{transform:'translateY(5px)',opacity:.72},{transform:'translateY(0)',opacity:1}],{duration:290,easing:'ease-out'})
          if (item.pinned && !old?.pinned) window.gtPop(el.querySelector('.notePin svg'))
        }
      }
    }
  }

  const validTime = value => typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value) ? value : ''
  const timeField = k => `<label>ทำให้เสร็จก่อน<input type="time" data-gt-time="${esc(k)}" value="${validTime(db.goalTimes?.[k])}"></label>`
  function todoItems() {
    if (!Array.isArray(db.todos)) return []
    return db.todos.filter(t => typeof t?.id === 'string' && /^[a-f0-9-]{36}$/.test(t.id) &&
      typeof t.done === 'boolean' && typeof t.title === 'string' && t.title.trim() && t.title.length <= 120 && (t.due === '' || (typeof t.due === 'string' &&
      /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(t.due) && Number.isFinite(Date.parse(t.due)))))
      .sort((a,b) => (a.due || '9999-12-31T24:00').localeCompare(b.due || '9999-12-31T24:00'))
  }

  function combineToday(goals) {
    const today = day()
    const tasks = todoItems().filter(t => !t.done && t.due.slice(0,10) <= today).map(t => ({
      k:'todo.' + t.id, name:t.title, time:t.due.slice(11), todo:true,
      rank:t.due || today + 'T24:00', late:!!t.due && t.due.slice(0,10) < today
    }))
    const rank = e => e.rank || today + 'T' + (e.time || '24:00')
    return tasks.concat(goals).sort((a,b) => rank(a).localeCompare(rank(b)))
  }

  const POPULAR_TASKS = ['อ่านหนังสือ 20 น.', 'ออกกำลังกาย 30 น.', 'สรุปงานวันนี้', 'วางแผนพรุ่งนี้']
  const dismissedDueAlerts = new Set()
  let dueAlertTimer = null
  const dueAlertKey = t => `${t.id}@${t.due}`

  function activeDueTasks(now = Date.now()) {
    return todoItems().filter(t => !t.done && t.due && Date.parse(t.due) <= now && !dismissedDueAlerts.has(dueAlertKey(t)))
  }

  function updateDueAlert() {
    const alertBox = $('#gtDueAlert')
    if (!alertBox) return false
    const due = activeDueTasks()
    const textEl = alertBox.querySelector('span')
    if (due.length) {
      if (textEl) textEl.textContent = `ถึงเวลาแล้ว ${due.length} งาน · ${due[0].title}`
      alertBox.hidden = false
    } else {
      alertBox.hidden = true
    }
    return true
  }

  function clearDueAlertTimer() {
    if (dueAlertTimer !== null) {
      clearTimeout(dueAlertTimer)
      dueAlertTimer = null
    }
  }

  function scheduleDueAlert() {
    clearDueAlertTimer()
    if (!$('#gtDueAlert')) return
    const now = Date.now()
    let nextTs = Infinity
    for (const t of todoItems()) {
      if (t.done || !t.due || dismissedDueAlerts.has(dueAlertKey(t))) continue
      const ts = Date.parse(t.due)
      if (Number.isFinite(ts) && ts > now && ts < nextTs) nextTs = ts
    }
    if (!Number.isFinite(nextTs)) return
    const delay = Math.max(0, Math.min(2147483647, nextTs - now))
    dueAlertTimer = setTimeout(() => {
      dueAlertTimer = null
      if (!updateDueAlert()) return
      scheduleDueAlert()
    }, delay)
  }

  window.addEventListener('pagehide', clearDueAlertTimer)

  function freeSlotsToday(items = todoItems(), limit = 4) {
    const today = day()
    const taken = new Set(items.filter(t => !t.done && t.due.startsWith(today + 'T')).map(t => t.due.slice(11, 16)))
    const now = new Date()
    let mins = Math.ceil((now.getHours() * 60 + now.getMinutes() + 1) / 30) * 30
    const slots = []
    while (mins < 24 * 60 && slots.length < limit) {
      const hh = String(Math.floor(mins / 60)).padStart(2, '0')
      const mm = String(mins % 60).padStart(2, '0')
      const slot = `${hh}:${mm}`
      if (!taken.has(slot)) slots.push(`${today}T${slot}`)
      mins += 30
    }
    return slots
  }

  function nextFreeSlot(items = todoItems()) {
    const todaySlot = freeSlotsToday(items, 1)[0]
    if (todaySlot) return todaySlot
    const taken = new Set(items.filter(t => !t.done && t.due).map(t => t.due.slice(0, 16)))
    const pad2 = n => String(n).padStart(2, '0')
    const base = new Date()
    base.setHours(0, 0, 0, 0)
    for (let offset = 1; offset <= 365; offset++) {
      const d = new Date(base)
      d.setDate(base.getDate() + offset)
      const dateStr = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
      for (let mins = 0; mins < 24 * 60; mins += 30) {
        const candidate = `${dateStr}T${pad2(Math.floor(mins / 60))}:${pad2(mins % 60)}`
        if (!taken.has(candidate)) return candidate
      }
    }
    const d = new Date(base)
    d.setDate(base.getDate() + 1)
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T00:00`
  }

  function todoHtml() {
    const list = todoItems(), pending = list.filter(t => !t.done), done = list.filter(t => t.done)
    const dueNow = activeDueTasks()
    const row = t => {
      const isLate = !t.done && !!t.due && Date.parse(t.due) < Date.now()
      const label = t.due && (t.due.slice(0,10) === day() ? 'วันนี้' : new Date(t.due).toLocaleDateString('th-TH',{day:'numeric',month:'short',year:t.due.slice(0,4)===day().slice(0,4)?undefined:'numeric'}))
      return `<div class="todoRow${isLate ? ' is-late' : ''}" data-task="${esc(t.id)}">
        <button class="todoToggle text" type="button" role="checkbox" aria-checked="${!!t.done}" aria-label="${esc(t.title)}"><span>${icon('check')}</span></button>
        <button class="todoEdit text" type="button" aria-label="แก้ไข ${esc(t.title)}">${esc(t.title)}${label ? `<small>${isLate ? '<span class="tbLate">เลยกำหนด</span> ' : ''}${label} · ${t.due.slice(11)}</small>` : ''}</button></div>`
    }
    return `<section id="gtTodo" aria-labelledby="todoHeading">
      <div class="v2Section"><h2 id="todoHeading" lang="en">To-Do</h2><small class="muted">${pending.length ? 'เหลือ '+pending.length+' งาน' : done.length ? 'เรียบร้อยทุกงาน' : ''}</small></div>
      <div class="gtDueAlert" id="gtDueAlert" role="status"${dueNow.length ? '' : ' hidden'}>
        <span>${dueNow.length ? `ถึงเวลาแล้ว ${dueNow.length} งาน · ${esc(dueNow[0].title)}` : ''}</span>
        <button type="button" class="text" id="gtDueDismiss" aria-label="ปิดการแจ้งเตือน">รับทราบ</button>
      </div>
      <div class="todoSheet todoComposer" id="todoComposer">
      <form id="todoForm">
        <input id="todoTitle" aria-label="ชื่องาน" maxlength="120" required placeholder="เพิ่มงานที่อยากทำ" autocomplete="off" enterkeyhint="done">
        <label class="todoDate">${icon('date')}<input id="todoDue" type="datetime-local" aria-label="กำหนดวันและเวลา" max="9999-12-31T23:59"></label>
        <button id="todoAdd" class="primary" type="submit" aria-label="เพิ่มงาน">${icon('plus')}</button>
        <button id="todoClear" hidden type="button" class="text"></button>
      </form>
      <div class="todoChips" role="group" aria-label="งานยอดนิยม">${POPULAR_TASKS.map(p => `<button type="button" class="todoChip" data-todo-chip="${esc(p)}">${esc(p)}</button>`).join('')}</div>
      ${pending.map(row).join('')}
      ${done.length ? `<details class="todoDone"><summary>เสร็จแล้ว · ${done.length}</summary>${done.map(row).join('')}</details>` : ''}
      </div></section>`
  }

  function timeBoxHtml() {
    const today = day()
    const all = todoItems()
    const boxed = all.filter(t => !t.done && t.due && t.due.slice(0, 10) <= today)
    const freeSlots = boxed.length ? freeSlotsToday(all, 4) : []
    const itemHtml = t => {
      const isLate = Date.parse(t.due) < Date.now()
      return `<div class="tbItem${isLate ? ' is-late' : ''}" draggable="true" data-tb-id="${esc(t.id)}" data-tb-due="${esc(t.due)}">
        <button type="button" class="tbTimeBtn" draggable="false" data-tb-reschedule="${esc(t.id)}" aria-label="เปลี่ยนเวลา ${esc(t.title)}">${esc(t.due.slice(11, 16))}</button>
        <span class="tbTitle">${esc(t.title)}</span>
        ${isLate ? '<span class="tbLate">เลยกำหนด</span>' : '<span class="tbDragHint" aria-hidden="true">⋮⋮</span>'}
      </div>`
    }
    const slotHtml = due => `<div class="tbSlot" data-tb-slot="${esc(due)}">
      <span class="tbSlotTime">${esc(due.slice(11, 16))}</span>
      <span class="tbSlotLabel">ช่วงว่าง · วางเพื่อเลื่อนมาเวลานี้</span>
    </div>`
    return `<section id="gtTimeBox" class="gtTimeBox" aria-labelledby="timeBoxHeading">
      <div class="v2Section"><h2 id="timeBoxHeading">ตารางเวลาวันนี้</h2><small class="muted">${boxed.length ? 'แตะเวลาหรือลากเพื่อเลื่อน' : 'เพิ่มงานเพื่อจัดลงช่วงว่าง 30 นาที'}</small></div>
      <div class="tbList">${boxed.length ? boxed.map(itemHtml).join('') + freeSlots.map(slotHtml).join('') : '<p class="tbEmpty">ยังไม่มีงานในตารางเวลาวันนี้</p>'}</div>
    </section>`
  }

  function monthTrendHtml(days, current) {
    const today = day()
    const y = Number(today.slice(0, 4)), m = Number(today.slice(5, 7)), dMax = Number(today.slice(8, 10))
    const prevDate = new Date(y, m - 2, 1)
    const py = prevDate.getFullYear(), pm = prevDate.getMonth() + 1
    const pmDays = new Date(py, pm, 0).getDate()
    const compDays = Math.min(dMax, pmDays)
    const pad2 = n => String(n).padStart(2, '0')
    const curPts = []
    let curSum = 0, prevSum = 0, prevLogged = 0
    for (let d = 1; d <= dMax; d++) {
      const cKey = `${y}-${pad2(m)}-${pad2(d)}`
      const cPct = todayStats(days.get(cKey) || {}).pct
      curPts.push(cPct)
      if (d <= compDays) {
        curSum += cPct
        const pKey = `${py}-${pad2(pm)}-${pad2(d)}`
        if (days.has(pKey)) {
          prevLogged++
          prevSum += todayStats(days.get(pKey) || {}).pct
        }
      }
    }
    const hasComp = prevLogged > 0
    const curAvg = compDays ? Math.round(curSum / compDays) : 0
    const prevAvg = compDays ? Math.round(prevSum / compDays) : 0
    const delta = curAvg - prevAvg
    const trendCls = !hasComp || delta === 0 ? 'is-flat' : delta > 0 ? 'is-up' : 'is-down'
    const deltaText = !hasComp
      ? 'ยังไม่มีข้อมูลเปรียบเทียบเดือนก่อน'
      : `${delta > 0 ? '+' : ''}${delta} จุดเปอร์เซ็นต์ เทียบ ${compDays} วันแรกเดือนก่อน`
    const w = 160, h = 36
    const pts = curPts.map((v, i) => {
      const x = curPts.length > 1 ? (i / (curPts.length - 1)) * w : w
      const yPos = h - (Math.max(0, Math.min(100, v)) / 100) * (h - 6) - 3
      return `${x.toFixed(1)},${yPos.toFixed(1)}`
    }).join(' ')
    return `<section id="gtMonthTrend" class="gtMonthTrend" aria-label="แนวโน้มรายเดือน">
      <div class="gtTrendHead">
        <div class="gtTrendStat"><strong>${current.pct}%</strong><small>ความคืบหน้าเดือนนี้</small></div>
        <span class="gtTrendDelta ${trendCls}">${esc(deltaText)}</span>
      </div>
      <svg class="gtTrendSvg ${trendCls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
        <polyline class="gtTrendLine" fill="none" points="${pts}" />
      </svg>
    </section>`
  }

  function wireTodos() {
    const form = $('#todoForm'), date = $('#todoDue'), clear = $('#todoClear'), titleInput = $('#todoTitle'), composer = $('#todoComposer')
    const dismissBtn = $('#gtDueDismiss')
    if (dismissBtn) dismissBtn.onclick = () => {
      activeDueTasks().forEach(t => dismissedDueAlerts.add(dueAlertKey(t)))
      updateDueAlert()
      scheduleDueAlert()
    }
    updateDueAlert()
    scheduleDueAlert()
    if (titleInput && composer) {
      titleInput.onfocus = () => composer.classList.add('is-zoomed')
      titleInput.onblur = () => { if (!titleInput.value.trim()) composer.classList.remove('is-zoomed') }
    }
    main.querySelectorAll('[data-todo-chip]').forEach(chip => {
      chip.onclick = () => {
        if (!titleInput) return
        titleInput.value = chip.dataset.todoChip || ''
        if (composer) composer.classList.add('is-zoomed')
        titleInput.focus()
      }
    })
    clear.onclick = () => { date.value = ''; clear.hidden = true }
    date.oninput = () => {
      clear.hidden = !date.value
      if (date.value) clear.textContent = new Date(date.value).toLocaleString('th-TH',{dateStyle:'medium',timeStyle:'short'}) + ' ×'
    }
    form.onsubmit = e => {
      e.preventDefault()
      const title = titleInput.value.trim()
      if (!title) return titleInput.focus()
      const due = date.value || nextFreeSlot()
      runV2Save(() => {
        db.todos = [...todoItems(), {id:uid(),title,due,done:false}]
      },'เพิ่มงานแล้ว')
    }
    const tasks = new Map(todoItems().map(t => [t.id,t]))
    form.parentElement.querySelectorAll('.todoRow').forEach(row => {
      const task = tasks.get(row.dataset.task)
      if (!task) return
      const toggle = row.querySelector('.todoToggle')
      toggle.onclick = () => {
        if (busy || v2Saving) return
        const msg = task.done ? 'กลับมาอยู่ในรายการแล้ว' : 'เสร็จไปอีกหนึ่งงาน'
        toggle.setAttribute('aria-checked', String(!task.done))
        runV2Save(() => { task.done = !task.done },msg,{undoMsg:msg})
      }
      row.querySelector('.todoEdit').onclick = () => {
        show('แก้ไขงาน', `<form id="todoEditor">
          <label>ชื่องาน<input id="todoName" required maxlength="120" value="${esc(task.title)}"></label>
          <label>กำหนดวันและเวลา<input type="datetime-local" id="todoTime" max="9999-12-31T23:59" value="${esc(task.due)}"></label>
          <button class="primary" type="submit">บันทึก</button>
          <button class="text danger" type="button" id="todoRemove">ลบงาน</button></form>`)
        $('#todoEditor').onsubmit = e => {
          e.preventDefault()
          const title = $('#todoName').value.trim()
          if (!title) return $('#todoName').focus()
          runV2Save(() => { task.title = title; task.due = $('#todoTime').value },'แก้ไขงานแล้ว')
        }
        $('#todoRemove').onclick = () => runV2Save(() => {
          db.todos = todoItems().filter(t => t !== task)
        },'ลบงานแล้ว',{undoMsg:'ลบงานแล้ว'})
      }
    })
    let dragId = null
    const tbList = main.querySelector('.tbList')
    main.querySelectorAll('.tbItem').forEach(item => {
      const id = item.dataset.tbId
      const task = tasks.get(id)
      if (!task) return
      const btn = item.querySelector('[data-tb-reschedule]')
      if (btn) {
        btn.onclick = () => {
          const curTime = task.due.slice(11, 16) || '09:00'
          const curDay = task.due.slice(0, 10) || day()
          show('เลื่อนเวลา', `<form id="tbRescheduleForm">
            <label>เวลาใหม่ (${esc(task.title)})<input type="time" id="tbQuickTime" step="60" required value="${esc(curTime)}"></label>
            <div class="actions">
              <button type="button" class="secondary" data-tb-shift="30">+30 นาที</button>
              <button type="button" class="secondary" data-tb-shift="60">+1 ชม.</button>
            </div>
            <button class="primary wide" type="submit">บันทึกเวลา</button>
          </form>`)
          modal.querySelectorAll('[data-tb-shift]').forEach(sBtn => {
            sBtn.onclick = () => {
              const base = new Date(task.due || `${curDay}T${curTime}`)
              base.setMinutes(base.getMinutes() + Number(sBtn.dataset.tbShift))
              const nextDue = `${base.getFullYear()}-${String(base.getMonth()+1).padStart(2,'0')}-${String(base.getDate()).padStart(2,'0')}T${String(base.getHours()).padStart(2,'0')}:${String(base.getMinutes()).padStart(2,'0')}`
              runV2Save(() => { task.due = nextDue }, 'เลื่อนเวลาแล้ว')
            }
          })
          $('#tbRescheduleForm').onsubmit = ev => {
            ev.preventDefault()
            const val = ($('#tbQuickTime').value || '').slice(0, 5)
            if (!validTime(val)) return
            runV2Save(() => { task.due = `${curDay}T${val}` }, 'เลื่อนเวลาแล้ว')
          }
        }
      }
      item.ondragstart = ev => {
        dragId = id
        item.classList.add('is-dragging')
        tbList?.classList.add('is-dragging-any')
        ev.dataTransfer?.setData('text/plain', id)
      }
      item.ondragover = ev => {
        ev.preventDefault()
        item.classList.add('is-drop-target')
      }
      item.ondragleave = () => item.classList.remove('is-drop-target')
      item.ondrop = ev => {
        ev.preventDefault()
        item.classList.remove('is-drop-target')
        const fromId = dragId || ev.dataTransfer?.getData('text/plain')
        if (!fromId || fromId === id) return
        const fromTask = tasks.get(fromId)
        if (!fromTask) return
        const tmpDue = fromTask.due
        runV2Save(() => {
          fromTask.due = task.due
          task.due = tmpDue
        }, 'สลับเวลาแล้ว')
      }
      item.ondragend = () => {
        dragId = null
        item.classList.remove('is-dragging')
        tbList?.classList.remove('is-dragging-any')
        main.querySelectorAll('.tbItem.is-drop-target, .tbSlot.is-drop-target').forEach(el => el.classList.remove('is-drop-target'))
      }
    })
    main.querySelectorAll('[data-tb-slot]').forEach(slot => {
      slot.ondragover = ev => {
        ev.preventDefault()
        slot.classList.add('is-drop-target')
      }
      slot.ondragleave = () => slot.classList.remove('is-drop-target')
      slot.ondrop = ev => {
        ev.preventDefault()
        slot.classList.remove('is-drop-target')
        const fromId = dragId || ev.dataTransfer?.getData('text/plain')
        const targetDue = slot.dataset.tbSlot
        if (!fromId || !targetDue) return
        const fromTask = tasks.get(fromId)
        if (!fromTask || fromTask.due === targetDue) return
        runV2Save(() => { fromTask.due = targetDue }, 'เลื่อนเวลาแล้ว')
      }
    })
  }

  function remainingToday() {
    const totals = growthStats().days.get(day()) || {}
    return combineToday(todayStats(totals).entries.filter(e => e.value < e.g))
  }

  const reminderKey = () => 'gtAlerts.' + (me?.identity || 'guest')
  function alertsEnabled() {
    try { return localStorage.getItem(reminderKey()) === '1' } catch { return false }
  }
  const quietKey = () => reminderKey() + '.quiet'
  let alertGeneration = 0
  function quietNow() {
    try { return focusRunning || Number(localStorage.getItem(quietKey())) > Date.now() }
    catch { return focusRunning }
  }
  window.addEventListener('storage', event => {
    if (me && event.key === quietKey() && event.newValue) {
      alertGeneration++
      if ($('#toast').dataset.due === $('#toast').textContent) $('#toast').textContent = ''
    }
  })
  async function clearDue() {
    try {
      const worker = await navigator.serviceWorker?.getRegistration?.()
      if (worker) (await worker.getNotifications({tag:'gt-due'})).forEach(n => n.close())
    } catch { /* Some browsers only support showing alerts. */ }
  }
  async function sendAlert(title, body, tag, valid = () => true) {
    if (!alertsEnabled() || window.Notification?.permission !== 'granted' || !navigator.serviceWorker) return
    const owner = reminderKey(), generation = alertGeneration
    try {
      const worker = await navigator.serviceWorker.ready
      if (generation !== alertGeneration || owner !== reminderKey() || !alertsEnabled() || quietNow() || !valid()) return
      await worker.showNotification(title, { body, tag, icon:'/icon.png?v=gt1' })
      if (tag === 'gt-due' && quietNow()) clearDue()
    } catch { /* The in-app message remains available. */ }
  }
  function setupAlerts() {
    const btn = $('#gtAlerts')
    const update = () => { btn.textContent = alertsEnabled() ? 'ปิดเตือนขณะเปิดเว็บ' : 'เตือนขณะเปิดเว็บ' }
    update()
    btn.onclick = async () => {
      const status = $('#gtAlertStatus')
      btn.disabled = true
      try {
        if (alertsEnabled()) {
          localStorage.removeItem(reminderKey())
          alertGeneration++
          clearDue()
          status.textContent = 'ปิดการแจ้งเตือนเครื่องนี้แล้ว'
        } else {
          if (!window.Notification || !navigator.serviceWorker || location.protocol === 'file:') {
            status.textContent = 'หน้านี้ยังส่งการแจ้งเตือนไม่ได้ บน iPhone ให้เปิดเว็บจากหน้าจอโฮม'
            return
          }
          const permission = await Notification.requestPermission()
          if (permission !== 'granted') {
            status.textContent = 'ยังไม่ได้รับอนุญาต จะแสดงเตือนใน GT เท่านั้น'
            return
          }
          await navigator.serviceWorker.register('/gt-alerts.js')
          localStorage.setItem(reminderKey(),'1')
          status.textContent = 'เปิดแล้ว เตือนเมื่อถึงกำหนดและครบเวลา Focus'
        }
      } catch { status.textContent = 'เปิดการแจ้งเตือนไม่สำเร็จ' }
      finally { update(); btn.disabled = false }
    }
  }
  let lastDay = day()
  function checkDeadlines() {
    if (!me || me.status !== 'active' || busy || modal.open || quietNow()) return
    const key = reminderKey() + '.sent'
    const deliver = () => {
      if (!me || me.status !== 'active' || key !== reminderKey()+'.sent' || busy || modal.open || quietNow()) return
      const now = new Date(), date = day(now)
      if (lastDay !== date) {
        lastDay = date
        if (tab === 'home') home()
      }
      const clock = String(now.getHours()).padStart(2,'0') + ':' + String(now.getMinutes()).padStart(2,'0')
      if (!Object.values(db.goalTimes || {}).some(t => validTime(t) && t <= clock) && !todoItems().some(t => !t.done && t.due && t.due <= date+'T'+clock)) return
      const first = remainingToday()[0]
      if (!first?.time || (!first.late && first.time > clock)) return
      let sent
      try { sent = JSON.parse(localStorage.getItem(key)) } catch {}
      if (sent?.date !== date || !Array.isArray(sent.ids)) sent = { date, ids: [] }
      const id = first.k + first.time
      if (sent.ids.includes(id)) return
      sent.ids.push(id)
      try { localStorage.setItem(key,JSON.stringify(sent)) } catch { return }
      toast(first.time + ' · ' + first.name)
      $('#toast').dataset.due = first.time + ' · ' + first.name
      sendAlert('GT · ถึงเวลา ' + first.time, 'แตะเพื่อดูงานที่ยังไม่เสร็จ', 'gt-due', () => {
        const next = remainingToday()[0]
        return day() === date && next?.k === first.k && next.time === first.time
      })
    }
    if (navigator.locks) navigator.locks.request(key, deliver).catch(() => {})
    else deliver()
  }
  setInterval(checkDeadlines, 30000)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return
    if (focusRunning && Date.now() >= focusEndAt) { onFocusComplete(); return }
    updateDueAlert()
    scheduleDueAlert()
    checkDeadlines()
  })

  async function setupDailyPush() {
    const btn = $('#gtDailyPush'), hint = $('#gtPushHint')
    if (!btn || !hint) return
    hint.setAttribute('role', 'status')
    hint.setAttribute('aria-live', 'polite')
    let lastStatus = ''
    // Every status message goes through say() so it is shown synchronously and re-applied on return to the app.
    const say = msg => { lastStatus = msg; hint.textContent = msg }
    const TIMEOUT_MS = window.GT_PUSH_TIMEOUT_MS || 15000
    const withTimeout = (p, ms, label) => new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(Object.assign(new Error(label + ' timeout'), { code: 'TIMEOUT' })), ms)
      Promise.resolve(p).then(v => { clearTimeout(t); resolve(v) }, e => { clearTimeout(t); reject(e) })
    })
    // Opening the modal runs setup again: remove the previous listener so they do not accumulate.
    if (hint._gtVisibility) document.removeEventListener('visibilitychange', hint._gtVisibility)
    hint._gtVisibility = () => {
      if (document.visibilityState !== 'hidden' && lastStatus) hint.textContent = lastStatus
    }
    document.addEventListener('visibilitychange', hint._gtVisibility)
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    if (ios && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches) {
      btn.hidden = true
      hint.textContent = 'รับแจ้งเตือนบน iPhone · เปิด GT ใน Safari แตะแชร์ → เพิ่มไปยังหน้าจอโฮม แล้วเปิดจากไอคอน GT'
      return
    }
    if (!window.isSecureContext || !navigator.serviceWorker || !window.PushManager || !window.Notification) {
      btn.hidden = true
      hint.textContent = 'เครื่องนี้ยังไม่รองรับการแจ้งเตือน บน iPhone ใช้ iOS 16.4 ขึ้นไปและเปิดจากหน้าจอโฮม'
      return
    }
    const test = $('#gtTestPush')
    const owner = me.identity
    let nextTest = 0, busy = false
    let subscription, enabled = false, manager, applicationServerKey
    const refresh = () => {
      test.hidden = !enabled || Notification.permission === 'denied'
      test.disabled = busy
      btn.textContent = enabled ? 'ปิดแจ้งเตือนรายวัน' : 'เปิดแจ้งเตือนรายวัน'
      say(enabled ? 'เปิดแล้ว · เตือนเฉพาะวันที่มีงานเหลือช่วง 19.00 น. เวลาไทย' :
        'แจ้งเฉพาะจำนวนงานที่เหลือช่วง 19.00 น. เวลาไทย วันละครั้ง')
      btn.disabled = false
      if (Notification.permission === 'denied' && !enabled) {
        btn.disabled = true
        say('เปิดสิทธิ์ใน การตั้งค่า → การแจ้งเตือน → GT แล้วลองใหม่')
      }
    }
    const load = async () => {
      btn.disabled = true
      try {
        const config = await withTimeout(api('pushConfig'), TIMEOUT_MS, 'pushConfig')
        if (!config.publicKey || me.identity !== owner) throw Error()
        const base = config.publicKey.replaceAll('-','+').replaceAll('_','/')
        applicationServerKey = Uint8Array.from(atob(base),c=>c.charCodeAt(0))
        await withTimeout(navigator.serviceWorker.register('/gt-alerts.js'), TIMEOUT_MS, 'register')
        manager = (await withTimeout(navigator.serviceWorker.ready, TIMEOUT_MS, 'ready')).pushManager
        subscription = await manager.getSubscription()
        enabled = !!subscription && (await withTimeout(api('pushStatus',{subscription}), TIMEOUT_MS, 'pushStatus')).enabled === true
        btn.onclick = toggle
        refresh()
      } catch (err) {
        say(err?.code === 'TIMEOUT' ? 'โหลดการแจ้งเตือนช้าเกินไป · แตะเพื่อลองใหม่' : 'โหลดการแจ้งเตือนไม่สำเร็จ')
        btn.textContent = 'ลองอีกครั้ง'
        btn.onclick = load
        btn.disabled = false
      }
    }
    test.onclick = async () => {
      // Never disable the button for the cooldown: a tap during cooldown must explain the wait, not do nothing.
      if (busy) { say('กำลังส่งแจ้งเตือนทดสอบ…'); return }
      if (!enabled || !subscription || me.identity !== owner) return
      const wait = nextTest - Date.now()
      if (wait > 0) { say('รออีก ' + Math.ceil(wait / 1000) + ' วินาทีก่อนทดสอบอีกครั้ง'); return }
      busy = true
      test.disabled = btn.disabled = true
      say('กำลังส่งแจ้งเตือนทดสอบ…')
      try {
        const result = await withTimeout(api('pushTest', { subscription }), TIMEOUT_MS, 'pushTest')
        if (result?.accepted !== true) throw Error()
        nextTest = Date.now() + 15000
        say('บริการแจ้งเตือนรับคำขอแล้ว · ยังไม่ยืนยันว่าแสดงบนเครื่องนี้ หากไม่เห็น ให้ตรวจโฟกัสและการตั้งค่าการแจ้งเตือนของ GT')
      } catch (err) {
        if (err?.code === 'TIMEOUT') say('บริการแจ้งเตือนไม่ตอบกลับภายในเวลาที่กำหนด กรุณาแตะทดสอบอีกครั้ง')
        else if (err?.code === 429) {
          nextTest = Date.now() + 15000
          say('รอ 15 วินาทีก่อนทดสอบอีกครั้ง')
        } else if (err?.code === 410 || err?.code === 404) {
          enabled = false
          if (err.code === 410) {
            try { await subscription.unsubscribe() } catch {}
            subscription = null
          }
          refresh()
          say('กรุณาเปิดแจ้งเตือนรายวันอีกครั้งบนเครื่องนี้')
        } else if (err?.name === 'TypeError' && /fetch|network/i.test(String(err.message))) {
          say('เชื่อมต่ออินเทอร์เน็ตไม่ได้ · ตรวจการเชื่อมต่อแล้วแตะทดสอบอีกครั้ง')
        } else say('ส่งทดสอบไม่สำเร็จ กรุณาลองอีกครั้ง')
      } finally {
        busy = false
        btn.disabled = false
        test.disabled = false
      }
    }
    async function toggle() {
      if (me.identity !== owner) return
      test.disabled = btn.disabled = true
      try {
        if (enabled) {
          await withTimeout(api('pushDisable', { subscription }), TIMEOUT_MS, 'pushDisable')
          enabled = false
          try { if (await subscription.unsubscribe()) subscription = null } catch {}
        } else {
          if (Notification.permission !== 'granted' && await Notification.requestPermission() !== 'granted') {
            refresh()
            if (Notification.permission !== 'denied') say('ยังไม่ได้เปิดแจ้งเตือน')
            return
          }
          if (!subscription) subscription = await manager.subscribe({userVisibleOnly:true,applicationServerKey})
          if (me.identity !== owner) throw Error()
          enabled = (await withTimeout(api('pushEnable', { subscription }), TIMEOUT_MS, 'pushEnable')).ok === true
          if (!enabled) throw Error()
        }
        refresh()
      } catch (err) {
        refresh()
        say(err?.code === 409 ? 'เปิดได้สูงสุด 5 เครื่อง กรุณาปิดที่เครื่องเดิมก่อน' :
          err?.code === 'TIMEOUT' ? 'การเชื่อมต่อช้าเกินไป แตะเพื่อลองใหม่' : 'เปลี่ยนการแจ้งเตือนไม่สำเร็จ แตะเพื่อลองใหม่')
      }
    }
    await load()
  }

  function widgetSummary() {
    const rows = remainingToday()
    show('เป้าหมายวันนี้', `<p>เหลือ ${rows.length} งาน</p>
      <button type="button" id="gtGoTodo" class="primary">${rows.length ? "เปิดรายการ To-Do" : "เพิ่มงาน"}</button>
      ${me?.identity && !me.guest && me.identity !== 'guest' && me.status === 'active' ? `
      <button type="button" class="secondary" id="gtDailyPush" disabled>กำลังตรวจการแจ้งเตือน…</button>
      <button type="button" class="secondary" id="gtTestPush" hidden>ทดสอบแจ้งเตือนเครื่องนี้</button>
      <p id="gtPushHint" class="muted" role="status"></p>
      ` : ''}
      ${rows.map(e=>`<p><b>${e.time || '—'}</b> · ${esc(e.name)}${e.todo ? (e.late ? ' · เลยกำหนด' : '') : ` · อีก ${e.g-e.value} ${esc(e.unit)}`}</p>`).join('')}
      ${me?.identity && !me.guest && me.identity !== 'guest' && me.status === 'active' ? `
      <details id="gtSync"><summary>ตัวเลือกเพิ่มเติม · วิดเจ็ต iPhone</summary>
      <p class="muted" id="gtLinkState">ติดตั้ง <a href="https://apps.apple.com/th/app/scriptable/id1405459188" target="_blank" rel="noopener">Scriptable</a> ก่อนเริ่ม</p>
      <label class="checkInline"><input type="checkbox" id="gtSyncNames">แสดงชื่อ 2 งานแรกบนหน้าจอล็อก</label>
      <button type="button" class="secondary" id="gtIssue">คัดลอกชุดติดตั้ง</button>
      <p id="gtSyncStatus" role="status"></p>
      <textarea id="gtPairCode" aria-label="ชุดติดตั้งส่วนตัว" hidden readonly></textarea>
      <div id="gtNext" hidden>
        <a class="secondary" id="gtOpenScript" href="scriptable:///add">เปิด Scriptable</a>
        <p>วางในหน้าใหม่ ตั้งชื่อ GT Today แล้วกด ▶ ภายใน 5 นาที</p>
        <p>กดหน้าจอล็อกค้าง → ปรับแต่ง → เพิ่มวิดเจ็ต → Scriptable → เลือก GT Today</p>
      </div>
      <p class="muted">ข้อมูลส่วนตัว อย่าส่งชุดติดตั้งต่อ · ใช้เป้าปกติตามเวลาไทย · iOS กำหนดรอบรีเฟรช</p>
      <button type="button" class="text" id="gtRevoke" hidden>ยกเลิกการเชื่อมต่อ</button></details>` : ''}
      <details><summary>ส่งข้อมูลให้ GT Widget</summary>
      <p class="muted">สำหรับผู้ใช้ GT Today รุ่นคัดลอกข้อมูลเองเท่านั้น</p>
      <label class="checkInline"><input type="checkbox" id="gtNames">แสดงชื่อบนหน้าจอล็อก</label>
      <textarea id="gtSnapshot" aria-label="ข้อมูลวิดเจ็ต" readonly></textarea>
      <button type="button" class="secondary" id="copyGT">คัดลอก</button></details>`)
    $('#gtGoTodo').onclick = () => {
      modal.addEventListener('close', () => {
        const title = $('#todoTitle')
        if (title) { title.focus({preventScroll:true}); title.scrollIntoView({block:'center'}) }
      }, {once:true})
      modal.close()
    }
    if ($('#gtSync')) {
      setupDailyPush()
      const sync = $('#gtSync'), state = $('#gtLinkState'), next = $('#gtNext')
      const issue = $('#gtIssue'), revoke = $('#gtRevoke'), names = $('#gtSyncNames')
      const field = $('#gtPairCode'), status = $('#gtSyncStatus')
      let expiration, closed = false, changed = false
      const reset = () => {
        clearTimeout(expiration)
        field.value = ''
        field.hidden = next.hidden = true
      }
      const connected = yes => {
        revoke.hidden = !yes
        issue.textContent = yes ? 'คัดลอกเพื่อติดตั้งใหม่' : 'คัดลอกชุดติดตั้ง'
        if (yes) state.textContent = 'เชื่อมต่อแล้ว · ต่ออายุอัตโนมัติเมื่อใช้งาน การจับคู่สำเร็จจะแทนเครื่องเดิม'
      }
      sync.ontoggle = async () => {
        if (!sync.open || changed) return
        try {
          const link = await api('widgetStatus')
          if (closed || changed) return
          connected(link.connected)
          if (link.connected) names.checked = link.names
        } catch { revoke.hidden = false }
      }
      names.onchange = () => { changed = true; reset(); status.textContent = 'ใช้ตัวเลือกนี้เมื่อคัดลอกชุดติดตั้งใหม่' }
      modal.addEventListener('close', () => { closed = true; reset() }, {once:true})
      const install = async () => {
        const response = await fetch('/gt-today.txt?v=1', {cache:'no-store'})
        if (!response.ok) throw Error()
        const script = await response.text()
        if (!script.includes('const setupCode = "GT_INSTALL_CODE"') || closed || !field.isConnected) throw Error()
        const result = await api('widgetIssue', {names:names.checked})
        if (!/^[a-f0-9]{32}$/.test(result.code) || closed || !field.isConnected) throw Error()
        return script.replace('GT_INSTALL_CODE',result.code)
      }
      issue.onclick = async () => {
        reset()
        changed = issue.disabled = revoke.disabled = names.disabled = true
        status.textContent = 'กำลังเตรียมชุดติดตั้ง…'
        const source = install()
        try {
          let copied = false
          try {
            if (!navigator.clipboard?.write || !window.ClipboardItem) throw Error()
            const blob = source.then(text => new Blob([text], {type:'text/plain'}))
            blob.catch(() => {}) // The browser may reject write before reading the item.
            const item = new ClipboardItem({'text/plain':blob})
            await navigator.clipboard.write([item])
            copied = true
          } catch { /* Safari or embedded browser may deny clipboard access. */ }
          const text = await source
          if (closed || !field.isConnected) return
          next.hidden = revoke.hidden = false
          status.textContent = copied ? 'คัดลอกแล้ว · เปิด Scriptable แล้ววางได้เลย' : 'เลือกทั้งหมดและคัดลอกข้อความด้านล่างก่อนเปิด Scriptable'
          if (!copied) { field.value = text; field.hidden = false; field.select() }
          expiration = setTimeout(() => { reset(); status.textContent = 'ถ้ายังไม่ได้ติดตั้ง ให้คัดลอกใหม่' }, 300000)
        } catch { status.textContent = 'เตรียมชุดติดตั้งไม่ได้ กรุณาลองอีกครั้ง' }
        finally { issue.disabled = revoke.disabled = names.disabled = false }
      }
      revoke.onclick = async () => {
        changed = issue.disabled = revoke.disabled = true
        try {
          await api('widgetRevoke')
          reset()
          connected(false)
          state.textContent = 'ยังไม่ได้เชื่อมต่อ'
          status.textContent = 'ยกเลิกการเชื่อมต่อแล้ว'
        } catch { status.textContent = 'ยกเลิกไม่สำเร็จ กรุณาลองอีกครั้ง' }
        finally { issue.disabled = revoke.disabled = false }
      }
    }
    const output = $('#gtSnapshot')
    const refresh = () => {
      output.value = JSON.stringify({date:day(), count:Math.min(rows.length,500), lines:rows.slice(0,2).map((e,i)=>
        (e.time || '—') + '  ' + ($('#gtNames').checked ? Array.from(e.name.replace(/[\r\n\u2028\u2029]/g,' ')).slice(0,25).join('') : 'เป้าหมาย ' + (i+1)))})
    }
    refresh()
    $('#gtNames').onchange = refresh
    $('#copyGT').onclick = async event => {
      try { await navigator.clipboard.writeText(output.value); event.target.textContent='คัดลอกแล้ว' }
      catch { output.select() }
    }
  }

  const todayStats = totals => {
    const entries = [
      ...all.map((k, i) => ({ k, name: names[i], unit: measures[i], g: scaledDaily(goal(i, 0)), custom: false, idx: i })),
      ...customs().map(c => ({ k: c.id, name: c.name, unit: c.unit, g: scaledDaily(c.daily || 0), custom: true, idx: -1 }))
    ].filter(e => e.g > 0)
    if (!entries.length) return { pct: 0, entries, allDone: false }
    for (const e of entries) {
      e.value = totals[e.k] || 0
      e.time = validTime(db.goalTimes?.[e.k])
    }
    const sum = entries.reduce((acc, e) => acc + Math.min(100, 100 * e.value / e.g), 0)
    const pct = Math.round(sum / entries.length)
    const allDone = entries.every(e => e.value >= e.g)
    // Zeigarnik Effect: incomplete goals appear before completed ones
    const sorted = [...entries].sort((a, b) => {
      const aDone = a.value >= a.g ? 1 : 0
      const bDone = b.value >= b.g ? 1 : 0
      return aDone - bDone || (a.time || '99:99').localeCompare(b.time || '99:99')
    })
    return { pct, entries: sorted, allDone }
  }

  const momentumCue = (streak, tStats) => {
    if (tStats.allDone) return 'ครบทุกจังหวะของวันนี้แล้ว — พักใจได้เลย'
    if (lowEnergy) return 'โหมดวันพลังน้อย: ทำแค่ขั้นเล็กสุดก็รักษาจังหวะได้'
    if (streak > 1) return `ต่อเนื่อง ${streak} วัน · รักษาจังหวะไว้อีกนิด`
    if (streak === 1) return 'เริ่มต้นได้ดี · เก็บวันนี้อีกหนึ่งก้าว'
    return 'เริ่มจากเรื่องเล็กที่สุดเพียง 1 อย่างวันนี้'
  }

  const dualRingSvg = (todayPct, monthPct) => {
    const cOut = 182.21, cIn = 131.95
    const offOut = cOut * (1 - Math.min(100, Math.max(0, todayPct)) / 100)
    const offIn = cIn * (1 - Math.min(100, Math.max(0, monthPct)) / 100)
    return `<div class="dualRing" title="วงนอก: วันนี้ ${todayPct}% · วงใน: เดือนนี้ ${monthPct}%"><svg viewBox="0 0 68 68" aria-hidden="true"><circle class="ringTrack" cx="34" cy="34" r="29"/><circle class="ringInnerTrack" cx="34" cy="34" r="21"/><circle class="ringArc" cx="34" cy="34" r="29" stroke-dasharray="${cOut}" stroke-dashoffset="${offOut.toFixed(1)}"/><circle class="ringInnerArc" cx="34" cy="34" r="21" stroke-dasharray="${cIn}" stroke-dashoffset="${offIn.toFixed(1)}"/></svg><strong>${todayPct}%</strong></div>`
  }

  const weekStripHtml = daysMap => {
    const now = new Date(), dow = (now.getDay() + 6) % 7
    const labelsShort = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    const labelsFull = ['วันจันทร์', 'วันอังคาร', 'วันพุธ', 'วันพฤหัสบดี', 'วันศุกร์', 'วันเสาร์', 'วันอาทิตย์']
    const todayStr = day(now)
    const activeGoals = [
      ...all.map((k, i) => [k, scaledDaily(goal(i, 0))]),
      ...customs().map(c => [c.id, scaledDaily(c.daily || 0)])
    ].filter(([, g]) => g > 0)
    return `<div class="weekStrip" aria-label="จังหวะสัปดาห์นี้">${labelsShort.map((lbl, idx) => {
      const dt = new Date(now); dt.setDate(now.getDate() - dow + idx)
      const dStr = day(dt), logs = daysMap.get(dStr) || {}
      let cls = '', statusTxt = 'ยังไม่บันทึก'
      if (activeGoals.length) {
        const doneCount = activeGoals.filter(([k, g]) => (logs[k] || 0) >= g).length
        if (doneCount >= activeGoals.length) { cls = 'full'; statusTxt = 'ทำครบแล้ว' }
        else if (Object.keys(logs).length) { cls = 'part'; statusTxt = 'บันทึกบางส่วน' }
      } else if (Object.keys(logs).length) {
        cls = Object.keys(logs).length >= 2 ? 'full' : 'part'
        statusTxt = cls === 'full' ? 'บันทึกครบแล้ว' : 'บันทึกบางส่วน'
      }
      const aria = `${labelsFull[idx]}${dStr === todayStr ? ' (วันนี้)' : ''} · ${statusTxt}`
      return `<div class="wDay${dStr === todayStr ? ' today' : ''}" aria-label="${aria}"><small lang="en">${lbl}</small><span class="wDot ${cls}"></span></div>`
    }).join('')}</div>`
  }

  const pBarHtml = (v, m) => {
    const pct = m > 0 ? Math.min(100, Math.max(0, 100 * v / m)) : 0
    return `<svg class="pBar" viewBox="0 0 100 5" preserveAspectRatio="none" role="progressbar" aria-valuenow="${Math.min(v, m)}" aria-valuemax="${m}"><rect class="pTrack" width="100" height="5" rx="2.5"/><rect class="pFill" width="${pct.toFixed(1)}" height="5" rx="2.5"/></svg>`
  }

  // Unified toast + undo management (no stale pointer-events or timer races)
  window.toast = t => {
    const el = $('#toast')
    if (!el) return
    el.classList.remove('hasUndo')
    el.textContent = t
    clearTimeout(timer)
    timer = setTimeout(() => {
      el.classList.remove('hasUndo')
      el.textContent = ''
    }, 2600)
  }

  const runV2Save = async (mutateFn, saveMsg, { undoMsg = '', disableChecks = false } = {}) => {
    if (busy || v2Saving) return false
    const snap = JSON.stringify(db)
    v2Saving = true
    if (disableChecks) main.querySelectorAll('.v2Check').forEach(b => { b.disabled = true })
    let mutated = false
    try {
      if (mutateFn() === false) return false
      mutated = true
      if (undoMsg) lastSnapshot = snap
      const persisted = await save(saveMsg)
      if (persisted) {
        if (undoMsg && !modal.open && lastSnapshot) v2ToastUndo(undoMsg)
        return true
      }
      try { db = JSON.parse(snap) } catch { /* snapshot restore fallback */ }
      lastSnapshot = null
      v2Saving = false
      render()
      return false
    } catch {
      if (mutated) {
        try { db = JSON.parse(snap) } catch { /* snapshot restore fallback */ }
        lastSnapshot = null
        v2Saving = false
        render()
      }
      return false
    } finally {
      v2Saving = false
      if (disableChecks) main.querySelectorAll('.v2Check').forEach(b => { b.disabled = false })
    }
  }

  const dayMessage = 'เยี่ยมมาก! ครบทุกเป้าหมายวันนี้แล้ว'
  const v2ToastUndo = msg => {
    if (main.querySelector('.v2Stack[data-day-complete]')) msg = dayMessage
    const el = $('#toast')
    if (!el) return
    el.classList.add('hasUndo')
    el.innerHTML = `<span>${esc(msg)}</span><button type="button" class="toastUndo" id="v2UndoBtn">ย้อนกลับ</button>`
    const undoBtn = $('#v2UndoBtn')
    if (undoBtn) {
      undoBtn.onclick = () => {
        if (busy || v2Saving || !lastSnapshot) return
        const targetSnap = lastSnapshot
        lastSnapshot = null
        runV2Save(() => { db = JSON.parse(targetSnap) }, 'ย้อนกลับรายการล่าสุดแล้ว')
      }
    }
    clearTimeout(timer)
    timer = setTimeout(() => {
      el.classList.remove('hasUndo')
      el.textContent = ''
      lastSnapshot = null
    }, 3600)
  }

  const quickLog = async (k, isCustom, idx) => {
    if (busy || v2Saving) return
    const today = day()
    const c = isCustom ? findCustom(k) : null
    const rawGoal = isCustom ? (c?.daily || 0) : goal(idx, 0)
    const target = scaledDaily(rawGoal)
    const cur = count(k, today)
    if (target > 0 && cur >= target) {
      toast('ครบแล้ววันนี้ · กด + เพื่อเพิ่มอีก')
      return
    }
    const unit = isCustom ? (c?.unit || 'ครั้ง') : measures[idx]
    const name = isCustom ? (c?.name || 'กำหนดเอง') : names[idx]
    const book = k === 'read' && db.items.find(x => x.type === 'read' && stateOf(x)==='reading')
    const curPage = book ? Math.max(0, Number(book.page) || 0) : 0
    const total = Number(book?.total) || Infinity
    const step = Math.min(quickStep(k, unit, target, cur), total - curPage)
    const after = cur + step
    const doneNow = target > 0 && after >= target

    const saved = await runV2Save(() => {
      if (k === 'read') {
        if (book) {
          book.page = curPage + step
          book.log = [...(Array.isArray(book.log) ? book.log : []), { d: today, n: step }]
          touch(book)
        } else {
          const total = Math.max(step, target || step)
          const x = { id: uid(), type: 'read', title: `${name} · ${step.toLocaleString()} ${unit}`, page: step, total, log: [{ d: today, n: step }], updated: today }
          db.items = [x, ...db.items]
        }
      } else {
        const x = { id: uid(), type: k, log: [{ d: today, n: step }], title: `${name} · ${step.toLocaleString()} ${unit}`, updated: today }
        db.items = [x, ...db.items]
      }
    }, doneNow ? `ครบ ${name} แล้ววันนี้` : `+${step} ${unit} · อีก 1 คะแนนให้ตัวตนของคุณ`, {
      undoMsg: doneNow ? `เยี่ยมมาก! ${name} ครบแล้ว` : `+${step} ${unit} (${name})`,
      disableChecks: true
    })
    if (saved) {
      navigator.vibrate?.(doneNow ? [12, 30, 18] : 10)
      playTick(doneNow)
    }
  }

  const logReflection = async text => {
    if (busy || v2Saving) return
    const today = day()
    const prefix = 'บันทึกปิดวัน · ' + today
    if (db.items.some(x => x.type === 'note' && typeof x.body === 'string' && x.body.startsWith(prefix))) {
      toast('บันทึกปิดวันของวันนี้เรียบร้อยแล้ว')
      return
    }
    const saved = await runV2Save(() => {
      const x = { id: uid(), type: 'note', title: text, body: prefix, log: [{ d: today, n: 1 }], updated: today }
      db.items = [x, ...db.items]
    }, 'บันทึกความรู้สึกวันนี้แล้ว')
    if (saved) { navigator.vibrate?.(10); playTick(true) }
  }

  const applyStarterPreset = async presetIdx => {
    if (busy || v2Saving) return
    const p = STARTER_PRESETS[presetIdx]
    if (!p) return
    const saved = await runV2Save(() => {
      db.goals = Array.from({ length: 16 }, (_, i) => Number(db.goals?.[i] || 0))
      for (const [k, n] of Object.entries(p.goals)) {
        const i = all.indexOf(k)
        if (i >= 0) {
          db.goals[index(i, 0)] = n
          db.goals[index(i, 1)] = n * 30
        }
      }
    }, `เริ่มชุด "${p.label}" แล้ว`)
    if (saved) { navigator.vibrate?.(12); playTick(true) }
  }

  const rowHtml = e => {
    const n = e.value, done = e.g > 0 && n >= e.g
    const step = quickStep(e.k, e.unit, e.g, n)
    const openAction = e.custom ? `recordCustom('${e.k}')` : `record(${e.idx})`
    return `<div class="v2Row${done ? ' done' : ''}"><button type="button" class="v2Check" data-qkey="${esc(e.k)}" data-qcustom="${e.custom ? '1' : '0'}" data-qidx="${e.idx}" aria-label="${done ? `ครบ ${esc(e.name)} แล้ววันนี้` : `บันทึกเร็ว ${esc(e.name)} (${stepLabel(step, e.unit)})`}">${icon('check')}</button><div class="v2Body">${e.time && !done ? '<time class="muted">'+e.time+'</time>' : ''}<div class="v2RowHead"><div class="v2RowTitle"><b>${esc(e.name)}</b><button type="button" class="v2StepTag" data-step="${esc(e.k)}" data-name="${esc(e.name)}" data-unit="${esc(e.unit)}" data-value="${step}" aria-label="ตั้งจำนวนเพิ่มต่อครั้ง ${esc(e.name)}">${stepLabel(step,e.unit)}</button></div><span>${n.toLocaleString()}${e.g ? ' / ' + e.g.toLocaleString() : ''} ${esc(e.unit)}</span></div>${e.g ? pBarHtml(n, e.g) : ''}</div><button type="button" class="plus" aria-label="ระบุจำนวน ${esc(e.name)}" onclick="${openAction}">${icon('plus')}</button></div>`
  }

  const onboardHtml = () => `<div class="v2Onboard"><div class="v2OnboardHead"><b>เริ่มจาก 1 ก้าวเล็กๆ วันนี้</b><p>เลือกชุดจังหวะที่เหมาะกับวันนี้ หรือปรับเป้าหมายเองได้ทันที</p></div><div class="v2PresetGrid">${STARTER_PRESETS.map((p, i) => `<button type="button" class="v2PresetBtn" data-v2-preset="${i}"><span><b>${esc(p.label)}</b><small>${esc(p.desc)}</small></span>${icon('plus')}</button>`).join('')}</div><button type="button" class="secondary" onclick="goals()">เลือกเป้าหมายของฉันเอง</button><button type="button" class="text" id="gtGuide">ดูวิธีใช้งาน</button></div>`

  const wireHomeEvents = () => {
    $('#gtRemaining').onclick = event => {
      if (event.currentTarget.dataset.empty === 'true' && me?.guest) {
        const input = $('#todoTitle')
        input.focus({preventScroll:true})
        input.scrollIntoView({block:'center'})
      } else widgetSummary()
    }
    const guide = $('#gtGuide')
    if (guide) guide.onclick = openGuide
    wireTodos()
    const lowBtn = $('#v2LowBtn')
    if (lowBtn) {
      lowBtn.onclick = () => {
        lowEnergy = !lowEnergy
        try { localStorage.setItem(LOW_KEY, lowEnergy ? '1' : '0') } catch { /* storage optional */ }
        navigator.vibrate?.(8)
        home()
      }
    }
    main.querySelectorAll('[data-step]').forEach(btn=>btn.onclick=()=>{
      const k=btn.dataset.step
      form('เพิ่มต่อครั้ง',field('amount',btn.dataset.name+' · '+btn.dataset.unit,btn.dataset.value,'type="number" min="1" max="999999" required inputmode="numeric"'),v=>{
        db.quickSteps={...db.quickSteps,[k]:Number(v.amount)}
        save('ตั้งค่าแล้ว')
      },'<button type="button" class="choice" id="resetStep">ใช้ค่าเดิม</button>')
      $('#resetStep').onclick=()=>{ if(db.quickSteps)delete db.quickSteps[k];save() }
    })
    main.querySelectorAll('.v2Check').forEach(btn => {
      btn.onclick = () => quickLog(btn.dataset.qkey, btn.dataset.qcustom === '1', Number(btn.dataset.qidx))
    })
    main.querySelectorAll('[data-reflect]').forEach(btn => {
      btn.onclick = () => logReflection(btn.dataset.reflect)
    })
    main.querySelectorAll('[data-v2-preset]').forEach(btn => {
      btn.onclick = () => applyStarterPreset(Number(btn.dataset.v2Preset))
    })
  }

  // Re-hydrate icon-only floating iOS dock + CSS-driven active pill (no inline transform, hidden when idx < 0)
  const syncDock = () => {
    const nav = $('nav')
    if (!nav || nav.hidden) return
    const btns = [...nav.querySelectorAll('button')]
    btns.forEach(btn => {
      if (tab === 'admin' || tab === 'profile') {
        btn.classList.remove('active')
        btn.setAttribute('aria-current', 'false')
      }
    })
    const idx = (tab === 'admin' || tab === 'profile') ? -1 : btns.findIndex(b => b.classList.contains('active'))
    let pill = nav.querySelector('.dockPill')
    if (!pill) {
      pill = document.createElement('span')
      pill.className = 'dockPill'
      pill.setAttribute('aria-hidden', 'true')
      nav.prepend(pill)
    }
    if (idx < 0) {
      nav.removeAttribute('data-idx')
      pill.hidden = true
    } else {
      nav.dataset.idx = String(idx)
      pill.hidden = false
    }
  }

  // Pomodoro Focus Mode (drift-free clock + floating live pill)
  const FOCUS_CIRC = 502.65
  let focusMode = 'focus'
  const activities = { work: 'ทำงาน', study: 'เรียน', read: 'อ่านหนังสือ' }
  const durations = { work: 25, study: 45, read: 15 }
  let focusActivityId = 'work'
  let focusMins = durations[focusActivityId]
  let totalSec = focusMins * 60
  let remSec = totalSec
  let focusRunning = false
  let focusEndAt = 0
  let focusTickId = 0

  const readFocusStats = () => {
    const today = day()
    try {
      const parsed = JSON.parse(localStorage.getItem(FOCUS_KEY) || 'null')
      if (parsed && parsed.d === today) return { d: today, n: Number(parsed.n) || 0, mins: Number(parsed.mins) || 0 }
    } catch { /* ignore corrupted storage */ }
    return { d: today, n: 0, mins: 0 }
  }

  const writeFocusStats = stats => {
    try { localStorage.setItem(FOCUS_KEY, JSON.stringify(stats)) } catch { /* storage optional */ }
  }

  const fmtClock = sec => {
    const s = Math.max(0, Math.ceil(sec))
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
  }

  const playChime = () => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext
      if (!Ctx) return
      if (!audioCtx) audioCtx = new Ctx()
      if (audioCtx.state === 'suspended') audioCtx.resume()
      const now = audioCtx.currentTime
      ;[587.33, 880].forEach((freq, i) => {
        const osc = audioCtx.createOscillator()
        const gain = audioCtx.createGain()
        const t = now + i * 0.16
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, t)
        gain.gain.setValueAtTime(0.06, t)
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42)
        osc.connect(gain); gain.connect(audioCtx.destination)
        osc.start(t); osc.stop(t + 0.44)
      })
    } catch { /* audio optional */ }
  }

  const isFocusModalOpen = () => Boolean(modal.open && modal.querySelector('.v2FocusBody'))

  const focusStateText = () => {
    if (focusRunning) return focusMode === 'focus' ? activities[focusActivityId] : 'กำลังพักสั้น'
    if (remSec < totalSec && remSec > 0) return 'หยุดชั่วคราว'
    return focusMode === 'focus' ? activities[focusActivityId] : 'พร้อมพักสั้น'
  }

  const updateFocusUI = (tick = false) => {
    if (tick === true && !isFocusModalOpen()) {
      const label = document.querySelector('#focusFloat span:last-child')
      if (label) {
        label.textContent = fmtClock(remSec) + ' · ' + (focusMode === 'focus' ? activities[focusActivityId] : 'พักสั้น')
        return
      }
    }
    const fBtn = $('#focusBtn')
    if (fBtn) {
      fBtn.classList.toggle('on', focusRunning)
      fBtn.setAttribute('aria-pressed', String(focusRunning))
    }
    const fFloat = $('#focusFloat')
    if (fFloat) {
      const showFloat = focusRunning && !isFocusModalOpen()
      fFloat.hidden = !showFloat
      if (showFloat) {
        const modeTxt = focusMode === 'focus' ? activities[focusActivityId] : 'พักสั้น'
        fFloat.innerHTML = `${icon('clock')}<span class="v2FocusDot" aria-hidden="true"></span><span>${fmtClock(remSec)} · ${modeTxt}</span>`
      }
    }
    if (!isFocusModalOpen()) return
    const timeEl = modal.querySelector('.v2FocusTime')
    const stateEl = modal.querySelector('.v2FocusState')
    const arcEl = modal.querySelector('.v2FocusArc')
    const startBtn = $('#v2FocusStart')
    const presetsEl = modal.querySelector('.v2FocusPresets')
    const metaEl = modal.querySelector('p.v2FocusMeta')
    const settings = $('#gtQuietSettings')
    if (settings) settings.hidden = focusRunning
    if (timeEl) timeEl.textContent = fmtClock(remSec)
    if (stateEl) stateEl.textContent = focusStateText()
    if (arcEl) {
      const ratio = totalSec > 0 ? Math.max(0, Math.min(1, remSec / totalSec)) : 0
      modal.querySelector('.lakeHand')?.setAttribute('transform','rotate('+ (360*ratio)+' 90 90)')
      arcEl.setAttribute('stroke-dashoffset', (FOCUS_CIRC * (1 - ratio)).toFixed(2))
    }
    timeEl.classList.toggle('longTime', remSec >= 6000)
    if (tick === true) return
    modal.querySelector('.focusActivity').hidden = focusMode !== 'focus'
    modal.querySelectorAll('[data-activity]').forEach(b => {
      const active = b.dataset.activity === focusActivityId
      b.classList.toggle('on', active)
      b.setAttribute('aria-pressed', String(active))
    })
    modal.querySelectorAll('[data-activity],[data-fmode],[data-mins],#customTime').forEach(b => { b.disabled = focusRunning })
    const editor = $('#timeEditor')
    if (focusRunning || focusMode !== 'focus') editor.hidden = true
    if (startBtn) {
      startBtn.classList.toggle('running',focusRunning)
      startBtn.textContent = focusRunning ? 'หยุดชั่วคราว' : (remSec < totalSec && remSec > 0 ? 'ทำต่อ' : (focusMode === 'focus' ? 'เริ่มโฟกัส' : 'เริ่มพักสั้น'))
    }
    if (presetsEl) {
      presetsEl.hidden = focusMode !== 'focus' || !editor.hidden
      const custom = !FOCUS_PRESETS.includes(focusMins)
      $('#customTime').textContent = custom ? focusMins + ' น.' : 'กำหนดเอง'
      $('#customTime').setAttribute('aria-pressed', String(custom))
      presetsEl.querySelectorAll('[data-mins]').forEach(b => {
        b.setAttribute('aria-pressed', String(Number(b.dataset.mins) === focusMins))
      })
    }
    if (metaEl) {
      const st = readFocusStats()
      metaEl.textContent = !editor.hidden ? 'กำหนดเวลาได้ตั้งแต่ 1 ถึง 180 นาที' : st.n ? `วันนี้โฟกัสสำเร็จ ${st.n} รอบ · ${st.mins} นาที` : 'วันนี้ยังไม่มีรอบที่จบ'
    }
    modal.querySelectorAll('[data-fmode]').forEach(b => {
      const on = b.dataset.fmode === focusMode
      b.classList.toggle('on', on)
      b.setAttribute('aria-pressed', String(on))
    })
  }

  const stopFocusTick = () => {
    if (focusTickId) {
      clearInterval(focusTickId)
      focusTickId = 0
    }
    focusRunning = false
    modal.classList.remove('quietFocus')
    try {
      if (localStorage.getItem(quietKey()) === String(focusEndAt)) localStorage.removeItem(quietKey())
    } catch {}
    try { sessionStorage.removeItem(reminderKey()+'.timer') } catch {}
  }

  const onFocusComplete = () => {
    stopFocusTick()
    playChime()
    sendAlert(focusMode === 'focus' ? 'โฟกัสครบเวลาแล้ว' : 'หมดเวลาพักแล้ว', 'กลับมาดูเป้าหมายวันนี้', 'gt-focus')
    navigator.vibrate?.([30, 60, 30])
    if (focusMode === 'focus') {
      const st = readFocusStats()
      st.n += 1
      st.mins += focusMins
      writeFocusStats(st)
      toast(`โฟกัสครบ ${focusMins} นาทีแล้ว · พักสั้น 5 นาทีได้เลย`)
      focusMode = 'break'
      totalSec = BREAK_MINS * 60
      remSec = totalSec
    } else {
      toast('หมดเวลาพักสั้นแล้ว · พร้อมโฟกัสรอบใหม่')
      focusMode = 'focus'
      totalSec = focusMins * 60
      remSec = totalSec
    }
    updateFocusUI()
    window.gtPop($('.v2FocusTime'))
  }

  const startFocusTick = (resumeUntil = 0) => {
    if (focusRunning) return
    if (remSec <= 0) remSec = totalSec
    if (focusMode === 'focus') {
      currentClip?.stop()
      $('#bgmBtn')?.dispatchEvent(new Event('gt:quiet'))
      modal.classList.add('quietFocus')
      $('#toast').textContent = ''
      $('#v2FocusStart')?.focus({ preventScroll: true })
    }
    focusRunning = true
    focusEndAt = resumeUntil || Date.now() + remSec * 1000
    alertGeneration++
    try {
      const until = Number(localStorage.getItem(quietKey())) || 0
      localStorage.setItem(quietKey(), String(Math.max(until,focusEndAt)))
    } catch {}
    clearDue()
    if (focusMode === 'focus') {
      try {
        sessionStorage.setItem(reminderKey()+'.timer', JSON.stringify({focusActivityId,focusMins,focusEndAt}))
      } catch {}
    }
    focusTickId = window.setInterval(() => {
      const left = Math.ceil((focusEndAt - Date.now()) / 1000)
      if (left <= 0) {
        remSec = 0
        onFocusComplete()
      } else if (left !== remSec) {
        remSec = left
        updateFocusUI(true)
      }
    }, 250)
    updateFocusUI()
  }

  // Measure the live visual position before the quiet layout removes the controls.
  // Only animate transforms, never the countdown or the clock's progress arc.
  const focusMotion = new WeakMap()
  function easeFocus(el, frames, duration) {
    focusMotion.get(el)?.cancel()
    focusMotion.set(el, el.animate(frames, {duration, easing:'cubic-bezier(.23,.72,.26,1)'}))
  }
  function focusLayout() {
    if (focusMode !== 'focus' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const moving = [...modal.querySelectorAll('.v2FocusRing,#v2FocusStart')]
    const before = moving.map(el => el.getBoundingClientRect())
    return () => {
      moving.forEach(el => focusMotion.get(el)?.cancel())
      const after = moving.map(el => el.getBoundingClientRect())
      moving.forEach((el,i) => {
        const a = before[i], b = after[i]
        if (!b.width || !b.height) return
        const x = a.left-b.left+(a.width-b.width)/2, y = a.top-b.top+(a.height-b.height)/2
        easeFocus(el, [{transform:'translate('+x+'px,'+y+'px) scale('+a.width/b.width+','+a.height/b.height+')'},
          {transform:'none'}], 460)
      })
      if (!focusRunning) {
        modal.querySelectorAll(':scope > .row,.segment,.v2FocusPresets,.v2FocusMeta,#v2FocusReset').forEach(el =>
          easeFocus(el,[{opacity:0},{opacity:0,offset:.24},{opacity:1}],380))
      }
    }
  }
  const toggleFocusRun = () => {
    const settle = focusLayout()
    if (focusRunning) {
      remSec = Math.max(0, Math.ceil((focusEndAt - Date.now()) / 1000))
      stopFocusTick()
      updateFocusUI()
    } else {
      startFocusTick()
    }
    settle?.()
  }

  const resetFocus = newMins => {
    stopFocusTick()
    if (typeof newMins === 'number') {
      durations[focusActivityId] = newMins
      focusMins = newMins
    }
    totalSec = (focusMode === 'focus' ? focusMins : BREAK_MINS) * 60
    remSec = totalSec
    updateFocusUI()
  }

  const setFocusMode = nextMode => {
    if (focusMode === nextMode) return
    stopFocusTick()
    focusMode = nextMode
    totalSec = (focusMode === 'focus' ? focusMins : BREAK_MINS) * 60
    remSec = totalSec
    updateFocusUI()
  }

  function focusSettings() {
    const windows = /Windows/.test(navigator.userAgent)
    show('เงียบระหว่างโฟกัส', `<p>GT พักการเตือนงานอัตโนมัติ เมื่อครบเวลาจะส่งเสียงในแอป</p>
      <button type="button" class="secondary" id="gtAlerts"></button>
      <p class="muted" id="gtAlertStatus" role="status">เตือนเมื่อถึงกำหนดและครบเวลา Focus ขณะใช้งาน GT</p>
      <h3>พักแอปอื่น แต่ยังรับสาย</h3>
      <p>เปิดโหมดห้ามรบกวนของเครื่องให้ตรงกับเวลาที่จับ แล้วปิดเมื่อจบ</p>
      <details><summary>iPhone และ Mac</summary><p>การตั้งค่า › โฟกัส › ห้ามรบกวน เลือกอนุญาตการโทรจากทุกคน เว้นรายชื่อคนและแอปที่อนุญาตไว้ให้ว่าง ปิดการแจ้งเตือนที่สำคัญต่อเวลา</p></details>
      <details><summary>Android</summary><p>การตั้งค่า › โหมด › ห้ามรบกวน เลือกให้ทุกคนโทรได้ ปิดข้อยกเว้นข้อความและแอป ตั้งระยะเวลาก่อนเริ่ม</p></details>
      <details${windows?' open':''}><summary>Windows</summary><p>ระบบ › การแจ้งเตือน › ตั้งค่าการแจ้งเตือนที่มีลำดับความสำคัญ เปิดสายเรียกเข้า ปิดตัวเตือนและตรวจรายชื่อแอปยกเว้น</p>${windows?'<a href="ms-settings:notifications">เปิดการตั้งค่า Windows</a>':''}</details>
      <p class="muted">ระบบอาจยังเตือนเหตุฉุกเฉิน และอาจปิดเสียง GT ด้วย</p>
      <button type="button" class="primary wide" id="gtBackFocus">กลับไปจับเวลา</button>`)
    setupAlerts()
    $('#gtBackFocus').onclick = openFocus
  }

  // show() replaces dialog contents. Reuse the illustration and its original
  // timeline so reopening never sends the birds back to their starting point.
  let lakeScene, lakeEpoch
  function mountLakeScene() {
    if (lakeScene) modal.prepend(lakeScene)
    else {
      modal.insertAdjacentHTML('afterbegin', `<div class="gtLakeScene" aria-hidden="true">
  <span class="gtSun"></span>
  <svg viewBox="0 0 1020 1580" preserveAspectRatio="none" focusable="false">
    <g class="gtFlock" fill="currentColor">
      <path d="M108 319Q117 318 124 324Q131 315 140 315Q129 320 124 329Q120 321 108 319Z"/>
      <path d="M88 334Q94 333 98 337Q102 331 108 331Q102 334 98 341Q94 335 88 334Z"/>
      <path d="M134 308Q140 307 144 310Q149 304 155 304Q147 307 144 314Q141 309 134 308Z"/>
      <path d="M75 314Q79 313 82 316Q85 312 90 312Q84 314 82 319Q80 315 75 314Z"/>
      <path d="M155 327Q160 326 163 329Q166 324 171 324Q166 326 163 332Q160 328 155 327Z"/>
    </g>

    <g fill="currentColor">
      <path class="gtPine" d="M22 993L19 997 18 1000 18 997 17 1003 17 1001 17 1008 18 1004 18 1009 20 1003 20 1006 18 1010 17 1013 17 1010 16 1016 15 1014 15 1019 17 1017 17 1022 19 1016 20 1019 17 1023 15 1026 15 1023 14 1029 13 1027 13 1034 15 1030 15 1035 18 1029 19 1032 16 1033 14 1036 14 1033 12 1039 12 1037 11 1042 14 1040 14 1045 17 1039 18 1042 15 1047 12 1050 12 1047 10 1053 10 1051 9 1059 13 1054 12 1059 16 1053 17 1056 14 1058 11 1061 11 1058 9 1064 8 1062 7 1066 12 1065 11 1070 16 1064 17 1067 11 1070 7 1073 8 1070 5 1076 4 1074 3 1082 8 1077 7 1082 14 1076 15 1079 12 1082 9 1085 9 1082 7 1088 6 1086 5 1090 10 1089 9 1094 15 1088 16 1091 11 1095 7 1098 7 1095 4 1101 3 1099 2 1105 8 1102 7 1107 14 1101 15 1104 8 1104 3 1107 4 1104 0 1110 -1 1108 -3 1116 4 1111 3 1116 11 1110 13 1113 8 1118 2 1121 3 1118 -1 1124 -2 1122 -3 1130 4 1125 3 1130 11 1124 13 1127 8 1130 3 1133 4 1130 0 1136 -1 1134 -2 1141 5 1137 4 1142 12 1136 14 1139 6 1143 0 1146 1 1143 -3 1149 -5 1147 -6 1155 2 1150 1 1155 10 1149 12 1152 6 1152 0 1155 1 1152 -4 1158 -5 1156 -7 1163 1 1159 0 1164 10 1158 12 1161 4 1163 -2 1166 -1 1163 -6 1169 -8 1167 -9 1172 0 1170 -2 1175 9 1169 11 1172 2 1175 -6 1178 -5 1175 -10 1181 -12 1179 -14 1185 -4 1182 -5 1187 7 1181 9 1184 5 1190 -1 1193 0 1190 -5 1196 -6 1194 -8 1202 1 1197 -1 1202 9 1196 12 1199 3 1201 -4 1204 -3 1201 -8 1207 -10 1205 -12 1214 -2 1208 -4 1213 8 1207 10 1210 2 1210 -5 1213 -4 1210 -10 1216 -11 1214 -13 1223 -3 1217 -5 1222 7 1216 10 1219 -2 1225 -10 1228 -9 1225 -15 1231 -18 1229 -20 1237 -8 1232 -10 1237 4 1231 7 1234 2 1237 -5 1240 -4 1237 -9 1243 -11 1241 -13 1246 -3 1244 -4 1249 7 1243 10 1246 -4 1248 -14 1251 -13 1248 -19 1254 -22 1252 -24 1260 -11 1255 -13 1260 2 1254 6 1257 -1 1261 -9 1264 -8 1261 -14 1267 -16 1265 -18 1270 -7 1268 -9 1273 5 1267 8 1270 0 1270 -7 1273 -6 1270 -12 1276 -14 1274 -16 1280 -5 1277 -7 1282 6 1276 9 1279 -6 1285 -17 1288 -15 1285 -23 1291 -25 1289 -28 1295 -14 1292 -16 1297 1 1291 5 1294 -1 1295 -9 1298 -8 1295 -14 1301 -16 1299 -17 1307 -6 1302 -8 1307 5 1301 8 1304 -5 1308 -14 1311 -13 1308 -20 1314 -22 1312 -25 1319 -12 1315 -13 1320 2 1314 6 1317 1 1320 -7 1323 -6 1320 -12 1326 -13 1324 -15 1331 -5 1327 -6 1332 6 1326 9 1329 -3 1330 -12 1333 -10 1330 -17 1336 -19 1334 -21 1339 -9 1337 -11 1342 3 1336 7 1339 19 1348 20 1370 24 1370 25 1348 35 1340 38 1337 50 1343 48 1338 58 1340 57 1335 55 1337 49 1331 50 1334 43 1331 37 1327 41 1324 56 1330 54 1325 66 1330 64 1322 62 1324 55 1318 56 1321 47 1318 39 1317 43 1314 59 1320 57 1315 71 1321 69 1312 66 1314 59 1308 60 1311 50 1308 39 1304 43 1301 59 1307 57 1302 71 1305 69 1299 66 1301 59 1295 60 1298 50 1295 38 1292 41 1289 56 1295 54 1290 67 1294 65 1287 63 1289 56 1283 57 1286 48 1283 36 1282 39 1279 52 1285 50 1280 61 1284 59 1277 57 1279 51 1273 53 1276 44 1273 37 1270 40 1267 55 1273 53 1268 65 1273 63 1265 61 1267 54 1261 56 1264 46 1261 36 1257 40 1254 53 1260 52 1255 63 1260 61 1252 59 1254 53 1248 54 1251 46 1248 36 1247 39 1244 53 1250 51 1245 63 1250 61 1242 59 1244 53 1238 54 1241 45 1238 37 1234 40 1231 54 1237 52 1232 64 1238 61 1229 59 1231 53 1225 54 1228 46 1225 36 1221 39 1218 53 1224 51 1219 63 1220 61 1216 59 1218 52 1212 54 1215 45 1212 36 1208 39 1205 52 1211 50 1206 61 1209 59 1203 58 1205 52 1199 53 1202 44 1199 36 1197 39 1194 52 1200 50 1195 61 1197 59 1192 57 1194 52 1188 53 1191 44 1188 33 1184 36 1181 47 1187 46 1182 55 1185 53 1179 51 1181 47 1175 48 1178 41 1175 32 1174 35 1171 45 1177 44 1172 52 1173 50 1169 49 1171 44 1165 45 1168 39 1165 32 1161 34 1158 43 1164 42 1159 50 1162 48 1156 47 1158 43 1152 44 1155 38 1152 31 1151 33 1148 42 1154 41 1149 48 1155 47 1146 46 1148 42 1142 42 1145 37 1142 32 1137 34 1134 44 1140 43 1135 51 1137 49 1132 48 1134 43 1128 44 1131 38 1128 29 1128 31 1125 37 1131 36 1126 42 1132 41 1123 40 1125 37 1119 38 1122 33 1119 31 1116 32 1113 40 1119 40 1114 46 1116 45 1111 44 1113 40 1107 41 1110 36 1107 30 1103 32 1100 39 1106 38 1101 44 1104 43 1098 42 1100 39 1094 39 1097 35 1094 30 1091 31 1088 38 1094 38 1089 44 1092 43 1086 41 1088 38 1082 39 1085 34 1082 27 1077 29 1074 34 1080 33 1075 37 1078 37 1072 36 1074 34 1068 34 1071 31 1068 27 1065 28 1062 33 1068 33 1063 37 1065 36 1060 35 1062 33 1056 34 1059 31 1056 27 1057 28 1054 32 1060 32 1055 35 1058 35 1052 34 1054 32 1048 32 1051 30 1048 26 1045 27 1042 31 1048 31 1043 34 1047 34 1040 33 1042 31 1036 31 1039 29 1036 25 1030 26 1027 28 1033 28 1028 30 1034 30 1025 30 1027 28 1021 29 1024 27 1021 24 1019 25 1016 27 1022 27 1017 28 1022 28 1014 28 1016 27 1010 27 1013 26 1010 24 1006 24 1003 26 1009 26 1004 27 1008 27 1001 27 1003 26 997 26 1000 25 997Z"/>
      <path class="gtPine" d="M72 1130L70 1137 69 1140 69 1137 69 1143 69 1141 68 1148 69 1144 69 1149 70 1143 71 1146 68 1148 67 1151 67 1148 66 1154 65 1152 65 1158 67 1155 67 1160 69 1154 70 1157 68 1160 66 1163 66 1160 65 1166 65 1164 65 1169 67 1167 66 1172 69 1166 69 1169 67 1168 65 1171 66 1168 64 1174 64 1172 64 1176 66 1175 66 1180 68 1174 69 1177 65 1181 63 1184 63 1181 61 1187 61 1185 60 1191 63 1188 63 1193 67 1187 68 1190 64 1190 62 1193 62 1190 60 1196 59 1194 59 1199 62 1197 62 1202 66 1196 67 1199 64 1203 61 1206 61 1203 59 1209 59 1207 58 1214 62 1210 61 1215 66 1209 67 1212 63 1215 60 1218 61 1215 59 1221 58 1219 57 1227 61 1222 61 1227 66 1221 67 1224 62 1225 58 1228 59 1225 56 1231 55 1229 54 1236 59 1232 59 1237 64 1231 66 1234 60 1239 56 1242 56 1239 53 1245 52 1243 51 1249 57 1246 56 1251 63 1245 65 1248 62 1251 58 1254 59 1251 56 1257 56 1255 55 1261 59 1258 59 1263 65 1257 66 1260 60 1259 55 1262 56 1259 53 1265 52 1263 51 1271 57 1266 56 1271 63 1265 65 1268 60 1270 55 1273 56 1270 53 1276 52 1274 51 1279 57 1277 56 1282 63 1276 64 1279 59 1282 55 1285 56 1282 52 1288 51 1286 50 1290 56 1289 55 1294 63 1288 64 1291 55 1293 49 1296 50 1293 46 1299 44 1297 43 1303 51 1300 50 1305 59 1299 62 1302 57 1305 51 1308 52 1305 48 1311 47 1309 46 1314 53 1312 52 1317 61 1311 63 1314 53 1317 47 1320 48 1317 43 1323 41 1321 39 1330 49 1324 47 1329 58 1323 61 1326 57 1330 52 1333 52 1330 48 1336 47 1334 46 1340 53 1337 52 1342 61 1336 63 1339 56 1341 49 1344 50 1341 46 1347 45 1345 43 1349 51 1348 50 1353 60 1347 62 1350 58 1351 52 1354 53 1351 49 1357 48 1355 47 1364 54 1358 53 1363 61 1357 63 1360 69 1368 70 1390 74 1390 75 1368 81 1359 84 1356 92 1362 91 1357 99 1361 98 1354 96 1356 92 1350 93 1353 87 1350 81 1348 83 1345 92 1351 91 1346 98 1350 97 1343 95 1345 91 1339 92 1342 87 1339 83 1337 85 1334 96 1340 94 1335 103 1339 102 1332 100 1334 95 1328 96 1331 90 1328 83 1327 85 1324 96 1330 94 1325 103 1328 102 1322 100 1324 95 1318 96 1321 90 1318 82 1316 85 1313 94 1319 93 1314 101 1316 100 1311 98 1313 94 1307 95 1310 89 1307 82 1305 85 1302 95 1308 94 1303 102 1308 100 1300 99 1302 94 1296 95 1299 89 1296 81 1293 83 1290 92 1296 91 1291 98 1297 97 1288 95 1290 92 1284 92 1287 87 1284 79 1280 81 1277 88 1283 87 1278 93 1281 92 1275 91 1277 88 1271 89 1274 84 1271 79 1271 80 1268 87 1274 86 1269 91 1272 90 1266 89 1268 86 1262 87 1265 83 1262 80 1259 82 1256 89 1262 88 1257 94 1263 93 1254 92 1256 89 1250 89 1253 85 1250 78 1247 80 1244 86 1250 85 1245 90 1247 89 1242 88 1244 85 1238 86 1241 82 1238 79 1237 80 1234 86 1240 85 1235 91 1240 90 1232 89 1234 86 1228 87 1231 83 1228 78 1225 79 1222 84 1228 84 1223 88 1227 87 1220 87 1222 84 1216 85 1219 81 1216 77 1214 78 1211 82 1217 81 1212 85 1215 84 1209 84 1211 82 1205 82 1208 79 1205 76 1202 77 1199 80 1205 80 1200 83 1201 82 1197 82 1199 80 1193 80 1196 78 1193 75 1192 76 1189 80 1195 79 1190 82 1195 81 1187 81 1189 79 1183 80 1186 78 1183 75 1178 76 1175 78 1181 78 1176 80 1181 80 1173 80 1175 78 1169 79 1172 77 1169 74 1166 75 1163 77 1169 77 1164 79 1168 79 1161 78 1163 77 1157 77 1160 76 1157 74 1155 75 1152 77 1158 76 1153 78 1155 78 1150 77 1152 76 1146 77 1149 75 1146 74 1144 74 1141 76 1147 75 1142 77 1143 76 1139 76 1141 75 1135 76 1138 75 1135Z"/>
      <path class="gtPine" d="M983 1015L980 1020 979 1023 980 1020 979 1026 979 1024 978 1029 980 1027 980 1032 981 1026 981 1029 979 1035 977 1038 977 1035 976 1041 976 1039 975 1043 978 1042 977 1047 980 1041 980 1044 978 1046 976 1049 976 1046 975 1052 974 1050 974 1056 976 1053 976 1058 979 1052 980 1055 976 1059 973 1062 974 1059 972 1065 971 1063 971 1069 974 1066 974 1071 978 1065 979 1068 976 1068 973 1071 973 1068 971 1074 971 1072 970 1080 974 1075 973 1080 977 1074 978 1077 974 1082 971 1085 971 1082 969 1088 968 1086 967 1092 971 1089 971 1094 976 1088 977 1091 974 1095 971 1098 971 1095 969 1101 968 1099 967 1106 972 1102 971 1107 976 1101 978 1104 974 1107 971 1110 971 1107 969 1113 968 1111 967 1117 972 1114 971 1119 976 1113 977 1116 973 1119 969 1122 970 1119 967 1125 966 1123 965 1129 970 1126 970 1131 975 1125 977 1128 971 1131 966 1134 967 1131 964 1137 963 1135 962 1141 968 1138 967 1143 974 1137 976 1140 970 1144 965 1147 965 1144 962 1150 961 1148 960 1154 966 1151 965 1156 973 1150 975 1153 969 1153 964 1156 965 1153 962 1159 960 1157 959 1161 966 1160 965 1165 973 1159 975 1162 969 1167 964 1170 964 1167 961 1173 959 1171 958 1177 965 1174 964 1179 972 1173 974 1176 965 1178 959 1181 960 1178 955 1184 954 1182 952 1188 961 1185 960 1190 970 1184 972 1187 968 1192 962 1195 963 1192 959 1198 957 1196 956 1201 964 1199 963 1204 971 1198 974 1201 965 1203 958 1206 959 1203 955 1209 953 1207 951 1213 960 1210 959 1215 969 1209 972 1212 965 1214 959 1217 960 1214 955 1220 954 1218 952 1222 961 1221 960 1226 970 1220 972 1223 963 1226 956 1229 957 1226 951 1232 950 1230 948 1235 958 1233 956 1238 968 1232 971 1235 962 1239 954 1242 955 1239 950 1245 948 1243 946 1248 957 1246 955 1251 967 1245 970 1248 960 1250 951 1253 953 1250 946 1256 944 1254 942 1261 954 1257 952 1262 966 1256 969 1259 963 1265 955 1268 956 1265 951 1271 949 1269 948 1274 958 1272 956 1277 968 1271 971 1274 958 1277 949 1280 950 1277 944 1283 942 1281 940 1286 952 1284 950 1289 964 1283 968 1286 960 1288 952 1291 953 1288 947 1294 945 1292 944 1300 955 1295 953 1300 966 1294 969 1297 958 1298 948 1301 950 1298 943 1304 941 1302 939 1310 951 1305 949 1310 964 1304 967 1307 959 1313 950 1316 952 1313 945 1319 943 1317 941 1323 953 1320 951 1325 965 1319 968 1322 959 1325 950 1328 952 1325 945 1331 943 1329 941 1335 953 1332 951 1337 965 1331 968 1334 963 1336 956 1339 957 1336 952 1342 950 1340 948 1345 958 1343 957 1348 968 1342 971 1345 980 1353 981 1375 985 1375 986 1353 998 1344 1002 1341 1016 1347 1014 1342 1026 1347 1024 1339 1022 1341 1015 1335 1017 1338 1008 1335 998 1333 1001 1330 1015 1336 1014 1331 1025 1336 1023 1328 1021 1330 1015 1324 1016 1327 1007 1324 999 1321 1003 1318 1018 1324 1016 1319 1029 1323 1027 1316 1025 1318 1018 1312 1019 1315 1009 1312 999 1309 1002 1306 1017 1312 1016 1307 1028 1311 1026 1304 1024 1306 1017 1300 1018 1303 1009 1300 998 1296 1002 1293 1016 1299 1015 1294 1027 1297 1025 1291 1022 1293 1016 1287 1017 1290 1008 1287 999 1284 1003 1281 1019 1287 1017 1282 1030 1283 1028 1279 1025 1281 1018 1275 1020 1278 1010 1275 999 1270 1003 1267 1019 1273 1017 1268 1030 1271 1028 1265 1025 1267 1018 1261 1020 1264 1010 1261 998 1261 1002 1258 1016 1264 1014 1259 1026 1263 1024 1256 1022 1258 1015 1252 1017 1255 1008 1252 996 1246 999 1243 1012 1249 1010 1244 1021 1249 1019 1241 1017 1243 1011 1237 1013 1240 1005 1237 996 1234 999 1231 1012 1237 1010 1232 1021 1237 1019 1229 1017 1231 1011 1225 1013 1228 1005 1225 994 1223 997 1220 1007 1226 1006 1221 1014 1223 1013 1218 1011 1220 1007 1214 1008 1217 1001 1214 995 1213 998 1210 1009 1216 1008 1211 1018 1214 1016 1208 1014 1210 1009 1204 1010 1207 1003 1204 993 1199 995 1196 1004 1202 1003 1197 1010 1198 1009 1194 1008 1196 1003 1190 1004 1193 999 1190 994 1186 997 1183 1007 1189 1006 1184 1015 1190 1013 1181 1012 1183 1007 1177 1008 1180 1001 1177 992 1175 994 1172 1003 1178 1002 1173 1009 1179 1007 1170 1006 1172 1002 1166 1003 1169 998 1166 992 1164 994 1161 1002 1167 1001 1162 1008 1163 1006 1159 1005 1161 1001 1155 1002 1158 997 1155 991 1153 993 1150 1001 1156 1000 1151 1007 1153 1005 1148 1004 1150 1001 1144 1001 1147 996 1144 992 1138 994 1135 1002 1141 1001 1136 1009 1140 1007 1133 1006 1135 1002 1129 1003 1132 998 1129 990 1125 992 1122 998 1128 997 1123 1003 1128 1002 1120 1001 1122 998 1116 999 1119 994 1116 990 1117 991 1114 998 1120 997 1115 1003 1118 1002 1112 1001 1114 998 1108 998 1111 994 1108 988 1101 990 1098 995 1104 994 1099 998 1101 998 1096 997 1098 994 1092 995 1095 992 1092 988 1093 989 1090 994 1096 994 1091 998 1092 997 1088 996 1090 994 1084 995 1087 991 1084 987 1077 988 1074 992 1080 992 1075 995 1079 995 1072 994 1074 992 1068 993 1071 990 1068 986 1066 987 1063 990 1069 990 1064 993 1070 992 1061 992 1063 990 1057 990 1060 988 1057 987 1055 987 1052 991 1058 990 1053 993 1057 993 1050 992 1052 991 1046 991 1049 989 1046 985 1041 986 1038 988 1044 988 1039 990 1044 990 1036 989 1038 988 1032 988 1035 987 1032 985 1032 985 1029 987 1035 987 1030 988 1031 988 1027 988 1029 987 1023 987 1026 986 1023Z"/>
      <path class="gtPine" d="M950 1156L947 1162 946 1165 946 1162 946 1168 946 1166 945 1173 947 1169 946 1174 948 1168 948 1171 946 1175 945 1178 945 1175 944 1181 944 1179 943 1186 945 1182 945 1187 947 1181 948 1184 945 1185 943 1188 943 1185 942 1191 941 1189 941 1197 943 1192 943 1197 946 1191 947 1194 943 1197 941 1200 941 1197 940 1203 939 1201 939 1206 942 1204 941 1209 945 1203 946 1206 942 1210 939 1213 939 1210 937 1216 936 1214 935 1221 940 1217 939 1222 944 1216 945 1219 943 1222 940 1225 941 1222 939 1228 938 1226 937 1232 941 1229 940 1234 945 1228 946 1231 942 1232 939 1235 940 1232 937 1238 937 1236 936 1241 940 1239 939 1244 944 1238 945 1241 940 1245 937 1248 937 1245 935 1251 934 1249 933 1257 938 1252 937 1257 943 1251 944 1254 938 1257 934 1260 934 1257 931 1263 930 1261 929 1267 935 1264 934 1269 941 1263 943 1266 936 1267 931 1270 932 1267 928 1273 927 1271 926 1279 932 1274 931 1279 939 1273 941 1276 937 1278 932 1281 933 1278 929 1284 928 1282 927 1287 933 1285 932 1290 940 1284 942 1287 934 1293 927 1296 928 1293 924 1299 923 1297 921 1304 929 1300 928 1305 938 1299 940 1302 935 1303 929 1306 930 1303 926 1309 924 1307 923 1314 931 1310 930 1315 938 1309 941 1312 935 1316 930 1319 931 1316 927 1322 926 1320 924 1324 932 1323 931 1328 939 1322 941 1325 935 1329 930 1332 930 1329 926 1335 925 1333 924 1340 931 1336 930 1341 939 1335 941 1338 935 1338 930 1341 931 1338 927 1344 925 1342 924 1347 931 1345 930 1350 939 1344 941 1347 935 1350 930 1353 931 1350 927 1356 925 1354 924 1360 931 1357 930 1362 939 1356 941 1359 935 1362 929 1365 930 1362 926 1368 924 1366 923 1371 931 1369 929 1374 938 1368 941 1371 947 1380 948 1402 952 1402 953 1380 959 1374 961 1371 970 1377 969 1372 977 1373 975 1369 974 1371 970 1365 971 1368 965 1365 959 1361 961 1358 970 1364 969 1359 976 1360 975 1356 974 1358 970 1352 971 1355 965 1352 960 1347 963 1344 973 1350 971 1345 980 1347 978 1342 977 1344 972 1338 973 1341 967 1338 959 1336 961 1333 970 1339 969 1334 976 1338 974 1331 973 1333 969 1327 970 1330 965 1327 961 1325 963 1322 973 1328 972 1323 980 1328 979 1320 977 1322 973 1316 973 1319 967 1316 958 1315 960 1312 967 1318 966 1313 973 1315 972 1310 971 1312 967 1306 968 1309 963 1306 960 1300 962 1297 972 1303 970 1298 978 1302 977 1295 976 1297 971 1291 972 1294 966 1291 958 1288 960 1285 967 1291 967 1286 973 1291 972 1283 971 1285 967 1279 968 1282 963 1279 957 1278 959 1275 966 1281 965 1276 971 1278 970 1273 969 1275 965 1269 966 1272 962 1269 957 1266 959 1263 965 1269 965 1264 970 1269 969 1261 968 1263 965 1257 966 1260 962 1257 956 1253 957 1250 962 1256 962 1251 966 1253 966 1248 965 1250 962 1244 963 1247 959 1244 956 1241 957 1238 962 1244 961 1239 966 1244 965 1236 964 1238 962 1232 962 1235 959 1232 955 1231 956 1228 961 1234 961 1229 965 1233 964 1226 963 1228 961 1222 962 1225 958 1222 955 1219 956 1216 961 1222 960 1217 964 1219 964 1214 963 1216 961 1210 961 1213 958 1210 953 1207 954 1204 957 1210 957 1205 960 1208 959 1202 959 1204 957 1198 958 1201 956 1198 953 1194 953 1191 956 1197 956 1192 958 1197 957 1189 957 1191 956 1185 956 1188 954 1185 953 1183 953 1180 956 1186 955 1181 957 1184 957 1178 957 1180 956 1174 956 1177 954 1174 951 1172 952 1169 953 1175 953 1170 954 1175 954 1167 954 1169 953 1163 953 1166 952 1163Z"/>
    </g>
    <g fill="none" stroke="var(--lake-rim)" stroke-linecap="round" stroke-width="4">
      <path class="gtRipple" d="M362 1318h66m18 0h23m152 12h56m-388 23h113m80 22h35m9 0h97m84 29h67m-431 51h86m139 34h126m-282 36h69"/>
      <path class="gtRipple" d="M518 1297h68m143 20h57m-178 32h94m-475 31h53m103 33h104m17 0h42m109 26h63m-400 34h58m178 44h79m-245 28h119"/>
      <path class="gtRipple" stroke-width="2.5" stroke="currentColor" d="M386 1331h74m-187 33h63m178 28h82m104 35h58m-288 13h86m-242 17h54m45 46h138m104 22h72"/>
      <path class="gtRipple" stroke-width="5" d="M737 1340h32m12 0h16m-101 42h49m-115 33h32m-43 42h60m12 0h15m-97 37h39m-153 45h64"/>
    </g>
  </svg>
</div>`)
      lakeScene = modal.firstElementChild
    }
    if (reduceModalMotion() || !lakeScene.getAnimations) return
    const now = document.timeline?.currentTime
    if (now == null) return
    lakeEpoch ??= now
    for (const animation of lakeScene.getAnimations({subtree:true})) {
      if (animation.effect?.getTiming().iterations === Infinity) animation.startTime = lakeEpoch
    }
  }

  const openFocus = () => {
    const ratio = totalSec > 0 ? Math.max(0, Math.min(1, remSec / totalSec)) : 0
    const off = (FOCUS_CIRC * (1 - ratio)).toFixed(2)
    const st = readFocusStats()
    const ghostOn = !!db.ghost?.active, ghostLeft = ghostOn ? Math.max(0, db.ghost.days - ghostElapsedDays(db.ghost.startDay)) : 0
    show('Focus Mode', `<div class="v2FocusBody"><div class="segment"><button type="button" data-fmode="focus" class="${focusMode === 'focus' ? 'on' : ''}" aria-pressed="${focusMode === 'focus'}">โฟกัส</button><button type="button" data-fmode="break" class="${focusMode === 'break' ? 'on' : ''}" aria-pressed="${focusMode === 'break'}">พักสั้น 5 น.</button></div>
      <div class="segment focusActivity" role="group" aria-label="กิจกรรม">${Object.entries(activities).map(([id, label]) =>
        `<button type="button" data-activity="${id}">${label}</button>`).join('')}</div>
      <div class="v2FocusPresets"${focusMode !== 'focus' ? ' hidden' : ''}>${FOCUS_PRESETS.map(m => `<button type="button" data-mins="${m}" aria-pressed="${m === focusMins}">${m} น.</button>`).join('')}<button type="button" id="customTime" aria-label="กำหนดเวลาเอง">กำหนดเอง</button></div>
      <form id="timeEditor" hidden>
        <button type="button" id="cancelTime">ยกเลิก</button>
        <input type="number" id="focusMinutes" inputmode="numeric" min="1" max="180" step="1" required aria-label="เวลา 1 ถึง 180 นาที">
        <label for="focusMinutes">นาที</label>
        <button type="submit" id="applyTime">ตกลง</button>
      </form>
      <div class="v2FocusRing"><svg viewBox="0 0 180 180" aria-hidden="true"><g stroke="#367d6a" aria-hidden="true">${Array.from({length:60},(_,i)=>`<path transform="rotate(${i*6} 90 90)" d="M90 15v${i%5?2.4:5}" stroke-width="${i%5?.4:.8}"/>`).join('')}</g><circle class="v2FocusTrack" cx="90" cy="90" r="80"/><circle class="v2FocusArc" cx="90" cy="90" r="80" stroke-dasharray="${FOCUS_CIRC}" stroke-dashoffset="${off}"/><circle class="lakeHand" cx="90" cy="10" r="3.8" fill="#237e69" stroke="white" stroke-width="1.4"/></svg><div class="v2FocusCenter"><strong class="v2FocusTime">${fmtClock(remSec)}</strong><span class="v2FocusState">${focusStateText()}</span></div></div><div class="v2FocusActions"><button type="button" id="v2FocusStart" class="primary">${focusRunning ? 'หยุดชั่วคราว' : (remSec < totalSec && remSec > 0 ? 'ทำต่อ' : (focusMode === 'focus' ? 'เริ่มโฟกัส' : 'เริ่มพักสั้น'))}</button><button type="button" id="v2FocusReset" class="secondary">รีเซ็ต</button></div><button type="button" id="v2OpenGhost" class="ghostEntryBtn${ghostOn ? ' is-active' : ''}"><span class="ghostEntryIcon" aria-hidden="true">${icon('ghost')}</span><span class="ghostEntryText"><b lang="en">GHOST MODE</b><small>${ghostOn ? 'กำลังโฟกัส · ' + esc(db.ghost.goal) : 'ตั้งเป้า 3–7 วัน โฟกัสลึกแบบนับถอยหลัง'}</small></span><span class="ghostEntryMeta">${ghostOn ? `<span class="ghostEntryBadge">เหลือ ${ghostLeft} วัน</span>` : icon('chevron')}</span></button><button type="button" id="gtQuietSettings" class="v2FocusMeta">ตั้งค่าการแจ้งเตือน</button><p class="v2FocusMeta">${st.n ? `วันนี้โฟกัสสำเร็จ ${st.n} รอบ · ${st.mins} นาที` : 'เลือกช่วงเวลาสั้นๆ แล้วกดเริ่มโฟกัส'}</p></div>`)
    $('#v2OpenGhost').onclick = () => {
      modal.close()
      if (db.ghost?.active) openGhostScreen()
      else openGhostSetup()
    }
    $('#gtQuietSettings').onclick = focusSettings
    mountLakeScene()
    modal.querySelectorAll('[data-fmode]').forEach(b => { b.onclick = () => setFocusMode(b.dataset.fmode) })
    const editor = $('#timeEditor'), input = $('#focusMinutes')
    modal.querySelectorAll('[data-activity]').forEach(b => {
      b.onclick = () => {
        if (focusActivityId === b.dataset.activity) return
        focusActivityId = b.dataset.activity
        editor.hidden = true
        resetFocus(durations[focusActivityId])
      }
    })
    $('#customTime').onclick = () => {
      editor.hidden = false
      input.value = focusMins
      updateFocusUI()
      input.focus()
      input.select()
    }
    $('#cancelTime').onclick = () => {
      editor.hidden = true
      updateFocusUI()
    }
    editor.onsubmit = event => {
      event.preventDefault()
      if (!input.checkValidity()) return
      editor.hidden = true
      resetFocus(input.valueAsNumber)
    }
    modal.querySelectorAll('[data-mins]').forEach(b => { b.onclick = () => resetFocus(Number(b.dataset.mins)) })
    const startBtn = $('#v2FocusStart')
    const resetBtn = $('#v2FocusReset')
    if (startBtn) startBtn.onclick = toggleFocusRun
    if (resetBtn) resetBtn.onclick = () => resetFocus()
    updateFocusUI()
    if (motionOK()) {
      easeFocus($('.v2FocusBody'), [{opacity:.35},{opacity:1}], 340)
      easeFocus($('.v2FocusRing'), [{transform:'scale(.97)'},{transform:'none'}], 400)
    }
  }

  // Ghost Mode (Full-Screen Deep Focus Countdown)
  function ghostElapsedDays(startDay, todayDay = day()) {
    const diff = Date.parse(todayDay) - Date.parse(startDay)
    return Number.isFinite(diff) ? Math.max(0, Math.round(diff / 86400000)) : 0
  }

  function removeGhostScreen() {
    $('#ghostScreen')?.remove()
  }

  function openGhostSetup(prefill = {}) {
    const initDays = Number.isInteger(prefill.days) ? Math.min(90, Math.max(1, prefill.days)) : 7
    const initGoal = typeof prefill.goal === 'string' ? prefill.goal.slice(0, 100) : ''
    const initTasks = Array.isArray(prefill.tasks) && prefill.tasks.length ? prefill.tasks.slice(0, 5) : ['ทำสิ่งสำคัญที่สุด 1 อย่าง', 'ไม่วอกแวกนอกแผน']
    let draftBg = db.ghost?.bg || ''

    show('ตั้งค่า Ghost Mode', `<div class="ghostSetup">
      <p class="muted">ตั้งเป้าระยะสั้นให้ชัด เมื่อเปิดใช้งาน แอปจะเข้าสู่หน้า <b lang="en">GHOST MODE</b> ทันทีทุกครั้งที่เปิด</p>
      <div class="ghostPresets" role="group" aria-label="จำนวนวัน">${[3, 7, 14].map(d => `<button type="button" class="choice" data-ghost-days="${d}" aria-pressed="${d === initDays}">${d} วัน</button>`).join('')}</div>
      <label>จำนวนวัน (1–90 วัน)<input id="ghostDays" type="number" inputmode="numeric" min="1" max="90" value="${initDays}" required></label>
      <label>เรื่องที่จะโฟกัส<input id="ghostGoal" maxlength="100" value="${esc(initGoal)}" placeholder="เช่น อ่านหนังสือและสรุปงานทุกวัน" required></label>
      <div class="ghostTaskEditorWrap">
        <div class="noteChaptersHead"><b>สิ่งที่ต้องทำทุกวัน (1–5 ข้อ)</b><button type="button" class="secondary" id="ghostAddTask">+ เพิ่มข้อ</button></div>
        <div id="ghostTaskInputs" class="ghostTaskInputs"></div>
      </div>
      <div class="ghostBgPicker">
        <label class="choice pick">${icon('camera')}เลือกรูปพื้นหลัง (ไม่บังคับ)<input id="ghostBgFile" type="file" accept="image/*"></label>
        <div id="ghostBgPreview" class="ghostBgPreview" ${draftBg ? '' : 'hidden'}></div>
        <small id="ghostBgStatus" class="muted" role="status"></small>
      </div>
      <button type="button" id="ghostStartBtn" class="primary wide">เริ่ม GHOST MODE</button>
    </div>`)

    const daysInput = $('#ghostDays')
    const goalInput = $('#ghostGoal')
    const tasksWrap = $('#ghostTaskInputs')
    const bgFile = $('#ghostBgFile')
    const bgPreview = $('#ghostBgPreview')
    const bgStatus = $('#ghostBgStatus')
    const startBtn = $('#ghostStartBtn')

    const renderTaskInputs = (values = initTasks) => {
      tasksWrap.innerHTML = values.map((val, idx) => `<div class="ghostTaskInputRow"><input maxlength="80" value="${esc(val)}" placeholder="ข้อที่ ${idx + 1}"><button type="button" class="text danger" data-del-gtask="${idx}"${values.length <= 1 ? ' hidden' : ''}>ลบ</button></div>`).join('')
      tasksWrap.querySelectorAll('[data-del-gtask]').forEach(btn => {
        btn.onclick = () => {
          const cur = Array.from(tasksWrap.querySelectorAll('input')).map(el => el.value)
          cur.splice(Number(btn.dataset.delGtask), 1)
          renderTaskInputs(cur.length ? cur : [''])
        }
      })
      $('#ghostAddTask').disabled = values.length >= 5
    }
    renderTaskInputs()

    $('#ghostAddTask').onclick = () => {
      const cur = Array.from(tasksWrap.querySelectorAll('input')).map(el => el.value)
      if (cur.length >= 5) return
      cur.push('')
      renderTaskInputs(cur)
      tasksWrap.lastElementChild?.querySelector('input')?.focus()
    }

    modal.querySelectorAll('[data-ghost-days]').forEach(btn => {
      btn.onclick = () => {
        daysInput.value = btn.dataset.ghostDays
        modal.querySelectorAll('[data-ghost-days]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)))
      }
    })

    const renderPreview = () => {
      if (!draftBg) { bgPreview.hidden = true; bgPreview.innerHTML = ''; return }
      bgPreview.hidden = false
      bgPreview.innerHTML = `<img class="ghostPreviewImg" src="${draftBg}" alt="ตัวอย่างพื้นหลัง"><button type="button" class="text danger" id="ghostClearBg">ลบรูปพื้นหลัง</button>`
      $('#ghostClearBg').onclick = () => { draftBg = ''; renderPreview() }
    }
    renderPreview()

    bgFile.onchange = async () => {
      if (!bgFile.files?.length) return
      bgFile.disabled = startBtn.disabled = true
      bgStatus.textContent = 'กำลังเตรียมรูปพื้นหลัง…'
      try {
        draftBg = await compressCover(bgFile.files[0], 350000, [1080, 800, 640])
        bgStatus.textContent = ''
        renderPreview()
      } catch {
        bgStatus.textContent = 'เปิดรูปนี้ไม่ได้ ลองเลือกรูป JPG หรือ PNG'
      } finally {
        bgFile.value = ''
        bgFile.disabled = startBtn.disabled = false
      }
    }

    startBtn.onclick = async () => {
      const days = Math.floor(Number(daysInput.value))
      const goal = goalInput.value.trim()
      const tasks = Array.from(tasksWrap.querySelectorAll('input')).map(el => el.value.trim()).filter(Boolean).slice(0, 5)
      if (!Number.isInteger(days) || days < 1 || days > 90) return toast('กรุณาใส่จำนวนวัน 1–90 วัน')
      if (!goal) return toast('กรุณาใส่เรื่องที่จะโฟกัส')
      if (!tasks.length) return toast('กรุณาใส่รายการอย่างน้อย 1 ข้อ')
      const prev = db.ghost
      db.ghost = { active: true, startDay: day(), days, goal, tasks, checks: {}, ...(draftBg ? { bg: draftBg } : {}) }
      modal.close()
      if (!await save('เริ่ม GHOST MODE แล้ว')) {
        db.ghost = prev
        return
      }
      openGhostScreen()
    }
  }
  window.openGhostSetup = openGhostSetup

  function openGhostScreen() {
    const g = db.ghost
    if (!g?.active) { removeGhostScreen(); return }
    const today = day()
    const elapsed = ghostElapsedDays(g.startDay, today)
    const remaining = Math.max(0, g.days - elapsed)
    const doneToday = Array.isArray(g.checks?.[today]) ? g.checks[today] : []
    const totalChecks = Object.values(g.checks || {}).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0)
    const activeDaysCount = Object.values(g.checks || {}).filter(arr => Array.isArray(arr) && arr.length > 0).length
    const progressPct = Math.min(100, Math.round((Math.min(g.days, elapsed + (doneToday.length >= g.tasks.length ? 1 : 0)) / g.days) * 100))

    let screen = $('#ghostScreen')
    if (!screen) {
      screen = document.createElement('section')
      screen.id = 'ghostScreen'
      screen.className = 'ghostScreen'
      screen.setAttribute('aria-label', 'Ghost Mode')
      document.body.append(screen)
    }

    const bgHtml = g.bg ? `<img class="ghostBg" src="${g.bg}" alt="">` : ''
    if (remaining === 0) {
      screen.innerHTML = `${bgHtml}<div class="ghostScrim"></div><div class="ghostInner ghostDone">
        <span class="ghostTitle" lang="en">GHOST MODE</span>
        <strong class="ghostCount" aria-label="ครบกำหนดแล้ว">0</strong>
        <p class="ghostCountSub">ครบ ${g.days} วันแล้ว · ยอดเยี่ยมมาก!</p>
        <p class="ghostGoal">${esc(g.goal)}</p>
        <div class="ghostStatsCard"><div><b>${activeDaysCount}</b><small>วันที่ลงมือทำ</small></div><div><b>${totalChecks}</b><small>ข้อที่ทำสำเร็จ</small></div></div>
        <button type="button" id="ghostFinishBtn" class="primary wide">กลับสู่หน้าหลัก</button>
      </div>`
      $('#ghostFinishBtn').onclick = async () => {
        const prev = db.ghost
        db.ghost = { ...g, active: false, completedAt: today }
        if (!await save('จบ GHOST MODE สำเร็จ!')) { db.ghost = prev; return }
        removeGhostScreen()
        render()
      }
      return
    }

    screen.innerHTML = `${bgHtml}<div class="ghostScrim"></div><div class="ghostInner">
      <span class="ghostTitle" lang="en">GHOST MODE</span>
      <div class="ghostCounterWrap">
        <strong class="ghostCount">${remaining}</strong>
        <span class="ghostCountSub">วันที่เหลือ · จาก ${g.days} วัน</span>
      </div>
      <progress class="ghostProgress" max="100" value="${progressPct}" aria-label="ความคืบหน้า"></progress>
      <p class="ghostGoal">${esc(g.goal)}</p>
      <div class="ghostCard">
        <div class="ghostCardHead"><b>สิ่งที่ต้องทำวันนี้</b><small>${doneToday.length} / ${g.tasks.length}</small></div>
        <div class="ghostTasks">${g.tasks.map((t, i) => {
          const checked = doneToday.includes(i)
          return `<button type="button" class="ghostTaskBtn${checked ? ' is-done' : ''}" data-ghost-task="${i}" aria-pressed="${checked}"><span class="ghostCheckBox" aria-hidden="true">${checked ? icon('check') : ''}</span><span>${esc(t)}</span></button>`
        }).join('')}</div>
        <small class="ghostSummary">ทำไปแล้ว ${activeDaysCount} วัน · สะสม ${totalChecks} ข้อ</small>
      </div>
      <div class="ghostFooter">
        <button type="button" id="ghostExitBtn" class="text">ออกก่อนครบกำหนด</button>
      </div>
    </div>`

    screen.querySelectorAll('[data-ghost-task]').forEach(btn => {
      btn.onclick = async () => {
        if (busy) return
        const idx = Number(btn.dataset.ghostTask)
        const prevChecks = g.checks ? { ...g.checks } : {}
        const cur = new Set(Array.isArray(g.checks?.[today]) ? g.checks[today] : [])
        if (cur.has(idx)) cur.delete(idx)
        else cur.add(idx)
        g.checks = { ...prevChecks, [today]: [...cur].sort((a, b) => a - b) }
        playTick(g.checks[today].length === g.tasks.length)
        openGhostScreen()
        if (!await save(g.checks[today].length === g.tasks.length ? 'ครบทุกข้อวันนี้แล้ว!' : 'บันทึกแล้ว')) {
          g.checks = prevChecks
          openGhostScreen()
        }
      }
    })

    $('#ghostExitBtn').onclick = () => {
      show('ออกจาก Ghost Mode?', `<p class="muted">เหลืออีก ${remaining} วันก็จะครบกำหนดแล้ว ต้องการออกตอนนี้เลยไหม?</p>
        <div class="actions"><button type="button" class="secondary" id="ghostStay">อยู่ต่อ</button><button type="button" class="danger" id="ghostConfirmExit">ยืนยันออก</button></div>`)
      $('#ghostStay').onclick = () => modal.close()
      $('#ghostConfirmExit').onclick = async () => {
        const prev = db.ghost
        db.ghost = { ...g, active: false }
        modal.close()
        if (!await save('ออกจาก Ghost Mode แล้ว')) { db.ghost = prev; return }
        removeGhostScreen()
        render()
      }
    }
  }
  window.openGhostScreen = openGhostScreen

  window.openFocus = openFocus
  let checkedSession = false
  function resumeQuietTimer() {
    if (checkedSession || me?.status !== 'active') return
    checkedSession = true
    let saved
    try { saved = JSON.parse(sessionStorage.getItem(reminderKey()+'.timer')) } catch {}
    if (!saved || !Object.hasOwn(durations, saved.focusActivityId) ||
        !Number.isInteger(saved.focusMins) || saved.focusMins < 1 || saved.focusMins > 180 ||
        !Number.isSafeInteger(saved.focusEndAt)) return
    const left = Math.ceil((saved.focusEndAt - Date.now()) / 1000)
    if (left > saved.focusMins * 60) return
    focusActivityId = saved.focusActivityId
    resetFocus(saved.focusMins)
    remSec = Math.max(0,left)
    openFocus()
    if (left > 0) startFocusTick(saved.focusEndAt)
    else onFocusComplete()
  }
  navigator.serviceWorker?.addEventListener('message', event => {
    if (event.data === 'gt-today' && !modal.open && !busy && me?.status === 'active') go('home')
  })
  const focusBtnEl = $('#focusBtn')
  if (focusBtnEl) {
    focusBtnEl.innerHTML = icon('clock')
    focusBtnEl.onclick = openFocus
  }
  const focusFloatEl = $('#focusFloat')
  if (focusFloatEl) focusFloatEl.onclick = openFocus
  modal.addEventListener('close', () => requestAnimationFrame(updateFocusUI))
  updateFocusUI()

  // Sanctuary v2 Home
  window.home = () => renderHome(main)
  function renderHome(target) {
    const today = day()
    const { days, monthTotals, streak, current } = growthStats()
    const tStats = todayStats(days.get(today) || {})
    const reflectedToday = db.items.some(x => x.type === 'note' && typeof x.body === 'string' && x.body.startsWith('บันทึกปิดวัน · ' + today))
    const closureHtml = !tStats.allDone ? '' : reflectedToday
      ? `<section class="v2ClosureDone"><div class="v2ClosureBadge">${icon('check')}<span>บันทึกปิดวันเรียบร้อยแล้ว</span></div><button type="button" class="secondary" onclick="edit('note')">เขียนบันทึกเพิ่ม</button></section>`
      : `<section class="v2Closure"><b>ปิดวันอย่างภูมิใจ</b><p>คุณทำครบทุกเป้าหมายของวันนี้แล้ว — บันทึกความรู้สึกสั้นๆ ใน 1 แตะ</p><div class="actions">${['ภูมิใจในตัวเอง', 'เหนื่อยแต่ไม่ยอมแพ้', 'ได้เรียนรู้สิ่งใหม่'].map(t => `<button type="button" data-reflect="${t}">${t}</button>`).join('')}<button type="button" onclick="edit('note')">เขียนเอง</button></div></section>`
    const remaining = combineToday(tStats.entries.filter(e => e.value < e.g))
    const nextTask = remaining[0]
    const hasTasks = tStats.entries.length || todoItems().some(t => t.due.slice(0,10) <= today)
    const summaryTitle = nextTask ? 'วันนี้เหลือ ' + remaining.length + ' งาน' : hasTasks ? 'วันนี้ครบแล้ว' : 'วันนี้ยังไม่มีงาน'
    const nextLabel = nextTask
      ? [nextTask.late ? 'เลยกำหนด' : 'ถัดไป', nextTask.time, nextTask.name].filter(Boolean).join(' · ')
      : hasTasks ? 'ดูสรุปวันนี้' : 'แตะเพื่อเพิ่มงานแรก'
    const monthHtml = panel(1, monthTotals)
    target.innerHTML = `<section class="hero v2Hero ${db.cover ? 'custom' : ''}"><div class="v2HeroDate">${icon('date')}${new Date().toLocaleDateString('th-TH', { dateStyle: 'full' })}</div><button type="button" class="coverButton" onclick="editCover()">${icon('camera')}${db.cover ? 'เปลี่ยนภาพ' : 'ภาพเป้าหมาย'}</button><div class="v2HeroCopy"><h1>${esc(db.cover?.title || greeting() + me.nickname)}</h1><p class="v2Cue">${esc(momentumCue(streak, tStats))}</p></div><div class="heroPct">${dualRingSvg(tStats.pct, current.pct)}<small>วันนี้ · เดือนนี้</small></div><button type="button" class="primary v2HeroCta" onclick="showPicker()">${icon('plus')}เพิ่มรายการ</button></section>
${weekStripHtml(days)}
${todoHtml()}
${timeBoxHtml()}
<button type="button" class="gtTodaySummary" id="gtRemaining" data-empty="${!hasTasks}">
  <span><strong>${summaryTitle}</strong><small>${esc(nextLabel)}</small></span>${icon('chevron')}
</button>
<div class="v2Section"><h2 lang="en">Goals</h2><div class="v2SectionActions"><button type="button" id="v2LowBtn" class="lowEnergyBtn" aria-pressed="${lowEnergy}">วันพลังน้อย</button><button type="button" class="v2GoalBtn" onclick="goals()">${icon('gear')}ตั้งเป้า</button></div></div>
<div class="v2Stack">${tStats.entries.map(rowHtml).join('') || onboardHtml()}</div>
${closureHtml}
${monthTrendHtml(days, current)}
<details class="v2MonthDetails"><summary><span lang="en">Monthly Goals</span><span class="v2SummaryMeta"><span>${current.pct}%</span><span class="v2Chevron" aria-hidden="true">${icon('chevron')}</span></span></summary>${monthHtml}</details>
<section class="v2RecentSection"><div class="v2RecentHead"><h2 lang="en">Recent Activity</h2><small>ต่อเนื่อง ${streak} วัน</small></div><div class="v2RecentList">${db.items.slice(0, 5).map(recent).join('') || '<div class="empty">' + icon('leaf') + '<span>ยังไม่มีรายการวันนี้</span><button type="button" class="secondary" onclick="edit(\'note\')">เขียนโน้ตแรก</button></div>'}</div></section>
<div class="v2FooterSwitchWrap"><a class="v2FooterSwitch" href="/classic">สลับไปเวอร์ชันคลาสสิก</a></div>`
    if (target === main) window.gtPop(target.querySelector(".initial.big"))
    coverImage(db.cover, target)
    if (target === main) wireHomeEvents()
  }

  // Sanctuary v2 Secondary Views: Journal & Media List
  window.list = () => {
    const q = ($('#q')?.value || '').toLowerCase()
    const f = $('#filter')?.value || ''
    renderItems($('#list'), tab, q, f)
  }
  window.pinEntry=async id=>{
    const x=find(id)
    if(busy || x?.type!=='note')return
    const before=x.pin
    x.pin=!before
    if(!await save(x.pin?'ปักหมุดแล้ว':'ถอนหมุดแล้ว'))x.pin=before
  }
  function renderItems(listEl, tab, q = '', f = '') {
    if (!listEl) return
    const items = db.items
      .filter(x => {
        if (x.type !== tab) return false
        const chList = Array.isArray(x.chapters) ? x.chapters : []
        const catMatch = !f || x.cat === f || chList.some(c => c.cat === f)
        if (!catMatch) return false
        if (!q) return true
        const chText = chList.map(c => [c.title, c.cat, c.body].join(' ')).join(' ')
        return [x.title, x.cat, x.body, x.author, x.url, chText].join(' ').toLowerCase().includes(q)
      })
      .sort((a, b) => Number(!!b.pin) - Number(!!a.pin))

    const emptyCta = (q || f)
      ? `<button type="button" class="secondary" onclick="$('#q').value='';$('#filter').value='';list()">ล้างตัวกรอง</button>`
      : `<button type="button" class="secondary" onclick="edit('${tab}')">${['เพิ่มโน้ตแรก', 'เพิ่มคลิปแรก', 'เพิ่มหนังสือเล่มแรก'][types.indexOf(tab)]}</button>`

    const visible = listEl.isConnected ? items : items.slice(0, 10)
    if (tab === 'read' && shelfView) return drawGrid(listEl, items)
    const byId = new Map(), links = new Map()
    for (const item of db.items) {
      byId.set(item.id, item)
      if (!item.src) continue
      if (!links.has(item.src)) links.set(item.src, [])
      links.get(item.src).push(item)
    }
    listEl.innerHTML = visible.map(x => {
      const id = x.id, src = byId.get(x.src)
      const total = Math.max(0, Number(x.total) || 0)
      const page = Math.max(0, Number(x.page) || 0)
      const rem = total > 0 ? Math.max(0, total - page) : 0
      const pct = total > 0 ? Math.min(100, Math.floor((page / total) * 100)) : 0
      const days = x.due ? Math.round((Date.parse(x.due) - Date.parse(day())) / 86400000) + 1 : 0
      const logCount = Array.isArray(x.log) ? x.log.length : 0

      const readHtml = tab === 'read' ? `<div class="v2ReadProgress">
        <div class="v2ReadMeta"><span>${total > 0 ? `${page.toLocaleString()} / ${total.toLocaleString()} หน้า` : `${page.toLocaleString()} หน้า`}</span><span>${total > 0 ? (rem ? `${pct}%` : 'อ่านจบแล้ว') : 'อ่านสะสม'}</span></div>
        ${total > 0 ? pBarHtml(page, total) : ''}
        ${rem > 0 && x.due ? `<span class="v2PaceBadge${days > 0 ? '' : ' warn'}">${days > 0 ? `อ่านวันละ ${Math.ceil(rem / days).toLocaleString()} หน้า · จบ ${esc(x.due)}` : `เลยกำหนด · เหลือ ${rem.toLocaleString()} หน้า`}</span>` : ''}
      </div>` : ''

      const position = tab === 'listen' ? checkpoint(x) : 0

      const linkedHtml = (links.get(id) || []).map(n => `<button type="button" class="text" onclick="edit('note','${n.id}')">${icon('note')}${esc(n.title)}</button>`).join('')

      if(tab==='note') {
        const chs = Array.isArray(x.chapters) && x.chapters.length ? x.chapters : null
        const noteBodyHtml = chs && chs.length > 1
          ? `<div class="noteChaptersPreview">${chs.map((c, idx) => `<div class="noteChapterPreview"><div class="noteChapterMeta"><b>${esc(c.title || ('บทที่ ' + (idx + 1)))}</b>${c.cat && c.cat !== x.cat ? `<small class="tagPill">${esc(c.cat)}</small>` : ''}</div>${c.body ? `<p>${esc(c.body)}</p>` : ''}</div>`).join('')}</div>`
          : `<span>${esc(chs?.[0]?.body ?? x.body)}</span>`
        return `<article data-saved-id="${esc(id)}" class="v2ItemCard note${x.pin?' pinned':''}">
        <div class="noteTop"><small>${esc(x.cat || 'บันทึก')}${chs && chs.length > 1 ? ` · ${chs.length} บท` : ''} · ${esc(x.updated || '')}</small>
          <button type="button" class="notePin" aria-label="${x.pin?'ถอนหมุด':'ปักหมุด'}" aria-pressed="${!!x.pin}" onclick="pinEntry('${id}')">
            <svg viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="${x.pin?'currentColor':'none'}"><path d="M7 3h10l-1.6 2v5l3.4 3v2H5.2v-2l3.4-3V5zM12 15v7"/></svg>
          </button></div>
        <button type="button" class="notePage" onclick="edit('note','${id}')" aria-label="แก้ไข ${esc(x.title)}">
          <strong>${esc(x.title)}</strong>${noteBodyHtml}
        </button>
        ${x.url?`<a target="_blank" rel="noopener noreferrer" href="${esc(x.url)}">เปิดลิงก์</a>`:''}
        ${src?`<button class="text" onclick="edit('${src.type}','${src.id}')">ดูต้นทาง · ${esc(src.title)}</button>`:''}
        ${linkedHtml?`<div class="v2LinkedNotes">${linkedHtml}</div>`:''}
      </article>`
      }
      return `<article data-saved-id="${esc(id)}" class="v2ItemCard ${tab}">
        <div class="v2ItemKicker"><small>${x.pin ? '★ ' : ''}${esc(x.cat || labels[tab] || sub[tab])}</small>${tab==='listen'?`<button type="button" class="text" aria-label="เมนูคลิป" onclick="clipMenu('${id}')">•••</button>`:`<button type="button" class="text" onclick="edit('${tab}','${id}')">แก้ไข</button>`}</div>
        <h2>${esc(x.title)}</h2>
        <small class="v2ItemMeta">${esc(x.author || src?.title || x.updated || '')}</small>
        <p class="body">${esc(x.body)}</p>
        ${readHtml}${tab === "read" ? readingHistory(x) : ""}
        ${tab==='listen'?transport(x,position):`<div class="actions">
          ${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">เปิดลิงก์</a>` : ''}
          ${tab === 'read' && (!total || rem > 0) ? `<button type="button" onclick="edit('read','${id}',true)">บันทึกการอ่าน</button>` : ''}
          ${tab !== 'note' ? `<button type="button" onclick="edit('note','',false,'${id}')">จดบทเรียน</button>` : src ? `<button type="button" onclick="edit('${src.type}','${src.id}')">ดูต้นทาง</button>` : ''}
        </div>`}
        ${linkedHtml ? `<div class="v2LinkedNotes">${linkedHtml}</div>` : ''}
      </article>`
    }).join('') || `<div class="empty">${icon('leaf')}<span>${q || f ? 'ไม่พบรายการที่ตรงกัน' : 'ยังไม่มีรายการในหมวดนี้'}</span>${emptyCta}</div>`
  }

  // Sanctuary v2 Community Feed
  // Sanctuary v2 KPI & Profile (Single <h1> + Unified Control Hierarchy)
  window.kpiView = () => {
    const stats = growthStats(), { current, previous, hasGoals, hasPrevious, active, streak } = stats
    const delta = current.pct - previous.pct
    const signed = n => (n > 0 ? '+' : '') + n + '%'
    return `<div class="v2KpiWrap">
      <section class="kpiHero"><div class="row"><h2 lang="en">Monthly Score</h2><button type="button" class="v2GoalBtn" onclick="goals()">${icon('gear')}ตั้งเป้าหมาย</button></div>
      ${hasGoals ? `<strong class="kpiScore">${current.pct}%</strong><small>${hasPrevious ? `${delta > 0 ? '▲ ' : delta < 0 ? '▼ ' : ''}${signed(delta)} เทียบกับเดือนก่อน` : 'เดือนแรกของการเก็บสถิติ'}</small>` : '<small>ตั้งเป้าหมายเพื่อเริ่มวัดการเติบโต</small>'}
      <div class="kpiStats"><span>ต่อเนื่อง ${streak} วัน</span><span>บันทึกเดือนนี้ ${active} วัน</span></div></section>
      ${radarChart(stats)}${growthCalendar(stats)}
      <section class="kpiList"><h2 lang="en">Progress</h2>
      ${current.rows.map(({ name, pct, configured }, i) => {
        const prev = previous.rows[i], value = Math.round(pct)
        return `<div class="kpiRow"><div class="row"><strong>${name}</strong>${configured ? `<span>${value}% <small class="tagPill">${prev.logged ? signed(value - Math.round(prev.pct)) : 'ใหม่'}</small></span>` : '<small>ยังไม่ตั้งเป้า</small>'}</div><progress aria-label="${name}" max="100" value="${pct}"></progress></div>`
      }).join('')}</section>
    </div>`
  }

  window.growth = () => renderGrowth(main)
  function renderGrowth(target) {
    const guestCta = me.guest ? `<button type="button" class="primary wide v2GuestCta" onclick="openAuth('login')">เข้าสู่ระบบ / สมัครสมาชิก</button>` : ''
    const adminBtn = me.admin ? `<button type="button" class="choice v2AdminBtn" onclick="dashboard()">${icon('feed')}จัดการสมาชิก</button>` : ''
    const groupsBtn = `<button type="button" class="choice v2AdminBtn" onclick="openGroups()">${icon('goal')}กลุ่มชาเลนจ์</button>`
    target.innerHTML = `<div class="v2ViewHead"><h1 lang="en">Profile</h1></div><section class="profileHead v2ProfileHead"><div class="initial big">${esc(Array.from(me.nickname || 'G')[0])}</div><div><h2>${esc(me.nickname || 'Guest')}</h2><small>${me.guest ? 'โหมด Guest · บันทึกในเบราว์เซอร์นี้' : esc(me.email)}</small></div><button type="button" class="iconBtn" aria-label="ตั้งค่า" title="ตั้งค่า" onclick="settings()">${icon('gear')}</button></section>
${guestCta}${adminBtn}${groupsBtn}
<div class="segment">${[['log', 'บันทึก'], ['kpi', 'KPI เติบโต']].map(([k, label]) => `<button type="button" class="${profileTab === k ? 'on' : ''}" aria-pressed="${profileTab === k}" onclick="profileTab='${k}';growth()">${label}</button>`).join('')}</div>
${profileTab === 'kpi' ? kpiView() : `<div class="v2Section"><h2 lang="en">My Growth</h2><button type="button" class="v2GoalBtn" onclick="goals()">${icon('gear')}ตั้งเป้าหมาย</button></div><article class="v2GroupCard"><h3>กิจกรรมวันนี้</h3>${all.map((_, i) => activity(i, 0)).join('')}${customs().map(c => customActivity(c, 0)).join('')}</article><article class="v2GroupCard"><h3>ประวัติกิจกรรม GT</h3>${db.items.filter(x => !types.includes(x.type)).map(recent).join('') || '<p class="muted">กิจกรรมที่บันทึกเพิ่มเติมจะแสดงที่นี่</p>'}</article>`}
<div class="v2FooterSwitchWrap"><a class="v2FooterSwitch" href="/classic">สลับไปเวอร์ชันคลาสสิก</a></div>`
  }

  // Hick's Law Grouped Picker Modal
  window.showPicker = () => {
    const builtIn = all.map((k, i) => `<button type="button" class="choice" onclick="record(${i})">${badge(k)}<span class="v2PickerLabel"><b>${names[i]}</b><small>${measures[i]}</small></span></button>`).join('')
    const customList = customs().map(c => `<button type="button" class="choice" onclick="recordCustom('${c.id}')">${badge('custom')}<span class="v2PickerLabel"><b>${esc(c.name)}</b><small>${esc(c.unit)}</small></span></button>`).join('')
    show('เพิ่มรายการ', `<div class="v2PickerSection"><h3>บันทึกด่วนรายวัน</h3><div class="v2PickerGrid">${builtIn}</div></div>
<div class="v2PickerSection"><h3>เป้าหมายที่กำหนดเอง</h3>${customList ? `<div class="v2PickerGrid">${customList}</div>` : `<button type="button" class="choice" onclick="goals()">${icon('plus')}เพิ่มเป้าหมายกำหนดเอง</button>`}</div>`)
  }

  // Unified Goals Builder Modal (Preserves 100% of DOM/data contracts)
  window.goals = () => {
    const presets = [
      ['สายเริ่มต้น', { note: 1, read: 10, exercise: 15 }],
      ['สายอ่าน-เรียนรู้', { read: 20, listen: 1, note: 1 }],
      ['สายลุยครบด้าน', { read: 15, exercise: 30, frog: 1, post: 1 }]
    ]
    const numbers = [[1, 2, 3], [1, 2, 3], [5, 10, 20, 30], [15, 30, 45, 60], [1, 2], [1, 2], [1, 2], [500, 1000, 3000]]
    const active = i => !!(goal(i, 0) || goal(i, 1))
    let draftCustom = customs().map(c => ({ ...c }))
    const renderCustomRows = () => draftCustom.map(c => `<div class="goal customRow" data-cid="${c.id}"><div class="row"><b>${esc(c.name)} · ${esc(c.unit)} <small class="tagPill">${pillars[c.pillar]?.[0] || 'จิตใจ'}</small></b><button type="button" class="danger text" data-del-custom="${c.id}">ลบ</button></div>${timeField(c.id)}<div class="pair"><label>ต่อวัน<div class="stepper"><button type="button" class="stepBtn" onclick="stepVal(this,-1)" aria-label="ลด ต่อวัน">−</button><input data-cd="${c.id}" type="number" inputmode="numeric" min="0" max="999999999" value="${c.daily || 0}"><button type="button" class="stepBtn" onclick="stepVal(this,1)" aria-label="เพิ่ม ต่อวัน">+</button></div></label><label>ต่อเดือน<div class="stepper"><button type="button" class="stepBtn" onclick="stepVal(this,-1)" aria-label="ลด ต่อเดือน">−</button><input data-cm="${c.id}" type="number" inputmode="numeric" min="0" max="999999999" value="${c.monthly || 0}"><button type="button" class="stepBtn" onclick="stepVal(this,1)" aria-label="เพิ่ม ต่อเดือน">+</button></div></label></div></div>`).join('')

    form('เป้าหมายของฉัน', `<div class="v2ModalGroup"><h3>ชุดเป้าหมายแนะนำ</h3><small class="muted">แตะเพื่อเติมค่าเริ่มต้นอัตโนมัติ</small><div class="v2PresetBar">${presets.map(([label], i) => `<button type="button" data-preset="${i}">${label}</button>`).join('')}</div></div>
<div class="v2ModalGroup"><h3>หัวข้อเป้าหมายหลัก</h3><p class="muted">เลือกด้านที่อยากตั้งเป้า กดซ้ำเพื่อพักเป้าเมื่อบันทึก ประวัติยังอยู่</p><div class="goalTopics v2TopicGrid">${all.map((k, i) => `<button type="button" data-topic="${i}" aria-pressed="${active(i)}" aria-controls="goal-${k}">${names[i]}</button>`).join('')}</div></div>
${all.map((k, i) => `<div class="goal" id="goal-${k}" ${active(i) ? '' : 'hidden'}><b>${names[i]} · ${measures[i]}</b>${timeField(k)}<div class="actions">${numbers[i].map(n => `<button type="button" data-daily="${n}" data-index="${i}">${n.toLocaleString('th-TH')}</button>`).join('')}</div><div class="pair">${['ต่อวัน', 'ต่อเดือน'].map((l, j) => field('v' + index(i, j), l, goal(i, j) || '', 'type="number" inputmode="numeric" min="0" max="999999999" placeholder="ยังไม่ตั้ง"' + (active(i) ? '' : ' disabled'))).join('')}</div></div>`).join('')}
<h3>เป้าหมายกำหนดเอง (Custom)</h3>
<div id="customList">${renderCustomRows()}</div>
<div class="customAdd"><div class="pair"><label>ชื่อหัวข้อ<input id="cName" maxlength="40" placeholder="เช่น นั่งสมาธิ"></label><label>หน่วย<input id="cUnit" maxlength="16" placeholder="เช่น นาที / ครั้ง"></label></div><div class="pair"><label>เชื่อมด้าน KPI<select id="cPillar">${pillars.map(([pName], pi) => `<option value="${pi}">${pName}</option>`).join('')}</select></label><label>เป้าต่อวัน<div class="stepper"><button type="button" class="stepBtn" onclick="stepVal(this,-1)" aria-label="ลด เป้าต่อวัน">−</button><input id="cDaily" type="number" inputmode="numeric" min="1" max="999999999" value="15"><button type="button" class="stepBtn" onclick="stepVal(this,1)" aria-label="เพิ่ม เป้าต่อวัน">+</button></div></label></div><button type="button" id="addCustomBtn">${icon('plus')}เพิ่มหัวข้อเป้าหมายเอง</button></div>`, v => {
      const nextCustom = draftCustom.map(c => {
        const d = Math.max(0, Math.floor(Number($(`[data-cd="${c.id}"]`)?.value ?? c.daily) || 0))
        const m = Math.max(0, Math.floor(Number($(`[data-cm="${c.id}"]`)?.value ?? c.monthly) || 0))
        return { id: c.id, name: c.name, unit: c.unit, pillar: c.pillar, daily: d, monthly: m }
      })
      runV2Save(() => {
        db.goals = Array.from({ length: 16 }, (_, i) => Number(v['v' + i] || 0))
        db.goalTimes = Object.fromEntries(Array.from(modal.querySelectorAll('[data-gt-time]'))
          .filter(el => validTime(el.value) && !el.closest('[hidden]')).map(el => [el.dataset.gtTime,el.value]))
        db.custom = nextCustom
      }, 'บันทึกแล้ว')
    })

    const alertGroup = document.createElement('div')
    alertGroup.className = 'v2ModalGroup'
    alertGroup.innerHTML = '<button type="button" class="secondary" id="gtAlerts"></button><p class="muted" id="gtAlertStatus" role="status">เตือนขณะเว็บทำงาน · หากต้องการสรุปบนหน้าจอล็อก ให้แตะจำนวนงานที่หน้าแรก</p>'
    modal.querySelector('form').prepend(alertGroup)
    setupAlerts()
    const refreshCustom = () => {
      const values = [...modal.querySelectorAll('#customList input')].map(el=>[el.dataset,el.value])
      $('#customList').innerHTML = renderCustomRows()
      for (const [data,value] of values) {
        const attr = data.cd ? 'cd' : data.cm ? 'cm' : 'gt-time'
        const field = Array.from(modal.querySelectorAll('[data-'+attr+']')).find(el=>el.getAttribute('data-'+attr)===(data.cd||data.cm||data.gtTime))
        if (field) field.value = value
      }
      wireCustom()
    }
    const wireCustom = () => {
      modal.querySelectorAll('[data-del-custom]').forEach(b => b.onclick = () => {
        draftCustom = draftCustom.filter(c => c.id !== b.dataset.delCustom)
        refreshCustom()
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
      refreshCustom()
    }
    const topics = modal.querySelectorAll('[data-topic]')
    function expand(i, on, daily) {
      const card = $('#goal-' + all[i])
      topics[i].setAttribute('aria-pressed', String(on))
      card.hidden = !on
      card.querySelectorAll('input[type=number]').forEach((input, j) => {
        input.disabled = !on
        if (daily !== undefined) input.value = daily * (j ? 30 : 1)
      })
    }
    topics.forEach((btn, i) => btn.onclick = () => expand(i, btn.getAttribute('aria-pressed') !== 'true'))
    modal.querySelectorAll('[data-daily]').forEach(btn => btn.onclick = () => expand(+btn.dataset.index, true, +btn.dataset.daily))
    modal.querySelectorAll('[data-preset]').forEach(btn => btn.onclick = () => {
      for (const [k, n] of Object.entries(presets[btn.dataset.preset][1])) expand(all.indexOf(k), true, n)
    })
  }

  // Settings Modal with Quiet Classic Link
  const sizeKey = 'gtTextSize'
  const sizes = [['sm', 'เล็ก'], ['md', 'กลาง'], ['lg', 'ใหญ่']]
  let textSize = 'md'
  function applySize(value) {
    textSize = sizes.some(([id]) => id === value) ? value : 'md'
    const root = document.documentElement
    root.classList.toggle('font-sm', textSize === 'sm')
    root.classList.toggle('font-lg', textSize === 'lg')
  }
  try { applySize(localStorage.getItem(sizeKey)) } catch { applySize('md') }

  function sizeControl() {
    const section = document.createElement('section')
    section.className = 'textSizeControl'
    section.innerHTML = '<h3 id="textSizeTitle">ขนาดตัวอักษร</h3><div class="segment" role="group" aria-labelledby="textSizeTitle"></div>'
    const group = section.querySelector('.segment')
    for (const [id, label] of sizes) {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = label
      button.dataset.textSize = id
      button.onclick = () => {
        applySize(id)
        sync()
        try { localStorage.setItem(sizeKey, id) } catch { toast('ใช้ขนาดนี้ได้ชั่วคราว เบราว์เซอร์จำค่าไม่ได้') }
      }
      group.appendChild(button)
    }
    function sync() {
      for (const button of group.children) {
        const selected = button.dataset.textSize === textSize
        button.classList.toggle('on', selected)
        button.setAttribute('aria-pressed', String(selected))
      }
    }
    sync()
    return section
  }
  function openGuide() {
    const pages = [
      ['goal', 'ตั้งเป้าแล้วเช็กความคืบหน้าทุกวัน',
        '<div class="guideExample">' + icon('read') + '<b>อ่านหนังสือ</b><span>10 / 15 นาที</span><progress value="10" max="15"></progress></div>'],
      ['note', 'จดไอเดีย เก็บไว้อ่านต่อ',
        '<div class="guideExample">' + icon('note') + '<b>สิ่งที่ได้เรียนรู้วันนี้</b><p>ลองฟังให้จบ ก่อนรีบตอบ</p></div>'],
      ['home', 'แชร์สิ่งที่ทำวันนี้ ให้กำลังใจเพื่อน',
        '<div class="guideExample">' + icon('profile') + '<b>เมย์</b><p>วันนี้อ่านจบไปอีกบทแล้ว</p><small>♡ ถูกใจ　 ·　 แสดงความคิดเห็น</small></div>'],
      ['listen', 'เก็บคลิปและหนังสือไว้ดูต่อ',
        '<div class="guideExample">' + icon('listen') + '<b>ฟังคลิป</b><span>1 ครั้ง</span>' + icon('read') + '<b>อ่านหนังสือ</b><span>24 หน้า</span></div>'],
      ['profile', 'ดูสถิติ เลือกขนาดที่อ่านสบาย', '']
    ]
    const titles = Object.values(labels)
    let index = 0
    function draw(next) {
      if (next < 0 || next >= pages.length) return
      const direction = Math.sign(next - index)
      const tabs = modal.querySelector('.guideTabs')
      const origin = direction && tabs && !reduceModalMotion() && Element.prototype.animate &&
        !matchMedia('(forced-colors: active)').matches &&
        relativeBox(tabs,selectionMotion.get(tabs)?.lens || tabs.querySelector('[aria-current=step]'))
      index = next
      const [, caption, example] = pages[index]
      const last = index === pages.length - 1
      show('แนะนำการใช้งาน · ' + (index + 1) + '/5',
        '<div class="guideTabs" role="group" aria-label="เลือกหน้าคู่มือ">' +
        pages.map(([key], i) => '<button type="button" aria-label="' + titles[i] + '" aria-current="' + (i === index ? 'step' : 'false') + '">' + icon(key) + '</button>').join('') +
        '</div><section class="guideBody" aria-live="polite"><h3>' + titles[index] + '</h3><p>' + caption + '</p>' +
        (last ? '<div class="guidePath">' + icon('gear') + ' โปรไฟล์ → ตั้งค่า</div>' : example) +
        '</section><div class="guideActions"><button type="button" class="secondary" id="guideBack">' + (index ? 'ย้อนกลับ' : 'ข้าม') +
        '</button><button type="button" class="primary" id="guideNext">' + (last ? 'เสร็จแล้ว' : 'ถัดไป') + '</button></div>')
      if(origin){
        const group=modal.querySelector('.guideTabs')
        slideSelection(group,group.querySelector('[aria-current=step]'),origin)
      }
      const body = modal.querySelector('.guideBody')
      if (last) body.append(sizeControl())
      modal.querySelectorAll('.guideTabs button').forEach((btn, i) => { btn.onclick = () => draw(i) })
      modal.querySelector('#guideBack').onclick = () => index ? draw(index - 1) : modal.close()
      modal.querySelector('#guideNext').onclick = () => last ? modal.close() : draw(index + 1)
      if (direction && !reduceModalMotion() && body.animate) {
        body.animate([{opacity:0.5, transform:'translateX(' + direction * 20 + 'px)'}, {opacity:1, transform:'none'}], {duration:220, easing:'ease-out'})
      }
      let start
      body.ontouchstart = e => {
        start = e.touches.length === 1 && !e.target.closest('button') ? e.touches[0] : null
      }
      body.ontouchcancel = () => { start = null }
      body.ontouchend = e => {
        if (!start || e.touches.length) return
        const point = e.changedTouches[0]
        const dx = point.clientX - start.clientX
        if (Math.abs(dx) > 48 && Math.abs(dx) > 2 * Math.abs(point.clientY - start.clientY)) draw(index - Math.sign(dx))
      }
    }
    draw(0)
  }

  // The guide is opened on demand from onboarding or settings.
  const origSettings = window.settings
  window.settings = () => {
    origSettings()
    const guideButton = document.createElement('button')
    guideButton.type = 'button'
    guideButton.id = 'openGuide'
    guideButton.className = 'choice'
    guideButton.innerHTML = icon('read') + 'วิธีใช้งาน 5 หน้า'
    guideButton.onclick = openGuide
    modal.firstElementChild.after(sizeControl(), guideButton)
    const wrap = document.createElement('div')
    wrap.className = 'v2FooterSwitchWrap'
    wrap.innerHTML = `<a class="v2FooterSwitch" href="/classic">สลับไปเวอร์ชันคลาสสิก</a>`
    modal.appendChild(wrap)
  }

  // Keep dock labels & pill synchronized across render(), dashboard(), and openProfile()
  let shelfView = true
  function coverHtml(book) {
    const id = book.cover || ''
    const image = /^o:\d+$/.test(id) ? 'https://covers.openlibrary.org/b/id/' + id.slice(2) + '-M.jpg?default=false'
      : /^g:[\w-]+$/.test(id) ? 'https://books.google.com/books/content?id=' + id.slice(2) + '&printsec=frontcover&img=1&zoom=1' : ''
    return '<span class="bookCover"><span>' + esc(book.title) + '</span>' +
      (image ? '<img alt="" loading="lazy" referrerpolicy="no-referrer" src="' + esc(image) + '" onerror="this.remove()">' : '') + '</span>'
  }
  function showBook(book) {
    const done = book.total && book.page >= book.total
    show('ชั้นหนังสือ', '<div class="shelfInfo">' + coverHtml(book) + '<div><h2>' + esc(book.title) +
      '</h2><p>' + esc(book.author || '') + '</p><b>อ่านแล้ว ' + Number(book.page || 0) +
      (book.total ? ' / ' + Number(book.total) : '') + ' หน้า</b></div></div>' + readingHistory(book) +
      (done ? '' : '<button class="primary wide" id="logBook">บันทึกการอ่าน</button>') +
      '<button class="secondary wide" id="editBook">แก้ไขข้อมูลหนังสือ</button>')
    if (!done) modal.querySelector('#logBook').onclick = () => edit('read',book.id,true)
    modal.querySelector('#editBook').onclick = () => edit('read',book.id)
  }
  function catalog() {
    show('เพิ่มเข้าชั้นหนังสือ', '<form id="bookSearch"><label>ชื่อหนังสือ ผู้เขียน หรือ ISBN<input name="term" type="search" required minlength="2" maxlength="120" placeholder="Think and Grow Rich"></label>' +
      '<div class="segment"><button class="on" type="submit">ค้นหาปก</button><button type="submit" value="open">Open Library</button></div></form>' +
      '<div class="bookMatches" aria-live="polite"></div><button type="button" class="secondary wide" id="manualBook">กรอกเอง</button>')
    const form = modal.querySelector('#bookSearch')
    const results = modal.querySelector('.bookMatches')
    modal.querySelector('#manualBook').onclick = () => edit('read')
    let request
    form.onsubmit = async e => {
      e.preventDefault()
      const query = form.elements.term.value.trim()
      if (query.length < 2) return
      request?.abort()
      const current = request = new AbortController()
      results.textContent = 'กำลังค้นหา…'
      try {
        const {books,source,fallback} = await api('searchBooks',{query,openOnly:e.submitter?.value === 'open'},current)
        if (!form.isConnected || request !== current) return
        results.innerHTML = '<small>' + (fallback ? 'Google Books ไม่พร้อม · ' : '') + esc(source) +
          (books.length ? ' · แตะปกเพื่อดูรายละเอียด' : ' · ไม่พบหนังสือ ลองชื่ออื่นหรือกรอกเอง') + '</small>'
        for (const book of books) {
          const btn = document.createElement('button')
          btn.className = 'choice bookMatch'
          const exists = db.items.some(x => x.type==='read' && x.bookRef===book.ref)
          btn.disabled = exists
          btn.innerHTML = coverHtml(book) + '<span><b>' + esc(book.title) + '</b><small>' +
            esc(book.author) + (book.pages ? ' · ' + Number(book.pages) + ' หน้า' : '') +
            '</small><strong>' + (exists ? 'อยู่ในชั้นแล้ว' : 'ดูรายละเอียด') + '</strong></span>'
          btn.onclick = () => {
            if (busy || btn.disabled) return
            const matches = Array.from(results.childNodes)
            results.innerHTML = '<div class="shelfInfo" style="grid-template-columns:40% minmax(0,1fr)">' +
              coverHtml(book) + '<div><h2>' + esc(book.title) + '</h2><p>' +
              esc(book.author || 'ไม่ระบุผู้เขียน') + '</p><small>' + esc(source) +
              (book.pages ? ' · ' + Number(book.pages) + ' หน้า' : '') + '</small></div></div>' +
              '<button class="primary wide" id="confirmBook">เพิ่มเล่มนี้เข้าชั้น</button>' +
              '<button class="secondary wide" id="chooseOther">กลับไปเลือกเล่มอื่น</button>'
            const confirm = results.querySelector('#confirmBook')
            const other = results.querySelector('#chooseOther')
            other.onclick = () => {
              results.replaceChildren(...matches)
              btn.focus()
            }
            other.focus({ preventScroll:true })
            results.scrollIntoView({ block:'nearest' })
            confirm.onclick = async () => {
              if (busy || confirm.disabled) return
              confirm.disabled = true
              other.disabled = true
              const item = {id:uid(),type:'read',title:book.title,author:book.author,bookRef:book.ref,
                cover:book.cover,page:0,total:Number(book.pages)||0,log:[],cat:'',due:''}
              touch(item)
              shelfView = true
              if (!await save('เพิ่มเข้าชั้นแล้ว')) {
                db.items = db.items.filter(x => x.id !== item.id)
                confirm.disabled = false
                other.disabled = false
              }
            }
          }
          results.append(btn)
        }
      } catch {
        if (request === current) results.textContent = 'ค้นหาไม่ได้ตอนนี้ ลองอีกครั้งหรือกรอกเอง'
      }
    }
  }
  function shelfControls(target) {
    const head = target.querySelector('.v2ViewHead')
    head.querySelector('h1').textContent = 'Library'
    if (me.externalBooks === true) head.querySelector('button').onclick = catalog
    const mode = document.createElement('div')
    mode.className = 'segment'
    for (const [label,grid] of [['ชั้นหนังสือ',true],['รายการ',false]]) {
      const btn = document.createElement('button')
      btn.textContent = label
      btn.classList.toggle('on',shelfView===grid)
      btn.setAttribute('aria-pressed', String(shelfView===grid))
      btn.onclick = () => {
        shelfView = grid
        mode.after(mode.querySelector('.v2SearchBar'))
        mode.remove()
        shelfControls(target)
        list()
      }
      mode.append(btn)
    }
    mode.className='viewSwitch'
    mode.querySelectorAll('button').forEach((button,i)=>{
      button.setAttribute('aria-label',button.textContent)
      button.title=button.textContent
      button.innerHTML='<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="'+(i?'M3 4h18v3H3zM3 11h18v3H3zM3 18h18v3H3z':'M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z')+'"/></svg>'
    })
    head.after(mode)
    mode.append(target.querySelector('.v2SearchBar'))
    target.querySelector('#q').placeholder = 'ค้นหาในชั้นของฉัน'
  }
  function drawShelf(el,books) {
    el.innerHTML = '<div class="bookGrid"></div>'
    const grid = el.firstElementChild
    books.forEach(book => {
      const btn = document.createElement('button')
      btn.className = 'bookTile'
      const count = Number(book.page)||0
      const status = !count ? 'ยังไม่เริ่ม' : book.total && count >= book.total ? 'อ่านจบแล้ว' :
        book.total ? Math.floor(count/book.total*100)+'%' : count+' หน้า'
      btn.innerHTML = coverHtml(book) + '<b>' + esc(book.title) + '</b><small>' + status + '</small>'
      btn.onclick = () => showBook(book)
      grid.append(btn)
    })
  }
  const shelves = {all:'ทั้งหมด',reading:'กำลังอ่าน',want:'อยากอ่าน',done:'อ่านจบแล้ว'}
  let shelf = 'all'
  function stateOf(x) {
    if (x.shelf === 'done' || (x.total && x.page >= x.total)) return 'done'
    return x.shelf === 'want' ? 'want' : 'reading'
  }
  function bookCover(x,i) {
    const image = x.bookCover || ''
    if (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(image) || /^https:\/\/(books.google.com|covers.openlibrary.org)\//.test(image))
      return `<img alt="" loading="lazy" class="jacket" src="${esc(image)}">`
    return `<span class="jacket paper tone${i%5}"><span>${esc(x.title)}</span><small>${esc(x.author || 'GT')}</small></span>`
  }
  function shelfOrder() {
    return key+'.order.'+(me.guest?'guest':me.email)
  }
  function arrangeBooks(el,books) {
    const tiles = [...el.querySelectorAll('.bookTile')]
    function reorder(from,to) {
      const sorted = books.slice()
      sorted.splice(to,0,sorted.splice(from,1)[0])
      const ids = new Set(books.map(x=>x.id))
      const all = orderedBooks(db.items.filter(x=>x.type==='read'))
      let i=0
      try { localStorage.setItem(shelfOrder(),JSON.stringify(all.map(x=>ids.has(x.id)?sorted[i++].id:x.id))) }
      catch {return toast('จำลำดับไม่ได้')}
      list()
      el.querySelectorAll('.bookTile')[to]?.focus({preventScroll:true})
    }
    tiles.forEach((tile,index)=>{
      tile.title='กดค้างแล้วลากเพื่อจัดชั้น · Alt + ลูกศรเพื่อเรียง'
      tile.ondragstart=tile.oncontextmenu=e=>e.preventDefault()
      tile.onkeydown=e=>{
        if(!e.altKey || !['ArrowLeft','ArrowRight'].includes(e.key))return
        e.preventDefault()
        const to=index+(e.key==='ArrowLeft'?-1:1)
        if(tiles[to])reorder(index,to)
      }
      function start(e) {
        if(busy || (e.touches ? e.touches.length!==1 : e.button!==0))return
        const finger=!!e.touches, origin=finger?e.touches[0]:e
        const events=finger?['touchmove','touchend','touchcancel']:['mousemove','mouseup']
        let ghost,target,scroll
        const controller=new AbortController()
        const bind=(name,handler)=>window.addEventListener(name,handler,{signal:controller.signal,capture:true,passive:false})
        function lift() {
          ghost=tile.querySelector('.jacket').cloneNode(true)
          ghost.classList.add('gtLift')
          ghost.setAttribute('aria-hidden','true')
          const box=tile.querySelector('.jacket').getBoundingClientRect()
          ghost.style.transform='translate('+(box.left+box.width/2-42)+'px,'+(box.top+box.height/2-59)+'px) scale('+(box.width/84)+')'
          document.body.append(ghost)
          tile.classList.add('lifting')
          ghost.getBoundingClientRect()
          moveTo(origin)
        }
        const delay=finger?setTimeout(lift,300):null
        function moveTo(p) {
          const oldTarget=target
          target=document.elementFromPoint(p.clientX,p.clientY)?.closest('.bookTile,[data-shelf]')
          if(!el.contains(target)||target===tile||target?.dataset.shelf==='all')target=null
          if(oldTarget!==target){
            oldTarget?.classList.remove('dropHere')
            target?.classList.add('dropHere')
          }
          const dock=target?.dataset.shelf && target.getBoundingClientRect()
          ghost.classList.toggle('docked',!!dock)
          const left=dock?dock.left+dock.width/2:p.clientX
          const top=dock?dock.top+dock.height/2:p.clientY-14
          ghost.style.transform='translate('+(left-42)+'px,'+(top-59)+'px) scale('+(dock?.height ? .23 : 1)+')'
          clearInterval(scroll)
          const dy=p.clientY<75?-10:p.clientY>innerHeight-100?10:0
          if(dy)scroll=setInterval(()=>window.scrollBy(0,dy),20)
        }
        function cancel(){
          controller.abort();clearTimeout(delay);clearInterval(scroll)
          ghost?.remove();target?.classList.remove('dropHere');tile.classList.remove('lifting')
        }
        bind('blur',cancel)
        if(finger)bind('touchcancel',cancel)
        bind(events[0],ev=>{
          if(finger && ev.touches.length!==1)return cancel()
          const p=finger?ev.touches[0]:ev
          if(!ghost){
            if(Math.hypot(p.clientX-origin.clientX,p.clientY-origin.clientY)<7)return
            if(finger)return cancel()
            lift()
          }
          ev.preventDefault();moveTo(p)
        })
        bind(events[1],async ev=>{
          if(!ghost)return cancel()
          ev.preventDefault()
          moveTo(finger?ev.changedTouches[0]:ev)
          if(target?.dataset.shelf && !matchMedia('(prefers-reduced-motion: reduce)').matches){
            const drop=ghost
            ghost=null
            drop.animate([{scale:1,opacity:.85},{scale:.95,opacity:0}],{duration:160,fill:'forwards'}).finished.finally(()=>drop.remove())
            target.animate([{transform:'scale(.95)'},{transform:'scale(1.06)'},{transform:'none'}],{duration:260})
          }
          cancel()
          tile.addEventListener('click',suppress,{capture:true,once:true})
          function suppress(click){click.stopImmediatePropagation();click.preventDefault()}
          setTimeout(()=>tile.removeEventListener('click',suppress,true),350)
          if(!target || busy)return
          if(tiles.includes(target))return reorder(index,tiles.indexOf(target))
          const x=books[index], dest=target.dataset.shelf
          if(stateOf(x)===dest)return
          if(dest!=='done' && x.total && x.page>=x.total)
            return toast('เล่มนี้มีประวัติการอ่านแล้ว แก้ไขที่รายละเอียดเล่ม')
          const prev=x.shelf
          x.shelf=dest
          if(!await save('ย้ายไป'+shelves[dest])){x.shelf=prev;list()}
        })
      }
      tile.addEventListener('mousedown',start)
      tile.addEventListener('touchstart',start,{passive:true})
    })
  }
  function orderedBooks(items) {
    try {
      const order=new Map(JSON.parse(localStorage.getItem(shelfOrder()) || '[]').map((id,i)=>[id,i]))
      return items.slice().sort((a,b)=>(order.get(a.id)??Infinity)-(order.get(b.id)??Infinity))
    } catch {return items}
  }
  function drawGrid(el,items) {
    const positions = new Map(db.items.map((item, i) => [item, i]))
    items=orderedBooks(items)
    const books = items.filter(x=>shelf==='all' || stateOf(x)===shelf)
    el.classList.remove('bookGrid')
    el.innerHTML = '<div class="shelfFilters">'+Object.entries(shelves).map(([key,name]) =>
      `<button type="button" data-shelf="${key}" aria-pressed="${shelf===key}">${name}</button>`).join('')+'</div><div class="shelfGrid">'+
      books.map((x,i)=>{
        const state = stateOf(x)
        const pct = x.total ? Math.min(100,Math.floor(100*x.page/x.total)) : null
        return `<button type="button" data-saved-id="${esc(x.id)}" class="bookTile">${bookCover(x,positions.get(x))}<b>${esc(x.title)}</b><small>${state==='reading' ? (pct===null ? Number(x.page||0)+' หน้า' : pct+'%') : shelves[state]}</small>${state==='reading' && pct!==null ? pBarHtml(x.page,x.total):''}</button>`
      }).join('')+'</div>'+(!books.length ? '<p class="muted">ยังไม่มีหนังสือในชั้นนี้</p>':'')
    arrangeBooks(el,books)
    el.querySelectorAll('[data-shelf]').forEach(b=>b.onclick=()=>{ shelf=b.dataset.shelf;list() })
    el.querySelectorAll('.bookTile').forEach((b,i)=>b.onclick=()=>{
      const x=books[i]
      show('รายละเอียดหนังสือ',`<div class="bookInfo">${bookCover(x,db.items.indexOf(x))}<div><b>${esc(x.title)}</b><p>${esc(x.author||'')}</p>${Number(x.page||0)}${x.total?' / '+Number(x.total):''} หน้า</div></div>
        ${stateOf(x)!=='done'?'<button class="primary wide" id="bookLog">บันทึกการอ่าน</button>':''}
        ${readingHistory(x)}<button class="choice" id="bookEdit">แก้ไขหนังสือและชั้น</button><button class="choice" id="bookNote">จดบทเรียน</button>`)
      if ($('#bookLog')) $('#bookLog').onclick=()=>edit('read',x.id,true)
      $('#bookEdit').onclick=()=>edit('read',x.id)
      $('#bookNote').onclick=()=>edit('note','',false,x.id)
    })
  }

  window.bookExtras = x => {
    const formEl = modal.querySelector('form')
    const title = formEl.elements.title
    const area = document.createElement('div')
    area.className='bookExtras'
    area.innerHTML = `<div class="catalogResults"></div><div class="coverSelect"><label class="secondary">เลือกปกเอง<input hidden type="file" accept="image/*"></label><span></span></div>
      <label>ชั้นหนังสือ<select name="shelf">${Object.entries(shelves).slice(1).map(([key,name])=>`<option value="${key}">${name}</option>`).join('')}</select></label>`
    title.closest('label').after(area)
    formEl.elements.shelf.value=stateOf(x)
    const cover = document.createElement('input')
    cover.type='hidden'
    cover.name='bookCover'
    area.append(cover)
    const setCover = src => {
      cover.value=src||''
      area.querySelector('.coverSelect span').innerHTML=src?bookCover({bookCover:src,title:''},0)+'<button type="button" aria-label="เอาปกออก">×</button>':''
      if(src) area.querySelector('.coverSelect button').onclick=()=>setCover('')
    }
    setCover(x.bookCover)
    const file=area.querySelector('[type=file]')
    file.onchange=async()=>{
      if(!file.files[0])return
      const submit=formEl.querySelector('button.primary')
      submit.disabled=true
      try {
        const img=await createImageBitmap(file.files[0])
        const canvas=document.createElement('canvas')
        canvas.width=180;canvas.height=264
        canvas.getContext('2d').drawImage(img,0,0,180,264)
        img.close()
        setCover(canvas.toDataURL('image/jpeg',.65))
      } catch {toast('เปิดรูปไม่ได้ ลองเลือกรูปอื่น')} finally {submit.disabled=false}
    }
    if(!find(x.id)) formEl.querySelector('button.primary').textContent='เพิ่มเข้าชั้นหนังสือ'
    formEl.addEventListener('submit',()=>{shelf='all'})
    bindCatalog(title,area,formEl,setCover)
  }
  function bindCatalog(title,area,formEl,setCover) {
    const results=area.querySelector('.catalogResults')
    title.placeholder='ค้นในคลัง GT หรือพิมพ์ชื่อเอง'
    let timer,seq=0
    title.addEventListener('input',()=>{
      const q=title.value.trim(),current=++seq
      clearTimeout(timer)
      results.replaceChildren()
      if(q.length<2)return
      timer=setTimeout(async()=>{
        try {
          const {books}=await api('books',{q})
          if(seq!==current||!area.isConnected)return
          results.innerHTML=books.map((b,i)=>`<button type="button" class="bookInfo">${bookCover(b,i)}<span>${esc(b.title)}<br><small>${esc(b.author)} · ${b.total||'–'} หน้า</small></span></button>`).join('')||'<small>ยังไม่มีในคลัง GT เพิ่มเล่มเองได้เลย</small>'
          results.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
            const item=books[i]
            title.value=item.title
            formEl.elements.author.value=item.author
            formEl.elements.total.value=item.total||''
            formEl.elements.total.closest('details').open=true
            setCover(item.bookCover)
            results.replaceChildren()
          })
        } catch {if(seq===current)results.textContent='ค้นคลัง GT ไม่ได้ เพิ่มเล่มเองได้เลย'}
      },360)
    })
  }
  // A tab click can rebuild the whole view. Track geometry relative to the
  // group, so a new section height or scroll position doesn't move the lens.
  const selectionGroups = ['.segment','.viewSwitch','.shelfFilters','.readingDay','.v2FocusPresets','#groups']
  const selectedButton = ':scope > button:is(.on,[aria-pressed="true"])'
  const selectionMotion = new WeakMap()
  function relativeBox(group,node) {
    const base=group.getBoundingClientRect(), r=node.getBoundingClientRect()
    return {x:r.left-base.left, y:r.top-base.top, w:r.width, h:r.height}
  }
  function slideSelection(group,button,from) {
    const to=relativeBox(group,button)
    if(!to.w || !to.h || !from.w || !from.h)return
    const lens=document.createElement('i')
    lens.className='gtSelectionLens'
    lens.setAttribute('aria-hidden','true')
    const style=getComputedStyle(button)
    Object.assign(lens.style,{
      left:(to.x+group.scrollLeft-group.clientLeft)+'px',
      top:(to.y+group.scrollTop-group.clientTop)+'px',
      width:to.w+'px',height:to.h+'px',background:style.background,
      borderRadius:style.borderRadius,boxShadow:style.boxShadow,border:style.border
    })
    group.append(lens)
    button.classList.add('gtSliding')
    const animation=lens.animate([
      {transform:`translate(${from.x-to.x}px,${from.y-to.y}px) scale(${from.w/to.w},${from.h/to.h})`},
      {transform:'none'}
    ],{duration:340,easing:'cubic-bezier(.24,.68,.28,1)',fill:'both'})
    const finish=()=>{
      if(selectionMotion.get(group)?.lens!==lens)return
      selectionMotion.delete(group)
      button.classList.remove('gtSliding')
      lens.remove()
    }
    selectionMotion.set(group,{lens,finish})
    animation.onfinish=animation.oncancel=finish
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest?.('button')
    const group=button?.parentElement
    const selector=group && selectionGroups.find(s=>group.matches(s))
    if(!selector || !button.hasAttribute('aria-pressed') || !Element.prototype.animate ||
      matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)').matches)return
    const active=group.querySelector(selectedButton)
    if(!active || active===button)return
    const scope=group.closest('dialog,main')
    if(!scope)return
    const index=Array.from(scope.querySelectorAll(selector)).indexOf(group)
    const slot=Array.from(group.children).indexOf(button)
    const previous=selectionMotion.get(group)
    const from=relativeBox(group,previous?.lens || active)
    previous?.finish()
    function apply() {
      const next=group.isConnected?group:scope.querySelectorAll(selector)[index]
      const chosen=next?.querySelector(selectedButton)
      if(!chosen || next.children[slot]!==chosen || selectionMotion.has(next))return
      slideSelection(next,chosen,from)
    }
    if(selector==='#groups'){
      const observer=new MutationObserver(()=>{
        if(group.isConnected)return
        observer.disconnect()
        apply()
      })
      observer.observe(scope,{childList:true})
      setTimeout(()=>observer.disconnect(),4000)
    } else requestAnimationFrame(apply)
  },true)

  function renderLibrary(target, tab) {
    const groups = [...new Set(db.items.filter(x => x.type === tab).flatMap(x => [x.cat, ...(Array.isArray(x.chapters) ? x.chapters.map(c => c.cat) : [])]).filter(Boolean))]
    const seg = (tab === 'listen' || tab === 'read') ? `<div class="segment"><button type="button" class="${tab === 'listen' ? 'on' : ''}" aria-pressed="${tab === 'listen'}" onclick="go('listen')" aria-label="ฟัง" title="ฟัง">${icon('listen')}<span>ฟัง</span></button><button type="button" class="${tab === 'read' ? 'on' : ''}" aria-pressed="${tab === 'read'}" onclick="go('read')" aria-label="อ่าน" title="อ่าน">${icon('read')}<span>อ่าน</span></button></div>` : ''
    target.innerHTML = `${seg}<div class="v2ViewHead"><h1 lang="en">${({read:'Library',listen:'Listen',note:'Notes'})[tab]}</h1><button type="button" class="primary" onclick="edit('${tab}')">${icon('plus')}${['เพิ่มโน้ต', 'เพิ่มคลิป', 'เพิ่มหนังสือ'][types.indexOf(tab)]}</button></div><div class="searchBar v2SearchBar"><input id="q" type="search" placeholder="ค้นหา…" oninput="list()"><select aria-label="หมวดหมู่" id="filter" onchange="list()"><option value="">ทุกหมวด</option>${groups.map(c => '<option>' + esc(c) + '</option>').join('')}</select></div><div id="list" class="v2ItemList"></div>`
    if (tab === 'note') target.querySelector('.v2ViewHead').insertAdjacentHTML('afterend',
      `<aside class="journalPrompt"><p>“จงจำไว้ว่า ถ้าชีวิตของคุณมีค่ามากพอให้คิดถึง มันก็มีค่ามากพอให้เขียนถึง”</p><small>เรียบเรียงจาก <cite lang="en">Who Will Cry When You Die?</cite></small></aside>`)
    if (tab === 'read') shelfControls(target)
    renderItems(target.querySelector('#list'), tab)
  }
  // Group Challenges (Discord-style private groups with shared leaderboard, no chat)
  const JOIN_KEY = 'gtPendingJoinCode'
  function consumeJoinParam() {
    try {
      const url = new URL(location.href)
      const code = (url.searchParams.get('join') || '').trim().toUpperCase()
      if (/^[A-Z0-9]{4,12}$/.test(code)) {
        sessionStorage.setItem(JOIN_KEY, code)
        url.searchParams.delete('join')
        history.replaceState(null, '', url.pathname + url.search + url.hash)
      }
      return sessionStorage.getItem(JOIN_KEY) || ''
    } catch { return '' }
  }

  function openCreateGroupModal() {
    show('สร้างกลุ่มชาเลนจ์', `<form id="gcCreateForm">
      <label>ชื่อกลุ่ม<input name="name" required maxlength="60" placeholder="เช่น ทีมตื่นเช้า 21 วัน"></label>
      <p class="muted">คุณจะเป็นหัวหน้ากลุ่ม สามารถสร้างชาเลนจ์และชวนเพื่อนด้วยโค้ดหรือลิงก์ได้</p>
      <button class="primary wide">สร้างกลุ่ม</button>
    </form>`)
    $('#gcCreateForm').onsubmit = async e => {
      e.preventDefault()
      const btn = e.target.querySelector('button')
      const name = new FormData(e.target).get('name')?.toString().trim() || ''
      if (!name || btn.disabled) return
      btn.disabled = true
      try {
        const res = await api('groupCreate', { name })
        toast('สร้างกลุ่มแล้ว · โค้ด ' + res.inviteCode)
        await openGroupDetail(res.id)
      } catch (err) {
        toast(err.message || 'สร้างกลุ่มไม่สำเร็จ')
        btn.disabled = false
      }
    }
  }

  function openJoinGroupModal(prefillCode = '') {
    show('เข้ากลุ่มด้วยโค้ด', `<form id="gcJoinForm">
      <label>โค้ดชวนเข้ากลุ่ม<input name="code" required maxlength="12" value="${esc(prefillCode)}" placeholder="เช่น AB12CD"></label>
      <button class="primary wide">เข้าร่วมกลุ่ม</button>
    </form>`)
    $('#gcJoinForm').onsubmit = async e => {
      e.preventDefault()
      const btn = e.target.querySelector('button')
      const code = (new FormData(e.target).get('code')?.toString() || '').trim().toUpperCase()
      if (!code || btn.disabled) return
      btn.disabled = true
      try {
        const res = await api('groupJoin', { code })
        sessionStorage.removeItem(JOIN_KEY)
        toast('เข้าร่วมกลุ่ม ' + res.name + ' แล้ว')
        await openGroupDetail(res.id)
      } catch (err) {
        toast(err.message || 'ไม่พบกลุ่มจากโค้ดนี้')
        btn.disabled = false
      }
    }
  }

  function openCreateChallengeModal(groupId) {
    show('สร้างชาเลนจ์ของกลุ่ม', `<form id="gcChallengeForm" class="ghostSetup">
      <label>ชื่อชาเลนจ์<input name="title" required maxlength="80" placeholder="เช่น โฟกัส 21 วันไม่หลุด"></label>
      <div class="pair">
        <label>วันเริ่ม<input name="startDay" type="date" value="${day()}" required></label>
        <label>จำนวนวัน (1–90)<input name="days" type="number" inputmode="numeric" min="1" max="90" value="21" required></label>
      </div>
      <div class="ghostTaskEditorWrap">
        <div class="noteChaptersHead"><b>กติการายวัน (1–5 ข้อ)</b><button type="button" class="secondary" id="gcAddTask">+ เพิ่มข้อ</button></div>
        <div id="gcTaskInputs" class="ghostTaskInputs"></div>
      </div>
      <button class="primary wide">เปิดชาเลนจ์</button>
    </form>`)
    const wrap = $('#gcTaskInputs')
    let tasks = ['ทำตามเป้าหลักของตัวเองวันนี้', 'สรุปผลสั้นๆ']
    const drawTasks = () => {
      wrap.innerHTML = tasks.map((t, i) => `<div class="ghostTaskInputRow"><input maxlength="80" value="${esc(t)}" placeholder="ข้อที่ ${i + 1}"><button type="button" class="text danger" data-gc-del="${i}"${tasks.length <= 1 ? ' hidden' : ''}>ลบ</button></div>`).join('')
      wrap.querySelectorAll('[data-gc-del]').forEach(b => {
        b.onclick = () => {
          tasks = Array.from(wrap.querySelectorAll('input')).map(el => el.value)
          tasks.splice(Number(b.dataset.gcDel), 1)
          if (!tasks.length) tasks = ['']
          drawTasks()
        }
      })
      $('#gcAddTask').disabled = tasks.length >= 5
    }
    drawTasks()
    $('#gcAddTask').onclick = () => {
      tasks = Array.from(wrap.querySelectorAll('input')).map(el => el.value)
      if (tasks.length >= 5) return
      tasks.push('')
      drawTasks()
      wrap.lastElementChild?.querySelector('input')?.focus()
    }
    $('#gcChallengeForm').onsubmit = async e => {
      e.preventDefault()
      const btn = e.target.querySelector('button[type="submit"],button:not([type])')
      const fd = new FormData(e.target)
      const listTasks = Array.from(wrap.querySelectorAll('input')).map(el => el.value.trim()).filter(Boolean).slice(0, 5)
      if (!listTasks.length) return toast('กรุณาใส่กติกาอย่างน้อย 1 ข้อ')
      btn.disabled = true
      try {
        const res = await api('groupChallengeCreate', {
          groupId,
          title: fd.get('title')?.toString().trim() || '',
          startDay: fd.get('startDay')?.toString() || day(),
          days: Number(fd.get('days')),
          tasks: listTasks
        })
        toast('สร้างชาเลนจ์แล้ว')
        await openGroupDetail(groupId, res.id)
      } catch (err) {
        toast(err.message || 'สร้างชาเลนจ์ไม่สำเร็จ')
        btn.disabled = false
      }
    }
  }

  async function openGroupDetail(groupId, challengeId = '') {
    show('กำลังโหลดกลุ่ม…', '<p class="muted">กำลังดึงข้อมูลกลุ่มและกระดานคะแนน…</p>')
    try {
      const data = await api('groupDetail', { groupId, challengeId })
      const { group, members, challenges, selectedChallenge: ch, myDoneToday, leaderboard, today } = data
      const inviteUrl = `${location.origin}/?join=${group.inviteCode}`
      const chOptions = challenges.length > 1
        ? `<select id="gcSelectChallenge" aria-label="เลือกชาเลนจ์">${challenges.map(c => `<option value="${esc(c.id)}"${c.id === ch?.id ? ' selected' : ''}>${esc(c.title)} (${c.days} วัน)</option>`).join('')}</select>`
        : ''

      let chHtml = '<p class="muted">ยังไม่มีชาเลนจ์ในกลุ่มนี้</p>'
      if (ch) {
        const started = today >= ch.startDay
        const ended = today > ch.endDay
        const elapsed = started ? Math.min(ch.days, Math.max(1, Math.round((Date.parse(today) - Date.parse(ch.startDay)) / 86400000) + 1)) : 0
        const remDays = ended ? 0 : (started ? ch.days - elapsed + 1 : ch.days)
        const statusText = ended ? 'จบชาเลนจ์แล้ว' : (started ? `วันที่ ${elapsed} / ${ch.days} (เหลือ ${remDays} วัน)` : `เริ่มวันที่ ${ch.startDay}`)
        const topWinner = ended && leaderboard.length ? leaderboard[0] : null

        chHtml = `<div class="gcChallengeCard">
          <div class="gcChallengeHead"><div><h3>${esc(ch.title)}</h3><small class="muted">${statusText}</small></div>${!ended ? `<button type="button" class="secondary" id="gcToGhost">เปิด Ghost Mode</button>` : ''}</div>
          ${topWinner ? `<div class="gcWinnerBanner"><b>สรุปผลผู้ชนะ: ${esc(topWinner.nickname)}</b><small>${topWinner.totalPoints} คะแนน · ครบ ${topWinner.fullDays} วัน · Streak ${topWinner.streak}</small></div>` : ''}
          ${started && !ended ? `<div class="gcCheckinList">${ch.tasks.map((t, i) => {
            const checked = myDoneToday.includes(i)
            return `<button type="button" class="ghostTaskBtn${checked ? ' is-done' : ''}" data-gc-task="${i}" aria-pressed="${checked}"><span class="ghostCheckBox" aria-hidden="true">${checked ? icon('check') : ''}</span><span>${esc(t)}</span></button>`
          }).join('')}<small class="muted">ข้อละ 10 แต้ม · ครบทุกข้อโบนัส +20 · Streak วันละ +5</small></div>` : ''}
          <div class="gcLeaderboard">
            <b>กระดานคะแนน (${leaderboard.length} คน)</b>
            ${leaderboard.map((row, idx) => `<div class="gcLeaderRow${row.mine ? ' is-mine' : ''}"><span><b>#${idx + 1}</b> ${esc(row.nickname)}</span><small>${row.totalPoints} แต้ม · ${row.fullDays} วันครบ · 🔥${row.streak}</small></div>`).join('')}
          </div>
        </div>`
      }

      show(esc(group.name), `<div class="gcDetail">
        <div class="gcInviteBox">
          <div><small class="muted">โค้ดชวนเพื่อน (${members.length} สมาชิก)</small><b lang="en">${esc(group.inviteCode)}</b></div>
          <button type="button" class="secondary" id="gcCopyInvite">คัดลอกลิงก์ชวน</button>
        </div>
        <div class="gcToolbar">
          <button type="button" class="secondary" id="gcBackList">กลับหน้ารวมกลุ่ม</button>
          ${group.myRole === 'owner' ? '<button type="button" class="primary" id="gcNewChallenge">+ สร้างชาเลนจ์</button>' : ''}
        </div>
        ${chOptions}
        ${chHtml}
        <button type="button" class="text danger" id="gcLeaveBtn">ออกจากกลุ่มนี้</button>
      </div>`)

      $('#gcBackList').onclick = () => openGroups()
      $('#gcCopyInvite').onclick = async () => {
        try { await navigator.clipboard.writeText(inviteUrl); toast('คัดลอกลิงก์ชวนแล้ว') }
        catch { toast('โค้ดกลุ่ม: ' + group.inviteCode) }
      }
      if ($('#gcNewChallenge')) $('#gcNewChallenge').onclick = () => openCreateChallengeModal(group.id)
      if ($('#gcSelectChallenge')) $('#gcSelectChallenge').onchange = e => openGroupDetail(group.id, e.target.value)
      if ($('#gcToGhost') && ch) {
        $('#gcToGhost').onclick = () => {
          const started = today >= ch.startDay
          const rem = started ? Math.max(1, ch.days - Math.round((Date.parse(today) - Date.parse(ch.startDay)) / 86400000)) : ch.days
          modal.close()
          openGhostSetup({ days: rem, goal: ch.title, tasks: ch.tasks })
        }
      }
      modal.querySelectorAll('[data-gc-task]').forEach(btn => {
        btn.onclick = async () => {
          if (!ch || btn.disabled) return
          btn.disabled = true
          const idx = Number(btn.dataset.gcTask)
          const next = new Set(myDoneToday)
          if (next.has(idx)) next.delete(idx)
          else next.add(idx)
          try {
            await api('groupChallengeCheckin', { challengeId: ch.id, done: [...next] })
            playTick(next.size === ch.tasks.length)
            await openGroupDetail(group.id, ch.id)
          } catch (err) {
            toast(err.message || 'บันทึกเช็กอินไม่สำเร็จ')
            btn.disabled = false
          }
        }
      })
      $('#gcLeaveBtn').onclick = async () => {
        if (!confirm('ยืนยันออกจากกลุ่ม ' + group.name + ' ?')) return
        try {
          await api('groupLeave', { groupId: group.id })
          toast('ออกจากกลุ่มแล้ว')
          await openGroups()
        } catch { toast('ออกจากกลุ่มไม่สำเร็จ') }
      }
    } catch (err) {
      show('กลุ่มชาเลนจ์', `<p class="errText">${esc(err.message || 'โหลดข้อมูลกลุ่มไม่สำเร็จ')}</p><button type="button" class="secondary" onclick="openGroups()">กลับ</button>`)
    }
  }

  window.openGroups = async () => {
    if (me.guest) {
      show('กลุ่มชาเลนจ์', `<p class="muted">กลุ่มชาเลนจ์ต้องใช้บัญชีสมาชิกเพื่อซิงก์แต้มและกระดานคะแนนร่วมกับเพื่อนในกลุ่ม</p><button type="button" class="primary wide" onclick="openAuth('login')">เข้าสู่ระบบ / สมัครสมาชิก</button>`)
      return
    }
    show('กลุ่มชาเลนจ์', '<p class="muted">กำลังโหลดรายการกลุ่ม…</p>')
    try {
      const { groups } = await api('groupList')
      const listHtml = groups.length
        ? groups.map(g => `<button type="button" class="choice gcGroupRow" data-group-id="${esc(g.id)}"><div><b>${esc(g.name)}</b><small>${g.memberCount} คน · ${g.activeChallengeTitle ? esc(g.activeChallengeTitle) : 'ยังไม่มีชาเลนจ์'}</small></div><span class="tagPill">${esc(g.inviteCode)}</span></button>`).join('')
        : '<p class="muted">คุณยังไม่ได้อยู่ในกลุ่มใด สร้างกลุ่มใหม่หรือใส่โค้ดจากเพื่อนได้เลย</p>'
      show('กลุ่มชาเลนจ์', `<div class="gcListWrap">
        <div class="gcToolbar"><button type="button" class="primary" id="gcCreateBtn">+ สร้างกลุ่ม</button><button type="button" class="secondary" id="gcJoinBtn">เข้ากลุ่มด้วยโค้ด</button></div>
        <div class="gcGroupList">${listHtml}</div>
      </div>`)
      $('#gcCreateBtn').onclick = openCreateGroupModal
      $('#gcJoinBtn').onclick = () => openJoinGroupModal()
      modal.querySelectorAll('[data-group-id]').forEach(b => { b.onclick = () => openGroupDetail(b.dataset.groupId) })
    } catch {
      show('กลุ่มชาเลนจ์', '<p class="errText">โหลดกลุ่มไม่สำเร็จ กรุณาลองใหม่</p>')
    }
  }

  const origRender = window.render
  let checkedJoinCode = false
  window.render = () => {
    if (me?.status === 'active' && db.ghost?.active) openGhostScreen()
    else removeGhostScreen()
    if (!checkedJoinCode && me) {
      checkedJoinCode = true
      const pendingCode = consumeJoinParam()
      if (pendingCode && !me.guest && me.status === 'active') {
        setTimeout(() => openJoinGroupModal(pendingCode), 60)
      }
    }
    if (me?.status === 'active' && (tab === 'note' || tab === 'listen' || tab === 'read')) {
      syncNav()
      syncDock()
      renderLibrary(main, tab)
      return
    }
    origRender()
    syncDock()
    resumeQuietTimer()
  }
  const origDashboard = window.dashboard
  window.dashboard = async () => { await origDashboard(); syncDock() }
  const origOpenProfile = window.openProfile
  window.openProfile = async targetUid => {
    const p = origOpenProfile(targetUid)
    syncDock()
    await p
    const profHead = main.querySelector('#memberProfile .profileHead')
    if (profHead) profHead.classList.add('v2ProfileHead')
    const stream = main.querySelector('#memberProfile .feedStream')
    if (stream) stream.classList.add('v2FeedStream')
    syncDock()
  }


  // Keep the actual tab and its scroll position intact until the slide finishes.
  let pageSwipe = null
  const dockKey = () => tab === 'listen' || tab === 'read' ? 'media' : tab
  const canSwipe = () => !busy && !modal.open && me?.status === 'active' &&
    !document.querySelector('nav[hidden]') && !window.getSelection()?.toString()
  const hasDraft = () => tab === 'feed' && Array.from(main.querySelectorAll('textarea,input[type=text],input:not([type])')).some(el => el.value.trim())

  function previewTab(key, rect) {
    const panel = main.cloneNode(false)
    panel.inert = true
    panel.dataset.swipePreview = key
    panel.setAttribute('aria-hidden', 'true')
    Object.assign(panel.style, {
      position:'fixed', margin:'0', pointerEvents:'none', left:rect.left + 'px',
      top:rect.top + window.scrollY + 'px', width:rect.width + 'px', overflow:'hidden', maxHeight:'100dvh'
    })
    if (key === 'home') renderHome(panel)
    else if (key === 'growth') renderGrowth(panel)
    else if (key === 'feed') {
      const cached = cachedFeed()
      if (cached) {
        panel.style.top = (rect.top + window.scrollY - cached.y) + 'px'
        panel.style.maxHeight = 'calc(100dvh + ' + cached.y + 'px)'
        panel.append(cached.node)
        main.after(panel)
        return panel
      }
      panel.innerHTML = feedSkeleton()
    }
    else renderLibrary(panel, key === 'media' ? mediaTab : key)
    panel.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'))
    main.after(panel)
    return panel
  }

  function cancelPageSwipe() {
    if (!pageSwipe) return
    const s = pageSwipe
    pageSwipe = null
    s.motion?.forEach(animation => animation.cancel())
    s.panel?.remove()
    if (s.locked) main.style.removeProperty('translate')
  }
  const validSwipe = s => tab === s.tab && innerWidth === s.width &&
    Math.abs(window.scrollY - s.scroll) <= 4 && canSwipe() && !hasDraft()

  main.addEventListener('touchstart', e => {
    if (pageSwipe?.motion) return
    cancelPageSwipe()
    if (e.touches.length !== 1 || !canSwipe() || !Object.hasOwn(labels, dockKey())) return
    const point = e.touches[0]
    if (point.clientX < 28 || point.clientX > innerWidth - 28) return
    if (e.target.closest('.bookTile,.gtDeck,input,textarea,select,label,[contenteditable],[role="slider"]')) return
    for (let el = e.target; el && el !== main; el = el.parentElement) {
      if (el.scrollWidth > el.clientWidth && /auto|scroll/.test(getComputedStyle(el).overflowX)) return
    }
    pageSwipe = {x:point.clientX, y:point.clientY, id:point.identifier, tab, scroll:window.scrollY,
      width:innerWidth, lastX:point.clientX, time:e.timeStamp, velocity:0, offset:0}
  }, {passive:true})

  main.addEventListener('touchmove', e => {
    const s = pageSwipe
    if (!s || s.motion) return
    const p = e.touches[0]
    if (e.touches.length !== 1 || p.identifier !== s.id || tab !== s.tab || modal.open) return cancelPageSwipe()
    const dx = p.clientX - s.x
    const dy = Math.abs(p.clientY - s.y)
    if (!s.locked) {
      if (dy > 10 && dy * 1.6 > Math.abs(dx)) return cancelPageSwipe()
      if (Math.abs(dx) <= Math.max(6, dy * 1.6)) return
      // Block browser history gestures even when an unsent draft keeps this tab in place.
      if (e.cancelable) e.preventDefault()
      if (hasDraft()) s.blocked = true
      else if (!validSwipe(s)) return cancelPageSwipe()
      s.locked = true
      s.rect = main.getBoundingClientRect()
      s.reduce = reduceModalMotion()
    } else if (e.cancelable) e.preventDefault()
    if (s.blocked) return
    const dt = e.timeStamp - s.time
    if (dt > 0) s.velocity = (p.clientX - s.lastX) / dt
    s.lastX = p.clientX
    s.time = e.timeStamp
    const sign = Math.sign(dx)
    if (s.sign !== sign) {
      s.panel?.remove()
      s.sign = sign
      const tabs = Object.keys(labels)
      s.next = sign && tabs[tabs.indexOf(dockKey()) - sign]
      s.panel = s.next && !s.reduce ? previewTab(s.next, s.rect) : null
    }
    s.offset = s.next ? dx : dx * 0.12
    if (s.reduce) return
    main.style.translate = s.offset + 'px'
    if (s.panel) s.panel.style.translate = (s.offset - sign * s.width) + 'px'
  }, {passive:false})

  main.addEventListener('touchcancel', cancelPageSwipe, {passive:true})
  window.addEventListener('resize', () => {
    if (pageSwipe && innerWidth !== pageSwipe.width) cancelPageSwipe()
  })
  main.addEventListener('touchend', e => {
    const s = pageSwipe
    if (!s || s.motion) return
    if (!s.locked || e.touches.length || e.changedTouches[0].identifier !== s.id || !validSwipe(s)) return cancelPageSwipe()
    if (e.cancelable) e.preventDefault()
    const speed = e.timeStamp - s.time < 95 ? s.velocity * s.sign : 0
    const distance = Math.abs(s.offset)
    const commit = s.next && speed > -0.45 &&
      (distance >= s.width * 0.30 || (distance >= 40 && speed >= 0.55))
    const finish = () => {
      if (pageSwipe !== s) return
      cancelPageSwipe()
      if (commit && validSwipe(s)) go(s.next)
    }
    if (s.reduce || !main.animate || !distance) return finish()
    const end = commit ? s.sign * s.width : 0
    const remaining = Math.abs(end - s.offset)
    const duration = Math.max(145, Math.min(300, 135 + remaining / (1.4 + Math.max(0, commit ? speed : -speed))))
    const slide = (el, shift) => el.animate([
      {translate:(s.offset + shift) + 'px'}, {translate:(end + shift) + 'px'}
    ], {duration, easing:'cubic-bezier(.2,.72,.24,1)', fill:'forwards'})
    s.motion = [slide(main, 0)]
    if (s.panel) s.motion.push(slide(s.panel, -s.sign * s.width))
    s.motion[0].onfinish = finish
  }, {passive:false})

  // Leave scrolling to the browser until a single finger pulls down from the top.
  let drag, rebound
  function resetDrag() {
    drag = null
    rebound?.cancel()
    rebound = null
    modal.style.translate = ''
    modal.classList.remove('dragging')
  }
  modal.addEventListener('touchstart', e => {
    if (modal.classList.contains('closing')) return
    resetDrag()
    if (modal.classList.contains('quietFocus') || busy || modal.scrollTop > 0 || e.touches.length !== 1 ||
        e.target.closest('input,textarea,select,a,label,.stepper,[contenteditable],button:not(.choice)')) return
    const p = e.touches[0]
    const rect = modal.getBoundingClientRect()
    if (p.clientY < rect.top || p.clientY > rect.bottom || p.clientX < rect.left || p.clientX > rect.right) return
    drag = { x:p.clientX, y:p.clientY, last:p.clientY, time:e.timeStamp, pull:0, speed:0 }
  }, { passive:true })
  modal.addEventListener('touchmove', e => {
    if (!drag) return
    if (busy || e.touches.length !== 1 || modal.scrollTop > 0 || modal.classList.contains('closing')) return resetDrag()
    const p = e.touches[0], dy = p.clientY - drag.y, dx = Math.abs(p.clientX - drag.x)
    if (!drag.pull) {
      if (Math.max(dx, Math.abs(dy)) < 6) return
      if (dy <= dx) return resetDrag()
    }
    if (e.cancelable) e.preventDefault()
    const elapsed = Math.max(8, e.timeStamp - drag.time)
    const velocity = (p.clientY - drag.last) / elapsed
    // Smooth noisy final samples without carrying momentum across a reversal.
    drag.speed = drag.speed * velocity > 0 && elapsed < 80
      ? drag.speed * 0.35 + velocity * 0.65 : velocity
    drag.time = e.timeStamp
    drag.last = p.clientY
    drag.pull = Math.max(0, dy)
    modal.classList.add('dragging')
    modal.style.translate = '0 ' + drag.pull + 'px'
  }, { passive:false })
  modal.addEventListener('touchend', e => {
    if (!drag) return
    const {pull, speed, time} = drag
    const release = speed * Math.max(0, 1 - (e.timeStamp - time) / 100)
    const flick = release > 0.55 && pull > 32
    if (!busy && release > -0.35 && (flick || pull > Math.min(100, modal.offsetHeight * 0.26))) {
      drag = null
      modal.classList.remove('dragging')
      modal.close(Math.max(0, release))
      return
    }
    resetDrag()
    if (pull > 0 && modal.animate && !reduceModalMotion()) {
      rebound = modal.animate([{translate:'0 '+pull+'px'}, {translate:'0 0'}],
        {duration:210, easing:'cubic-bezier(0.22, 1, 0.36, 1)'})
    }
  }, { passive:true })
  modal.addEventListener('close', resetDrag)
  modal.addEventListener('touchcancel', resetDrag, { passive:true })
})()

/* optics: true Snell's-Law Liquid Glass refraction (Chrome backdrop-filter + Safari/WebKit mirrored lens) */
;(() => {
  if (typeof document === 'undefined' || !window.matchMedia) return
  if (typeof ResizeObserver !== 'function') return
  const NS = 'http://www.w3.org/2000/svg'
  const XLINK_NS = 'http://www.w3.org/1999/xlink'
  const TARGETS = ['.weekStrip', 'main .segment', '#ghostScreen .ghostCard']
  const MAX_LENSES = 8
  const clamp = (a, v, b) => Math.max(a, Math.min(b, v))
  const params = (w, h) => {
    const m = Math.min(w, h)
    return {
      bezel: clamp(12, Math.round(m * 0.34), 24),
      scale: clamp(22, Math.round(m * 0.65), 48)
    }
  }
  const navOptics = h => ({
    bezel: clamp(16, Math.round(h * 0.34), 24),
    scale: clamp(44, Math.round(h * 0.92), 68),
    r: Math.round(h / 2)
  })
  const radiusOf = (el, h) => clamp(0, Math.round(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0), Math.floor(h / 2))
  const reduceMedia = matchMedia('(prefers-reduced-transparency: reduce)')
  const contrastMedia = matchMedia('(prefers-contrast: more)')
  const ua = navigator.userAgent
  const chromium = /Chrome\/\d/.test(ua) && !/CriOS|EdgiOS|FxiOS|iPhone|iPad|iPod/.test(ua)
  const webkit = !chromium && (/AppleWebKit\//i.test(ua) || /iPhone|iPad|iPod|CriOS|EdgiOS|FxiOS/i.test(ua))
  if (!chromium && !webkit) return

  const dispCache = new Map()
  const bevelCache = new Map()
  const lutCache = new Map()

  // Exact Snell's-Law (n = 1.5) convex-squircle bezel displacement LUT (0 at edge/center, smooth refractive curve)
  function snellLut(bezel) {
    if (lutCache.has(bezel)) return lutCache.get(bezel)
    const steps = 256
    const raw = new Float32Array(steps)
    let maxDisp = 0
    for (let i = 0; i < steps; i++) {
      const x = clamp(0.002, i / (steps - 1), 1)
      if (x >= 1) { raw[i] = 0; continue }
      const u = 1 - x
      const t4 = Math.max(1e-5, 1 - u * u * u * u)
      const slope = (u * u * u) / Math.pow(t4, 0.75)
      const theta1 = Math.atan(slope)
      const theta2 = Math.asin(Math.min(0.999, Math.sin(theta1) / 1.5))
      const disp = Math.tan(theta1 - theta2)
      raw[i] = disp
      if (disp > maxDisp) maxDisp = disp
    }
    const norm = maxDisp > 1e-5 ? maxDisp : 1
    const lut = new Float32Array(steps)
    for (let i = 0; i < steps; i++) lut[i] = Math.min(1, raw[i] / norm)
    lutCache.set(bezel, lut)
    return lut
  }

  function snellProfile(depth, bezel) {
    if (depth <= 0 || depth >= bezel) return 0
    const lut = snellLut(bezel)
    const idx = clamp(0, Math.round((depth / bezel) * 255), 255)
    return lut[idx]
  }

  // Rounded-rect SDF in local px (origin at centre). Returns smooth unit inward normal and depth in px.
  function lensSample(px, py, hx, hy, r) {
    const qx = Math.abs(px) - (hx - r), qy = Math.abs(py) - (hy - r)
    const ox = Math.max(qx, 0), oy = Math.max(qy, 0)
    const out = Math.hypot(ox, oy)
    const sdf = out + Math.min(Math.max(qx, qy), 0) - r
    let nx = 0, ny = 0
    if (out > 1e-6) { nx = Math.sign(px) * ox / out; ny = Math.sign(py) * oy / out }
    else if (qx > qy) nx = Math.sign(px)
    else ny = Math.sign(py)
    return { nx: -nx, ny: -ny, depth: -sdf }
  }

  // Displacement map: R/G = inward normal scaled by Snell profile; flat interior is strictly (128, 128).
  function mapUrl(w, h, r, bezel) {
    const key = w + 'x' + h + 'r' + r + 'b' + bezel
    if (dispCache.has(key)) return dispCache.get(key)
    if (dispCache.size > 24) dispCache.clear()
    try {
      const c = document.createElement('canvas')
      c.width = w; c.height = h
      const g = c.getContext('2d')
      if (!g) return ''
      const im = g.createImageData(w, h), d = im.data
      const hx = w / 2, hy = h / 2
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const s = lensSample(x + .5 - hx, y + .5 - hy, hx, hy, r)
        const k = snellProfile(s.depth, bezel) * 127
        const i = (y * w + x) * 4
        d[i] = 128 + s.nx * k; d[i + 1] = 128 + s.ny * k; d[i + 2] = 128; d[i + 3] = 255
      }
      g.putImageData(im, 0, 0)
      const url = c.toDataURL('image/png')
      dispCache.set(key, url)
      return url
    } catch { return '' }
  }

  // Physically-based Fresnel specular + total-internal-reflection dark meniscus rim overlay for nav
  function bevelUrl(w, h, r, bezel, isDark) {
    const key = w + 'x' + h + 'r' + r + 'b' + bezel + (isDark ? 'd' : 'l')
    if (bevelCache.has(key)) return bevelCache.get(key)
    if (bevelCache.size > 12) bevelCache.clear()
    try {
      const c = document.createElement('canvas')
      c.width = w; c.height = h
      const g = c.getContext('2d')
      if (!g) return ''
      const im = g.createImageData(w, h), d = im.data
      const hx = w / 2, hy = h / 2
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const s = lensSample(x + .5 - hx, y + .5 - hy, hx, hy, r)
        if (s.depth <= 0 || s.depth >= bezel) continue
        const i = (y * w + x) * 4
        const endWeight = Math.min(1, Math.abs(s.nx) * 1.15)
        const topLip = Math.max(0, s.ny)
        const botLip = Math.max(0, -s.ny)

        // 1) Outermost 0..2.2px Fresnel glass edge highlight
        let whiteA = 0
        if (s.depth < 2.2) {
          const edge = 1 - s.depth / 2.2
          whiteA += edge * (isDark ? (0.34 + topLip * 0.36) : (0.55 + topLip * 0.35))
        }
        // 2) 2..9.5px inward dark meniscus band (strongest on curved left/right semicircular ends + bottom/top lip)
        let darkA = 0
        if (s.depth >= 1.6 && s.depth <= 10.5) {
          const t = (s.depth - 1.6) / 8.9
          const bell = Math.sin(t * Math.PI)
          const curveFactor = 0.32 + 0.68 * Math.max(endWeight, botLip * 0.65, topLip * 0.45)
          darkA = bell * curveFactor * (isDark ? 0.56 : 0.32)
        }
        // 3) 8..16px inner caustic bounce
        if (s.depth >= 7.5 && s.depth <= 16.5) {
          const t = (s.depth - 7.5) / 9
          const bounce = Math.sin(t * Math.PI)
          whiteA += bounce * (0.12 + endWeight * 0.16 + topLip * 0.12) * (isDark ? 0.55 : 0.85)
        }

        const totalA = Math.min(1, whiteA + darkA)
        if (totalA <= 0.004) continue
        const lum = Math.round((whiteA / totalA) * 255)
        d[i] = lum; d[i + 1] = lum; d[i + 2] = lum; d[i + 3] = Math.round(totalA * 255)
      }
      g.putImageData(im, 0, 0)
      const url = c.toDataURL('image/png')
      bevelCache.set(key, url)
      return url
    } catch { return '' }
  }

  function buildDefs() {
    const existing = document.getElementById('gt-lens-defs')
    if (existing) return existing.querySelector('defs')
    const svg = document.createElementNS(NS, 'svg')
    svg.setAttribute('id', 'gt-lens-defs')
    svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false')
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0')
    const d = document.createElementNS(NS, 'defs')
    svg.append(d)
    document.body.append(svg)
    return d
  }

  function setImgBox(img, w, h, href) {
    if (!img || !href) return
    img.setAttribute('x', '0'); img.setAttribute('y', '0')
    img.setAttribute('width', String(w)); img.setAttribute('height', String(h))
    if (img.getAttribute('href') !== href) {
      img.setAttribute('href', href)
      img.setAttributeNS(XLINK_NS, 'xlink:href', href)
    }
  }

  function createNavFilter(defs, id, w, h, userUnits) {
    const f = document.createElementNS(NS, 'filter')
    f.setAttribute('id', id)
    f.setAttribute('filterUnits', userUnits ? 'userSpaceOnUse' : 'objectBoundingBox')
    f.setAttribute('primitiveUnits', 'userSpaceOnUse')
    f.setAttribute('x', '0'); f.setAttribute('y', '0')
    f.setAttribute('width', userUnits ? String(w) : '1')
    f.setAttribute('height', userUnits ? String(h) : '1')
    f.setAttribute('color-interpolation-filters', 'sRGB')

    const blur = document.createElementNS(NS, 'feGaussianBlur')
    blur.setAttribute('in', 'SourceGraphic')
    blur.setAttribute('stdDeviation', userUnits ? '3.5' : '1.4')
    blur.setAttribute('result', 'blur')

    let dispImg = null
    let dm = null
    if (userUnits) {
      // Safari: no feDisplacementMap, no flood. Thin edge bands are feOffset copies of the
      // unshifted blur, clipped to their subregion and sampled inward (deeper at the perimeter).
      const bands = [[0, 2, 8], [2, 5, 5], [5, 8, 2]]
      const strips = []
      const shift = (res, x, y, bw, bh, dx, dy) => {
        const o = document.createElementNS(NS, 'feOffset')
        o.setAttribute('in', 'blur')
        o.setAttribute('dx', String(dx)); o.setAttribute('dy', String(dy))
        o.setAttribute('x', String(x)); o.setAttribute('y', String(y))
        o.setAttribute('width', String(Math.max(0, bw))); o.setAttribute('height', String(Math.max(0, bh)))
        o.setAttribute('result', res)
        strips.push(o)
      }
      const side = Math.max(0, h - 16)
      bands.forEach(([a, b, d], i) => {
        const t = b - a
        shift('eTop' + i, 0, a, w, t, 0, -d)
        shift('eBottom' + i, 0, h - b, w, t, 0, d)
        shift('eLeft' + i, a, 8, t, side, -d, 0)
        shift('eRight' + i, w - b, 8, t, side, d, 0)
      })
      const merge = document.createElementNS(NS, 'feMerge')
      merge.setAttribute('result', 'refracted')
      for (const r of ['blur', ...strips.map(s => s.getAttribute('result'))]) {
        const n = document.createElementNS(NS, 'feMergeNode')
        n.setAttribute('in', r)
        merge.append(n)
      }
      f.append(blur, ...strips, merge)
    } else {
      dispImg = document.createElementNS(NS, 'feImage')
      dispImg.setAttribute('x', '0'); dispImg.setAttribute('y', '0')
      dispImg.setAttribute('width', '0'); dispImg.setAttribute('height', '0')
      dispImg.setAttribute('preserveAspectRatio', 'none')
      dispImg.setAttribute('result', 'dispMap')
      dm = document.createElementNS(NS, 'feDisplacementMap')
      dm.setAttribute('in', 'blur'); dm.setAttribute('in2', 'dispMap')
      dm.setAttribute('scale', '48')
      dm.setAttribute('xChannelSelector', 'R'); dm.setAttribute('yChannelSelector', 'G')
      dm.setAttribute('result', 'refracted')
      f.append(blur, dispImg, dm)
    }

    const sat = document.createElementNS(NS, 'feColorMatrix')
    sat.setAttribute('in', 'refracted')
    sat.setAttribute('type', 'saturate')
    sat.setAttribute('values', '1.5')
    sat.setAttribute('result', 'vivid')

    const bevelImg = document.createElementNS(NS, 'feImage')
    bevelImg.setAttribute('x', '0'); bevelImg.setAttribute('y', '0')
    bevelImg.setAttribute('width', userUnits ? String(w) : '0')
    bevelImg.setAttribute('height', userUnits ? String(h) : '0')
    bevelImg.setAttribute('preserveAspectRatio', 'none')
    bevelImg.setAttribute('result', 'bevelMap')

    const comp = document.createElementNS(NS, 'feComposite')
    comp.setAttribute('in', 'bevelMap'); comp.setAttribute('in2', 'vivid')
    comp.setAttribute('operator', 'over')

    f.append(sat, bevelImg, comp)
    defs.append(f)
    return { filter: f, dispImg, dm, bevelImg }
  }

  function decodeUrl(url) {
    return new Promise((resolve, reject) => {
      if (!url) return reject(new Error('empty'))
      const img = new Image()
      img.onload = () => {
        if (typeof img.decode === 'function') img.decode().then(resolve, resolve)
        else resolve()
      }
      img.onerror = reject
      img.src = url
    })
  }

  /* ---- Path 1: Chromium native backdrop-filter SVG refraction (preserved) ---- */
  if (chromium) {
    const lenses = new Map()
    const pool = []
    let ready = false, probing = false, timer = 0, defs = null, seq = 0, ro = null, watched = new Set()
    let navFilter = null

    function makeFilter() {
      const id = 'gt-lens-' + (++seq)
      const f = document.createElementNS(NS, 'filter')
      f.setAttribute('id', id)
      f.setAttribute('filterUnits', 'objectBoundingBox')
      f.setAttribute('primitiveUnits', 'userSpaceOnUse')
      f.setAttribute('x', '0'); f.setAttribute('y', '0'); f.setAttribute('width', '1'); f.setAttribute('height', '1')
      f.setAttribute('color-interpolation-filters', 'sRGB')
      const img = document.createElementNS(NS, 'feImage')
      img.setAttribute('x', '0'); img.setAttribute('y', '0'); img.setAttribute('width', '0'); img.setAttribute('height', '0')
      img.setAttribute('preserveAspectRatio', 'none')
      img.setAttribute('result', 'map')
      const dm = document.createElementNS(NS, 'feDisplacementMap')
      dm.setAttribute('in', 'SourceGraphic'); dm.setAttribute('in2', 'map')
      dm.setAttribute('scale', '26')
      dm.setAttribute('xChannelSelector', 'R'); dm.setAttribute('yChannelSelector', 'G')
      f.append(img, dm)
      defs.append(f)
      return { id, img, dm }
    }

    function setLens(img, w, h, r, p) {
      setImgBox(img, w, h, mapUrl(w, h, r, p.bezel))
    }

    function watch(list) {
      if (!ro) return
      const next = new Set(list.filter(Boolean))
      for (const el of watched) if (!next.has(el)) ro.unobserve(el)
      for (const el of next) if (!watched.has(el)) ro.observe(el)
      watched = next
    }

    function measure() {
      if (!defs) return
      const observed = []
      const nav = document.querySelector('nav:not([hidden])')
      if (nav) {
        const b = nav.getBoundingClientRect()
        if (b.width >= 8 && b.height >= 8) {
          if (!navFilter) navFilter = createNavFilter(defs, 'gt-lens-nav', 0, 0, false)
          const w = Math.round(b.width), h = Math.round(b.height)
          const o = navOptics(h)
          const isDark = document.documentElement.classList.contains('dark')
          navFilter.dm.setAttribute('scale', String(o.scale))
          setImgBox(navFilter.dispImg, w, h, mapUrl(w, h, o.r, o.bezel))
          setImgBox(navFilter.bevelImg, w, h, bevelUrl(w, h, o.r, o.bezel, isDark))
          observed.push(nav)
        }
      }

      const current = new Set()
      for (const sel of TARGETS) {
        if (current.size >= MAX_LENSES) break
        for (const el of document.querySelectorAll(sel)) {
          if (current.size >= MAX_LENSES) break
          if (current.has(el)) continue
          const b = el.getBoundingClientRect()
          if (b.width < 8 || b.height < 8) continue
          current.add(el)
          let lens = lenses.get(el)
          if (!lens) {
            lens = pool.pop() || makeFilter()
            lenses.set(el, lens)
            el.style.setProperty('--gt-lens-url', 'url(#' + lens.id + ')')
            el.setAttribute('data-gt-lens', '')
          }
          const w = Math.round(b.width), h = Math.round(b.height)
          const p = params(w, h)
          lens.dm.setAttribute('scale', String(p.scale))
          setLens(lens.img, w, h, radiusOf(el, h), p)
        }
      }
      for (const [el, lens] of lenses) {
        if (current.has(el)) continue
        el.removeAttribute('data-gt-lens')
        el.style.removeProperty('--gt-lens-url')
        lenses.delete(el)
        pool.push(lens)
      }
      watch([...observed, ...current])
      ensureReady()
    }

    function sync() {
      const want = ready && chromium && !reduceMedia.matches && !contrastMedia.matches
      if (document.documentElement.classList.contains('gtLens') !== want) {
        document.documentElement.classList.toggle('gtLens', want)
      }
    }

    function ensureReady() {
      if (ready || probing) return
      const href = navFilter?.dispImg.getAttribute('href') || lenses.values().next().value?.img.getAttribute('href')
      if (!href) return
      probing = true
      decodeUrl(href).then(() => { ready = true; sync() }).catch(() => { probing = false })
    }

    function schedule(ms = 60) {
      clearTimeout(timer)
      timer = setTimeout(() => { measure(); sync() }, ms)
    }

    function boot() {
      if (document.getElementById('gt-lens-defs')) return
      defs = buildDefs()
      measure()
      if (typeof MutationObserver === 'function') {
        new MutationObserver(() => schedule(20)).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
        const main = document.querySelector('main')
        if (main) new MutationObserver(() => schedule()).observe(main, { childList: true })
        const dlg = document.querySelector('dialog')
        if (dlg) new MutationObserver(() => schedule()).observe(dlg, { attributes: true, attributeFilter: ['open'], childList: true })
        new MutationObserver(() => schedule()).observe(document.body, { childList: true })
      }
    }

    ro = new ResizeObserver(() => schedule())
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true })
    else boot()
    window.addEventListener('resize', () => schedule(120), { passive: true })
    reduceMedia.addEventListener?.('change', sync)
    contrastMedia.addEventListener?.('change', sync)
    return
  }

  /* ---- Path 2: iOS Safari / WebKit mirrored CSS filter:url(#...) Snell lens on bottom nav ---- */
  if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && !CSS.supports('filter', 'url(#gt-lens-nav)')) return

  const STRIP_SEL = 'script,noscript,iframe,frame,frameset,object,embed,applet,template,dialog,audio,video,source,track,portal,style,link,meta,base,.gtSafariLens,#gt-lens-defs,#gt-safari-lens-style'
  const FIELD_SEL = 'input,textarea,select'
  const canLens = () => {
    const cl = document.documentElement.classList
    return cl.contains('v2') && cl.contains('glass') && !reduceMedia.matches && !contrastMedia.matches
  }
  const classSig = () => {
    const cl = document.documentElement.classList
    return (cl.contains('v2') ? 1 : 0) | (cl.contains('glass') ? 2 : 0) | (cl.contains('dark') ? 4 : 0) |
      (cl.contains('font-sm') ? 8 : 0) | (cl.contains('font-lg') ? 16 : 0)
  }

  let defs = null, lensEl = null, filterEl = null, bgEl = null, trackEl = null
  let lensRule = null, filterRule = null, bgRule = null, trackRule = null, mainRule = null
  let active = false, filterKey = '', pendingKey = '', filterId = '', filterSeq = 0, filterEpoch = 0
  let lastTx = NaN, lastTy = NaN, lastBgX = NaN, lastBgY = NaN, lastSig = -1
  let scrollRaf = 0, cloneRaf = 0, cloneTimer = 0, layoutTimer = 0, lastCloneAt = 0
  let ro = null, watched = new Set(), mainMo = null, navMo = null, observedMain = null, observedNav = null

  function initSheet() {
    try {
      const existing = document.getElementById('gt-safari-lens-style')
      if (existing) existing.remove()
      const el = document.createElement('style')
      el.id = 'gt-safari-lens-style'
      ;(document.head || document.documentElement).appendChild(el)
      const sheet = el.sheet
      if (!sheet) return false
      lensRule = sheet.cssRules[sheet.insertRule('html.gtLensSafari.v2.glass .gtSafariLens{}', sheet.cssRules.length)]
      filterRule = sheet.cssRules[sheet.insertRule('.gtSafariLens .gtSafariLensFilter{}', sheet.cssRules.length)]
      bgRule = sheet.cssRules[sheet.insertRule('.gtSafariLens .gtSafariLensBg{}', sheet.cssRules.length)]
      trackRule = sheet.cssRules[sheet.insertRule('.gtSafariLens .gtSafariLensTrack{}', sheet.cssRules.length)]
      mainRule = sheet.cssRules[sheet.insertRule('.gtSafariLens .gtSafariLensMain{}', sheet.cssRules.length)]
      return !!(lensRule && filterRule && bgRule && trackRule && mainRule)
    } catch { return false }
  }

  function sanitizeClone(main) {
    const clone = document.createElement('div')
    clone.className = (main.className ? main.className + ' ' : '') + 'gtSafariLensMain'
    for (let n = main.firstChild; n; n = n.nextSibling) clone.appendChild(n.cloneNode(true))
    for (const el of clone.querySelectorAll(STRIP_SEL)) el.remove()
    for (const el of clone.querySelectorAll(FIELD_SEL)) {
      const tag = el.tagName
      const type = (el.getAttribute('type') || '').toLowerCase()
      if (tag === 'INPUT' && (type === 'hidden' || type === 'range')) { el.remove(); continue }
      const stub = document.createElement('span')
      const cls = typeof el.className === 'string' && el.className ? el.className + ' ' : ''
      stub.className = cls + (tag === 'TEXTAREA'
        ? 'gtSafariField gtSafariTextarea'
        : (tag === 'INPUT' && (type === 'checkbox' || type === 'radio')) ? 'gtSafariCheck' : 'gtSafariField')
      stub.setAttribute('aria-hidden', 'true')
      el.replaceWith(stub)
    }
    for (const el of clone.querySelectorAll('*')) {
      if (el.hasAttribute('id')) el.removeAttribute('id')
      if (el.hasAttribute('for')) el.removeAttribute('for')
      if (el.hasAttribute('name')) el.removeAttribute('name')
      if (el.hasAttribute('tabindex')) el.removeAttribute('tabindex')
      if (el.hasAttribute('autofocus')) el.removeAttribute('autofocus')
      if (el.hasAttribute('accesskey')) el.removeAttribute('accesskey')
      if (el.hasAttribute('usemap')) el.removeAttribute('usemap')
      if (el.hasAttribute('aria-labelledby')) el.removeAttribute('aria-labelledby')
      if (el.hasAttribute('aria-describedby')) el.removeAttribute('aria-describedby')
      if (el.hasAttribute('aria-controls')) el.removeAttribute('aria-controls')
      if (el.hasAttribute('aria-owns')) el.removeAttribute('aria-owns')
      if (el.hasAttribute('contenteditable')) { el.removeAttribute('contenteditable'); el.textContent = '' }
      if (el.hasAttribute('data-private') || el.classList?.contains('private')) el.textContent = ''
      if (el.tagName === 'FORM') { el.removeAttribute('action'); el.removeAttribute('method'); el.removeAttribute('target') }
      if (el.tagName === 'A') el.removeAttribute('href')
      const attrs = el.attributes
      for (let i = attrs.length - 1; i >= 0; i--) {
        const an = attrs[i].name
        const low = an.toLowerCase()
        if ((low.length > 2 && low.startsWith('on')) || low.startsWith('data-')) {
          el.removeAttribute(an)
        }
      }
    }
    return clone
  }

  function deactivate(clearDom) {
    filterEpoch++
    pendingKey = ''
    active = false
    if (scrollRaf) { cancelAnimationFrame(scrollRaf); scrollRaf = 0 }
    if (cloneRaf) { cancelAnimationFrame(cloneRaf); cloneRaf = 0 }
    clearTimeout(cloneTimer); cloneTimer = 0
    document.documentElement.classList.remove('gtLensSafari')
    if (lensEl) lensEl.hidden = true
    if (clearDom && trackEl) trackEl.textContent = ''
  }

  function syncLensBox(nav) {
    if (!lensEl || !lensRule || !nav || !active) return
    const nr = nav.getBoundingClientRect()
    const lr = lensEl.getBoundingClientRect()
    const drift = Math.abs(lr.left - nr.left) > 0.75 || Math.abs(lr.top - nr.top) > 0.75 ||
      Math.abs(lr.width - nr.width) > 0.75 || Math.abs(lr.height - nr.height) > 0.75
    if (drift) {
      lensRule.style.left = Math.round(nr.left * 100) / 100 + 'px'
      lensRule.style.top = Math.round(nr.top * 100) / 100 + 'px'
      lensRule.style.width = Math.round(nr.width * 100) / 100 + 'px'
      lensRule.style.height = Math.round(nr.height * 100) / 100 + 'px'
      lensRule.style.bottom = 'auto'
      lensRule.style.right = 'auto'
      lensRule.style.transform = 'none'
      const rad = getComputedStyle(nav).borderTopLeftRadius
      if (rad) lensRule.style.borderRadius = rad
    }
  }

  function syncScroll() {
    scrollRaf = 0
    if (!active || !trackRule || !bgRule) return
    const nav = document.querySelector('nav:not([hidden])')
    if (!nav) return
    const nr = nav.getBoundingClientRect()
    if (nr.width < 8 || nr.height < 8) return
    const sx = window.scrollX || 0, sy = window.scrollY || 0
    const tx = Math.round((-sx - nr.left) * 100) / 100
    const ty = Math.round((-sy - nr.top) * 100) / 100
    if (tx !== lastTx || ty !== lastTy) {
      lastTx = tx; lastTy = ty
      trackRule.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0)'
    }
    const bx = Math.round(-nr.left * 100) / 100
    const by = Math.round(-nr.top * 100) / 100
    if (bx !== lastBgX || by !== lastBgY) {
      lastBgX = bx; lastBgY = by
      bgRule.style.transform = 'translate3d(' + bx + 'px,' + by + 'px,0)'
    }
  }

  function onScroll() {
    if (!active || scrollRaf) return
    scrollRaf = requestAnimationFrame(syncScroll)
  }

  function syncFilter(nr) {
    if (!defs || !filterRule) return
    const w = Math.max(8, Math.ceil(nr.width)), h = Math.max(8, Math.ceil(nr.height))
    const isDark = document.documentElement.classList.contains('dark')
    const key = w + 'x' + h + ':' + (isDark ? 'd' : 'l')
    if ((key === filterKey && active) || key === pendingKey) return
    const o = navOptics(h)
    const dispHref = mapUrl(w, h, o.r, o.bezel)
    const bevelHref = bevelUrl(w, h, o.r, o.bezel, isDark)
    if (!dispHref || !bevelHref) { deactivate(true); return }
    pendingKey = key
    const epoch = ++filterEpoch
    const nextId = 'gt-lens-safari-' + (++filterSeq)
    const fObj = createNavFilter(defs, nextId, w, h, true)
    setImgBox(fObj.bevelImg, w, h, bevelHref)
    decodeUrl(bevelHref).then(() => {
      if (epoch !== filterEpoch || !canLens()) { fObj.filter.remove(); return }
      requestAnimationFrame(() => {
        if (epoch !== filterEpoch || !canLens()) { fObj.filter.remove(); return }
        pendingKey = ''
        const nav = document.querySelector('nav:not([hidden])')
        if (!nav) { fObj.filter.remove(); deactivate(false); return }
        const prevId = filterId
        filterId = nextId
        filterKey = key
        filterRule.style.webkitFilter = 'url(#' + nextId + ')'
        filterRule.style.filter = 'url(#' + nextId + ')'
        lensEl.hidden = false
        active = true
        document.documentElement.classList.add('gtLensSafari')
        lensRule.style.cssText = ''
        lastTx = NaN; lastTy = NaN; lastBgX = NaN; lastBgY = NaN
        syncLensBox(nav)
        syncScroll()
        if (prevId && prevId !== nextId) {
          requestAnimationFrame(() => document.getElementById(prevId)?.remove())
        }
      })
    }).catch(() => {
      if (epoch === filterEpoch) pendingKey = ''
      fObj.filter.remove()
    })
  }

  function watch(list) {
    if (!ro) return
    const next = new Set(list.filter(Boolean))
    for (const el of watched) if (!next.has(el)) ro.unobserve(el)
    for (const el of next) if (!watched.has(el)) ro.observe(el)
    watched = next
  }

  function syncGeometry() {
    if (!canLens()) { deactivate(true); return }
    const nav = document.querySelector('nav:not([hidden])')
    const main = document.querySelector('main')
    if (!nav || !main) { deactivate(false); return }
    const nr = nav.getBoundingClientRect()
    if (nr.width < 8 || nr.height < 8) { deactivate(false); return }
    if (lensEl.nextElementSibling !== nav) nav.before(lensEl)
    if (!trackEl.firstElementChild) trackEl.replaceChildren(sanitizeClone(main))

    const vw = document.documentElement.clientWidth || window.innerWidth
    const vh = window.innerHeight
    bgRule.style.width = vw + 'px'
    bgRule.style.height = vh + 'px'
    trackRule.style.width = vw + 'px'
    trackRule.style.height = vh + 'px'

    const mr = main.getBoundingClientRect()
    const cs = getComputedStyle(main)
    const sx = window.scrollX || 0, sy = window.scrollY || 0
    const mDocLeft = Math.round((mr.left + sx) * 100) / 100
    const mDocTop = Math.round((mr.top + sy) * 100) / 100
    mainRule.style.position = cs.position === 'static' ? 'static' : 'relative'
    mainRule.style.display = cs.display || 'block'
    mainRule.style.margin = mDocTop + 'px 0 0 ' + mDocLeft + 'px'
    mainRule.style.width = Math.round(mr.width * 100) / 100 + 'px'
    mainRule.style.minHeight = Math.round(mr.height * 100) / 100 + 'px'
    mainRule.style.padding = cs.paddingTop + ' ' + cs.paddingRight + ' ' + cs.paddingBottom + ' ' + cs.paddingLeft
    const hasBg = (cs.backgroundImage && cs.backgroundImage !== 'none') ||
      (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent')
    mainRule.style.backgroundColor = hasBg ? cs.backgroundColor : ''
    mainRule.style.backgroundImage = hasBg ? cs.backgroundImage : ''
    mainRule.style.backgroundSize = hasBg ? cs.backgroundSize : ''
    mainRule.style.backgroundPosition = hasBg ? cs.backgroundPosition : ''
    mainRule.style.backgroundRepeat = hasBg ? cs.backgroundRepeat : ''

    watch([nav, main])
    if (active) {
      lensRule.style.cssText = ''
      syncLensBox(nav)
      lastTx = NaN; lastTy = NaN; lastBgX = NaN; lastBgY = NaN
      syncScroll()
    }
    syncFilter(nr)
  }

  function syncClone() {
    if (!canLens()) { deactivate(true); return }
    const main = document.querySelector('main')
    if (!main || !trackEl) return
    lastCloneAt = performance.now()
    trackEl.replaceChildren(sanitizeClone(main))
    syncGeometry()
  }

  function scheduleClone() {
    if (!canLens()) return
    const elapsed = performance.now() - lastCloneAt
    if (elapsed >= 80) {
      if (cloneRaf) return
      cloneRaf = requestAnimationFrame(() => { cloneRaf = 0; syncClone() })
    } else if (!cloneTimer) {
      cloneTimer = setTimeout(() => {
        cloneTimer = 0
        if (!cloneRaf) cloneRaf = requestAnimationFrame(() => { cloneRaf = 0; syncClone() })
      }, Math.max(16, 80 - elapsed))
    }
  }

  function scheduleLayout(ms = 40) {
    clearTimeout(layoutTimer)
    layoutTimer = setTimeout(syncGeometry, ms)
  }

  function bindObservers() {
    if (typeof MutationObserver !== 'function') return
    const main = document.querySelector('main')
    if (main && main !== observedMain) {
      mainMo?.disconnect()
      observedMain = main
      mainMo = new MutationObserver(records => {
        if (!canLens()) return
        let onlyTranslate = true
        for (const r of records) {
          if (r.type !== 'attributes' || r.target !== main || r.attributeName !== 'style' || !main.style.translate) {
            onlyTranslate = false
            break
          }
        }
        if (onlyTranslate) scheduleLayout(16)
        else scheduleClone()
      })
      mainMo.observe(main, { childList: true, subtree: true, attributes: true, characterData: true })
    }
    const nav = document.querySelector('nav')
    if (nav && nav !== observedNav) {
      navMo?.disconnect()
      observedNav = nav
      navMo = new MutationObserver(() => scheduleLayout(16))
      navMo.observe(nav, { attributes: true, attributeFilter: ['hidden', 'class', 'style'] })
    }
  }

  function onPrefChange() {
    if (!canLens()) deactivate(true)
    else { bindObservers(); syncClone() }
  }

  function bootSafari() {
    if (document.querySelector('.gtSafariLens')) return
    if (!initSheet()) return
    defs = buildDefs()
    if (!defs) return

    lensEl = document.createElement('div')
    lensEl.className = 'gtSafariLens'
    lensEl.setAttribute('aria-hidden', 'true')
    lensEl.inert = true
    lensEl.hidden = true

    filterEl = document.createElement('div')
    filterEl.className = 'gtSafariLensFilter'
    bgEl = document.createElement('div')
    bgEl.className = 'gtSafariLensBg'
    trackEl = document.createElement('div')
    trackEl.className = 'gtSafariLensTrack'
    filterEl.append(bgEl, trackEl)
    lensEl.append(filterEl)

    lastSig = classSig()
    ro = new ResizeObserver(() => scheduleLayout(30))
    bindObservers()

    if (typeof MutationObserver === 'function') {
      new MutationObserver(() => {
        const sig = classSig()
        if (sig === lastSig) return
        lastSig = sig
        if (!canLens()) deactivate(true)
        else scheduleLayout(16)
      }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

      new MutationObserver(records => {
        for (const r of records) {
          for (const n of r.addedNodes) {
            if (n !== lensEl && n.id !== 'gt-lens-defs') { bindObservers(); scheduleLayout(30); return }
          }
          for (const n of r.removedNodes) {
            if (n !== lensEl && n.id !== 'gt-lens-defs') { bindObservers(); scheduleLayout(30); return }
          }
        }
      }).observe(document.body, { childList: true })
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.visualViewport?.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', () => scheduleLayout(60), { passive: true })
    window.visualViewport?.addEventListener('resize', () => scheduleLayout(60), { passive: true })
    reduceMedia.addEventListener?.('change', onPrefChange)
    contrastMedia.addEventListener?.('change', onPrefChange)

    if (canLens()) syncClone()
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootSafari, { once: true })
  else bootSafari()
})()
