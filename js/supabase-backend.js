/* Casa Marina v14: Supabase backend. No GAS calls.
   v14.4: habit garden removed; Habits / HabitLogs are no longer read. */
(()=>{
'use strict';
const PROJECT_URL='https://tpfcwabiltbagrsnscfp.supabase.co';
let client=null,user=null,readyResolver,bootError=null;
let readyPromise=new Promise(resolve=>{readyResolver=resolve});
const $=id=>document.getElementById(id);
const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const categories=['Books','BookCategories','Receivables','Ideas','Countdowns','GentleQuotes','Vocabulary','WordProgress','DailyFocus','DailyWords'];
function say(t,bad=false){const el=$('cm-auth-status');if(el){el.textContent=t;el.style.color=bad?'#a74444':'#42766b'}}
function loginScreen(){
 if($('cm-auth-screen'))return;
 const div=document.createElement('div');div.id='cm-auth-screen';div.innerHTML=`<section class="cm-auth-card" role="dialog" aria-modal="true" aria-labelledby="cm-auth-heading"><div class="cm-auth-brand">☼ CASA MARINA</div><h2 id="cm-auth-heading">歡迎回到你的海邊小屋</h2><p>這一版會使用 Supabase 讀寫資料。請用你先前建立的 Supabase 測試帳號登入。</p><form id="cm-auth-form"><label>Email<input id="cm-auth-email" autocomplete="username" type="email" required></label><label>登入密碼<input id="cm-auth-pass" autocomplete="current-password" type="password" required></label><button id="cm-auth-submit" type="submit">登入並載入資料</button></form><button id="cm-forgot-password" type="button" style="margin-top:10px;background:#fff4e7;color:#245C80;border:1px solid #d9c7ac">忘記密碼？寄送重設信</button><div id="cm-auth-status" role="status">正在初始化 Supabase…</div><p class="cm-auth-foot">不會更動原始 Google 試算表；匯入快照保持唯讀。請勿將私密金鑰放進網站。</p></section>`;
 document.body.appendChild(div);
 $('cm-forgot-password').onclick=async()=>{
   const email=$('cm-auth-email').value.trim();
   if(!email||!$('cm-auth-email').checkValidity())return say('請先輸入你註冊時使用的完整 Email。',true);
   if(!client)return say('Supabase 尚未連線：'+(bootError||'請重新整理後再試'),true);
   const b=$('cm-forgot-password');b.disabled=true;say('正在寄送密碼重設信…');
   try{
     const redirectTo=new URL('tools/reset-password.html',window.location.href).href;
     const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo});
     if(error)throw error;
     say('若此 Email 已註冊，系統會寄出重設密碼郵件。請檢查收件匣和垃圾郵件，並用同一台 Mac 開啟信件連結。');
   }catch(err){say('寄信失敗：'+(err?.message||String(err))+'。請檢查 Supabase 的 Redirect URLs。',true)}
   finally{b.disabled=false}
 };
 $('cm-auth-form').onsubmit=async e=>{e.preventDefault();if(!client)return say('連線程式尚未準備好：'+(bootError||''),true);
 const b=$('cm-auth-submit');b.disabled=true;say('正在驗證帳號…');try{
 const {data,error}=await client.auth.signInWithPassword({email:$('cm-auth-email').value.trim(),password:$('cm-auth-pass').value});if(error)throw error;
 $('cm-auth-pass').value='';user=data.user;unlock();
 }catch(err){say('登入失敗：'+err.message,true)}finally{b.disabled=false}};
}
function unlock(){if(!user)return;const el=$('cm-auth-screen');if(el)el.remove();document.body.classList.remove('cm-auth-locked');readyResolver();}
async function boot(){loginScreen();try{
 const cfg=await Promise.race([import('../supabase/client-config.js'),new Promise((_,r)=>setTimeout(()=>r(Error('設定檔讀取逾時')),12000))]);
 if(!cfg.SUPABASE_URL||!cfg.SUPABASE_PUBLISHABLE_KEY||cfg.SUPABASE_PUBLISHABLE_KEY.includes('REPLACE_ME'))throw Error('請先建立 supabase/client-config.js 並填入 Publishable key');
 if(new URL(cfg.SUPABASE_URL).origin!==PROJECT_URL)throw Error('Project URL 與這次使用的 Supabase 專案不相同');
 const sdk=await Promise.race([import('https://esm.sh/@supabase/supabase-js@2'),new Promise((_,r)=>setTimeout(()=>r(Error('Supabase 程式庫載入逾時')),15000))]);
 client=sdk.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_PUBLISHABLE_KEY);
 const {data,error}=await client.auth.getSession();if(error)throw error;
 user=data.session?.user||null;
 if(user)unlock();else say('請使用你原本成功註冊的 Email 與密碼登入。');
 client.auth.onAuthStateChange((_event,session)=>{if(session?.user){user=session.user;unlock()}else if(user){user=null;location.reload()}});
 }catch(err){bootError=err.message;say('初始化失敗：'+err.message+'。請檢查 config 檔案、Live Server 與網路。',true);console.error(err)}}
async function ready(){if(bootError)throw Error(bootError);await readyPromise;if(bootError)throw Error(bootError);if(!client||!user)throw Error('尚未登入 Supabase');return client}
function check(x){if(x.error)throw Error(x.error.message);return x.data}
// v14.2: read EVERY row in pages of 1000. A single .limit(1000) silently drops
// newer rows once a table grows (habit logs, word progress, ...).
// Each query needs a stable, unique order so pages never overlap or skip rows.
const PAGE_SIZE=1000,MAX_ROWS=100000;
async function fetchAll(makeQuery,label){
 const out=[];
 for(let from=0;;from+=PAGE_SIZE){
  const rows=check(await makeQuery().range(from,from+PAGE_SIZE-1))||[];
  out.push(...rows);
  if(rows.length<PAGE_SIZE)return out;
  if(out.length>=MAX_ROWS)throw Error(label+' 資料超過 '+MAX_ROWS+' 筆，已停止讀取以保護瀏覽器');
 }
}
function defaultVal(x){return x==null?'':x}
function bool(x){return x===true||x===1||String(x).toLowerCase()==='true'}
// Google Sheets exports date-only cells as midnight timestamps. Keep dates as
// YYYY-MM-DD throughout the website so countdowns and daily words can match.
function dateOnly(value){
 if(typeof value!=='string')return value;
 const match=value.match(/^(\d{4}-\d{2}-\d{2})(?:T(?:00:00:00(?:\.0+)?(?:Z)?)?)?$/);
 return match?match[1]:value;
}
function normalizeLegacyPayload(sheet,payload){
 const data={...(payload||{})};
 if(['Countdowns','DailyWords','WordProgress','DailyFocus','Events','Receivables'].includes(sheet)){
   if(typeof data.date==='string')data.date=dateOnly(data.date);
 }
 if(typeof data.completedDate==='string')data.completedDate=dateOnly(data.completedDate);
 if(typeof data.receivedDate==='string')data.receivedDate=dateOnly(data.receivedDate);
 return data;
}
// Repeatable daily shuffle: the same date shows the same 3 items on every
// device, even when a DailyWords row hasn't been saved for that date yet.
function dailyWordSelection(collections){
 const nowParts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));
 const date=`${nowParts.year}-${nowParts.month}-${nowParts.day}`;
 const available=(collections.Vocabulary||[]).filter(x=>!x.deletedAt&&String(x.word||'').trim());
 if(!available.length)return [];
 const byId=new Map(available.map(x=>[String(x.id),x]));
 const saved=(collections.DailyWords||[]).find(x=>!x.deletedAt&&dateOnly(x.date)===date);
 const fromSaved=String(saved?.wordIds||'').split(',').map(x=>x.trim()).filter(x=>byId.has(x));
 if(fromSaved.length)return [...new Set(fromSaved)].slice(0,3);
 let seed=2166136261;
 for(const character of date){seed=Math.imul(seed^character.charCodeAt(0),16777619)>>>0}
 const sorted=[...available].sort((a,b)=>String(a.id).localeCompare(String(b.id)));
 for(let i=sorted.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);[sorted[i],sorted[j]]=[sorted[j],sorted[i]]}
 return sorted.slice(0,3).map(x=>String(x.id));
}

function mapBook(x){return {id:x.id,title:x.title,category:x.category,createdAt:Number(x.created_at)||0,deletedAt:x.deleted_at||'',completed:!!x.completed,completedDate:x.completed_date||'',author:x.author||'',publisher:x.publisher||'',_version:x.updated_at||''}}
function mapCategory(x){return {id:x.id,name:x.name,color:x.color,createdAt:Number(x.created_at)||0,deletedAt:x.deleted_at||'',_version:x.updated_at||''}}
async function books(){const sb=await ready();return (await fetchAll(()=>sb.from('cm_books').select('*').order('created_at',{ascending:true}).order('id',{ascending:true}),'書籍')).map(mapBook)}
async function bookCategories(){const sb=await ready();return (await fetchAll(()=>sb.from('cm_book_categories').select('*').order('id',{ascending:true}),'書籍類別')).map(mapCategory)}
async function writeBook(sheet,item,op,expected){const sb=await ready();const existing=sheet==='Books';const table=existing?'cm_books':'cm_book_categories';
 let current=check(await sb.from(table).select('*').eq('id',item.id).maybeSingle());let version=String(current?.updated_at||'');
 if(version!==String(expected||''))throw Error('VERSION_CONFLICT：雲端已有其他修改，請重新載入並確認');
 if(existing){
  if(op==='delete'){if(!current)return {...item,id:item.id,deletedAt:new Date().toISOString(),_version:''};
    const updated=check(await sb.from(table).update({deleted_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq('id',item.id).eq('updated_at',version).select('*'));if(updated.length!==1)throw Error('VERSION_CONFLICT');return mapBook(updated[0]);}
  const fields={title:String(item.title||''),author:String(item.author||''),publisher:String(item.publisher||''),category:String(item.category||'未分類'),completed:bool(item.completed),completed_date:String(item.completedDate||''),created_at:Number(item.createdAt)||Date.now(),deleted_at:item.deletedAt||''};
  const result=current? await sb.from(table).update({...fields,updated_at:new Date().toISOString()}).eq('id',item.id).eq('updated_at',version).select('*'):await sb.from(table).insert({id:item.id,user_id:user.id,...fields}).select('*');
  const rows=check(result);if(rows.length!==1)throw Error('VERSION_CONFLICT');return mapBook(rows[0]);
 }
 const fields={name:String(item.name||''),color:String(item.color||'#246B82'),created_at:Number(item.createdAt)||Date.now(),deleted_at:item.deletedAt||''};
 const result=current?await sb.from(table).update({...fields,updated_at:new Date().toISOString()}).eq('id',item.id).eq('updated_at',version).select('*'):await sb.from(table).insert({id:item.id,user_id:user.id,...fields}).select('*');
 const rows=check(result);if(rows.length!==1)throw Error('VERSION_CONFLICT');return mapCategory(rows[0]);
}
const coreSheetMap={Projects:'projects',Todos:'todos',Events:'events',QuickLinks:'quickLinks'};
async function legacy(){const sb=await ready();return fetchAll(()=>sb.from('cm_legacy_import').select('sheet_name,source_id,payload').order('sheet_name',{ascending:true}).order('source_id',{ascending:true}),'歷史資料')}
function legacyDashboard(rows){const data={projects:[],todos:[],events:[],quickLinks:[]};for(const row of rows){const key=coreSheetMap[row.sheet_name];if(key&&row.payload&&row.payload.id)data[key].push(row.payload)}return data}
async function getDashboard(){const sb=await ready();const rows=check(await sb.from('cm_dashboard_state').select('*').eq('user_id',user.id).maybeSingle());
 if(rows)return {revision:rows.revision,data:rows.data,updatedAt:rows.updated_at};
 return {revision:0,data:legacyDashboard(await legacy()),updatedAt:'歷史資料快照'};
}
async function saveDashboard(arg){const sb=await ready();const r=check(await sb.rpc('cm_save_dashboard',{p_expected_revision:Number(arg.revision)||0,p_data:arg.data}));if(!r||r.length!==1)throw Error('儲存未獲確認');return {revision:r[0].revision,updatedAt:r[0].updated_at}}
async function readExtras(){const sb=await ready();const [old, live, b,cat]=await Promise.all([
 legacy(),fetchAll(()=>sb.from('cm_live_records').select('sheet_name,source_id,payload,version').order('sheet_name',{ascending:true}).order('source_id',{ascending:true}),'雲端紀錄'),books(),bookCategories()
]);
 const collections={};for(const sheet of categories)collections[sheet]=[];
 const maps={};for(const sheet of categories)maps[sheet]=new Map();
 for(const row of old){const sheet=row.sheet_name;if(!maps[sheet]||sheet==='Books'||sheet==='BookCategories')continue;const obj={...normalizeLegacyPayload(sheet,row.payload),_version:'0'};maps[sheet].set(String(row.source_id),obj)}
 for(const row of live){const sheet=row.sheet_name;if(!maps[sheet])continue;maps[sheet].set(String(row.source_id),{...normalizeLegacyPayload(sheet,row.payload),_version:String(row.version)})}
 for(const sheet of categories){collections[sheet]=[...maps[sheet].values()]}
 collections.Books=b;collections.BookCategories=cat;
 return {collections,dailyWordIds:dailyWordSelection(collections)};
}
async function writeExtra(sheet,item,op,expectedVersion){if(sheet==='Books'||sheet==='BookCategories')return writeBook(sheet,item,op,expectedVersion);
 const sb=await ready();const key=String(item.id);let prior=null;
 const existing=check(await sb.from('cm_live_records').select('payload,version').eq('sheet_name',sheet).eq('source_id',key).maybeSingle());
 if(existing){prior=existing.payload}else{const rows=check(await sb.from('cm_legacy_import').select('payload').eq('sheet_name',sheet).eq('source_id',key).maybeSingle());prior=rows?.payload||null}
 const payload={...(prior||{}),...item,id:key};if(op==='delete')payload.deletedAt=new Date().toISOString();
 // The RPC performs version checking atomically; snapshots stay unchanged.
 const version=check(await sb.rpc('cm_write_live_record',{p_sheet_name:sheet,p_source_id:key,p_payload:payload,p_expected_version:Number(expectedVersion)||0}));
 return {...payload,_version:String(version)};
}
window.CasaDB={ready,getDashboard,saveDashboard,readExtras,writeExtra,books,bookCategories,writeBook,logout:async()=>{const s=await ready();await s.auth.signOut();location.reload()},getUser:()=>user};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
