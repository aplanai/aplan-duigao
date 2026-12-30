// 「點兩下打開」叫的就是這支：把對稿開起來，再幫你打開瀏覽器。已經開著就直接打開那一頁。
// AI 用的是 tool/server.mjs open，兩邊開的是同一個東西。
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

// 從 open-duigao.cmd 進來，或這台電腦不是中文，就說英文
const 英 = process.argv[2] === 'en' || !/^zh/i.test(Intl.DateTimeFormat().resolvedOptions().locale), 說 = (中, 英文) => 英 ? 英文 : 中
const [大, 小] = process.versions.node.split('.').map(Number)
if (大 < 20 || (大 === 20 && 小 < 11)) { console.error(說(`你的 Node.js 是 ${process.versions.node}，太舊了。請到 https://nodejs.org/ 下載 LTS 版，裝好再點一次。`, `Your Node.js is ${process.versions.node}, which is too old. Download the LTS version from https://nodejs.org/, install it and try again.`)); process.exit(1) }

const 開瀏覽器 = 網址 => {
  const [用, ...給] = { win32: ['explorer.exe', 網址], darwin: ['open', 網址] }[process.platform] ?? ['xdg-open', 網址]
  spawn(用, 給, { detached: true, stdio: 'ignore', windowsHide: true }).on('error', () => {}).unref()
}
const 找網址 = 話 => /http:\/\/localhost:\d+\//.exec(話)?.[0]

const 跑 = spawn(process.execPath, [fileURLToPath(new URL('server.mjs', import.meta.url)), 'open'], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
let 錯 = '', 開了 = false
跑.stdout.setEncoding('utf8').on('data', 話 => {
  const 網址 = 找網址(話); if (!網址 || 開了) return
  開了 = true; 開瀏覽器(網址)
  console.log(說(`對稿開好了：${網址}\n\n瀏覽器沒有自己跳出來，就把上面的網址貼進去。\n用的時候這個視窗要留著，關掉它，對稿就停了。\n\n要請 AI 改稿：用 Claude Code 打開這個資料夾，跟它說「打開對稿」。`,
    `Duigao is ready: ${網址}\n\nIf your browser didn't open, paste that address into it.\nKeep this window open while you use Duigao. Closing it stops Duigao.\n\nTo have the AI change things, open this folder in Claude Code and say "Open Duigao".`))
})
跑.stderr.setEncoding('utf8').on('data', 話 => { 錯 += 話 })
跑.on('close', async 碼 => {
  if (開了) process.exit(碼 ?? 0)
  const 網址 = 找網址(錯), 頁 = 網址 && await fetch(網址, { signal: AbortSignal.timeout(4000) }).then(r => r.text()).catch(() => '')
  if (頁?.includes('<title>A計畫 對稿')) { console.log(說('對稿本來就開著，幫你打開：', 'Duigao is already running. Opening ') + 網址); 開瀏覽器(網址); return }
  console.error(網址 ? 說(`打不開：${網址} 被別的程式用掉了。\n在這個資料夾放一個 設定.json，裡面寫 { "埠": 4826 }，再點一次。`, `Can't open: another program is using ${網址}\nPut a file named 設定.json in this folder containing { "埠": 4826 }, then try again.`) : 說('打不開：\n', 'Could not open:\n') + 錯); process.exitCode = 1
})
