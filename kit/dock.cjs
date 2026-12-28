const {app,BrowserWindow,screen}=require('electron'), assert=require('assert/strict')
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
 const bounds={x:0,y:0,width:1000,height:800}
 let point={x:500,y:780}
 app.isActive=()=>true
 screen.getCursorScreenPoint=()=>point
 screen.getDisplayNearestPoint=()=>({bounds,workArea:{x:0,y:25,width:1000,height:705}})
 const click=()=>app.emit('activate',{},true)
 const tabs=win=>js(win,'const s=window.__store.getState();return (s.unifiedTabsByWorktree[s.activeWorktreeId]??[]).map(t=>t.entityId)')
 const shown=win=>js(win,`return [...document.querySelectorAll('[data-terminal-tab-id] .pane[data-leaf-id]')].filter(l=>l.offsetParent!==null&&l.dataset.ptyId).map(l=>l.closest('[data-terminal-tab-id]').getAttribute('data-terminal-tab-id'))`)
 const settled=async n=>{await delay(1500);assert.equal(windows().length,n)}
 // No workspace yet: nothing to open, and the app says so.
 click()
 await until(()=>js(w,`return document.querySelector('[data-sonner-toast]')!==null`),'says why')
 assert.equal(windows().length,1)
 const repo=await js(w,'const r=await window.api.repos.add({path:'+JSON.stringify(process.env.HOME+'/sample')+'});if(r.error)throw Error(r.error);return r.repo.id')
 await until(()=>js(w,'const id='+JSON.stringify(repo)+'; const s=window.__store.getState();await s.fetchRepos({runtimeEnvironmentId:null});await s.fetchWorktrees(id);return window.__store.getState().worktreesByRepo[id]?.length'),'project')
 await js(w,'const s=window.__store.getState();const id=s.worktreesByRepo['+JSON.stringify(repo)+'][0].id;s.setActiveWorktree(id);s.setSidebarOpen(false);s.setRightSidebarOpen(false);if(!window.__store.getState().tabsByWorktree[id]?.length)s.createTab(id)')
 const first=await until(async()=>{const s=await shown(w);return s.length===1&&s[0]},'first terminal')
 // Orca gives a new window 10s; a busy Mac can miss that, and then the app takes the tab away again.
 const open=async(act,label)=>{
  const before=windows()
  for(let i=0;i<3;i++){
   act()
   for(let k=0;k<200;k++){
    const win=windows().find(x=>!before.includes(x))
    if(win&&(await shown(win).catch(()=>[])).length===1)return win
    await delay(75)
   }
   console.log('RETRY',label,i)
  }
  throw new Error(label)
 }
 const second=await open(click,'second window')
 const [mine]=await shown(second)
 assert.notEqual(mine,first)
 assert.deepEqual(await shown(w),[first])
 assert.deepEqual(await tabs(second),[mine])
 // The new terminal really runs commands.
 const text=()=>js(second,`return [...window.__paneManagers.values()].flatMap(m=>m.getPanes()).map(p=>{const b=p.terminal.buffer.active;return Array.from({length:b.length},(_,i)=>b.getLine(i)?.translateToString(true)).join('\\n')}).join('\\n')`)
 await until(async()=>(await text()).trim().length>0,'prompt')
 await js(second,`window.__paneManagers.values().next().value.getPanes()[0].terminal.input('echo $((6*7))dock\\r')`)
 await until(async()=>/^42dock/m.test(await text()),'command runs')
 // A click that brings Orca back, `orca open`, and minimized windows open nothing.
 app.emit('did-become-active',{});click();await settled(2)
 point={x:500,y:400};click();await settled(2)
 point={x:500,y:780};app.emit('activate',{},false);await settled(2)
 // From the new window as well, and again right after.
 const third=await open(()=>second.webContents.send('ui:openTerminalInNewWindow'),'third window')
 assert.deepEqual(await shown(second),[mine])
 const [other]=await shown(third)
 const fourth=await open(click,'fourth window')
 assert.equal(windows().length,4)
 assert.deepEqual(await shown(w),[first])
 assert(windows().every(x=>!x.isVisible()))
 // Closing a window hands its terminal back to the workspace's window.
 third.close()
 await until(()=>third.isDestroyed(),'closed')
 await until(async()=>(await tabs(w)).includes(other),'tab comes back')
 assert.equal(windows().length,3)
 console.log('TEST_PASS',JSON.stringify({windows:4,keepsFront:true,runs:true,returning:true,elsewhere:true,minimized:true,noWorkspace:true,fromNew:true,closing:true,mainTabs:(await tabs(w)).length,fourth:!fourth.isDestroyed()}))
}
setTimeout(()=>app.exit(7),85000)
run().then(()=>app.quit(),e=>{console.error('TEST_FAIL',e);app.quit()})
