// LOCAL QA ONLY: this module is never published as the production API.
import {models} from './models.js';
const fixture=Object.fromEntries([...Object.keys(models),'assessments','files'].map(e=>[e,[]]));
const row=(id,data,extra={})=>({id,data,revision:1,created_at:'2026-11-28T10:00:00Z',updated_at:'2026-11-28T10:00:00Z',...extra});
fixture.standards=[row('std-qa',{code:'QA ONLY',title:'استاندارد آزمایشی — صرفا کنترل رابط',english:'UI fixture — not regulatory data',summary:'این داده صرفا برای آزمون رابط کاربری است و وارد پایگاه داده‌ی اصلی نمی‌شود.',category:'کنترل رابط',status:'پیش‌نویس'})];
fixture.components=[row('component-qa',{code:'QA-C01',title:'قطعه‌ی آزمایشی',system:'کنترل رابط'})];
fixture.cases=[row('case-qa',{title:'خودروی آزمایشی رابط',type:'QA',variant:'A',version:'1',category:'M1',market:'ایران',owner:'کاربر آزمایشی',status:'در جریان',target:'2026-12-20'})];
fixture.requirements=[row('req-qa',{title:'الزام آزمایشی',applicable:'در انتظار بررسی'},{case_id:'case-qa',standard_id:'std-qa'})];
fixture.plans=[row('plan-qa',{title:'آزمون رابط کاربری',owner:'QA',start:'2026-11-28',end:'2026-11-28',status:'برنامه‌ریزی‌شده',lab:'محیط کنترل رابط'},{case_id:'case-qa',requirement_id:'req-qa'})];
const mem={user_id:'qa',name:'محیط آزمون رابط — اطلاعات آزمایشی',role:'admin',active:true};
export const auth={user:{id:'qa'},async resume(){return this.user},async login(){return this.user},async logout(){}};
export async function all(e){return structuredClone(fixture[e]||[])};
export async function request(path){if(path.includes('hm_members'))return [mem];if(path.includes('hm_audit'))return [];return []}
export async function save(e,r,prev){let saved=row(prev?.id||crypto.randomUUID(),r.data,{...r,revision:(prev?.revision||0)+1});if(prev)fixture[e]=fixture[e].map(x=>x.id===prev.id?saved:x);else fixture[e].push(saved);return saved}
export async function remove(e,r){fixture[e]=fixture[e].filter(x=>x.id!==r.id)}
export async function upload(){}export async function download(){}export function saveBlob(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click()}
