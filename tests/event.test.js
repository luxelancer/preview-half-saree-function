import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {countdown, prepareInvitation, validateInvitation} from '../src/event.js';

const read = () => JSON.parse(readFileSync(new URL('../public/data.json', import.meta.url)));

test('countdown ends at the event, including fractional seconds', () => {
  const {start} = read().event;
  const at = Date.parse(start);
  for (const ms of [1, 999, 1000]) assert.deepEqual(countdown(start, at - ms), [0,0,0,1]);
  for (const ms of [0, 1]) assert.deepEqual(countdown(start, at + ms), [0,0,0,0]);
});

test('demo schedule formats in both languages', () => {
  const {copy} = prepareInvitation(read());
  for (const lang of ['en','te']) assert.ok(copy[lang].date && !copy[lang].time.includes('{time}'));
});

test('reject broken schedules, incomplete copy and missing photos', () => {
  for (const change of [
    d => d.event.start = '2027-02-30T00:00:00Z',
    d => d.event.end = d.event.start,
    d => d.event.timeZone = 'unknown',
    d => d.copy.te.invite = null,
    d => d.copy.en.name = '',
    d => d.gallery.photos[0].src = '',
    d => d.gallery.photos = [],
  ]) {
    const data = read();
    change(data);
    assert.throws(() => validateInvitation(data));
  }
});
