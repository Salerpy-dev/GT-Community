self.addEventListener('notificationclick', event => {
  event.notification.close()
  event.waitUntil((async () => {
    let tabs = []
    try { tabs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }) } catch {}
    // A malformed or empty tab URL must not stop the loop from finding the GT window.
    let current = null
    for (const tab of tabs || []) {
      let path = ''
      try { path = new URL(tab.url).pathname } catch {}
      if (path === '/') { current = tab; break }
    }
    if (current) {
      try { await current.focus(); current.postMessage('gt-today'); return } catch {}
    }
    try { await self.clients.openWindow('/') } catch {}
  })())
})

self.addEventListener('install', event => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))

// Shows a notification. If the first attempt throws (sync or async), it retries once with the same
// title and body but no tag/icon. If the retry also fails, the error propagates so waitUntil reports it.
const showSafe = (title, opts) => Promise.resolve()
  .then(() => self.registration.showNotification(title, opts))
  .catch(() => Promise.resolve()
    .then(() => self.registration.showNotification(title, { body: opts.body })))

self.addEventListener('push', event => {
  let payload
  try { payload = event.data?.json() } catch {}
  if (payload?.test === true) {
    event.waitUntil(showSafe('GT · ทดสอบแจ้งเตือน', {
      body:'เครื่องนี้รับการแจ้งเตือนจาก GT ได้แล้ว', tag:'gt-test', renotify:true, icon:'/icon.png?v=gt1'
    }))
    return
  }
  const count = payload?.count
  const body = Number.isInteger(count) && count > 0 && count <= 500
    ? 'วันนี้ยังเหลือ ' + count + ' งาน · แตะเพื่อดูรายการ'
    : 'แตะเพื่อดูงานวันนี้'
  event.waitUntil(showSafe('GT · สรุปวันนี้', {
    body, tag:'gt-daily', icon:'/icon.png?v=gt1', renotify:false
  }))
})
