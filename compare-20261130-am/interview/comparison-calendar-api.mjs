import {base,readState,writeState} from '../static/demo-runtime.mjs'
const fallback=window.fetch.bind(window)
const j=v=>new Response(JSON.stringify(v),{status:200,headers:{'Content-Type':'application/json'}})
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
const day=(n)=>new Date(Date.parse(today+'T00:00:00Z')+n*86400000).toISOString().slice(0,10)
const at=(d,minute)=>new Date(Date.parse(d+'T00:00:00+09:00')+minute*60000).toISOString()
const recent=new Date().toISOString()
function fixture(t){
 const channel=t.id+'-recruitment',label=t.lineName||'採用LINE（デモ）'
 if(!t.comparisonInterview)t.comparisonInterview={hours:{start:1080,end:1440,revision:1},holiday:false,connected:!!t.calendar,write:!!t.calendar,includeName:true,blocks:[],recurring:[],abuse:[],slots:[{id:'sample-a',channel_id:channel,channel_label:label,method:'onsite',starts_at:at(day(1),1140),ends_at:at(day(1),1170),published:true,in_hours:true,revision:1,booking_id:'sample-booking',applicant_name:'動作確認 太郎',applicant_key:'demo-applicant',applicant_blocked_at:null,calendar_status:'synced',arrival_confirmed_at:null},
 {id:'sample-b',channel_id:channel,channel_label:label,method:'onsite',starts_at:at(day(1),1170),ends_at:at(day(1),1200),published:true,in_hours:true,revision:1,google_status:'google_busy'},
 {id:'sample-c',channel_id:channel,channel_label:label,method:'onsite',starts_at:at(day(1),1200),ends_at:at(day(1),1230),published:true,in_hours:true,revision:1}]}
 const x=t.comparisonInterview
 return {x,channel,label}
}
function plan(input){
 let slots=[]
 for(let d=input.first_day;d<=input.last_day&&slots.length<250;d=new Date(Date.parse(d+'T00:00:00Z')+86400000).toISOString().slice(0,10)){
  if(!input.weekdays.includes(new Date(d+'T00:00:00Z').getUTCDay()))continue
  for(let m=input.start;m+input.minutes<=input.end;m+=input.minutes){slots.push({starts_at:at(d,m),ends_at:at(d,m+input.minutes),method:'onsite',reason:m===1200?'google_busy':null})}
 }
 return {slots,preview:'demo-plan'}
}
window.fetch=async(input,options={})=>{
 const u=new URL(input instanceof Request?input.url:String(input),location.href)
 const m=/^\/api\/v1\/stores\/([^/]+)\/interviews(.*)$/.exec(u.pathname)
 if(!m)return fallback(input,options)
 const state=readState(),t=state.stores.find(s=>s.id===m[1]);if(!t)return new Response('{"message":"デモ店舗が見つかりません。"}',{status:404})
 const {x,channel,label}=fixture(t),p=m[2],method=(options.method||'GET').toUpperCase()
 let inputData={};try{inputData=JSON.parse(options.body||'{}')}catch{}
 const save=()=>{t.calendar=x.connected;t.hours=x.hours;writeState(state)}
 if(p==='')return j({channels:[{id:channel,label}],slots:x.slots,hours:x.hours,today,interviews_enabled:true,hosts:[],interviewers_enabled:false,holidays_closed:x.holiday,holiday_data:{last_success_at:recent,through_year:2027,last_error:null},recurring:x.recurring,can_restrict:true,abuse:x.abuse})
 if(p==='/availability')return j({google:{configured:true,connected:x.connected,calendar_id:x.connected?'demo-calendar@group.calendar.google.com':null,shared:true},primary_oauth:!!x.primary,user_oauth_write_available:false,managed_calendar_account:'demo-calendar@example.test',calendar_picker_available:true,google_enabled:true,google_write_enabled:true,managed_calendar_linked:x.connected,managed_calendar_write_granted:x.write,google_write_granted:x.write,google_write_include_name:x.includeName,google_title_manage:true,blocks:x.blocks})
 if(p==='/hours'&&method==='PATCH'){x.hours={start:inputData.start,end:inputData.end,revision:x.hours.revision+1};x.holiday=!!inputData.holidays_closed;save();return j(x.hours)}
 if(p==='/slots'&&method==='POST'){x.slots.push({...inputData,id:crypto.randomUUID(),channel_id:channel,channel_label:label,method:'onsite',in_hours:true,revision:1});save();return j({id:x.slots.at(-1).id})}
 if(p==='/slots/batch/preview')return j(plan(inputData))
 if(p==='/slots/batch'){const v=inputData.selection,all=plan(v).slots,free=all.filter(s=>!s.reason);for(const a of free)x.slots.push({...a,id:crypto.randomUUID(),channel_id:channel,channel_label:label,published:true,in_hours:true,revision:1});if(v.repeat_forever)x.recurring=[{channel_id:channel,channel_label:label,weekdays:v.weekdays,start_minute:v.start,end_minute:v.end,minutes:v.minutes,enabled:true,next_day:day(8),revision:1,last_status:'ready'}];save();return j({published:free.length,skipped:all.length-free.length,repeat_forever:!!v.repeat_forever})}
 if(p.startsWith('/slots/')&&method==='PATCH'){const s=x.slots.find(s=>s.id===p.split('/').at(-1));if(s){s.published=inputData.published;s.revision++};save();return j({ok:true})}
 if(p.includes('/recurring/')&&p.endsWith('/stop')){x.recurring=[];save();return j({ok:true})}
 if(p==='/availability/google/discover'||p==='/availability/google/primary'||(p==='/availability/google'&&method==='POST'))return j({url:base+'/interview/google-demo.html?store='+encodeURIComponent(t.id)})
 if(p==='/availability/google/shared'){x.connected=true;save();return j({connected:true})}
 if(p==='/availability/google/shared/write'){x.write=true;save();return j({ok:true})}
 if(p==='/availability/google/title'){x.includeName=!!inputData.include_name;save();return j({ok:true})}
 if(p==='/availability/google'&&method==='DELETE'){x.connected=false;x.write=false;save();return j({ok:true})}
 if(p==='/availability/blocks'){x.blocks.push({...inputData,id:crypto.randomUUID()});save();return j({confirmed:0})}
 if(p.startsWith('/availability/blocks/')&&method==='DELETE'){x.blocks=x.blocks.filter(b=>b.id!==p.split('/').at(-1));save();return j({ok:true})}
 if(p.startsWith('/restrictions/')){for(const s of x.slots)if(s.applicant_key===inputData.applicant)s.applicant_blocked_at=inputData.blocked?recent:null;save();return j({ok:true})}
 if(p==='/calendar-sync')return j({ok:true})
 return new Response('{"message":"この操作は比較用デモです。実際の設定は変更しません。"}',{status:400,headers:{'Content-Type':'application/json'}})
}
export function previewLink(store,primary){
 const state=readState(),t=state.stores.find(x=>x.id===store)||state.stores[0]
 const {x}=fixture(t);x.connected=true;x.primary=primary;t.calendar=true;writeState(state)
 return base+'/interview/staff.html?store='+encodeURIComponent(t.id)+'#availability'
}
