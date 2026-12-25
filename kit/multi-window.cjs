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
 const states=()=>js('const s=window.__store.getState();const id=s.activeWorktreeId;return (s.groupsByWorktree[id]??[]).flatMap(g=>window.__paneManagers?.get(s.unifiedTabsByWorktree[id].find(t=>t.id===g.activeTabId)?.entityId)?.getPanes()??[]).filter(p=>p.container.checkVisibility({visibilityProperty:true})&&p.container.clientWidth>0).map(p=>[p.terminal.options.fontSize,p.terminal.cols,p.container.clientWidth,p.container.clientHeight])')
 await until(async()=> (await states()).length===1,'first terminal')
 await js('const s=window.__store.getState(); s.createTab(s.activeWorktreeId,undefined,undefined,{activate:true,drawLocally:true})')
 await delay(850)
 const claim=()=>js(`const s=window.__store.getState(),id=s.activeWorktreeId;const t=s.unifiedTabsByWorktree[id].find(t=>t.entityId===s.activeTabId);const r=await window.api.runtime.call({method:'window.claim',params:{item:{kind:'tab',hostId:'local',workspaceKey:id,tabId:t.id},target:'new-window',cause:'user',select:true}});return [r.result?.ok,r.result?.code]`)
 // Orca gives a new window 10s to get ready; on a busy Mac it closes that window and says target_failed.
 let moved
 for(let i=0;i<3;i++){moved=await claim();console.log('CLAIM',moved);if(moved[1]!=='target_failed')break}
 assert(moved[0])
 const second=await until(()=>BrowserWindow.getAllWindows().find(x=>x!==w&&x.webContents.getURL().includes('index.html')),'new window')
 assert(!second.isVisible()&&!w.isVisible())
 const read=async win=>win.webContents.executeJavaScript('Array.from(window.__paneManagers?.values()??[]).flatMap(m=>m.getPanes()).map(p=>p.terminal.options.fontSize)')
 const sizes=()=>Promise.all([read(w),read(second)])
 await until(async()=> (await sizes()).every(a=>a.length===1&&a[0]===14),'both ready')
 const changes=[]
 for(const [from,key,n] of [[w,'=',15],[second,'=',16],[w,'-',15],[second,'0',14],[w,'-',13],[w,'0',14]]){
  for(const type of ['keyDown','keyUp'])from.webContents.sendInputEvent({type,keyCode:key,modifiers:['meta','alt']})
  await until(async()=> (await sizes()).every(a=>a.length===1&&a[0]===n),'both zoom')
  await delay(90)
  const actual=await sizes()
  assert.deepEqual(actual,[[n],[n]])
  assert(!second.isVisible()&&!w.isVisible())
  changes.push({sender:from===w?'main':'tab',actual})
 }
 console.log('TEST_PASS',JSON.stringify(changes))
}
setTimeout(()=>app.exit(7),55000)
run().then(()=>app.quit(),e=>{console.error('TEST_FAIL',e);app.quit()})
