const Ledger = (() => {
  const categories = ['车票','机票','酒店','租车','油费','通行费','门票','餐饮','打车','购物','其他','停车','地铁','饮品','娱乐','保险']
  const icons = ['🚄','✈️','🏨','🚗','⛽','🛣️','🎫','🍜','🚕','🛍️','📦','🅿️','🚇','☕','🎡','🛡️']
  const methods = ['现金','信贷']
  const cents = s => /^[0-9]{1,9}([.][0-9]{1,2})?$/.test(s) ? Math.round(Number(s)*100) : 0
  const money = n => '¥'+(n/100).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2})
  // Allocate whole cents by largest remainder, preserving member order for ties.
  function shares(value,weights){
    const list=Object.keys(weights)
    if(!Number.isSafeInteger(value)||value<=0||value>99999999999||!list.length) throw Error('请填写金额并选择分摊人')
    const sum=list.reduce((s,k)=>s+weights[k],0)
    const parts={},rank=[]
    let left=value
    for(const k of list){
      const w=weights[k]
      if(!Number.isInteger(w)||w<1||w>9999) throw Error('比例请填写 1 到 9999 的整数')
      const product=value*w
      parts[k]=Math.floor(product/sum)
      left-=parts[k]
      rank.push({k,r:product%sum})
    }
    rank.sort((a,b)=>b.r-a.r||Number(a.k)-Number(b.k))
    for(let i=0;i<left;i++) parts[rank[i].k]++
    return parts
  }
  // A manual change pins that field. Leave one participant to absorb the balance.
  function revise(edits,id,unit,n,count){
    const kept=edits.filter(item=>item.id!==id)
    if(n==null)return kept
    if(count<2)throw Error('只有一人参与时，自动承担全部金额')
    return kept.concat({id,unit,n}).slice(1-count)
  }
  function allocate(value,weights,edits=[]){
    const keys=Object.keys(weights)
    if(!keys.length)throw Error('请至少选择一位分摊人')
    if(!edits.length)return shares(value,weights)
    let left=value,rate=0
    const parts={},remaining={...weights}
    const percents={}
    for(const {id,unit,n} of edits){
      if(!remaining[id]||!Number.isSafeInteger(n)||n<0)throw Error('请检查分摊数值')
      delete remaining[id]
      if(unit==='percent'){
        rate+=n
        if(rate>10000)throw Error('合计比例不能超过 100%')
        percents[id]=n
      }else{
        parts[id]=n
        left-=n
      }
    }
    if(left<0||value*rate>left*10000)throw Error('指定的份额超过总额，请调小或清空一个输入框')
    // Round the percentage group once, then distribute any cents by remainder.
    const target=Math.round(value*rate/10000)
    const order=Object.keys(percents).sort((a,b)=>(value*percents[b])%10000-(value*percents[a])%10000||a-b)
    let bonus=target
    for(const k of order){
      parts[k]=Math.floor(value*percents[k]/10000)
      bonus-=parts[k]
    }
    for(let i=0;i<bonus;i++)parts[order[i]]++
    left-=target
    if(!Object.keys(remaining).length)throw Error('请保留一人自动分配余额')
    if(left)Object.assign(parts,shares(left,remaining))
    else for(const k in remaining)parts[k]=0
    return parts
  }
  function percentages(parts,value,edits=[]){
    // Keep entered percentages exact even if a half-cent went to one member.
    const out={},rank=[]
    let available=10000,base=value
    for(const {id,unit,n} of edits){
      if(unit!=='percent')continue
      out[id]=n
      available-=n
      base-=parts[id]
    }
    const keys=Object.keys(parts).filter(k=>out[k]==null)
    let extra=available
    for(const k of keys){
      const product=(base?parts[k]:1)*available
      const denominator=base||keys.length
      out[k]=Math.floor(product/denominator)
      extra-=out[k]
      rank.push([k,product%denominator])
    }
    rank.sort((a,b)=>b[1]-a[1]||a[0]-b[0])
    for(let i=0;i<extra;i++)out[rank[i][0]]++
    return out
  }
  const planned=b=>b.estimated??(b.mode===2)
  const method=b=>b.method??(b.mode===2?-1:b.mode)
  function amounts(b){
    const parts=allocate(b.value,b.weights,b.edits)
    const mine=parts[0]||0
    const future=planned(b)
    let due=0
    for(const k in parts)if(k!=='0')due+=parts[k]-collected(b,k,parts[k])
    return {parts,personal:future?0:mine,paid:future?0:b.value,due:future?0:due,
      forecast:future?b.value:0,forecastPersonal:future?mine:0,forecastDue:future?due:0}
  }
  function total(bills){
    const result={personal:0,paid:0,due:0,forecast:0,forecastPersonal:0,forecastDue:0}
    for(const b of bills){
      const a=amounts(b)
      for(const key in result)result[key]+=a[key]
    }
    return result
  }
  function filtered(bills,{payment='',status='',owner=''}={}){
    let paid=0,forecast=0
    const rows=[]
    bills.forEach((b,i)=>{
      if(payment!==''&&String(method(b))!==payment)return
      if(status!==''&&String(+planned(b))!==status)return
      if(owner!==''&&!b.weights[owner])return
      const a=amounts(b)
      const value=owner===''?b.value:a.parts[owner]
      if(planned(b))forecast+=value
      else paid+=value
      rows.push({b,i,a,value})
    })
    return {rows,paid,forecast,sum:paid+forecast}
  }
  // Keep legacy fully settled shares readable without migrating the whole ledger.
  function collected(b,k,share){
    return b.returned.includes(k)?share:(b.partial?.[k]||0)
  }
  function statement(t,k){
    const rows=[]
    let paid=0,received=0,unpaid=0
    t.bills.forEach((b,i)=>{
      const share=amounts(b).parts[k]
      if(!share)return
      const got=collected(b,k,share),pending=planned(b)
      if(pending)unpaid+=share
      else{paid+=share;received+=got}
      rows.push({i,b,share,got,pending,left:pending?0:share-got})
    })
    return {rows,paid,received,unpaid,due:paid-received}
  }
  function receive(t,k,selected,value){
    const rows=statement(t,k).rows.filter(r=>r.left&&selected.includes(r.i))
    if(!k||k==='0'||!Number.isSafeInteger(value)||value<=0||value>rows.reduce((s,r)=>s+r.left,0))
      throw Error('请输入大于零且不超过所选余额的金额')
    // Settle older expenses first. The caller persists the entire change atomically.
    for(const r of rows.reverse()){
      const n=Math.min(r.left,value)
      if(n===r.left){
        r.b.returned.push(k)
        if(r.b.partial)delete r.b.partial[k]
      }else{
        r.b.partial={...r.b.partial,[k]:r.got+n}
      }
      value-=n
      if(!value)break
    }
  }
  function unpack(json){
    const data=JSON.parse(json)
    const check=ok=>{if(!ok)throw Error('备份格式或账单数据不正确')}
    const str=(v,n)=>typeof v==='string'&&v.length<=n
    const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)
    check(data?.app==='SanRenXing'&&data.version===1&&Array.isArray(data.trips)&&data.trips.length)
    for(const t of data.trips){
      check(obj(t)&&str(t.name,200)&&t.name.trim()&&Array.isArray(t.names)&&t.names[0]==='我'&&Array.isArray(t.bills))
      check(t.names.every(n=>n===null||str(n,100)&&n.trim()))
      check(t.cover==null||typeof t.cover==='string'&&/^(?:[a-z]+|data:image\/jpeg;base64,[A-Za-z0-9+/]+=*)$/.test(t.cover))
      const member=k=>typeof k==='string'&&/^(0|[1-9]\d*)$/.test(k)&&!!t.names[k]
      let sum=0
      for(const b of t.bills){
        check(obj(b)&&Number.isInteger(b.cat)&&categories[b.cat]&&str(b.icon,128)&&str(b.note,2000)&&
          (b.project==null||str(b.project,500))&&str(b.day,12)&&/^\d{4,6}-\d\d-\d\d$/.test(b.day))
        check([0,1,-1].includes(method(b))&&typeof planned(b)==='boolean'&&(planned(b)||method(b)!==-1))
        check(Number.isSafeInteger(b.value)&&b.value>0&&b.value<=99999999999&&Number.isSafeInteger(sum+=b.value))
        check(obj(b.weights)&&Object.entries(b.weights).every(([id,w])=>member(id)&&Number.isInteger(w)&&w>0&&w<=9999))
        check(b.edits===undefined||Array.isArray(b.edits)&&b.edits.every(e=>member(e.id)&&['percent','amount'].includes(e.unit)))
        const parts=allocate(b.value,b.weights,b.edits)
        check(Array.isArray(b.returned)&&b.returned.every(k=>member(k)&&k!=='0'&&parts[k]>0)&&new Set(b.returned).size===b.returned.length)
        check(b.partial===undefined||obj(b.partial)&&Object.entries(b.partial).every(([k,n])=>
          member(k)&&k!=='0'&&!b.returned.includes(k)&&Number.isSafeInteger(n)&&n>0&&n<parts[k]))
        check(!planned(b)||(!b.returned.length&&!Object.keys(b.partial||{}).length))
      }
    }
    return data.trips
  }
  function reconcile(old,next){
    next.returned=[]
    allocate(next.value,next.weights,next.edits)
    if(!old)return next
    const locked=old.returned.concat(Object.keys(old.partial||{}))
    if(!locked.length)return next
    const before=amounts(old).parts,after=amounts(next).parts
    if(planned(next)||locked.some(k=>before[k]!==after[k]))throw Error('请先在「待收款」的「已收款」中撤销对应记录')
    if(old.partial)next.partial={...old.partial}
    next.returned=old.returned.slice()
    return next
  }
  function legacy(t){
    const names=Array.from({length:t.party},(_,i)=>i?'同行人 '+i:'我')
    const bills=t.rows.map(([day,cat,value,count,mode,note])=>{
      const weights={}
      for(let i=0;i<count;i++)weights[i]=1
      return {day,cat,value,mode,note,weights,returned:[],icon:icons[cat],review:count>1}
    })
    return {name:t.name,names,bills}
  }
  return {collected,statement,receive,unpack,categories,icons,methods,method,planned,filtered,revise,allocate,percentages,cents,money,shares,amounts,total,reconcile,legacy}
})()
