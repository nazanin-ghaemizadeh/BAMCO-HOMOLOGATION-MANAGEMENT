import test from 'node:test';import assert from 'node:assert/strict';import {assess,conflicts,comparePollutant,calendarDates} from '../engine.js';
const item={id:'i',component_id:'c',data:{title:'وزن',change_type:'تغییر وزن',old_value:'10',new_value:'12'}};
const change={id:'x',data:{baseline:'certificate'}};
const context={vehicle:{id:'car',data:{scope:'A',market:'ایران',category:'M1'}},documents:[],versions:[{id:'v',standard_id:'s',data:{status:'تأییدشده'}}],requirements:[{case_id:'car',version_id:'v',data:{applicable:'قابل‌اعمال'}}],mappings:[],rules:[{id:'r',revision:1,component_id:'c',version_id:'v',data:{title:'rule',change_type:'تغییر وزن',parameter:'وزن',status:'تأییدشده',source:'https://unece.org',clause:'7',reviewed_at:'2026-11-28',result:'نیازمند اقدام مستند'}}]};
test('verified version and scope produce evidenced action',()=>assert.equal(assess(change,[item],context)[0].color,'red'));
test('missing baseline never concludes a test is required',()=>assert.equal(assess({data:{}},[item],context)[0].color,'gray'));
test('unapproved rule never makes a decisive result',()=>{let c=structuredClone(context);c.rules[0].data.status='پیش‌نویس';assert.equal(assess(change,[item],c)[0].color,'gray')});
test('conditions require human review even with verified rule',()=>{let c=structuredClone(context);c.rules[0].data.condition='only if anchor load changes';assert.equal(assess(change,[item],c)[0].color,'yellow')});
test('wrong version is not accepted',()=>{let c=structuredClone(context);c.requirements[0].version_id='other';assert.equal(assess(change,[item],c)[0].color,'gray')});
test('missing technical value is insufficient',()=>{let i=structuredClone(item);delete i.data.old_value;assert.equal(assess(change,[i],context)[0].color,'gray')});
test('common resource overlaps and cancelled exclusions',()=>{const p=[{id:'a',data:{start:'2026-11-28',end:'2026-11-29',owner:'A'}},{id:'b',data:{start:'2026-11-29',owner:'A'}}];assert.equal(conflicts(p).length,1);p[1].data.status='لغوشده';assert.equal(conflicts(p).length,0)});
test('unit mismatch never compares unlike quantities',()=>assert.equal(comparePollutant({source:'s',method:'m',unit:'g/km',limit_unit:'mg/km',measured:'1',limit:'100'}),'نیازمند بررسی واحد و مأخذ'));

test('nonoverlapping hours do not create resource conflicts',()=>{const p=[{id:'a',data:{start:'2026-11-28',start_time:'09:00',end_time:'10:00',owner:'A'}},{id:'b',data:{start:'2026-11-28',start_time:'11:00',end_time:'12:00',owner:'A'}}];assert.equal(conflicts(p).length,0)});
test('different timezone appointments conflict at the same instant',()=>{const p=[{id:'a',data:{start:'2026-11-28',start_time:'09:00',end_time:'10:00',timezone:'Asia/Tehran',owner:'A'}},{id:'b',data:{start:'2026-11-28',start_time:'13:30',end_time:'14:30',timezone:'Asia/Shanghai',owner:'A'}}];assert.equal(conflicts(p).length,1)});
test('calendar export preserves appointment timezone',()=>assert.deepEqual(calendarDates({start:'2026-11-28',start_time:'09:00',end_time:'10:00',timezone:'Asia/Tehran'}),['DTSTART:20261128T053000Z','DTEND:20261128T063000Z']));
test('all day calendar uses an exclusive end date',()=>assert.deepEqual(calendarDates({start:'2026-11-28',end:'2026-11-29'}),['DTSTART;VALUE=DATE:20261128','DTEND;VALUE=DATE:20261130']));
test('missing measurement is never labelled above limit',()=>assert.equal(comparePollutant({source:'s',method:'m',unit:'g/km',limit_unit:'g/km',limit:'1'}),'نیازمند بررسی واحد و مأخذ'));
