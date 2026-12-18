// Interactive developer badge.
(() => {
  'use strict';
  const lanyard = document.getElementById('lanyard');
  const hanger = lanyard.querySelector('.hanger');
  const pass = document.getElementById('pass');
  const about = document.getElementById('about-button');
  const voice = document.getElementById('about-voice');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 740px)');
  const reverse = pass.querySelector('.reverse');
  const front = pass.querySelector('.front');
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  let grip;
  let suppressClick = false;
  let x = 0;
  let y = 0;
  let frame;

  function flip() {
    const visible = pass.getAttribute('aria-pressed') !== 'true';
    pass.setAttribute('aria-pressed', visible);
    about.setAttribute('aria-pressed', visible);
    about.querySelector('span').textContent = visible ? 'Show photo' : 'About me';
    front.setAttribute('aria-hidden', visible);
    reverse.setAttribute('aria-hidden', !visible);
    voice.textContent = visible ? Array.from(reverse.children).slice(2, 4).map(item => item.textContent).join(' ') : 'Portrait of Dipul Poudel';
  }
  pass.addEventListener('click', event => {
    if (event.detail && suppressClick) {
      suppressClick = false;
      return;
    }
    flip();
  });
  about.addEventListener('click', () => {
    flip();
    if (compact.matches && pass.getBoundingClientRect().bottom > innerHeight) {
      lanyard.scrollIntoView({block:'center', behavior:reducedMotion.matches ? 'instant' : 'smooth'});
    }
  });

  function position(nextX, nextY) {
    x = nextX;
    y = nextY;
    hanger.style.setProperty('--dx', x + 'px');
    hanger.style.setProperty('--dy', y + 'px');
    hanger.style.setProperty('--swing', ((compact.matches ? 5 : 6) + x * 0.105) + 'deg');
    hanger.style.setProperty('--cord', (x * 0.18) + 'deg');
  }
  function setTilt(pitch = 0, yaw = 0, shine = 0) {
    hanger.style.setProperty('--pitch', pitch + 'deg');
    hanger.style.setProperty('--yaw', yaw + 'deg');
    hanger.style.setProperty('--shine', shine + '%');
  }
  function release() {
    grip = null;
    lanyard.classList.remove('moving');
    if (reducedMotion.matches) {
      position(0, 0);
      return;
    }
    const start = performance.now();
    const releaseX = x;
    const releaseY = y;
    function settle(now) {
      const t = (now - start) / 1000;
      if (t > 0.86 || reducedMotion.matches) {
        position(0, 0);
        return;
      }
      const spring = Math.cos(t * 18) * Math.exp(-t * 6);
      position(releaseX * spring, releaseY * spring);
      frame = requestAnimationFrame(settle);
    }
    frame = requestAnimationFrame(settle);
  }
  pass.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    cancelAnimationFrame(frame);
    suppressClick = false;
    grip = {id:event.pointerId, sx:event.clientX - x, sy:event.clientY - y, startX:event.clientX, startY:event.clientY};
    pass.setPointerCapture(event.pointerId);
  });
  pass.addEventListener('pointermove', event => {
    if (grip?.id === event.pointerId) {
      if (Math.hypot(event.clientX - grip.startX, event.clientY - grip.startY) > 6) suppressClick = true;
      if (suppressClick) {
        lanyard.classList.add('moving');
        const limit = compact.matches ? 29 : 63;
        position(clamp(event.clientX - grip.sx, -limit, limit), clamp(event.clientY - grip.sy, -14, 24));
      }
    } else if (!reducedMotion.matches && event.pointerType === 'mouse') {
      const rect = pass.getBoundingClientRect();
      const fx = clamp((event.clientX - rect.left) / rect.width - 0.5, -0.5, 0.5);
      const fy = clamp((event.clientY - rect.top) / rect.height - 0.5, -0.5, 0.5);
      setTilt(-fy * 8, fx * 11, 45 * fx);
    }
  });
  pass.addEventListener('pointerleave', () => setTilt());
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    pass.addEventListener(name, event => {
      if (grip?.id === event.pointerId) release();
    });
  }
})();
