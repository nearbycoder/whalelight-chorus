// Source-only development server. Mirrors the Pages prefix and serves media
// ranges for scrubbing. No directory listings or access to dotfiles.
import http from 'node:http'
import { createReadStream } from 'node:fs'
import { stat, realpath } from 'node:fs/promises'
import { dirname, extname, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
const home=resolve(dirname(fileURLToPath(import.meta.url)),'..')
export const prefix='/whalelight-chorus/'
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
  '.wasm':'application/wasm','.mp4':'video/mp4','.mp3':'audio/mpeg','.vtt':'text/vtt; charset=utf-8','.woff2':'font/woff2',
  '.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.json':'application/json','.webmanifest':'application/manifest+json','.txt':'text/plain; charset=utf-8'}
export function serve(port=0) {
  const server=http.createServer(async (req,res)=>{
    const fail=code=>{res.writeHead(code);res.end(String(code))}
    try{
      if(!['GET','HEAD'].includes(req.method))return fail(405)
      let path=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname)
      if(path==='/'||path===prefix.slice(0,-1)||path===prefix+'play') {
        res.writeHead(302,{location:path.endsWith('play')?prefix+'play/':prefix});res.end();return
      }
      if(!path.startsWith(prefix))return fail(404)
      path=path.slice(prefix.length)
      if(path.endsWith('/') || !path)path+='index.html'
      if(path.split('/').some(n=>n.startsWith('.'))||!/^((play|assets|media)\/|press\/gameplay\.mp4$|index\.html$|home\.(js|css)$|release\.json$|guide-pairs\.json$|upgrades\.json$)/.test(path))return fail(404)
      const full=await realpath(resolve(home,path)),type=mime[extname(full)]
      if(!type || !full.startsWith(home+sep))return fail(404)
      const s=await stat(full)
      if(!s.isFile())return fail(404)
      const head={'Content-Type':type,'Accept-Ranges':'bytes','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}
      const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
      const start=range?Number(range[1]):0
      const end=range&&range[2]?Math.min(s.size-1,Number(range[2])):s.size-1
      if(start>end || !Number.isSafeInteger(start))return fail(416)
      if(range)head['Content-Range']='bytes '+start+'-'+end+'/'+s.size
      res.writeHead(range?206:200,{...head,'Content-Length':end-start+1})
      if(req.method==='HEAD')return res.end()
      const stream=createReadStream(full,{start,end})
      res.on('close',()=>stream.destroy())
      stream.on('error',()=>res.destroy())
      stream.pipe(res)
    }catch{fail(404)}
  })
  return new Promise((ok,no)=>{
    server.once('error',no)
    server.listen(port,'127.0.0.1',()=>ok({server,base:'http://127.0.0.1:'+server.address().port+prefix}))
  })
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url) {
  const {base}=await serve(Number(process.env.PORT||41783))
  console.log('Whalelight Chorus on '+base)
}
