function mountTrips(root,trips,persist,previewEntry=false,prefs={}){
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
  const av=(t,k)=>`<span class="avatar a${avatarColor(t,k)}">${esc(Array.from(who(t,k).trim())[0]||'·')}</span>`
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
    const next=view==='settings'?(section?(parentOf[section]?3:2):1):draft?3:view==='home'?0:view==='trip'?1:2
    const motion=depth<0||depth===next?'':next===3?' rise':depth===3?' reveal':next>depth?' push':' pop'
    depth=next
    const header=next===0?title('我的旅程',right):`<div class="nav">${left||'<span></span>'}<strong>${center}</strong>${right||'<span></span>'}</div>`
    root.innerHTML=`${header}<div class="error" role="alert"></div><div class="scroller${motion}">${body}</div>${footer?'<div class="footer">'+footer+'</div>':''}`
    $('.scroller').scrollTop=scroll
  }
  function fail(s){const box=$('.error');box.className='error';box.textContent=s}
  function ask(s,run,heading='确认删除？',action='删除'){
    confirmAction=run
    root.insertAdjacentHTML('beforeend',`<div class="notice"><div class="alert" role="alertdialog"><strong>${heading}</strong><p>${s}</p>${link('dismiss','取消')}${btn('confirm',action,action==='删除'?'danger':'link')}</div></div>`)
  }
  function commit(items,next){
    if(!persist(items,prefs)){fail('未能保存，请检查剩余空间后重试');return}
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
    const content=imageLayer(t)+`<span class="trip-name">${esc(name)}</span><span class="personal"><span class="num">${prefs.hide?'••••••':money(total(t.bills).personal)}</span></span>`
    const style='hero postcard scene-'+scene(t)
    return i==null?`<div class="${style}">${content}</div>`:btn('open:'+i,content,style)
  }
  function home(){
    const list=trips.map(coverCard).join('')
    const nut='<svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M12.4 2.85Q14 1.92 15.6 2.85L22.85 7.04Q24.45 7.96 24.45 9.8V18.2Q24.45 20.04 22.85 20.96L15.6 25.15Q14 26.08 12.4 25.15L5.15 20.96Q3.55 20.04 3.55 18.2V9.8Q3.55 7.96 5.15 7.04Z"/><circle cx="14" cy="14" r="4.35"/></svg>'
    layout('','',btn('settings',nut,'settings-button','aria-label="设置"'),list||empty('新建旅程，和朋友一起记账'),btn('members','＋ 新建旅程','primary'))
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
    return {payment:['支付方式',payments],status:['支付状态',[['0','已支付'],['1','未支付']]],owner:['归属',ids(t).map(k=>[k,who(t,k)])]}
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
      const names=Object.keys(b.weights).map(k=>who(t,k)).join('、')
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
  const native=typeof window!=='undefined'&&window.TravelStore
  let member=null,selected=[],manualReceipt=null,fileBusy=false,statementPage=0
  const backupText=()=>JSON.stringify({app:'SanRenXing',version:1,created:new Date().toISOString(),trips})
  function importText(json){
    try{
      const incoming=Ledger.unpack(json).map(({uid,...t})=>t)
      const count=incoming.reduce((s,t)=>s+t.bills.length,0)
      ask(`共 ${incoming.length} 个旅程、${count} 笔支出。保留现有旅程，同名旅程也会新增一份。`,
        ()=>commit(incoming.concat(trips),()=>open(-1)),'导入备份？','追加')
    }catch(e){fail('无法导入，请选择三人行导出的有效备份')}
  }
  if(native)window.onTripFile=event=>{
    fileBusy=false
    if(event==='loaded')return importText(native.takeFile())
    if(event==='saved'){fail('备份已保存');$('.error').className='error success';return}
    if(event==='large')return fail('备份文件超过 24 MB')
    if(event==='error')fail('操作失败，请检查文件或存储空间')
  }
  function fileAction(save){
    if(fileBusy)return
    if(native){
      fileBusy=true
      if(save)native.backup(backupText())
      else native.restore()
      return
    }
    if(save)return download(new Blob([backupText()],{type:'application/json'}),'三人行-'+today()+'.json')
    const picker=document.createElement('input')
    picker.type='file'
    picker.accept='.json'
    picker.onchange=async()=>{
      const f=picker.files[0]
      if(!f)return
      if(f.size>24*1024*1024)return fail('备份文件超过 24 MB')
      try{importText(await f.text())}catch(e){fail('文件读取失败')}
    }
    picker.click()
  }
  function download(blob,name){
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob)
    a.download=name
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  const themes=['海洋蓝','森林绿','日落橙','薰衣草紫','珊瑚红','石墨黑']
  const hues=['#007aff','#24854a','#c75b00','#9746cf','#d83c39','#252529']
  const night=['#65afff','#64df93','#ffac50','#d398ff','#ff8581','#e2e2ea']
  const modes=['跟随系统','浅色模式','深色模式']
  const defaults=()=>categories.map((name,id)=>({id,cat:id,name,icon:icons[id]})).sort((a,b)=>Number(a.id===10)-Number(b.id===10))
  const types=()=>prefs.types||defaults()
  const visibleTypes=()=>types().filter(x=>!x.hidden)
  const friends=()=>prefs.friends||[]
  const who=(t,k)=>String(k)==='0'?(prefs.nick&&t.names.slice(1).includes(prefs.nick)?prefs.nick+'（我）':prefs.nick||'我'):t.names[k]
  const avatarColor=(t,k)=>friends().find(f=>f.name===t.names[k])?.color??Number(k)%4
  const stamp=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)
  const lifetime=30*86400000
  const bin=()=> (prefs.bin||[]).filter(r=>Date.now()-r.at<lifetime)
  const version=native?.version?.()||'1.1.0'
  const repo='https://github.com/Haibara818ai/SanRenXing-An-Offline-Travel-Expense-Splitter-for-Android'
  const phys=typeof native?.protect==='function'
  const vibrate=()=>{if(prefs.haptic!==false)native?.tap?.()}
  const media=typeof matchMedia==='function'?matchMedia('(prefers-color-scheme: dark)'):null
  function applyStyle(){
    const mode=prefs.mode||0,h=prefs.hue||0
    const dark=mode===2||!mode&&(native?.systemDark?.()??media?.matches)
    if(root.style){
      root.style.colorScheme=dark?'dark':'light'
      if(root.parentElement?.classList.contains('phone'))root.parentElement.style.colorScheme=root.style.colorScheme
      root.dataset.night=dark?'yes':'no'
      root.style.setProperty('--tint',dark?night[h]:hues[h])
      root.style.setProperty('--accent',hues[h])
      root.style.setProperty('--soft',(dark?night[h]:hues[h])+(dark?'2a':'15'))
      native?.theme?.(mode)
    }
  }
  media?.addEventListener?.('change',applyStyle)
  applyStyle()
  if(bin().length!==(prefs.bin||[]).length){
    const clean={...prefs,bin:bin()}
    if(persist(trips,clean))prefs=clean
  }
  let section='',settingsY=0,editPos=-1,form={},listY=0
  function change(values,after,items=trips){
    const updated={...prefs,...values}
    if(!persist(items,updated))return fail('保存失败，请检查剩余空间')
    prefs=updated
    trips=items
    after()
  }
  function recycle(){
    const items=trips.slice(),t=clone(trip()),at=Date.now()
    let record
    if(draft.bills){
      const anchor=j=>{
        if(!items[j])return null
        if(!items[j].uid)items[j]={...items[j],uid:stamp()}
        return items[j].uid
      }
      record={at,trip:t,next:anchor(index+1),previous:anchor(index-1)}
      items.splice(index,1)
    }else{
      t.uid=t.uid||stamp()
      const bill=t.bills.splice(editing,1)[0]
      record={at,bill,uid:t.uid,names:t.names,name:t.name,pos:editing}
      items[index]=t
    }
    change({bin:[record,...bin()]},()=>{draft=null;if(record.trip)open(-1);else render()},items)
  }
  function recover(r){
    const items=trips.slice()
    if(r.trip){
      const next=items.findIndex(t=>t.uid&&t.uid===r.next)
      const previous=items.findIndex(t=>t.uid&&t.uid===r.previous)
      items.splice(next>=0?next:previous>=0?previous+1:items.length,0,r.trip)
    }
    else{
      const j=items.findIndex(t=>t.uid===r.uid)
      if(j<0&&bin().some(x=>x.trip?.uid===r.uid))return fail('请先恢复对应旅程')
      const t=j<0?{name:r.name,names:r.names.slice(),uid:r.uid,bills:[]}:clone(items[j])
      for(const id of Object.keys(r.bill.weights))if(t.names[id]==null)t.names[id]=r.names[id]
      t.bills.splice(r.pos,0,r.bill)
      t.bills.sort((a,b)=>b.day.localeCompare(a.day))
      if(j<0)items.unshift(t);else items[j]=t
    }
    change({bin:bin().filter(x=>x!==r)},()=>settingsPage('trash'),items)
  }
  const glyphs={
    nick:'M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 20c0-8 16-8 16 0',
    friends:'M4 9a3 3 0 1 0 6 0a3 3 0 1 0-6 0M14 9a3 3 0 1 0 6 0a3 3 0 1 0-6 0M1 19q6-9 12 0M13 15q6-3 10 4',
    payment:'M3 5h18v14H3zM3 10h18M6 15h4',
    types:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
    mode:'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 3v18M15 5v14M18 7v10',
    hue:'M12 2Q5 11 5 14a7 7 0 0 0 14 0Q19 11 12 2M9 15l2 2',
    haptic:'M8 4h8v16H8zM4 7v10M20 7v10',
    hide:'M2 12Q12-2 22 12Q12 26 2 12M4 3l16 18',
    exportFile:'M4 12v8h16v-8M12 15V2M7 7l5-5 5 5',
    importFile:'M4 14v6h16v-6M12 3v12M7 10l5 5 5-5',
    trash:'M3 6h18M6 6l1 15h10l1-15M10 3h4M10 10v7M14 10v7',
    size:'M3 15l3-10h12l3 10v5H3zM3 14h18M7 17h1',
    lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
    mask:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 12l3 3 5-6',
    about:'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 11v6M12 7v.5',
    log:'M4 12a8 8 0 1 1 2 6M1 8l3 4 4-4M12 7v5l4 2',
    github:'M7 6l-6 6 6 6M17 6l6 6-6 6M14 4l-4 16',
    license:'M5 3h10l4 4v14H5zM9 11h6M9 15h6'
  }
  function setting(id,name,value='',toggle=false){
    const colors=['#087aff','#35ad83','#ff9732','#6860da','#535667','#b650dc','#fa5373','#297fec','#1685f5','#28ad74','#ff4949','#85858e','#258cf6','#19af99','#5965d9','#ff9425','#25272b','#777983']
    const icon=`<span class="pref-icon" style="background:${colors[Object.keys(glyphs).indexOf(id)]}"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${glyphs[id]}"/></svg></span>`
    const tail=toggle?`<span class="pref-switch"></span>`:'<span class="pref-value">'+esc(value)+'</span>'+(id==='size'?'':arrow)
    const body=icon+'<span class="flex">'+name+'</span>'+tail
    return id==='size'?'<div class="row pref">'+body+'</div>':btn(['exportFile','importFile'].includes(id)?id:'pref:'+id,body,'row pref',toggle?`role="switch" aria-checked="${value}"`:'')
  }
  const pages={nick:'我的昵称',friends:'常用同行人',friend:'同行人',types:'消费类型',type:'编辑类型',payment:'默认支付方式',mode:'外观模式',hue:'主题颜色',trash:'最近删除',about:'关于三人行',log:'更新日志'}
  const parentOf={friend:'friends',type:'types'}
  function settingsPage(page='',y=0){
    section=page
    const parent=parentOf[page]
    let body='',right='',footer=''
    if(!page){
      const bytes=native?.diskBytes?.()??new Blob([JSON.stringify({trips,prefs})]).size
      const size=bytes<1048576?Math.ceil(bytes/1024)+' KB':(bytes/1048576).toFixed(2)+' MB'
      body=caption('个人偏好')+group(
        setting('nick','我的昵称',prefs.nick||'我')+setting('friends','常用同行人',friends().length+' 人')+
        setting('payment','默认支付方式',methods[prefs.payment||0])+setting('types','消费类型管理',visibleTypes().length+' 项'))+
        caption('外观与交互')+group(setting('mode','外观模式',modes[prefs.mode||0])+setting('hue','主题颜色',themes[prefs.hue||0])+
          (phys?setting('haptic','触感反馈',prefs.haptic!==false,true):'')+setting('hide','隐藏首页金额',!!prefs.hide,true))+
        caption('数据管理')+group(setting('exportFile','导出完整备份')+setting('importFile','从备份追加旅程')+
          setting('trash','最近删除',bin().length+' 项')+setting('size',phys?'数据库占用':'预览数据',size))+
        (phys?caption('隐私与安全')+group(setting('lock','应用锁',native.enabled('lock'),true)+setting('mask','多任务隐私保护',native.enabled('mask'),true)):'')+
        caption('关于')+group(setting('about','关于三人行',version)+setting('log','更新日志')+setting('github','GitHub 项目')+setting('license','开源许可','GPL-3.0'))+
        (native?.beta?.()&&!trips.length?caption('测试版')+group(btn('demo','载入示例旅程','row link')):'')
    }else if(['payment','mode','hue'].includes(page)){
      const values={payment:methods,mode:modes,hue:themes}[page]
      body=group(values.map((s,i)=>btn('option:'+i,(page==='hue'?`<i class="swatch-dot" style="background:${hues[i]}"></i>`:'')+'<span class="flex">'+s+'</span>'+((prefs[page]||0)===i?'<b class="link">✓</b>':''),'row')).join(''))
    }else if(page==='friends'){
      body=friends().length?group(friends().map((f,i)=>btn('editPref:'+i,`<span class="avatar a${f.color}">${esc(Array.from(f.name)[0])}</span><span class="flex">${esc(f.name)}</span>`+arrow,'row')).join('')):empty('还没有常用同行人')
      footer=btn('editPref:-1','＋ 添加同行人','primary')
    }else if(page==='types'){
      right=link('resetTypes','还原')
      body=group(types().map((c,i)=>`<div class="row type-row">${btn('editPref:'+i,`<span>${esc(c.icon)}</span> ${esc(c.name)}${c.hidden?' · 已隐藏':''}`,'flex')}${btn('visibility:'+i,c.hidden?'显示':'隐藏','link')}${btn('moveType:'+i,'☰','grip','aria-label="长按拖动排序，点按上移"')}</div>`).join(''))
      footer=btn('editPref:-1','＋ 新增消费类型','primary')
    }else if(['friend','nick','type'].includes(page)){
      right=link('savePref','完成')
      body=caption(page==='type'?'类型名称':'昵称')+group(`<div class="row"><input class="pref-text" aria-label="名称" placeholder="${page==='type'?'纪念品':'小满'}" maxlength="${page==='type'?8:24}" value="${esc(form.name)}"></div>`)
      if(page==='friend')body+=caption('头像底色')+group('<div class="row">'+[0,1,2,3,4,5].map(i=>btn('tone:'+i,`<span class="avatar a${i}">${form.color===i?'✓':' '}</span>`,'tone','aria-label="底色 '+(i+1)+'"')).join('')+'</div>')
      if(page==='type')body+=caption('表情')+group('<div class="categories palette">'+palette.map((icon,i)=>btn('symbol:'+i,icon,form.icon===icon?'on':'')).join('')+'</div>')
      if(page==='friend'&&editPos>=0)body+=group(btn('removeFriend','移除常用同行人','row center danger'))
    }else if(page==='trash'){
      const records=bin()
      if(records.length)right=link('clearBin','清空')
      body=records.length?caption('删除后保留 30 天')+group(records.map((r,i)=>`<div class="row recycle"><span class="flex">${esc(r.trip?'旅程 · '+r.trip.name:projectName(r.bill)+' · '+money(r.bill.value))}<small>${r.trip?r.trip.bills.length+' 笔支出':esc(r.name)} · 剩余 ${Math.ceil((r.at+lifetime-Date.now())/86400000)} 天</small></span>${link('recover:'+i,'恢复')}${btn('purge:'+i,'删除','danger')}</div>`).join('')):empty('最近没有删除的项目')
      displayed=records
    }else if(page==='about'){
      body=`<div class="brand"><svg xmlns="http://www.w3.org/2000/svg" viewBox="18 18 72 72" width="216" height="216"><rect x="18" y="18" width="72" height="72" rx="17" fill="#FFCF42"/><path fill="#FA5030" d="M49,34a5,5 0,1 0,10,0a5,5 0,1 0,-10,0Z"/><path fill="#182647" d="M35.2,47a3.8,3.8 0,1 0,7.6,0a3.8,3.8 0,1 0,-7.6,0ZM65.2,47a3.8,3.8 0,1 0,7.6,0a3.8,3.8 0,1 0,-7.6,0Z"/><path fill="none" stroke="#182647" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" d="M30,69L39,56L48,69M60,69L69,56L78,69M44,62L54,46L64,62"/></svg><h1>三人行</h1><p>三人行，账分明。</p><small>v${esc(version)}</small></div>`+
        caption('隐私说明')+group('<p class="copy">账本保存在此设备上。导出的备份未加密，分享对账单前请核对内容。卸载应用或清除数据会删除本地账本。打开项目及许可证链接会跳转到浏览器。</p>')+
        group(setting('github','GitHub 项目')+setting('license','开源许可','GPL-3.0'))
    }else if(page==='log'){
      body=[['1.1.0','支持合并收款、部分收款和个人对账单长图。可导出及导入账本，删除的旅程和支出保留 30 天。新增常用同行人、自定义消费类型、外观与隐私设置。'],['1.0.2','旅程页的同行人头像改为叠放显示。'],['1.0.1','改善支出和待收款条目的左滑操作。'],['1.0.0','支持离线旅行记账、按人分摊和收款追踪。']].map(([v,text])=>caption(v)+group('<p class="copy">'+text+'</p>')).join('')
    }
    layout(backBtn(page?(pages[parent]||'设置'):'我的旅程'),pages[page]||'设置',right,body,footer,y)
  }
  let displayed=[],sorting=null
  function moveType(from,to){
    const list=types().slice()
    list.splice(to,0,list.splice(from,1)[0])
    change({types:list},()=>settingsPage('types',$('.scroller').scrollTop))
  }
  if(root.addEventListener){
    root.addEventListener('pointerdown',e=>{
      const grip=e.target.closest('.grip')
      if(!grip||section!=='types'||!e.isPrimary)return
      const row=grip.closest('.type-row')
      const from=Number(grip.dataset.a.split(':')[1])
      sorting={from,to:from,row,id:e.pointerId,grip}
      grip.setPointerCapture(e.pointerId)
      sorting.timer=setTimeout(()=>{if(sorting){sorting.active=true;row.classList.add('sorting');vibrate()}},280)
    })
    root.addEventListener('pointermove',e=>{
      if(!sorting?.active||sorting.id!==e.pointerId)return
      const pane=$('.scroller'),box=pane.getBoundingClientRect()
      if(e.clientY<box.top+45)pane.scrollTop-=12
      if(e.clientY>box.bottom-45)pane.scrollTop+=12
      const rows=Array.from(root.querySelectorAll('.type-row'))
      const pos=rows.findIndex(r=>r.getBoundingClientRect().bottom>e.clientY)
      sorting.to=pos<0?rows.length-1:pos
      rows.forEach((r,i)=>r.classList.toggle('drop',i===sorting.to))
    })
    const finish=e=>{
      const drag=sorting
      if(!drag||drag.id!==e.pointerId)return
      clearTimeout(drag.timer);sorting=null
      if(!drag.active)return
      if(e.type==='pointerup'&&drag.from!==drag.to)moveType(drag.from,drag.to)
      else settingsPage('types',$('.scroller').scrollTop)
    }
    root.addEventListener('pointerup',finish)
    root.addEventListener('pointercancel',finish)
  }
  function settingsAction(a,k,i,scroll){
    const refresh=()=>settingsPage(section,scroll)
    switch(a){
      case 'pref':
        if(k==='github'||k==='license'){
          if(native)native.project(k==='license')
          else window.open(repo+(k==='license'?'/blob/main/LICENSE':''),'_blank','noopener,noreferrer')
          return
        }
        if(k==='lock'||k==='mask'){
          if(!native.protect(k,!native.enabled(k)))return fail('请先在手机系统中设置锁屏密码')
          return refresh()
        }
        if(k==='haptic'||k==='hide')return change({[k]:k==='hide'?!prefs.hide:prefs.haptic===false},refresh)
        settingsY=scroll
        if(k==='nick')form={name:prefs.nick||''}
        return settingsPage(k)
      case 'option':return change({[section]:i},()=>{applyStyle();refresh()})
      case 'editPref':
        editPos=i;listY=scroll
        if(section==='friends'){
          form={...friends()[i]||{name:'',color:(friends().length+1)%6}}
          return settingsPage('friend')
        }
        form={...types()[i]||{name:'',id:stamp(),cat:10,icon:'📦'}}
        return settingsPage('type')
      case 'savePref':{
        const name=$('.pref-text').value.trim()
        if(section==='nick'){
          if(name&&friends().some(f=>f.name===name))return fail('昵称与常用同行人重复')
          return change({nick:name||'我'},()=>settingsPage('',settingsY))
        }
        if(!name)return fail('请填写名称')
        const friend=section==='friend',prop=friend?'friends':'types'
        const list=(friend?friends():types()).slice()
        if(list.some((v,j)=>j!==editPos&&v.name===name)||friend&&['我',prefs.nick].includes(name))return fail('名称重复，请换一个')
        const value={...form,name}
        if(editPos>=0)list[editPos]=value
        else if(!friend&&list[list.length-1].id===10)list.splice(-1,0,value)
        else list.push(value)
        return change({[prop]:list},()=>settingsPage(prop,listY))
      }
      case 'removeFriend':return ask('不影响已记录的旅程。',()=>change({friends:friends().filter((_,j)=>j!==editPos)},()=>settingsPage('friends')),'移除常用同行人？','移除')
      case 'tone':case 'symbol':
        form.name=$('.pref-text').value
        if(a==='tone')form.color=i;else form.icon=palette[i]
        return refresh()
      case 'visibility':{
        const list=clone(types())
        if(!list[i].hidden&&visibleTypes().length===1)return fail('至少保留一个消费类型')
        list[i].hidden=!list[i].hidden
        return change({types:list},refresh)
      }
      case 'moveType':if(i>0)moveType(i,i-1);return
      case 'resetTypes':return ask('自定义类型和排序将被清除，已保存的账单不变。',()=>change({types:defaults()},()=>settingsPage('types')),'还原默认消费类型？','还原')
      case 'clearBin':return ask('所有最近删除的旅程和支出将永久删除。',()=>change({bin:[]},refresh),'清空最近删除？','清空')
      case 'purge':return ask('删除后无法再次恢复。',()=>change({bin:bin().filter(r=>r!==displayed[i])},refresh),'永久删除？')
      case 'recover':return bin().includes(displayed[i])?recover(displayed[i]):refresh()
    }
  }
  function sample(){
    const bills=['湖畔民宿','环海租车','夜市小吃','苍山索道'].map((project,i)=>({
      project,cat:[2,3,7,6][i],icon:['🏨','🚗','🍜','🎫'][i],value:[96000,54000,20000,24000][i],
      method:i%2,estimated:i===3,day:today(),note:'',weights:i===2?{0:1,1:1}:{0:1,1:1,2:1},returned:[]
    }))
    commit([{name:'大理 · 示例旅程',names:['我','小满','阿哲'],cover:'mountain',bills},...trips],()=>open(0))
  }
  function memberPage(scroll=0){
    const t=trip(),a=Ledger.statement(t,member)
    let rows='',sum=0
    for(const r of a.rows){
      if(!r.left)continue
      const on=selected.includes(r.i)
      if(on)sum+=r.left
      rows+=btn('selectBill:'+r.i,`<span class="tick ${on?'checked':''}">${on?'✓':''}</span><span class="flex">${esc(projectName(r.b))}<small>${esc(r.b.day)}${r.got?' · 已收 '+money(r.got):''}</small></span><b class="num">${money(r.left)}</b>`,'row pickbill',`aria-pressed="${on}"`)
    }
    const amount=manualReceipt===null?(sum/100).toFixed(2):manualReceipt
    layout(backBtn('待收款'),'',link('statement','对账单'),title(esc(t.names[member]))+
      (rows?caption('本次收款')+group(`<div class="row"><span class="currency">¥</span><input class="flex amount receipt" inputmode="decimal" aria-label="本次收款" placeholder="120.00" value="${esc(amount)}">${link('fillReceipt','全额')}</div>`)+
        caption('已选 '+money(sum)+' · 先抵扣较早的支出')+group(rows):empty('暂无可收款项')),
      rows?btn('collect','确认收款','primary'):'',scroll)
  }
  function statementView(){
    const t=trip(),a=Ledger.statement(t,member)
    const pages=Math.max(1,Math.ceil(a.rows.length/36)),page=statementPage
    const rows=a.rows.slice(page*36,(page+1)*36)
    const nav=pages>1?'<div class="line">'+link('prevSheet','上一页')+'<span>'+(page+1)+' / '+pages+'</span>'+link('nextSheet','下一页')+'</div>':''
    layout(backBtn(t.names[member]),'对账单','',nav+'<canvas class="sheet" aria-label="个人对账单预览"></canvas>',
      btn('shareSheet',(native?'分享':'保存')+(pages>1?'本页':'')+'长图','primary'))
    const canvas=$('.sheet')
    canvas.width=900
    canvas.height=520+rows.length*112
    const ctx=canvas.getContext('2d')
    const ink='#142839',sub='#516778',blue='#0066c4'
    function label(text,x,y,size,color=ink,right=false,width=760){
      ctx.font='600 '+size+'px sans-serif'
      ctx.textAlign=right?'right':'left'
      ctx.fillStyle=color
      ctx.fillText(text,x,y,width)
    }
    ctx.fillStyle='#ffffff'
    ctx.fillRect(0,0,900,canvas.height)
    ctx.fillStyle='#e8f3ff'
    ctx.fillRect(0,0,900,324)
    label(t.name,48,72,42,ink,false,580)
    label(prefs.nick&&prefs.nick!=='我'?prefs.nick+' 制单':'三人行',852,70,30,blue,true,215)
    label(t.names[member]+' · 待收款',48,136,30,sub)
    label(money(a.due),48,219,64,blue)
    label('已支付份额  '+money(a.paid),48,286,28,ink,false,390)
    label('已收款  '+money(a.received),852,286,28,ink,true,380)
    label('消费项目',48,388,27,sub)
    label('个人份额',852,388,27,sub,true)
    rows.forEach(({b,share,got,pending},i)=>{
      const y=445+i*112
      label(projectName(b),48,y,33,ink,false,475)
      label(money(share),852,y,33,ink,true,305)
      label(b.day,48,y+41,26,sub)
      label(pending?'未支付 · 未计入待收':got===share?'已收款':got?'已收 '+money(got):'待收款',852,y+41,26,pending?'#a15000':blue,true)
      ctx.fillStyle='#e2e8ec'
      ctx.fillRect(48,y+68,804,2)
    })
    label(today()+'   ·   '+(page+1)+' / '+pages,48,canvas.height-40,25,sub)
    label('未支付份额  '+money(a.unpaid),852,canvas.height-40,25,sub,true,440)
  }
  function settle(t){
    let list=''
    for(const k of ids(t).slice(1)){
      let sum=0,unpaid=0,rows=''
      t.bills.forEach((b,i)=>{
        const share=amounts(b).parts[k]
        if(!share)return
        const got=Ledger.collected(b,k,share)
        const v=settleTab===1?got:share-got
        if(!v)return
        const pending=planned(b)
        if(pending)unpaid+=v
        else sum+=v
        const detail=`<button class="flex settlement" data-a="bill:${i}"><span class="emoji">${esc(b.icon)}</span><span class="bill-name flex">${esc(projectName(b))}<small>${esc(Object.keys(b.weights).map(id=>who(t,id)).join('、'))}</small></span></button>`
        const action='return:'+i+':'+k
        const price=pending?`<span class="right"><b class="num">${money(v)}</b><small class="warn">未支付</small></span>`:`<b class="num">${money(v)}</b>`
        const line=`<div class="row expense">${detail}${price}${settleTab===1?btn(action,'撤销','link'):''}</div>`
        rows+=settleTab===0&&!pending?`<div class="swipe">${line}${btn(action,'已收款','swipe-action','aria-label="确认收到'+esc(who(t,k))+money(v)+'"')}</div>`:line
      })
      if(rows)list+=group(`<button class="row account" data-a="account:${k}">${av(t,k)}<b class="flex">${esc(who(t,k))}<small>${settleTab||!sum?'对账单':'收款与对账'}</small></b><strong class="right">${money(sum)}${unpaid?'<small>+ '+money(unpaid)+'</small>':''}</strong>${arrow}</button>`+rows)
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
      return `<div class="row member">${av(draft,k)}${k==='0'?'<b class="flex">'+esc(who(draft,k))+'</b>':`<input aria-label="同行人姓名" class="flex" data-person="${k}" placeholder="小满" maxlength="24" value="${esc(draft.names[k])}">${used?'<small>已有分摊</small>':btn('remove:'+k,'移除','danger')}`}</div>`
    }).join('')
    const quick=friends().map((f,i)=>draft.names.includes(f.name)?'':btn('friendPick:'+i,esc(f.name),'tag')).join('')
    const body=caption('旅程名称')+group(`<div class="row member"><input aria-label="旅程名称" data-field="name" maxlength="50" placeholder="大理洱海自驾游" value="${esc(draft.name)}"></div>`)+caption('出行人 · '+ids(draft).length+' 人')+
      group(rows+btn('person','＋ 添加同行人','row link'))+(quick?caption('常用同行人')+'<div class="quick">'+quick+'</div>':'')+covers()+(index>=0?group(btn('delete','删除旅程','row center danger')):'')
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
    const first=visibleTypes()[0]
    draft=b?clone(b):{day:today(),cat:first.cat,typeId:first.id,icon:first.icon,method:prefs.payment||0,estimated:false,weights:{0:1},note:'',returned:[]}
    draft.typeId=draft.typeId??draft.cat
    draft.project=b?projectName(b):first.name===categories[0]?'':first.name
    draft.named=!!draft.project&&draft.project!==(visibleTypes().find(c=>c.id===draft.typeId)?.name||categories[draft.cat])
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
      const due=Object.keys(parts).reduce((s,k)=>s+(k!=='0'&&(d.estimated||!d.returned.includes(k))?Math.max(0,parts[k]-(d.partial?.[k]||0)):0),0)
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
      const mark=`<span aria-hidden="true" style="--member:${color(k)}" class="check ${on?'on':''}">${on?'✓':''}</span><span>${esc(who(t,k))}</span>`
      const field=(unit,name)=>`<input aria-label="${esc(who(t,k))}的${name}" inputmode="decimal" maxlength="12" data-part="${k}" data-unit="${unit}" placeholder="${!on||single?'—':unit==='percent'?'50':'134.00'}"  ${!on?'disabled':single?'readonly':''}>`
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
    if(Number(draft[key])!==side)vibrate()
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
    const grid=visibleTypes().map(c=>btn('category:'+c.id,`<b>${esc(c.icon)}</b>${esc(c.name)}`,c.id===d.typeId?'on':'','aria-pressed="'+(c.id===d.typeId)+'"')).join('')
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
      const project=draft.project.trim()||types().find(c=>c.id===draft.typeId)?.name||categories[cat]
      const b=reconcile(t.bills[editing],{day,method,estimated,cat,project,note,icon,value,weights,edits})
      if(draft.typeId!==cat)b.typeId=draft.typeId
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
    if(fileBusy)return true
    if(openedRow){reveal(null);return true}
    if(menu){closeMenu();return true}
    if(confirmAction){$('.notice').remove();confirmAction=null}
    else if(draft?.showIcons){draft.showIcons=false;billForm($('.scroller').scrollTop)}
    else if(draft){draft=null;render()}
    else if(view==='settings'){if(!section)open(-1);else if(parentOf[section])settingsPage(parentOf[section],listY);else settingsPage('',settingsY)}
    else if(view==='statement'){view='account';memberPage()}
    else if(view==='account'){view='due';render()}
    else if(view==='home')return false
    else if(view==='trip')open(-1)
    else{view='trip';render()}
    return true
  }
  root.oninput=e=>{
    if(view==='account'){manualReceipt=e.target.value;$('.error').textContent=''}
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
    if(!target||fileBusy)return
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
    if(['option','pick','return','collect','pay','pref','category','friendPick','selectBill','tone','symbol','visibility'].includes(a))vibrate()
    switch(a){
      case 'settings':view='settings';return settingsPage()
      case 'pref':case 'option':case 'editPref':case 'savePref':case 'tone':case 'symbol':case 'removeFriend':case 'visibility':case 'moveType':case 'resetTypes':case 'clearBin':case 'purge':case 'recover':return settingsAction(a,k,i,scroll)
      case 'demo':return sample()
      case 'exportFile':if(!trips.length)return fail('还没有可导出的旅程');return ask('导出当前旅程、成员、账单和封面。设置与最近删除不包括在内。文件未加密，请妥善保管。',()=>fileAction(true),'导出备份？','导出')
      case 'importFile':return fileAction(false)
      case 'account':
        member=k;manualReceipt=null
        selected=Ledger.statement(trip(),k).rows.filter(r=>r.left).map(r=>r.i)
        view='account'
        return memberPage()
      case 'fillReceipt':manualReceipt=null;return memberPage(scroll)
      case 'selectBill':
        selected=selected.includes(i)?selected.filter(n=>n!==i):selected.concat(i)
        return memberPage(scroll)
      case 'collect':{
        const t=clone(trip())
        const raw=$('.receipt').value.trim()
        const value=/^\d{1,13}(\.\d{1,2})?$/.test(raw)?Math.round(Number(raw)*100):0
        try{Ledger.receive(t,member,selected,value)}catch(e){return fail(e.message)}
        return replace(t,()=>{view='due';settleTab=0;render()})
      }
      case 'statement':statementPage=0;view='statement';return statementView()
      case 'prevSheet':if(statementPage>0)statementPage--;return statementView()
      case 'nextSheet':
        if((statementPage+1)*36<Ledger.statement(trip(),member).rows.length)statementPage++
        return statementView()
      case 'shareSheet':{
        const canvas=$('.sheet')
        if(native)return native.share(canvas.toDataURL('image/png').split(',')[1])
        return canvas.toBlob(b=>download(b,'三人行对账单.png'))
      }
      case 'filter':return showMenu(k,target)
      case 'back':case 'dismiss':return back()
      case 'confirm':{const run=confirmAction;back();return run()}
      case 'open':return open(i)
      case 'members':photoRequest++;$('.scroller').scrollTop=0;draft=trip()?clone(trip()):{name:'',names:['我'],bills:[]};return tripForm()
      case 'scene':photoRequest++;draft.cover=k;return tripForm()
      case 'upload':
        if(window.TravelStore)return window.TravelStore.pickPhoto(++photoRequest)
        return $('.file').click()
      case 'friendPick':draft.names.push(friends()[i].name);return tripForm()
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
        if(settleTab===1){
          b.returned=b.returned.filter(key=>key!==p)
          if(b.partial)delete b.partial[p]
        }else{
          const share=amounts(b).parts[p]
          Ledger.receive(t,p,[i],share-Ledger.collected(b,p,share))
        }
        return replace(t,()=>render(scroll))
      }
      case 'delete':return ask(draft.bills?'旅程和支出将移至最近删除，保留 30 天。':'支出和收款记录将移至最近删除，保留 30 天。',recycle)
      case 'palette':draft.showIcons=!draft.showIcons;break
      case 'emoji':draft.icon=palette[i];draft.showIcons=false;break
      case 'category':{
        const c=visibleTypes().find(c=>String(c.id)===k)
        if(!c)return
        draft.cat=c.cat
        draft.typeId=c.id
        draft.icon=c.icon
        if(!draft.named)draft.project=c.name
        break
      }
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
  open(previewEntry&&trips.length?0:-1)
  if(previewEntry&&trip())newBill(-1)
  return back
}
