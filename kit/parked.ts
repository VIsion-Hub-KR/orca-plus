import assert from 'node:assert/strict'
import { zoomAllTerminals, getTerminalFontSizeOverride as get, claimPendingTerminalZoom as claim, registerZoomTargets } from './fixture/src/renderer/src/components/terminal-pane/appearance/terminal-font-size-overrides'
// The app tells its other windows the size.
;(globalThis as any).window={api:{ui:{}}}
const state={settings:{terminalFontSize:14},tabsByWorktree:{a:[{id:'live'},{id:'saved'}],b:[{id:'sleep'},{id:'first'}]},terminalLayoutsByTabId:{live:{root:{type:'leaf',leafId:'a'}},saved:{root:{type:'split',first:{type:'leaf',leafId:'b'},second:{type:'leaf',leafId:'c'}}}, sleep:{ptyIdsByLeafId:{d:'id'}}}}
const values=[]
const dispose=registerZoomTargets(()=>[{tabId:'live',leafId:'a',active:true,apply:n=>values.push(n),fit:()=>{}}])
for(const n of [15,16,15]){
 zoomAllTerminals(state,n)
 for(const id of 'abcd')assert.equal(get(id),n)
}
claim('first','e')
assert.equal(get('e'),15)
assert.equal(get('new'),undefined)
assert.deepEqual(values,[15,16,15])
dispose()
zoomAllTerminals(state,null)
for(const id of 'abcde')assert.equal(get(id),undefined)
zoomAllTerminals(state,13)
for(const id of 'abcd')assert.equal(get(id),13)
zoomAllTerminals(state,null)
claim('first','later')
assert.equal(get('later'),undefined)
console.log('PASS live, duplicate, parked split, background workspace, pending first activation, no managers, reset')
