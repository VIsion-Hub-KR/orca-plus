// The keys main takes on each system, and that Windows' own chords stay free.
import { terminalShortcutChord as chord } from './source/src/main/window/terminal-shortcut-chord'
import { keybindingMatchesAction } from './source/src/shared/keybindings/matching'
const key = (text: string) => {
  const parts = text.split('+')
  return { code: parts.pop()!, alt: parts.includes('alt'), control: parts.includes('ctrl'), meta: parts.includes('cmd'), shift: parts.includes('shift') }
}
const show = (text: string, platform: NodeJS.Platform) => {
  const c = chord(key(text), platform)
  return c ? Object.values(c).join(' ') : 'none'
}
const expected: Record<string, Record<string, string>> = {
  darwin: {
    'alt+Tab': 'cycle-panes 1', 'alt+shift+Tab': 'cycle-panes -1', 'alt+KeyG': 'jump-to-question -1', 'alt+KeyB': 'jump-to-question 1',
    'cmd+alt+KeyI': 'equalize-groups KeyI', 'cmd+alt+KeyO': 'equalize-groups KeyO', 'cmd+alt+Equal': 'zoom-all in', 'cmd+alt+shift+Equal': 'zoom-all in',
    'cmd+alt+Minus': 'zoom-all out', 'cmd+alt+Digit0': 'zoom-all reset', 'alt+Backquote': 'none', 'alt+Equal': 'none', 'alt+Minus': 'none',
    'cmd+Tab': 'none', 'ctrl+alt+Tab': 'none', 'alt+shift+KeyG': 'none', 'cmd+alt+shift+KeyI': 'none', 'cmd+alt+KeyG': 'none', KeyG: 'none', 'cmd+alt+Tab': 'none'
  },
  win32: {
    'alt+Backquote': 'cycle-panes 1', 'alt+shift+Backquote': 'cycle-panes -1', 'alt+KeyG': 'jump-to-question -1', 'alt+KeyB': 'jump-to-question 1',
    'ctrl+alt+KeyI': 'equalize-groups KeyI', 'ctrl+alt+KeyO': 'equalize-groups KeyO', 'ctrl+alt+Equal': 'zoom-all in', 'ctrl+alt+shift+Equal': 'zoom-all in',
    'ctrl+alt+Minus': 'zoom-all out', 'ctrl+alt+Digit0': 'zoom-all reset', 'ctrl+alt+ArrowRight': 'none', 'ctrl+alt+ArrowLeft': 'none', 'alt+Tab': 'none', 'alt+shift+Tab': 'none', 'alt+Equal': 'none', 'alt+Minus': 'none', 'alt+Digit0': 'none',
    'ctrl+Equal': 'none', 'alt+Digit1': 'none', 'alt+F4': 'none', 'cmd+alt+KeyG': 'none', 'ctrl+alt+KeyG': 'none', KeyB: 'none'
  },
  linux: { 'alt+KeyG': 'none', 'alt+Tab': 'none', 'ctrl+alt+KeyI': 'none' }
}
let bad = 0
for (const [platform, keys] of Object.entries(expected)) {
  for (const [text, want] of Object.entries(keys)) {
    const got = show(text, platform as NodeJS.Platform)
    if (got !== want) { bad += 1; console.log('KEYS_FAIL', platform, text, 'want', want, 'got', got) }
  }
}
for (const [code, id] of [['KeyI', 'tab.equalizeGroupWidths'], ['KeyO', 'tab.equalizeGroupHeights']] as const) {
  if (!keybindingMatchesAction(id, { code, key: code === 'KeyI' ? 'i' : 'o', ctrlKey: true, altKey: true }, 'win32', undefined)) { bad += 1; console.log('KEYS_FAIL win32 default', id) }
}
if (bad) process.exit(1)
console.log('KEYS_PASS', Object.values(expected).reduce((n, k) => n + Object.keys(k).length, 0) + 2)
