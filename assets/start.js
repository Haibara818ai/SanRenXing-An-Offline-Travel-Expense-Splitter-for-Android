try {
  const data=JSON.parse(TravelStore.read())
  const modern=data?.format===2
  const trips=modern?data.trips:Array.isArray(data)?data:data.legacy.map(Ledger.legacy)
  if(!Array.isArray(trips)||modern&&(!data.prefs||typeof data.prefs!=='object'))throw Error()
  if(!modern&&!Array.isArray(data)&&!TravelStore.write(JSON.stringify(trips)))throw Error()
  const save=(items,prefs)=>TravelStore.write(JSON.stringify(Object.keys(prefs).length?{format:2,trips:items,prefs}:items))
  window.tripBack=mountTrips(document.getElementById('travel-ios'),trips,save,false,modern?data.prefs:{})
} catch(e) {
  document.getElementById('travel-ios').textContent='账本加载失败。请重新打开应用，请勿清除数据。'
}
