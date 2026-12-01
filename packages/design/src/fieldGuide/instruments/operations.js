import {frame} from './stage.js';
const cues = [
  ['09:00', 'Watch set', 'The repository watch takes its first snapshot.'],
  ['09:05', 'No change', 'The pull request is unchanged. Nothing is posted.'],
  ['09:10', 'Merged', 'The next snapshot shows the pull request has merged.'],
  ['09:15', 'Posted', 'A merge notice is now in #cataly-ops.']
];

export const art = {
  // Each stop selects a moment on the same recording.
  ops: `<section class="ci ci-tape op-panel" data-instrument="ops" aria-label="Example repository watch">
    <div class="ci-spool"><svg class="ci-dial" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18"/><path d="M20 20H9"/><path class="ci-minute" d="M20 5V20"/></svg><b class="ci-time">09:00</b></div>
    <div class="ci-stops">${cues.map(([t, name], i) => `<button type="button" data-cue="${i}"><small>${t}</small>${name}</button>`).join('')}</div>
    <button class="ci-play fg-button" type="button" aria-pressed="false">Play recording</button>
    <output class="ci-detail" aria-live="polite">${cues[0][2]}</output>
  </section>`,
  // Select two sockets to route a lane; the route can wait for its machine.
  workers: `<section class="ci ci-bay" data-instrument="workers" aria-label="Example worker patch bay">
    <div class="ci-wiring">
      <button type="button" class="fg-key" data-action="select-output" aria-pressed="false">Lane out</button>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 50 H33 Q47 50 47 36 V32 Q47 25 59 25 H100"/><path d="M0 50 H33 Q47 50 47 64 V68 Q47 75 59 75 H100"/></svg>
      <button type="button" class="fg-key" data-action="connect-local" aria-disabled="true">Local</button>
      <button type="button" class="fg-key" data-action="connect-remote" aria-disabled="true">Remote</button>
    </div>
    <button type="button" class="ci-switch fg-button fg-button--quiet" data-action="restore">Restore remote</button>
    <output class="ci-route" aria-live="polite">Remote offline. Select Lane out, then an input.</output>
  </section>`
};



function timeline(el, on) {
  const buttons = [...el.querySelectorAll('[data-cue]')];
  const play = el.querySelector('.ci-play');
  let index = 0, timer;
  function show(n) {
    index = n;
    frame(el, n / (cues.length - 1));
    const [time,,detail] = cues[n];
    el.querySelector('.ci-time').textContent = time;
    el.querySelector('.ci-minute').setAttribute('transform', `rotate(${n * 30} 20 20)`);
    el.querySelector('.ci-detail').textContent = detail;
    buttons.forEach((b,i) => b.setAttribute('aria-pressed', String(i === n)));
  }
  function stop() {
    clearInterval(timer); timer = undefined;
    play.textContent = 'Play recording'; play.setAttribute('aria-pressed','false');
  }
  buttons.forEach((b,i) => on(b, 'click', () => { stop(); show(i); }));
  on(play, 'click', () => {
    if (timer) { stop(); return; }
    if (index === cues.length - 1) show(0);
    play.textContent = 'Pause recording'; play.setAttribute('aria-pressed','true');
    timer = setInterval(() => { show(index+1); if(index===cues.length-1) stop(); }, 1400);
  });
  const observer = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) stop(); });
  observer.observe(el);
  show(0);
  return () => { observer.disconnect(); stop(); };
}

function patch(el, on) {
  const lane = el.querySelector('[data-action="select-output"]');
  const inputs = [...el.querySelectorAll('[data-action^="connect-"]')];
  const power = el.querySelector('.ci-switch');
  const output = el.querySelector('.ci-route');
  let armed = false, online = false, started = false, resumed = false;
  let target = '', session = 0;

  function draw() {
    frame(el, target === 'remote' ? (online ? 1 : .64) : target === 'local' ? .32 : armed ? .16 : 0);
    el.dataset.online = String(online);
    el.dataset.target = target;
    lane.setAttribute('aria-pressed', String(armed));
    inputs.forEach((button, i) => {
      button.setAttribute('aria-disabled', String(!armed));
      const wire = el.querySelectorAll('path')[i];
      wire.classList.toggle('ci-patched', button.dataset.action === `connect-${target}`);
    });
    power.dataset.action = online ? 'disconnect' : 'restore';
    power.textContent = online ? 'Disconnect remote' : 'Restore remote';
    const link = online ? 'Remote online.' : 'Remote offline.';
    let state = 'Select Lane out, then an input.';
    if (target === 'remote' && !online) {
      state = started ? `Session ${session} paused; waiting for remote.` : 'Lane waiting; no session started.';
    } else if (target) {
      state = `Session ${session} ${resumed ? 'resumed' : 'running'} on ${target}.`;
    }
    output.textContent = `${link} ${state}${armed ? ' Choose an input.' : ''}`;
  }
  function connect(button) {
    if (!armed) return;
    const next = button.dataset.action.slice(8);
    if (next !== target) {
      target = next;
      resumed = false;
      started = target === 'local' || online;
      if (started) session++;
    }
    armed = false;
    draw();
  }
  // Drag a patch cable, or choose its two endpoints with taps or keys.
  let origin = null, suppressClick = false;
  on(lane, 'pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    origin = {x:e.clientX, y:e.clientY};
    suppressClick = false;
    lane.setPointerCapture(e.pointerId);
  });
  on(lane, 'pointerup', e => {
    if (!origin) return;
    const moved = Math.hypot(e.clientX-origin.x, e.clientY-origin.y) > 8;
    origin = null;
    if (!moved) return;
    suppressClick = true;
    const input = document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-action^="connect-"]');
    if (inputs.includes(input)) { armed = true; connect(input); }
  });
  on(lane, 'lostpointercapture', () => { origin = null; });
  on(lane, 'click', e => {
    if (suppressClick && e.detail !== 0) { suppressClick=false; return; }
    armed = !armed;
    draw();
  });
  inputs.forEach(button => on(button, 'click', () => connect(button)));
  on(power, 'click', () => {
    online = !online;
    if (online && target === 'remote') {
      resumed = started;
      if (!started) session++;
      started = true;
    }
    draw();
  });
  draw();
}

const mounts = new WeakMap();
export function mount(root) {
  if (mounts.has(root)) return mounts.get(root);
  const controller = new AbortController();
  const on = (node, type, handler) => node.addEventListener(type, handler, {signal: controller.signal});
  const ops = root.querySelector('[data-instrument="ops"]');
  const bay = root.querySelector('[data-instrument="workers"]');
  const stopTape = ops && timeline(ops, on);
  if (bay) patch(bay, on);
  const cleanup = () => {
    if (controller.signal.aborted) return;
    controller.abort();
    stopTape?.();
    mounts.delete(root);
  };
  mounts.set(root, cleanup);
  return cleanup;
}
