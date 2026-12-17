'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {transaction} = require('./server.js');

const route = '/api/bookings';
const pair = {day:'2027-03-12', time:'17:30', seats:['C2','C3']};

function temporaryStore(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'cinema-'));
  const file = path.join(directory, 'bookings.json');
  t.after(() => fs.rmSync(directory, {recursive:true, force:true}));
  return (method, body, id) => transaction(file, method, id ? route + '/' + id : route, body);
}

test('A booking survives a read, can move to another time and can be cancelled', t => {
  const send = temporaryStore(t);
  const created = send('POST', pair);
  assert.equal(created.status, 201);
  const id = created.body.saved;
  assert.deepEqual(send('GET').body.bookings, [{id, version:1, ...pair}]);
  assert.equal(send('PUT', {...pair, time:'20:15', version:1}, id).status, 200);
  assert.equal(send('GET').body.bookings[0].time, '20:15');
  assert.equal(send('POST', pair).status, 201);
  assert.equal(send('DELETE', {version:2}, id).status, 200);
  assert.equal(send('DELETE', {version:2}, id).status, 404);
  assert.equal(send('GET').body.bookings.length, 1);
});

test('A seat cannot be sold twice for the same screening', t => {
  const send = temporaryStore(t);
  assert.equal(send('POST', {...pair, seats:['A2']}).status, 409);
  assert.equal(send('POST', pair).status, 201);
  assert.equal(send('POST', {...pair, seats:['C3','C4']}).status, 409);
  assert.equal(send('POST', {...pair, day:'2027-03-13', time:'20:15'}).status, 201);
  assert.equal(send('GET').body.bookings.length, 2);
});

test('An old version cannot change or cancel an updated reservation', t => {
  const send = temporaryStore(t);
  const id = send('POST', pair).body.saved;
  const update = {...pair, version:1, seats:['A1']};
  assert.equal(send('PUT', update, id).status, 200);
  assert.equal(send('PUT', update, id).status, 409);
  assert.equal(send('DELETE', {version:1}, id).status, 409);
  assert.deepEqual(send('GET').body.bookings[0].seats, ['A1']);
});

test('Validation rejects bad screenings, invalid seats and duplicate seat codes', t => {
  const send = temporaryStore(t);
  const cases = [
    {day:'2027-02-29'}, {time:'15:30'}, {seats:[]}, {seats:'A1'},
    {seats:['B9']}, {seats:['D1','D1']}, {seats:['A1','A3','A4','A5','A6']}
  ];
  for (const invalid of cases) assert.equal(send('POST', {...pair, ...invalid}).status, 422);
  assert.equal(send('GET').body.bookings.length, 0);
});
