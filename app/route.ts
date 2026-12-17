export const dynamic = 'force-dynamic'
export function GET() {
  return new Response(`<!doctype html><html lang="th" class="dark v2 glass"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"><meta name="theme-color" content="#020617"><meta name="apple-mobile-web-app-capable" content="yes"><title>GT Community</title>
<link rel="manifest" href="/site.webmanifest"><meta name="apple-mobile-web-app-title" content="GT"><link rel="icon" href="/favicon.svg?v=gt1" type="image/svg+xml"><link rel="apple-touch-icon" href="/icon.png?v=gt1" sizes="180x180"><link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@7/fonts/LINESeedSansTH/LINESeedSansTH.css" media="print" onload="this.media='all'"><link rel="stylesheet" href="/style.css?v=56"><link rel="stylesheet" href="/v2.css?v=28"><link rel="stylesheet" href="/glass.css?v=18">
<div id="bgMesh" class="bgMesh" aria-hidden="true"></div><header><div class="wrap"><button id="theme" class="themeBtn" type="button" onclick="toggleTheme()" aria-label="เปลี่ยนเป็นธีมสว่าง" title="เปลี่ยนเป็นธีมสว่าง"></button><button class="brandBtn" onclick="go('home')" aria-label="Growthogether"><i class="mark"></i><span class="brandName">Growthogether</span></button><button id="focusBtn" class="focusBtn" type="button" aria-label="โหมดโฟกัส (Pomodoro)" aria-pressed="false" title="โหมดโฟกัส"></button><button id="bgmBtn" class="bgmBtn" type="button" aria-label="เปิดเพลงพื้นหลัง" aria-pressed="false" title="เพลงพื้นหลัง"></button></div></header><nav hidden></nav><main class="wrap">กำลังโหลด…</main><dialog></dialog><button id="focusFloat" class="v2FocusFloat" type="button" hidden aria-label="เปิดโหมดโฟกัส"></button><div id="toast" role="status"></div><div id="bgmHost" class="bgmHost" aria-hidden="true"></div><script src="/app.js?v=71"></script><script src="/v2.js?v=48"></script></html>`, {
    headers: {
      'Content-Type': 'text/html;charset=utf-8',
      'Cache-Control': 'private,no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin'
    }
  })
}
