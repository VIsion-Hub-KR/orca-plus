const {app,BrowserWindow}=require('electron'), assert=require('assert/strict')
const delay=ms=>new Promise(r=>setTimeout(r,ms))
async function until(fun,label){for(let i=0;i<160;i++){const r=await fun();if(r)return r;await delay(75)}throw new Error(label)}
async function run(){
 await app.whenReady()
 const w=await until(()=>BrowserWindow.getAllWindows().find(x=>x.webContents.getURL().includes('index.html')),'window')
 const wc=w.webContents
 const js=s=>wc.executeJavaScript('(async()=>{'+s+'})()')
 await until(()=>js('return window.__store?.getState().workspaceSessionReady'),'ready')
 assert(!w.isVisible())
 w.setSize(1920,1050)
 const repo=await js('const r=await window.api.repos.add({path:'+JSON.stringify(process.env.HOME+'/sample')+'});if(r.error)throw Error(r.error);return r.repo.id')
 await until(()=>js('const id='+JSON.stringify(repo)+'; const s=window.__store.getState();await s.fetchRepos({runtimeEnvironmentId:null});await s.fetchWorktrees(id);return window.__store.getState().worktreesByRepo[id]?.length'),'project')
 await js('const s=window.__store.getState();const id=s.worktreesByRepo['+JSON.stringify(repo)+'][0].id;s.setActiveWorktree(id);s.setSidebarOpen(false);s.setRightSidebarOpen(false);if(!window.__store.getState().tabsByWorktree[id]?.length)s.createTab(id)')
 const leaves=()=>js(`return [...document.querySelectorAll('[data-terminal-tab-id] [data-leaf-id]')].filter(l=>l.querySelector('.xterm-helper-textarea')&&l.offsetParent!==null&&l.clientWidth>0).map(l=>{const r=l.getBoundingClientRect();return [l.closest('[data-terminal-tab-id]').getAttribute('data-terminal-tab-id')+':'+l.getAttribute('data-leaf-id'),Math.round(r.left),Math.round(r.top)]}).sort((a,b)=>a[1]-b[1]||a[2]-b[2]).map(x=>x[0])`)
 await until(async()=> (await leaves()).length===1,'first terminal')
 await js(`const s=window.__store.getState();const id=s.activeWorktreeId;const first=s.groupsByWorktree[id][0].id;
 const add=(group)=>{const g=s.createEmptySplitGroup(id,group,'right');s.createTab(id,g);return g}
 const b=add(first);add(b);window.__cycleMiddle=b;s.focusGroup(id,first)`)
 const attached=n=>js(`const l=[...document.querySelectorAll('[data-terminal-tab-id] .pane[data-leaf-id]')].filter(l=>l.offsetParent!==null);return l.length===${n}&&l.every(x=>x.dataset.ptyId)`)
 await until(()=>attached(3),'three groups')
 await delay(600)
 // Split as the user does (Cmd+D); a pane made behind the app's back is swept away later.
 await js(`const s=window.__store.getState();const id=s.activeWorktreeId;s.focusGroup(id,window.__cycleMiddle);const g=s.groupsByWorktree[id].find(x=>x.id===window.__cycleMiddle);
 const tab=s.unifiedTabsByWorktree[id].find(t=>t.id===g.activeTabId);document.querySelector('[data-terminal-tab-id="'+tab.entityId+'"] .xterm-helper-textarea').focus()`)
 await delay(300)
 for(const type of ['keyDown','keyUp'])wc.sendInputEvent({type,keyCode:'d',modifiers:['meta']})
 const order=await until(async()=>{const l=await leaves();return l.length===4&&l},'split middle')
 await until(()=>attached(4),'split attached')
 await delay(600)
 assert.deepEqual(await leaves(),order)
 const focused=()=>js(`const e=document.activeElement;const l=e?.closest('[data-leaf-id]');const t=e?.closest('[data-terminal-tab-id]');return l&&t?t.getAttribute('data-terminal-tab-id')+':'+l.getAttribute('data-leaf-id'):null`)
 await js(`document.querySelector('[data-terminal-tab-id] [data-leaf-id="${order[0].split(':')[1]}"] .xterm-helper-textarea').focus()`)
 await until(async()=> (await focused())===order[0],'start focus')
 const press=(modifiers)=>{for(const type of ['keyDown','keyUp'])wc.sendInputEvent({type,keyCode:'Tab',modifiers})}
 const visits=[]
 const step=async(modifiers,expect)=>{press(modifiers);const got=await until(async()=>{const f=await focused();return f===expect&&f},'expect '+expect);visits.push(got)}
 for(let i=1;i<=4;i++)await step(['alt'],order[i%4])
 for(let i=3;i>=0;i--)await step(['alt','shift'],order[i])
 // A composing Korean IME must not swallow the chord.
 const raw=(extra)=>{const event={defaultPrevented:false,preventDefault(){this.defaultPrevented=true}};wc.emit('before-input-event',event,{type:'keyDown',code:'Tab',key:'Tab',meta:false,alt:true,control:false,shift:false,isComposing:true,...extra});return event.defaultPrevented}
 assert(raw({}))
 await until(async()=> (await focused())===order[1],'ime step')
 let negative=0
 for(const extra of [{alt:false},{meta:true},{control:true},{type:'keyUp'},{code:'KeyQ',key:'q'}]){assert.equal(raw(extra),false,JSON.stringify(extra));negative++}
 await delay(300)
 assert.equal(await focused(),order[1])
 const active=await js('const s=window.__store.getState();return s.activeGroupIdByWorktree[s.activeWorktreeId]===window.__cycleMiddle')
 assert(active)
 assert(!w.isVisible())
 console.log('TEST_PASS',JSON.stringify({panes:order.length,forward:4,backward:4,wrap:true,ime:true,negative,groupFollows:true}))
}
setTimeout(()=>app.exit(7),85000)
run().then(()=>app.quit(),e=>{console.error('TEST_FAIL',e);app.quit()})
