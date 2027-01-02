const $=id=>document.getElementById(id);
const DB_NAME='flipbook-reader',STORE='books',MEMORY_STORE='assistantMemory',META_KEY='flipbook-reader-meta-v2';
let db=null,currentBook=null,pdfDoc=null,flip=null,searchIndex=[],toastTimer=null;
const readMeta=()=>{try{return JSON.parse(localStorage.getItem(META_KEY)||'{}')}catch{return {}}};
const saveMeta=v=>{try{localStorage.setItem(META_KEY,JSON.stringify(v));return true}catch(error){console.warn('Metadata could not be saved:',error);notify('Bookmarks or notes could not be saved. Device storage may be full.');return false}};
const meta=readMeta();
if(window.pdfjsLib)pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
async function loadPdfDocument(data){
  if(!window.pdfjsLib)throw new Error('PDF reader library did not load. Connect to internet once and refresh.');
  let source;
  if(data instanceof Blob)source=new Uint8Array(await data.arrayBuffer());
  else if(data instanceof ArrayBuffer)source=new Uint8Array(data.slice(0));
  else if(ArrayBuffer.isView(data))source=new Uint8Array(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength));
  else throw new Error('Saved PDF data is missing or has an unsupported format. Please add this PDF again.');
  if(!source.byteLength)throw new Error('Saved PDF file is empty. Please add this PDF again.');
  try{return await pdfjsLib.getDocument({data:source}).promise}
  catch(workerError){
    console.warn('PDF worker load failed; retrying without worker:',workerError);
    const retryBytes=source.slice();
    return await pdfjsLib.getDocument({data:retryBytes,disableWorker:true}).promise;
  }
}
function notify(message){const t=$('toast');t.textContent=message;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2600)}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,2);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE,{keyPath:'id'});if(!req.result.objectStoreNames.contains(MEMORY_STORE))req.result.createObjectStore(MEMORY_STORE,{keyPath:'id'})};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
function getShelfBooks(){return new Promise((resolve,reject)=>{const out=[],r=db.transaction(STORE).objectStore(STORE).openCursor();r.onsuccess=()=>{const cur=r.result;if(cur){const b=cur.value;out.push({id:b.id,name:b.name,pages:b.pages,added:b.added,cover:b.cover||null});cur.continue()}else resolve(out)};r.onerror=()=>reject(r.error)})}
function getBook(id){return new Promise((resolve,reject)=>{const r=db.transaction(STORE).objectStore(STORE).get(id);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
function putBook(book){return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite'),r=tx.objectStore(STORE).put(book);tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||r.error||new Error('Storage transaction failed'));tx.onerror=()=>reject(tx.error||r.error||new Error('Storage transaction failed'))})}
function getAssistantMemory(id){return new Promise((resolve,reject)=>{const r=db.transaction(MEMORY_STORE).objectStore(MEMORY_STORE).get(id);r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>reject(r.error)})}
function putAssistantMemory(record){return new Promise((resolve,reject)=>{const tx=db.transaction(MEMORY_STORE,'readwrite'),r=tx.objectStore(MEMORY_STORE).put(record);tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||r.error);tx.onerror=()=>reject(tx.error||r.error)})}
function deleteAssistantMemory(id){return new Promise((resolve,reject)=>{const tx=db.transaction(MEMORY_STORE,'readwrite');tx.objectStore(MEMORY_STORE).delete(id);tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);tx.onerror=()=>reject(tx.error)})}
function deleteBook(id){return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite'),r=tx.objectStore(STORE).delete(id);tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||r.error||new Error('Delete failed'));tx.onerror=()=>reject(tx.error||r.error||new Error('Delete failed'))})}
function exportBook(book){
  try{
    const blob=new Blob([book.data],{type:'application/pdf'});
    const url=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=url;link.download=book.name.toLowerCase().endsWith('.pdf')?book.name:book.name+'.pdf';
    document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
    notify('PDF export started');
  }catch(error){notify('Could not export PDF: '+error.message)}
}
let deferredInstallPrompt=null;
const installButton=$('installBtn');
if(installButton&&(matchMedia('(display-mode: standalone)').matches||navigator.standalone===true))installButton.hidden=true;
addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();
  deferredInstallPrompt=event;
  if(installButton)installButton.hidden=false;
});
addEventListener('appinstalled',()=>{
  deferredInstallPrompt=null;
  if(installButton)installButton.hidden=true;
  notify('Flipbook Reader installed');
});
if(installButton)installButton.onclick=async()=>{
  if(!deferredInstallPrompt){
    notify('Chrome menu ⋮ खोलें और “Install app” या “Add to Home screen” चुनें');
    return;
  }
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt=null;
  installButton.hidden=true;
};
function updateNetwork(){const online=navigator.onLine,el=$('networkState');el.className='network '+(online?'online':'offline');el.querySelector('span').textContent=online?'Online':'Offline'}
addEventListener('online',updateNetwork);addEventListener('offline',updateNetwork);updateNetwork();
function applyTheme(theme){document.documentElement.dataset.theme=theme;try{localStorage.setItem('flipbook-theme',theme)}catch(error){console.warn('Theme preference could not be saved:',error)}$('themeBtn').textContent=theme==='dark'?'☼':'☾';document.querySelector('meta[name="theme-color"]').content=theme==='dark'?'#101114':'#f5f3ee'}
let savedTheme='dark';try{savedTheme=localStorage.getItem('flipbook-theme')||'dark'}catch(error){console.warn('Theme preference unavailable:',error)}
applyTheme(savedTheme);
$('themeBtn').onclick=()=>applyTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');
if('serviceWorker'in navigator&&location.protocol!=='file:')addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
function getBookMeta(id){return meta.books?.[id]||{}}
function setBookMeta(id,patch){meta.books=meta.books||{};meta.books[id]={...getBookMeta(id),...patch};saveMeta(meta)}
const coverJobs=new Set();
async function makeBookCover(data){
  if(!window.pdfjsLib)return null;
  let doc=null;
  try{
    doc=await loadPdfDocument(data);
    const page=await doc.getPage(1),base=page.getViewport({scale:1});
    const viewport=page.getViewport({scale:Math.min(0.7,420/base.width)});
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(viewport.width));canvas.height=Math.max(1,Math.round(viewport.height));
    await page.render({canvasContext:canvas.getContext('2d',{alpha:false}),viewport}).promise;
    const cover=canvas.toDataURL('image/jpeg',0.78);canvas.width=1;canvas.height=1;page.cleanup();return cover;
  }catch(error){console.warn('Book cover preview unavailable:',error);return null}
  finally{if(doc)try{await doc.destroy()}catch{}}
}
async function ensureBookCover(id,card){
  if(coverJobs.has(id))return;coverJobs.add(id);
  try{const full=await getBook(id);if(!full||full.cover)return;const cover=await makeBookCover(full.data);if(!cover)return;full.cover=cover;await putBook(full);
    if(card?.isConnected){const el=card.querySelector('.book-cover');if(el)el.innerHTML='<img class="book-cover-image" alt="Book cover" src="'+cover+'">';}
  }catch(error){console.warn('Could not save PDF cover:',error)}finally{coverJobs.delete(id)}
}
async function renderShelf(){const books=await getShelfBooks(),query=$('librarySearch').value.trim().toLowerCase(),filter=$('categoryFilter').value;let shown=books.filter(b=>b.name.toLowerCase().includes(query));if(filter==='recent')shown=shown.filter(b=>getBookMeta(b.id).lastRead).sort((a,b)=>(getBookMeta(b.id).lastRead||0)-(getBookMeta(a.id).lastRead||0));if(filter==='favorites')shown=shown.filter(b=>getBookMeta(b.id).favorite);if(filter==='all')shown.sort((a,b)=>b.added-a.added);$('bookCount').textContent=books.length;$('pageCount').textContent=books.reduce((n,b)=>n+(b.pages||0),0);$('savedCount').textContent=Object.values(meta.books||{}).reduce((n,v)=>n+(v.bookmarks||[]).length,0);$('readCount').textContent=books.filter(b=>getBookMeta(b.id).lastRead).length;const shelf=$('bookshelf');shelf.innerHTML='';if(!$('historyPanel').hidden)renderHistory(books);if(!shown.length){shelf.innerHTML='<div class="empty-state"><span>✧</span><h3>'+(books.length?'No books found':'Your library is waiting')+'</h3><p>'+(books.length?'Try another search or filter.':'Add your first PDF and it will appear here.')+'</p>'+(books.length?'':'<label class="primary-btn" for="pdfInput">Choose a PDF</label>')+'</div>';return}shown.forEach(b=>{const bm=getBookMeta(b.id),card=document.createElement('article');card.className='book-card';card.innerHTML='<div class="book-cover">'+(b.cover?'<img class="book-cover-image" alt="Book cover" src="'+b.cover+'">':'<div class="book-cover-placeholder"><small>FLIPBOOK READER</small><strong>'+esc(b.name.replace(/\.pdf$/i,''))+'</strong><small>✦ DIGITAL EDITION</small></div>')+'</div><div class="book-info"><b>'+esc(b.name)+'</b><small>'+b.pages+' pages'+(bm.lastRead?' · Continue at page '+(bm.lastPage||1):' · Not read yet')+'</small><div class="book-menu"><button class="tiny-btn open-book">Read</button><button class="tiny-btn export-book">Export PDF</button><button class="tiny-btn fav-book">'+(bm.favorite?'★ Saved':'☆ Favorite')+'</button><button class="tiny-btn remove-book">Delete</button></div></div>';card.addEventListener('click',event=>{if(event.target.closest('button,a,input,label'))return;openBook(b.id)});card.querySelector('.open-book').onclick=event=>{event.stopPropagation();openBook(b.id)};card.querySelector('.fav-book').onclick=()=>{setBookMeta(b.id,{favorite:!bm.favorite});renderShelf()};card.querySelector('.export-book').onclick=()=>exportBook(b);card.querySelector('.remove-book').onclick=async()=>{if(confirm('Delete this PDF from this device?')){try{await deleteBook(b.id);delete meta.books?.[b.id];saveMeta(meta);await renderShelf();notify('Book removed from this device')}catch(error){notify('Could not delete book: '+error.message)}}};shelf.appendChild(card);if(!b.cover)ensureBookCover(b.id,card)})}
async function renderHistory(knownBooks){
  const books=knownBooks||await getShelfBooks(),out=$('historyResults');
  out.innerHTML='';
  const recent=books.map(book=>({book,meta:getBookMeta(book.id)})).filter(x=>x.meta.lastRead).sort((a,b)=>b.meta.lastRead-a.meta.lastRead).slice(0,12);
  if(!recent.length){out.textContent='Your reading history will appear here after you open a book.';return}
  recent.forEach(({book,meta:bm})=>{
    const item=document.createElement('div');item.className='history-item';
    const info=document.createElement('span');info.textContent=book.name+' · Page '+(bm.lastPage||1)+' of '+book.pages+' · '+new Date(bm.lastRead).toLocaleString();
    const btn=document.createElement('button');btn.className='tiny-btn';btn.type='button';btn.textContent='Continue';
    btn.onclick=()=>openBook(book.id);
    item.append(info,btn);out.appendChild(item);
  });
}
async function renderStorageInfo(){
  const out=$('storageResults');
  try{
    if(!navigator.storage?.estimate){out.textContent='Storage estimates are not supported by this browser.';return}
    const info=await navigator.storage.estimate(),used=info.usage||0,quota=info.quota||0;
    const mb=n=>(n/1024/1024).toFixed(1)+' MB';
    const pct=quota?Math.min(100,used/quota*100):0;
    out.innerHTML='<div class="storage-summary"><span>Used: <b>'+mb(used)+'</b></span><span>Estimated available: <b>'+mb(Math.max(0,quota-used))+'</b></span></div><div class="storage-track" role="progressbar" aria-label="Estimated browser storage used" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.round(pct)+'"><i style="width:'+pct.toFixed(1)+'%"></i></div><small class="storage-note">Browser estimates only; actual limits depend on your device and browser. Export important PDFs separately.</small>';
  }catch(error){out.textContent='Could not read storage information: '+error.message}
}
$('storageBtn').onclick=async()=>{
  $('storagePanel').hidden=!$('storagePanel').hidden;
  if(!$('storagePanel').hidden){$('historyPanel').hidden=true;$('historyBtn').textContent='Reading history';$('storageBtn').textContent='Hide storage';await renderStorageInfo()}
  else $('storageBtn').textContent='Device storage';
};
async function renderReadingStats(){
  const books=await getShelfBooks(),byDate={},byBook=[];
  let total=0;
  for(const book of books){
    const log=getBookMeta(book.id).readingLog||[];
    const seconds=log.reduce((sum,row)=>sum+Math.max(0,Number(row.seconds)||0),0);
    if(seconds)byBook.push({name:book.name,seconds});
    for(const row of log){const value=Math.max(0,Number(row.seconds)||0);byDate[row.date]=(byDate[row.date]||0)+value;total+=value}
  }
  const dates=Object.keys(byDate).sort((a,b)=>b.localeCompare(a)).slice(0,30);
  byBook.sort((a,b)=>b.seconds-a.seconds);
  const out=$('readingStatsResults');
  if(!total){out.textContent='Reading statistics will appear here after you read a book with the timer enabled.';return}
  out.innerHTML='<div class="reading-log-total">Total reading time: <b>'+esc(fmtReadTime(total))+'</b></div><strong>By book</strong>'+byBook.map(x=>'<div class="reading-log-row"><span>'+esc(x.name)+'</span><b>'+esc(fmtReadTime(x.seconds))+'</b></div>').join('')+'<strong>By date · latest 30 days with activity</strong>'+dates.map(date=>'<div class="reading-log-row"><span>'+esc(date)+'</span><b>'+esc(fmtReadTime(byDate[date]))+'</b></div>').join('');
}
$('readingStatsBtn').onclick=async()=>{
  const panel=$('readingStatsPanel');panel.hidden=!panel.hidden;
  $('historyPanel').hidden=true;$('storagePanel').hidden=true;
  $('historyBtn').textContent='Reading history';$('storageBtn').textContent='Device storage';
  if(!panel.hidden)await renderReadingStats();
};
$('historyBtn').onclick=async()=>{
  $('historyPanel').hidden=!$('historyPanel').hidden;
  if(!$('historyPanel').hidden){$('storagePanel').hidden=true;$('storageBtn').textContent='Device storage';await renderHistory();$('historyBtn').textContent='Hide history'}else $('historyBtn').textContent='Reading history';
};

function exportReadingBackup(){
  try{
    const payload={format:'flipbook-reader-reading-data',version:1,exportedAt:new Date().toISOString(),books:meta.books||{}};
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=url;link.download='flipbook-reading-backup-'+new Date().toISOString().slice(0,10)+'.json';
    document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
    notify('Reading data backup downloaded');
  }catch(error){notify('Backup failed: '+error.message)}
}
async function restoreReadingBackup(file){
  try{
    if(!file||file.size>5*1024*1024)throw new Error('Choose a JSON backup smaller than 5 MB.');
    const payload=JSON.parse(await file.text());
    if(payload?.format!=='flipbook-reader-reading-data'||payload?.version!==1||!payload.books||typeof payload.books!=='object'||Array.isArray(payload.books))throw new Error('This is not a supported Flipbook Reader backup.');
    const restored={};
    for(const [id,value] of Object.entries(payload.books)){
      if(!id||!value||typeof value!=='object'||Array.isArray(value))continue;
      restored[id]=value;
    }
    if(!Object.keys(restored).length)throw new Error('No reading data was found in this backup.');
    if(!confirm('Restore '+Object.keys(restored).length+' book record(s)? Existing reading data with matching IDs will be replaced.'))return;
    meta.books={...(meta.books||{}),...restored};
    if(!saveMeta(meta))throw new Error('Device storage could not save the restored data.');
    await renderShelf();
    notify('Reading data restored. PDF files are not included.');
  }catch(error){notify('Restore failed: '+error.message)}
}
$('backupBtn').onclick=exportReadingBackup;
$('restoreBtn').onclick=()=>$('restoreInput').click();
$('restoreInput').onchange=async e=>{const file=e.target.files?.[0];await restoreReadingBackup(file);e.target.value=''};
$('librarySearch').addEventListener('input',renderShelf);$('categoryFilter').onchange=renderShelf;
$('gridView').onclick=()=>{ $('bookshelf').classList.remove('list-view');$('gridView').classList.add('active');$('listView').classList.remove('active')};
$('listView').onclick=()=>{ $('bookshelf').classList.add('list-view');$('listView').classList.add('active');$('gridView').classList.remove('active')};
$('pdfInput').onchange=async e=>{
  const files=[...e.target.files];
  for(const file of files){
    let doc=null;
    try{
      if(file.type!=='application/pdf'&&!file.name.toLowerCase().endsWith('.pdf'))throw new Error('This file is not a PDF.');
      if(!file.size)throw new Error('This PDF file is empty.');
      if(!window.pdfjsLib)throw new Error('PDF library did not load. Connect to internet once and refresh.');
      const data=await file.arrayBuffer();
      doc=await loadPdfDocument(data);
      if(!doc.numPages)throw new Error('No readable pages were found in this PDF.');
      let cover=null;try{const first=await doc.getPage(1),base=first.getViewport({scale:1}),viewport=first.getViewport({scale:Math.min(0.7,420/base.width)}),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(viewport.width));canvas.height=Math.max(1,Math.round(viewport.height));await first.render({canvasContext:canvas.getContext('2d',{alpha:false}),viewport}).promise;cover=canvas.toDataURL('image/jpeg',0.78);canvas.width=1;canvas.height=1;first.cleanup()}catch(coverError){console.warn('Cover generation failed:',coverError)}
      await putBook({id:String(Date.now())+'-'+Math.random().toString(36).slice(2,9),name:file.name,data,pages:doc.numPages,added:Date.now(),cover});
      notify('Added '+file.name);
    }catch(err){
      const name=err?.name||'';
      const message=(name==='QuotaExceededError'||/quota|storage full/i.test(err?.message||''))?'Device storage is full. Free some space and try again.':(err?.message||'Unknown error');
      notify('Could not add '+file.name+': '+message);
    }finally{
      if(doc)try{await doc.destroy()}catch{}
    }
  }
  e.target.value='';
  await renderShelf();
};
$('demoInfo').onclick=()=>$('features').scrollIntoView({behavior:'smooth'});
function waitForReaderLayout(){
  return new Promise(resolve=>{
    let frames=0;
    const check=()=>{
      const stage=document.querySelector('.reader-stage');
      const rect=stage?.getBoundingClientRect();
      if((rect?.width||0)>0&&(rect?.height||0)>0){resolve();return}
      if(++frames>=4){resolve();return}
      if(typeof requestAnimationFrame==='function')requestAnimationFrame(check);else setTimeout(check,40);
    };
    if(typeof requestAnimationFrame==='function')requestAnimationFrame(check);else setTimeout(check,40);
  });
}
function pageSize(pageRatio=210/297){
  const stage=document.querySelector('.reader-stage');
  const rect=stage?.getBoundingClientRect?.();
  const mobile=window.innerWidth<700;
  const stageWidth=Math.max(280,Math.floor(rect?.width||stage?.clientWidth||window.innerWidth-24));
  const stageHeight=Math.max(320,Math.floor(rect?.height||stage?.clientHeight||window.innerHeight-180));
  const availableW=Math.max(220,stageWidth-24);
  const availableH=Math.max(280,stageHeight-24);
  const ratio=Number.isFinite(pageRatio)&&pageRatio>0?pageRatio:210/297;
  const maxPageW=mobile?Math.min(availableW*.94,460):Math.min(availableW/2-8,460);
  const height=Math.max(240,Math.min(availableH,maxPageW/ratio));
  const width=Math.max(180,Math.round(height*ratio));
  return {width,height:Math.round(height)};
}
let pageCanvases=[],renderedPages=new Set(),pageRenderTasks=new Map();
let fallbackReader=false,fallbackPage=1;
function setFallbackPage(page){
  if(!pdfDoc||!fallbackReader)return;
  fallbackPage=Math.max(1,Math.min(pdfDoc.numPages,Number(page)||1));
  pageCanvases.forEach((canvas,index)=>canvas.parentElement.classList.toggle('fallback-active',index+1===fallbackPage));
  updateReaderControls(fallbackPage);
  setBookMeta(currentBook.id,{lastPage:fallbackPage,lastRead:Date.now()});
  updateBookmarkButton();
  warmPageWindow(fallbackPage);
}
async function renderPageNumber(number){
  if(!pdfDoc||number<1||number>pdfDoc.numPages||renderedPages.has(number))return;
  if(pageRenderTasks.has(number))return pageRenderTasks.get(number);
  const task=(async()=>{
    const page=await pdfDoc.getPage(number),canvas=pageCanvases[number-1];
    if(!canvas)return;
    const base=page.getViewport({scale:1}),size=pageSize(base.width/base.height);
    const cssScale=Math.min((size.width-18)/base.width,(size.height-18)/base.height,2);
    const pixelRatio=Math.min(window.devicePixelRatio||1,2);
    const pixelBudget=(navigator.deviceMemory&&navigator.deviceMemory<=4)?3200000:5200000;
    const scale=Math.min(cssScale*pixelRatio,Math.sqrt(pixelBudget/(base.width*base.height)));
    const viewport=page.getViewport({scale});
    canvas.width=Math.max(1,Math.ceil(viewport.width));
    canvas.height=Math.max(1,Math.ceil(viewport.height));
    canvas.style.width='100%';canvas.style.height='100%';
    const context=canvas.getContext('2d',{alpha:false})||canvas.getContext('2d');
    if(!context)throw new Error('This browser could not create a 2D page canvas. Close other tabs and try again.');
    await page.render({canvasContext:context,viewport}).promise;
    renderedPages.add(number);
    page.cleanup();
  })().finally(()=>pageRenderTasks.delete(number));
  pageRenderTasks.set(number,task);
  return task;
}
let flipSoundEnabled=true,flipAudioContext=null;
try{flipSoundEnabled=localStorage.getItem('flipbook-page-sound')!=='off'}catch{}
function updateFlipSoundButton(){
  const button=$('flipSoundBtn');
  if(button){button.textContent=flipSoundEnabled?'🔊 Sound on':'🔇 Sound off';button.setAttribute('aria-pressed',String(flipSoundEnabled));button.title=flipSoundEnabled?'Turn page sound off':'Turn page sound on'}
}
function playPageFlipSound(){
  if(!flipSoundEnabled)return;
  try{
    const AudioContextClass=window.AudioContext||window.webkitAudioContext;
    if(!AudioContextClass)return;
    flipAudioContext=flipAudioContext||new AudioContextClass();
    if(flipAudioContext.state==='suspended')flipAudioContext.resume();
    const ctx=flipAudioContext,now=ctx.currentTime,duration=.19,length=Math.floor(ctx.sampleRate*duration);
    const buffer=ctx.createBuffer(1,length,ctx.sampleRate),data=buffer.getChannelData(0);
    for(let i=0;i<length;i++){const fade=1-i/length;data[i]=(Math.random()*2-1)*fade}
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    source.buffer=buffer;filter.type='lowpass';filter.frequency.setValueAtTime(3600,now);filter.frequency.exponentialRampToValueAtTime(850,now+duration);
    gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.10,now+.018);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
    source.connect(filter);filter.connect(gain);gain.connect(ctx.destination);source.start(now);source.stop(now+duration);
  }catch(error){console.warn('Page sound unavailable:',error)}
}
$('flipSoundBtn').onclick=()=>{
  flipSoundEnabled=!flipSoundEnabled;
  try{localStorage.setItem('flipbook-page-sound',flipSoundEnabled?'on':'off')}catch{}
  updateFlipSoundButton();
};
updateFlipSoundButton();
function updateReaderControls(page){
  const total=pdfDoc?.numPages||0,p=Math.max(1,Math.min(total,page||1));
  $('pageIndicator').textContent='Page '+p+' / '+total;
  $('prevPage').disabled=p<=1;$('nextPage').disabled=p>=total;
}
/* Reading goals and per-book time table */
let readingTimerHandle=null,readingElapsed=0,readingGoal=7200,readingGoalPaused=false,readingGoalReached=false,lastLoggedMinute=-1;
function readingDateKey(){return new Date().toLocaleDateString('en-CA')}
function readingTitle(){return String(currentBook?.name||'This book').replace(/\\.pdf$/i,'')}
function fmtReadTime(sec){sec=Math.max(0,Math.floor(sec));const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;return h?(h+'h '+m+'m'):(m+'m '+s+'s')}
function saveReadingTimer(){if(!currentBook)return;const bm=getBookMeta(currentBook.id),log=Array.isArray(bm.readingLog)?bm.readingLog.slice():[],day=readingDateKey();let row=log.find(x=>x.date===day);if(!row){row={date:day,seconds:0};log.push(row)}row.seconds=readingElapsed;setBookMeta(currentBook.id,{readingSeconds:readingElapsed,readingGoalSeconds:readingGoal,readingGoalReached,readingGoalDate:day,readingLog:log.slice(-180)})}
function updateReadingTimerUI(){if(!currentBook)return;const status=$('readingTimerStatus'),bar=$('readingTimerProgress'),pause=$('readingPauseBtn');if(status)status.textContent=fmtReadTime(readingElapsed)+' / '+fmtReadTime(readingGoal)+(readingGoalPaused?' · Paused':readingGoalReached?' · Goal complete':' · Reading');if(bar)bar.style.width=Math.min(100,readingElapsed/readingGoal*100)+'%';if(pause)pause.textContent=readingGoalPaused?'Resume timer':'Pause timer';}
function renderReadingLog(){if(!currentBook)return;const out=$('readingLogTable');if(!out)return;const log=(getBookMeta(currentBook.id).readingLog||[]).slice().sort((a,b)=>b.date.localeCompare(a.date));if(!log.length){out.textContent='Your reading sessions will appear here.';return;}const total=log.reduce((n,x)=>n+(Number(x.seconds)||0),0);out.innerHTML='<div class="reading-log-total">Total read: <b>'+esc(fmtReadTime(total))+'</b></div><div class="reading-log-row reading-log-head"><span>Date</span><span>Time read</span></div>'+log.map(x=>'<div class="reading-log-row"><span>'+esc(x.date)+'</span><b>'+esc(fmtReadTime(x.seconds))+'</b></div>').join('')}
function showReadingGoalPopup(){ $('readingGoalBookName').textContent=readingTitle();$('readingGoalPopup').hidden=false;}
function startReadingTimer(){if(readingTimerHandle)clearInterval(readingTimerHandle);readingTimerHandle=setInterval(()=>{if(!currentBook||$('readerModal').hidden||document.visibilityState!=='visible'||readingGoalPaused||readingGoalReached)return;readingElapsed++;if(readingElapsed%60===0)saveReadingTimer();if(readingElapsed>=readingGoal){readingElapsed=readingGoal;readingGoalReached=true;readingGoalPaused=true;saveReadingTimer();showReadingGoalPopup();}updateReadingTimerUI();},1000)}
function loadReadingTimer(){const bm=getBookMeta(currentBook.id),day=readingDateKey(),log=Array.isArray(bm.readingLog)?bm.readingLog:[],today=log.find(x=>x.date===day);readingElapsed=Math.max(0,Number(today?.seconds)||0);readingGoal=Math.max(600,Number(bm.readingGoalSeconds)||7200);readingGoalReached=bm.readingGoalDate===day&&!!bm.readingGoalReached;readingGoalPaused=readingGoalReached;$('readingGoalSelect').value=String(readingGoal/60);updateReadingTimerUI();renderReadingLog();if(readingGoalReached)showReadingGoalPopup();}
$('readingGoalBtn').onclick=()=>{ $('readingGoalPanel').hidden=!$('readingGoalPanel').hidden;if(!$('readingGoalPanel').hidden){$('bookmarkPanel').hidden=true;$('notesPanel').hidden=true;$('helperPanel').hidden=true;$('readerSearchPanel').hidden=true;renderReadingLog();updateReadingTimerUI();} };
$('setReadingGoalBtn').onclick=()=>{if(!currentBook)return;readingGoal=Number($('readingGoalSelect').value)*60;readingElapsed=0;readingGoalReached=false;readingGoalPaused=false;$('readingGoalPopup').hidden=true;saveReadingTimer();updateReadingTimerUI();renderReadingLog();notify('Reading goal set for '+fmtReadTime(readingGoal));};
$('readingPauseBtn').onclick=()=>{readingGoalPaused=!readingGoalPaused;saveReadingTimer();updateReadingTimerUI();};
$('readingPopupContinue').onclick=()=>{readingElapsed=0;readingGoalReached=false;readingGoalPaused=false;$('readingGoalPopup').hidden=true;saveReadingTimer();updateReadingTimerUI();};
$('readingPopupDone').onclick=()=>{$('readingGoalPopup').hidden=true;readingGoalPaused=true;saveReadingTimer();updateReadingTimerUI();};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')saveReadingTimer()});
async function warmPageWindow(center){
  if(!pdfDoc)return;
  await renderPageNumber(center);
  const targets=[center+1,center-1,center+2,center-2].filter(n=>n>=1&&n<=pdfDoc.numPages);
  const keep=new Set([center,...targets]);
  for(const n of [...renderedPages]){
    if(!keep.has(n)&&Math.abs(n-center)>2){
      const canvas=pageCanvases[n-1];
      if(canvas){canvas.width=1;canvas.height=1}
      renderedPages.delete(n);
    }
  }
  // Show the requested page first; prepare nearby pages after the reader is usable.
  setTimeout(async()=>{
    for(const n of targets){
      if(!pdfDoc)return;
      try{await renderPageNumber(n)}
      catch(error){console.warn('Nearby page render failed:',n,error)}
    }
  },0);
}
let openingBook=false;
async function openBook(id){
  if(openingBook)return;
  openingBook=true;
  helperTextCache='';
  $('readerTitle').textContent='Opening book…';
  $('readerMeta').textContent='Loading saved PDF from this device';
  $('readerModal').hidden=false;
  $('readerLoading').hidden=false;
  $('readerLoading').classList.remove('error');
  $('readerLoading').textContent='Opening your book…';
  $('flipBook').innerHTML='';
  $('readerSearchPanel').hidden=true;
  document.body.style.overflow='hidden';
  try{
    await waitForReaderLayout();
    currentBook=await getBook(id);
    if(!currentBook)throw new Error('This book is no longer saved on this device. Refresh your bookshelf.');
    $('readerTitle').textContent=currentBook.name;
    if(!currentBook.data)throw new Error('The saved PDF file data is missing. Please add this PDF again.');
    if(!window.pdfjsLib)throw new Error('PDF reader library did not load. Connect to internet once and refresh.');
    $('readerLoading').textContent='Loading PDF pages…';
    pdfDoc=await loadPdfDocument(currentBook.data);
    $('readerMeta').textContent=pdfDoc.numPages+' pages · Stored on this device';
    loadReadingTimer();startReadingTimer();
    if(flip){flip.destroy();flip=null}
    pageCanvases=[];renderedPages.clear();pageRenderTasks.clear();
    const firstPage=await pdfDoc.getPage(1);
    const firstViewport=firstPage.getViewport({scale:1});
    const size=pageSize(firstViewport.width/firstViewport.height);
    firstPage.cleanup();
    for(let n=1;n<=pdfDoc.numPages;n++){
      const wrap=document.createElement('div'),canvas=document.createElement('canvas');
      wrap.className='page';canvas.setAttribute('aria-label','PDF page '+n);
      wrap.appendChild(canvas);$('flipBook').appendChild(wrap);pageCanvases.push(canvas);
    }
    const last=Math.max(1,Math.min(pdfDoc.numPages,getBookMeta(id).lastPage||1));
    fallbackReader=false;fallbackPage=last;
    let pageFlipReady=false;
    if(window.St&&St.PageFlip){
      try{
        flip=new St.PageFlip($('flipBook'),{width:size.width,height:size.height,size:'fixed',minWidth:220,maxWidth:500,minHeight:280,maxHeight:750,showCover:true,usePortrait:true,flippingTime:600,drawShadow:true,autoSize:true,mobileScrollSupport:true});
        flip.loadFromHTML(document.querySelectorAll('#flipBook .page'));
        flip.on('flip',e=>{
          playPageFlipSound();
          const p=e.data+1;
          updateReaderControls(p);
          setBookMeta(currentBook.id,{lastPage:p,lastRead:Date.now()});
          updateBookmarkButton();
          warmPageWindow(p);
        });
        if(last>1)flip.turnToPage(last-1);
        pageFlipReady=true;
      }catch(error){
        console.warn('Page flip library failed; using simple reader:',error);
        try{flip?.destroy()}catch{}flip=null;
      }
    }
    if(!pageFlipReady){
      fallbackReader=true;
      $('flipBook').classList.add('reader-fallback');
      setFallbackPage(last);
    }else{
      $('flipBook').classList.remove('reader-fallback');
    }
    updateReaderControls(last);
    $('readerLoading').textContent='Preparing page '+last+'…';
    await renderPageNumber(last);
    warmPageWindow(last).catch(error=>console.warn('Nearby page preparation failed:',error));
    if(fallbackReader)setFallbackPage(last);
    $('readerLoading').hidden=true;
    $('readerLoading').classList.remove('error');
    setBookMeta(id,{lastRead:Date.now(),lastPage:getBookMeta(id).lastPage||1});
    if(!$('historyPanel').hidden)renderHistory();
    updateBookmarkButton();searchIndex=[];
  }catch(err){
    if(flip){try{flip.destroy()}catch{}flip=null}
    if(pdfDoc){try{await pdfDoc.destroy()}catch{}}
    pdfDoc=null;fallbackReader=false;$('flipBook').classList.remove('reader-fallback');pageCanvases=[];renderedPages.clear();pageRenderTasks.clear();
    $('readerLoading').hidden=false;
    $('readerLoading').classList.add('error');
    $('readerLoading').textContent='PDF नहीं खुल पाई: '+(err?.message||String(err))+' — ऊपर ← दबाकर वापस जाएँ।';
    $('readerMeta').textContent='Open failed · Your saved PDF has not been deleted';
    const detail=err?.stack?String(err.stack).split('\n').slice(1,3).join(' ').trim():'';
    if(detail)$('readerLoading').textContent+=' [Details: '+detail+']';
    console.error('Unable to open saved PDF:',err);
  }finally{
    openingBook=false;
  }
}
let helperTextCache='';
async function extractBookText(){
  if(!pdfDoc||!currentBook)throw new Error('Open a book first.');
  if(helperTextCache)return helperTextCache;
  const memoryId='text:'+currentBook.id;
  try{const saved=await getAssistantMemory(memoryId);if(saved?.text){helperTextCache=saved.text;$('memoryStatus').textContent='Memory used · saved text loaded';return helperTextCache}}catch(error){console.warn('Memory read failed',error)}
  const limit=Math.min(pdfDoc.numPages,100),parts=[];
  for(let n=1;n<=limit;n++){const page=await pdfDoc.getPage(n),content=await page.getTextContent(),text=content.items.map(item=>item.str).join(' ').replace(/\s+/g,' ').trim();if(text)parts.push({page:n,text});if(n%5===0){$('summaryOutput').textContent='Reading PDF text… page '+n+' of '+limit;await new Promise(resolve=>setTimeout(resolve,0))}}
  helperTextCache=parts.map(x=>'Page '+x.page+': '+x.text).join('\n');
  if(!helperTextCache)throw new Error('No selectable text found. Scanned PDFs need OCR, which is not available offline.');
  if(pdfDoc.numPages>limit)helperTextCache+='\n[Only the first '+limit+' pages were included.]';
  try{await putAssistantMemory({id:memoryId,kind:'book-text',bookId:currentBook.id,text:helperTextCache,savedAt:Date.now()});$('memoryStatus').textContent='Memory saved · '+parts.length+' pages indexed'}catch(error){$('memoryStatus').textContent='Memory unavailable · storage may be full'}
  return helperTextCache;
}
function splitHelperSentences(text){
  return text.split(/\\n/).flatMap(line=>{const m=line.match(/^Page (\\d+):\\s*(.*)$/);return m?(m[2].split(/(?<=[.!?।])\\s+/).filter(s=>s.length>25).map(s=>({page:Number(m[1]),text:s.trim()}))):[]});
}
function localSummary(text){
  const sentences=splitHelperSentences(text),words=text.toLowerCase().match(/[\\p{L}]{4,}/gu)||[],freq={};
  const stop=new Set(['this','that','with','from','were','which','their','there','have','been','about','would','could','should','into','your','also','than','then','when','where','what','does','will','they','them','these','those','page','chapter','और','यह','इसका','उसका','लेकिन','क्योंकि','तथा','हैं','था','थे','करने','लिए','एक','की','का','के','में','से','पर','को']);
  words.forEach(w=>{if(!stop.has(w))freq[w]=(freq[w]||0)+1});
  const ranked=sentences.map((s,i)=>({s,i,score:(s.text.toLowerCase().match(/[\\p{L}]{4,}/gu)||[]).reduce((n,w)=>n+(stop.has(w)?0:(freq[w]||0)),0)/Math.max(8,s.text.length/12)})).sort((a,b)=>b.score-a.score).slice(0,6).sort((a,b)=>a.i-b.i);
  return ranked.map(x=>'• [Page '+x.s.page+'] '+x.s.text).join('\\n\\n')||'Not enough readable text to summarize.';
}
function assistantPassages(query,limit=5){
  const terms=(query.toLowerCase().match(/[\\p{L}]{2,}/gu)||[]).filter(w=>w.length>2);
  const hits=splitHelperSentences(helperTextCache).map((s,i)=>({s,i,score:terms.reduce((n,w)=>n+(s.text.toLowerCase().includes(w)?1:0),0)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,limit);
  return hits;
}
$('helperBtn').onclick=()=>{
  $('helperPanel').hidden=!$('helperPanel').hidden;
  if(!$('helperPanel').hidden){$('bookmarkPanel').hidden=true;$('notesPanel').hidden=true;$('readerSearchPanel').hidden=true;$('memoryStatus').textContent='Memory is stored only on this device'}
};
$('clearAssistantMemory').onclick=async()=>{
  if(!currentBook||!confirm('Clear saved assistant memory for this book? Your PDF, notes and bookmarks will stay.'))return;
  try{const keys=await new Promise((resolve,reject)=>{const out=[],req=db.transaction(MEMORY_STORE).objectStore(MEMORY_STORE).openCursor();req.onsuccess=()=>{const c=req.result;if(c){if(c.value.bookId===currentBook.id)out.push(c.key);c.continue()}else resolve(out)};req.onerror=()=>reject(req.error)});for(const key of keys)await deleteAssistantMemory(key);helperTextCache='';$('memoryStatus').textContent='Memory cleared for this book';$('answerOutput').textContent='Ask a question about this book.';notify('Assistant memory cleared')}catch(error){notify('Could not clear memory: '+error.message)}
};
document.querySelectorAll('[data-assistant-tab]').forEach(tab=>tab.addEventListener('click',()=>{
  document.querySelectorAll('[data-assistant-tab]').forEach(x=>x.classList.toggle('active',x===tab));
  document.querySelectorAll('[data-assistant-view]').forEach(view=>view.hidden=view.dataset.assistantView!==tab.dataset.assistantTab);
}));
$('makeSummary').onclick=async()=>{
  const btn=$('makeSummary');btn.disabled=true;
  try{$('summaryOutput').textContent='Preparing on-device summary…';const text=await extractBookText();$('summaryOutput').textContent=localSummary(text)}
  catch(error){$('summaryOutput').textContent=error.message}
  finally{btn.disabled=false}
};
$('askHelper').onclick=async()=>{
  const q=$('helperQuestion').value.trim(),out=$('answerOutput'),btn=$('askHelper');
  if(!q){out.textContent='Enter a question or a few keywords.';return}
  btn.disabled=true;
  try{
    await extractBookText();
    const cacheId='qa:'+currentBook.id+':'+q.toLowerCase().replace(/\s+/g,' ').trim(),cached=await getAssistantMemory(cacheId);
    if(cached?.answer){out.textContent=cached.answer+'\\n\\n↻ Retrieved from saved memory';$('memoryStatus').textContent='Memory used · previous question found';return}
    const hits=assistantPassages(q,6),answer=hits.length?hits.map(x=>'• [Page '+x.s.page+'] '+x.s.text).join('\\n\\n'):'No matching passage found. Try different words used in the PDF.';
    out.textContent=answer;
    await putAssistantMemory({id:cacheId,kind:'question-answer',bookId:currentBook.id,question:q,answer,savedAt:Date.now()});
    $('memoryStatus').textContent='Memory updated · question saved';
  }catch(error){out.textContent=error.message}
  finally{btn.disabled=false}
};
$('helperQuestion').addEventListener('keydown',e=>{if(e.key==='Enter')$('askHelper').click()});
$('explainHelper').onclick=async()=>{
  const q=$('explainQuestion').value.trim(),out=$('explainOutput'),btn=$('explainHelper');
  if(!q){out.textContent='Enter a word or topic.';return}
  btn.disabled=true;
  try{
    await extractBookText();
    const hits=assistantPassages(q,4);
    out.textContent=hits.length?'Here is the context found in your book. Read these passages to understand how the topic is used:\\n\\n'+hits.map(x=>'• [Page '+x.s.page+'] '+x.s.text).join('\\n\\n'):'This topic was not found in the selectable text. Try another word.';
  }catch(error){out.textContent=error.message}
  finally{btn.disabled=false}
};
$('explainQuestion').addEventListener('keydown',e=>{if(e.key==='Enter')$('explainHelper').click()});
$('makeQuiz').onclick=async()=>{
  const btn=$('makeQuiz'),out=$('quizOutput');btn.disabled=true;
  try{
    await extractBookText();
    const candidates=splitHelperSentences(helperTextCache).filter(x=>(x.text.match(/[\\p{L}]{4,}/gu)||[]).length>=8).slice(0,8);
    if(!candidates.length){out.textContent='Not enough readable text to create practice questions.';return}
    out.textContent=candidates.slice(0,5).map((s,i)=>'Q'+(i+1)+'. Read the idea on page '+s.page+' and explain it in your own words.\\nClue: '+s.text.slice(0,180)+(s.text.length>180?'…':'')).join('\\n\\n');
  }catch(error){out.textContent=error.message}
  finally{btn.disabled=false}
};
function currentPage(){return flip?flip.getCurrentPageIndex()+1:(fallbackReader?fallbackPage:1)}
function updateBookmarkButton(){if(!currentBook)return;const list=getBookMeta(currentBook.id).bookmarks||[];$('bookmarkBtn').textContent=list.includes(currentPage())?'★':'☆'}
$('closeReader').onclick=()=>{saveReadingTimer();if(readingTimerHandle){clearInterval(readingTimerHandle);readingTimerHandle=null}if(flip){flip.destroy();flip=null}$('readerModal').hidden=true;$('readingGoalPanel').hidden=true;$('readingGoalPopup').hidden=true;document.body.style.overflow='';pdfDoc=null;currentBook=null;renderShelf()};
$('prevPage').onclick=()=>{if(flip&&currentPage()>1)flip.flipPrev();else if(fallbackReader&&fallbackPage>1)setFallbackPage(fallbackPage-1)};$('nextPage').onclick=()=>{if(flip&&pdfDoc&&currentPage()<pdfDoc.numPages)flip.flipNext();else if(fallbackReader&&pdfDoc&&fallbackPage<pdfDoc.numPages)setFallbackPage(fallbackPage+1)};
$('fullscreenBtn').onclick=()=>{const el=$('readerModal');if(!document.fullscreenElement)el.requestFullscreen?.();else document.exitFullscreen?.()};
$('bookmarkBtn').onclick=()=>{if(!currentBook)return;const page=currentPage(),list=getBookMeta(currentBook.id).bookmarks||[],next=list.includes(page)?list.filter(x=>x!==page):[...list,page].sort((a,b)=>a-b);setBookMeta(currentBook.id,{bookmarks:next});updateBookmarkButton();renderShelf();notify(next.includes(page)?'Page bookmarked':'Bookmark removed')};
function renderNotesList(){
  if(!currentBook)return;
  const notes=getBookMeta(currentBook.id).notes||{},out=$('notesResults');
  out.innerHTML='';
  const pages=Object.keys(notes).filter(p=>String(notes[p]||'').trim()).map(Number).sort((a,b)=>a-b);
  if(!pages.length){out.textContent='No notes in this book yet. Use ✎ to add a note on any page.';return}
  pages.forEach(page=>{
    const btn=document.createElement('button');btn.className='result-item';btn.type='button';
    btn.textContent='Page '+page+' — '+notes[page].slice(0,110)+(notes[page].length>110?'…':'');
    btn.onclick=()=>{flip?.turnToPage(page-1);$('notesPanel').hidden=true};
    out.appendChild(btn);
  });
}
$('notesListBtn').onclick=()=>{
  if(!currentBook)return;
  $('notesPanel').hidden=!$('notesPanel').hidden;
  if(!$('notesPanel').hidden){$('bookmarkPanel').hidden=true;$('readerSearchPanel').hidden=true;renderNotesList()}
};
function renderBookmarkList(){
  if(!currentBook)return;
  const pages=getBookMeta(currentBook.id).bookmarks||[],out=$('bookmarkResults');
  out.innerHTML='';
  if(!pages.length){out.textContent='No saved bookmarks yet. Use ☆ on any page to save it.';return}
  pages.forEach(page=>{
    const btn=document.createElement('button');
    btn.className='result-item';btn.type='button';
    btn.textContent='Page '+page+'  →';
    btn.onclick=()=>{flip?.turnToPage(page-1);$('bookmarkPanel').hidden=true};
    out.appendChild(btn);
  });
}
$('bookmarksListBtn').onclick=()=>{
  if(!currentBook)return;
  $('bookmarkPanel').hidden=!$('bookmarkPanel').hidden;
  if(!$('bookmarkPanel').hidden){$('readerSearchPanel').hidden=true;$('notesPanel').hidden=true;renderBookmarkList()}
};
$('noteBtn').onclick=()=>{if(!currentBook)return;const p=currentPage(),notes=getBookMeta(currentBook.id).notes||{};$('notePageLabel').textContent='Page '+p;$('noteText').value=notes[p]||'';$('noteDialog').hidden=false};
$('closeNote').onclick=()=>$('noteDialog').hidden=true;
$('noteForm').onsubmit=e=>{e.preventDefault();const p=currentPage(),notes=getBookMeta(currentBook.id).notes||{};notes[p]=$('noteText').value.trim();setBookMeta(currentBook.id,{notes});$('noteDialog').hidden=true;if(!$('notesPanel').hidden)renderNotesList();notify('Note saved on this device')};
$('readerSearchBtn').onclick=()=>{$('readerSearchPanel').hidden=!$('readerSearchPanel').hidden;if(!$('readerSearchPanel').hidden){$('bookmarkPanel').hidden=true;$('notesPanel').hidden=true;$('pdfSearch').focus()}};
$('runPdfSearch').onclick=async()=>{
  if(!pdfDoc)return;
  const q=$('pdfSearch').value.trim().toLowerCase();
  if(!q)return;
  const out=$('searchResults'),button=$('runPdfSearch'),found=[];
  button.disabled=true;button.textContent='Searching…';
  try{
    for(let n=1;n<=pdfDoc.numPages;n++){
      const page=await pdfDoc.getPage(n),content=await page.getTextContent(),text=content.items.map(x=>x.str).join(' ');
      const at=text.toLowerCase().indexOf(q);
      if(at>=0)found.push({page:n,text:text.slice(Math.max(0,at-45),Math.min(text.length,at+q.length+75))});
      if(n%5===0||n===pdfDoc.numPages){
        out.textContent='Searching page '+n+' of '+pdfDoc.numPages+'…';
        await new Promise(resolve=>setTimeout(resolve,0));
      }
      if(found.length>=30)break;
    }
    out.innerHTML='';
    if(!found.length){out.textContent='No matching text found. Scanned-image PDFs may not contain searchable text.';return}
    found.forEach(hit=>{
      const btn=document.createElement('button');btn.className='result-item';btn.type='button';
      btn.textContent='Page '+hit.page+' — …'+hit.text+'…';
      btn.onclick=()=>{flip?.turnToPage(hit.page-1);$('pageIndicator').textContent='Page '+hit.page+' / '+pdfDoc.numPages;$('readerSearchPanel').hidden=true};
      out.appendChild(btn);
    });
  }catch(error){out.textContent='Search could not be completed: '+error.message}
  finally{button.disabled=false;button.textContent='Search'}
};
$('pdfSearch').addEventListener('keydown',e=>{if(e.key==='Enter')$('runPdfSearch').click()});
$('noteDialog').addEventListener('click',e=>{if(e.target===$('noteDialog'))$('noteDialog').hidden=true});
$('readerModal').addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('noteDialog').hidden)return;if(e.key==='ArrowRight')flip?.flipNext();if(e.key==='ArrowLeft')flip?.flipPrev()});
$('demoInfo').setAttribute('aria-label','Explore reader features');

document.querySelectorAll('[data-feature]').forEach(card=>card.addEventListener('click',async()=>{
  const action=card.dataset.feature;
  const libraryActions={history:'historyBtn',stats:'readingStatsBtn',backup:'backupBtn',restore:'restoreBtn',storage:'storageBtn'};
  if(libraryActions[action]){$(libraryActions[action]).click();$('librarySection').scrollIntoView({behavior:'smooth'});return}
  if(action==='offline'){
    $('installBtn').click();
    notify('Offline use: website ko pehle online kholkar cache hone dein.');
    return;
  }
  const books=await getShelfBooks();
  if(!books.length){notify('Pehle Add PDF se ek kitab upload karein.');$('pdfInput').click();return}
  $('librarySection').scrollIntoView({behavior:'smooth'});
  await openBook(books.sort((x,y)=>(y.added||0)-(x.added||0))[0].id);
  if(!$('readerModal').hidden){
    const target={bookmarks:'bookmarksListBtn',notes:'notesListBtn',search:'readerSearchBtn',timer:'readingGoalBtn',helper:'helperBtn'}[action];
    if(target)$(target).click();
  }
}));

openDB().then(d=>{db=d;renderShelf()}).catch(err=>{console.error(err);notify('Local storage unavailable in this browser')});
