// static server over the game, read-only
const http=require('http'),fs=require('fs'),path=require('path');
const R=process.env.GAME||'/Users/macbook/Desktop/reflex game'; const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.mp3':'audio/mpeg','.json':'application/json'};
http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]); if(p==='/')p='/index.html'; const f=path.join(R,p); if(!f.startsWith(R)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()} r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream','cache-control':'no-store'}); fs.createReadStream(f).pipe(r)}).listen(+process.argv[2]||4710,'127.0.0.1');
