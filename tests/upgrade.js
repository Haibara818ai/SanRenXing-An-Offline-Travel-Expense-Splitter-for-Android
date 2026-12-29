const assert = require('node:assert/strict')
const fs = require('node:fs')
const source = ['ledger','ui','start'].map(name=>fs.readFileSync('assets/'+name+'.js','utf8')).join('\n')
const launch = new Function('TravelStore','document','window',source)
const old = [{
  name:'旧账 · 大理', names:['我', '小满', null, '阿哲'],
  cover:'data:image/jpeg;base64,'+fs.readFileSync('assets/covers/coast.jpg').toString('base64'),
  bills:[
    {day:'2026-12-28',cat:2,project:'山景房',note:'含早',icon:'🏨',value:36000,method:1,estimated:false,weights:{0:1,1:1,3:1},edits:[{id:'1',unit:'amount',n:9000}],returned:['1']},
    {day:'2026-12-27',cat:0,project:'返程',note:'',icon:'🚄',value:7800,method:0,estimated:true,weights:{0:1,3:1},edits:[],returned:[]}
  ]
},{name:'青海',names:['我'],cover:'mountain',bills:[]}]
let disk=JSON.stringify(old),writes=0
const store={read:()=>disk,write:s=>{writes++;disk=s;return true}}
function start(){
  const root={classList:{contains:()=>false},querySelector:()=>({scrollTop:0}),querySelectorAll:()=>[]}
  launch(store,{getElementById:()=>root},{})
  return {root,click:a=>root.onclick({target:{closest:()=>({dataset:{a}})}})}
}
let app=start()
assert.equal(writes,0)
assert.ok(app.root.innerHTML.includes(old[0].cover))
app.click('open:0')
assert.ok(app.root.innerHTML.includes('山景房'))
app.click('pay:1')
assert.equal(writes,1)
old[0].bills[1].estimated=false
assert.deepEqual(JSON.parse(disk),old)
app=start()
app.click('open:0')
assert.doesNotMatch(app.root.innerHTML,/data-a="pay:1"/)
assert.equal(writes,1)
app.click('back')
app.click('settings')
app.click('pref:hide')
assert.deepEqual(JSON.parse(disk).trips,old)
assert.equal(JSON.parse(disk).format,2)
app=start()
assert.match(app.root.innerHTML,/••••••/)
app.click('open:0')
assert.match(app.root.innerHTML,/山景房/)
assert.deepEqual(JSON.parse(disk).trips,old)
assert.equal(writes,2)
disk='[{"name":'
assert.match(start().root.textContent,/账本加载失败/)
assert.equal(writes,2)
assert.equal(disk,'[{"name":')
console.log('Verified snapshot reopening, subsequent edit, restart and failed-load protection')
