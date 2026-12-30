// A計畫 對稿：左邊選張，中間現在的跟以前比，右邊每一版和你說的話。樣子在 look/。只用 Node，不用安裝別的東西，只開給這台電腦。
// Copyright 2026 A計畫 (aplanai)。授權 Apache-2.0，看 LICENSE。
//   node tool/server.mjs open                      開畫面
//   node tool/server.mjs wait [作品名]              等意見：有還沒回的就印出來並結束。不寫作品名就每一件都等
//   node tool/server.mjs note 作品名 "第 3 處" "話"  把對話裡說的意見也記下來
//   node tool/server.mjs reply 作品名 編號 "說明" ["等你做什麼"]    改好後回一句，順便把改過的存成新的一版
//   node tool/server.mjs next 作品名 "等你做什麼"   換掉最上面「輪到你」那一句
// 換埠號：環境變數 SIDE_PORT，或 設定.json 的 埠，預設 4816
import { createServer } from 'node:http'
import { readFileSync, writeFileSync, renameSync, appendFileSync, existsSync, readdirSync, statSync, mkdirSync, copyFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join, dirname, extname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'

const 工具 = dirname(fileURLToPath(import.meta.url)), 根 = join(工具, '..')
const 字 = f => existsSync(f) ? readFileSync(f, 'utf8') : ''
const 讀 = (f, 沒有 = '[]') => { try { return JSON.parse(字(f) || 沒有) } catch { return JSON.parse(沒有) } } // 正在存檔的瞬間讀不完整，下一秒再讀
// 設定.json：訓練卡、品牌規則、風格卡放哪，作品去哪裡找，用哪個埠。沒有這個檔就用工具自己的資料夾
const 設定 = { 訓練庫: '訓練卡', 品牌: '品牌', 風格: ['風格'], 作品: ['作品', '示範'], ...讀(join(根, '設定.json'), '{}') }
const 埠 = Number(process.env.SIDE_PORT) || 設定.埠 || 4816, 網址 = `http://localhost:${埠}`
const 庫 = join(根, 設定.訓練庫), 牌夾 = join(根, 設定.品牌)
const 子夾 = d => existsSync(d) ? readdirSync(d, { withFileTypes: true }).filter(x => x.isDirectory()).map(x => x.name) : []
function 作品們(語) { // 名字 → 資料夾。最近改過的排前面，示範排最後；示範裡，跟畫面同一種語言的先排
  const 全 = []
  for (const 樣 of 設定.作品) {
    const [頭, 尾] = 樣.split('/*') // 「../任務/*/對稿」：每個任務底下的 對稿 資料夾，名字用任務的
    for (const n of 子夾(join(根, 頭))) {
      const d = join(根, 頭, n, 尾 ?? '')
      const 稿 = [檔(d, '你的'), 檔(d, '你的格')].filter(existsSync) // 有文字或有格子，其中一種就算
      if (稿.length) 全.push({ 名: n, 夾: d, 時: 頭 === '示範' ? 0 : Math.max(...稿.map(f => statSync(f).mtimeMs)), 別語: 頭 === '示範' && (讀(join(d, '對稿.json'), '{}').語言 ?? 'zh') !== (語 || 'zh') })
    }
  }
  return 全.sort((a, b) => b.時 - a.時 || a.別語 - b.別語)
}
// 稿子可以放在別的地方：在作品資料夾放 對稿.json，寫 {"你的": "../稿子.txt", "圖夾": "../圖卡"}
const 檔 = (d, 哪份) => { const m = 讀(join(d, '對稿.json'), '{}')[哪份]; return join(d, m ?? (哪份 === '圖夾' ? '圖' : 哪份.replace(' ', '') + (哪份.endsWith('格') ? '.json' : '.txt'))) }
const 夾 = 名 => { const x = 作品們().find(x => x.名 === 名); if (!x) throw new Error(`找不到作品「${名}」`); return x.夾 }
// 卡片可以整張用英文寫，標題名字照這張表。別的語言的卡放在旁邊，檔名多一個語言（速查.en.md），畫面是那種語言才讀它
const 英文 = { 一句話: 'In one line', 什麼時候用: 'When to use', 狀態: 'Status', 品牌: 'Brand', 風格: 'Style', 適合: 'Good for', 顏色: 'Colors', 怎麼畫: 'How to draw it', 不要: 'Never', 說什麼: 'What it talks about', 字: 'Type', 說話: 'Voice' }
const 或 = n => 英文[n] ? `(?:${n}|${英文[n]})` : n
const 語檔 = (f, 語) => { const g = /^[a-z]{2}$/.test(語 ?? '') ? f.replace(/\.md$/, `.${語}.md`) : f; return existsSync(g) ? g : f }
const 題叫 = (f, t) => /\.[a-z]{2}\.md$/.test(f) ? t.match(/^# (.+)$/m)?.[1] : undefined // 別的語言的卡，畫面上用它自己的標題
const 欄位 = t => n => t.match(new RegExp(`^- \\*\\*${或(n)}\\*\\*[：:]\\s*(.+)$`, 'm'))?.[1] ?? ''
// 品牌規則：一個品牌一個資料夾，裡面一頁 速查.md。只讀，工具裡不寫死任何品牌的顏色
const 品牌們 = () => 子夾(牌夾).filter(n => existsSync(join(牌夾, n, '速查.md')))
function 品牌卡(語) {
  const 白 = s => s.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*`]/g, '').trim()
  return 品牌們().map(名 => {
    const f = 語檔(join(牌夾, 名, '速查.md'), 語), t = 字(f).replace(/\r/g, ''), 欄 = 欄位(t)
    const 段 = n => t.split(/^## /m).slice(1).find(x => new RegExp(`^${或(n)}(：|\\n)`).test(x)) ?? ''
    const 條 = n => [...段(n).matchAll(/^- (.+)$/gm)].map(m => 白(m[1]))
    const 色 = 段('顏色').split('\n').filter(x => x.startsWith('|')).map(x => x.split('|').slice(1, 4).map(白)).filter(x => /^#[0-9A-Fa-f]{6}$/.test(x[1])) // 色碼格式不對的不送出去
    return { 名, 叫: 題叫(f, t), 一句話: 白(欄('一句話')), 狀態: 白(欄('狀態')), 風格: 白(欄('風格')), 色: 色.map(([叫, 碼, 用]) => ({ 叫, 碼, 用: 用 ?? '' })), 說什麼: 條('說什麼'), 字: 條('字'), 說話: 條('說話'), 不要: 條('不要') }
  })
}
function 選品牌(名, 要) { // 寫進作品的 對稿.json。只收資料夾裡真的有的名字
  if (!品牌們().includes(要)) return ''
  if (設(名, '品牌', 要)) { 記(名, { 號: 新號(名), 處: '品牌', 話: '改成 ' + 要, 從: '畫面' }) }
  return 要
}
// 風格卡：圖長怎樣。一種一個資料夾，裡面 風格.md 和一張 樣張。品牌是「你是誰」，風格是「圖怎麼畫」，一個品牌可以換不同風格
const 樣張名 = ['樣張.webp', '樣張.jpg', '樣張.png']
function 風格們(語) {
  const 全 = new Map()
  for (const 夾名 of [設定.風格].flat()) for (const 名 of 子夾(join(根, 夾名))) {
    const d = join(根, 夾名, 名), f = join(d, '風格.md'); if (全.has(名) || !existsSync(f)) continue
    const 讀的 = 語檔(f, 語), t = 字(讀的).replace(/\r/g, ''), 欄 = 欄位(t), 段 = n => (t.split(/^## /m).slice(1).find(x => new RegExp(`^${或(n)}\\n`).test(x)) ?? '').split('\n').slice(1), 條 = n => 段(n).filter(l => l.startsWith('- ')).map(l => l.slice(2).replace(/\*\*|`/g, ''))
    const 色 = 段('顏色').filter(l => l.startsWith('|')).map(l => l.split('|').slice(1, 4).map(x => x.replace(/`/g, '').trim())).filter(x => /^#[0-9A-Fa-f]{6}$/.test(x[1])).map(([叫, 碼, 用]) => ({ 叫, 碼, 用: 用 ?? '' }))
    const 圖 = 樣張名.map(x => join(d, x)).find(existsSync); 全.set(名, { 名, 叫: 題叫(讀的, t), 一句話: 欄('一句話'), 適合: 欄('適合'), 狀態: 欄('狀態'), 色, 怎麼畫: 條('怎麼畫'), 不要: 條('不要'), 圖 })
  }
  return [...全.values()]
}
function 選風格(名, 要) { // 寫進作品的 對稿.json。空的就是照品牌平常用的
  if (要 && !風格們().some(x => x.名 === 要)) return false
  if (設(名, '風格', 要)) 記(名, { 號: 新號(名), 處: '風格', 話: 要 ? '改成 ' + 要 : '照品牌平常用的', 從: '畫面' })
  return true
}
function 卡片們(語) { // 只讀，不改訓練庫
  if (!existsSync(庫)) return []
  return readdirSync(庫).filter(f => f.endsWith('.md') && !/\.[a-z]{2}\.md$/.test(f) && f !== '說明.md').map(f => {
    const t = 字(語檔(join(庫, f), 語)).replace(/\r/g, ''), 欄 = 欄位(t)
    return { 檔: f, 題: t.match(/^# (.+)$/m)?.[1] ?? f, 一句話: 欄('一句話'), 何時: 欄('什麼時候用'), 狀態: 欄('狀態'), 品牌: 欄('品牌') || '都可以', 原話: [...t.matchAll(/(?:^> .+\n?)+/gm)].map(m => m[0].replace(/^> /gm, '').trim()) }
  })
}
const 記 = (名, x) => appendFileSync(join(夾(名), '意見.jsonl'), JSON.stringify({ ...x, 時間: new Date().toISOString() }) + '\n')
function 意見(名) {
  const 全 = []
  for (const 行 of 字(join(夾(名), '意見.jsonl')).split('\n').filter(Boolean)) {
    const x = JSON.parse(行)
    if (x.回) { const y = 全.find(o => o.號 === x.回); if (y) y.回覆 = x.說 } else 全.push(x)
  }
  return 全
}
const 寫 = (f, x) => { writeFileSync(f + '.tmp', JSON.stringify(x, null, 2) + '\n'); renameSync(f + '.tmp', f) } // 先寫好再換，讀的人不會讀到一半
// 版本：稿子和每一格各自一版一版存在作品的 版本/。你說一次、AI 改完回一句，就存一版，連他說的話一起
const 版夾 = d => join(d, '版本'), 平 = t => t.replace(/\r/g, '').trim()
const 指 = new Map() // 圖沒變就不用每秒重讀
function 指紋(f) {
  if (!existsSync(f)) return ''
  const s = statSync(f), 鑰 = `${s.mtimeMs}/${s.size}`; if (指.get(f)?.鑰 !== 鑰) 指.set(f, { 鑰, 值: createHash('sha1').update(readFileSync(f)).digest('hex') })
  return 指.get(f).值
}
const 讀版 = d => { const v = 讀(join(版夾(d), '版本.json'), '{}'); return { 文字: v.文字 ?? [], 格: v.格 ?? {} } }
const 格圖 = (d, x) => x.圖 ? join(檔(d, '圖夾'), basename(x.圖)) : ''
const 字同 = (a, b) => !a || !b || 平(a) === 平(b) // 這張的文字稿。以前沒記的那幾版不算不一樣
const 格同 = (d, x, 舊) => !!舊 && 字同(x.文字稿, 舊.文字稿) && ['題', '字', '秒'].every(k => (x[k] ?? '') === (舊[k] ?? '')) && 指紋(格圖(d, x)) === (舊.圖 ? 指紋(join(版夾(d), 舊.圖)) : '')
const 文同 = (d, 舊) => !!舊 && 平(字(join(版夾(d), 舊.檔))) === 平(字(檔(d, '你的')))
// 這句話是在說稿子，還是說哪一格。品牌、訓練卡、順序不會改到內容
const 說文字 = x => x.格 === undefined && !['品牌', '訓練卡', '順序', '版本', '封面', '圖文稿', '我怎麼說話', '風格', '新品牌'].includes(x.處)
const 說這格 = (x, 號) => x.格 !== undefined ? String(x.格) === String(號) : ['整篇', '圖文稿'].includes(x.處)
function 存版(名, x) { // x 是剛回的那句意見；沒有就是你開口之前先留底
  const d = 夾(名), v = 讀版(d), 時 = new Date().toISOString(); let 有變 = false
  const 記話 = (串, 說到, 變, 新增) => {
    const 話 = x && 說到 ? [x.話] : [], 尾 = 串.at(-1)
    if (變) { 串.push({ ...新增(串.length + 1), 話, 時 }); 有變 = true }
    else if (話.length && 尾 && x.時間 < 尾.時 && !尾.話.includes(x.話)) { 尾.話.push(x.話); 有變 = true } // 一次說好幾處，算同一版
  }
  mkdirSync(版夾(d), { recursive: true })
  const 稿 = 字(檔(d, '你的'))
  if (稿.trim()) 記話(v.文字, x && 說文字(x), !文同(d, v.文字.at(-1)), n => { writeFileSync(join(版夾(d), `稿${n}.txt`), 稿); return { 檔: `稿${n}.txt` } })
  for (const g of 讀(檔(d, '你的格'))) {
    const 串 = v.格[g.號] ??= [], 尾 = 串.at(-1), 來 = 格圖(d, g)
    if (來 && !existsSync(來)) continue
    if (g.文字稿 && 尾 && !尾.文字稿 && 格同(d, g, 尾)) { 尾.文字稿 = g.文字稿; 有變 = true } // 圖沒變，文字稿是後來才寫的，補進那一版
    記話(串, x && 說這格(x, g.號), !格同(d, g, 尾), n => {
      let 圖 = 尾?.圖
      if (!來) 圖 = undefined
      else if (!圖 || 指紋(來) !== 指紋(join(版夾(d), 圖))) { 圖 = `圖${g.號}-${n}${extname(來)}`; copyFileSync(來, join(版夾(d), 圖)) }
      return { 圖, 題: g.題, 字: g.字, 秒: g.秒, 文字稿: g.文字稿 }
    })
  }
  if (有變) 寫(join(版夾(d), '版本.json'), v)
}
function 設(名, 欄, 值) { // 改 對稿.json 的一欄。讀不懂就停，不要蓋掉
  const f = join(夾(名), '對稿.json'), m = existsSync(f) ? JSON.parse(字(f)) : {}
  if ((m[欄] ?? '') === 值) return false
  if (值) m[欄] = 值; else delete m[欄]
  寫(f, m); return true
}
function 收意見(名, x) { // 先把你開口前的樣子留底，再記他說的話
  存版(名)
  if (x.格 === undefined) {
    const 留 = 讀(檔(夾(名), '你的格')).filter(g => !g.拿掉), n = x.處.match(/^第 ?(\d+) ?[張格]$/)?.[1], g = n ? 留[n - 1] : x.處.startsWith('封面') ? 留.find(g => g.封面) : null
    if (g) x.格 = g.號
  }
  if (x.點) { const n = 讀版(夾(名)).格[x.格]?.length; if (n) x.版 = n; else delete x.點 } // 點的是哪一版的圖。圖改了，點還留在舊的那版上
  const 號 = 新號(名); 記(名, { 號, ...x }); return 號
}
function 用回(名, 要, 號) { // 稿子直接換回去，現在的先存好；圖要重做，交給 AI
  const d = 夾(名), v = 讀版(d), 舊 = (號 === undefined ? v.文字 : v.格[號])?.[要 - 1]
  if (!Number.isInteger(要) || !舊) return ''
  if (號 !== undefined) { 收意見(名, { 處: '版本', 格: 號, 話: `第 ${讀(檔(d, '你的格')).filter(g => !g.拿掉).findIndex(g => g.號 === 號) + 1} 張用回第 ${要} 版`, 從: '畫面' }); return '好' }
  存版(名)
  const f = 檔(d, '你的'); writeFileSync(f + '.tmp', readFileSync(join(版夾(d), 舊.檔))); renameSync(f + '.tmp', f)
  const w = { 處: '整篇', 話: `稿子用回第 ${要} 版`, 從: '畫面', 時間: new Date().toISOString() }
  存版(名, w); 收意見(名, { ...w, 處: '版本' }); return '好'
}
// 三選一：選的那張放到那一格。原本的圖不在候選裡就補進去，不會不見。沒給 號 就是封面，內頁重來的放在 三選一.json，用 號 分
function 選封面(名, 要, 號) {
  存版(名)
  const d = 夾(名), 內 = 號 !== undefined, f = join(d, 內 ? '三選一.json' : '封面.json'), g = 檔(d, '你的格'), 檔內 = 讀(f, '{}'), 封 = 內 ? 檔內[號] ?? {} : 檔內, 全 = 讀(g), x = 封.圖?.find(c => c.名 === 要)
  if (!x || 內 && !Number.isInteger(號)) return ''
  let 格 = 內 ? 全.find(c => c.號 === 號 && !c.拿掉) : 全.find(c => c.封面) ?? 全.find(c => !c.拿掉)
  if (內 && !格) return ''
  if (!格) { 格 = { 號: Math.max(0, ...全.map(c => c.號)) + 1 }; 全.unshift(格) }
  if (格.圖 && !封.圖.some(c => c.圖 === 格.圖)) 封.圖.push({ 名: '原本', 圖: 格.圖, 說: 格.題 ?? '', 文字稿: 格.文字稿 })
  const 叫 = /^\d+$/.test(x.名) ? `第 ${x.名} ${內 ? '種' : '張'}` : `${x.名}那張`
  const 處 = 內 ? `第 ${全.filter(c => !c.拿掉).indexOf(格) + 1} 張` : '封面', 選了 = '選' + 叫
  Object.assign(格, { 文字稿: x.文字稿 ?? (內 || 格.圖 === x.圖 ? 格.文字稿 : undefined), 圖: x.圖 }, 內 ? { 題: x.說 || 格.題 } : { 封面: true, 題: '封面，你選的' + 叫 }); 封.選 = [x.名]; delete 封.結果
  寫(g, 全); 寫(f, 檔內); 存版(名, { 處, 格: 格.號, 話: 選了 }); 收意見(名, { 處, 格: 格.號, 話: 選了, 從: '畫面' })
  return x.名
}
// 調順序、拿掉一格：直接改 你的格.json。拿掉只是做記號，圖和字都還在，隨時放得回來
function 動格(名, 號, 動, 到) {
  const f = 檔(夾(名), '你的格'), 全 = JSON.parse(字(f)), x = 全.find(g => g.號 === 號)
  if (!x) return ''
  const 留 = 全.filter(g => !g.拿掉), i = 留.indexOf(x), 做法 = { 往前: -1, 往後: 1 }[動]
  let 說
  if (動 === '拿掉' && i >= 0) { x.拿掉 = true; 說 = `拿掉第 ${i + 1} 張` }
  else if (動 === '放回' && i < 0) { delete x.拿掉; 說 = `放回「${x.題}」` }
  else if (做法 && i >= 0 && 留[i + 做法]) {
    const a = 全.indexOf(x), b = 全.indexOf(留[i + 做法]); [全[a], 全[b]] = [全[b], 全[a]]; 說 = `第 ${i + 1} 張移到第 ${i + 1 + 做法} 張`
  } else if (動 === '到' && i >= 0 && Number.isInteger(到) && 到 >= 0 && 到 < 留.length && 到 !== i) { // 拖過去的。拿掉的那幾張留在原本的位子
    if (留[0].封面 && (i === 0 || 到 === 0)) return '' // 封面固定在最前面
    留.splice(到, 0, ...留.splice(i, 1)); let k = 0; 全.forEach((g, j) => { if (!g.拿掉) 全[j] = 留[k++] }); 說 = `第 ${i + 1} 張移到第 ${到 + 1} 張`
  } else return ''
  寫(f, 全)
  const n = 新號(名); 記(名, { 號: n, 處: '順序', 話: 說, 從: '按鈕' }); 記(名, { 回: n, 說: '改好了' })
  return 說
}
const 新號 = 名 => Math.max(0, ...意見(名).map(x => x.號)) + 1
const [, , 做, 名, ...餘] = process.argv
if (做 === 'reply') {
  const [號, 說, 等你 = ''] = 餘, 這句 = 意見(名).find(x => x.號 === +號)
  if (!說 || !這句) { console.error('用法：node tool/server.mjs reply 作品名 編號 "說明"，編號要存在'); process.exit(1) }
  存版(名, 這句); 設(名, '等你', 等你); 記(名, { 回: +號, 說 })
} else if (做 === 'next') {
  設(名, '等你', 餘[0] ?? '')
} else if (做 === 'note') {
  const [處, 話] = 餘
  if (!話) { console.error('用法：node tool/server.mjs note 作品名 "第 3 處" "話"'); process.exit(1) }
  console.log(收意見(名, { 處, 話, 從: '對話' }))
} else if (做 === 'wait') {
  if (名) 夾(名)
  for (;;) {
    try {
      const 新 = await (await fetch(`${網址}/api/wait${名 ? '?work=' + encodeURIComponent(名) : ''}`)).json()
      if (新.length) { for (const x of 新) console.log(JSON.stringify(x)); break }
    } catch { /* 畫面還沒開，下一輪再試 */ }
    await new Promise(r => setTimeout(r, 1500))
  }
} else if (做 === 'open') {
  const 上次聽 = {}, 送到了 = new Set()
  const 送 = (res, 碼, 類, 內容) => res.writeHead(碼, { 'content-type': 類 + '; charset=utf-8', 'cache-control': 'no-store' }).end(內容)
  const 語檔類 = /^\/lang\/[a-z]{2}\.js$/, 樣類 = { '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml' }
  const 圖類 = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' }
  const 開著 = createServer(async (req, res) => {
    try {
      if (![`localhost:${埠}`, `127.0.0.1:${埠}`].includes(req.headers.host)) return 送(res, 403, 'text/plain', '只開給這台電腦')
      const u = new URL(req.url, 網址), 路 = u.pathname, 語 = u.searchParams.get('lang') ?? '', 全部 = 作品們(語), 這 = u.searchParams.get('work') || 全部[0]?.名
      if (req.method === 'GET' && 路 === '/') return 送(res, 200, 'text/html', 字(join(工具, 'page.html')))
      if (req.method === 'GET' && 語檔類.test(路)) { const f = join(工具, 'lang', basename(路)); return existsSync(f) ? 送(res, 200, 'text/javascript', 字(f)) : 送(res, 404, 'text/plain', '沒有這個檔') }
      if (req.method === 'GET' && 路.startsWith('/look/')) { // 樣子。只給 look 資料夾裡的
        const f = join(工具, 'look', basename(路)), 類 = 樣類[extname(f)]
        return 類 && existsSync(f) ? res.writeHead(200, { 'content-type': 類, 'cache-control': 'no-cache' }).end(readFileSync(f)) : 送(res, 404, 'text/plain', '沒有這個檔')
      }
      if (req.method === 'GET' && 路 === '/api/cards') return 送(res, 200, 'application/json', JSON.stringify({ 卡: 卡片們(語), 品牌: 品牌卡(語), 風格: 風格們(語).map(x => ({ ...x, 圖: !!x.圖 })) }))
      if (req.method === 'GET' && 路 === '/api/style-img') { // 風格卡的樣張，只給名字對得到的
        const f = 風格們().find(x => x.名 === u.searchParams.get('name'))?.圖
        return f ? res.writeHead(200, { 'content-type': 圖類[extname(f)], 'cache-control': 'no-cache' }).end(readFileSync(f)) : 送(res, 404, 'text/plain', '沒有這張圖')
      }
      if (!這) return 送(res, 404, 'text/plain', '還沒有作品')
      const 家 = 夾(這)
      if (req.method === 'POST' && ['/api/say', '/api/move', '/api/cover', '/api/brand', '/api/style', '/api/back'].includes(路)) {
        // 只收自己這一頁送的，別的網站不能塞話進來
        if (req.headers.origin !== 'http://' + req.headers.host) return 送(res, 403, 'text/plain', '不是從這一頁送的')
        let 身 = ''
        for await (const c of req.setEncoding('utf8')) { 身 += c; if (身.length > 20000) return 送(res, 413, 'text/plain', '太長了') }
        const d = JSON.parse(身)
        if (路 === '/api/move') return 動格(這, d.號, d.動, d.到) ? 送(res, 200, 'application/json', '{}') : 送(res, 400, 'text/plain', '這一格不能這樣動')
        if (路 === '/api/cover') return 選封面(這, d.名) ? 送(res, 200, 'application/json', '{}') : 送(res, 400, 'text/plain', '沒有這一張可以選')
        if (路 === '/api/brand') return 選品牌(這, d.名) ? 送(res, 200, 'application/json', '{}') : 送(res, 400, 'text/plain', '沒有這個品牌')
        if (路 === '/api/style') return 選風格(這, String(d.名 ?? '')) ? 送(res, 200, 'application/json', '{}') : 送(res, 400, 'text/plain', '沒有這種風格')
        if (路 === '/api/back') return 用回(這, d.版, d.格) ? 送(res, 200, 'application/json', '{}') : 送(res, 400, 'text/plain', '沒有這一版')
        const 話 = String(d.話 ?? '').trim().slice(0, 3000)
        if (!話) return 送(res, 400, 'text/plain', '沒有字')
        const 點 = Number.isInteger(d.格) && Array.isArray(d.點) && d.點.length === 2 && d.點.every(v => typeof v === 'number' && v >= 0 && v <= 100) ? d.點 : undefined // 在圖上點的位置：離左邊、離上面各百分之幾
        收意見(這, { 處: String(d.處 ?? '').slice(0, 20), 格: Number.isInteger(d.格) ? d.格 : undefined, 點, 跟誰比: String(d.跟誰比 ?? '').slice(0, 20), 原本: String(d.原本 ?? '').slice(0, 3000), 話, 從: '畫面' })
        return 送(res, 200, 'application/json', '{}')
      }
      if (req.method !== 'GET') return 送(res, 405, 'text/plain', '不行')
      if (路 === '/api/wait') {
        const 新 = (u.searchParams.get('work') ? [這] : 全部.map(x => x.名)).flatMap(n => { 上次聽[n] = Date.now(); return 意見(n).filter(x => !x.回覆).map(x => { 送到了.add(n + '/' + x.號); return { 作品: n, ...x } }) })
        return 送(res, 200, 'application/json', JSON.stringify(新))
      }
      const 圖夾 = 檔(家, '圖夾')
      const 版 = f => { const p = join(圖夾, basename(f ?? '')); return f && existsSync(p) ? Math.round(statSync(p).mtimeMs) : 0 } // 0 是還沒有圖
      const 格 = 哪 => 讀(檔(家, 哪 + '格')).map(x => ({ ...x, 版: 版(x.圖) }))
      // 每一格以前的版本。跟現在一樣的那一版不用列
      const 舊版 = () => {
        const v = 讀版(家), 現格 = 讀(檔(家, '你的格'))
        return {
          文字: v.文字.map(x => ({ 話: x.話, 字: 字(join(版夾(家), x.檔)) })), 文現: 文同(家, v.文字.at(-1)),
          格: Object.fromEntries(現格.map(g => { const 串 = v.格[g.號] ?? []; return [g.號, { 現: 格同(家, g, 串.at(-1)), 串: 串.map(x => ({ ...x, 圖: x.圖 && '版本/' + x.圖, 版: x.圖 && existsSync(join(版夾(家), x.圖)) ? 1 : 0 })) }] })),
        }
      }
      const 選單 = 封 => 封.圖?.length ? { 選: 封.選 ?? [], 結果: 封.結果 ?? '', 圖: 封.圖.map(x => ({ ...x, 版: 版(x.圖) })), 猜: 封.選?.length ? 封.猜 ?? [] : [], 有猜: !!封.猜?.length } : null, 封面 = 選單(讀(join(家, '封面.json'), '{}'))
      let 三選 = {}
      if (路 === '/api/img') { // 只給封面和格子寫到的
        const f = u.searchParams.get('f'), 舊圖 = Object.values(讀版(家).格).flat().map(x => x.圖).find(x => x && '版本/' + x === f)
        if (舊圖 && existsSync(join(版夾(家), 舊圖)) && 圖類[extname(舊圖).toLowerCase()]) return res.writeHead(200, { 'content-type': 圖類[extname(舊圖).toLowerCase()], 'cache-control': 'no-store' }).end(readFileSync(join(版夾(家), 舊圖)))
        if (![...封面?.圖 ?? [], ...Object.values(三選).flatMap(y => y.圖), ...['你的', 'AI 改的', '第一版'].flatMap(格)].some(x => x.圖 === f) || !版(f) || !圖類[extname(f).toLowerCase()]) return 送(res, 404, 'text/plain', '沒有這張圖')
        return res.writeHead(200, { 'content-type': 圖類[extname(f).toLowerCase()], 'cache-control': 'no-store' }).end(readFileSync(join(圖夾, basename(f))))
      }
      if (路 === '/api/work') return 送(res, 200, 'application/json', JSON.stringify({
        名: 這, 示範: !全部.find(x => x.名 === 這).時, 作品: 全部.map(({ 名 }) => ({ 名, 句: 意見(名).filter(x => x.從 !== '按鈕').length })),
        你的: 字(檔(家, '你的')), 'AI 改的': 字(檔(家, 'AI 改的')), 第一版: 字(檔(家, '第一版')),
        版本: 舊版(), 等你: 讀(join(家, '對稿.json'), '{}').等你 ?? '', 待改: 意見(這).filter(x => !x.回覆).map(x => ({ 號: x.號, 處: x.處, 格: x.格, 話: x.話, 文字稿: x.文字稿, 送到: 送到了.has(這 + '/' + x.號) })),
        照了: 讀(join(家, '照了.json')), 品牌: 讀(join(家, '對稿.json'), '{}').品牌 ?? '', 品牌們: 品牌們(), 風格: 讀(join(家, '對稿.json'), '{}').風格 ?? '',
        小結: 讀(join(家, '小結.json')), 封面, 三選, 格: { 你的: 格('你的'), 'AI 改的': 格('AI 改的'), 第一版: 格('第一版') },
        點們: 意見(這).filter(x => x.點).map(({ 號, 格, 版, 點, 話, 回覆 }) => ({ 號, 格, 版, 點, 話, 回覆 })),
        意見: 意見(這).slice(-1).map(x => ({ ...x, 送到: 送到了.has(這 + '/' + x.號) })), 在聽: Date.now() - (上次聽[這] ?? 0) < 6000,
      }))
      送(res, 404, 'text/plain', '沒有這一頁')
    } catch (e) { 送(res, 500, 'text/plain', '出錯：' + e.message) }
  })
  const 聽 = () => 開著.listen(埠, '127.0.0.1')
  開著.on('error', async e => {
    console.error(e.code === 'EADDRINUSE' ? `${埠} 這個埠有人在用。可能已經開著了，先開 ${網址}/ 看看；要換埠就設 SIDE_PORT。` : e.message); process.exit(1)
  }).on('listening', () => console.log(`對稿畫面：${網址}/`))
  聽()
} else { console.error('用法：node tool/server.mjs open | wait | note | reply | next'); process.exit(1) }
