(function(){
'use strict';
const url='https://data.geopf.fr/wmts?SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetTile&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&FORMAT=image%2Fjpeg&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}';
function create(container,onUnavailable){
 const L=window.L,C=window.SpeedFeetRegattaCore;
 if(!container||!L||!C)return null;
 const ll=p=>[p.latitude,p.longitude];
 const map=L.map(container,{zoomControl:false,attributionControl:true,maxZoom:20,minZoom:3});
 map.attributionControl.setPrefix(false);
 const overlay=L.layerGroup().addTo(map);
 let tile=null,loaded=false,timer=null,fitKey='',lastPositions=[];
 const unavailable=()=>{if(!loaded)onUnavailable?.();};
 function refresh(data,force=false){
   const {boat,points,track,committee,pin,leg,simWind}=data;
   const items=[boat,committee,pin,...points,...track].filter(C.ok);
   if(!items.length)return false;
   lastPositions=items;
   const newKey=JSON.stringify([committee,pin,points]);
   if(force||newKey!==fitKey){
    fitKey=newKey;
    if(items.length===1)map.setView(ll(items[0]),15);
    else map.fitBounds(L.latLngBounds(items.map(ll)),{padding:[26,26],maxZoom:17,animate:false});
   }
   if(!tile){
    tile=L.tileLayer(url,{maxNativeZoom:19,maxZoom:20,attribution:'© <a href="https://www.data.gouv.fr/datasets/bd-ortho-r" target="_blank" rel="noopener noreferrer">IGN · BD ORTHO®</a> · Licence Ouverte'});
    tile.on('tileload',()=>{loaded=true;if(timer)clearTimeout(timer);});
    tile.on('load',()=>{if(!loaded)unavailable();});
    timer=setTimeout(unavailable,7000);
    tile.addTo(map);
   }
   overlay.clearLayers();
   if(track.length>1)L.polyline(track.map(ll),{color:'#d6e0e9',opacity:.8,weight:2,interactive:false}).addTo(overlay);
   if(C.ok(committee)&&C.ok(pin))L.polyline([ll(committee),ll(pin)],{color:'#ffc36c',weight:4,interactive:false}).addTo(overlay);
   if(points.length>1)L.polyline(points.map(ll),{color:'#7ad2ff',weight:3,dashArray:'6 5',interactive:false}).addTo(overlay);
   points.forEach((p,i)=>{
     L.circleMarker(ll(p),{radius:i===leg?9:7,weight:2,color:'#e6f8ff',fillColor:i===leg?'#0570aa':'#164b6c',fillOpacity:1,interactive:false}).addTo(overlay)
      .bindTooltip(String(i+1),{permanent:true,direction:'center',className:'sf-photo-label'});
     if(Number.isFinite(simWind)&&i>0){const prev=points[i-1],r=C.range(prev,p),d=C.offset(prev,p),mid=C.position(prev,d.x/2,d.y/2);
       L.marker(ll(mid),{interactive:false,icon:L.divIcon({className:'sf-photo-angle',html:String(Math.round(C.angle(r.bearing,simWind)))+'°'})}).addTo(overlay);}
   });
   if(C.ok(boat)){
    const h=Number.isFinite(boat.heading)?boat.heading:0;
    L.circleMarker(ll(boat),{radius:11,weight:2,color:'#f9fdff',fillColor:'#139bd6',fillOpacity:.85,interactive:false}).addTo(overlay);
    L.marker(ll(boat),{interactive:false,icon:L.divIcon({className:'sf-photo-boat',iconSize:[22,22],html:'<span style="transform:rotate('+h+'deg)">▲</span>'})}).addTo(overlay);
   }
   return true;
 }
 return {refresh,zoom(delta){if(lastPositions.length)map.setZoom(map.getZoom()+delta);},destroy(){if(timer)clearTimeout(timer);map.remove();}};
}
window.SpeedFeetPhoto={create};
})();
