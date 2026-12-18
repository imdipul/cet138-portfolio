'use strict';

// Shared cinema rules for the API and static fallback.
const Cinema = (() => {
  const days = ['2027-03-12', '2027-03-13', '2027-03-14'];
  const times = ['17:30', '20:15'];
  const seats = [...'ABCD'].flatMap(row => [1, 2, 3, 4, 5, 6].map(n => row + n));
  const held = [
    ['A2', 'B2', 'B3', 'D5'], ['A4', 'A5', 'C4', 'D1'],
    ['B1', 'C2', 'C3', 'D6'], ['B4', 'B5', 'D2', 'D3'],
    ['A3', 'C4', 'C5', 'D2'], ['A6', 'B1', 'C1', 'C2']
  ];
  const fixed = (day, time) => held[days.indexOf(day) * times.length + times.indexOf(time)];

  function occupied(bookings, day, time, except) {
    const matches = bookings.filter(b => b.day === day && b.time === time && b.id !== except);
    return new Set([...fixed(day, time), ...matches.flatMap(b => b.seats)]);
  }

  function valid(b) {
    return b && days.includes(b.day) && times.includes(b.time) &&
      Array.isArray(b.seats) && b.seats.length >= 1 && b.seats.length <= 4 &&
      b.seats.every(seat => seats.includes(seat)) && b.seats.length === new Set(b.seats).size;
  }

  function load(raw) {
    if (raw === null) return {next: 1, bookings: []};
    const state = JSON.parse(raw);
    const ids = new Set();
    if (!Number.isSafeInteger(state.next) || state.next < 1 || !Array.isArray(state.bookings) ||
      !state.bookings.every(b => {
        if (!valid(b) || !Number.isSafeInteger(b.id) || b.id < 1 || b.id >= state.next ||
            ids.has(b.id) || !Number.isSafeInteger(b.version) || b.version < 1) return false;
        ids.add(b.id);
        const taken = occupied(state.bookings, b.day, b.time, b.id);
        return b.seats.every(s => !taken.has(s));
      })) throw new Error('Invalid cinema data');
    return state;
  }

  function handle(state, method, url, data) {
    const match = /^\/api\/bookings(?:\/([1-9]\d*))?$/.exec(url);
    const error = (status, message) => ({status, body: {error: message, bookings: state.bookings}});
    if (!match) return error(404, 'Unknown route.');
    const id = Number(match[1]);
    const rows = state.bookings;
    if (!id && method === 'GET') return {status: 200, body: {bookings: rows}};
    if (id ? !['PUT', 'DELETE'].includes(method) : method !== 'POST') {
      return error(405, 'Unsupported method.');
    }
    const index = rows.findIndex(b => b.id === id);
    if (id && index < 0) return error(404, 'This booking no longer exists.');
    if (id && rows[index].version !== data?.version) {
      return error(409, 'Booking changed elsewhere. Review the current booking.');
    }
    if (method === 'DELETE') {
      rows.splice(index, 1);
      return {status: 200, body: {deleted: id, bookings: rows}};
    }
    if (!valid(data)) return error(422, 'Choose a screening and one to four different seats.');
    const {day, time, seats} = data;
    const taken = occupied(rows, day, time, id);
    if (seats.some(s => taken.has(s))) return error(409, 'A seat is already taken for this screening.');
    const booking = {
      id: id || state.next++,
      version: id ? rows[index].version + 1 : 1,
      day, time, seats: [...seats].sort()
    };
    if (id) rows[index] = booking;
    else rows.push(booking);
    return {status: id ? 200 : 201, body: {saved: booking.id, bookings: rows}};
  }

  return {days, times, seats, fixed, occupied, load, handle};
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Cinema;
else startCinema();

// Browser booking interface and HTTP exchange.
function startCinema() {
  const el = name => document.getElementById('fs-' + name);
  const day = () => el('day').value;
  const time = () => el('time').value;
  const api = '/api/bookings';
  const key = 'wearside.cinema.v1';
  const names = {200:'OK', 201:'Created', 404:'Not Found', 409:'Conflict', 422:'Unprocessable Content'};
  let state = Cinema.load(null);
  let bookings = [];
  let selected = [];
  let editing = null;
  let confirming = null;
  let pending = true;
  let live = false;
  let saved = true;
  let cursor = 0;

  function dateLabel(value) {
    return new Date(value + 'T12:00:00Z').toLocaleDateString('en-GB', {
      weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'
    });
  }

  function model(method, url, data) {
    if (saved) {
      try { state = Cinema.load(localStorage.getItem(key)); }
      catch { saved = false; }
    }
    const response = Cinema.handle(state, method, url, data);
    if (saved && method !== 'GET' && response.status < 300) {
      try { localStorage.setItem(key, JSON.stringify(state)); }
      catch { saved = false; }
    }
    return response;
  }

  async function send(method, url, data) {
    if (!live) return model(method, url, data);
    const response = await fetch(url, {
      method, cache: 'no-store',
      headers: data ? {'Content-Type': 'application/json'} : {},
      body: JSON.stringify(data)
    });
    const body = await response.json();
    if (!Array.isArray(body.bookings)) throw new Error('Missing booking list');
    return {status: response.status, body};
  }

  function inform(text, error = false) {
    el('message').textContent = text;
    el('message').classList.toggle('fs-error', error);
  }

  const taken = () => Cinema.occupied(bookings, day(), time(), editing?.id);

  function updateSelection() {
    const blocked = taken();
    mapButtons.forEach((button, i) => {
      const seat = Cinema.seats[i];
      button.setAttribute('aria-disabled', String(pending || blocked.has(seat)));
      button.setAttribute('aria-pressed', String(selected.includes(seat)));
      button.setAttribute('aria-label', 'Seat ' + seat + (blocked.has(seat) ? ', taken' : ''));
      button.tabIndex = i === cursor ? 0 : -1;
    });
    el('selection').textContent = selected.join(', ') || 'No seats selected';
    el('price').textContent = '£' + 8 * selected.length;
    el('title').textContent = editing ? 'Change booking #' + editing.id : 'Your seats';
    el('book').textContent = editing ? 'Save changes' : 'Book seats';
    el('stop').hidden = !editing;
    el('stop').disabled = pending;
    el('book').disabled = el('clear').disabled = pending || !selected.length;
    for (const name of ['day', 'time', 'pair', 'refresh', 'invalid', 'conflict']) {
      el(name).disabled = pending;
    }
  }

  function choose(index) {
    if (pending) return;
    const seat = Cinema.seats[index];
    if (taken().has(seat)) return inform('Seat ' + seat + ' is taken.', true);
    if (selected.includes(seat)) selected = selected.filter(s => s !== seat);
    else if (selected.length < 4) selected = [...selected, seat].sort();
    else return inform('Four seats per booking. Deselect one to make room.', true);
    cursor = index;
    inform(selected.length ? 'Selection ready. No payment is taken.' : 'Choose seats to continue.');
    updateSelection();
  }

  Cinema.days.forEach(d => el('day').add(new Option(dateLabel(d), d)));
  Cinema.times.forEach(t => el('time').add(new Option(t, t)));
  const mapButtons = Cinema.seats.map((seat, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.seat = seat;
    const caption = document.createElement('span');
    caption.textContent = seat;
    button.append(caption);
    button.addEventListener('click', () => choose(i));
    button.addEventListener('keydown', event => {
      const offset = {ArrowRight: 1, ArrowLeft: -1, ArrowDown: 6, ArrowUp: -6}[event.key];
      if (!offset) return;
      event.preventDefault();
      if (!mapButtons[i + offset]) return;
      cursor = i + offset;
      updateSelection();
      mapButtons[cursor].focus();
    });
    el('map').append(button);
    return button;
  });

  function bookAction(row, text, id, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'fs-link';
    button.textContent = text;
    button.setAttribute('aria-label', text + (text === 'Confirm cancellation' ? ' of' : '') + ' booking ' + id);
    button.addEventListener('click', () => { if (!pending) action(); });
    row.append(button);
    return button;
  }

  function listBookings(focusId) {
    const list = el('list');
    list.replaceChildren();
    if (!bookings.length) {
      const item = document.createElement('li');
      item.textContent = 'No bookings yet.';
      list.append(item);
    }
    for (const b of [...bookings].reverse()) {
      const item = document.createElement('li');
      const title = document.createElement('strong');
      title.textContent = '#' + b.id + '   ' + dateLabel(b.day) + ' at ' + b.time;
      const line = document.createElement('div');
      line.textContent = b.seats.join(', ') + '  /  £' + 8 * b.seats.length;
      item.append(title, line);
      list.append(item);
      let first;
      if (confirming === b.id) {
        first = bookAction(item, 'Keep', b.id, () => {
          confirming = null;
          listBookings(b.id);
        });
        bookAction(item, 'Confirm cancellation', b.id, () => run('DELETE', {version:b.version}, b.id));
      } else {
        first = bookAction(item, 'Change', b.id, () => {
          editing = b;
          confirming = null;
          el('day').value = b.day;
          el('time').value = b.time;
          selected = [...b.seats];
          updateSelection();
          inform('Adjust the date, time or seats, then save.');
          el('day').focus();
        });
        bookAction(item, 'Cancel', b.id, () => {
          confirming = b.id;
          listBookings(b.id);
        });
      }
      if (focusId === b.id) first.focus({preventScroll: true});
    }
  }

  function showExchange(status, body, method) {
    el('code').textContent = status + ' ' + (names[status] || '');
    el('code').classList.toggle('fs-error', status >= 400);
    const result = {
      GET: 'The seat map combines saved bookings with four seats already held for this screening.',
      POST: 'The service checked availability and assigned booking number ' + body.saved + '.',
      PUT: 'The booking kept its number. Its version increased so an older edit cannot overwrite it.',
      DELETE: 'The service removed booking ' + body.deleted + ' and released its seats.'
    };
    el('rule').textContent = body.error || result[method];
    el('response').textContent = JSON.stringify(body, null, 2);
    el('response').scrollTop = 0;
  }

  async function run(method, data, id) {
    if (pending) return;
    pending = true;
    const url = api + (id ? '/' + id : '');
    const trigger = document.activeElement;
    updateSelection();
    el('endpoint').textContent = method + ' ' + url;
    el('request').textContent = data ? 'Content-Type: application/json\n\n' + JSON.stringify(data, null, 2) : 'No request body';
    el('code').textContent = 'Pending';
    el('response').textContent = 'Waiting for data…';
    try {
      const {status, body} = await send(method, url, data);
      showExchange(status, body, method);
      bookings = body.bookings;
      confirming = null;
      if (status < 300 && method !== 'GET') {
        if (method !== 'DELETE' || editing?.id === id) {
          editing = null;
          selected = [];
        }
      }
      if (editing && !bookings.some(b => b.id === editing.id && b.version === editing.version)) {
        editing = null;
        selected = [];
      }
      const blocked = taken();
      selected = selected.filter(s => !blocked.has(s));
      const result = {
        GET: 'Choose seats to preview the total.',
        POST: 'Booking #' + body.saved + ' confirmed. No payment taken.',
        PUT: 'Booking #' + body.saved + ' updated.',
        DELETE: 'Booking #' + id + ' cancelled.'
      };
      inform(body.error || result[method], !!body.error);
      listBookings();
    } catch {
      showExchange('No response', {error:'The booking service is unavailable.'});
      el('code').classList.add('fs-error');
      inform('Could not confirm the result. Check the server and refresh before retrying.', true);
    } finally {
      el('store').textContent = live ? 'Node.js saves bookings in data/bookings.json.' :
        saved ? 'Bookings stay in this browser.' : 'Storage unavailable. Bookings last until reload.';
      pending = false;
      updateSelection();
      if (document.activeElement === document.body && trigger !== document.body) {
        const target = trigger?.isConnected && !trigger.disabled ? trigger : el('refresh');
        target.focus({preventScroll: true});
      }
    }
  }

  function changeScreening() {
    const blocked = taken();
    selected = selected.filter(s => !blocked.has(s));
    inform('Available seats kept. Review your selection.');
    updateSelection();
  }

  el('day').addEventListener('change', changeScreening);
  el('time').addEventListener('change', changeScreening);
  el('pair').addEventListener('click', () => {
    const blocked = taken();
    for (const row of 'CBDA') {
      for (const n of [2, 4, 1, 5]) {
        const pair = [row + n, row + (n + 1)];
        if (pair.some(s => blocked.has(s))) continue;
        selected = pair;
        updateSelection();
        return inform('Two adjacent seats selected. Book to confirm.');
      }
    }
    inform('No adjacent pair left. Try another screening.', true);
  });
  el('clear').addEventListener('click', () => {
    selected = [];
    updateSelection();
    inform('Selection cleared.');
    mapButtons[cursor].focus({preventScroll:true});
  });
  el('stop').addEventListener('click', () => {
    editing = null;
    selected = [];
    updateSelection();
    inform('Changes discarded.');
    el('day').focus({preventScroll:true});
  });
  el('book').addEventListener('click', () => {
    const payload = {day:day(), time:time(), seats:selected};
    if (editing) run('PUT', {...payload, version:editing.version}, editing.id);
    else run('POST', payload);
  });
  el('refresh').addEventListener('click', () => run('GET'));
  el('conflict').addEventListener('click', () => {
    run('POST', {day:day(), time:time(), seats:[Cinema.fixed(day(), time())[0]]});
  });
  el('invalid').addEventListener('click', () => run('POST', {day:day(), time:time(), seats:[]}));

  async function initialise() {
    updateSelection();
    if (/^https?:$/.test(location.protocol)) {
      try {
        const check = await fetch(location.href, {method:'HEAD', cache:'no-store'});
        live = check.headers.get('X-Cinema') === 'live';
      } catch { live = false; }
    }
    el('mode').textContent = live ? 'Live Node backend' : 'Static demo fallback';
    el('banner').dataset.mode = live ? 'live' : 'fallback';
    el('banner').textContent = live
      ? 'Live Node backend: every request goes over real HTTP to server.js, which validates it and saves data/bookings.json.'
      : 'Static demo fallback: this page is served as static files, so the same rules run in your browser and the HTTP exchange is simulated. Run node server.js to use the real backend.';
    pending = false;
    run('GET');
  }
  initialise();
}
