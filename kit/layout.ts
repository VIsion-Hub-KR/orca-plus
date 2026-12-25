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
