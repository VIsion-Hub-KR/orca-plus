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
 const glowing=()=>js(`return [...document.querySelectorAll('[data-terminal-tab-id] [data-leaf-id]')].filter(l=>getComputedStyle(l,'::after').boxShadow.includes('124, 180, 240')).map(l=>l.closest('[data-terminal-tab-id]').getAttribute('data-terminal-tab-id')+':'+l.getAttribute('data-leaf-id'))`)
 const blueTabs=()=>js(`return [...document.querySelectorAll('[data-tab-id]')].filter(t=>getComputedStyle(t).boxShadow.includes('124, 180, 240')).map(t=>t.dataset.tabId)`)
 const same=async(keys,label)=>{try{await until(async()=>JSON.stringify((await glowing()).sort())===JSON.stringify([...keys].sort()),label)}catch(e){throw Error(label+' '+JSON.stringify({want:keys,got:await glowing(),rung,rows:await js('return [...window.__store.getState().agentStatusByPaneKey.values()].map(r=>[r.paneKey,r.state])')}))}}
 const status=(paneKey,state)=>{const at=Date.now();wc.send('agentStatus:set',{state,prompt:'fixture',agentType:'claude',paneKey,tabId:paneKey.split(':')[0],worktreeId,connectionId:null,receivedAt:at,stateStartedAt:at,...(state==='done'?{turnEndedAt:at,turnEndDisposition:'identified'}:{})})}
 const finish=async(...keys)=>{for(const k of keys)status(k,'working');await delay(400);for(const k of keys)status(k,'done')}
 // The agent answered `age` ms ago and something still runs behind it.
 const held=(paneKey,age,extra)=>{const at=Date.now();wc.send('agentStatus:set',{state:'working',prompt:'fixture',agentType:'claude',paneKey,tabId:paneKey.split(':')[0],worktreeId,connectionId:null,receivedAt:at,stateStartedAt:at-age,mainAgent:{state:'done',outcome:'success',stateStartedAt:at-age},...extra})}
 const shell={workingMode:'monitoring',backgroundCommands:['sleep 900']}
 const busy=()=>({mainAgent:{state:'working',stateStartedAt:Date.now()}})
 const lit=async(key,label)=>{await until(async()=>(await glowing()).includes(key),label)}
 const dark=async(key,label)=>{await until(async()=>!(await glowing()).includes(key),label)}
 const gold=()=>js(`return [...document.querySelectorAll('[data-terminal-tab-id] [data-leaf-id]')].filter(l=>getComputedStyle(l,'::after').boxShadow.includes('222, 173, 77')).map(l=>l.closest('[data-terminal-tab-id]').getAttribute('data-terminal-tab-id')+':'+l.getAttribute('data-leaf-id'))`)
 const goldTabs=()=>js(`return [...document.querySelectorAll('[data-tab-id]')].filter(t=>getComputedStyle(t).boxShadow.includes('222, 173, 77')).map(t=>t.dataset.tabId)`)
 const sameGold=async(keys,label)=>{try{await until(async()=>JSON.stringify((await gold()).sort())===JSON.stringify([...keys].sort()),label)}catch(e){throw Error(label+' '+JSON.stringify({want:keys,got:await gold()}))}}
 const press=(keyCode,modifiers=[])=>{for(const type of ['keyDown','keyUp'])wc.sendInputEvent({type,keyCode,modifiers})}
 // In the upper part of the pane: Orca's own cards cover the lower right of the window.
 const click=async key=>{const [x,y]=await js(`const r=${leafOf(key)}.getBoundingClientRect();return [Math.round(r.left+r.width/2),Math.round(r.top+r.height/4)]`);for(const type of ['mouseDown','mouseUp'])wc.sendInputEvent({type,x,y,button:'left',clickCount:1})}

 await click(order[0]);await inside(order[0],'start in the first pane')
 assert.deepEqual(await glowing(),[])
 await finish(order[1],order[3])
 await same([order[1],order[3]],'two finished panes glow')
 assert.deepEqual([...new Set(rung)].sort(),[order[1],order[3]].sort())
 await delay(1200)
 assert.deepEqual((await blueTabs()).sort(),[order[1],order[3]].map(k=>k.split(':')[0]).sort())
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
 assert.deepEqual(await blueTabs(),[])
 // Gold: from the moment the agent runs until it stops, wherever the user clicks.
 await sameGold([order[0]],'running agent is gold at once')
 assert.deepEqual(await goldTabs(),[order[0].split(':')[0]])
 held(order[1],1000,{workingMode:'monitoring'})
 held(order[2],0,{mainAgent:{state:'working',stateStartedAt:Date.now()}})
 await sameGold([order[0],order[2]],'second run is gold; a scheduled wake-up is not')
 await click(order[0]);await click(order[2])
 const [tx,ty]=await js(`const r=document.querySelector('[data-tab-id="${order[2].split(':')[0]}"]').getBoundingClientRect();return [Math.round(r.left+r.width/3),Math.round(r.top+r.height/2)]`)
 for(const type of ['mouseDown','mouseUp'])wc.sendInputEvent({type,x:tx,y:ty,button:'left',clickCount:1})
 press('a');await delay(1800)
 await sameGold([order[0],order[2]],'clicking the pane or its tab, and typing, keep gold')
 // The answer is there and the user can type: blue, although a shell still runs behind it.
 const answer=Date.now(),left={mainAgent:{state:'done',outcome:'success',stateStartedAt:answer}}
 held(order[2],0,{...shell,...left})
 await lit(order[2],'blue at the answer');await sameGold([order[0]],'work left behind the answer holds no gold')
 await click(order[2]);await dark(order[2],'seen');held(order[2],0,{...shell,...left,toolName:'Bash'});await delay(2500)
 assert(!(await glowing()).includes(order[2]),'the same answer lights once')
 held(order[2],0,busy());await sameGold([order[0],order[2]],'gold when the agent wakes for that work')
 held(order[2],0,{subagents:[{id:'one',state:'working',startedAt:Date.now()}]});await lit(order[2],'blue while subagents go on');await sameGold([order[0]],'subagents hold no gold')
 for(const k of [order[0],order[1],order[2]])status(k,'done')
 await sameGold([],'ends with the work')
 await delay(1200)
 assert.deepEqual(await goldTabs(),[])
 // Finish: the gold stays until its blue comes, then both share the pane for the second it takes to change over.
 await click(order[2]);held(order[2],0,{mainAgent:{state:'working',stateStartedAt:Date.now()}});await sameGold([order[2]],'gold before the change');await delay(1200)
 const film=js(`const p=${leafOf(order[2])},out=[],end=performance.now()+4500;while(performance.now()<end){const a=getComputedStyle(p,'::after'),b=getComputedStyle(p,'::before');const hue=c=>c.content==='none'?'':c.boxShadow.includes('124, 180, 240')?'blue':c.boxShadow.includes('222, 173, 77')?'gold':'';out.push([Math.round(performance.now()),hue(a),hue(b),parseFloat(a.getPropertyValue('--orca-plus-edge'))]);await new Promise(r=>requestAnimationFrame(r))}return out`)
 status(order[2],'done')
 const shot=(async()=>{await until(()=>js(`return getComputedStyle(${leafOf(order[2])},'::before').boxShadow.includes('222, 173, 77')`),'gold leaves');await delay(120);require('fs').writeFileSync(process.env.HOME+'/../finished.png',(await wc.capturePage()).toPNG())})()
 const frames=await film;await shot
 const changing=frames.filter(f=>f[1]==='blue'&&f[2]==='gold'),span=changing.at(-1)?.[0]-changing[0]?.[0]
 console.log('CROSS',JSON.stringify({frames:frames.length,changing:changing.length,span,edges:changing.map(f=>Math.round(f[3])).filter((_,i,a)=>i%Math.ceil(a.length/8)===0)}))
 assert(frames.every(f=>f[1]),'never dark between gold and blue')
 assert(changing.length>2&&span<1600&&changing[0][3]<changing.at(-1)[3],'blue rises while gold leaves')
 assert.deepEqual(frames.at(-1).slice(1,3),['blue',''],'gold is gone afterwards')
 await click(order[2]);await until(async()=>!(await glowing()).includes(order[2]),'blue still goes out on a click')
 // After an Orca restart the rows come back unconfirmed: gold only where the agent still runs in its terminal.
 const fs=require('fs'),fake=process.env.HOME+'/claude'
 const node=process.env.PATH.split(':').map(d=>d+'/node').find(f=>fs.existsSync(f))
 // macOS kills copies of its own tools, so the stand-in agent is a copy of node.
 fs.copyFileSync(node,fake,fs.constants.COPYFILE_FICLONE);fs.chmodSync(fake,0o755)
 const pty=await js(`return ${leafOf(order[2])}.dataset.ptyId`)
 await js(`window.api.pty.write(${JSON.stringify(pty)},${JSON.stringify('"$HOME/claude" -e "let s=0;setInterval(()=>process.stdout.write(String(++s)),1000)"\r')})`)
 await until(()=>js(`return window.api.pty.getForegroundProcess(${JSON.stringify(pty)}).then(p=>/(^|\\/)claude$/.test(p??''))`),'agent in the foreground')
 held(order[0],1000,{...busy(),restoredUnconfirmed:true})
 held(order[2],1000,{...busy(),restoredUnconfirmed:true})
 await sameGold([order[2]],'restored agent is gold, restored shell is not')
 await delay(1500)
 await sameGold([order[2]],'restored shell stays unlit')
 await js(`window.api.pty.write(${JSON.stringify(pty)},'\\x03')`)
 await sameGold([],'restored agent exits')
 for(const k of [order[0],order[2]])status(k,'done')
 await sameGold([],'restored ends')
 // Work that ended while Orca was closed sent no signal. A working agent redraws its screen; a still one is done.
 {const [still,,busy]=order,ptyOf=k=>js(`return ${leafOf(k)}.dataset.ptyId`)
  const agent=async(k,code)=>{const id=await ptyOf(k);await js(`window.api.pty.write(${JSON.stringify(id)},${JSON.stringify('clear; "$HOME/claude" -e "'+code+'"\r')})`);await until(()=>js(`return window.api.pty.getForegroundProcess(${JSON.stringify(id)}).then(p=>/(^|\\/)claude$/.test(p??''))`),'agent for '+k);return id}
  await delay(3000);for(const k of [still,busy,order[1]]){await click(k);await delay(60)}
  await until(async()=>(await glowing()).length===0,'blue seen before the restart')
  const ids=[await agent(still,"console.log('done');setTimeout(()=>{},90000)"),await agent(busy,"let s=0;setInterval(()=>process.stdout.write('\\x0dWorking '+(++s)+'s'),1000)")]
  const before=rung.length,again=k=>held(k,1000,{mainAgent:{state:'working',stateStartedAt:Date.now()-1000},restoredUnconfirmed:true})
  again(still);again(busy);await sameGold([still,busy],'both gold at first')
  await until(async()=>(await glowing()).includes(still),'work that ended while closed turns blue')
  await sameGold([busy],'the working one stays gold');await delay(6000);await sameGold([busy],'and keeps its gold')
  assert(!(await glowing()).includes(busy));assert.equal(rung.length,before,'no late finish sound')
  await click(still);await until(async()=>!(await glowing()).includes(still),'seen');await delay(1000);await sameGold([busy],'no gold again after a look')
  status(still,'working');await sameGold([still,busy],'new work is gold')
  // Orca reports no finish for a turn it did not see begin, whether or not the agent spoke up in between.
  held(busy,8000,{mainAgent:{state:'working',stateStartedAt:Date.now()-8000}});await delay(700);await sameGold([still,busy],'confirmed and still gold')
  status(busy,'done');await until(async()=>(await glowing()).includes(busy),'work from before the restart ends in blue')
  await click(busy);await until(async()=>!(await glowing()).includes(busy),'that blue goes out as any other');await delay(3500);assert(!(await glowing()).includes(busy),'and does not come back')
  for(const id of ids)await js(`window.api.pty.write(${JSON.stringify(id)},'\\x03')`)
  for(const k of [still])status(k,'done')
  await sameGold([],'both end');await delay(3000);for(const k of [still,busy]){await click(k);await delay(60)}}
 // New work takes an unvisited blue away, and ends in blue again.
 await click(order[0]);await click(order[1]);await click(order[0])
 await finish(order[3]);await until(async()=>(await glowing()).includes(order[3]),'blue first')
 held(order[3],0,busy())
 await sameGold([order[3]],'gold replaces blue')
 assert(!(await glowing()).includes(order[3]))
 await finish(order[1]);await until(async()=>(await glowing()).includes(order[1]),'blue beside gold')
 // Gold is the blue look in another colour.
 const look=key=>js(`const c=getComputedStyle(${leafOf(key)},'::after');return [c.backgroundImage,c.backgroundSize,c.boxShadow].join('|')`)
 const goldLook=await look(order[3])
 assert(goldLook.includes('linear-gradient'))
 assert.equal(goldLook.replaceAll('222, 173, 77','124, 180, 240'),await look(order[1]))
 await delay(1200)
 require('fs').writeFileSync(process.env.HOME+'/../background.png',(await wc.capturePage()).toPNG())
 status(order[3],'done')
 await sameGold([],'gold ends')
 await until(async()=>(await glowing()).includes(order[3]),'blue returns')
 // Escape: the gold ends and the user can type, so the pane turns blue, also with a shell left behind it.
 {const k=order[0],rest=()=>held(k,0,{...shell,mainAgent:{state:'done',stateStartedAt:Date.now()}})
  await click(k);await inside(k,'in the pane to stop');held(k,0,busy());await sameGold([k],'at work')
  press('a');await delay(700);await sameGold([k],'other keys keep gold')
  press('Escape');await delay(700);await sameGold([k],'still gold until the turn really stops')
  rest();await lit(k,'a stopped turn leaves the pane ready, also with a shell behind it');await sameGold([],'Escape during the turn')
  held(k,0,busy());await sameGold([k],'works again');press('Escape');await delay(5500)
  rest();await lit(k,'an Escape long before the end stopped nothing');await sameGold([],'answered')
  status(k,'done')}
 // Orca workers run in panes of their own: gold is theirs, and the pane that sent them is blue once it has answered.
 // The finish signal of the step before comes about 1.75s late.
 await delay(3000)
 for(const k of order){await click(k);await delay(60)}
 await same([],'all visited')
 const [sender,one,two,reader]=order
 const worker=(key,state,dispatchStatus)=>held(key,0,{state,mainAgent:{state,stateStartedAt:Date.now()},...(state==='done'?{turnEndedAt:Date.now(),turnEndDisposition:'identified'}:{}),orchestration:{taskId:'task-'+key,dispatchId:'dispatch-'+key,dispatchStatus,parentPaneKey:sender}})
 await click(reader);status(sender,'working');worker(one,'working','dispatched');worker(two,'working','dispatched');await sameGold([sender,one,two],'sender and workers run')
 status(sender,'done');await lit(sender,'sender answered');await sameGold([one,two],'only the workers are gold');await delay(1200)
 require('fs').writeFileSync(process.env.HOME+'/../workers.png',(await wc.capturePage()).toPNG())
 worker(one,'done','completed');await lit(one,'first worker done');await sameGold([two],'one worker left')
 worker(two,'done','completed');await lit(two,'last worker done');await sameGold([],'workers end')
 assert(!w.isVisible())
 console.log('TEST_PASS',JSON.stringify({panes:order.length,glow:2,stays:true,passThrough:true,click:true,dwell:true,typing:true,newWork:true,tabs:true,background:true,atOnce:true,clickKeeps:true,scheduled:true,blueReturns:true,restored:true,endedWhileClosed:true,endedAfterRestart:true,sameLook:true,cross:true,workers:true,escape:true,rung:rung.length}))
}
setTimeout(()=>app.exit(7),85000)
run().then(()=>app.quit(),e=>{console.error('TEST_FAIL',e);app.quit()})
