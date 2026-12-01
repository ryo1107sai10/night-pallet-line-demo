import {previewLink} from './comparison-calendar-api.mjs'
const store=new URLSearchParams(location.search).get('store'),root=document.getElementById('mock-picker')
const h=document.createElement('h2');h.textContent='連携するカレンダーを選ぶ';root.append(h)
for(const [label,primary] of [['メインカレンダー（デモ用）',true],['店舗専用カレンダー（デモ用）',false]]){const b=document.createElement('button');b.textContent=label;b.className='primary';b.onclick=()=>location.href=previewLink(store,primary);root.append(b)}
