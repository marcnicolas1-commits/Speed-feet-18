import fs from 'node:fs';
import path from 'node:path';
const target=process.argv[2]||'dist/server/index.js';
const source=process.argv[3]||'.';
const files={
 'index.html':'text/html; charset=utf-8','app.js':'text/javascript; charset=utf-8','navigation-store.js':'text/javascript; charset=utf-8',
 'regatta-core.js':'text/javascript; charset=utf-8','regatta.js':'text/javascript; charset=utf-8','regatta-demo.js':'text/javascript; charset=utf-8',
 'regatta-audio.js':'text/javascript; charset=utf-8','regatta-photo.js':'text/javascript; charset=utf-8','sw.js':'text/javascript; charset=utf-8',
 'styles.css':'text/css; charset=utf-8','regatta.css':'text/css; charset=utf-8','manifest.webmanifest':'application/manifest+json',
 'vendor/leaflet/leaflet.js':'text/javascript; charset=utf-8','vendor/leaflet/leaflet.css':'text/css; charset=utf-8','vendor/leaflet/LICENSE':'text/plain; charset=utf-8',
 'icon-180.png':'image/png','icon-192.png':'image/png','icon-512.png':'image/png','demo-rade-ign.jpg':'image/jpeg'
};
for(const name of fs.readdirSync(path.join(source,'vendor/leaflet/images')))if(/^[-a-z0-9]+\.png$/.test(name))files['vendor/leaflet/images/'+name]='image/png';
const assets=Object.fromEntries(Object.entries(files).map(([p,type])=>{
 let b=fs.readFileSync(path.join(source,p));
 if(p==='index.html')b=Buffer.from(b.toString('utf8').replace('</head>','<meta name="speedfeet-ign-relay" content="same-origin">\n</head>'));
 return ['/'+p,[type,b.toString('base64')]];
}));
const entry=`const ASSETS=${JSON.stringify(assets)};\n`+String.raw`
const MIME={photo:'image/jpeg',plan:'image/png'};
const LAYER={photo:'ORTHOIMAGERY.ORTHOPHOTOS',plan:'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2'};
function staticContent(path,head){
 const key=path==='/'?'/index.html':path;
 if(!Object.hasOwn(ASSETS,key))return new Response('Not found',{status:404});
 const [type,b64]=ASSETS[key];
 return new Response(head?null:Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),{headers:{
  'Content-Type':type, 'Cache-Control':key==='/index.html'||key==='/sw.js'?'no-cache':'private, max-age=3600',
  'X-Content-Type-Options':'nosniff'
 }});
}
async function tile(match,req){
 const [,kind,z,x,y]=match;const zoom=Number(z),lim=2**zoom;
 if(zoom>19||Number(x)>=lim||Number(y)>=lim)return new Response('Invalid tile',{status:400});
 const u=new URL('https://data.geopf.fr/wmts');
 const fields={SERVICE:'WMTS',VERSION:'1.0.0',REQUEST:'GetTile',STYLE:'normal',TILEMATRIXSET:'PM',TILEMATRIX:z,TILECOL:x,TILEROW:y,LAYER:LAYER[kind],FORMAT:MIME[kind]};
 for(const [k,v] of Object.entries(fields))u.searchParams.set(k,v);
 try{
  const r=await fetch(u,{signal:AbortSignal.timeout(6000),redirect:'error',headers:{Accept:MIME[kind]},cf:{cacheEverything:true,cacheTtlByStatus:{'200-299':43200,'400-499':15,'500-599':0}}});
  const t=r.headers.get('Content-Type')?.split(';')[0];
  if(!r.ok||t!==MIME[kind])return new Response('Fond IGN indisponible',{status:502});
  if(req.method==='HEAD'){await r.body?.cancel();return new Response(null,{headers:{'Content-Type':t,'Cache-Control':'private, max-age=43200'}});}
  return new Response(r.body,{headers:{'Content-Type':t,'Cache-Control':'private, max-age=43200','X-Content-Type-Options':'nosniff'}});
 }catch{return new Response('Fond IGN indisponible',{status:502});}
}
export default {async fetch(req){
 const u=new URL(req.url);
 if(req.method!=='GET'&&req.method!=='HEAD')return new Response('Method not allowed',{status:405});
 const match=u.pathname.match(/^\/ign\/(photo|plan)\/(\d{1,2})\/(\d{1,6})\/(\d{1,6})$/);
 if(match)return tile(match,req);
 return staticContent(u.pathname,req.method==='HEAD');
}};
`;
fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,entry);
console.log('Packaged SpeedFeet Worker: '+Object.keys(assets).length+' static assets + a constrained IGN tile relay.');
