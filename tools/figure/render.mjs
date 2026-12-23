import {chromium} from 'playwright-core';import fs from 'fs';
const [,,dir,size='420',...only]=process.argv;fs.mkdirSync(dir,{recursive:true});
const b=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext();const mk=async()=>{const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('http://127.0.0.1:8098/render.html');await p.waitForFunction('window.ready',null,{timeout:20000});return p};
const ps=await Promise.all([mk(),mk()]);const ids=only.length?only:await ps[0].evaluate('ids');console.log('missing',await ps[0].evaluate('missing'));
let i=0;await Promise.all(ps.map(async p=>{while(i<ids.length){const id=ids[i++];const r=await p.evaluate(([a,s])=>{try{return make(a,s)}catch(e){return{err:e.stack}}},[id,+size]);if(r.err){console.log(id,r.err);continue}
 r.out.forEach(([d],k)=>fs.writeFileSync(`${dir}/${id}-${k+1}.webp`,Buffer.from(d.split(',')[1],'base64')));console.log(id,r.notes.join(' | '))}}));
await b.close();
