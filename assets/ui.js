function mountTrips(root,trips,persist,previewEntry=false){
  const {icons,categories,methods,method,planned,filtered,allocate,revise,percentages,cents,money,amounts,total,reconcile}=Ledger
  const $=q=>root.querySelector(q)
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
  const clone=obj=>JSON.parse(JSON.stringify(obj))
  const today=()=>{const d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
  let index=-1,view='home',filter={payment:'',status:'',owner:''},settleTab=0,draft=null,editing=-1,confirmAction=null
  const trip=()=>trips[index]
  const ids=t=>Object.keys(t.names).filter(k=>t.names[k]!==null)
  const btn=(a,s,c='',extra='')=>`<button type="button" data-a="${a}" class="${c}" ${extra}>${s}</button>`
  const arrow='<span class="arrow" aria-hidden="true">›</span>'
  const av=(t,k)=>`<span class="avatar a${k%4}">${esc(Array.from(t.names[k].trim())[0]||'·')}</span>`
  const group=s=>`<div class="group">${s}</div>`
  const caption=s=>`<h2 class="caption">${s}</h2>`
  const segment=(name,list,n)=>`<div class="segment">${list.map((s,i)=>btn(name+':'+i,s,n===i?'on':'','aria-pressed="'+(n===i)+'"')).join('')}</div>`
  const link=(a,label)=>btn(a,label,'link')
  const backBtn=label=>btn('back','<svg width="12" height="22" viewBox="0 0 12 22" aria-hidden="true"><path d="M10 2L1 11L10 20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>'+esc(label)+'</span>','back-link')
  const title=(s,r='')=>`<div class="heading"><h1>${s}</h1>${r}</div>`
  const empty=s=>group(`<div class="row center muted">${s}</div>`)
  function memberList(t){
    const members=ids(t),more=members.length>4
    const faces=members.slice(0,more?3:4).map(k=>av(t,k)).join('')
    const dots=more?'<span class="avatar more" aria-hidden="true"><svg width="16" height="4" viewBox="0 0 16 4" fill="currentColor"><circle cx="2" cy="2" r="1.6"/><circle cx="8" cy="2" r="1.6"/><circle cx="14" cy="2" r="1.6"/></svg></span>':''
    return btn('members',faces+dots+`<span>${members.length} 人</span>`,'names',`aria-label="编辑同行人，共 ${members.length} 人"`)
  }
  let depth=-1
  function layout(left,center,right,body,footer='',scroll=0){
    openedRow=drag=suppressClick=null
    const next=draft?3:view==='home'?0:view==='trip'?1:2
    const motion=depth<0||depth===next?'':next===3?' rise':depth===3?' reveal':next>depth?' push':' pop'
    depth=next
    root.innerHTML=`<div class="nav">${left||'<span></span>'}<strong>${center}</strong>${right||'<span></span>'}</div><div class="error" role="alert"></div><div class="scroller${motion}">${body}</div>${footer?'<div class="footer">'+footer+'</div>':''}`
    $('.scroller').scrollTop=scroll
  }
  function fail(s){$('.error').textContent=s}
  function ask(s,run){
    confirmAction=run
    root.insertAdjacentHTML('beforeend',`<div class="notice"><div class="alert" role="alertdialog"><strong>确认删除？</strong><p>${s}</p>${link('dismiss','取消')}${btn('confirm','删除','danger')}</div></div>`)
  }
  function commit(items,next){
    if(!persist(items)){fail('未能保存，请检查剩余空间后重试');return}
    trips=items
    draft=null
    next()
  }
  function replace(t,next){
    const items=trips.slice()
    if(index<0)items.unshift(t)
    else items[index]=t
    commit(items,next)
  }
  function open(i){
    index=i;view=i<0?'home':'trip';filter={payment:'',status:'',owner:''};settleTab=0;draft=null;render()
  }
  const scenes={mountain:'山川',city:'城市',desert:'沙漠',prairie:'草原',coast:'海岸沙滩',aurora:'极光',canal:'水乡',balloons:'热气球',forest:'秋林',beacon:'灯塔',terraces:'梯田'}
  const isPhoto=s=>typeof s==='string'&&/^data:image[/]jpeg;base64,[A-Za-z0-9+/]+=*$/.test(s)
  function scene(t){
    if(isPhoto(t.cover))return 'custom'
    return Object.hasOwnProperty.call(scenes,t.cover)?t.cover:'mountain'
  }
  function imageLayer(t){
    return scene(t)==='custom'?`<img class="photo" alt="" src="${t.cover}">`:''
  }
  function coverCard(t,i){
    const name=t.name.trim()||'旅程名称'
    const content=imageLayer(t)+`<span class="trip-name">${esc(name)}</span><span class="personal"><span class="num">${money(total(t.bills).personal)}</span></span>`
    const style='hero postcard scene-'+scene(t)
    return i==null?`<div class="${style}">${content}</div>`:btn('open:'+i,content,style)
  }
  function home(){
    const list=trips.map(coverCard).join('')
    layout('','','',title('我的旅程')+(list||empty('新建旅程，和朋友一起记账')),btn('members','＋ 新建旅程','primary'))
  }
  const labels={personal:'个人支出',paid:'总支出',due:'待收款'}
  const forecastKey={personal:'forecastPersonal',paid:'forecast',due:'forecastDue'}
  function hero(a){
    const metric=k=>btn('detail:'+k,`<small>${labels[k]}　›</small><span class="metric"><span class="num">${money(a[k])}</span><span class="forecast">+ ${money(a[forecastKey[k]])}</span></span>`,k==='personal'?'big':'')
    return `<div class="hero scene-${scene(trip())}">${imageLayer(trip())}${metric('personal')}<div class="pair">${metric('paid')}${metric('due')}</div></div>`
  }
  function covers(){
    const selected=scene(draft)
    const options=Object.keys(scenes).map(k=>btn('scene:'+k,`<span class="swatch scene-${k}"></span><span>${scenes[k]}</span>`,'tile','aria-pressed="'+(k===selected)+'"')).join('')
    const upload=btn('upload',`<span class="swatch local">${selected==='custom'?imageLayer(draft):'＋'}</span><span>${selected==='custom'?'更换照片':'自选照片'}</span>`,'tile','aria-pressed="'+(selected==='custom')+'"')
    return caption('旅程封面')+coverCard(draft)+`<div class="choices">${options}${upload}</div><input type="file" accept="image/*" hidden class="file">`
  }
  let photoRequest=0
  function selectCover(data){
    if(!draft?.bills)return
    if(!isPhoto(data))return fail('未能读取照片，请换一张图片再试')
    draft.cover=data
    tripForm()
  }
  if(typeof window!=='undefined'&&window.TravelStore){
    window.onTripPhoto=(id,data)=>{if(id===photoRequest)selectCover(data)}
  }
  root.onchange=async e=>{
    const file=e.target.files?.[0]
    if(!file||!draft?.bills)return
    const editingTrip=draft
    const url=URL.createObjectURL(file)
    try{
      const image=new Image()
      image.src=url
      await image.decode()
      if(draft!==editingTrip)return
      const canvas=document.createElement('canvas')
      canvas.width=960;canvas.height=480
      const context=canvas.getContext('2d')
      const scale=Math.max(960/image.naturalWidth,480/image.naturalHeight)
      const w=image.naturalWidth*scale,h=image.naturalHeight*scale
      context.drawImage(image,(960-w)/2,(480-h)/2,w,h)
      selectCover(canvas.toDataURL('image/jpeg',.84))
    }catch(err){if(editingTrip===draft)selectCover(null)}
    finally{URL.revokeObjectURL(url);e.target.value=''}
  }
  let menu=null
  function filterGroups(t){
    const payments=methods.map((label,i)=>[String(i),label])
    if(t.bills.some(b=>method(b)===-1))payments.push(['-1','待补选'])
    return {payment:['支付方式',payments],status:['支付状态',[['0','已支付'],['1','未支付']]],owner:['归属',ids(t).map(k=>[k,t.names[k]])]}
  }
  function filters(t){
    const controls=Object.entries(filterGroups(t)).map(([key,[label,options]])=>{
      const current=options.find(([k])=>k===filter[key])
      const name=esc(current?current[1]:label)
      const arrow='<svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5L6 6.5L11 1.5" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      return btn('filter:'+key,'<span>'+name+'</span>'+arrow,'filter'+(current?' active':''),`aria-haspopup="menu" aria-expanded="false" aria-label="${current?label+'，':''}${name}"`)
    })
    return '<div class="filters">'+controls.join('')+'</div>'
  }
  function showMenu(key,anchor){
    const [title,options]=filterGroups(trip())[key]
    const rows=[['',key==='owner'?'全部出行人':'全部'+title],...options].map(([id,name])=>
      btn('choose:'+key+':'+id,esc(name),'option',`role="menuitemradio" aria-checked="${id===filter[key]}"`)).join('')
    root.insertAdjacentHTML('beforeend',`<div class="veil" data-a="closeMenu"><div class="popup" role="menu" aria-label="${title}">${rows}</div></div>`)
    menu={key,anchor,veil:$('.veil:not(.closing)')}
    anchor.setAttribute('aria-expanded','true')
    const box=$('.veil:not(.closing) .popup'),frame=root.getBoundingClientRect(),a=anchor.getBoundingClientRect()
    const below=frame.bottom-a.bottom-18,above=a.top-frame.top-18
    const up=below<box.scrollHeight&&above>below
    const center=a.left-frame.left+a.width/2
    const left=Math.max(12,Math.min(center-box.offsetWidth/2,frame.width-box.offsetWidth-12))
    box.style.left=left+'px'
    box.style[up?'bottom':'top']=(up?frame.bottom-a.top:a.bottom-frame.top)+6+'px'
    box.style.maxHeight=(up?above:below)+'px'
    box.style.transformOrigin=(center-left)+'px '+(up?'bottom':'top')
    const selected=$('.veil:not(.closing) .popup [aria-checked="true"]')
    selected.focus({preventScroll:true})
    box.scrollTop=Math.max(0,selected.offsetTop-box.clientHeight/2+22)
  }
  function closeMenu(){
    const {anchor,veil}=menu
    menu=null
    anchor.setAttribute('aria-expanded','false')
    anchor.focus({preventScroll:true})
    veil.removeAttribute('data-a')
    veil.inert=true
    veil.classList.add('closing')
    setTimeout(()=>veil.remove(),150)
  }
  const projectName=b=>b.project?.trim()||(b.project==null?b.note.trim():'')||categories[b.cat]
  function entries(t,rows){
    const groups=new Map()
    for(const {b,i,value} of rows){
      const names=Object.keys(b.weights).map(k=>t.names[k]).join('、')
      const sub=method(b)===-1?'未支付 · 待补选':planned(b)?'未支付':''
      const label=projectName(b)
      const row=btn('bill:'+i,`<span class="emoji">${esc(b.icon)}</span><span class="bill-name flex"><b>${esc(label)}</b><small>${esc(names)}</small></span><span class="right"><span class="num">${money(value)}</span>${sub||b.review?'<small class="warn">'+([sub,b.review?'核对分摊人':''].filter(Boolean).join(' · '))+'</small>':''}</span>`,'row expense')
      const item=planned(b)
        ?`<div class="swipe payment">${row}${btn('pay:'+i,'已支付','swipe-action','aria-label="将'+esc(label)+'整笔标为已支付"')}</div>`
        :row
      groups.set(b.day,(groups.get(b.day)||'')+item)
    }
    return Array.from(groups,([day,list])=>`<h3 class="day">${esc(day.replace(/-/g,'.'))}</h3>`+group(list)).join('')||empty('暂无相关记录')
  }
  function settle(t){
    let list=''
    for(const k of ids(t).slice(1)){
      let sum=0,unpaid=0,rows=''
      t.bills.forEach((b,i)=>{
        const v=amounts(b).parts[k]
        if(!v||b.returned.includes(k)!==(settleTab===1))return
        const pending=planned(b)
        if(pending)unpaid+=v
        else sum+=v
        const detail=`<button class="flex settlement" data-a="bill:${i}"><span class="emoji">${esc(b.icon)}</span><span class="bill-name flex">${esc(projectName(b))}<small>${esc(Object.keys(b.weights).map(id=>t.names[id]).join('、'))}</small></span></button>`
        const action='return:'+i+':'+k
        const price=pending?`<span class="right"><b class="num">${money(v)}</b><small class="warn">未支付</small></span>`:`<b class="num">${money(v)}</b>`
        const line=`<div class="row expense">${detail}${price}${settleTab===1?btn(action,'撤销','link'):''}</div>`
        rows+=settleTab===0&&!pending?`<div class="swipe">${line}${btn(action,'已收款','swipe-action','aria-label="确认收到'+esc(t.names[k])+money(v)+'"')}</div>`:line
      })
      if(rows)list+=group(`<div class="row">${av(t,k)}<b class="flex">${esc(t.names[k])}</b><strong class="right">${money(sum)}${unpaid?'<small>+ '+money(unpaid)+'</small>':''}</strong></div>`+rows)
    }
    return segment('settle',['待收款','已收款'],settleTab)+(list||empty(['没有待收款','暂无收款记录'][settleTab]))
  }
  function render(scroll=0){
    if(view==='home')return home()
    const t=trip(),a=total(t.bills)
    if(view==='trip'){
      const f=filtered(t.bills,filter)
      const totals=`<div class="line filter-sum" aria-live="polite"><span>总计</span><b class="num">${money(f.sum)}</b></div>`
      const body=title(esc(t.name),memberList(t))+hero(a)+
        `<div class="line subhead"><h2>支出明细</h2>${Object.values(filter).some(Boolean)?link('reset','清除筛选'):''}</div>`+
        filters(t)+entries(t,f.rows)+totals
      layout(backBtn('我的旅程'),'',link('members','编辑'),body,btn('add','＋ 记一笔','primary'),scroll)
    }else{
      let body=title(labels[view])+`<div class="total num">${money(a[view])} <small>+ ${money(a[forecastKey[view]])}</small></div>`
      if(view==='due')body+=settle(t)
      else body+=entries(t,filtered(t.bills,{owner:view==='personal'?'0':''}).rows)
      layout(backBtn(t.name),'', '',body,'',scroll)
    }
  }
  function tripForm(){
    const rows=ids(draft).map(k=>{
      const used=draft.bills.some(b=>b.weights[k])
      return `<div class="row member">${av(draft,k)}${k==='0'?'<b class="flex">我</b>':`<input aria-label="同行人姓名" class="flex" data-person="${k}" placeholder="小满" maxlength="24" value="${esc(draft.names[k])}">${used?'<small>已有分摊</small>':btn('remove:'+k,'移除','danger')}`}</div>`
    }).join('')
    const body=caption('旅程名称')+group(`<div class="row member"><input aria-label="旅程名称" data-field="name" maxlength="50" placeholder="大理环海自驾" value="${esc(draft.name)}"></div>`)+caption('出行人 · '+ids(draft).length+' 人')+
      group(rows+btn('person','＋ 添加同行人','row link'))+covers()+(index>=0?group(btn('delete','删除旅程','row center danger')):'')
    layout(link('back','取消'),index<0?'新建旅程':'编辑旅程',link('saveTrip','完成'),body,'',$('.scroller')?.scrollTop||0)
  }
  function saveTrip(){
    const t=clone(draft)
    t.name=t.name.trim()
    if(!t.name)return fail('请填写旅程名称')
    const names=new Set()
    for(const k of ids(t)){
      const n=t.names[k].trim()
      if(!n)return fail('请填写每位同行人的姓名')
      if(names.has(n))return fail('姓名重复，请用昵称区分同行人')
      t.names[k]=n;names.add(n)
    }
    replace(t,()=>open(Math.max(0,index)))
  }
  function newBill(i,markPaid=false){
    editing=i
    const b=trip().bills[i]
    draft=b?clone(b):{day:today(),cat:0,icon:icons[0],method:0,estimated:false,weights:{0:1},note:'',returned:[]}
    draft.project=b?projectName(b):''
    draft.named=!!draft.project&&draft.project!==categories[draft.cat]
    draft.method=method(draft)
    draft.estimated=markPaid?false:planned(draft)
    draft.edits=draft.edits||[]
    draft.input=b?(b.value/100).toFixed(2):''
    billForm(0)
  }
  const colors=['#007aff','#ff9138','#20b582','#9a65ea','#ff526c','#17a6c6','#94703d','#5957d6']
  const color=id=>colors[Number(id)%colors.length]
  const pct=n=>String(n/100)
  function changePart(k,unit,text){
    const d=draft
    const s=text.trim()
    const n=s===''?null:/^([0-9]{1,9}([.][0-9]{0,2})?|[.][0-9]{1,2})$/.test(s)?Math.round(Number(s)*100):NaN
    d.edits=revise(d.edits,k,unit,n,Object.keys(d.weights).length)
    d.invalid=null
    if(n!==null&&!Number.isSafeInteger(n))d.invalid='请输入非负数，最多保留两位小数'
  }
  function splitValues(){
    if(draft.invalid)throw Error(draft.invalid)
    const value=cents(draft.input)
    if(!value&&draft.input!=='')throw Error('金额须大于 0，最多 9 位整数、2 位小数')
    if(!value&&draft.edits.some(e=>e.unit==='amount'))throw Error('请先填写整笔金额')
    const parts=allocate(value||10000,draft.weights,draft.edits)
    const ratios=percentages(parts,value||10000,draft.edits)
    return {value,parts,ratios}
  }
  function preview(active=null){
    const d=draft
    let value=cents(d.input),parts={},ratios={},message='',error=false
    try{
      const result=splitValues()
      parts=result.parts;ratios=result.ratios
      const due=Object.keys(parts).reduce((s,k)=>s+(k!=='0'&&(d.estimated||!d.returned.includes(k))?parts[k]:0),0)
      if(value)message='个人支出 '+money(parts[0]||0)+'　待收款 '+money(due)
    }catch(e){message=e.message;error=true}
    const calculation=$('.calculation')
    calculation.textContent=message
    calculation.className='calculation'+(error?' danger':'')
    const ring=$('.ring')
    let stops=[],start=0
    for(const k in ratios){
      const end=start+ratios[k]
      if(end>start)stops.push(color(k)+' '+pct(start)+'% '+pct(end)+'%')
      start=end
    }
    const text=money(value)
    ring.innerHTML=`<span><small>总额</small><b class="num" style="font-size:${Math.min(15,Math.max(8,112/text.length))}px">${text}</b></span>`
    ring.style.background=stops.length?'conic-gradient('+stops.join(',')+')':'var(--seg)'
    for(const el of root.querySelectorAll('[data-part]')){
      if(el===active||el.disabled)continue
      const k=el.dataset.part,unit=el.dataset.unit
      const entry=d.edits.find(x=>x.id===k&&x.unit===unit)
      if(entry&&!isNaN(entry.n))el.value=unit==='amount'?(entry.n/100).toFixed(2):pct(entry.n)
      else el.value=ratios[k]==null?'':unit==='percent'?pct(ratios[k]):value?(parts[k]/100).toFixed(2):''
    }
  }
  function splitPanel(t,d){
    const single=Object.keys(d.weights).length===1
    const rows=ids(t).map(k=>{
      const on=d.weights[k]!=null
      const mark=`<span aria-hidden="true" style="--member:${color(k)}" class="check ${on?'on':''}">${on?'✓':''}</span><span>${esc(t.names[k])}</span>`
      const field=(unit,name)=>`<input aria-label="${esc(t.names[k])}的${name}" inputmode="decimal" maxlength="12" data-part="${k}" data-unit="${unit}" placeholder="${!on||single?'—':unit==='percent'?'50':'134.00'}"  ${!on?'disabled':single?'readonly':''}>`
      return `<div class="split-row">${btn('pick:'+k,mark,'pick','aria-pressed="'+on+'"')}${field('percent','比例百分比')}${field('amount','金额')}</div>`
    }).join('')
    return `<div class="group split-panel"><div class="ring" aria-label="分摊比例和总额"></div><div class="split-list"><div class="split-row legend"><span>出行人</span><span>比例 %</span><span>金额 ¥</span></div>${rows}</div><div class="calculation" aria-live="polite"></div></div>`
  }
  const sliderLabels={method:methods,estimated:['已支付','未支付']}
  function slider(key,title,flag){
    const state=Number(flag),labels=sliderLabels[key]
    return `<div class="slider" data-side="${state}">
      <span aria-hidden="true">${labels[0]}</span><span aria-hidden="true">${labels[1]}</span>
      <input type="range" min="0" max="1" step="1" value="${Math.max(0,state)}" aria-label="${title}" aria-valuetext="${labels[state]||'待补选'}" data-slider="${key}">
    </div>`
  }
  function updateSlider(input){
    const key=input.dataset.slider
    const side=Number(input.value)
    draft[key]=key==='estimated'?!!side:side
    input.parentElement.dataset.side=side
    input.setAttribute('aria-valuetext',sliderLabels[key][side])
    if(key==='method'&&$('.missing-method'))$('.missing-method').hidden=true
    $('.error').textContent=''
    preview()
  }
  const palette=[...new Set([...icons,...Array.from('🥢🍲🍱🍔🍻🧋🍰🍣🍕🍦🍹🍉🍳🚲🛵🚙🚌🚁🚢🚀🏠🛏🛁🏕🌊🏔🌄🏖🎭🛶🎤🎬🎠🎨🎁🧾💊📸💰🧳🐾🌸🌙⭐')])]
  function itemPicker(d,grid){
    const iconButton=btn('palette',`<span>${esc(d.icon)}</span><svg aria-hidden="true" viewBox="0 0 12 8" width="10" height="7"><path d="M1 1.5L6 6.5L11 1.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,'icon-pick',`aria-label="选择项目表情" aria-expanded="${!!d.showIcons}"`)
    const field=`<div class="item-head">${iconButton}<input aria-label="项目名" data-field="project" maxlength="200" placeholder="G13（北京南-上海虹桥）" value="${esc(d.project)}"></div>`
    const options=d.showIcons
      ?`<div class="line icon-head"><small>选择表情</small>${link('palette','返回分类')}</div><div class="categories palette">${palette.map((icon,i)=>btn('emoji:'+i,icon,d.icon===icon?'on':'','aria-pressed="'+(d.icon===icon)+'"')).join('')}</div>`
      :`<div class="field-title category-title">消费类型</div><div class="categories">${grid}</div>`
    return group(field+options)
  }
  function billForm(scroll){
    const t=trip(),d=draft
    const order=categories.map((_,i)=>i).filter(i=>categories[i]!=='其他').concat(categories.indexOf('其他'))
    const grid=order.map(i=>btn('category:'+i,`<b>${esc(icons[i])}</b>${categories[i]}`,i===d.cat?'on':'','aria-pressed="'+(i===d.cat)+'"')).join('')
    const body=caption('整笔金额')+group(`<div class="row"><span class="currency">¥</span><input class="amount flex" aria-label="金额" data-field="input" inputmode="decimal" maxlength="12" placeholder="268.00" value="${esc(d.input)}"></div><div class="row sliders"><div><div class="field-title">支付方式${d.method===-1?'<span class="missing-method">待补选</span>':''}</div>${slider('method','支付方式',d.method)}</div><div><div class="field-title">支付状态</div>${slider('estimated','支付状态',d.estimated)}</div></div>`)+
      caption('消费项目')+itemPicker(d,grid)+
      caption(d.review?'分摊人 · 待核对':'分摊人')+splitPanel(t,d)+caption('其他信息')+
      group(`<label class="row member">日期<input aria-label="日期" type="date" class="flex right" data-field="day" value="${esc(d.day)}"></label><label class="row member">备注<input class="flex right" data-field="note" placeholder="含早餐和接送服务" maxlength="200" value="${esc(d.note)}"></label>`)+
      (editing>=0?group(btn('delete','删除支出','row center danger')):'')
    layout(link('back','取消'),editing>=0?'编辑支出':'记一笔',link('saveBill','保存'),body,'',scroll)
    preview()
  }
  function saveBill(){
    const t=clone(trip())
    try{
      const {value}=splitValues()
      if(!value)throw Error('请填写整笔金额')
      if(!draft.day)throw Error('请选择消费日期')
      if(draft.method===-1)throw Error('请补选支付方式')
      const {day,method,estimated,cat,note,weights,edits}=draft
      const icon=draft.icon.trim()||icons[cat]
      if(typeof Intl.Segmenter==='function'&&Array.from(new Intl.Segmenter().segment(icon)).length!==1)throw Error('请选择一个表情')
      const project=draft.project.trim()||categories[cat]
      const b=reconcile(t.bills[editing],{day,method,estimated,cat,project,note,icon,value,weights,edits})
      if(editing<0)t.bills.unshift(b)
      else t.bills[editing]=b
      t.bills.sort((a,b)=>b.day.localeCompare(a.day))
      replace(t,()=>{
        if(view==='trip'&&editing<0&&!filtered([b],filter).rows.length)
          filter={payment:'',status:'',owner:''}
        render()
      })
    }catch(e){fail(e.message)}
  }
  function back(){
    if(openedRow){reveal(null);return true}
    if(menu){closeMenu();return true}
    if(confirmAction){$('.notice').remove();confirmAction=null}
    else if(draft?.showIcons){draft.showIcons=false;billForm($('.scroller').scrollTop)}
    else if(draft){draft=null;render()}
    else if(view==='home')return false
    else if(view==='trip')open(-1)
    else{view='trip';render()}
    return true
  }
  root.oninput=e=>{
    if(!draft)return
    const x=e.target,{field,person,part,unit}=x.dataset
    if(x.dataset.slider)return updateSlider(x)
    if(field)draft[field]=x.value
    if(field==='project')draft.named=!!x.value.trim()
    if(field==='name')$('.trip-name').textContent=x.value.trim()||'旅程名称'
    if(person){
      draft.names[person]=x.value
      if(x.previousElementSibling)x.previousElementSibling.textContent=Array.from(x.value.trim())[0]||'·'
    }
    if(part!=null&&!x.readOnly&&!x.disabled)changePart(part,unit,x.value)
    if(draft.weights)preview(x)
    $('.error').textContent=''
  }
  let openedRow=null,drag=null,suppressClick=null
  function reveal(row){
    if(openedRow&&openedRow!==row)openedRow.classList.remove('revealed')
    openedRow=row
    row?.classList.add('revealed')
  }
  root.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    suppressClick=null
    const row=e.target.closest('.swipe')
    if(openedRow&&row!==openedRow)reveal(null)
    if(!row||e.target.closest('.swipe-action'))return
    drag={row,id:e.pointerId,x:e.clientX,y:e.clientY,width:row.querySelector('.swipe-action').offsetWidth,
      start:openedRow===row,active:false}
  }
  root.onpointermove=e=>{
    const d=drag
    if(!d||d.id!==e.pointerId)return
    const dx=e.clientX-d.x,dy=e.clientY-d.y
    if(!d.active){
      if(Math.max(Math.abs(dx),Math.abs(dy))<7)return
      if(Math.abs(dx)<=Math.abs(dy)){drag=null;return}
      d.active=true
      // A touch already has implicit capture on the pressed descendant.
      // Keep it there so a handoff cannot interrupt an Android WebView drag.
      if(e.pointerType!=='touch')d.row.setPointerCapture(d.id)
      d.row.classList.add('tracking')
    }
    d.offset=Math.min(d.width,Math.max(0,(d.start?d.width:0)-dx))
    d.row.style.setProperty('--shift',-d.offset+'px')
  }
  root.onlostpointercapture=e=>{
    // Ignore capture changes bubbling from the row's children.
    if(drag&&e.target===drag.row)root.onpointercancel(e)
  }
  root.onpointercancel=root.onpointerup=e=>{
    const d=drag
    if(!d||d.id!==e.pointerId)return
    drag=null
    if(!d.active)return
    suppressClick=d.row
    d.row.style.removeProperty('--shift')
    d.row.classList.remove('tracking')
    const offset=e.pointerType==='touch'&&e.type==='pointerup'
      ?(d.start?d.width:0)+d.x-e.clientX:d.offset
    const show=e.type==='pointerup'?offset>d.width*(d.start ? 0.65 : 0.35):d.start
    reveal(show?d.row:null)
  }

  root.onclick=e=>{
    if(suppressClick&&e.detail&&suppressClick.contains(e.target)){suppressClick=null;return}
    if(openedRow&&!e.target.closest('.swipe-action')){reveal(null);return}
    if(e.target.dataset?.slider==='method'&&draft?.method===-1)return updateSlider(e.target)
    const target=e.target.closest('[data-a]')
    if(!target)return
    const [a,k,p]=target.dataset.a.split(':'),i=Number(k),scroll=$('.scroller').scrollTop
    if(confirmAction&&a!=='confirm'&&a!=='dismiss')return
    if(menu){
      if(a==='choose'&&menu.key===k){
        const {veil}=menu
        closeMenu()
        filter[k]=p
        render(scroll)
        root.append(veil)
        $('[data-a="filter:'+k+'"]').focus({preventScroll:true})
      }else closeMenu()
      return
    }
    switch(a){
      case 'filter':return showMenu(k,target)
      case 'back':case 'dismiss':return back()
      case 'confirm':{const run=confirmAction;back();return run()}
      case 'open':return open(i)
      case 'members':photoRequest++;$('.scroller').scrollTop=0;draft=trip()?clone(trip()):{name:'',names:['我'],bills:[]};return tripForm()
      case 'scene':photoRequest++;draft.cover=k;return tripForm()
      case 'upload':
        if(window.TravelStore)return window.TravelStore.pickPhoto(++photoRequest)
        return $('.file').click()
      case 'person':
        draft.names.push('');tripForm()
        return $('[data-person="'+(draft.names.length-1)+'"]').focus()
      case 'remove':draft.names[i]=null;return tripForm()
      case 'saveTrip':return saveTrip()
      case 'add':return newBill(-1)
      case 'bill':return newBill(i)
      case 'saveBill':return saveBill()
      case 'detail':view=k;settleTab=0;return render()
      case 'reset':filter={payment:'',status:'',owner:''};return render(scroll)
      case 'settle':settleTab=i;return render()
      case 'pay':{
        const t=clone(trip()),b=t.bills[i]
        if(!b||!planned(b))return
        if(method(b)===-1){
          newBill(i,true)
          return fail('请补选支付方式后保存')
        }
        b.estimated=false
        return replace(t,()=>render(scroll))
      }
      case 'return':{
        const t=clone(trip()),b=t.bills[i]
        if(planned(b))return
        if(settleTab===1)b.returned=b.returned.filter(key=>key!==p)
        else b.returned.push(p)
        return replace(t,()=>render(scroll))
      }
      case 'delete':
        if(draft.bills)return ask('将删除这段旅程及其全部支出和收款记录。',()=>commit(trips.filter((_,j)=>j!==index),()=>open(-1)))
        return ask('将删除这笔支出及对应的收款记录。',()=>{const t=clone(trip());t.bills.splice(editing,1);replace(t,()=>render())})
      case 'palette':draft.showIcons=!draft.showIcons;break
      case 'emoji':draft.icon=palette[i];draft.showIcons=false;break
      case 'category':
        draft.cat=i
        draft.icon=icons[i]
        if(!draft.named)draft.project=categories[i]
        break
      case 'pick':
        if(draft.weights[k]!=null)delete draft.weights[k]
        else draft.weights[k]=1
        for(const key in draft.weights)draft.weights[key]=1
        draft.edits=[];draft.invalid=null
        break
      default:return
    }
    billForm(scroll)
  }
  root.onfocusin=e=>{
    if(e.target.matches('.swipe-action'))reveal(e.target.closest('.swipe'))
  }
  root.onfocusout=e=>{
    if(draft?.weights&&e.target.dataset.part!=null&&!draft.invalid)preview()
  }
  root.onkeydown=e=>{
    if(e.key==='Escape')return back()
    const row=e.target.closest('.swipe')
    if(row&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
      e.preventDefault()
      reveal(e.key==='ArrowLeft'?row:null)
      row.querySelector(openedRow?'.swipe-action':'[data-a^="bill:"]').focus({preventScroll:true})
      return
    }
    if(!menu)return
    if(e.key==='Tab')return closeMenu()
    if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return
    e.preventDefault()
    const items=[...root.querySelectorAll('.veil:not(.closing) .option')]
    const i=items.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)
    items[e.key==='Home'?0:e.key==='End'?items.length-1:(i+items.length)%items.length].focus()
  }
  open(root.classList.contains('demo')&&trips.length?0:-1)
  if(previewEntry&&trip())newBill(-1)
  return back
}
