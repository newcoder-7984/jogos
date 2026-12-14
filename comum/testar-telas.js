// Tira prints de cada jogo em iPhone, iPad mini e iPad Pro, em pé e deitado.
// Uso: node comum/testar-telas.js [pastas separadas por vírgula, ex: snake/,forca/] [pasta de saída]
// Opcional: CLICK="seletor1|seletor2" para entrar no jogo antes do print; ESPERA=ms; TAG=sufixo.
// Mostra também se a página ficou maior que a tela (scroll) e erros de JavaScript.
const { chromium, devices } = require('playwright');
const http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.json':'application/json'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.startsWith('/jogos'))p=p.slice(6);let f=path.join(root,p);if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f)){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(8123);
const sizes={iphone:[390,844],ipadmini:[744,1133],ipadpro:[1024,1366]};
(async()=>{
 const b=await chromium.launch();
 const pages=(process.argv[2]||'index.html,bicudos-bravos/,campo-minado/,snake/,forca/,sudoku/').split(',');
 const out=process.argv[3]||'/tmp/telas'; fs.mkdirSync(out,{recursive:true});
 for(const pg of pages){for(const [n,[w,h]] of Object.entries(sizes)){for(const o of ['p','l']){
  const [W,H]=o=='p'?[w,h]:[h,w];
  const c=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:1,hasTouch:true,isMobile:n=='iphone'});
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8123/jogos/'+pg);await p.waitForTimeout(700);
  if(process.env.CLICK){for(const s of process.env.CLICK.split('|')){try{await p.locator(s).first().click({timeout:1500});await p.waitForTimeout(+(process.env.ESPERA||500));}catch(e){}}}
  const ov=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight}));
  const name=(pg.replace(/[\/.]/g,'')||'home')+'-'+n+'-'+o+(process.env.TAG||'');
  await p.screenshot({path:`${out}/${name}.png`});
  console.log(name,W+'x'+H,'scroll',ov.sw+'x'+ov.sh,errs.join(';'));
  await c.close();}}}
 await b.close();srv.close();
})();
