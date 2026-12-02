const pixelPatterns={"&":["001110000","011011000","011011000","001110000","001100000","011110010","110011110","110001100","110011110","011110011"],"@":["001111100","011000110","110111011","110101011","110101011","110111111","110000000","011000000","001111110","000000000"],"#":["000110110","000110110","011111111","011111111","001101100","001101100","111111110","111111110","011011000","011011000"],"%":["011000011","110100110","110101100","011011000","000110000","001100000","011001100","110010110","100010110","000001100"],"!":["000111000","000111000","000111000","000111000","000111000","000111000","000010000","000000000","000111000","000111000"],"?":["001111100","011000110","110000011","000000011","000000110","000011100","000110000","000000000","000110000","000110000"],"+":["000110000","000110000","000110000","111111110","111111110","000110000","000110000","000110000","000000000","000000000"],"*":["000110000","010110100","011111100","001111000","111111110","001111000","011111100","010110100","000110000","000000000"],"$":["000110000","001111110","011110000","110110000","011111000","000111100","000110110","111111100","000110000","000110000"],"→":["000000000","000011000","000001100","000000110","111111111","111111111","000000110","000001100","000011000","000000000"],"⚠":["000010000","000111000","000101000","001101100","001101100","011101110","010000010","110010011","100000001","111111111"],"×":["110000011","111000111","011101110","001111100","000111000","000111000","001111100","011101110","111000111","110000011"]};
function pixelSymbol(symbol){const rows=pixelPatterns[symbol];let d='';rows.forEach((row,y)=>{[...row].forEach((v,x)=>{if(v==='1')d+=`M${x} ${y}h1v1h-1z`})});return `<svg viewBox="0 0 9 10" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true"><path d="${d}" fill="#143dff"/></svg>`}

const container=document.querySelector('#objects');
const symbols=['&','@','#','%','!','?','+','*','$','→','⚠','×'];
let seed=27;function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const objects=[];
for(let i=0;i<68;i++){const node=document.createElement('span');node.className='object';node.innerHTML=pixelSymbol(symbols[i%symbols.length]);container.append(node);objects.push({node,baseSize:30+random()*25})}
const hero = document.querySelector('#hero');
const detectionRadius = 100;
const minimumGap = 6;
const maximumPull = 32;
const position = (object) => {
  const x = object.homeX + object.offsetX - object.size / 2;
  const y = object.homeY + object.offsetY - object.size / 2;
  object.node.style.transform = `translate(${x}px, ${y}px) scale(${object.scale})`;
};

const anchor = document.querySelector('#anchor');
const button = document.querySelector('#magnet');
let slots = new Map();

function arrangeCluster() {
  const active = objects.filter(object => !object.node.hidden);
  const available = [];
  const step = Math.ceil(Math.max(...active.map(object => object.size), 0) / 2) + minimumGap;
  const columns = Math.max(1, Math.floor((hero.clientWidth / 2 - 22) / step));
  const rows = Math.ceil(active.length / (2 * columns + 1)) + 5;
  const halfWidth = button.offsetWidth / 2 + step / 2 + 14;
  const halfHeight = button.offsetHeight / 2 + step / 2 + 14;
  for (let row = -rows; row <= rows; row++) {
    for (let column = -columns; column <= columns; column++) {
      const x = column * step;
      const y = row * step;
      if (Math.abs(x) >= halfWidth || Math.abs(y) >= halfHeight) available.push({ x, y });
    }
  }
  available.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
  const centerX = anchor.offsetLeft;
  const centerY = anchor.offsetTop;
  slots = new Map();
  for (const slot of available.slice(0, active.length)) {
    let nearest = 0;
    let distance = Infinity;
    active.forEach((object, index) => {
      const candidate = Math.hypot(object.homeX - centerX - slot.x, object.homeY - centerY - slot.y);
      if (candidate < distance) {
        nearest = index;
        distance = candidate;
      }
    });
    slots.set(active.splice(nearest, 1)[0], slot);
  }
}

function trackButton() {
  if (!pointer) return null;
  const rect = anchor.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  if (pointer.x < rect.left || pointer.x > rect.right ||
      pointer.y < rect.top || pointer.y > rect.bottom) return null;
  return {
    x: (pointer.x - centerX) / rect.width * 20,
    y: (pointer.y - centerY) / rect.height * 20,
    centerX,
    centerY,
  };
}

let neighbors = [];
let pointer = null;
let frame = 0;
let lastTime = 0;

function layout() {
  const w = hero.clientWidth;
  const h = hero.clientHeight;
  const largest = Math.max(...objects.map(object => object.baseSize));
  const scale = Math.max(0, Math.min(1, (w - 28) / 600, (h - 120) / 540));
  let step = Math.ceil(largest * scale) + 8;
  let positions;
  do {
    positions = [];
    seed = 781;
    for (let y = 96 + step / 2; y < h - 40; y += step) {
      for (let x = step / 2 + 12; x < w - step / 2 - 12; x += step) {
        positions.push({ x, y, rank: random() });
      }
    }
    if (positions.length >= objects.length || step === 8) break;
    step--;
  } while (true);

  const score = p => (p.x > w * .18 && p.x < w * .82 &&
    p.y > h * .24 && p.y < h * .73 ? 2 : 0) + p.rank;
  positions.sort((a, b) => score(a) - score(b));
  const fit = Math.min(scale, (step - 8) / largest);
  objects.forEach((object, index) => {
    const home = positions[index];
    object.node.hidden = !home;
    object.size = home ? object.baseSize * fit : 0;
    object.node.style.width = object.node.style.height = object.size + 'px';
    if (!home) return;
    object.homeX = home.x;
    object.homeY = home.y;
    object.node.dataset.homeX = home.x;
    object.node.dataset.homeY = home.y;
    object.offsetX = object.offsetY = 0;
    object.scale = 1;
    position(object);
  });

  neighbors = [];
  objects.forEach((a, index) => {
    if (a.node.hidden) return;
    for (const b of objects.slice(index + 1)) {
      if (b.node.hidden) continue;
      const dx = b.homeX - a.homeX;
      const dy = b.homeY - a.homeY;
      const axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      const distance = axis === 'x' ? dx : dy;
      const budget = Math.abs(distance) - (a.size + b.size) / 2 - minimumGap;
      if (budget < maximumPull * 2) {
        neighbors.push({ first: distance > 0 ? a : b, second: distance > 0 ? b : a, axis, budget });
      }
    }
  });
  arrangeCluster();
  schedule();
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(animate);
}

function animate(time) {
  frame = 0;
  const blend = 1 - Math.exp(-(lastTime ? time - lastTime : 16) / 85);
  const bounds = pointer && container.getBoundingClientRect();
  const mouseX = pointer && pointer.x - bounds.left;
  const mouseY = pointer && pointer.y - bounds.top;
  const pullButton = trackButton();
  hero.classList.toggle('is-gathering', Boolean(pullButton));
  button.style.transform = pullButton ? `translate(${pullButton.x}px, ${pullButton.y}px)` : '';
  for (const object of objects) {
    const slot = pullButton && slots.get(object);
    if (slot) {
      object.target = {
        x: pullButton.centerX - bounds.left + pullButton.x + slot.x - object.homeX,
        y: pullButton.centerY - bounds.top + pullButton.y + slot.y - object.homeY,
      };
      continue;
    }
    const dx = pointer ? mouseX - object.homeX : 0;
    const dy = pointer ? mouseY - object.homeY : 0;
    const distance = Math.hypot(dx, dy);
    const pull = Math.max(0, 1 - distance / detectionRadius) * maximumPull;
    const ratio = distance ? Math.min(1, pull / distance) : 0;
    object.target = { x: dx * ratio, y: dy * ratio };
  }

  // Limit inward motion along a separating axis. Interpolation preserves that gap.
  for (const { first, second, axis, budget } of pullButton ? [] : neighbors) {
    const forward = Math.max(0, first.target[axis]);
    const backward = Math.max(0, -second.target[axis]);
    if (forward + backward <= budget) continue;
    const ratio = budget / (forward + backward);
    if (forward) {
      first.target.x *= ratio;
      first.target.y *= ratio;
    }
    if (backward) {
      second.target.x *= ratio;
      second.target.y *= ratio;
    }
  }

  let moving = false;
  const targetScale = pullButton ? .5 : 1;
  for (const object of objects) {
    if (object.node.hidden) continue;
    const dx = object.target.x - object.offsetX;
    const dy = object.target.y - object.offsetY;
    if (Math.hypot(dx, dy) > .03 || Math.abs(targetScale - object.scale) > .001) moving = true;
    object.scale += (targetScale - object.scale) * blend;
    object.offsetX += dx * blend;
    object.offsetY += dy * blend;
    position(object);
  }
  if (moving) {
    lastTime = time;
    schedule();
  } else {
    lastTime = 0;
    for (const object of objects) {
      if (object.node.hidden) continue;
      object.offsetX = object.target.x;
      object.offsetY = object.target.y;
      object.scale = targetScale;
      position(object);
    }
  }
}

function clearPointer() {
  pointer = null;
  schedule();
}

hero.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || dialog.open) return;
  pointer = { x: event.clientX, y: event.clientY };
  schedule();
});
hero.addEventListener('pointerleave', clearPointer);
window.addEventListener('blur', clearPointer);
window.addEventListener('scroll', clearPointer, { passive: true });
window.addEventListener('resize', layout);

const dialog = document.querySelector('#about-dialog');
document.querySelector('#about').onclick = () => {
  clearPointer();
  dialog.showModal();
};
document.querySelector('#close').onclick = () => dialog.close();
document.querySelector('#reset').onclick = () => {
  clearPointer();
  layout();
};
layout();
