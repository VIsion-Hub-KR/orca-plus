const {app,BrowserWindow,ipcMain}=require('electron'), assert=require('assert/strict')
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
 wc.debugger.attach('1.3')
 await wc.debugger.sendCommand('Emulation.setFocusEmulationEnabled',{enabled:true})
 // Every request here is one finish sound; answer it without a real macOS banner.
 const rung=[]
 ipcMain.removeHandler('notifications:dispatch')
 ipcMain.handle('notifications:dispatch',(_e,request)=>{rung.push(request.paneKey);return {delivered:false,reason:'suppressed-focus'}})
 const repo=await js('const r=await window.api.repos.add({path:'+JSON.stringify(process.env.HOME+'/sample')+'});if(r.error)throw Error(r.error);return r.repo.id')
 await until(()=>js('const id='+JSON.stringify(repo)+'; const s=window.__store.getState();await s.fetchRepos({runtimeEnvironmentId:null});await s.fetchWorktrees(id);return window.__store.getState().worktreesByRepo[id]?.length'),'project')
 const worktreeId=await js('const s=window.__store.getState();const id=s.worktreesByRepo['+JSON.stringify(repo)+'][0].id;s.setActiveWorktree(id);s.setSidebarOpen(false);s.setRightSidebarOpen(false);if(!window.__store.getState().tabsByWorktree[id]?.length)s.createTab(id);return id')
 const leaves=()=>js(`return [...document.querySelectorAll('[data-terminal-tab-id] [data-leaf-id]')].filter(l=>l.querySelector('.xterm-helper-textarea')&&l.offsetParent!==null&&l.clientWidth>0).map(l=>{const r=l.getBoundingClientRect();return [l.closest('[data-terminal-tab-id]').getAttribute('data-terminal-tab-id')+':'+l.getAttribute('data-leaf-id'),Math.round(r.left),Math.round(r.top)]}).sort((a,b)=>a[1]-b[1]||a[2]-b[2]).map(x=>x[0])`)
 await until(async()=> (await leaves()).length===1,'first terminal')
 await js(`const s=window.__store.getState();const id=s.activeWorktreeId;const first=s.groupsByWorktree[id][0].id;
 const add=(group)=>{const g=s.createEmptySplitGroup(id,group,'right');s.createTab(id,g);return g}
 const b=add(first);add(b);window.__middle=b;s.focusGroup(id,first)`)
 const attached=n=>js(`const l=[...document.querySelectorAll('[data-terminal-tab-id] .pane[data-leaf-id]')].filter(l=>l.offsetParent!==null);return l.length===${n}&&l.every(x=>x.dataset.ptyId)`)
 await until(()=>attached(3),'three groups')
 await delay(600)
 // Split as the user does (Cmd+D); a pane made behind the app's back is swept away later.
 await js(`const s=window.__store.getState();const id=s.activeWorktreeId;s.focusGroup(id,window.__middle);const g=s.groupsByWorktree[id].find(x=>x.id===window.__middle);
 const tab=s.unifiedTabsByWorktree[id].find(t=>t.id===g.activeTabId);document.querySelector('[data-terminal-tab-id="'+tab.entityId+'"] .xterm-helper-textarea').focus()`)
 await delay(300)
 for(const type of ['keyDown','keyUp'])wc.sendInputEvent({type,keyCode:'d',modifiers:['meta']})
 const order=await until(async()=>{const l=await leaves();return l.length===4&&l},'split middle')
 await until(()=>attached(4),'split attached')
 await delay(600)
 assert.deepEqual(await leaves(),order)
 const leafOf=key=>`document.querySelector('[data-terminal-tab-id="${key.split(':')[0]}"] [data-leaf-id="${key.split(':')[1]}"]')`
 const inside=(key,label)=>until(()=>js(`return ${leafOf(key)}?.contains(document.activeElement)===true`),label)
 const glowing=()=>js(`return [...document.querySelectorAll('[data-terminal-tab-id] [data-leaf-id]')].filter(l=>getComputedStyle(l,'::after').boxShadow.includes('222, 173, 77')).map(l=>l.closest('[data-terminal-tab-id]').getAttribute('data-terminal-tab-id')+':'+l.getAttribute('data-leaf-id'))`)
 const goldTabs=()=>js(`return [...document.querySelectorAll('[data-tab-id]')].filter(t=>getComputedStyle(t).boxShadow.includes('222, 173, 77')).map(t=>t.dataset.tabId)`)
 const same=async(keys,label)=>{try{await until(async()=>JSON.stringify((await glowing()).sort())===JSON.stringify([...keys].sort()),label)}catch(e){throw Error(label+' '+JSON.stringify({want:keys,got:await glowing(),rung,rows:await js('return [...window.__store.getState().agentStatusByPaneKey.values()].map(r=>[r.paneKey,r.state])')}))}}
 const status=(paneKey,state)=>{const at=Date.now();wc.send('agentStatus:set',{state,prompt:'fixture',agentType:'claude',paneKey,tabId:paneKey.split(':')[0],worktreeId,connectionId:null,receivedAt:at,stateStartedAt:at,...(state==='done'?{turnEndedAt:at,turnEndDisposition:'identified'}:{})})}
 const finish=async(...keys)=>{for(const k of keys)status(k,'working');await delay(400);for(const k of keys)status(k,'done')}
 // The agent answered `age` ms ago and something still runs behind it.
 const held=(paneKey,age,extra)=>{const at=Date.now();wc.send('agentStatus:set',{state:'working',prompt:'fixture',agentType:'claude',paneKey,tabId:paneKey.split(':')[0],worktreeId,connectionId:null,receivedAt:at,stateStartedAt:at-age,mainAgent:{state:'done',outcome:'success',stateStartedAt:at-age},...extra})}
 const shell={workingMode:'monitoring',backgroundCommands:['sleep 900']}
 const blue=()=>js(`return [...document.querySelectorAll('[data-terminal-tab-id] [data-leaf-id]')].filter(l=>getComputedStyle(l,'::after').boxShadow.includes('74, 144, 226')).map(l=>l.closest('[data-terminal-tab-id]').getAttribute('data-terminal-tab-id')+':'+l.getAttribute('data-leaf-id'))`)
 const blueTabs=()=>js(`return [...document.querySelectorAll('[data-tab-id]')].filter(t=>getComputedStyle(t).boxShadow.includes('74, 144, 226')).map(t=>t.dataset.tabId)`)
 const sameBlue=async(keys,label)=>{try{await until(async()=>JSON.stringify((await blue()).sort())===JSON.stringify([...keys].sort()),label)}catch(e){throw Error(label+' '+JSON.stringify({want:keys,got:await blue()}))}}
 const press=(keyCode,modifiers=[])=>{for(const type of ['keyDown','keyUp'])wc.sendInputEvent({type,keyCode,modifiers})}
 const click=async key=>{const [x,y]=await js(`const r=${leafOf(key)}.getBoundingClientRect();return [Math.round(r.left+r.width/2),Math.round(r.top+r.height/2)]`);for(const type of ['mouseDown','mouseUp'])wc.sendInputEvent({type,x,y,button:'left',clickCount:1})}

 await click(order[0]);await inside(order[0],'start in the first pane')
 assert.deepEqual(await glowing(),[])
 await finish(order[1],order[3])
 await same([order[1],order[3]],'two finished panes glow')
 assert.deepEqual([...new Set(rung)].sort(),[order[1],order[3]].sort())
 assert.deepEqual((await goldTabs()).sort(),[order[1],order[3]].map(k=>k.split(':')[0]).sort())
 await delay(2000)
 await same([order[1],order[3]],'panes on screen keep glowing')
 require('fs').writeFileSync(process.env.HOME+'/../finished.png',(await wc.capturePage()).toPNG())
 // Passing through with Option+Tab is not a visit.
 press('Tab',['alt']);await delay(250);press('Tab',['alt']);await delay(250)
 await inside(order[2],'passed through')
 await delay(1800)
 await same([order[1],order[3]],'pass through keeps the glow')
 await click(order[3])
 await same([order[1]],'click puts out only its pane')
 press('Tab',['alt','shift']);await inside(order[2],'back one');press('Tab',['alt','shift']);await inside(order[1],'back two')
 await same([],'staying puts it out')
 // The pane already in use glows too, until typing.
 await finish(order[1])
 await same([order[1]],'focused pane glows')
 press('a')
 await same([],'typing puts it out')
 await finish(order[0])
 await same([order[0]],'glows again')
 status(order[0],'working')
 await same([],'new work puts it out')
 assert.deepEqual(await goldTabs(),[])
 // Blue: background work still running 5 minutes after the answer.
 const min5=300000
 held(order[0],0,shell)
 held(order[1],min5+1000,{workingMode:'monitoring'})
 await delay(2500)
 assert.deepEqual(await blue(),[],'just answered, or only a scheduled wake-up')
 held(order[0],min5+1000,shell)
 await sameBlue([order[0]],'long shell is blue')
 assert.deepEqual(await blueTabs(),[order[0].split(':')[0]])
 held(order[2],min5+1000,{subagents:[{id:'a',state:'working',startedAt:Date.now()-min5}]})
 await sameBlue([order[0],order[2]],'long subagent is blue')
 held(order[3],min5-4000,shell)
 await delay(1500)
 assert(!(await blue()).includes(order[3]),'not blue before 5 minutes')
 await sameBlue([order[0],order[2],order[3]],'turns blue at 5 minutes')
 await click(order[0]);press('a');await delay(1500)
 await sameBlue([order[0],order[2],order[3]],'visiting keeps blue')
 for(const k of [order[0],order[2],order[3]])status(k,'done')
 await sameBlue([],'ends with the work')
 assert.deepEqual(await blueTabs(),[])
 // An unvisited gold waits under the blue.
 await click(order[0])
 await finish(order[3]);await until(async()=>(await glowing()).includes(order[3]),'gold first')
 held(order[3],min5+1000,shell)
 await sameBlue([order[3]],'blue replaces gold')
 assert(!(await glowing()).includes(order[3]))
 await finish(order[1]);await until(async()=>(await glowing()).includes(order[1]),'gold beside blue')
 require('fs').writeFileSync(process.env.HOME+'/../background.png',(await wc.capturePage()).toPNG())
 status(order[3],'done')
 await sameBlue([],'blue ends')
 await until(async()=>(await glowing()).includes(order[3]),'gold returns')
 assert(!w.isVisible())
 console.log('TEST_PASS',JSON.stringify({panes:order.length,glow:2,stays:true,passThrough:true,click:true,dwell:true,typing:true,newWork:true,tabs:true,background:true,threshold:true,scheduled:true,goldReturns:true,rung:rung.length}))
}
setTimeout(()=>app.exit(7),85000)
run().then(()=>app.quit(),e=>{console.error('TEST_FAIL',e);app.quit()})
