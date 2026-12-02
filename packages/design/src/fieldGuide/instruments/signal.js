import {frame} from './stage.js';
const defaultGoal = 'Investigate the flaky login test.';
const stations = ['Discord', 'Telegram', 'Slack'];
const notes = {
  outcome: ['Outcome', 'The failure is the symptom. The outcome is a fix someone can review.'],
  context: ['Constraint', 'Trace the failure inside the implementation. Existing callers must not need to change.'],
  proof: ['Proof', 'Name the test that ran and what it showed. Call out anything still unverified.']
};

export const art = {
  example: `<form class="cti cti-brief fg-paper" data-instrument="example">
    <label class="cti-heading fg-label">What should change?
      <input id="cti-goal" name="goal" required maxlength="80" value="${defaultGoal}" autocomplete="off">
    </label>
    <div class="cti-tear"><small class="fg-label">Fixed constraint</small>Keep the public API unchanged.</div>
    <div class="cti-actions"><button class="cti-seal fg-button" type="submit">Seal brief</button><a class="scene-link" href="#channels" hidden data-scene-cut="fold">Route this brief</a></div>
    <output class="cti-receipt" aria-live="polite"></output>
  </form>`,
  principles: `<section class="cti cti-folio" data-instrument="principles" aria-label="Annotated request">
    <p class="cti-sentence"><button type="button" data-note="outcome" aria-pressed="true">Fix the flaky login test,</button> <button type="button" data-note="context" aria-pressed="false">keep the API intact,</button> <button type="button" data-note="proof" aria-pressed="false">and show the test results.</button></p>
    <aside class="cti-margin" data-note="outcome" aria-live="polite" aria-atomic="true"><small class="fg-label">${notes.outcome[0]}</small><span>${notes.outcome[1]}</span></aside>
  </section>`,
  channels: `<section class="cti cti-radio" data-instrument="channels">
    <fieldset class="cti-room-picker">
      <legend class="fg-label">Example room</legend>
      <div class="cti-stations">${stations.map((s, i) => `<label class="fg-key" data-app="${s}"><input type="radio" name="cti-station" value="${s}" ${i ? '' : 'checked'}>${s}</label>`).join('')}</div>
    </fieldset>
    <div class="cti-hub"><output aria-live="polite" aria-atomic="true"><span class="fg-label"></span><q></q></output></div>
    <a class="scene-link" href="#lanes" data-scene-cut="gate">Open the lane</a>
  </section>`,
};

const mounts = new WeakMap();
export function mount(root) {
  mounts.get(root)?.();
  const controller = new AbortController();
  const {signal} = controller;
  root.querySelectorAll('[data-instrument="example"]').forEach(form => {
    const field = form.elements.goal;
    const receipt = form.querySelector('output');
    const link = form.querySelector('.scene-link');
    field.addEventListener('input', () => {
      field.setCustomValidity('');
      delete form.dataset.sealed;
      link.hidden = true;
      receipt.textContent = '';
      frame(form, 0);
    }, {signal});
    form.addEventListener('submit', event => {
      event.preventDefault();
      const goal = field.value.trim();
      if (!goal) {
        field.setCustomValidity('Write a goal before sealing the brief.');
        field.reportValidity();
        return;
      }
      root.dataset.goal = goal;
      form.dataset.sealed = '';
      frame(form, 1);
      link.hidden = false;
      const detail = document.createElement('span');
      detail.className = 'fg-sr';
      detail.textContent = `: ${goal}`;
      receipt.replaceChildren('Sealed goal', detail);
      root.dispatchEvent(new Event('briefchange'));
    }, {signal});
  });
  root.querySelectorAll('[data-instrument="principles"]').forEach(folio => {
    const marks = [...folio.querySelectorAll('button[data-note]')];
    const aside = folio.querySelector('aside');
    marks.forEach((mark, i) => mark.addEventListener('click', () => {
      marks.forEach(other => other.setAttribute('aria-pressed', String(other === mark)));
      const key = mark.dataset.note;
      frame(folio, i / 2);
      aside.dataset.note = key;
      aside.querySelector('small').textContent = notes[key][0];
      aside.querySelector('span').textContent = notes[key][1];
    }, {signal}));
  });
  root.querySelectorAll('[data-instrument="channels"]').forEach(dial => {
    function tune() {
      const station = dial.querySelector('input:checked').value;
      frame(dial, stations.indexOf(station) / (stations.length - 1));
      dial.dataset.app = station;
      dial.querySelector('output span').textContent = `From #cataly on ${station}, via your hub to the lead`;
      dial.querySelector('q').textContent = root.dataset.goal || defaultGoal;
    }
    dial.addEventListener('change', tune, {signal});
    root.addEventListener('briefchange', tune, {signal});
    tune();
  });
  const stop = () => {
    controller.abort();
    if (mounts.get(root) === stop) mounts.delete(root);
  };
  mounts.set(root, stop);
  return stop;
}
