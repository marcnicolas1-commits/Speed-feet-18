(function(){
'use strict';
const baseURL='https://data.geopf.fr/wmts?SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetTile&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}';
const sources={
 photo:{url:baseURL+'&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg',credit:'© <a href="https://www.data.gouv.fr/datasets/bd-ortho-r" target="_blank" rel="noopener noreferrer">IGN · BD ORTHO®</a> · Licence Ouverte'},
 plan:{url:baseURL+'&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&FORMAT=image%2Fpng',credit:'© <a href="https://cartes.gouv.fr/explorer-les-cartes/" target="_blank" rel="noopener noreferrer">IGN · Plan IGN</a>'}
};
const relay=Boolean(document.querySelector('meta[name="speedfeet-ign-relay"]'));
const radeView=[[48.307,-4.515],[48.365,-4.406]];
const imageBounds=[[48.252,-4.547],[48.420,-4.375]];
const radeCenter=[48.334,-4.470];
function create(container,onStatus){
 const L=window.L,C=window.SpeedFeetRegattaCore;
 if(!container||!L||!C)return null;
 const ll=p=>[p.latitude,p.longitude];
 const map=L.map(container,{zoomControl:false,attributionControl:true,maxZoom:20,minZoom:3});
 map.attributionControl.setPrefix(false);
 map.createPane('sfArchive').style.zIndex='175';
 const overlay=L.layerGroup().addTo(map);
 let tile=null,preview=null,previewReady=false,loaded=false,timer=null,fitKey='',lastPositions=[],source=null,tryOnline=null,allowPreview=false;
 function report(status){onStatus?.(status);}
 function clearTiles(){if(timer){clearTimeout(timer);timer=null;}if(tile){tile.off();tile.remove();tile=null;}loaded=false;}
 function clearPreview(){if(preview){preview.off();preview.remove();preview=null;}previewReady=false;}
 function addPreview(){
  if(!allowPreview||preview)return;
  preview=L.imageOverlay(new URL('./demo-rade-ign.jpg?v=3405',document.baseURI).href,imageBounds,{interactive:false,pane:'sfArchive',attribution:'© IGN · BD ORTHO® · Licence Ouverte'});
  preview.on('load',()=>{previewReady=true;if(!loaded)report(tryOnline?'preview-loading':'preview');});
  preview.on('error',()=>{previewReady=false;if(!tryOnline)report('unavailable');});
  preview.addTo(map);
 }
 function layer(kind,online){
  if(source===kind&&tryOnline===online)return;
  source=kind;tryOnline=online;
  clearTiles();clearPreview();
  report(online?'loading':allowPreview?'preview-loading':'unavailable');
  if(kind==='photo'||!online)addPreview();
  if(!online)return;
  const src=sources[kind]||sources.photo;
  const active=L.tileLayer(relay?'./ign/'+kind+'/{z}/{x}/{y}':src.url,{maxNativeZoom:19,maxZoom:20,attribution:src.credit,updateWhenIdle:true,errorTileUrl:''});
  tile=active;
  active.on('tileload',()=>{if(tile!==active)return;loaded=true;if(timer)clearTimeout(timer);report('live');});
  function failed(){
   if(tile!==active||loaded)return;
   clearTiles();addPreview();
   report(previewReady?'preview':allowPreview?'preview-loading':'unavailable');
  }
  active.on('load',()=>{if(!loaded)failed();});
  timer=setTimeout(failed,6500);active.addTo(map);
 }
 function refresh(data,force=false){
   const {boat,points,track,committee,pin,leg,simWind,kind='photo',online=true,brest=false}=data;
   const items=[boat,committee,pin,...points,...track].filter(C.ok);
   const area=L.latLngBounds(imageBounds);
   const useRade=brest||items.length===0;
   const canPreview=useRade||items.some(x=>area.contains(ll(x)));
   const newKey=JSON.stringify([committee,pin,points,useRade]);
   if(force||newKey!==fitKey){
    fitKey=newKey;map.invalidateSize({pan:false});
    if(useRade)map.fitBounds(radeView,{padding:[10,10],maxZoom:15,animate:false});
    else if(items.length===1)map.setView(ll(items[0]),15);
    else map.fitBounds(L.latLngBounds(items.map(ll)),{padding:[26,26],maxZoom:17,animate:false});
   }
   lastPositions=items.length?items:[{latitude:radeCenter[0],longitude:radeCenter[1]}];
   if(allowPreview!==canPreview){allowPreview=canPreview;source=null;}
   layer(kind,online);
   overlay.clearLayers();
   if(track.length>1)L.polyline(track.map(ll),{color:'#e4e9f4',opacity:.8,weight:2,interactive:false}).addTo(overlay);
   if(C.ok(committee)&&C.ok(pin))L.polyline([ll(committee),ll(pin)],{color:'#ffbb57',weight:5,interactive:false}).addTo(overlay);
   if(points.length>1)L.polyline(points.map(ll),{color:'#8ee1ff',weight:3,dashArray:'6 5',interactive:false}).addTo(overlay);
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
 return {refresh,zoom(delta){if(lastPositions.length)map.setZoom(map.getZoom()+delta);},destroy(){clearTiles();clearPreview();map.remove();}};
}
window.SpeedFeetPhoto={create};
})();
