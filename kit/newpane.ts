import assert from 'node:assert/strict'
let shared: number | null = null
const told: (number | null)[] = []
;(globalThis as any).window = { api: { ui: {
  getSharedTerminalZoom: () => shared,
  shareTerminalZoom: (size: number | null) => told.push(size)
} } }
const { zoomAllTerminals, zoomTerminalLeaf, getTerminalFontSizeOverride: get, clearTerminalFontSizeOverride: clear,
  inheritTerminalZoom: open, rememberTerminalZoom: use, registerZoomTargets } =
  await import('./source/src/renderer/src/components/terminal-pane/appearance/terminal-font-size-overrides')
const base = 16
type P = { leafId: string; visible: boolean; active?: boolean }
let screen: P[] = []
registerZoomTargets(() => screen.map(p => ({ tabId: 't-' + p.leafId, active: false, apply: () => {}, fit: () => {}, ...p })))
const state: any = { settings: { terminalFontSize: base }, tabsByWorktree: {}, terminalLayoutsByTabId: {} }
const zoom = (id: string, to: number) => {
  clear(id)
  for (let at = base; at !== to; ) at = zoomTerminalLeaf(id, to > at ? 'in' : 'out', base)
}

// Nothing was zoomed: a new pane follows the setting.
open('a', base); assert.equal(get('a'), undefined)

// Every pane was zoomed together: the next one matches, and so does one that covers the only pane.
screen = [{ leafId: 'a', visible: true, active: true }]
use('a'); zoomAllTerminals(state, 14)
open('b', base); assert.equal(get('b'), 14)
screen = [{ leafId: 'a', visible: false }]
open('c', base); assert.equal(get('c'), 14)

// Panes zoomed one by one: the size most of the screen has, not one enlarged pane's.
screen = ['a', 'b', 'c', 'd'].map(leafId => ({ leafId, visible: true, active: leafId === 'd' }))
for (const id of 'abc') zoom(id, 13)
zoom('d', 20); use('d')
open('e', base); assert.equal(get('e'), 13)

// An even split: the pane in use decides, also when the new pane already covers it.
screen = [{ leafId: 'a', visible: true }, { leafId: 'd', visible: true, active: true }]
open('f', base); assert.equal(get('f'), 20)
use('a'); screen = [{ leafId: 'a', visible: false }, { leafId: 'd', visible: true }]
open('g', base); assert.equal(get('g'), 13)

// A pane that was here before keeps its own size when it comes back.
clear('b'); open('b', base); assert.equal(get('b'), undefined)

// Panes behind other tabs do not count.
screen = [{ leafId: 'a', visible: true, active: true }, ...['x', 'y', 'z'].map(leafId => ({ leafId, visible: false }))]
for (const id of 'xyz') zoom(id, 30)
open('h', base); assert.equal(get('h'), 13)

// The pane in use was closed and nothing is left.
use('a'); clear('a'); screen = []
open('i', base); assert.equal(get('i'), 13)

// Back to 100%, whether by reset or by stepping back.
screen = [{ leafId: 'a', visible: true, active: true }]
zoomAllTerminals(state, null)
open('j', base); assert.equal(get('j'), undefined)
screen = ['k', 'l', 'm'].map(leafId => ({ leafId, visible: true, active: leafId === 'm' }))
zoomTerminalLeaf('k', 'in', base); zoomTerminalLeaf('k', 'out', base); zoom('m', 20)
open('n', base); assert.equal(get('n'), undefined)

// Other windows hear the size, and hear it again when this window comes back to the front.
screen = [{ leafId: 'a', visible: true, active: true }]
zoomAllTerminals(state, 12); assert.equal(told.at(-1), 12)
told.length = 0; use('a'); assert.deepEqual(told, [12])
zoomAllTerminals(state, null); assert.equal(told.at(-1), null)
console.log('PASS new pane size: together, one by one, covered, returning, closed, reset')

// A new window has no panes yet and takes the size of the window it came from. The web page has no such answer.
for (const [answer, want] of [['14', '14'], ['16', 'undefined'], ['null', 'undefined'], ['Promise.resolve(undefined)', 'undefined']]) {
  const fresh = Bun.spawnSync([process.execPath, '-e', `
    globalThis.window={api:{ui:{getSharedTerminalZoom:()=>${answer},shareTerminalZoom(){}}}}
    const m=await import('./source/src/renderer/src/components/terminal-pane/appearance/terminal-font-size-overrides')
    m.inheritTerminalZoom('w',16);console.log(String(m.getTerminalFontSizeOverride('w')))`])
  assert.equal(fresh.stdout.toString().trim(), want, answer + fresh.stderr.toString())
}
console.log('PASS new window size')
