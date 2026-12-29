const assert=require('node:assert/strict')
const fs=require('node:fs')
const src=['ledger','ui','start'].map(x=>fs.readFileSync('assets/'+x+'.js','utf8')).join('\n')
const boot=new Function('TravelStore','document','window',src)
const bill={cat:2,day:'2026-12-29',method:0,icon:'🏨',project:'山景房',value:60000,weights:{0:1,1:1},partial:{1:5000},estimated:false,note:'',returned:[]}
let disk=JSON.stringify([{name:'大理',names:['我','小满'],bills:[bill]}]),flag={},reject=false
const store={read:()=>disk,write:s=>{if(reject)return false;disk=s;return true},enabled:k=>!!flag[k],protect:(k,v)=>flag[k]=v,beta:()=>true}
let nodes={},root,win
const node=q=>nodes[q]??={value:'',scrollTop:0,remove(){},style:{},focus(){}}
function start(){
  nodes={}
  root={classList:{contains:()=>false},querySelector:node,querySelectorAll:()=>[],insertAdjacentHTML(){}}
  win={TravelStore:store}
  boot(store,{getElementById:()=>root},win)
  assert.match(root.innerHTML,/我的旅程/)
}
const run=(...actions)=>actions.forEach(a=>root.onclick({target:{closest:()=>({dataset:{a}})}}))
const text=name=>{node('.pref-text').value=name}
const state=()=>JSON.parse(disk)
const input=(field,value)=>root.oninput({target:{dataset:{field},value}})
start()
run('settings','pref:nick');text('小海');run('savePref','pref:friends','editPref:-1')
text('小林');run('tone:5','savePref','back','pref:payment','option:1','back','pref:mode','option:2','back','pref:hue','option:1','back','pref:hide','pref:lock','pref:mask','pref:haptic')
assert.deepEqual(flag,{lock:true,mask:true})
assert.equal(state().prefs.haptic,false)
assert.deepEqual(state().trips[0].bills,[bill])
start()
assert.doesNotMatch(root.innerHTML,/300.00/)
run('members','friendPick:0')
assert.match(root.innerHTML,/小海/)
assert.match(root.innerHTML,/avatar a5/)
input('name','上海')
run('saveTrip','add')
input('input','25.5')
run('saveBill')
assert.equal(state().trips[0].bills[0].method,1)
assert.deepEqual(state().trips[0].names,['我','小林'])
run('back','settings','pref:types','visibility:1','moveType:1','editPref:-1')
text('伴手礼');run('symbol:2','savePref')
const c=state().prefs.types.find(x=>x.name==='伴手礼')
assert.equal(c.icon,'🏨')
run('back','back','open:0','add')
assert.doesNotMatch(root.innerHTML,/category:1"/)
run('category:'+c.id)
input('input','100')
run('saveBill','back','settings','pref:types','resetTypes','confirm')
assert.equal(state().trips[0].bills[0].project,'伴手礼')
run('back','back','open:1','bill:0','delete','confirm')
assert.equal(state().trips[1].bills.length,0)
assert.deepEqual(state().prefs.bin[0].bill,bill)
run('members','delete','confirm')
start()
run('settings','pref:trash','recover:1')
assert.equal(state().trips.length,1)
run('recover:0','recover:0')
assert.deepEqual(state().trips[1].bills,[bill])
assert.deepEqual(state().prefs.bin,[])
run('back','back','open:1','bill:0','delete')
reject=true
run('confirm')
assert.deepEqual(state().trips[1].bills,[bill])
reject=false
run('delete','confirm')
const data=state()
data.prefs.bin[0].at=Date.now()-31*86400000
disk=JSON.stringify(data)
start()
assert.equal(state().prefs.bin.length,0)
assert.equal(state().prefs.mode,2)
assert.equal(state().prefs.hue,1)
console.log('Verified Beta 2 upgrade, saved preferences, reusable travelers, categories, trash, retention and rollback')
