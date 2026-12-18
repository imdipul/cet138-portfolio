// Shared navigation, theme, sound and project controls.
(() => {
  'use strict';
  const root = document.documentElement;
  const byId = id => document.getElementById(id);
  const prefix = 'dipul.v2.';
  const query = new URLSearchParams(location.search);
  const theme = byId('theme');
  const sound = byId('sound');
  function read(key) {
    try { return localStorage.getItem(prefix + key); } catch { return null; }
  }
  function save(key, value) {
    try { localStorage.setItem(prefix + key, value); } catch {}
  }

  function updateLinks() {
    if (location.protocol !== 'file:') return;
    document.querySelectorAll('a[href]').forEach(link => {
      if (link.getAttribute('href').startsWith('#') || link.protocol !== 'file:' || !link.pathname.endsWith('.html')) return;
      const url = new URL(link.href);
      url.searchParams.set('theme', root.dataset.theme);
      url.searchParams.set('sound', sound.getAttribute('aria-pressed') === 'true' ? 'on' : 'off');
      link.href = url.href;
    });
  }
  function setTheme(value) {
    const dark = value === 'dark';
    root.dataset.theme = root.dataset.bsTheme = dark ? 'dark' : 'light';
    theme.setAttribute('aria-pressed', dark);
    theme.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
    document.querySelector('meta[name=theme-color]').content = dark ? '#0d111a' : '#ffffff';
    updateLinks();
  }
  function setSound(enabled) {
    sound.setAttribute('aria-pressed', enabled);
    sound.title = enabled ? 'Mute click sounds' : 'Enable click sounds';
    updateLinks();
  }
  setSound((query.get('sound') || read('sound')) === 'on');
  setTheme(root.dataset.theme);
  theme.addEventListener('click', () => {
    setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
    save('theme', root.dataset.theme);
  });
  sound.addEventListener('click', () => {
    const enabled = sound.getAttribute('aria-pressed') !== 'true';
    setSound(enabled);
    save('sound', enabled ? 'on' : 'off');
  });
  window.addEventListener('storage', event => {
    if (event.key === prefix + 'theme') setTheme(event.newValue);
    if (event.key === prefix + 'sound') setSound(event.newValue === 'on');
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted && read('theme')) setTheme(read('theme'));
    if (event.persisted && read('sound')) setSound(read('sound') === 'on');
  });

  let audio;
  document.addEventListener('click', async event => {
    const control = event.target.closest?.('button, a, summary, [role=button]');
    if (!event.isTrusted || !control || control.disabled || sound.getAttribute('aria-pressed') !== 'true') return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      audio ??= new Audio();
      if (audio.state !== 'running') await audio.resume();
      const time = audio.currentTime;
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.frequency.setValueAtTime(520, time);
      tone.frequency.exponentialRampToValueAtTime(240, time + 0.056);
      volume.gain.setValueAtTime(0.001, time);
      volume.gain.linearRampToValueAtTime(0.037, time + 0.005);
      volume.gain.exponentialRampToValueAtTime(0.001, time + 0.058);
      tone.connect(volume).connect(audio.destination);
      tone.start(time);
      tone.stop(time + 0.06);
    } catch {}
  });

  const menu = byId('menu');
  const nav = byId('nav');
  function expand(open) {
    menu.setAttribute('aria-expanded', open);
    nav.classList.toggle('expanded', open);
    if (open) nav.querySelector('a').focus();
  }
  menu.onclick = () => expand(!nav.classList.contains('expanded'));
  document.addEventListener('click', event => { if (!menu.contains(event.target) && !nav.contains(event.target)) expand(false); });
  document.addEventListener('focusin', event => {
    if (!menu.contains(event.target) && !nav.contains(event.target)) expand(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('expanded')) {
      expand(false);
      menu.focus();
    }
  });
  matchMedia('(min-width:981px)').addEventListener('change', () => expand(false));
  document.querySelectorAll('[data-open]').forEach(button => {
    button.onclick = () => byId(button.dataset.open).showModal();
  });
  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.querySelectorAll('[data-close]').forEach(button => button.onclick = () => dialog.close());
    dialog.addEventListener('click', event => {
      const rect = dialog.getBoundingClientRect();
      if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
    });
  });

  document.querySelector('.site-foot a[href="#top"]').addEventListener('click', event => {
    event.preventDefault();
    window.scrollTo({top:0, behavior:'instant'});
    document.querySelector('.brand').focus({preventScroll:true});
  });

  const projects = document.querySelector('.project-grid');
  if (projects) {
    const views = document.querySelectorAll('[data-view]');
    function layout(view) {
      projects.classList.toggle('as-list', view === 'list');
      views.forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.view === view));
    }
    views.forEach(btn => btn.onclick = () => {
      layout(btn.dataset.view);
      save('layout', btn.dataset.view);
    });
    layout(read('layout') === 'list' ? 'list' : 'grid');
  }

  if (!byId('source-data')) return;
  const files = JSON.parse(byId('source-data').textContent);
  const tabs = document.querySelectorAll('[data-src]');
  const listing = byId('listing');
  const status = byId('source-info');
  const note = status.textContent;
  let current;
  function viewCode(name) {
    current = name;
    tabs.forEach(button => button.setAttribute('aria-pressed', name === button.dataset.src));
    const lang = {html:'markup', css:'css', js:'javascript'}[name.split('.').pop()];
    listing.textContent = files[name];
    if (window.Prism && Prism.languages[lang]) {
      listing.innerHTML = Prism.highlight(files[name], Prism.languages[lang], lang);
    }
    listing.parentElement.scrollTo(0, 0);
    status.textContent = note;
  }
  tabs.forEach(button => button.onclick = () => viewCode(button.dataset.src));
  document.querySelector('[data-open=source]').addEventListener('click', () => {
    if (!current) viewCode(tabs[0].dataset.src);
    status.textContent = note;
  });
  byId('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(files[current]);
      status.textContent = 'Copied ' + current + '.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(listing);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = 'Code selected. Press Ctrl+C or ⌘C to copy.';
    }
  };
})();
