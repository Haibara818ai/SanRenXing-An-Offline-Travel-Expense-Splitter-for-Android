const assert=require('node:assert/strict')
const fs=require('node:fs')
const src=f=>fs.readFileSync('assets/'+f,'utf8')
const mount=new Function(src('ledger.js')+';'+src('ui.js')+';return mountTrips')()
const root={classList:{contains:()=>false},querySelector:()=>({scrollTop:0})}
const trip={name:'测试',names:['我','阿青'],bills:[]}
let saves=0
mount(root,[trip],()=>{saves++;return true})
const click=a=>root.onclick({target:{closest:()=>({dataset:{a}})}})
click('open:0')
function makeRow(){
  const classes=new Set()
  const row={classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)},
    style:{setProperty(){},removeProperty(){}},querySelector:()=>({offsetWidth:88}),
    contains:t=>t===child||t===row,setPointerCapture(){},open:()=>classes.has('revealed')}
  const child={closest:q=>q==='.swipe'?row:null}
  function event(type,x,y=100,target=child){
    root['on'+type]({type,target,pointerId:9,pointerType:'touch',isPrimary:true,button:0,clientX:x,clientY:y})
  }
  return {row,child,event}
}
const {row,child,event}=makeRow()
// A touch starts on a nested button. Loss of that button's implicit capture
// bubbles to the root before the next move or release on the enclosing row.
event('pointerdown',240)
event('pointermove',224)
event('lostpointercapture',224)
event('pointermove',155,104,row)
event('pointerup',149,104,row)
assert.ok(row.open(),'A child losing touch capture interrupted the swipe')
root.onclick({target:child,detail:1})
assert.ok(row.open(),'A synthetic click closed the action')
event('pointerdown',140)
event('pointermove',210)
event('pointerup',220)
assert.ok(!row.open())
event('pointerdown',240)
event('pointermove',231)
event('pointerup',165)
assert.ok(row.open(),'Fast swipe lost the final movement')
const second=makeRow()
second.event('pointerdown',240)
second.event('pointermove',182)
second.event('pointerup',175)
assert.ok(!row.open()&&second.row.open())
event('pointerdown',210)
event('pointermove',192,155)
event('pointerup',130,195)
assert.ok(!row.open()&&!second.row.open())
event('pointerdown',220)
event('pointermove',153)
event('pointercancel',153)
assert.ok(!row.open())
assert.equal(saves,0)
console.log('Verified touch capture transfer, fast swipe, auto-close, vertical scroll and cancellation')
