const strata = ['Worktree', 'Brief', 'Done checks', 'Thread'];
const meanings = [
  'A separate working copy of the repository.',
  'The job to do, and where it ends.',
  'The agreed tests for calling the job done.',
  'A conversation reserved for this lane.'
];

export const art = {
  lanes: `<section class="cy-section" data-instrument="lanes" aria-label="Lane cross-section">
    <div class="lane-film" aria-hidden="true"></div>
    <div class="cy-readout"><div class="cy-caption" aria-live="polite" aria-atomic="true">
      <b data-stratum>Worktree</b><span data-meaning>A separate working copy of the repository.</span>
    </div>
    <label class="cy-scale"><span>Drag the scene to pull it apart</span><input type="range" min="0" max="3" step="1" value="0" aria-label="Cross-section depth" aria-valuetext="1 of 4: Worktree"></label></div>
  </section>`,
  proof: `<section class="cy-file" data-instrument="proof" data-inspecting="false" aria-label="Example evidence dossier">
    <div class="cy-window">
      <div class="cy-report fg-paper" hidden>
        <strong>Check record</strong><small>Example lane</small>
        <dl><div><dt>PR #18 merged</dt><dd>Passed</dd></div>
        <div><dt>Unit tests (12/12)</dt><dd>Passed</dd></div>
        <div><dt>Staging smoke test</dt><dd>Unverified</dd></div></dl>
      </div>
      <button type="button" class="cy-glass" data-prism aria-label="Hold to inspect the example report"><span class="cy-lens"><b>Hold to inspect</b></span></button>
    </div>
    <footer class="cy-binding"><span aria-live="polite" data-status>Or keep the record open</span><button type="button" class="fg-button fg-button--quiet" data-pin aria-pressed="false" aria-label="Pin report">Pin report</button></footer>
  </section>`
};

const mounts = new WeakMap();
export function mount(root) {
  if (mounts.has(root)) return mounts.get(root);
  const controller = new AbortController();
  const on = (node, type, handler) => node.addEventListener(type, handler, {signal: controller.signal});
  // The caption wraps at different widths. Keep the instruments one group gap
  // above it without basing their position on the length of its English copy.
  const captions = new ResizeObserver(entries => {
    for (const {target, borderBoxSize} of entries) {
      target.closest('.fg-chapter').style.setProperty('--cy-cap-height', borderBoxSize[0].blockSize + 'px');
    }
  });
  const find = (id, selector) => (root.id === id ? root : root.querySelector('#' + id))?.querySelector(selector);
  const lane = find('lanes', '.cy-section');
  if (lane) {
    captions.observe(lane.closest('.fg-state').querySelector('.fg-cap'));
    const dial = lane.querySelector('input');
    const draw = () => {
      const i = dial.valueAsNumber;
      lane.closest('.fg-chapter').style.setProperty('--depth', i);
      lane.querySelector('[data-stratum]').textContent = strata[i];
      lane.querySelector('[data-meaning]').textContent = i === 1 && root.dataset.goal?.trim() ? root.dataset.goal.trim() : meanings[i];
      dial.setAttribute('aria-valuetext', `${i + 1} of 4: ${strata[i]}`);
    };
    on(root, 'briefchange', draw);
    on(dial, 'input', draw);
    const film = lane.querySelector('.lane-film');
    let drag = null;
    on(film, 'pointerdown', e => {
      if (!e.isPrimary || e.button !== 0) return;
      drag = {x:e.clientX, value:dial.valueAsNumber, id:e.pointerId};
      film.setPointerCapture(e.pointerId);
    });
    on(film, 'pointermove', e => {
      if (drag?.id !== e.pointerId) return;
      const value = drag.value + (e.clientX - drag.x) / (film.clientWidth * .16);
      dial.value = String(Math.round(value));
      draw();
      lane.closest('.fg-chapter').style.setProperty('--depth', Math.min(3,Math.max(0,value)));
    });
    on(film, 'lostpointercapture', () => {drag = null; draw();});
    draw();
  }
  const file = find('proof', '.cy-file');
  if (file) {
    captions.observe(file.closest('.fg-state').querySelector('.fg-cap'));
    const prism = file.querySelector('[data-prism]');
    const pin = file.querySelector('[data-pin]');
    let pointer = null, keyHeld = false, pinned = false;
    const report = file.querySelector('.cy-report'), status = file.querySelector('[data-status]');
    // Write only what changed: rewriting the pin's text while a tap is on it
    // (the prism blurs as the pin takes focus) makes WebKit drop the tap's click.
    const set = (node, key, value) => { if (node[key] !== value) node[key] = value; };
    const attr = (node, name, value) => { if (node.getAttribute(name) !== value) node.setAttribute(name, value); };
    const paint = () => {
      const open = pinned || pointer !== null || keyHeld;
      set(file.dataset, 'inspecting', String(open));
      set(report, 'hidden', !open);
      set(status, 'textContent', pinned ? 'Report pinned' : open ? 'Release to close' : 'Or keep the record open');
      const label = pinned ? 'Unpin report' : 'Pin report';
      attr(pin, 'aria-pressed', String(pinned));
      set(pin, 'textContent', label);
      attr(pin, 'aria-label', label);
    };
    const clear = () => { pointer = null; keyHeld = false; paint(); };
    on(prism, 'pointerdown', e => {
      if (!e.isPrimary || e.button !== 0) return;
      pointer = e.pointerId;
      prism.setPointerCapture(pointer);
      paint();
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      on(prism, type, e => { if (e.pointerId === pointer) clear(); });
    }
    for (const type of ['keydown', 'keyup']) {
      on(prism, type, e => {
        if (e.key !== ' ' && e.key !== 'Enter') return;
        e.preventDefault();
        keyHeld = type === 'keydown';
        paint();
      });
    }
    on(prism, 'blur', clear);
    on(window, 'blur', clear);
    on(pin, 'click', () => { pinned = !pinned; paint(); });
    paint();
  }
  const cleanup = () => {
    if (controller.signal.aborted) return;
    captions.disconnect();
    controller.abort();
    mounts.delete(root);
  };
  mounts.set(root, cleanup);
  return cleanup;
}
