const previewRoot=document.getElementById('travel-ios')
const demoTrips=[{name:'大理洱海自驾游',cover:'mountain',names:['我','小满','阿哲','林林','佳宜'],bills:[
  {cat:2,icon:'🏨',day:'2026-12-27',weights:{0:1,1:1,2:1},method:1,estimated:false,value:96000,note:'洱海边民宿',returned:[]},
  {cat:7,icon:'🍜',day:'2026-12-27',weights:{0:1,2:1},method:0,estimated:false,value:8600,note:'过桥米线',returned:['2']},
  {cat:6,icon:'🎫',day:'2026-12-27',weights:{0:1,1:1,2:1,3:1},method:1,estimated:true,value:24000,note:'苍山索道',returned:[]},
  {cat:0,icon:'🚄',day:'2026-12-26',weights:{0:1},method:0,estimated:false,value:14500,note:'昆明南 → 大理',returned:[]}
]}]
for(const [name,cover,day,cat,value] of [
  ['上海 · 苏州 · 杭州','city','2026-11-21',0,32600],
  ['河西走廊自驾游','desert','2026-10-02',1,82600],
  ['呼伦贝尔大环线','prairie','2026-08-13',3,129800],
  ['海南环岛游','coast','2026-05-03',2,76800]
]){
  demoTrips.push({name,cover,names:['我'],bills:[{cat,icon:Ledger.icons[cat],day,weights:{0:1},method:0,estimated:false,value,note:'',returned:[]}]})
}
let lastSaved=''
function showPreview(state){
  const data=state?.privateContent
  const items=data?.version===3&&Array.isArray(data.trips)?data.trips:demoTrips
  if(JSON.stringify(items)===lastSaved)return
  lastSaved=JSON.stringify(items)
  mountTrips(previewRoot,items,trips=>{
    lastSaved=JSON.stringify(trips)
    if(trips.some(t=>t.cover?.startsWith('data:')))return true
    const snapshot={modelContent:null,privateContent:{version:3,trips}}
    if(new Blob([JSON.stringify(snapshot)]).size<16000)window.openai?.setWidgetState?.(snapshot)?.catch(()=>{})
    return true
  })
}
showPreview(window.openai?.widgetState)
window.addEventListener('openai:set_globals',e=>{if(e.detail?.globals?.widgetState)showPreview(e.detail.globals.widgetState)})
