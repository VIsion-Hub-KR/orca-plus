import assert from 'node:assert/strict'
import { equalizeTabGroupSizes as eq } from './source/src/shared/workspace-layout/tab-groups/tab-group-layout-tree'
const leaf = (groupId:string)=>({type:'leaf',groupId})
const split = (direction:string,first:any,second:any)=>({type:'split',direction,first,second,ratio:0.72})
for(const axis of ['horizontal','vertical']){
 const other = axis==='horizontal'?'vertical':'horizontal'
 const a=split(other,leaf('a'),leaf('b'))
 const b=split(axis,leaf('c'),leaf('d'))
 const three=split(axis,a,b)
 const result=eq(three,axis)
 assert.equal(result.ratio,1/3)
 assert.equal(result.first.ratio,0.72)
 assert.equal(result.second.ratio,0.5)
 assert.equal(three.ratio,0.72)
 const six=eq(split(axis,three,three),axis)
 assert.equal(six.ratio,0.5)
 assert.equal(six.second.ratio,1/3)
}
console.log('PASS layout horizontal vertical')

import { expandGroupWidth as expand, sameGroupLayout } from './source/src/shared/workspace-layout/tab-groups/expand-group-width'
function widths(node:any,width:number):number[]{
 if(node.type==='leaf')return [width]
 const space=width-1
 return [...widths(node.first,space*node.ratio),...widths(node.second,space*(1-node.ratio))]
}
const near=(a:number,b:number)=>assert(Math.abs(a-b)<0.01, a+' vs '+b)
for(const n of [2,3,5,10]){
 let tree:any=leaf(String(n-1))
 for(let i=n-2;i>=0;i--)tree=split('horizontal',leaf(String(i)),tree)
 tree=eq(tree,'horizontal')
 const w=2000, before=widths(tree,w)
 const original=JSON.stringify(tree)
 for(let i=0;i<n;i++){
   const result=expand(tree,String(i),w,new Map())
   const after=widths(result,w)
   near(after[i],n===2?(w-1)*0.85:2*before[i])
   near(after.reduce((a,b)=>a+b,0)+n-1,w)
   assert(after.every(x=>x>=96-0.01))
   assert.equal(JSON.stringify(tree),original)
   assert(sameGroupLayout(result,JSON.parse(JSON.stringify(result))))
   assert(!sameGroupLayout(tree,result))
   if(i>0&&i<n-1){
     near(after.slice(0,i).reduce((a,b)=>a+b,0),before.slice(0,i).reduce((a,b)=>a+b,0)-before[i]/2)
   }
 }
}
const pair = eq(split('horizontal',leaf('a'),leaf('b')),'horizontal')
assert.equal(expand(pair,'a',180,new Map()),pair)
assert.equal(expand(pair,'x',1000,new Map()),pair)
near(widths(expand(pair,'a',1001,new Map([['',355]])),1001)[1],355)
const stacked=split('vertical',leaf('a'),leaf('b'))
const mixed=eq(split('horizontal',stacked,leaf('c')),'horizontal')
const changed=expand(mixed,'a',1201,new Map())
assert.equal(changed.first.ratio,0.72)
assert.equal(changed.first.second.groupId,'b')
assert.equal(changed.ratio,0.85)
assert.equal(expand(stacked,'a',1201,new Map()),stacked)
console.log('PASS expand 2/3/5/10 all positions, floors, stacked, untouched source')
for(const n of [2,3,5,10]){
 let tree:any=leaf(String(n-1))
 for(let i=n-2;i>=0;i--)tree=split('horizontal',leaf(String(i)),tree)
 tree=eq(tree,'horizontal')
 const w=2000, before=widths(tree,w)
 for(let i=0;i<n;i++){
   const after=widths(expand(tree,String(i),w,new Map(),3),w)
   if(n>=5)near(after[i],before[i]*3)
   else assert(after[i]<before[i]*3&&after[i]>before[i])
   near(after.reduce((a,b)=>a+b,0)+n-1,w)
   assert(after.every(x=>x>=96-0.01))
 }
}
console.log('PASS triple expansion 2/3/5/10 and minimum widths')
