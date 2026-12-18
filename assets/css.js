// CSS postcard editor and export controls.
(() => {
  const byId = id => document.getElementById(id);
  const form = byId('settings');
  const frame = document.querySelector('.postcard-frame');
  const card = frame.querySelector('.postcard');
  const picture = card.querySelector('img');
  const fit = byId('fit');
  const guide = byId('box-guide');
  const caption = byId('card-caption');
  const credit = document.querySelector('.css-credit');
  const activeRules = document.createElement('style');
  const presets = form.querySelectorAll('[data-width]');
  const scenes = {
    roker: {
      title: 'Roker Pier',
      image: 'assets/pier.jpg',
      alt: 'The lighthouse and pier from Sunderland’s promenade',
      position: 'center 40%',
      caption: caption.defaultValue
    },
    penshaw: {
      title: 'Penshaw Monument',
      image: 'assets/places/penshaw.svg',
      alt: 'An illustration of Penshaw Monument at sunset',
      position: '44% center',
      caption: 'We reached the top just as the sky turned pink. The walk back might take a little longer.'
    },
    hylton: {
      title: 'Hylton Castle',
      image: 'assets/places/hylton.svg',
      alt: 'An illustration of the towers of Hylton Castle',
      position: '54% center',
      caption: 'We spent the afternoon looking for the carved shields on the gatehouse. How many can you spot?'
    }
  };
  const typefaces = {
    serif: ['italic 700', 'Georgia, serif', 'Arial, sans-serif'],
    sans: ['700', 'Arial, sans-serif', 'Arial, sans-serif'],
    mono: ['700', '"Courier New", monospace', '"Courier New", monospace']
  };
  const drafts = new Map();
  let current = '';
  document.head.append(activeRules);
  form.querySelectorAll('[name=paper]').forEach(input => input.style.backgroundColor = input.value);

  function styles(scene) {
    const [weight, heading, body] = typefaces[byId('card-font').value];
    const rules = `.postcard-frame {
  container-type: inline-size;
  width: ${byId('width').value}px;
  max-width: 100%;
  --space: ${byId('padding').value}px;
  --radius: ${byId('radius').value}px;
  --paper: ${form.elements.paper.value};
}
.postcard {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 20px;
  box-sizing: border-box;
  padding: var(--space);
  border: 2px solid white;
  border-radius: var(--radius);
  background: var(--paper);
  color: #182642;
  text-align: ${byId('layout').value};
  font: 15px/1.5 ${body};
  overflow: hidden;
  box-shadow: 0 10px 25px #1729421f;
}
.card-picture {
  position: relative;
  height: 170px;
  overflow: hidden;
  border-radius: calc(var(--radius) * .56);
}
.card-picture img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: ${scene.position};
}
.letter {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 10px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.letter span {
  font: bold 11px/1.4 Arial, sans-serif;
  text-transform: uppercase;
  letter-spacing: .12em;
}
.letter h3 {
  margin: 0;
  font: ${weight} clamp(27px, 5.8cqw, 38px)/1.08 ${heading};
  letter-spacing: -.04em;
}
.letter p { margin: 0; white-space: pre-line; }
.letter p:empty { display: none; }
.letter b { font: italic 21px Georgia, serif; }
@container (min-width: 480px) {
  .postcard { grid-template-columns: 2fr 3fr; }
  .card-picture { height: auto; min-height: 212px; }
}`;
    return '@layer base {\n  .postcard-frame, .postcard-frame * { box-sizing: border-box; }\n}\n' + rules;
  }

  function measure() {
    const width = card.offsetWidth;
    if (!width) return;
    const scale = Math.min(1, fit.clientWidth / width);
    frame.style.transform = 'translateX(-50%) scale(' + scale + ')';
    fit.style.height = Math.ceil(frame.offsetHeight * scale) + 'px';
    const computed = getComputedStyle(card);
    const edge = parseFloat(computed.borderLeftWidth);
    const inset = parseFloat(computed.paddingLeft);
    const content = +(width - 2 * (edge + inset)).toFixed(2);
    const tracks = computed.gridTemplateColumns.trim().split(/\s+/).length;
    guide.style.setProperty('--edge', edge + 'px');
    guide.style.setProperty('--inset', inset + 'px');
    guide.querySelector('span').textContent = content + 'px wide';
    byId('zoom').textContent = 'Zoom ' + Math.round(scale * 100) + '%';
    byId('box-edge').textContent = edge + 'px × 2';
    byId('box-inset').textContent = inset + 'px × 2';
    byId('box-inner').textContent = content + 'px';
    byId('measure').textContent = width + 'px total − ' + 2 * inset + 'px padding − ' +
      +(2 * edge).toFixed(2) + 'px border = ' + content + 'px content';
    byId('size-note').textContent = width + 'px, ' + (tracks === 1 ? '1 column' : '2 columns');
  }

  function update() {
    const key = form.elements.scene.value;
    const scene = scenes[key];
    if (key !== current) {
      current = key;
      caption.value = drafts.get(key) ?? scene.caption;
      picture.src = scene.image;
      picture.alt = scene.alt;
      credit.hidden = key !== 'roker';
      card.querySelector('h3').textContent = scene.title;
    }
    drafts.set(key, caption.value);
    card.querySelector('p').textContent = caption.value;
    byId('caption-length').textContent = caption.value.length + ' / ' + caption.maxLength;
    byId('card-status').textContent = '';
    for (const name of ['width', 'padding', 'radius']) byId(name + '-out').value = byId(name).value + 'px';
    presets.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.width === byId('width').value)));
    const css = styles(scene);
    if (css !== activeRules.textContent) {
      activeRules.textContent = css;
      byId('rules').textContent = css;
    }
    measure();
  }

  function overlay(visible) {
    guide.hidden = !visible;
    const toggle = byId('inspect-box');
    toggle.setAttribute('aria-pressed', String(visible));
    toggle.lastChild.textContent = visible ? 'Hide overlay' : 'Show overlay';
  }

  async function copyRules() {
    const rules = byId('rules');
    const status = byId('card-status');
    try {
      await navigator.clipboard.writeText(rules.textContent);
      status.textContent = 'CSS copied.';
    } catch {
      document.querySelector('.live-css').open = true;
      const selection = window.getSelection();
      selection.selectAllChildren(rules);
      let copied = false;
      try { copied = document.execCommand('copy'); } catch {}
      if (copied) selection.removeAllRanges();
      status.textContent = copied ? 'CSS copied.' : 'CSS selected. Press Ctrl+C or Command+C to copy.';
    }
  }

  function download() {
    const scene = scenes[current];
    const page = document.implementation.createHTMLDocument(scene.title + ' postcard');
    page.documentElement.lang = 'en-GB';
    const encoding = page.createElement('meta');
    encoding.setAttribute('charset', 'utf-8');
    const viewport = page.createElement('meta');
    viewport.name = 'viewport';
    viewport.content = 'width=device-width, initial-scale=1';
    const sheet = page.createElement('style');
    sheet.textContent = 'body { margin:0; padding:20px; background:#f0f4fa; }\n' +
      '.postcard-frame { margin:8vh auto 16px; }\nfooter { font:14px Arial,sans-serif; text-align:center; }\n' +
      activeRules.textContent;
    page.head.prepend(encoding, viewport, sheet);
    const wrapper = page.createElement('main');
    wrapper.className = 'postcard-frame';
    const copy = card.cloneNode(true);
    const embedded = window.postcardImages?.[scene.image];
    copy.querySelector('img').setAttribute('src', embedded || scene.image);
    wrapper.append(copy);
    page.body.append(wrapper);
    if (!credit.hidden) {
      const footer = page.createElement('footer');
      footer.append(credit.cloneNode(true));
      page.body.append(footer);
    }
    const blob = new Blob(['<!doctype html>\n', page.documentElement.outerHTML], {type:'text/html;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = current + '-postcard.html';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    byId('card-status').textContent = embedded
      ? 'Postcard exported with the image and styles included.'
      : 'Save this HTML beside css.html so it can load the image from assets.';
  }

  presets.forEach(button => button.addEventListener('click', () => {
    byId('width').value = button.dataset.width;
    update();
  }));
  form.addEventListener('input', update);
  form.addEventListener('reset', () => requestAnimationFrame(() => {
    drafts.clear();
    current = '';
    overlay(false);
    update();
  }));
  form.addEventListener('submit', event => event.preventDefault());
  byId('inspect-box').addEventListener('click', () => overlay(guide.hidden));
  byId('copy-css').addEventListener('click', copyRules);
  byId('save-card').addEventListener('click', download);
  update();
  const observer = new ResizeObserver(measure);
  observer.observe(frame);
  observer.observe(fit);
})();
