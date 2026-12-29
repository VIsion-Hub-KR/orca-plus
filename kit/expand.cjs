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
 await js(`const s=window.__store.getState(), id=s.activeWorktreeId
 let g=s.groupsByWorktree[id][0].id
 for(let i=1;i<5;i++){g=s.createEmptySplitGroup(id,g,'right');s.createTab(id,g)}`)
 await until(async()=> (await states()).length===5,'five terminals')
 await delay(650)
 const equalize=()=>{for(const type of ['keyDown','keyUp'])wc.sendInputEvent({type,keyCode:'I',modifiers:['meta','alt']})}
 const boxes=()=>js(`return Array.from(document.querySelectorAll('[data-orca-expand-leaf]')).filter(e=>e.offsetWidth>0).map(e=>{const r=e.getBoundingClientRect();return {x:r.x,w:r.width,y:r.y+r.height/2,id:e.dataset.orcaExpandLeaf}}).sort((a,b)=>a.x-b.x)`)
 const widths=async()=> (await boxes()).map(x=>Math.round(x.w))
 const focused=()=>js('const s=window.__store.getState();return s.activeGroupIdByWorktree[s.activeWorktreeId]')
 const equal=async()=>{equalize();await until(async()=>{const a=await widths();return a.length===5&&Math.max(...a)-Math.min(...a)<=3},'equalize');await delay(300)}
 await equal()
 const before=await widths()
 const mouse=(type,x,y,held=false)=>wc.sendInputEvent({type,x:Math.round(x),y:Math.round(y),button:'left',clickCount:1,modifiers:held?['leftButtonDown']:[]})
 const hit=async(x,y,delta=0)=>{
   mouse('mouseMove',x,y);await delay(40)
   mouse('mouseDown',x,y,true);await delay(25)
   if(delta){mouse('mouseMove',x+delta,y,true);await delay(45)}
   mouse('mouseUp',x+delta,y);await delay(460)
 }
 const select=async i=>{
   const b=(await boxes())[i]
   await hit(b.x+b.w/2,b.y)
   assert.equal(await focused(),b.id)
 }
 const seam=async(i,delta=0)=>{
   const b=(await boxes())[i]
   await hit(Math.ceil(b.x+b.w)+1,b.y,delta)
 }
 const near=(a,b,d=4)=>assert(Math.abs(a-b)<=d,a+' vs '+b)
 const restored=async expected=>(await widths()).forEach((x,i)=>near(x,expected[i]))
 const doubled=async i=>{const a=await widths();console.log('expanded',i,a);near(a[i],2*before[i]);return a}
 await select(2)
 const focus=await focused()
 const originalTerm=await js('return document.activeElement?.closest("[data-terminal-tab-id]")?.dataset.terminalTabId')
 assert(originalTerm)
 await seam(0)
 await restored(before)
 await seam(1,1)
 const after=await doubled(2)
 assert(after[0]<before[0]&&after[1]<before[1]&&after[3]<before[3]&&after[4]<before[4])
 assert.equal(await focused(),focus)
 assert.equal(await js('return document.activeElement?.closest("[data-terminal-tab-id]")?.dataset.terminalTabId'),originalTerm)
 await seam(2)
 await restored(before)
 await seam(2)
 await doubled(2)
 await select(0);await seam(0);await doubled(0)
 await select(4);await seam(3);await doubled(4)
 await seam(3);await restored(before)
 await select(2)
 await seam(2,63)
 const dragged=await widths()
 near(dragged[2],before[2]+63)
 await seam(1)
 near((await widths())[2],dragged[2]*2)
 await seam(2);await restored(dragged)
 await seam(2);await equal();await restored(before)
 await seam(1);await doubled(2)
 await equal()
 assert(!w.isVisible())
 assert.equal((await states()).length,5)
 console.log('TEST_PASS',JSON.stringify({before,after,dragged,restore:true,switching:true,focus:true,edges:true,drag:true,equalize:true,unrelated:true}))
}
setTimeout(()=>app.exit(7),95000)
run().then(()=>app.quit(),e=>{console.error('TEST_FAIL',e);app.quit()})
