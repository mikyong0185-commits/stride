(() => {
 const reduce=matchMedia('(prefers-reduced-motion:reduce)'),fine=matchMedia('(hover:hover) and (pointer:fine)');
 const items=[...document.querySelectorAll('.shoe-lineup figure')].map((figure,i)=>({figure,img:figure.querySelector('img'),i,x:0,y:0,vx:0,vy:0,rect:figure.getBoundingClientRect()}));
 let pointer=null,frame=0,previous=0;
 const measure=()=>items.forEach(item=>item.rect=item.figure.getBoundingClientRect());
 document.addEventListener('pointermove',e=>{if(fine.matches&&e.pointerType!=='touch'&&!e.target.closest('header,aside'))pointer={x:e.clientX,y:e.clientY};else pointer=null;},{passive:true});
 const leave=()=>{pointer=null;};document.documentElement.addEventListener('pointerleave',leave);window.addEventListener('blur',leave);document.getElementById('menu').addEventListener('click',leave);
 function draw(now){frame=0;if(reduce.matches||document.hidden)return;const dt=Math.min((now-(previous||now))/1000,.032);previous=now;
 items.forEach(o=>{const r=o.rect,cx=r.left+r.width/2,cy=r.top+r.height/2;let tx=0,ty=0;
 if(pointer){const dx=pointer.x-cx,dy=pointer.y-cy,d=Math.hypot(dx,dy),reach=Math.max(200,r.width*.95),force=Math.max(0,1-d/reach);tx=-dx/Math.max(d,70)*10*force;ty=-dy/Math.max(d,70)*8*force;}
 o.vx+=((tx-o.x)*100-o.vx*11)*dt;o.vy+=((ty-o.y)*100-o.vy*11)*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;
 const t=now/1000,phase=o.i*2.1;const floatY=Math.sin(t*(1.04-o.i*.08)+phase)*5,floatX=Math.sin(t*.48+phase)*1.5;
 o.img.style.translate=`${(o.x+floatX).toFixed(3)}px ${(o.y+floatY).toFixed(3)}px`;
 });frame=requestAnimationFrame(draw);}
 function start(){if(frame)cancelAnimationFrame(frame);frame=0;previous=0;if(reduce.matches){items.forEach(o=>o.img.style.removeProperty('translate'));return;}measure();if(!document.hidden)frame=requestAnimationFrame(draw);}
 window.addEventListener('resize',measure);window.addEventListener('scroll',measure,{passive:true});new ResizeObserver(measure).observe(document.querySelector('.shoe-lineup'));reduce.addEventListener('change',start);document.addEventListener('visibilitychange',start);start();
})();


(() => {
  const hover = matchMedia('(hover: hover) and (pointer: fine)');
  for (const image of document.querySelectorAll('.shoe-lineup img[data-cursor-label]')) {
    const label = document.createElement('span');
    label.className = 'shoe-cursor-label';
    label.dataset.color = image.dataset.cursorColor;
    label.textContent = image.dataset.cursorLabel;
    label.setAttribute('aria-hidden', 'true');
    document.body.append(label);

    const hide = () => label.classList.remove('is-visible');
    const follow = event => {
      if (!hover.matches || event.pointerType !== 'mouse') return;
      const width = label.offsetWidth;
      const height = label.offsetHeight;
      const x = Math.max(8, Math.min(event.clientX + 14, window.innerWidth - width - 8));
      const y = event.clientY - height - 14;
      label.style.left = x + 'px';
      label.style.top = (y >= 8 ? y : event.clientY + 20) + 'px';
      label.classList.add('is-visible');
    };

    image.addEventListener('pointerenter', follow);
    image.addEventListener('pointermove', follow);
    image.addEventListener('pointerleave', hide);
    image.addEventListener('pointercancel', hide);
    window.addEventListener('blur', hide);
    hover.addEventListener('change', hide);
  }
})();

(() => {
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const cursor = document.createElement('div');
  cursor.className = 'site-cursor';
  cursor.setAttribute('aria-hidden', 'true');
  const dots = Array.from({ length: 6 }, (_, index) => {
    const dot = document.createElement('span');
    dot.style.setProperty('--dot-size', 14 - index * 2 + 'px');
    dot.style.setProperty('--dot-opacity', 1 - index * .16);
    cursor.append(dot);
    return dot;
  });
  document.body.append(cursor);

  let point;
  let area;
  let samples = [];
  let frame = 0;
  const delay = 30;
  const trailLength = delay * (dots.length - 1);

  function place(dot, position) {
    dot.style.transform = `translate(${position.x}px, ${position.y}px) translate(-50%, -50%)`;
  }

  function stopTrail() {
    cancelAnimationFrame(frame);
    frame = 0;
    samples = [];
  }

  function hide() {
    stopTrail();
    point = area = null;
    cursor.classList.remove('is-visible', 'is-trail');
    root.classList.remove('has-custom-cursor');
  }

  function draw(now) {
    frame = 0;
    const cutoff = now - trailLength;
    while (samples.length > 1 && samples[1].time <= cutoff) samples.shift();
    for (let i = 1; i < dots.length; i++) {
      const time = now - i * delay;
      const next = samples.findIndex(sample => sample.time >= time);
      const a = samples[Math.max(0, next - 1)];
      const b = samples[next];
      const progress = a && b && b.time > a.time ? (time - a.time) / (b.time - a.time) : 0;
      place(dots[i], next < 0 ? point : {
        x: a.x + (b.x - a.x) * progress,
        y: a.y + (b.y - a.y) * progress,
      });
    }
    if (now - point.time < trailLength) frame = requestAnimationFrame(draw);
  }

  document.addEventListener('pointermove', event => {
    if (!fine.matches || event.pointerType !== 'mouse') {
      hide();
      return;
    }
    const region = event.target.closest('header, footer, #hero') || document.body;
    const trail = region.id !== 'hero' && !reduced.matches;
    const next = { x: event.clientX, y: event.clientY, time: performance.now() };
    if (area !== region) {
      stopTrail();
      dots.slice(1).forEach(dot => place(dot, next));
    }
    point = next;
    area = region;
    place(dots[0], point);
    cursor.classList.toggle('is-trail', region.id !== 'hero');
    cursor.classList.add('is-visible');
    root.classList.add('has-custom-cursor');
    if (trail) {
      samples.push(point);
      if (!frame) frame = requestAnimationFrame(draw);
    }
  }, { passive: true });

  root.addEventListener('pointerleave', hide);
  document.addEventListener('pointercancel', hide);
  document.addEventListener('keydown', hide);
  window.addEventListener('blur', hide);
  fine.addEventListener('change', hide);
  reduced.addEventListener('change', hide);
})();

(() => {
  const demo = document.querySelector('#hero');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const layer = document.createElement('div');
  layer.className = 'demo-cursor';
  layer.hidden = true;
  layer.setAttribute('aria-hidden', 'true');
  const dots = Array.from({ length: 7 }, (_, index) => {
    const node = document.createElement('span');
    node.className = 'demo-cursor-dot';
    node.style.setProperty('--size', (16 - index * 1.8) + 'px');
    node.style.setProperty('--alpha', index === 0 ? 1 : .45 - index * .06);
    layer.prepend(node);
    return { node, x: 0, y: 0 };
  });
  document.body.append(layer);

  let pointer;
  let frame = 0;
  let lastTime = 0;
  function paint(dot) {
    dot.node.style.transform = `translate3d(${dot.x}px, ${dot.y}px, 0) translate(-50%, -50%)`;
  }

  function hide() {
    pointer = undefined;
    cancelAnimationFrame(frame);
    frame = lastTime = 0;
    layer.hidden = true;
    demo.classList.remove('has-demo-cursor');
  }

  function trace(time) {
    frame = 0;
    if (!pointer || reducedMotion.matches) return;
    const elapsed = lastTime ? time - lastTime : 16;
    const blend = 1 - Math.exp(-elapsed / 34);
    let moving = false;
    for (let index = 1; index < dots.length; index++) {
      const dot = dots[index];
      const previous = dots[index - 1];
      dot.x += (previous.x - dot.x) * blend;
      dot.y += (previous.y - dot.y) * blend;
      paint(dot);
      moving ||= Math.hypot(pointer.x - dot.x, pointer.y - dot.y) > .1;
    }
    lastTime = moving ? time : 0;
    if (moving) frame = requestAnimationFrame(trace);
  }

  demo.addEventListener('pointermove', event => {
    if (!mouse.matches || event.pointerType !== 'mouse') {
      hide();
      return;
    }
    const point = { x: event.clientX, y: event.clientY };
    if (!pointer) {
      for (const dot of dots) {
        Object.assign(dot, point);
        paint(dot);
        dot.node.hidden = reducedMotion.matches && dot !== dots[0];
      }
      layer.style.setProperty('--cursor-color', getComputedStyle(demo).getPropertyValue('--demo-cursor-color'));
      layer.hidden = false;
      demo.classList.add('has-demo-cursor');
    }
    pointer = point;
    Object.assign(dots[0], point);
    paint(dots[0]);
    if (!frame && !reducedMotion.matches) frame = requestAnimationFrame(trace);
  }, { passive: true });

  demo.addEventListener('pointerleave', hide);
  document.documentElement.addEventListener('pointerleave', hide);
  window.addEventListener('blur', hide);
  window.addEventListener('scroll', hide, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) hide(); });
  document.addEventListener('keydown', event => { if (event.key === 'Tab') hide(); });
  mouse.addEventListener('change', hide);
  reducedMotion.addEventListener('change', hide);
})();

(() => {
  const copy = document.querySelector('.right-copy');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%&*+-?';
  const segments = [];
  let length = 0;
  let frame = 0;

  for (const line of copy.querySelectorAll('.eyebrow, p')) {
    for (const text of [...line.childNodes]) {
      if (text.nodeType !== Node.TEXT_NODE || !text.textContent.trim()) continue;
      const wrapper = document.createElement('span');
      wrapper.className = 'scramble-line';
      const visual = document.createElement('span');
      visual.className = 'scramble-visual';
      visual.setAttribute('aria-hidden', 'true');
      wrapper.style.setProperty('--scramble-text-color', getComputedStyle(line).color);
      const original = text.textContent;
      text.replaceWith(wrapper);
      wrapper.append(text, visual);
      segments.push({ visual, original, start: length });
      length += original.replace(/\s/g, '').length;
    }
  }

  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    copy.classList.remove('is-scrambling');
  }

  function start() {
    reset();
    if (reducedMotion.matches) return;
    copy.classList.add('is-scrambling');
    const started = performance.now();
    let previousTick = -1;
    function draw(now) {
      const elapsed = now - started;
      if (elapsed >= 850) {
        reset();
        return;
      }
      const tick = Math.floor(elapsed / 40);
      if (tick !== previousTick) {
        previousTick = tick;
        const restored = Math.floor(Math.max(0, elapsed - 120) / 730 * length);
        for (const { visual, original, start } of segments) {
          let position = start;
          visual.textContent = original.replace(/\S/g, letter => {
            if (position++ < restored) return letter;
            const alphabet = characters.replace(letter, '');
            return alphabet[Math.floor(Math.random() * alphabet.length)];
          });
        }
      }
      frame = requestAnimationFrame(draw);
    }
    draw(started);
  }

  copy.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') start();
  });
  copy.addEventListener('focus', () => {
    if (copy.matches(':focus-visible')) start();
  });
  reducedMotion.addEventListener('change', reset);
})();
