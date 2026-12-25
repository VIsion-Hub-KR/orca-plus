const {app,BrowserWindow}=require('electron'), assert=require('assert/strict'), fs=require('fs')
const delay=ms=>new Promise(r=>setTimeout(r,ms))
async function until(fun,label){for(let i=0;i<160;i++){const r=await fun();if(r)return r;await delay(75)}throw new Error(label)}
// Bytes as Claude Code 2.1.355 and Codex 0.179.0 draw them.
const E='\x1b[', RESET=E+'0m'
const wide=s=>[...s].reduce((n,c)=>n+(c.charCodeAt(0)>0x10ff?2:1),0)
const fill=(s,cols)=>s+' '.repeat(Math.max(0,cols-wide(s)))
const claudeAsk=(lines,cols)=>lines.map((l,i)=>`${E}48;2;18;58;99m${i?'  ':'❯ '}${E}38;2;255;255;255m${fill(l,cols-2)}${E}39m${RESET}`)
const claudeBox=cols=>['─'.repeat(cols),'❯\xa0','─'.repeat(cols)]
const cx=(bg,s)=>`${E}38;2;211;215;207;48;2;${bg};${bg};${bg}m${s}${RESET}`
const codexAsk=(lines,cols)=>[cx(40,' '.repeat(cols)),...lines.map((l,i)=>cx(40,`${i?'  ':`${E}1;2m› ${E}22m`}${fill(l,cols-2)}`)),cx(40,' '.repeat(cols))]
const codexPinned=(l,cols)=>[cx(40,`${E}1;2m› ${E}22m${fill(l,cols-2)}`)]
const codexBox=cols=>[cx(30,' '.repeat(cols)),cx(30,`${E}1m›${E}22m ${E}2m${fill('Ask Codex to do anything',cols-2)}${E}22m`),cx(30,' '.repeat(cols))]
const answer=n=>Array.from({length:n},(_,i)=>i%2?'':`⏺ ${i/2+1}번째 답변입니다. 화면 아래쪽 내용을 확인합니다.`)
const frame=(top,box,rows)=>{const body=[...top,...answer(rows)].slice(0,rows-box.length);return E+'?1049h'+E+'H'+E+'2J'+[...body,...box].join('\r\n')}
async function run(){
 await app.whenReady()
 const w=await until(()=>BrowserWindow.getAllWindows().find(x=>x.webContents.getURL().includes('index.html')),'window')
 const wc=w.webContents, js=s=>wc.executeJavaScript('(async()=>{'+s+'})()')
 await until(()=>js('return window.__store?.getState().workspaceSessionReady'),'ready')
 assert(!w.isVisible())
 w.setSize(1400,900)
 wc.debugger.attach('1.3')
 await wc.debugger.sendCommand('Emulation.setFocusEmulationEnabled',{enabled:true})
 await js(`await window.__store.getState().updateSettings({terminalFontSize:16,terminalFontFamily:'SF Mono',terminalFontWeight:500})`)
 const repo=await js('const r=await window.api.repos.add({path:'+JSON.stringify(process.env.HOME+'/sample')+'});if(r.error)throw Error(r.error);return r.repo.id')
 await until(()=>js('const id='+JSON.stringify(repo)+'; const s=window.__store.getState();await s.fetchRepos({runtimeEnvironmentId:null});await s.fetchWorktrees(id);return window.__store.getState().worktreesByRepo[id]?.length'),'project')
 const worktreeId=await js('const s=window.__store.getState();const id=s.worktreesByRepo['+JSON.stringify(repo)+'][0].id;s.setActiveWorktree(id);s.setSidebarOpen(false);s.setRightSidebarOpen(false);if(!window.__store.getState().tabsByWorktree[id]?.length)s.createTab(id);return id')
 const leaves=()=>js(`return [...document.querySelectorAll('[data-terminal-tab-id] .pane[data-leaf-id]')].filter(l=>l.dataset.ptyId&&l.offsetParent!==null&&l.clientWidth>0).map(l=>{const r=l.getBoundingClientRect();return [l.closest('[data-terminal-tab-id]').getAttribute('data-terminal-tab-id')+':'+l.dataset.leafId,r.left]}).sort((a,b)=>a[1]-b[1]).map(x=>x[0])`)
 await until(async()=>(await leaves()).length===1,'first terminal')
 await js(`const s=window.__store.getState();const id=s.activeWorktreeId;const g=s.createEmptySplitGroup(id,s.groupsByWorktree[id][0].id,'right');s.createTab(id,g)`)
 const [claude,codex]=await until(async()=>{const l=await leaves();return l.length===2&&l},'two panes')
 await delay(1500)
 const leafOf=key=>`document.querySelector('[data-terminal-tab-id="${key.split(':')[0]}"] .pane[data-leaf-id="${key.split(':')[1]}"]')`
 const ptyOf=key=>js(`return ${leafOf(key)}.dataset.ptyId`)
 const type=async(key,text)=>js(`window.api.pty.write(${JSON.stringify(await ptyOf(key))},${JSON.stringify(text)})`)
 const status=(paneKey,agentType,prompt)=>{const at=Date.now();wc.send('agentStatus:set',{state:'working',prompt,agentType,paneKey,tabId:paneKey.split(':')[0],worktreeId,connectionId:null,receivedAt:at,stateStartedAt:at})}
 const size=async key=>{const f=`${process.env.HOME}/size-${key.slice(-4)}`;await type(key,`stty size > ${f}\r`);return until(()=>fs.existsSync(f)&&/^\d+ \d+/.test(fs.readFileSync(f,'utf8'))&&fs.readFileSync(f,'utf8').trim().split(' ').map(Number),'size')}
 const sizes={[claude]:await size(claude),[codex]:await size(codex)}
 // Each pane shows the frame file it is told to.
 for(const k of [claude,codex])await type(k,`stty -echo; while read f; do cat "$f"; done\r`)
 await delay(500)
 let n=0
 const show=async(key,bytes)=>{const f=`${process.env.HOME}/frame-${n++}`;fs.writeFileSync(f,bytes);await type(key,f+'\r')}
 const look=key=>js(`const p=${leafOf(key)},s=p.querySelector('.xterm-screen'),r=s.getBoundingClientRect();
  const of=n=>{const b=n.getBoundingClientRect(),t=n.lastElementChild,c=getComputedStyle(t);return {text:t.textContent,size:c.fontSize,weight:c.fontWeight,top:b.top-r.top,height:b.height,bg:getComputedStyle(n).backgroundColor,right:Math.round(t.getBoundingClientRect().right-r.right)}}
  return {rows:[...p.querySelectorAll('.orca-plus-question')].map(of),bar:[...p.querySelectorAll('.orca-plus-question-pinned')].map(of),height:r.height}`)
 const expect=async(key,label,test)=>{let got;try{return await until(async()=>{got=await look(key);return test(got)&&got},label)}catch{throw Error(label+' '+JSON.stringify(got))}}
 const shot=async name=>{await delay(500);fs.writeFileSync(`${process.env.HOME}/../${name}.png`,(await wc.capturePage()).toPNG())}
 const [cr,cc]=sizes[claude],[xr,xc]=sizes[codex]
 const ask='제목, 날짜는 목록에서 제거하고 본문에만 넣어',second='12월 표지를 "겨울의 아침" 만드는 걸로 하자. 그 다음에는 발표자료에도 들어가니까 보기 좋을 거 같아.'
 const text=r=>r.map(x=>x.text).join('|')

 // 1. A question on screen is bold and 3 larger, on its own cells; nothing is pinned.
 status(claude,'claude',ask);status(codex,'codex',second)
 await show(claude,frame([...answer(4),...claudeAsk([ask,'src/renderer/index.ts 도 같이 봐줘'],cc),''],claudeBox(cc),cr))
 await show(codex,frame([...answer(4),...codexAsk(['12월 표지를 "겨울의 아침" 만드는 걸로 하자.','보기 좋을 거 같아.'],xc),''],codexBox(xc),xr))
 for(const [key,want,rows,first] of [[claude,ask+'|src/renderer/index.ts 도 같이 봐줘',cr,4],[codex,'12월 표지를 "겨울의 아침" 만드는 걸로 하자.|보기 좋을 거 같아.',xr,5]]){
  const g=await expect(key,'questions enlarged',g=>text(g.rows)===want&&!g.bar.length)
  const cell=g.height/rows
  g.rows.forEach((r,i)=>{assert.equal(r.size,'19px');assert.equal(r.weight,'700');assert(Math.abs(r.top-(first+i)*cell)<1,'row place');assert(Math.abs(r.height-cell)<1);assert(r.right<=1,'inside the pane')})
 }
 await shot('question')
 // 2. At the bottom, with the question scrolled away, the last question is pinned.
 await show(claude,frame([],claudeBox(cc),cr));await show(codex,frame([],codexBox(xc),xr))
 for(const [key,want,rows] of [[claude,ask,cr],[codex,second,xr]]){
  const g=await expect(key,'pinned at the bottom',g=>g.bar[0]?.text===want&&!g.rows.length)
  const cell=g.height/rows,b=g.bar[0]
  assert.equal(b.size,'19px');assert.equal(b.weight,'700');assert(Math.abs(b.top)<1)
  assert(Math.abs(b.height/cell-Math.round(b.height/cell))<.05&&b.height/cell<4,'covers whole rows')
 }
 await shot('question-pinned')
 // It keeps the agent's own colours, lets the mouse through and never resizes the terminal.
 assert.equal((await look(claude)).bar[0].bg,'rgb(18, 58, 99)')
 assert(await js(`const r=${leafOf(claude)}.querySelector('.orca-plus-question-pinned').getBoundingClientRect();return !document.elementFromPoint(r.left+30,r.top+10).closest('.orca-plus-question-layer')`),'mouse passes through')
 status(claude,'claude','새 질문')
 await expect(claude,'follows a new question without output',g=>g.bar[0]?.text==='새 질문')
 status(claude,'claude','긴 질문입니다. '.repeat(20).trim())
 const long=await expect(claude,'long question',g=>g.bar[0]?.text.startsWith('긴 질문'))
 assert(long.bar[0].height/(long.height/cr)<4,'two lines at most')
 // 3. Scrolled up, the agent pins its own line: that one is enlarged and ours steps aside.
 await show(claude,frame(claudeAsk([ask],cc),claudeBox(cc),cr));await show(codex,frame(codexPinned('회의 안건에 추가할 내용을 만들어 …',xc),codexBox(xc),xr))
 await expect(claude,'own pin of Claude',g=>text(g.rows)===ask&&!g.bar.length)
 await expect(codex,'own pin of Codex',g=>text(g.rows)==='회의 안건에 추가할 내용을 만들어 …'&&!g.bar.length)
 // 4. Another full-screen program or the shell gets nothing.
 await show(claude,E+'?1049h'+E+'H'+E+'2J'+'~\r\n~\r\n"file" 12L');await show(codex,E+'?1049l')
 for(const k of [claude,codex])await expect(k,'nothing outside the agent',g=>!g.rows.length&&!g.bar.length)
 await show(codex,frame([],codexBox(xc),xr));await expect(codex,'comes back',g=>g.bar.length===1)
 status(codex,'codex','');await expect(codex,'no question, no bar',g=>!g.bar.length)
 for(const k of [claude,codex]){await type(k,'\x03');await delay(300);fs.rmSync(`${process.env.HOME}/size-${k.slice(-4)}`);assert.deepEqual(await size(k),sizes[k])}
 assert(!w.isVisible())
 console.log('TEST_PASS',JSON.stringify({panes:2,enlarged:true,pinned:true,colours:true,mouse:true,follows:true,ownPin:true,otherPrograms:true,sizeKept:true}))
}
setTimeout(()=>app.exit(7),85000)
run().then(()=>app.quit(),e=>{console.error('TEST_FAIL',e);app.quit()})
