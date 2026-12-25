// A question that an agent cut again for a narrowed pane is read without the old text beyond the pane's edge.
import { Terminal } from './source/node_modules/@xterm/headless'
import { readScreen } from './source/src/renderer/src/attention/pane-question-screen'
import { readScrollback } from './source/src/renderer/src/attention/pane-question-scrollback'
const terminal = new Terminal({ cols: 62, rows: 10, allowProposedApi: true, windowsPty: { backend: 'conpty', buildNumber: 19045 } })
const write = (text: string) => new Promise<void>((done) => terminal.write(text, done))
const band = (text: string, bold: string) => `\x1b[H\x1b[48;2;40;40;40m${bold}› \x1b[22m${text}\x1b[K\x1b[0m`
let bad = 0
const check = (name: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) { bad += 1; console.log('NARROW_FAIL', name, JSON.stringify(got)) }
}
await write(`\x1b[?1049h${band('이번에는 크리스마스에 어울리는 인사말 40개를 한 줄에 …', '\x1b[2m')}`)
terminal.resize(28, 10)
await write(band('이번에는 크리스마스에 어…', '\x1b[2m'))
check('codex', readScreen(terminal as never).blocks.map(({ texts }) => texts), [['이번에는 크리스마스에 어…']])
terminal.resize(62, 10)
await write('\x1b[?1049l\x1b[2J\x1b[H\x1b[1;34m> 첫째 둘째 셋째 넷째 다섯째 여섯째 일곱째 여덟째\x1b[0m')
terminal.resize(28, 10)
await write('\x1b[H\x1b[1;34m> 첫째 둘째 셋째\x1b[K\x1b[0m')
check('antigravity', readScrollback(terminal as never, 'antigravity').blocks.map(({ whole }) => whole), ['첫째 둘째 셋째'])
// Claude Code without its full screen: cut again on the screen, and found above the view.
const ask = (text: string) => `\x1b[48;2;240;240;240m❯ ${text}\x1b[K\x1b[0m`
const box = `${'─'.repeat(28)}\r\n❯\xa0\r\n${'─'.repeat(28)}`
terminal.resize(62, 10)
await write(`\x1b[3J\x1b[2J\x1b[H${ask('하나 둘 셋 넷 다섯 여섯 일곱 여덟 아홉 열')}`)
terminal.resize(28, 10)
await write(`\x1b[H\x1b[2J${ask('하나 둘 셋 넷')}\r\n\r\n답\r\n${box}`)
check('claude', readScrollback(terminal as never, 'claude').blocks.map(({ texts }) => texts), [['하나 둘 셋 넷']])
await write(`\x1b[H\x1b[2J${ask('하나 둘 셋 넷')}\r\n${'답\r\n'.repeat(20)}${box}`)
check('claude above', readScrollback(terminal as never, 'claude'), { blocks: [], composer: true, last: '하나 둘 셋 넷' })
if (bad) process.exit(1)
console.log('NARROW_PASS')
