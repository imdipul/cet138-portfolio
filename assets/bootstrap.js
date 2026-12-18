// Sunderland itinerary planner.
(() => {
  'use strict';

  const places = [
    { id: 'roker', x: 486, y: 180, label: 'Roker', name: 'Roker Beach', category: 'Coast', minutes: 45,
      note: 'Follow Marine Walk and look across the water towards the striped lighthouse at the end of Roker Pier. Frame a photo of the curve of the pier from the beach.' },
    { id: 'penshaw', x: 128, y: 377, label: 'Penshaw', name: 'Penshaw Monument', category: 'Heritage', minutes: 30,
      note: 'Look up at the Greek-style columns on Penshaw Hill. The monument commemorates the first Earl of Durham. Try finding its outline again from Herrington Country Park.' },
    { id: 'wetland', x: 88, y: 252, label: 'Wetlands', name: 'Washington Wetland Centre', category: 'Nature', minutes: 90,
      note: 'Bring binoculars to the wetlands beside the River Wear. Try a bird hide at Wader Lake and make a list of the different beak shapes you can spot.' },
    { id: 'seaburn', x: 432, y: 63, label: 'Seaburn', name: 'Seaburn Beach', category: 'Coast', minutes: 60,
      note: 'Take a walk along the promenade beside the long stretch of sand at Seaburn. Look south along the coast towards Roker and watch for sails on the North Sea.' },
    { id: 'hylton', x: 218, y: 99, label: 'Hylton', name: 'Hylton Castle', category: 'Heritage', minutes: 45,
      note: 'Look for the towers of this medieval gatehouse, built for Sir William Hylton shortly before 1400. Compare the shapes of the windows with the entrance arch.' },
    { id: 'herrington', x: 340, y: 390, label: 'Herrington', name: 'Herrington Country Park', category: 'Nature', minutes: 60,
      note: 'Walk beside the lake and look for Penshaw Monument on the skyline. This green space once formed part of a working colliery.' }
  ];

  const byId = id => document.getElementById('bsx-' + id);
  const lookup = id => places.find(place => place.id === id);
  const routes = {
    coast: ['hylton', 'roker', 'seaburn'],
    nature: ['wetland', 'penshaw', 'herrington'],
    grand: ['wetland', 'penshaw', 'herrington', 'hylton', 'roker', 'seaburn']
  };
  const key = 'dp.weekend.v2';
  const undo = [];
  const markers = new Map();
  const rows = new Map();
  const modal = byId('place');
  const drawer = byId('plan');
  const start = byId('start');
  const limit = byId('budget');
  const historyButtons = [byId('undo'), byId('undo-plan')];
  const routeButtons = document.querySelectorAll('[data-route]');
  const filters = document.querySelectorAll('[data-place-type]');
  document.body.append(modal, drawer);

  function clock(mins) {
    const two = n => String(n).padStart(2, '0');
    return two(Math.floor(mins / 60)) + ':' + two(mins % 60);
  }

  function duration(minutes) {
    return [Math.floor(minutes / 60) + 'h', minutes % 60 + 'm']
      .filter(value => value[0] !== '0').join(' ') || '0m';
  }

  for (let time = 480; time <= 900; time += 30) start.add(new Option(clock(time), time));
  for (let hours = 1; hours <= 8; hours++) limit.add(new Option(hours + ' hr', hours * 60));

  function restore() {
    const initial = { ids: routes.coast.slice(), start: 600, limit: 240 };
    try {
      const data = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(data?.ids)) initial.ids = [...new Set(data.ids.filter(lookup))];
      if (Number.isInteger(data?.start) && data.start >= 480 && data.start <= 900 && data.start % 30 === 0) initial.start = data.start;
      if (Number.isInteger(data?.limit) && data.limit >= 60 && data.limit <= 480 && data.limit % 60 === 0) initial.limit = data.limit;
    } catch {}
    return initial;
  }

  let plan = restore();
  function change(patch) {
    const next = { ...plan, ...patch };
    if (JSON.stringify(plan) === JSON.stringify(next)) return;
    undo.push(plan);
    if (undo.length > 40) undo.shift();
    plan = next;
    render();
  }

  function toggle(id) {
    const added = !plan.ids.includes(id);
    change({ ids: added ? [...plan.ids, id] : plan.ids.filter(item => item !== id) });
    byId('live').textContent = lookup(id).name + (added ? ' added to plan.' : ' removed from plan.');
  }

  for (const place of places) {
    const row = byId('place-row').content.firstElementChild.cloneNode(true);
    row.querySelector('img').src = 'assets/places/' + place.id + '.svg';
    row.querySelector('strong').textContent = place.name;
    row.querySelector('.bsx-secondary').textContent = place.category + ', ' + place.minutes + ' min';
    const details = row.querySelector('.bsx-details');
    details.dataset.place = place.id;
    details.setAttribute('aria-label', place.name + ' details');
    const add = row.querySelector('.bsx-add');
    add.addEventListener('click', () => toggle(place.id));
    rows.set(place.id, row);
    byId('places').append(row);

    const marker = document.createElement('button');
    marker.type = 'button';
    marker.className = 'bsx-pin';
    marker.dataset.place = place.id;
    marker.dataset.bsToggle = 'modal';
    marker.dataset.bsTarget = '#bsx-place';
    marker.style.left = place.x * 100 / 640 + '%';
    marker.style.top = place.y * 100 / 480 + '%';
    const image = document.createElement('img');
    image.src = 'assets/places/' + place.id + '-pin.svg';
    image.alt = '';
    const label = document.createElement('span');
    label.textContent = place.label;
    marker.append(image, label);
    markers.set(place.id, marker);
    byId('pins').append(marker);
  }

  modal.addEventListener('show.bs.modal', event => {
    const place = lookup(event.relatedTarget.dataset.place);
    byId('place-title').textContent = place.name;
    byId('photo').src = 'assets/places/' + place.id + '.svg';
    byId('description').textContent = place.note;
    byId('visit').textContent = place.category + ' visit, allow ' + place.minutes + ' minutes.';
    byId('toggle').textContent = plan.ids.includes(place.id) ? 'Remove from plan' : 'Add to plan';
    byId('toggle').onclick = () => toggle(place.id);
  });

  function filter(category) {
    let count = 0;
    for (const place of places) {
      const visible = category === 'All' || category === place.category;
      rows.get(place.id).hidden = !visible;
      markers.get(place.id).classList.toggle('bsx-muted', !visible);
      if (visible) count++;
    }
    for (const button of filters) {
      const active = button.dataset.placeType === category;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    }
    byId('results').textContent = count + ' places';
  }

  function drawRoute() {
    let d = '';
    plan.ids.map(lookup).forEach(({ x, y }, i, points) => {
      if (!i) d = 'M' + x + ' ' + y;
      else {
        const from = points[i - 1];
        const turn = x > from.x ? 1 : -1;
        const cx = (from.x + x) / 2 + (y - from.y) * .12 * turn;
        const cy = (from.y + y) / 2 - Math.abs(x - from.x) * .18;
        d += ' Q' + cx + ' ' + cy + ' ' + x + ' ' + y;
      }
    });
    byId('line').setAttribute('d', d);
    byId('trail').setAttribute('d', d);
    for (const place of places) {
      const index = plan.ids.indexOf(place.id);
      const active = index >= 0;
      const marker = markers.get(place.id);
      marker.classList.toggle('bsx-selected', active);
      marker.setAttribute('aria-label', place.name + ' details' + (active ? ', stop ' + (index + 1) : ''));
      marker.querySelector('span').textContent = (active ? (index + 1) + ' ' : '') + place.label;
      const add = rows.get(place.id).querySelector('.bsx-add');
      add.classList.toggle('bsx-selected', active);
      add.title = (active ? 'Remove ' : 'Add ') + place.name + (active ? ' from plan' : ' to plan');
      add.setAttribute('aria-label', add.title);
      add.querySelector('path').setAttribute('d', active ? 'M4 13l5 5L20 6' : 'M5 12h14M12 5v14');
    }
  }

  function timeline() {
    let time = plan.start;
    return plan.ids.map((id, index) => {
      const place = lookup(id);
      if (index) time += 20;
      const begin = time;
      time += place.minutes;
      return { place, range: clock(begin) + '–' + clock(time), end: time };
    });
  }

  function editStop(index, action) {
    const next = plan.ids.slice();
    const [id] = next.splice(index, 1);
    const target = action === 'Earlier' ? index - 1 : index + 1;
    if (action !== 'Remove') next.splice(target, 0, id);
    change({ ids: next });
    const focusIndex = action === 'Remove' ? Math.min(index, next.length - 1) : target;
    const row = byId('stops').children[focusIndex];
    const focus = row?.querySelector('[data-action="' + action + '"]:enabled') ||
      row?.querySelector('button:enabled') || drawer.querySelector('button');
    focus.focus();
  }

  function renderStops(stops) {
    const list = byId('stops');
    list.replaceChildren();
    stops.forEach(({ place, range }, index) => {
      const item = document.createElement('li');
      item.className = 'list-group-item d-flex flex-wrap align-items-center gap-2';
      const label = document.createElement('div');
      const time = document.createElement('span');
      label.textContent = place.name;
      label.className = 'bsx-stop';
      time.className = 'bsx-secondary d-block';
      time.textContent = range;
      label.append(time);
      const controls = document.createElement('div');
      controls.className = 'd-flex gap-1';
      ['Earlier', 'Later', 'Remove'].forEach((action, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'bsx-edit';
        button.textContent = ['↑', '↓', '×'][i];
        button.title = action === 'Remove' ? 'Remove ' + place.name : 'Move ' + place.name + ' ' + action.toLowerCase();
        button.setAttribute('aria-label', button.title);
        button.dataset.action = action;
        button.disabled = (i === 0 && index === 0) || (i === 1 && index === stops.length - 1);
        button.addEventListener('click', () => editStop(index, action));
        controls.append(button);
      });
      item.append(label, controls);
      list.append(item);
    });
  }

  function render() {
    const count = plan.ids.length;
    const stops = timeline();
    const end = count ? stops[count - 1].end : plan.start;
    const used = end - plan.start;
    const free = plan.limit - used;
    start.value = plan.start;
    limit.value = plan.limit;
    byId('count').textContent = count;
    byId('total').textContent = count ? duration(used) + ', ends at ' + clock(end) : 'No stops yet';
    const balance = free < 0 ? duration(-free) + ' over budget' : free ? duration(free) + ' remaining' : 'Exactly on budget';
    byId('balance').textContent = balance;
    byId('summary').textContent = count ? count + (count === 1 ? ' stop, ' : ' stops, ') + clock(plan.start) + '–' + clock(end) : 'Your plan is empty.';
    byId('spare').textContent = count ? duration(used) + ' total, ' + balance + '. Allow 20 minutes between stops.' : 'Choose a route or add places from the map.';
    const meter = byId('meter');
    const percent = Math.min(100, Math.round(100 * used / plan.limit));
    meter.setAttribute('aria-valuenow', percent);
    meter.setAttribute('aria-valuetext', duration(used) + ' of ' + duration(plan.limit) + ', ' + balance);
    meter.firstElementChild.style.width = percent + '%';
    meter.parentElement.classList.toggle('bsx-over', free < 0);
    byId('export').hidden = !count;
    byId('clear').disabled = !count;
    historyButtons.forEach(button => { button.disabled = !undo.length; });
    for (const button of routeButtons) {
      const active = plan.ids.join() === routes[button.dataset.route].join();
      button.setAttribute('aria-pressed', String(active));
    }
    drawRoute();
    renderStops(stops);
    try {
      localStorage.setItem(key, JSON.stringify(plan));
      byId('storage').textContent = 'Saved in this browser.';
    } catch {
      byId('storage').textContent = 'Browser storage unavailable. Download a copy before leaving.';
    }
  }

  byId('export').addEventListener('click', () => {
    const lines = ['My Sunderland plan', byId('summary').textContent, byId('spare').textContent, ''];
    for (const { place, range } of timeline()) lines.push(range + '  ' + place.name, place.note, '');
    lines.push('All times are illustrative. Check travel, access and opening hours before visiting.');
    const file = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'sunderland-plan.txt';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  });

  historyButtons.forEach(button => button.addEventListener('click', () => {
    if (!undo.length) return;
    plan = undo.pop();
    render();
    if (button.disabled) {
      (button === byId('undo-plan') ? drawer.querySelector('button') : routeButtons[0]).focus();
    }
  }));
  routeButtons.forEach(button => button.addEventListener('click', () => {
    change({ ids: routes[button.dataset.route].slice() });
    filter('All');
  }));
  filters.forEach(button => button.addEventListener('click', () => filter(button.dataset.placeType)));
  byId('clear').addEventListener('click', () => {
    change({ ids: [] });
    byId('undo').focus();
  });
  start.addEventListener('change', () => change({ start: Number(start.value) }));
  limit.addEventListener('change', () => change({ limit: Number(limit.value) }));
  filter('All');
  render();
})();
