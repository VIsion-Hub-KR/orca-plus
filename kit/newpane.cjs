const {app,BrowserWindow}=require('electron'), assert=require('assert/strict'), fs=require('fs')
const delay=ms=>new Promise(r=>setTimeout(r,ms))
async function until(fun,label){for(let i=0;i<160;i++){const r=await fun();if(r)return r;await delay(75)}throw new Error(label)}
const windows=()=>BrowserWindow.getAllWindows().filter(x=>!x.isDestroyed()&&x.webContents.getURL().includes('index.html'))
async function run(){
 await app.whenReady()
 const w=await until(()=>windows()[0],'window')
 const js=(win,s)=>win.webContents.executeJavaScript('(async()=>{'+s+'})()')
 await until(()=>js(w,'return window.__store?.getState().workspaceSessionReady'),'ready')
 assert(!w.isVisible())
 w.setSize(1920,1050)
 const repo=await js(w,'const r=await window.api.repos.add({path:'+JSON.stringify(process.env.HOME+'/sample')+'});if(r.error)throw Error(r.error);return r.repo.id')
 await until(()=>js(w,'const id='+JSON.stringify(repo)+'; const s=window.__store.getState();await s.fetchRepos({runtimeEnvironmentId:null});await s.fetchWorktrees(id);return window.__store.getState().worktreesByRepo[id]?.length'),'project')
 await js(w,'const s=window.__store.getState();const id=s.worktreesByRepo['+JSON.stringify(repo)+'][0].id;s.setActiveWorktree(id);s.setSidebarOpen(false);s.setRightSidebarOpen(false);if(!window.__store.getState().tabsByWorktree[id]?.length)s.createTab(id)')
 // Every pane on screen: [tab, font size, text]
 const shown=win=>js(win,`return [...window.__paneManagers??[]].flatMap(([tab,m])=>m.getPanes().map(p=>[tab,p])).filter(([,p])=>p.container.checkVisibility({visibilityProperty:true})&&p.container.clientWidth>0).map(([tab,p])=>{const b=p.terminal.buffer.active;return {tab,size:p.terminal.options.fontSize,text:Array.from({length:b.length},(_,i)=>b.getLine(i)?.translateToString(true)).join('\\n')}})`)
 const one=async(win,tab)=>until(async()=>(await shown(win)).find(p=>p.tab===tab),'pane '+tab)
 const key=async(win,k,mods)=>{for(const type of ['keyDown','keyUp'])win.webContents.sendInputEvent({type,keyCode:k,modifiers:mods});await delay(120)}
 const sizes=async win=>(await shown(win)).map(p=>p.size)
 const [first]=await until(async()=>{const s=await shown(w);return s.length===1&&s},'first terminal')
 const base=first.size
 // An agent opens as the + menu opens it: a new tab whose first command starts the agent.
 const agent=(name,beside)=>js(w,`const s=window.__store.getState(),id=s.activeWorktreeId;
  const g=${beside?`s.createEmptySplitGroup(id,s.groupsByWorktree[id].at(-1).id,'right')`:'s.activeGroupIdByWorktree?.[id]??s.groupsByWorktree[id][0].id'};
  const command=${JSON.stringify(`printf '%s-%s\\n' ${name} $((6*7))`)};
  const t=s.createTab(id,g,undefined,{launchAgent:${JSON.stringify(name)},pendingStartup:{command}});return t.id`)
 const started=async(tab,name,want,label)=>{
  await until(async()=>(await shown(w)).find(p=>p.tab===tab)?.text.includes(name+'-42'),label+' starts')
  assert.equal((await one(w,tab)).size,want,label)
 }
 // 1. All panes shrunk together, then each of the three agents opened beside them.
 for(let i=0;i<2;i++)await key(w,'-',['meta','alt'])
 await until(async()=>(await sizes(w)).every(n=>n===base-2),'shrunk')
 const names=['claude','codex','antigravity'],tabs=[]
 for(const name of names){const tab=await agent(name,true);tabs.push(tab);await started(tab,name,base-2,name)}
 await delay(500)
 assert.deepEqual(await sizes(w),Array(4).fill(base-2),'four equal panes')
 // 2. A tab that covers the pane in use, and a pane split off inside a tab.
 const cover=await agent('claude',false)
 await started(cover,'claude',base-2,'covering tab')
 await js(w,`const m=window.__paneManagers.get(${JSON.stringify(cover)});m.splitPane(m.getActivePane().id,'vertical')`)
 await until(async()=>(await shown(w)).filter(p=>p.tab===cover).length===2,'split pane')
 assert.deepEqual((await shown(w)).filter(p=>p.tab===cover).map(p=>p.size),[base-2,base-2],'split pane size')
 // 3. A new window of its own.
 let win
 for(let i=0;i<3&&!win;i++){
  const before=windows();w.webContents.send('ui:openTerminalInNewWindow')
  for(let k=0;k<200&&!win;k++){win=windows().find(x=>!before.includes(x));if(win&&(await shown(win).catch(()=>[])).length!==1)win=undefined;await delay(75)}
 }
 assert(win,'new window')
 assert.deepEqual(await sizes(win),[base-2],'new window size')
 // 4. One pane enlarged by itself does not decide for the rest, and keeps its own size.
 const big=tabs[0]
 await js(w,`const s=window.__store.getState(),id=s.activeWorktreeId;s.focusGroup(id,s.groupsByWorktree[id].find(g=>g.tabOrder.some(t=>s.unifiedTabsByWorktree[id].find(u=>u.id===t)?.entityId===${JSON.stringify(big)})).id)`)
 for(let i=1;i<=5;i++){
  await js(w,`window.__paneManagers.get(${JSON.stringify(big)}).getActivePane().terminal.focus()`)
  w.webContents.send('terminal:zoom','in')
  await until(async()=>(await one(w,big)).size===base-2+i,'one pane enlarged '+i)
 }
 const next=await agent('codex',true)
 await started(next,'codex',base-2,'most panes decide')
 assert.equal((await one(w,big)).size,base+3)
 // 5. Back to 100%.
 await key(w,'0',['meta','alt'])
 await until(async()=>(await sizes(w)).every(n=>n===base),'reset')
 const last=await agent('antigravity',true)
 await started(last,'antigravity',base,'after reset')
 assert(windows().every(x=>!x.isVisible()))
 console.log('TEST_PASS',JSON.stringify({base,agents:names.length,small:base-2,covering:true,split:true,window:true,majority:true,reset:true}))
}
setTimeout(()=>app.exit(7),85000)
run().then(()=>app.quit(),e=>{console.error('TEST_FAIL',e);app.quit()})
