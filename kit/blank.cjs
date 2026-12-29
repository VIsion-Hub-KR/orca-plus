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
 const coords=async(i,col=-1)=>js(`
 const id=${JSON.stringify((await boxes())[i].id)}
 const s=window.__store.getState(),w=s.activeWorktreeId
 const active=s.groupsByWorktree[w].find(g=>g.id===id).activeTabId
 const tab=s.unifiedTabsByWorktree[w].find(t=>t.id===active)
 const t=window.__paneManagers.get(tab.entityId).getPanes()[0].terminal
 const r=t.element.querySelector('.xterm-screen').getBoundingClientRect()
 window.__checkTerm=t
 window.__measureGroup=id
 window.__measureWidth=document.querySelector('[data-orca-expand-leaf="'+id+'"]').getBoundingClientRect().width
 const col=${col}, row=Math.floor(t.rows/2)
 if(col>=0)await new Promise(resolve=>t.write('\\x1b['+(row+1)+';1Hhello world 한글 테스트',resolve))
 return {x:r.left+r.width*(col<0?0.5:(col+0.5)/t.cols),y:r.top+r.height*(row+0.5)/t.rows}
 `)
 const click=async(i,n,col=-1)=>{
   const b=await coords(i,col),x=Math.round(b.x),y=Math.round(b.y)
   mouse('mouseMove',x,y);await delay(40)
   for(let c=1;c<=n;c++){
     for(const type of ['mouseDown','mouseUp']){
       wc.sendInputEvent({type,x,y,button:'left',clickCount:c})
       await delay(23)
     }
   }
   await delay(460)
   const a=await widths()
   console.log('CHECK',i,n,col,a)
   return a
 }
 // Compare within the actual release event, before any timers or animation frames can run.
 await js(`
  window.__timings=[]
  const layout=()=>{const s=window.__store.getState();return s.layoutByWorktree[s.activeWorktreeId]}
  let prior
  window.addEventListener('pointerup',()=>{prior=layout()},true)
  window.addEventListener('mouseup',e=>{
    if(e.detail!==2&&e.detail!==3)return
    const sample={clicks:e.detail,sync:prior!==layout(),first:null}
    window.__timings.push(sample)
    if(!sample.sync)return
    const start=e.timeStamp
    const leaf=document.querySelector('[data-orca-expand-leaf="'+window.__measureGroup+'"]')
    const initial=window.__measureWidth
    const read=()=>{
      const elapsed=performance.now()-start
      if(Math.abs(leaf.getBoundingClientRect().width-initial)>0.5)sample.first=Math.round(elapsed*10)/10
      else if(elapsed<450)requestAnimationFrame(read)
    }
    requestAnimationFrame(read)
  },true)
 `)
 const measured=[]
 for(const i of [2,0,4]){
   for(const n of [2,3]){
     const initial=await boxes()
     const a=await click(i,n)
     near(a[i],before[i]*n,5)
     measured.push(a[i])
     const now=await boxes()
     assert.equal(await focused(),initial[i].id)
     if(i===0)near(now[0].x,initial[0].x,1)
     if(i===4)near(now[4].x+now[4].w,initial[4].x+initial[4].w,1)
     if(i===2)near(now[2].x+now[2].w/2,initial[2].x+initial[2].w/2,2)
     await click(i,n);await restored(before)
   }
 }
 await click(2,2)
 near((await click(2,3))[2],before[2]*3,5)
 await click(2,3);await restored(before)
 const timings=await js('return window.__timings')
 console.log('RELEASE',JSON.stringify(timings))
 assert.equal(timings.length,23)
 assert(timings.every(t=>t.sync),'late layout write')
 const starts=[0,1,6,7,12,13].map(i=>timings[i].first)
 assert(starts.every(n=>typeof n==='number'&&n>=0),'missing frame')
 await click(2,2,2);await restored(before)
 assert.equal((await js('return window.__checkTerm.getSelection()')).trim(),'hello')
 await click(2,3,2);await restored(before)
 assert((await js('return window.__checkTerm.getSelection()')).includes('hello world'))
 await click(2,2,13);await restored(before)
 await click(2,2,5);await restored(before)
 assert(!w.isVisible())
 console.log('TEST_PASS',JSON.stringify({before,measured,starts,immediate:timings.length,word:true,line:true,wide:true,space:true,edges:true,restore:true,switching:true}))
}
setTimeout(()=>app.exit(7),125000)
run().then(()=>app.quit(),e=>{console.error('TEST_FAIL',e);app.quit()})
