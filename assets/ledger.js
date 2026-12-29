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
    for(const k in parts)if(k!=='0'&&!b.returned.includes(k))due+=parts[k]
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
  function reconcile(old,next){
    next.returned=[]
    allocate(next.value,next.weights,next.edits)
    if(!old||!old.returned.length)return next
    const before=amounts(old).parts,after=amounts(next).parts
    if(planned(next)||old.returned.some(k=>before[k]!==after[k]))throw Error('请先在「待收款」的「已收款」中撤销对应记录')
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
  return {categories,icons,methods,method,planned,filtered,revise,allocate,percentages,cents,money,shares,amounts,total,reconcile,legacy}
})()
