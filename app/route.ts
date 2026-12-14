import {chatGPTSignInPath,chatGPTSignOutPath} from './chatgpt-auth'
export const dynamic='force-dynamic'
export function GET(){
 return new Response(`<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#ffffff"><meta name="apple-mobile-web-app-capable" content="yes"><title>GT Community</title>
<link rel="apple-touch-icon" href="/icon.png"><link rel="stylesheet" href="/style.css?v=7">
<header><div class="wrap"><strong><i class="mark"></i>GT Community</strong><nav hidden></nav><button id="theme" onclick="toggleTheme()"></button><button hidden id="members" onclick="dashboard()">สมาชิก</button><button hidden onclick="settings()" aria-label="ตั้งค่า" id="gear"></button></div></header><main class="wrap" data-login="${chatGPTSignInPath('/')}" data-logout="${chatGPTSignOutPath('/')}">กำลังตรวจสอบสิทธิ์…</main><dialog></dialog><div id="toast" role="status"></div><script src="/app.js?v=7"></script></html>`,{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'private,no-store'}})
}
