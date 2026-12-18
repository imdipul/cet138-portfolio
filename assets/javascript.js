// Coast poster canvas and design controls.
(() => {
  'use strict';
  const el = id => document.getElementById('art-' + id);
  const canvas = el('poster');
  const handle = el('handle');
  const poster = canvas.getContext('2d');
  const sceneLayer = document.createElement('canvas');
  sceneLayer.width = canvas.width;
  sceneLayer.height = canvas.height;
  const brush = sceneLayer.getContext('2d');
  const paletteButtons = [...document.querySelectorAll('[data-palette]')];
  const palettes = [
    ['#342660','#a767aa','#ffab86','#ffedac','#98468b','#632f74','#311b4d','#171232'],
    ['#0c4979','#168eb2','#8ee4db','#ffefa2','#1e92a6','#136786','#124465','#092840'],
    ['#902d45','#ea674c','#ffc773','#fff0b2','#ce542e','#913041','#592040','#271931'],
    ['#192d54','#287d88','#a1e6b9','#f7ffd9','#38989b','#257077','#174565','#0d1f3c'],
    ['#5d3155','#ca6989','#ffb7a4','#fff7d1','#c0607c','#8b436f','#562956','#281c42'],
    ['#123f45','#308570','#c5d998','#fff1ad','#4a9b77','#16695f','#134854','#0b2535'],
    ['#16164d','#544daa','#df90c0','#ffd8c5','#7563bc','#473e98','#27275f','#121433']
  ];
  const original = {scene:0,title:'Sunderland',line:'North East England',palette:0,sun:13,position:31,height:25,horizon:61,wave:52};
  const storageKey = 'dp.coast.v1';
  const undo = [], redo = [];
  let state = {...original};
  let grouping = '';
  let persistent = true;
  const numeric = ['sun','position','height','horizon','wave'];
  const columns = ['scene','palette',...numeric];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = null, phase = 0, previous = null, visible = false;
  let paused = motion.matches;
  function valid(data) {
    return data && Number.isInteger(data.scene) && data.scene >= 0 && data.scene < el('scene').options.length &&
      Number.isInteger(data.palette) && data.palette >= 0 && data.palette < palettes.length &&
      typeof data.title === 'string' && data.title.length <= 24 &&
      typeof data.line === 'string' && data.line.length <= 38 &&
      !/[\r\n]/.test(data.title+data.line) &&
      numeric.every(k => Number.isInteger(data[k]) && data[k] >= +el(k).min && data[k] <= +el(k).max);
  }
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved) {
      const prior = {position:saved.scene===1 ? 67 : 31,height:25,...saved};
      if (valid(prior)) state = {...original,...prior};
    }
    if (localStorage.getItem('dp.coast.motion') === 'pause') paused = true;
  } catch { persistent = false; }
  function sunLocation() {
    const top = 326 + state.sun * 7;
    const bottom = state.horizon*15 - 185 + state.sun * 4.2;
    const x = state.position * 12;
    const y = bottom - (bottom - top)*state.height/100;
    return {x,y,top,bottom};
  }
  const rect = (colour,x,y,w,h) => { brush.fillStyle=colour; brush.fillRect(x,y,w,h); };
  function shape(colour,path) {
    brush.fillStyle = colour;
    brush.fill(new Path2D(path));
  }
  function disc(colour,x,y,r) {
    brush.beginPath();
    brush.arc(x,y,r,0,Math.PI*2);
    brush.fillStyle=colour;
    brush.fill();
  }
  function illustration() {
    const {scene,title,line,palette,sun,horizon} = state;
    const p = palettes[palette];
    const sea = 15 * horizon;
    const sky = brush.createLinearGradient(0,0,0,sea);
    sky.addColorStop(0,p[0]); sky.addColorStop(.65,p[1]); sky.addColorStop(1,p[2]);
    rect(sky,0,0,1200,1500);
    for (let n=0;n<90;n++) disc('#fff9e58a',(n*457)%1193,30+(n*n*137)%600,1+n%3*.55);
    const {x:centre,y} = sunLocation();
    const r = sun*10;
    disc(p[3]+'28',centre,y,r*1.23);
    disc(p[3],centre,y,r);
    brush.save();
    brush.translate(0,sea);
    shape(p[4], 'M0 0V-140Q130 -224 295 -95L460 -49Q532 -85 655 -76L780 -121 1100 -82 1200 -152V0Z');
    shape(p[5], 'M0 0V-78L95 -111 310 -25 502 -50 680 -13 923 -66 1100 -25 1200 -65V0Z');
    rect(p[4],0,0,1200,800);
    for(let n=0;n<24;n++) {
      const width = r*(1.35-n/21);
      rect(p[3]+'84',centre-width/2+Math.sin(n*9)*27,n*9,width,3+n%7);
    }
    if (scene===0) {
      shape(p[7],'M590 62Q620 -45 831 -39L1200 -75V14Z');
      shape('#fff2da','M748 -20 777 -305H870L900 -20Z');
      shape('#d95249','M755 -90 762 -151H886L893 -90ZM769 -222 775 -275H872L878 -222Z');
      shape('#3219444a','M840 -305H870L900 -20H853Z');
      rect(p[7],758,-327,131,26);
      rect(p[7],780,-404,87,80);
      rect(p[3],790,-391,67,53);
      rect(p[7],819,-394,8,62);
      shape(p[7],'M762 -402L824 -454 885 -402Z');
      rect(p[7],819,-471,9,31);
      shape('#fff9cb66','M790 -386 100 -473 100 -283 790 -341Z');
      rect(p[7],811,-193,21,31);
      rect(p[7],805,-62,32,43);
    } else if (scene===1) {
      shape(p[7],'M158 50H700L623 102H244Z');
      rect(p[7],433,-422,11,479);
      shape(p[3],'M419 -417Q279 -310 212 25L419 2Z');
      shape('#fff4e5','M461 -342 655 13 461 3Z');
      shape(p[2],'M432 -423 328 -392 432 -370Z');
    } else {
      shape(p[6],'M0 -180Q219 -130 260 3L423 109 0 190ZM1200 -370Q985 -330 921 -167L731 55 1200 93Z');
      for(let n=0;n<9;n++) {
        const x=700+(n*117)%450, y=-325-(n%3)*55;
        shape(p[7],`M${x} ${y}q17 -4 34 12q18 -16 35 -12q-14 2 -35 24q-19 -21 -34 -24`);
      }
    }
    brush.restore();
    brush.fillStyle='#fffbef';
    brush.textAlign='center';
    brush.font='bold 142px Georgia, serif';
    brush.fillText(title,600,218,1020);
    brush.font='600 38px "DM Sans", sans-serif';
    brush.fillText(line.toUpperCase(),600,300,1000);
    const description = [title,line,el('scene').options[scene].text,paletteButtons[palette].textContent].filter(Boolean);
    canvas.setAttribute('aria-label',description.join(', '));
    handle.style.left = state.position + '%';
    handle.style.top = y / 15 + '%';
    handle.style.width = r / 6 + '%';
    handle.setAttribute('aria-label','Sun at ' + state.position + '% across and ' + state.height + '% high. Move with the arrow keys.');
    paintWater();
  }

  function paintWater(moving=false) {
    const sea = state.horizon * 15;
    const p = palettes[state.palette];
    const start = moving ? sea + 48 : 0;
    poster.save();
    poster.beginPath();
    poster.rect(0,start,1200,1500-start);
    poster.clip();
    poster.drawImage(sceneLayer,0,start,1200,1500-start,0,start,1200,1500-start);
    poster.save();
    poster.translate(0,sea);
    for (let n=0;n<7;n++) {
      const y=130+n*74;
      const a=state.wave*(.48+n*.065);
      const t=phase*(.78+n*.08)+n*2.65;
      const offset=x => y + a * Math.sin(t + x);
      const crest = 'M0 '+offset(0)+' C200 '+offset(1.6)+' 400 '+offset(3.2)+' 600 '+offset(4.8)+
        ' S1000 '+offset(8)+' 1200 '+offset(9.6);
      poster.fillStyle=p[Math.min(7,5+Math.floor(n/2))];
      poster.fill(new Path2D(crest+'V850H0Z'));
      poster.strokeStyle=p[3]+'69';
      poster.lineWidth=4;
      poster.stroke(new Path2D(crest));
    }
    poster.restore();
    poster.lineWidth=4;
    poster.strokeStyle='#fffbe6c9';
    poster.strokeRect(38,38,1124,1424);
    poster.restore();
  }
  function tick(time) {
    if (previous === null) previous=time;
    const elapsed=time-previous;
    if (elapsed >= 1000/24) {
      phase += Math.min(100,elapsed)/1200;
      previous=time;
      paintWater(true);
    }
    frame = requestAnimationFrame(tick);
  }
  function animate() {
    if (visible && !paused && !document.hidden && state.wave > 0) {
      if (frame === null) frame=requestAnimationFrame(tick);
    } else {
      if (frame !== null) cancelAnimationFrame(frame);
      frame=null;
      previous=null;
    }
    const button=el('motion');
    button.disabled = state.wave===0;
    button.querySelector('span').textContent = button.disabled ? 'Flat water' : paused ? 'Play waves' : 'Pause waves';
    button.querySelector('path').setAttribute('d',paused ? 'M3 2L14 8 3 14Z' : 'M3 2h3v12H3zM10 2h3v12h-3z');
  }
  el('motion').onclick = () => {
    paused=!paused;
    try { localStorage.setItem('dp.coast.motion',paused ? 'pause' : 'play'); } catch {}
    animate();
  };
  motion.addEventListener('change',event => {
    if (event.matches) { paused=true; animate(); }
  });
  document.addEventListener('visibilitychange',animate);
  const observer = new IntersectionObserver(entries => {
    visible=entries[entries.length-1].isIntersecting;
    animate();
  });
  observer.observe(canvas);
  window.addEventListener('pagehide',() => { visible=false; observer.disconnect(); animate(); });
  window.addEventListener('pageshow',() => observer.observe(canvas));

  function encodeDesign() {
    const numbers=columns.map(k=>state[k].toString(36).padStart(2,'0')).join('');
    return ['C1-'+numbers,state.title,state.line].map(value=>encodeURIComponent(value.replace(/[\uD800-\uDFFF]/gu,'�'))).join('|');
  }
  el('copy').onclick = async () => {
    const input=el('code');
    input.value=encodeDesign();
    try {
      await navigator.clipboard.writeText(input.value);
      el('message').textContent='Current design copied.';
    } catch {
      input.focus();
      input.select();
      el('message').textContent='Code selected. Use Copy to share it.';
    }
  };
  el('load').onclick = () => {
    try {
      const parts=el('code').value.trim().split('|').map(decodeURIComponent);
      if (parts.length!==3 || !/^C1-[a-z0-9]{14}$/.test(parts[0])) throw new Error();
      const data={title:parts[1],line:parts[2]};
      const values=parts[0].slice(3).match(/../g);
      columns.forEach((k,i) => data[k]=parseInt(values[i],36));
      if (!valid(data)) throw new Error();
      change(data);
      el('message').textContent='Design loaded.';
    } catch {
      el('message').textContent='Check that you pasted the full Coast Studio code.';
    }
  };
  function render() {
    el('scene').selectedIndex = state.scene;
    for (const k of ['title','line',...numeric]) {
      if (el(k).value !== String(state[k])) el(k).value = state[k];
    }
    numeric.forEach(k => el(k+'-value').value = state[k]+'%');
    paletteButtons.forEach((btn,n) => btn.setAttribute('aria-pressed', state.palette === n));
    el('undo').disabled = !undo.length;
    el('redo').disabled = !redo.length;
    illustration();
    animate();
    el('code').value=encodeDesign();
    el('message').textContent='';
    try { localStorage.setItem(storageKey,JSON.stringify(state)); persistent=true; }
    catch { persistent=false; }
    const message = persistent ? '1200 × 1500 PNG. Saved in this browser.' : 'Storage unavailable. Download before leaving.';
    if (el('status').textContent!==message) el('status').textContent=message;
  }
  function change(fields, group='') {
    const next = {...state,...fields};
    if (JSON.stringify(next) === JSON.stringify(state)) return;
    if (!group || grouping !== group) undo.push(state);
    if (undo.length > 60) undo.shift();
    redo.length=0;
    grouping=group;
    state=next;
    render();
  }
  function historyStep(from,to) {
    if (!from.length) return;
    to.push(state);
    state=from.pop();
    grouping='';
    render();
  }
  paletteButtons.forEach((btn,n) => {
    btn.style.setProperty('--sample','linear-gradient(125deg,'+palettes[n].slice(0,4).join(',')+')');
    btn.onclick=() => change({palette:n});
  });
  for (const key of ['title','line',...numeric]) {
    const control=el(key);
    control.oninput=() => change({[key]:numeric.includes(key) ? control.valueAsNumber : control.value},key);
    control.onchange=control.onblur=() => { grouping=''; };
  }
  el('scene').onchange=event => {
    const scene=event.target.selectedIndex;
    const prior=state.scene===1 ? 67 : 31;
    change({scene,position:state.position===prior ? (scene===1 ? 67 : 31) : state.position});
  };
  el('undo').onclick=() => historyStep(undo,redo);
  el('redo').onclick=() => historyStep(redo,undo);
  el('reset').onclick=() => change(original);
  el('shuffle').onclick=() => {
    const random = n => Math.floor(Math.random()*n);
    change({scene:(state.scene+1+random(2))%3,palette:(state.palette+1+random(palettes.length-1))%palettes.length,
      position:18+random(65),height:12+random(72),sun:8+random(14),horizon:50+random(21),wave:random(101)});
  };
  const clamp = (k,value) => Math.max(+el(k).min,Math.min(+el(k).max,Math.round(value)));
  let drag=null;
  handle.addEventListener('pointerdown',event => {
    if (drag || event.button!==0) return;
    const {x,y}=sunLocation();
    const box=canvas.getBoundingClientRect();
    drag={id:event.pointerId,x,y,clientX:event.clientX,clientY:event.clientY,box};
    handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener('pointermove',event => {
    if (drag?.id!==event.pointerId) return;
    const x=drag.x + (event.clientX-drag.clientX)*1200/drag.box.width;
    const y=drag.y + (event.clientY-drag.clientY)*1500/drag.box.height;
    const {top,bottom}=sunLocation();
    change({position:clamp('position',x/12),height:clamp('height',(bottom-y)*100/(bottom-top))},'drag');
  });
  function release(event) {
    if (drag?.id!==event.pointerId) return;
    grouping='';
    drag=null;
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) handle.addEventListener(type,release);
  handle.addEventListener('keydown',event => {
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[event.key];
    if (!delta || drag) return;
    event.preventDefault();
    const step=event.shiftKey ? 5 : 1;
    change({position:clamp('position',state.position+delta[0]*step),
      height:clamp('height',state.height+delta[1]*step)},'arrow');
  });
  handle.onkeyup=handle.onblur=() => { grouping=''; };
  el('download').onclick=() => {
    canvas.toBlob(blob => {
      if (!blob) { el('status').textContent='Export failed. Try a different browser.'; return; }
      const link=document.createElement('a');
      link.href=URL.createObjectURL(blob);
      link.download='coast-studio.png';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href),30000);
      el('status').textContent='PNG ready (1200 × 1500)';
    },'image/png');
  };
  render();
  document.fonts.ready.then(illustration);
})();
