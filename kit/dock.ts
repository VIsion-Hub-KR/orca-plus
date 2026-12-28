import assert from 'node:assert/strict'
import { createDockNewWindowHandler, pointerOnDock } from './fixture/src/main/window/activation/orca-plus-dock-new-window'
const bounds={x:0,y:0,width:1000,height:800}
const area=(left:number,bottom:number,right=0)=>({x:left,y:25,width:1000-left-right,height:775-bottom})
const at=(x:number,y:number,workArea=area(0,70),b=bounds)=>({getCursorScreenPoint:()=>({x,y}),getDisplayNearestPoint:()=>({bounds:b,workArea})})
for(const [screen,want] of [
 [at(500,760),true],[at(500,729),false],[at(500,10),false],
 [at(30,400,area(60,0)),true],[at(61,400,area(60,0)),false],
 [at(960,400,area(0,0,60)),true],[at(939,400,area(0,0,60)),false],
 [at(500,795,area(0,0)),true],[at(5,400,area(0,0)),true],[at(500,400,area(0,0)),false],[at(500,3,area(0,0)),false],
 [at(-500,760,{x:-1000,y:25,width:1000,height:705},{x:-1000,y:0,width:1000,height:800}),true]
] as const)assert.equal(pointerOnDock(screen),want)
let time=0,active=true,screen=at(500,760),opened=0,became=()=>{}
const click=createDockNewWindowHandler({app:{isActive:()=>active,on:(_e,f)=>{became=f}},screen:()=>screen,openWindow:()=>{opened++},now:()=>time})
const expect=(n:number,why:string)=>{assert.equal(opened,n,why);opened=0}
click(true);expect(1,'in front');click(true);click(true);expect(2,'each click')
// Coming back: both orders of the two events, then a second click right away.
time=10000;active=false;active=true;became();time+=20;click(true);expect(0,'returns');time+=200;click(true);expect(1,'second click')
time=20000;active=false;click(true);active=true;time+=20;became();expect(0,'returns, other order');time+=200;click(true);expect(1,'second click, other order')
// Cmd+Tab back, then the Dock.
time=30000;became();time+=1500;click(true);expect(1,'after Cmd+Tab')
// `orca open` behind other apps must not turn a later return into a new window.
time=40000;active=false;click(true);time+=60000;active=true;became();time+=20;click(true);expect(0,'late return')
time+=5000;screen=at(500,400);click(true);expect(0,'orca open in front')
screen=at(500,760);click(false);expect(0,'only minimized windows');click(true);expect(1,'still works')
console.log('PASS dock position on each side, hidden Dock, second display, both event orders, Cmd+Tab, orca open, minimized')
