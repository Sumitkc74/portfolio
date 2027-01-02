// Local test server: extensionless routes map to .html files, like production.
const http=require('http'),fs=require('fs'),path=require('path');
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.xml':'application/xml','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon','.pdf':'application/pdf','.webmanifest':'application/manifest+json','.txt':'text/plain'};
http.createServer((req,res)=>{
 let p=decodeURIComponent(new URL(req.url,'http://x').pathname);
 if(p==='/')p='/index.html';
 let file=path.join(__dirname,p);
 if(!path.extname(file)&&fs.existsSync(file+'.html'))file+='.html';
 if(!file.startsWith(__dirname)||!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.writeHead(404);return res.end('not found');}
 res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});
 fs.createReadStream(file).pipe(res);
}).listen(4173,'127.0.0.1');
