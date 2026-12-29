try {
  const data=JSON.parse(TravelStore.read())
  const trips=Array.isArray(data)?data:data.legacy.map(Ledger.legacy)
  if(!Array.isArray(data)&&!TravelStore.write(JSON.stringify(trips)))throw Error()
  window.tripBack=mountTrips(document.getElementById('travel-ios'),trips,items=>TravelStore.write(JSON.stringify(items)))
} catch(e) {
  document.getElementById('travel-ios').textContent='账本加载失败。请重新打开应用，请勿清除数据。'
}
