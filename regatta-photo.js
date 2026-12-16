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
 const rotator=document.createElement('div');rotator.className='sf-map-bearing'+(compact?' sf-map-compact':'');
 const credit=document.createElement('div');credit.className='sf-map-credit';
 container.replaceChildren(rotator,credit);
 const map=L.map(rotator,{zoomControl:false,attributionControl:false,maxZoom:20,minZoom:3,dragging:!compact,touchZoom:compact?'center':true,doubleClickZoom:!compact,scrollWheelZoom:!compact,keyboard:!compact,boxZoom:!compact});
 let angle=0,following=false,requestedAngle=0,w=0,h=0,ready=false,fitAgain=false,explored=false,latest=null,layoutFrame=0,touching=false,afterPinch=0;
 function layout(){
   const width=container.clientWidth,height=container.clientHeight;
   if(width<2||height<2)return false;
   const size=following&&!compact?Math.ceil(Math.hypot(width,height)):0;
   const changed=w!==width||h!==height||rotator.dataset.rotated!==String(Boolean(size));
   if(changed){
    w=width;h=height;
    // At north-up do not translate a 100% Leaflet container: iOS can
    // initially paint it with the dimensions of the hidden dialog.
    rotator.dataset.rotated=String(Boolean(size));
    rotator.style.width=size?size+'px':'100%';rotator.style.height=size?size+'px':'100%';
    if(ready)map.invalidateSize({pan:true,debounceMoveend:true});
   }
   const delta=((requestedAngle-angle+540)%360)-180;angle+=delta;
   rotator.style.setProperty('--sf-bearing',angle+'deg');rotator.style.setProperty('--sf-counter-bearing',angle+'deg');
   return changed||!ready;
 }
 function queueLayout(){
   cancelAnimationFrame(layoutFrame);
   layoutFrame=requestAnimationFrame(()=>{
    if(!latest)return;
    const changed=layout();
    if((!explored&&(fitAgain||changed))||!ready){fitAgain=false;refresh(latest,true);}
   });
 }
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(queueLayout):null;
 observer?.observe(container);
 function setFollowing(follow,bearing){
   if(following!==follow&&!compact){
    for(const handler of [map.dragging,map.doubleClickZoom,map.boxZoom,map.keyboard]){if(follow)handler?.disable();else handler?.enable();}
    map.options.touchZoom=follow?'center':true;
    map.options.scrollWheelZoom=follow?'center':true;
   }
   following=follow;
   if(!touching&&!map._animatingZoom)requestedAngle=Number.isFinite(bearing)?bearing:0;
   layout();
 }
 function explore(e){
   if(e.type==='touchstart'){touching=e.touches.length>1;if(compact&&!touching)return;}
   explored=true;fitAgain=false;
 }
 for(const name of ['pointerdown','touchstart','wheel'])if(!compact||name==='touchstart')rotator.addEventListener(name,explore,{capture:true,passive:true});
 for(const name of ['touchend','touchcancel'])rotator.addEventListener(name,()=>{if(touching)afterPinch=Date.now()+350;touching=false;},{passive:true});
 window.visualViewport?.addEventListener('resize',queueLayout);

 map.createPane('sfArchive').style.zIndex='175';
 const overlay=L.layerGroup().addTo(map);
 let tile=null,preview=null,previewReady=false,loaded=false,timer=null,fitKey='',lastPositions=[],source=null,tryOnline=null,allowPreview=false;
 function report(status){onStatus?.(status);}
 function clearTiles(){if(timer){clearTimeout(timer);timer=null;}if(tile){tile.off();tile.remove();tile=null;}loaded=false;}
 function clearPreview(){if(preview){preview.off();preview.remove();preview=null;}previewReady=false;}
 function addPreview(){
  if(!allowPreview||preview)return;
  preview=L.imageOverlay(new URL('./demo-rade-ign.jpg?v=3410',document.baseURI).href,imageBounds,{interactive:false,pane:'sfArchive',attribution:'© IGN · BD ORTHO® · Licence Ouverte'});
  preview.on('load',()=>{previewReady=true;if(!loaded)report(tryOnline?'preview-loading':'preview');});
  preview.on('error',()=>{previewReady=false;if(!tryOnline)report('unavailable');});
  preview.addTo(map);
 }
 function layer(kind,online){
  if(source===kind&&tryOnline===online)return;
  source=kind;tryOnline=online;
  clearTiles();clearPreview();
  if(kind==='schematic'){report('schematic');return;}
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
   latest=data;
   if(container.clientWidth<2||container.clientHeight<2){fitAgain=true;return false;}
   const {boat,points,track,committee,pin,leg,simWind,kind='photo',online=true,brest=false,follow=false,rotation=0,overview=false}=data;
   const wasReady=ready,wantedFollow=following;
   setFollowing(follow,rotation);
   const items=[boat,committee,pin,...points,...track].filter(C.ok);
   const area=L.latLngBounds(imageBounds);
   const route=[committee,pin,...points].filter(C.ok);
   const overviewItems=[...route,boat].filter(C.ok);
   const useRade=!overviewItems.length&&!items.length;
   const canPreview=useRade||brest||items.some(x=>area.contains(ll(x)));
   const newKey=JSON.stringify([committee,pin,points,useRade]);
   if(force||!wasReady||(!explored&&!compact&&!wantedFollow&&newKey!==fitKey)||(follow&&!wantedFollow)){
    fitKey=newKey;
    map.invalidateSize({pan:true});
    const options={animate:false};
    if(follow&&C.ok(boat))map.setView(ll(boat),wasReady?map.getZoom():(compact?15:16),options);
    else if(overviewItems.length>1&&route.length)map.fitBounds(L.latLngBounds(overviewItems.map(ll)),{padding:[35,46],maxZoom:17,...options});
    else if((useRade||brest)&&!route.length){
     // Use the entire local preview as the coverage envelope, not a crop
     // around the boat. Keep a photo legible in a narrow portrait viewport.
     const photoZoom=map.getBoundsZoom(area,true);
     const viewZoom=map.getBoundsZoom(L.latLngBounds(radeView),false);
     map.setView(area.getCenter(),Math.min(15,Math.max(photoZoom,viewZoom)),options);
    }
    else if(overviewItems.length)map.setView(ll(overviewItems[0]),15,options);
    else map.setView(ll(items.at(-1)),15,options);
    ready=true;
    if(!wasReady){fitAgain=true;queueLayout();}
   }
   if(follow&&C.ok(boat)&&!touching&&!map._animatingZoom&&Date.now()>afterPinch&&!map.getCenter().equals(ll(boat)))map.panTo(ll(boat),{animate:false});
   lastPositions=items.length?items:[{latitude:radeCenter[0],longitude:radeCenter[1]}];
   if(allowPreview!==canPreview){allowPreview=canPreview;source=null;}
   layer(kind,online);
   credit.innerHTML=kind==='schematic'?'':loaded||online?sources[kind]?.credit??sources.photo.credit:preview?'© IGN · BD ORTHO®':'';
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
   if(C.ok(boat)&&(!follow||compact)){
    const h=Number.isFinite(boat.heading)?boat.heading:null;
    L.circleMarker(ll(boat),{radius:11,weight:2,color:'#f9fdff',fillColor:'#139bd6',fillOpacity:.85,interactive:false}).addTo(overlay);
    if(h!==null)L.marker(ll(boat),{interactive:false,keyboard:false,icon:L.divIcon({className:'sf-photo-boat',iconSize:[22,22],html:'<span style="transform:rotate('+h+'deg)">▲</span>'})}).addTo(overlay);
   }
   return true;
 }
 return {refresh,retry(){source=null;},reset(){explored=false;},zoom(delta){if(lastPositions.length){explored=true;fitAgain=false;map.setZoom(map.getZoom()+delta);}},destroy(){latest=null;cancelAnimationFrame(layoutFrame);observer?.disconnect();window.visualViewport?.removeEventListener('resize',queueLayout);clearTiles();clearPreview();map.remove();}};
}
window.SpeedFeetPhoto={create};
})();
