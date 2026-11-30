import {months,persianParts,toISO,monthLength,parsePersian,displayPersian} from './calendar-utils.js';
const todayISO=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const fa=n=>Number(n).toLocaleString('fa-IR',{useGrouping:false});
export function enhanceDates(root=document){
 root.querySelectorAll('input[type="date"]:not([data-persian])').forEach(input=>{
 input.dataset.persian='true';input.classList.add('date-storage');input.tabIndex=-1;input.setAttribute('aria-hidden','true');
 const wrap=document.createElement('span');wrap.className='persian-date';input.before(wrap);wrap.append(input);
 const text=document.createElement('input');text.type='text';text.inputMode='numeric';text.placeholder='سال / ماه / روز';text.value=displayPersian(input.value);text.className='persian-date-text';text.required=input.required;
 const label=input.labels?.[0]?.querySelector('span')?.textContent||'تاریخ';text.setAttribute('aria-label',label+'، شمسی');
 const button=document.createElement('button');button.type='button';button.className='date-trigger';button.setAttribute('aria-label','انتخاب '+label+' از تقویم شمسی');button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="5" width="18" height="16" rx="4"/><path d="M7 3v5m10-5v5M3 11h18m-13 5h3m3 0h3"/></svg>';
 const popup=document.createElement('div');popup.className='persian-picker';popup.setAttribute('popover','auto');popup.setAttribute('role','dialog');popup.setAttribute('aria-label','تقویم شمسی');wrap.append(text,button,popup);
 let [year,month]=persianParts(input.value||todayISO());
 const commit=iso=>{input.value=iso;text.value=displayPersian(iso);text.setCustomValidity('');input.dispatchEvent(new Event('change',{bubbles:true}));popup.hidePopover();button.focus()};
 text.addEventListener('change',()=>{try{if(!text.value.trim()){input.value='';text.setCustomValidity('')}else{input.value=parsePersian(text.value);text.value=displayPersian(input.value);text.setCustomValidity('')}input.dispatchEvent(new Event('change',{bubbles:true}))}catch(e){input.value='';text.setCustomValidity(e.message);text.reportValidity()}});
 input.addEventListener('invalid',e=>{e.preventDefault();text.focus()});input.addEventListener('change',()=>{if(input.value)text.value=displayPersian(input.value)});
 function render(){const first=toISO(year,month,1),offset=(new Date(first+'T12:00:00Z').getUTCDay()+1)%7;
 popup.innerHTML=`<div class="picker-heading"><button type="button" data-shift="-1" aria-label="ماه قبل">‹</button><select aria-label="ماه شمسی">${months.map((m,i)=>`<option value="${i+1}" ${i+1===month?'selected':''}>${m}</option>`).join('')}</select><select aria-label="سال شمسی">${Array.from({length:401},(_,i)=>i+1200).map(y=>`<option value="${y}" ${y===year?'selected':''}>${fa(y)}</option>`).join('')}</select><button type="button" data-shift="1" aria-label="ماه بعد">›</button></div><div class="picker-days">${['ش','ی','د','س','چ','پ','ج'].map(t=>'<span>'+t+'</span>').join('')}${'<span></span>'.repeat(offset)}${Array.from({length:monthLength(year,month)},(_,i)=>{const iso=toISO(year,month,i+1),selected=iso===input.value,today=iso===todayISO();return `<button type="button" data-day="${i+1}" class="${selected?'selected':''} ${today?'today':''}" aria-label="${fa(i+1)} ${months[month-1]} ${fa(year)}" aria-pressed="${selected}">${fa(i+1)}</button>`}).join('')}</div><div class="picker-footer"><button type="button" data-today>امروز</button><button type="button" data-clear>پاک‌کردن</button><button type="button" data-close>بستن</button></div>`;
 popup.querySelectorAll('[data-shift]').forEach(b=>b.onclick=()=>{month+=Number(b.dataset.shift);if(month===0){month=12;year--}if(month===13){month=1;year++}year=Math.max(1200,Math.min(1600,year));render()});
 const selects=popup.querySelectorAll('select');selects[0].onchange=e=>{month=Number(e.target.value);render()};selects[1].onchange=e=>{year=Number(e.target.value);render()};
 popup.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>commit(toISO(year,month,Number(b.dataset.day))));popup.querySelector('[data-today]').onclick=()=>commit(todayISO());popup.querySelector('[data-clear]').onclick=()=>commit('');popup.querySelector('[data-close]').onclick=()=>popup.hidePopover();
 }
 button.onclick=()=>{if(popup.matches(':popover-open')){popup.hidePopover();return}if(input.value)[year,month]=persianParts(input.value);render();popup.showPopover();const bounds=wrap.getBoundingClientRect(),width=Math.min(342,innerWidth-24);popup.style.width=width+'px';popup.style.left=Math.max(12,Math.min(innerWidth-width-12,bounds.right-width))+'px';popup.style.top=Math.max(12,Math.min(bounds.bottom+8,innerHeight-popup.offsetHeight-12))+'px'};
 });
}

export function enhanceFiles(root=document){
 root.querySelectorAll('input[type=file]:not([data-localized])').forEach(input=>{
  input.dataset.localized='true';input.classList.add('native-file');input.tabIndex=-1;input.setAttribute('aria-hidden','true');
  const wrap=document.createElement('span');wrap.className='file-picker';input.before(wrap);wrap.append(input);
  const button=document.createElement('button');button.type='button';button.className='secondary';button.textContent=input.multiple?'انتخاب فایل‌ها':'انتخاب فایل';button.onclick=()=>input.click();
  const status=document.createElement('span');status.className='file-status';status.setAttribute('aria-live','polite');const refresh=()=>{status.textContent=input.files.length?Array.from(input.files).map(f=>f.name).join('، '):'فایلی انتخاب نشده است.'};refresh();input.addEventListener('change',refresh);wrap.append(button,status);
 });
}
