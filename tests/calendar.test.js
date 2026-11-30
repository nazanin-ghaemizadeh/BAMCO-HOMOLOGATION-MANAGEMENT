import test from 'node:test';import assert from 'node:assert/strict';import {toISO,parsePersian,displayPersian,monthLength} from '../calendar-utils.js';
test('Nowruz and leap day conversion preserve the selected day',()=>{assert.equal(toISO(1400,1,1),'2021-03-21');assert.equal(toISO(1399,12,30),'2021-03-20');assert.equal(toISO(1405,9,9),'2026-11-30')});
test('invalid nonleap Esfand day is rejected',()=>{assert.throws(()=>toISO(1400,12,30));assert.equal(monthLength(1400,12),29);assert.equal(monthLength(1399,12),30)});
test('Persian and Arabic keyboard digits are parsed without changing ISO storage',()=>{assert.equal(parsePersian('۱۴۰۵/۰۹/۰۹'),'2026-11-30');assert.equal(parsePersian('١٤٠٥/٠٩/٠٩'),'2026-11-30');assert.equal(displayPersian('2026-11-30'),'۱۴۰۵/۰۹/۰۹')});
test('out of range day and incomplete input cannot silently roll forward',()=>{assert.throws(()=>parsePersian('۱۴۰۵/۰۷/۳۱'));assert.throws(()=>parsePersian('۱۴۰۵/۰۹'));assert.throws(()=>parsePersian('hello'))});
