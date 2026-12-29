const assert=require('node:assert/strict')
const fs=require('node:fs')
const src=file=>fs.readFileSync('assets/'+file,'utf8')
const {Ledger:L,mountTrips}=new Function(src('ledger.js')+';'+src('ui.js')+';return {Ledger,mountTrips}')()
assert.equal(L.cents('12.3'),1230)
for(const s of ['0','1.234','NaN','-1','1e3','1000000000'])assert.equal(L.cents(s),0)
assert.deepEqual(L.shares(10000,{0:2,2:1,3:1}),{0:5000,2:2500,3:2500})
assert.deepEqual(L.shares(100,{0:1,1:1,3:1}),{0:34,1:33,3:33})
assert.throws(()=>L.shares(12,{}))
assert.throws(()=>L.shares(12,{0:0}))
for(let v=1;v<1000;v++){
  const a=L.shares(v,{0:1,3:20,5:9999})
  assert.equal(a[0]+a[3]+a[5],v)
}
const old=L.legacy({party:4,name:'四人',rows:[['2026-10-11',2,30000,3,0,'房间'],['2026-10-11',1,10000,1,2,'机票']]})
assert.deepEqual(old.names,['我','同行人 1','同行人 2','同行人 3'])
assert.equal(old.bills[0].review,true)
assert.deepEqual(L.total(old.bills),{personal:10000,paid:30000,due:20000,forecast:10000,forecastPersonal:10000,forecastDue:0})
old.bills[0].returned.push('2')
assert.equal(L.total(old.bills).due,10000)
assert.throws(()=>L.reconcile(old.bills[0],{weights:{0:1},value:30000,mode:1}))
assert.deepEqual(L.reconcile(old.bills[0],{weights:{0:2,2:1},value:30000,mode:1}).returned,['2'])
assert.deepEqual(L.total([{mode:1,value:99,weights:{1:1,2:1},returned:[]}]),{personal:0,paid:99,due:99,forecast:0,forecastPersonal:0,forecastDue:0})
let data=[]
const nodes={}
const rect=()=>({top:20,left:12,width:375,bottom:740})
const root={getBoundingClientRect:rect,insertAdjacentHTML(_,html){this.popup=html},append(){},classList:{contains:()=>false},querySelector:s=>nodes[s]??={focus(){},style:{},removeAttribute(){},classList:{add(){}},remove(){}},querySelectorAll:()=>[]}
const back=mountTrips(root,data,next=>{data=next;return true})
const click=a=>root.onclick({target:{closest:()=>({dataset:{a},setAttribute(){},focus(){},getBoundingClientRect:rect})}})
const input=(dataset,value)=>root.oninput({target:{dataset,value}})
const slide=(key,side)=>{
  const target={dataset:{slider:key},value:String(side),parentElement:{dataset:{}},setAttribute(){}}
  root.oninput({target})
  assert.equal(target.parentElement.dataset.side,side)
}
for(const name of ['杭州','上海']){
  click('members');input({field:'name'},name);click('person');click('saveTrip')
  assert.ok(nodes['.error'].textContent.includes('姓名'))
  input({person:'1'},'丽丽');click('person');input({person:'2'},'小明')
  click('saveTrip');back()
}
assert.deepEqual(data.map(t=>t.name),['上海','杭州'])
click('open:1');click('add');input({field:'input'},'120');click('pick:2')
slide('method',1);slide('estimated',1);click('category:7');click('palette');click('emoji:16');input({part:'2',unit:'percent'},'75')
click('saveBill');assert.equal(data[1].bills[0].icon,'🥢')
assert.equal(L.total(data[1].bills).forecast,12000)
click('bill:0');slide('estimated',0);click('saveBill')
assert.deepEqual(L.total(data[1].bills),{personal:3000,paid:12000,due:9000,forecast:0,forecastPersonal:0,forecastDue:0})
click('detail:due')
assert.doesNotMatch(root.innerHTML,/标记已还/)
assert.match(root.innerHTML,/class="swipe".*class="swipe-action"/s)
{
  const shown=new Set()
  const row={querySelector:()=>({offsetWidth:88}),classList:{contains:key=>shown.has(key),add:key=>shown.add(key),remove:key=>shown.delete(key)},style:{setProperty(){},removeProperty(){}},setPointerCapture(){}}
  const swipe=(dx,dy,end='pointerup')=>{
    const start={target:{closest:q=>q==='.swipe'?row:null},isPrimary:true,button:0,pointerId:1,clientX:200,clientY:100}
    root.onpointerdown(start)
    root.onpointermove({...start,clientX:200+dx,clientY:100+dy})
    root['on'+end]({...start,type:end})
    return shown.has('revealed')
  }
  assert.equal(swipe(75,0),false)
  assert.equal(swipe(-15,80),false)
  assert.equal(swipe(-14,0),false)
  assert.equal(swipe(-70,0,'pointercancel'),false)
  assert.equal(swipe(-70,0),true)
  assert.equal(swipe(60,0),false)
  assert.equal(swipe(-90,0),true)
  assert.equal(L.total(data[1].bills).due,9000)
  back()
  assert.equal(shown.has('revealed'),false)
  assert.equal(swipe(-80,0),true)
  const received={dataset:{a:'return:0:2'},closest:()=>received}
  root.onpointerdown({target:{closest:q=>q==='.swipe'?row:received},isPrimary:true,button:0,pointerId:2})
  root.onclick({target:received,detail:1})
  assert.equal(L.total(data[1].bills).due,0)
}
console.log('Verified vertical, short, cancelled and reversed swipes, explicit payment and back dismissal')
click('settle:1');click('return:0:2');assert.equal(L.total(data[1].bills).due,9000)
back();click('members');input({person:'2'},'小王');click('saveTrip')
assert.equal(data[1].names[2],'小王')
assert.equal(data[0].bills.length,0)
console.log('Verified creation order, named members, migration, shares, editing, repayment and undo')
back()
assert.ok(!/个人支出|待收款|总支出|未支付|人同行|笔记录/.test(root.innerHTML))
assert.ok(root.innerHTML.includes('scene-mountain'))
const amountsBefore=L.total(data[1].bills)
click('open:1')
for(const key of ['city','prairie','coast','mountain','aurora','canal','balloons','forest','beacon','terraces','desert']){
  click('members')
  click('scene:'+key)
  assert.ok(root.innerHTML.includes('postcard scene-'+key))
  click('saveTrip')
  assert.ok(root.innerHTML.includes('hero scene-'+key))
  assert.equal(data[1].cover,key)
  assert.equal(data[0].cover,undefined)
  back()
  assert.ok(root.innerHTML.includes('postcard scene-'+key))
  click('open:1')
}
click('members');click('scene:city');back()
assert.equal(data[1].cover,'desert')
assert.ok(root.innerHTML.includes('hero scene-desert'))
const photo='data:image/jpeg;base64,'+fs.readFileSync('assets/covers/coast.jpg').toString('base64')
const saved=JSON.parse(JSON.stringify(data))
saved[1].cover=photo
mountTrips(root,saved,()=>true)
assert.ok(root.innerHTML.includes(photo))
click('open:1');assert.ok(root.innerHTML.includes(photo))
assert.deepEqual(L.total(data[1].bills),amountsBefore)
console.log('Verified 11 covers, custom photo rendering, saving, cancellation and independent trip totals')

const equal={0:1,1:1,2:1}
const manual=[{id:'0',unit:'percent',n:5000},{id:'1',unit:'amount',n:6000}]
const parts=L.allocate(30000,equal,manual)
assert.deepEqual(parts,{0:15000,1:6000,2:9000})
assert.deepEqual(L.percentages(parts,30000,manual),{0:5000,1:2000,2:3000})
assert.deepEqual(L.allocate(40000,equal,manual),{0:20000,1:6000,2:14000})
assert.throws(()=>L.allocate(10000,equal,manual))
assert.throws(()=>L.allocate(10000,equal,[{id:'2',unit:'percent',n:10001}]))
assert.throws(()=>L.allocate(10000,equal,[{id:'1',unit:'amount',n:-1}]))
assert.deepEqual(L.revise(manual,'1','amount',null,3),manual.slice(0,1))
assert.deepEqual(L.revise(manual,'2','amount',4000,3).map(v=>v.id),['1','2'])
const sum=obj=>Object.values(obj).reduce((a,b)=>a+b,0)
for(const value of [1,2,3,7,49,50,100,101,12345,99999999999]){
  for(const n of [0,1,25,3333,5000,6667,9999,10000]){
    const edits=[{id:'1',unit:'percent',n}]
    const amounts=L.allocate(value,equal,edits)
    const ratios=L.percentages(amounts,value,edits)
    assert.equal(sum(amounts),value)
    assert.equal(sum(ratios),10000)
    assert.equal(ratios[1],n)
    assert.ok(Object.values(amounts).every(k=>Number.isSafeInteger(k)&&k>=0))
  }
}
const mixed=[
  {method:0,estimated:true,weights:equal,edits:manual,value:30000,returned:[]},
  {method:1,estimated:true,weights:{0:1,1:1},value:2000,returned:[]},
  {method:0,estimated:false,weights:{0:1},value:4500,returned:[]},
  {method:1,estimated:false,weights:equal,value:96000,returned:['1']},
  {mode:2,weights:{0:1},value:800,returned:[]}
]
assert.deepEqual(L.total(mixed),{paid:100500,personal:36500,due:32000,forecast:32800,forecastPersonal:16800,forecastDue:16000})
assert.equal(L.filtered(mixed).sum,133300)
assert.equal(L.filtered(mixed,{payment:'1',owner:'1',status:'0'}).sum,32000)
assert.equal(L.filtered(mixed,{payment:'0',owner:'1',status:'1'}).sum,6000)
assert.equal(L.filtered(mixed,{payment:'-1'}).sum,800)
assert.equal(L.filtered(mixed,{payment:'1',status:'1',owner:'2'}).rows.length,0)
assert.equal(L.filtered(mixed,{owner:'0'}).sum,53300)
assert.equal(L.filtered(mixed,{owner:'2'}).sum,41000)
const demo={name:'分摊',names:['我','甲','乙'],bills:[]}
let final
const close=mountTrips(root,[demo],items=>{final=items;return true})
click('open:0');click('add')
assert.ok(!/仅自己|全选|AA 均摊|按比例/.test(root.innerHTML))
assert.ok(root.innerHTML.indexOf('category:10')>root.innerHTML.indexOf('category:15'))
assert.ok(root.innerHTML.includes('data-a="pick:0" class="pick" aria-pressed="true"'))
assert.ok(root.innerHTML.includes('data-a="pick:1" class="pick" aria-pressed="false"'))
click('pick:1');click('pick:2')
input({field:'input'},'300')
input({part:'0',unit:'percent'},'50')
input({part:'1',unit:'amount'},'60')
slide('method',1);slide('estimated',1);click('saveBill')
assert.deepEqual(L.amounts(final[0].bills[0]).parts,parts)
assert.equal(final[0].bills[0].method,1)
assert.equal(final[0].bills[0].estimated,true)
assert.ok(!root.innerHTML.includes('分类统计'))
assert.doesNotMatch(root.innerHTML,/<select/)
click('filter:payment')
assert.match(root.popup,/现金.*信贷/)
close()
click('filter:status')
assert.match(root.popup,/已支付.*未支付/)
click('closeMenu')
click('filter:owner')
assert.match(root.popup,/aria-checked="true">全部出行人/)
click('choose:owner:1')
assert.doesNotMatch(root.innerHTML,/甲的份额|整笔金额/)
assert.match(root.innerHTML,/data-a="bill:0".*<span>总计<\/span><b class="num">¥60\.00<\/b><\/div><\/div><div class="footer"/s)
click('bill:0');slide('estimated',0);click('saveBill')
assert.equal(L.total(final[0].bills).paid,30000)
assert.equal(L.total(final[0].bills).forecast,0)
assert.deepEqual(L.amounts(final[0].bills[0]).parts,parts)
click('bill:0');click('pick:2');click('saveBill')
assert.deepEqual(L.amounts(final[0].bills[0]).parts,{0:15000,1:15000})
close()
assert.ok(!root.innerHTML.includes('个人支出'))
console.log('Verified independent switches, intersection filters, forecast metrics, mixed splits, rounding and persistence')
const sample={name:'大理环海自驾',names:['我','小满','阿哲','林林'],bills:[
 {value:96000,method:1,weights:equal,returned:[]},
 {value:8600,method:0,weights:{0:1,2:1},returned:['2']},
 {value:24000,method:1,estimated:true,weights:{0:1,1:1,2:1,3:1},returned:[]},
 {value:14500,method:0,weights:{0:1},returned:[]}
].map(b=>({day:'2026-12-27',cat:0,icon:'🚄',note:'',...b}))}
mountTrips(root,[sample],()=>true)
assert.ok(root.innerHTML.includes('<h1>我的旅程</h1>'))
click('open:0')
assert.ok(root.innerHTML.includes('</svg><span>我的旅程</span>'))
const card=root.innerHTML.split('class="hero ')[1].split('class="line subhead"')[0]
assert.doesNotMatch(card,/未支付|已付款|待回款/)
assert.equal(card.split('class="forecast">+ ').length-1,3)
for(const [key,label,now,later] of [['personal','个人支出','508.00','60.00'],['paid','总支出','1,191.00','240.00'],['due','待收款','640.00','180.00']]){
  const metric=card.split('data-a="detail:'+key+'"')[1].split('</button>')[0]
  assert.ok(metric.includes(label)&&metric.includes('¥'+now)&&metric.includes('+ ¥'+later))
  click('detail:'+key)
  assert.ok(root.innerHTML.includes('</svg><span>大理环海自驾</span>'))
  if(key==='due'){
    assert.doesNotMatch(root.innerHTML,/已还/)
    assert.match(root.innerHTML,/data-a="settle:1"[^>]*>已收款/)
  }
  assert.ok(root.innerHTML.includes('<h1>'+label+'</h1>')&&root.innerHTML.includes('+ ¥'+later))
  click('back')
}
console.log('Verified three card labels, amounts, plus signs and detail links')
let entryData
mountTrips(root,[sample],items=>{entryData=items;return true})
click("open:0");click("add")
assert.match(root.innerHTML,/placeholder="G13（北京南-上海虹桥）"/)
assert.doesNotMatch(root.innerHTML,/勾选同行人后|placeholder="选填"/)
assert.equal(root.innerHTML.match(/type="range"/g).length,2)
assert.doesNotMatch(root.innerHTML,/用键盘输入|自选表情|role="switch"/)
input({field:'input'},'880')
slide('method',1);slide('estimated',1)
click('category:2')
assert.match(root.innerHTML,/value="酒店"/)
assert.match(root.innerHTML,/aria-label="选择项目表情"[^>]*><span>🏨/)
input({field:'project'},'洱海民宿')
input({field:'note'},'含早餐')
click('category:3')
assert.match(root.innerHTML,/value="洱海民宿"/)
assert.match(root.innerHTML,/aria-label="选择项目表情"[^>]*><span>🚗/)
click('category:2');click('palette');click('emoji:16')
click('saveBill')
const item=entryData[0].bills.find(b=>b.project==='洱海民宿')
assert.ok(item&&item.cat===2&&item.note==='含早餐'&&item.icon==='🥢'&&item.estimated&&item.method===1)
click('bill:'+entryData[0].bills.indexOf(item))
assert.match(root.innerHTML,/value="洱海民宿"/)
assert.match(root.innerHTML,/value="含早餐"/)
click('category:2')
assert.match(root.innerHTML,/aria-label="选择项目表情"[^>]*><span>🏨/)
console.log('Verified sliders, category defaults, custom titles, emoji selection and saved notes')
for(const count of [1,2,3,4,5,6,12]){
  const names=['我','小满','阿哲','林林','佳宜','洁','李','朱','陈','任','张','周'].slice(0,count)
  names.splice(1,0,null)
  mountTrips(root,[{...sample,names,bills:[]}],()=>true)
  click('open:0')
  const strip=root.innerHTML.split('class="names"')[1].split('</button>')[0]
  assert.equal((strip.match(/class="avatar /g)||[]).length,Math.min(count,4))
  assert.equal(strip.includes('avatar more'),count>4)
  assert.equal((strip.match(/<circle /g)||[]).length,count>4?3:0)
  assert.equal(strip.includes('>林</span>'),count===4)
  assert.ok(strip.includes('>'+count+' 人</span>'))
  click('members')
  assert.equal((root.innerHTML.match(/data-person=/g)||[]).length,count-1)
}
console.log('Verified avatar counts, overflow dots, hidden names and full editor access')

{
  let updated
  mountTrips(root,[sample],items=>{updated=items[0];return true})
  click('open:0')
  assert.equal(root.innerHTML.match(/data-a="pay:/g).length,1)
  click('detail:due')
  assert.doesNotMatch(root.innerHTML,/settle:2|预计|data-a="return:2:/)
  assert.equal(root.innerHTML.match(/>未支付</g).length,3)
  assert.match(root.innerHTML,/¥320.00<small>\+ ¥60.00/)
  click('settle:1')
  assert.doesNotMatch(root.innerHTML,/未支付/)
  click('back')
  click('filter:status');click('choose:status:1')
  assert.match(root.innerHTML,/class="swipe payment".*data-a="pay:2"/s)
  const shown=new Set()
  let shift
  const row={querySelector:()=>({offsetWidth:88}),classList:{add:key=>shown.add(key),remove:key=>shown.delete(key)},style:{setProperty:(_,v)=>shift=v,removeProperty(){}},setPointerCapture(){}}
  const start={target:{closest:q=>q==='.swipe'?row:null},isPrimary:true,button:0,pointerId:3,clientX:210,clientY:80}
  root.onpointerdown(start)
  root.onpointermove({...start,clientX:135})
  assert.equal(shift,'-75px')
  root.onpointerup({...start,type:'pointerup'})
  assert.ok(shown.has('revealed'))
  assert.equal(updated,undefined)
  const action={dataset:{a:'pay:2'},closest:()=>action}
  root.onpointerdown({...start,target:{closest:q=>q==='.swipe'?row:action}})
  root.onclick({target:action,detail:1})
  assert.deepEqual(updated.bills[2],{...sample.bills[2],estimated:false})
  assert.equal(L.total(updated.bills).paid,143100)
  assert.equal(L.total(updated.bills).due,82000)
  assert.match(root.innerHTML,/暂无相关记录/)
  click('detail:due')
  assert.match(root.innerHTML,/data-a="return:2:1"/)
  assert.doesNotMatch(root.innerHTML,/未支付/)
  mountTrips(root,[{...sample,bills:[{...sample.bills[2],method:-1}]}],()=>{throw Error('Missing payment method')})
  click('open:0');click('pay:0')
  assert.match(root.innerHTML,/补选|待补选/)
}
console.log('Verified mixed unpaid shares, left swipe payment, filters and legacy payment method prompt')
