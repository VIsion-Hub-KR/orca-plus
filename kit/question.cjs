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
 // Transcripts as both agents write them; one long turn puts the question many rows back.
 const home=process.env.HOME,ids={claude:'11111111-2222-4333-8444-555555555555',codex:'01a20000-0000-7000-8000-000000000001'}
 const paths={claude:`${home}/.claude/projects/sample/${ids.claude}.jsonl`,codex:`${home}/.codex/sessions/2026/12/25/rollout-2026-12-25T10-00-00-${ids.codex}.jsonl`}
 for(const p of Object.values(paths)){fs.mkdirSync(require('path').dirname(p),{recursive:true});fs.writeFileSync(p,'')}
 let row=0
 const time=()=>new Date(1766620000000+row*1000).toISOString()
 const log={claude:(role,text)=>fs.appendFileSync(paths.claude,JSON.stringify({type:role,uuid:`c-${++row}`,sessionId:ids.claude,timestamp:time(),message:{role,content:role==='user'?text:[{type:'text',text}]}})+'\n'),
  codex:(role,text)=>fs.appendFileSync(paths.codex,JSON.stringify({timestamp:time(),ordinal:++row,type:'event_msg',payload:{type:'item_completed',item:{type:role==='user'?'UserMessage':'AgentMessage',id:`x-${row}`,content:[{type:'text',text}]}}})+'\n')}
 const turn=(agent,question,rows)=>{log[agent]('user',question);for(let i=0;i<rows;i++)log[agent]('assistant',`작업 ${row}`)}
 const status=(paneKey,agentType,prompt,known=true)=>{const at=Date.now();wc.send('agentStatus:set',{state:'working',prompt,...(known?{providerSession:{key:'session_id',id:ids[agentType],transcriptPath:paths[agentType]}}:{}),agentType,paneKey,tabId:paneKey.split(':')[0],worktreeId,connectionId:null,receivedAt:at,stateStartedAt:at})}
 const size=async key=>{const f=`${process.env.HOME}/size-${key.slice(-4)}`;let sent=0;return until(async()=>{if(Date.now()-sent>3000){sent=Date.now();await type(key,`stty size > ${f}\r`)}return fs.existsSync(f)&&/^\d+ \d+/.test(fs.readFileSync(f,'utf8'))&&fs.readFileSync(f,'utf8').trim().split(' ').map(Number)},'size')}
 // On a busy computer the shell is not back at once; what is typed before would go to the program that just ended.
 const stop=async key=>{await type(key,'\x03');await delay(300);fs.rmSync(`${process.env.HOME}/size-${key.slice(-4)}`,{force:true});return size(key)}
 const sizes={[claude]:await size(claude),[codex]:await size(codex)}
 // Each pane shows the frame file it is told to.
 for(const k of [claude,codex])await type(k,`stty -echo; while read f; do cat "$f"; done\r`)
 await delay(500)
 let n=0
 const show=async(key,bytes)=>{const f=`${process.env.HOME}/frame-${n++}`;fs.writeFileSync(f,bytes);await type(key,f+'\r')}
 const look=key=>js(`const p=${leafOf(key)},s=p.querySelector('.xterm-screen'),r=s.getBoundingClientRect();
  const of=n=>{const b=n.getBoundingClientRect(),t=n.lastElementChild,c=getComputedStyle(t),k=t.getBoundingClientRect();return {text:t.textContent,size:parseFloat(c.fontSize),font:c.fontFamily,spacing:parseFloat(c.letterSpacing),line:parseFloat(c.lineHeight),weight:c.fontWeight,color:c.color,top:b.top-r.top,height:b.height,above:k.top-b.top,below:b.bottom-k.bottom,bg:getComputedStyle(n).backgroundColor,right:Math.round(k.right-r.right),hidden:n.scrollHeight-n.clientHeight,sideways:n.scrollWidth-n.clientWidth,scroll:n.scrollTop}}
  return {rows:[...p.querySelectorAll('.orca-plus-question')].map(of),bar:[...p.querySelectorAll('.orca-plus-question-pinned')].map(of),gaps:p.querySelectorAll('.orca-plus-question-gap').length,height:r.height}`)
 // A band without the row cleared under it is the question itself, brought to the top; with it, a pin over the answer.
 const isAt=(g,want)=>g.gaps===0&&g.bar.length+g.rows.length===1&&[...g.bar,...g.rows][0].text.replace(/\n/g,' ')===want.replace(/\n/g,' ')
 const expect=async(key,label,test)=>{let got;try{return await until(async()=>{got=await look(key);return test(got)&&got},label)}catch{throw Error(label+' '+JSON.stringify(got))}}
 const shot=async name=>{await delay(500);fs.writeFileSync(`${process.env.HOME}/../${name}.png`,(await wc.capturePage()).toPNG())}
 const [cr,cc]=sizes[claude],[xr,xc]=sizes[codex]
 const ask='제목, 날짜는 목록에서 제거하고 본문에만 넣어',second='12월 표지를 "겨울의 아침" 만드는 걸로 하자. 그 다음에는 발표자료에도 들어가니까 보기 좋을 거 같아.'
 const full='테두리표시 기능은 잘 구현 되었는데, 너무 진하게 파란색이다.[Image #2] 이렇게 하자. 가운데는 비우고 가장자리만 금빛으로 번지게 해 줘.\n두 번째 줄도 모두 보여야 해.'
 const text=r=>r.map(x=>x.text).join('|')
 const wholeRows=(g,rows)=>{const n=g.bar[0].height/(g.height/rows);assert(Math.abs(n-Math.round(n))<.05,'covers whole rows');return Math.round(n)}

 // 1. A question on screen is bold and 21 in size, with room above and below; nothing is pinned.
 status(claude,'claude',ask);status(codex,'codex',second)
 await show(claude,frame([...answer(4),...claudeAsk([ask,'src/renderer/index.ts 도 같이 봐줘'],cc),''],claudeBox(cc),cr))
 await show(codex,frame([...answer(4),...codexAsk(['12월 표지를 "겨울의 아침"','보기 좋을 거 같아.'],xc),''],codexBox(xc),xr))
 for(const [key,want,rows,top,lines] of [[claude,ask+'\nsrc/renderer/index.ts 도 같이 봐줘',cr,3,4],[codex,'12월 표지를 "겨울의 아침"\n보기 좋을 거 같아.',xr,3,6]]){
  const g=await expect(key,'questions enlarged',g=>text(g.rows)===want&&!g.bar.length)
  const cell=g.height/rows,b=g.rows[0]
  assert.equal(b.size,21);assert.equal(b.weight,'700');assert.equal(b.bg,key===claude?'rgb(154, 69, 22)':'rgb(15, 107, 71)');assert.equal(b.color,'rgb(255, 255, 255)')
  assert(b.top>=top*cell&&b.top+b.height<=(top+lines)*cell,'only empty rows are used '+JSON.stringify([b,cell]))
  assert(b.above>=5.5&&Math.abs(b.above-b.below)<1.5,'even room '+JSON.stringify(b));assert(b.right<=1,'inside the pane')
 }
 await shot('question')
 // Selecting other text leaves it drawn; selecting the question gives the terminal's own highlight.
 const select=(key,row,count)=>js(`const l=${leafOf(key)},t=window.__paneManagers.get('${key.split(':')[0]}').getPanes().find(p=>p.leafId==='${key.split(':')[1]}').terminal;${count?`t.selectLines(${row},${row+count-1})`:'t.clearSelection()'}`)
 await select(claude,0,1);await delay(400);assert.equal((await look(claude)).rows.length,1,'selection elsewhere')
 await select(claude,4,1);await expect(claude,'selected question',g=>!g.rows.length)
 await select(claude,0,0);await expect(claude,'selection cleared',g=>g.rows.length===1)
 // Text right against the question is never covered.
 await show(claude,frame([...answer(3),...claudeAsk(['붙은 질문'],cc),'  ⎿ 바로 아래 글'],claudeBox(cc),cr))
 {const g=await expect(claude,'tight question',g=>text(g.rows)==='붙은 질문'),cell=g.height/cr,b=g.rows[0];assert(b.top>=3*cell-1&&b.top+b.height<=4*cell+1,'keeps to its row');assert(b.size>=16)}

 // 2. At the bottom, the last question is pinned whole, though the status row is empty or cut and the turn is long.
 turn('claude','예전 질문입니다',3);turn('claude',full,200);log.claude('user','[Image: source: /tmp/a.png]')
 turn('codex','회의 안건에 추가할 내용을 만들어. 이걸 만들면서 누가 어떤 일정을 맡았는지 작성하는거야',3);turn('codex',second+' 끝까지 보여야 합니다.',5)
 status(claude,'claude','');status(codex,'codex',second+' 끝까지 보여야 합니다.')
 await show(claude,frame([],claudeBox(cc),cr));await show(codex,frame([],codexBox(xc),xr))
 for(const [key,want,rows] of [[claude,full,cr],[codex,second+' 끝까지 보여야 합니다.',xr]]){
  const g=await expect(key,'whole question pinned',g=>g.bar[0]?.text===want&&!g.rows.length),b=g.bar[0]
  assert.equal(b.size,21);assert.equal(b.weight,'700');assert(Math.abs(b.top)<1);assert(wholeRows(g,rows)<=rows/2)
  assert(b.hidden<=0,'nothing cut '+JSON.stringify(b));assert(b.above>=12&&b.below>=12&&Math.abs(b.above-b.below)<1.5,'even room '+JSON.stringify(b));assert(b.right<=0)
 }
 for(const k of [claude,codex]){const g=await js(`const p=${leafOf(k)},b=p.querySelector('.orca-plus-question-pinned').getBoundingClientRect(),e=p.querySelector('.orca-plus-question-gap'),r=e.getBoundingClientRect(),t=window.__paneManagers.get('${k.split(':')[0]}').getPanes().find(p=>p.leafId==='${k.split(':')[1]}').terminal;return {join:r.top-b.bottom,rows:r.height/(p.querySelector('.xterm-screen').getBoundingClientRect().height/t.rows),bg:getComputedStyle(e).backgroundColor}`);assert(Math.abs(g.join)<.5&&Math.abs(g.rows-1)<.02&&!/, 0\)$|transparent/.test(g.bg),'one empty row under the band '+JSON.stringify(g))}
 await shot('question-pinned')
 for(const k of [claude,codex]){const b=(await look(k)).bar[0];assert.equal(b.bg,k===claude?'rgb(154, 69, 22)':'rgb(15, 107, 71)');assert.equal(b.color,'rgb(255, 255, 255)')}
 assert(await js(`const r=${leafOf(claude)}.querySelector('.orca-plus-question-pinned').getBoundingClientRect();return !document.elementFromPoint(r.left+30,r.top+10).closest('.orca-plus-question-layer')`),'mouse passes through')
 // A new turn shows at once from the status row, then whole from the transcript, past many rows.
 status(claude,'claude','새 질문');await expect(claude,'follows a new question without output',g=>g.bar[0]?.text==='새 질문')
 const long='긴 질문입니다. '.repeat(120).trim();turn('claude',long,170)
 status(claude,'claude',long.slice(0,199)+'…');const g=await expect(claude,'long question whole',g=>g.bar[0]?.text===long)
 // Past half the pane it scrolls inside its band, and output does not lose the place.
 assert(g.bar[0].sideways<=0,'no sideways scroll');assert(g.bar[0].hidden>0&&wholeRows(g,cr)<=cr/2,'half the pane at most')
 const p=await js(`const r=${leafOf(claude)}.querySelector('.orca-plus-question-pinned').getBoundingClientRect();return {x:Math.round(r.left+60),y:Math.round(r.top+60)}`)
 await wc.debugger.sendCommand('Input.dispatchMouseEvent',{type:'mouseWheel',...p,deltaX:0,deltaY:120})
 const moved=(await expect(claude,'scrolls',g=>g.bar[0]?.scroll>0)).bar[0].scroll
 await delay(300);await shot('question-long')
 await show(claude,E+'H'+E+'2J');await expect(claude,'blank for a moment',g=>!g.bar.length)
 await show(claude,frame([],claudeBox(cc),cr)+E+'5;3H출력');await delay(600);assert((await look(claude)).bar[0].scroll>=moved,'keeps the place')

 // The questions' font comes with the app: a Mac without it installed draws the same letters.
 const bundled=await js(`const f=[...document.fonts].find(f=>f.family.includes('Pretendard Variable'));const c=document.createElement('canvas').getContext('2d');const w=n=>{c.font='700 100px '+n;return c.measureText('질문 글자 Orca').width};return {status:f?.status,own:w("'Pretendard Variable'"),other:w("'Apple SD Gothic Neo'")}`)
 assert.equal(bundled.status,'loaded','bundled font');assert(Math.abs(bundled.own-bundled.other)>1,'bundled font is used')

 // A question the agent broke inside a word is broken between words, in the proportional font.
 turn('codex','정리하자. 순위1등이면 조회 횟수가 많은 글로 선정하는거잖아. 필요하면 날짜 순서로 변경해.',2);status(codex,'codex','정리하자. 순위1등이면 조회 횟수가 많은 글로 선정하는거잖아. 필요하면 날짜 순서로 변경해.')
 await show(codex,frame([...answer(4),...codexAsk(['정리하자. 순위1등이면 조회 횟수가 많은 글로 선정하는거잖','아. 필요하면 날짜 순서로 변경해.'],xc),''],codexBox(xc),xr))
 {const g=await expect(codex,'words kept whole',g=>g.rows[0]?.text.replace(/\n/g,' ')==='정리하자. 순위1등이면 조회 횟수가 많은 글로 선정하는거잖아. 필요하면 날짜 순서로 변경해.'),b=g.rows[0];assert.equal(b.size,21);assert(b.right<=0,'inside the pane');assert(/^Pretendard/.test(b.font)&&b.spacing<0&&Math.abs(b.line/b.size-1.25)<.01,JSON.stringify(b))}
 await shot('question-words')

 // 3. Scrolled up, the agent pins one cut row: the whole question is drawn there instead, selected or not.
 const cut='테두리표시 기능은 잘 구현 되었는데, 너무 진…'
 await show(claude,frame([`${E}38;2;80;80;80;48;2;18;58;99m❯ ${fill(cut,cc-2)}${RESET}`],claudeBox(cc),cr));await show(codex,frame(codexPinned('회의 안건에 추가할 내용을 만들어. 이걸 …',xc),codexBox(xc),xr))
 {const g=await expect(claude,'own pin of Claude',g=>g.bar[0]?.text===full&&!g.rows.length);assert.notEqual(g.bar[0].color,'rgb(80, 80, 80)');assert(g.bar[0].hidden<=0)}
 await expect(codex,'own pin of Codex',g=>g.bar[0]?.text==='회의 안건에 추가할 내용을 만들어. 이걸 만들면서 누가 어떤 일정을 맡았는지 작성하는거야'&&!g.rows.length)
 await select(claude,0,1);await delay(400);assert.equal((await look(claude)).bar[0]?.text,full,'selected pin');await shot('question-ownpin');await select(claude,0,0)
 // Antigravity scrolls in the terminal itself and pins nothing: the question above the view is shown.
 const rule=`${E}90m${'─'.repeat(cc-3)}${RESET}`,agyAsk=l=>[rule,...l.map((x,i)=>`${E}34;1m${i?'  ':'> '}${x}${RESET}`),'']
 const agyBox=[rule,`${E}94m>${RESET}`,rule,'? for shortcuts'],longRow='가'.repeat(Math.floor((cc-8)/2))
 const left=key=>js(`window.__store.getState().removeAgentStatus('${key}')`)
 await left(claude);status(claude,'antigravity','',false)
 await show(claude,E+'?1049l'+E+'H'+E+'2J'+E+'3J'+[...agyAsk(['첫 질문입니다','','둘째 문단입니다']),...answer(cr+10),...agyAsk([longRow,'이어지는 둘째 줄']),...answer(cr+10),...agyBox].join('\r\n'))
 const whole2=longRow+' 이어지는 둘째 줄',scroll=to=>js(`const t=window.__paneManagers.get('${claude.split(':')[0]}').getPanes().find(p=>p.leafId==='${claude.split(':')[1]}').terminal;t.scrollToLine(${to});return t.buffer.active.baseY`)
 {const g=await expect(claude,'Antigravity at the bottom',g=>g.bar[0]?.text===whole2&&!g.rows.length);assert.equal(g.bar[0].bg,'rgb(18, 58, 99)');assert(g.bar[0].hidden<=0)}
 await shot('question-antigravity')
 await scroll(0);{const g=await expect(claude,'Antigravity question in the text',g=>g.rows[0]?.text==='첫 질문입니다\n\n둘째 문단입니다'&&!g.bar.length);assert.equal(g.rows[0].size,21);assert.equal(g.rows[0].bg,'rgb(18, 58, 99)')}
 await scroll(8);await expect(claude,'Antigravity part being read',g=>g.bar[0]?.text==='첫 질문입니다\n\n둘째 문단입니다'&&!g.rows.length)
 await scroll(cr+8);{const g=await expect(claude,'Antigravity two rows',g=>g.rows[0]?.text.replace(/\n/g,' ')===whole2&&!g.bar.length);assert(g.rows[0].right<=1)}
 // The button above the input box brings up the question above, then the one before it, and goes when there is none.
 const button=(key,name='up')=>js(`const p=${leafOf(key)},b=p.querySelector('.orca-plus-question-${name}');if(!b)return null;const s=p.querySelector('.xterm-screen').getBoundingClientRect(),r=b.getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2),mid:(r.top+r.height/2-s.top)/s.height,right:s.right-r.right,below:s.bottom-r.bottom,hit:document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===b}`)
 const press=async (key,name)=>{const b=await until(()=>button(key,name),'button');assert(b.hit,'button on top');for(const type of ['mousePressed','mouseReleased'])await wc.debugger.sendCommand('Input.dispatchMouseEvent',{type,x:b.x,y:b.y,button:'left',clickCount:1})}
 await scroll(1e6);await expect(claude,'Antigravity back at the bottom',g=>g.bar[0]?.text===whole2)
 {const b=await until(()=>button(claude),'Antigravity button');assert(b.right>=34&&b.right<40&&b.mid*cr<cr-4&&b.mid*cr>cr-6.5,'right above the input '+JSON.stringify(b))}
 await shot('question-button-agy')
 await press(claude);await expect(claude,'button shows the question',g=>isAt(g,whole2))
 await press(claude);await expect(claude,'button again shows the one before',g=>isAt(g,'첫 질문입니다\n\n둘째 문단입니다'))
 // The button stays where it was, so it can be pressed again without moving; another one leads back down.
 {const at=await button(claude);assert(at.mid*cr<cr-4&&at.mid*cr>cr-6.5,'button keeps its place '+JSON.stringify(at));await press(claude);await delay(300);{const g=await look(claude);assert(isAt(g,'첫 질문입니다\n\n둘째 문단입니다'),'stays at the first question '+JSON.stringify(g))}
  // Down again: to the next question, then to the bottom.
  const d=await button(claude,'down');assert(d.x-at.x===32&&d.y===at.y&&d.right>=0&&d.right<8,'two buttons side by side '+JSON.stringify([at,d]))
  await press(claude,'down');await expect(claude,'down to the next question',g=>isAt(g,whole2))
  await press(claude,'down');await expect(claude,'down to the bottom',g=>g.bar[0]?.text===whole2&&g.gaps===1)
  assert(await js(`const b=window.__paneManagers.get('${claude.split(':')[0]}').getPanes().find(p=>p.leafId==='${claude.split(':')[1]}').terminal.buffer.active;return b.viewportY===b.baseY`),'at the very bottom')}
 await scroll(1e6);await show(claude,'\r\n$ ls\r\n'.repeat(cr));await expect(claude,'nothing in a shell',g=>!g.rows.length&&!g.bar.length)
 await left(claude)
 // Claude Code without its full screen writes down an ordinary terminal, too: the same band, buttons and jumps.
 {const typed='첫 요청입니다. 화면 폭에 맞춰 끊긴 글도 한 문장으로 보여야 합니다',next='다음 요청입니다',ruled=['─'.repeat(cc),'❯\xa0','─'.repeat(cc),'  ⏸ manual mode on']
  turn('claude',typed,2);turn('claude',next,2);status(claude,'claude',next)
  const old=[...answer(2),...claudeAsk([typed.slice(0,20),typed.slice(20)],cc),'',...answer(cr+10),...claudeAsk([next],cc),'',...answer(cr+10)]
  await show(claude,E+'H'+E+'2J'+E+'3J'+[...old,...ruled].join('\r\n'))
  {const g=await expect(claude,'ordinary Claude at the bottom',g=>g.bar[0]?.text===next&&!g.rows.length);assert.equal(g.bar[0].bg,'rgb(154, 69, 22)');assert.equal(g.gaps,1)}
  await shot('question-claude-ordinary')
  await scroll(8);await expect(claude,'ordinary Claude part being read',g=>g.bar[0]?.text===typed&&!g.rows.length)
  await scroll(0);await expect(claude,'ordinary Claude question in the text',g=>g.rows[0]?.text.replace(/\n/g,' ')===typed&&!g.bar.length)
  await scroll(1e6);await expect(claude,'ordinary Claude back at the bottom',g=>g.bar[0]?.text===next)
  await press(claude);await expect(claude,'ordinary Claude up',g=>isAt(g,next));await press(claude);await expect(claude,'ordinary Claude up again',g=>isAt(g,typed))
  await press(claude,'down');await expect(claude,'ordinary Claude down',g=>isAt(g,next));await press(claude,'down');await expect(claude,'ordinary Claude to the bottom',g=>g.bar[0]?.text===next&&g.gaps===1)
  // A choice in place of the input box keeps the question; the shell after the agent has none of it.
  await show(claude,E+'3A\r'+E+'J'+['─'.repeat(cc),' Do you want to proceed?',' ❯ 1. Yes','   2. No'].join('\r\n'));await delay(600);assert.equal((await look(claude)).bar[0]?.text,next,'during a choice')
  await show(claude,E+'3A\r'+E+'J'+'❯ ls\r\nsample\r\n❯ ');await expect(claude,'ended ordinary Claude',g=>!g.rows.length&&!g.bar.length);assert(!(await button(claude)),'no button after it ended')}
 status(claude,'claude','')

 // 4. Another full-screen program or the shell gets nothing.
 await show(claude,E+'?1049h'+E+'H'+E+'2J'+'~\r\n~\r\n"file" 12L');await show(codex,E+'?1049l')
 for(const k of [claude,codex])await expect(k,'nothing outside the agent',g=>!g.rows.length&&!g.bar.length)
 await show(codex,frame([],codexBox(xc),xr));await expect(codex,'comes back',g=>g.bar.length===1)

 // An agent that scrolls itself, as Claude Code does: a wheel notch pins the question above, a click on the pin goes there.
 assert(!(await button(claude)),'no button outside an agent')
 const fake=`${home}/fake.py`,mouseLog=`${home}/mouse.log`
 fs.writeFileSync(fake,`
import os,re,sys,termios,tty
cols,rows=${cc},${cr}
q=lambda s:('q',s)
L=[]
for name in ('하나','둘','셋'):
    L+=[q('질문 '+name),'']+['답변 %s %d'%(name,i) for i in range(rows*2)]
view=rows-3; end=len(L)-view; at=end
def band(s): return '\\x1b[48;2;18;58;99m❯ '+s+' '*(cols-2-sum(2 if ord(c)>0x10ff else 1 for c in s))+'\\x1b[0m'
def draw():
    out=[band(x[1]) if isinstance(x,tuple) else x for x in L[at:at+view]]
    if at<end and not isinstance(L[at],tuple):
        p=[x for x in L[:at] if isinstance(x,tuple)]
        if p: out[0]=band(p[-1][1])
    out+=['─'*cols,'❯\\xa0','─'*cols]
    os.write(1,('\\x1b[H\\x1b[2J'+'\\r\\n'.join(out)).encode())
old=termios.tcgetattr(0); tty.setraw(0); os.write(1,b'\\x1b[?1049h\\x1b[?1003h\\x1b[?1006h'); draw()
log=open('${mouseLog}','w')
while True:
    d=os.read(0,4096).decode('utf8','ignore')
    if '\\x03' in d: break
    if re.search('[∫©gbㅎㅠ]|\\x1b[gb]',d): log.write('key\\n'); log.flush()
    if '\\x1b[1;5F' in d: at=end; draw()
    for b,x,y,e in re.findall(r'\\x1b\\[<(\\d+);(\\d+);(\\d+)([Mm])',d):
        b,y=int(b),int(y)
        if b!=35: log.write('%d %d %s\\n'%(b,y,e)); log.flush()
        if b==64: at=max(0,at-3)
        elif b==65: at=min(end,at+3)
        elif b==0 and e=='M' and y==1 and at<end and not isinstance(L[at],tuple):
            p=[i for i in range(at) if isinstance(L[i],tuple)]
            if p: at=p[-1]
        else: continue
        draw()
termios.tcsetattr(0,termios.TCSADRAIN,old); os.write(1,b'\\x1b[?1003l\\x1b[?1006l\\x1b[?1049l')
`)
 status(claude,'claude','질문 셋',false);await stop(claude);await type(claude,`python3 ${fake}\r`)
 await expect(claude,'fake agent at the bottom',g=>g.bar[0]?.text==='질문 셋'&&!g.rows.length)
 {const b=await until(()=>button(claude),'button of an agent');assert(b.right>=34&&b.right<40&&b.mid*cr<cr-3&&b.mid*cr>cr-5.5,'right above the input '+JSON.stringify(b))}
 await shot('question-button')
 const at=name=>js(`const p=${leafOf(claude)},t=window.__paneManagers.get('${claude.split(':')[0]}').getPanes().find(p=>p.leafId==='${claude.split(':')[1]}').terminal,b=t.buffer.active,r=p.querySelector('.xterm-screen').getBoundingClientRect(),n=p.querySelector('.orca-plus-question-pinned')??p.querySelector('.orca-plus-question'),k=n.getBoundingClientRect(),c=r.height/t.rows;const row=[...Array(t.rows).keys()].find(y=>b.getLine(b.viewportY+y).translateToString(true)==='답변 ${name} 0');return {text:n.lastElementChild.textContent,count:p.querySelectorAll('.orca-plus-question-pinned,.orca-plus-question').length,row,gap:row-(k.bottom-r.top)/c}`)
 for(const name of ['셋','둘','하나']){await press(claude);let g;try{await until(async()=>{g=await at(name);return g.text==='질문 '+name&&g.count===1&&g.row!==undefined},'jump')}catch{throw Error('jump to '+name+' '+JSON.stringify(g))}
  await delay(700);g=await at(name);assert(name==='하나'?g.gap>=-.02:Math.abs(g.gap-1)<.06,'one empty row before the answer '+name+JSON.stringify(g))}
 await shot('question-button-top')
 await press(claude);await delay(900);assert.equal((await at('하나')).text,'질문 하나','stays at the first question')
 {const l=fs.readFileSync(mouseLog,'utf8').trim().split('\n').filter(x=>!/^6[45] /.test(x));assert.equal(l.length,6,'the agent gets only the clicks on its pin '+l);assert(l.every(x=>x.startsWith('0 1 ')))}
 // Down through the same questions; below the last one it is the bottom, and there it stays.
 for(const name of ['둘','셋']){await press(claude,'down');let g;try{await until(async()=>{g=await at(name);return g.text==='질문 '+name&&g.count===1&&g.row!==undefined&&Math.abs(g.gap-1)<.06},'jump')}catch{throw Error('down to '+name+' '+JSON.stringify(g))}}
 await shot('question-button-down')
 for(let i=0;i<2;i++){await press(claude,'down');await expect(claude,'down to the end',g=>g.bar[0]?.text==='질문 셋'&&g.gaps===1);await until(()=>js(`const b=window.__paneManagers.get('${claude.split(':')[0]}').getPanes().find(p=>p.leafId==='${claude.split(':')[1]}').terminal.buffer.active;return [...Array(${cr}).keys()].some(y=>b.getLine(b.viewportY+y).translateToString(true)==='답변 셋 ${cr*2-1}')`),'the last line of the answer');await delay(600)}
 // Option+G and Option+B do the same for the pane the cursor is in, also while Korean is being composed.
 const cursor=k=>js(`${leafOf(k)}.querySelector('.xterm-helper-textarea').focus()`),chord=k=>{for(const type of ['keyDown','keyUp'])wc.sendInputEvent({type,keyCode:k,modifiers:['alt']})}
 const raw=extra=>{const event={defaultPrevented:false,preventDefault(){this.defaultPrevented=true}};wc.emit('before-input-event',event,{type:'keyDown',code:'KeyG',key:'©',meta:false,alt:true,control:false,shift:false,isAutoRepeat:false,isComposing:false,...extra});return event.defaultPrevented}
 const arrive=async name=>{let g;try{await until(async()=>{g=await at(name);return g.text==='질문 '+name&&g.count===1&&g.row!==undefined&&g.gap>=-.02},'key')}catch{throw Error('key to '+name+' '+JSON.stringify(g))}await delay(500)}
 await cursor(claude);await delay(500)
 chord('g');await arrive('셋');chord('g');await arrive('둘');chord('b');await arrive('셋')
 assert(raw({code:'KeyG',key:'ㅎ',isComposing:true}),'while composing');await arrive('둘')
 assert(raw({isAutoRepeat:true}),'a held key is not typed');await delay(700);assert.equal((await at('둘')).text,'질문 둘','a held key goes one question')
 for(const extra of [{alt:false},{shift:true},{control:true},{code:'KeyV',key:'√'}])assert(!raw(extra),'other keys pass '+JSON.stringify(extra))
 assert(!fs.readFileSync(mouseLog,'utf8').includes('key'),'the agent never gets the keys')
 await stop(claude);await type(claude,`while read f; do cat "$f"; done\r`)

 // A shell keeps its own Option+B.
 status(claude,'claude','');await until(async()=>!(await button(claude)),'no buttons in a shell');await delay(500);assert(!raw({code:'KeyB',key:'∫'})&&!raw({}),'a shell keeps the keys')
 // Without a transcript the status row's text is used; with neither there is no bar.
 status(codex,'codex','기록 없는 질문',false);await expect(codex,'status row only',g=>['기록 없는 질문'].includes(g.bar[0]?.text))
 // Zoomed, a question keeps its proportion to the text around it: 13 and 20 of 16 are 81% and 125%.
 for(const [to,want] of [[13,21*13/16],[20,21*20/16],[8,10.5],[null,21]]){wc.send('terminal:zoom-all',to)
  const g=await expect(codex,'zoomed to '+to,g=>Math.abs(g.bar[0]?.size-want)<.05),b=g.bar[0],pad=12*want/21
  assert(Math.abs(b.line/b.size-1.25)<.01&&b.above>=pad-.5&&b.below>=pad-.5&&Math.abs(b.above-b.below)<1.5&&b.hidden<=0,'even when zoomed '+to+JSON.stringify(b))
  if(to!==8)await shot('question-zoom-'+(to??16))}
 for(const k of [claude,codex]){assert.deepEqual(await stop(k),sizes[k])}
 assert(!w.isVisible())
 console.log('TEST_PASS',JSON.stringify({panes:2,enlarged:true,whole:true,colours:true,mouse:true,follows:true,longScrolls:true,ownPin:true,selection:true,words:true,antigravity:true,ordinaryClaude:true,otherPrograms:true,button:true,zoom:true,keys:true,sizeKept:true}))
}
setTimeout(()=>app.exit(7),85000)
run().then(()=>app.quit(),e=>{console.error('TEST_FAIL',e);app.quit()})
