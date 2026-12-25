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
 await js(`const s=window.__store.getState();const id=s.activeWorktreeId; const first=s.groupsByWorktree[id][0].id;
 function add(group,dir){const g=s.createEmptySplitGroup(id,group,dir);s.createTab(id,g);return g}
 const b=add(first,'right'),c=add(b,'right');for(const g of [first,b,c])add(g,'down');s.focusGroup(id,first)`)
 await until(async()=> (await states()).length===6,'six panes')
 await delay(750)
 const base=(await states())[0][0]
 const snap=()=>js(`const s=window.__store.getState(), id=s.activeWorktreeId;return s.groupsByWorktree[id].map(g=>g.activeTabId)`)
 const old=await snap()
 for(let i=0;i<6;i++){
   await js('const s=window.__store.getState(), id=s.activeWorktreeId;const g=s.groupsByWorktree[id]['+i+'];s.focusGroup(id,g.id);s.createTab(id,g.id,undefined,{drawLocally:true,activate:true})')
   await delay(180)
 }
 await delay(700)
 const added=await js('const s=window.__store.getState(), id=s.activeWorktreeId;return s.groupsByWorktree[id].map(g=>g.tabOrder.find(t=>!'+JSON.stringify(old)+'.includes(t)))')
 console.log('GROUPS',await js('const s=window.__store.getState();return s.groupsByWorktree[s.activeWorktreeId].map(g=>g.tabOrder.length)'), 'NEW',added.filter(Boolean).length,'ACTIVE',(await states()).length)
 assert.equal(added.filter(Boolean).length,6)
 const select=async ids=>{
   await js('const s=window.__store.getState();for(const id of '+JSON.stringify(ids)+')s.activateTab(id,{worktreeId:s.activeWorktreeId})')
   await until(async()=>JSON.stringify(await snap())===JSON.stringify(ids)&&(await states()).length===6,'select')
   await delay(350)
 }
 await select(added)
 const result=[]
 for (const [key,delta] of [['=',1],['=',2],['-',1],['0',0],['-',-1],['0',0]]){
   const front=await snap()
   const prior=await js('window.__f=document.activeElement;window.__switches=0;window.__watch=()=>window.__switches++;document.addEventListener("focusin",window.__watch);return window.__paneManagers.size')
   const start=performance.now()
   for(const type of ['keyDown','keyUp'])wc.sendInputEvent({type,keyCode:key,modifiers:['meta','alt']})
   await until(async()=>{const x=await states();const n=x.filter(a=>a[0]===base+delta).length;assert(n===0||n===6,'partial frame');return n===6},'front')
   const ms=Math.round(performance.now()-start)
   assert.deepEqual(await snap(),front)
   assert(await js('document.removeEventListener("focusin",window.__watch);return window.__f===document.activeElement&&window.__switches===0'),'focus')
   const behind=JSON.stringify(front)===JSON.stringify(old)?added:old
   await select(behind)
   const sizes=(await states()).map(r=>r[0])
   console.log("ZOOM",key,ms,prior,sizes)
   assert.deepEqual(sizes,Array(6).fill(base+delta))
   result.push({key,ms,front:6,behind:sizes,mounted:prior,focusUnchanged:true})
 }
 assert(!w.isVisible())
 console.log('TEST_PASS',JSON.stringify(result))
}
setTimeout(()=>app.exit(7),85000)
run().then(()=>app.quit(),e=>{console.error('TEST_FAIL',e);app.quit()})
