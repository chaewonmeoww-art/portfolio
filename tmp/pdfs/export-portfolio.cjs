const fs=require('fs'),path=require('path');
const {chromium}=require('C:/Users/LG/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const root=process.cwd();const source=fs.readFileSync('index.html','utf8');
 const style=source.match(/<style>([\s\S]*?)<\/style>/)[1];
 const body=source.match(/<body>([\s\S]*?)<\/body>/)[1].replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'');
 const printCSS=`
 *{animation:none!important;transition:none!important;box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
 html,body{margin:0!important;padding:0!important;overflow:visible!important;height:auto!important;background:white;}
 .top-nav,.hb-fade,.graphic-chapter-overlay,.graphic-lightbox,.graphic-banner-toggle,.graphic-poster-toggle,.graphic-hint,.graphic-top{display:none!important;}
 .resume,.index-wrap{margin-top:0!important;}
 .resume .left,.resume .right .block,.index .proj,.tov-char,.tov-desc,.tky-architecture,.tky-background-card{opacity:1!important;visibility:visible!important;transform:none!important;}
 .intro-wrap,.hb,.graphic-gallery{position:relative!important;top:auto!important;}
 .hb{height:1000px!important;min-height:1000px!important;}
 .hb-inner{position:absolute!important;inset:0!important;}
 .hb-text{opacity:1!important;visibility:visible!important;}
 .hb-screen img{transform:none!important;}
 .hb.project-intro:has(.hb-mock) .hb-text{width:28%!important;max-width:450px!important;}
 .stage-flat,#panelIndex,#panelTracksy,#tracksyStage{height:auto!important;overflow:visible!important;transform:none!important;position:relative!important;}
 .tov-title,.tov-desc,.tov-char,.tov-speech,.tky-map-grid,.tky-map-system{opacity:1!important;visibility:visible!important;}
 .graphic-panel[hidden]{display:block!important;}
 .graphic-panels{height:auto!important;min-height:0!important;}
 .graphic-panel{margin-bottom:60px;}
 .graphic-banner-row,.graphic-poster-row{display:block!important;overflow:visible!important;}
 .graphic-banner-group,.graphic-poster-group{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:24px!important;width:100%!important;padding:0!important;transform:none!important;}
 .graphic-card{width:auto!important;min-width:0!important;}
 .graphic-banner-group .graphic-card-button{height:auto!important;aspect-ratio:3!important;}
 .graphic-poster-group .graphic-card-button{height:auto!important;aspect-ratio:2/3!important;}
 .graphic-poster-group .graphic-card-button img{width:100%!important;height:100%!important;object-fit:contain!important;}
 .graphic-banner-group[aria-hidden],.graphic-poster-group[aria-hidden]{display:none!important;}
 .graphic-gallery{padding:70px 70px 40px!important;}
 #graphicTitle{opacity:1!important;}
 .graphic-toolbar,.graphic-panels,.graphic-footer{opacity:1!important;transform:none!important;}
 .tky-background-card{opacity:1!important;}
 .pf-pdf-cover{height:1000px;display:flex;align-items:center;justify-content:center;background:#111;color:#fff;font:900 160px Arial;letter-spacing:-.045em;}
 `;
 const base='http://127.0.0.1:8791/';
 const shell=content=>'<!doctype html><html lang="ko"><head><meta charset="utf-8"><base href="'+base+'"><style>'+style+'\n'+printCSS+'</style></head><body>'+content+'</body></html>';
 const browser=await chromium.launch({channel:'msedge',headless:true});
 const page=await browser.newPage({viewport:{width:1600,height:1000},deviceScaleFactor:1});
 await page.goto(base,{waitUntil:'domcontentloaded'});
 await page.setContent(shell(body),{waitUntil:'load',timeout:120000});
 await page.evaluate(()=>{document.querySelectorAll('[data-background]').forEach(el=>el.style.backgroundImage='url("'+el.dataset.background+'")');document.querySelectorAll('img').forEach(el=>el.loading='eager');});
 await page.evaluate(()=>document.fonts.ready);
 const selectors=['#about','.index','#proj-tracksy','.proc-tracksy','.tky-architecture','.tky-background','.tky-problem-summary','.tky-solution','.tky-design-process','.tky-usability','.tky-record-flow','.tky-core-features','section#proj-buja','.buja-prob','.buja-comp','.buja-proc','.dsys-buja','section#proj-darkeden','#darkeden-process','#darkeden-tobe','#darkeden-design-guide','section#proj-honeybrown','#honeybrown-process','section[data-case-motion="honeybrown"].tobe','section[data-case-motion="honeybrown"].dsys','section#proj-mac','.proc-mac','.tobe-mac','.dsys-mac'];
 const sections=[{name:'Cover',html:'<section class="pf-pdf-cover">PORTFOLIO</section>'}];
 for(const selector of selectors){const node=page.locator(selector).first();if(await node.count())sections.push({name:selector,html:await node.evaluate(el=>el.outerHTML)});else console.log('MISSING SECTION '+selector);}
 // Print each category once, including artwork which is hidden or rolling on the website.
 for(const category of ['banner','poster','detail']){
  const gallery=await page.locator('#graphic').evaluate((el,category)=>{
   const copy=el.cloneNode(true);copy.querySelectorAll('.graphic-panel').forEach(panel=>{if(panel.id!=='graphic-panel-'+category)panel.remove();else panel.removeAttribute('hidden');});
   copy.querySelectorAll('.graphic-toolbar,.graphic-footer').forEach(el=>el.remove());
   const sub=document.createElement('p');sub.style.cssText='font-size:24px;margin:20px 0 36px;color:#555';sub.textContent={banner:'BANNER DESIGN',poster:'POSTER DESIGN',detail:'PRODUCT DETAIL DESIGN'}[category];copy.querySelector('header').append(sub);
   return copy.outerHTML;
  },category);
  sections.push({name:'Graphic '+category,html:gallery});
 }
 const manifest=[];
 for(let i=0;i<sections.length;i++){
  if(process.argv[2] && !process.argv[2].split(',').map(Number).includes(i+1))continue;
  const item=sections[i];await page.setContent(shell(item.html),{waitUntil:'load',timeout:120000});
  await page.evaluate(()=>{document.querySelectorAll('[data-background]').forEach(el=>el.style.backgroundImage='url("'+el.dataset.background+'")');document.querySelectorAll('img').forEach(el=>el.loading='eager');});
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(img=>img.complete?Promise.resolve():new Promise(resolve=>{img.onload=resolve;img.onerror=resolve;})));});
  const height=await page.evaluate(()=>Math.ceil(Math.max(document.body.scrollHeight,document.body.getBoundingClientRect().height,1000)));
  const file=path.join(root,'tmp/pdfs',String(i+1).padStart(2,'0')+'.pdf');
  if(i===11)await page.screenshot({path:'tmp/pdfs/record-flow.png',fullPage:true});
  await page.pdf({path:file,width:'1600px',height:height+'px',printBackground:true,scale:i===11?.9:1,margin:{top:0,bottom:0,left:0,right:0},preferCSSPageSize:false});
  manifest.push({page:i+1,name:item.name,height,file});
  console.log(JSON.stringify({page:i+1,name:item.name,height}));
 }
 if(!process.argv[2])fs.writeFileSync('tmp/pdfs/manifest.json',JSON.stringify(manifest,null,2));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
