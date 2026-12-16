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
function create(container,onStatus,{compact=false}={}){
 const L=window.L,C=window.SpeedFeetRegattaCore;
 if(!container||!L||!C)return null;
 const ll=p=>[p.latitude,p.longitude];
 const rotator=document.createElement('div');rotator.className='sf-map-bearing';
 const credit=document.createElement('div');credit.className='sf-map-credit';
 container.replaceChildren(rotator,credit);
 const map=L.map(rotator,{zoomControl:false,attributionControl:false,maxZoom:20,minZoom:3,dragging:!compact,touchZoom:!compact,doubleClickZoom:!compact,scrollWheelZoom:!compact,keyboard:!compact,boxZoom:!compact});
 let angle=0,following=false,requestedAngle=0,w=0,h=0,expanded=false;
 function layout(){
   const width=container.clientWidth,height=container.clientHeight;
   // Size the actual tile canvas so rotation never exposes its corners.
   const size=requestedAngle!==0?Math.ceil(Math.hypot(width,height)):0;
   if(w!==width||h!==height||expanded!==Boolean(size)){
    w=width;h=height;expanded=Boolean(size);
    rotator.style.width=size?size+'px':'100%';rotator.style.height=size?size+'px':'100%';
    if(map._loaded)map.invalidateSize({pan:true,debounceMoveend:true});
   }
   const delta=((requestedAngle-angle+540)%360)-180;angle+=delta;
   rotator.style.setProperty('--sf-bearing',angle+'deg');rotator.style.setProperty('--sf-counter-bearing',angle+'deg');
 }
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(layout):null;
 observer?.observe(container);
 function setFollowing(follow,bearing){
   if(following!==follow&&!compact){for(const handler of [map.dragging,map.touchZoom,map.doubleClickZoom,map.boxZoom,map.keyboard]){if(follow)handler?.disable();else handler?.enable();}}
   following=follow;requestedAngle=Number.isFinite(bearing)?bearing:0;layout();
 }

 map.createPane('sfArchive').style.zIndex='175';
 const overlay=L.layerGroup().addTo(map);
 let tile=null,preview=null,previewReady=false,loaded=false,timer=null,fitKey='',lastPositions=[],source=null,tryOnline=null,allowPreview=false;
 function report(status){onStatus?.(status);}
 function clearTiles(){if(timer){clearTimeout(timer);timer=null;}if(tile){tile.off();tile.remove();tile=null;}loaded=false;}
 function clearPreview(){if(preview){preview.off();preview.remove();preview=null;}previewReady=false;}
 function addPreview(){
  if(!allowPreview||preview)return;
  preview=L.imageOverlay(new URL('./demo-rade-ign.jpg?v=3406',document.baseURI).href,imageBounds,{interactive:false,pane:'sfArchive',attribution:'© IGN · BD ORTHO® · Licence Ouverte'});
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
   const {boat,points,track,committee,pin,leg,simWind,kind='photo',online=true,brest=false,follow=false,rotation=0,overview=false}=data;
   setFollowing(follow,rotation);
   const items=[boat,committee,pin,...points,...track].filter(C.ok);
   const area=L.latLngBounds(imageBounds);
   const overviewItems=[committee,pin,...points,boat].filter(C.ok);
   const useRade=(brest&&!overview)||items.length===0;
   const canPreview=useRade||items.some(x=>area.contains(ll(x)));
   const newKey=JSON.stringify([committee,pin,points,useRade,follow]);
   if(force||newKey!==fitKey){
    fitKey=newKey;map.invalidateSize({pan:false});
    if(follow&&C.ok(boat))map.setView(ll(boat),force||!map._loaded?(compact?15:16):map.getZoom(),{animate:false});
    else if(overview&&overviewItems.length>1)map.fitBounds(L.latLngBounds(overviewItems.map(ll)),{padding:[32,45],maxZoom:17,animate:false});
    else if(useRade)map.fitBounds(radeView,{padding:[10,10],maxZoom:15,animate:false});
    else if(items.length===1)map.setView(ll(items[0]),15);
    else map.fitBounds(L.latLngBounds(items.map(ll)),{padding:[26,26],maxZoom:17,animate:false});
   }
   if(follow&&C.ok(boat)&&!map.getCenter().equals(ll(boat)))map.panTo(ll(boat),{animate:false});
   lastPositions=items.length?items:[{latitude:radeCenter[0],longitude:radeCenter[1]}];
   if(allowPreview!==canPreview){allowPreview=canPreview;source=null;}
   layer(kind,online);
   credit.innerHTML=loaded||online?sources[kind]?.credit??sources.photo.credit:preview?'© IGN · BD ORTHO®':'';
   overlay.clearLayers();
   if(track.length>1)L.polyline(track.map(ll),{color:'#e4e9f4',opacity:.8,weight:2,interactive:false}).addTo(overlay);
   if(C.ok(committee)&&C.ok(pin))L.polyline([ll(committee),ll(pin)],{color:'#ffbb57',weight:5,interactive:false}).addTo(overlay);
   if(points.length>1)L.polyline(points.map(ll),{color:'#8ee1ff',weight:3,dashArray:'6 5',interactive:false}).addTo(overlay);
   points.forEach((p,i)=>{
     L.circleMarker(ll(p),{radius:i===leg?9:7,weight:2,color:'#e6f8ff',fillColor:i===leg?'#0570aa':'#164b6c',fillOpacity:1,interactive:false}).addTo(overlay)
      .bindTooltip('<span>'+String(i+1)+'</span>',{permanent:true,direction:'center',className:'sf-photo-label'});
     if(Number.isFinite(simWind)&&i>0){const prev=points[i-1],r=C.range(prev,p),d=C.offset(prev,p),mid=C.position(prev,d.x/2,d.y/2);
       L.marker(ll(mid),{interactive:false,keyboard:false,icon:L.divIcon({className:'sf-photo-angle',html:'<span>'+String(Math.round(C.angle(r.bearing,simWind)))+'°</span>'})}).addTo(overlay);}
   });
   if(C.ok(boat)){
    const h=Number.isFinite(boat.heading)?boat.heading:null;
    L.circleMarker(ll(boat),{radius:11,weight:2,color:'#f9fdff',fillColor:'#139bd6',fillOpacity:.85,interactive:false}).addTo(overlay);
    if(h!==null)L.marker(ll(boat),{interactive:false,keyboard:false,icon:L.divIcon({className:'sf-photo-boat',iconSize:[22,22],html:'<span style="transform:rotate('+h+'deg)">▲</span>'})}).addTo(overlay);
   }
   return true;
 }
 return {refresh,retry(){source=null;},zoom(delta){if(lastPositions.length)map.setZoom(map.getZoom()+delta);},destroy(){observer?.disconnect();clearTiles();clearPreview();map.remove();}};
}
window.SpeedFeetPhoto={create};
})();
