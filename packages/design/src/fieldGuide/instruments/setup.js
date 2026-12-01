import {frame} from './stage.js';

const methods = [
  ['script', 'Script', 'Install script', 'curl -fsSL https://raw.githubusercontent.com/vntrevx/Cataly/main/install.sh | sh'],
  ['npm', 'npm', 'npm', 'npm install --global cataly'],
  ['bun', 'Bun', 'Bun', 'bun add --global cataly'],
];

export const art = {
  install: `<div class="st-install ct-strip" data-instrument="get-started">
    <fieldset class="ct-methods">
      <legend class="fg-label">Install with</legend>
      <div class="ct-tabs">${methods.map(([id, label]) => `<label class="fg-key" data-method="${id}"><input type="radio" name="installer" value="${id}" ${id === 'npm' ? 'checked' : ''}>${label}</label>`).join('')}</div>
    </fieldset>
    ${methods.map(([id, , label, command]) => `<div class="st-cmd fg-surface" data-method="${id}" ${id === 'npm' ? '' : 'hidden'}><code>${command}</code><button id="st-copy-${id}" class="st-copy fg-button fg-button--quiet" type="button" data-copy="${command}" aria-label="Copy command: ${label}"><span id="st-feedback-${id}">Copy</span></button></div>`).join('')}
    <ul class="st-need" aria-label="Requirements"><li>OMP 19.1.1 or newer</li><li>A Discord, Telegram or Slack bot</li><li>Node.js 18 for npm and Bun</li></ul>
    <ul class="fg-links"><li><a href="https://github.com/vntrevx/Cataly#get-started">Read the setup guide</a></li><li><a href="https://github.com/vntrevx/Cataly/releases/latest">Latest release</a></li></ul>
  </div>`,
  fit: `<section class="ct-ticket" data-instrument="fit" data-verdict="most" aria-label="System compatibility check">
    <div class="ct-fields">
      <label class="ct-os fg-label">System<select class="fg-field" name="os"><option value="linux">Linux</option><option value="macos">macOS</option><option value="windows">Windows</option></select></label>
      <label class="ct-arch fg-label">Processor<select class="fg-field" name="arch"><option value="x86_64">x86_64</option><option value="arm64">arm64</option></select></label>
    </div>
    <output class="ct-stub" aria-live="polite" aria-atomic="true"><span class="ct-route">Linux / x86_64</span><strong class="fg-status">Most used</strong></output>
  </section>`,
};

function mountTicket(ticket, signal) {
  const os = ticket.querySelector('[name=os]');
  const arch = ticket.querySelector('[name=arch]');
  const route = ticket.querySelector('.ct-route');
  const verdict = ticket.querySelector('strong');
  function inspect() {
    frame(ticket, (os.selectedIndex * 2 + arch.selectedIndex) / 5);
    const cpu = os.value !== 'macos' ? '' : arch.value === 'arm64' ? ' (Apple Silicon)' : ' (Intel)';
    route.textContent = `${os.selectedOptions[0].text} / ${arch.value}${cpu}`;
    const state = os.value === 'windows' ? 'no' : os.value === 'linux' && arch.value === 'x86_64' ? 'most' : 'same';
    verdict.textContent = {no: 'Not supported', most: 'Most used', same: 'Same tests'}[state];
    verdict.dataset.tone = state === 'no' ? 'warn' : state === 'same' ? 'ok' : 'neutral';
    ticket.dataset.verdict = state;
  }
  ticket.addEventListener('change', inspect, {signal});
  inspect();
}

function mountStrip(strip, signal) {
  const commands = [...strip.querySelectorAll('.st-cmd')];
  function choose() {
    const method = strip.querySelector(':checked').value;
    frame(strip, commands.findIndex(block => block.dataset.method === method) / (commands.length - 1));
    commands.forEach(block => { block.hidden = block.dataset.method !== method; });
  }
  strip.addEventListener('change', choose, {signal});
  choose();
  for (const block of commands) {
    const button = block.querySelector('button');
    const feedback = button.querySelector('span');
    let timer;
    function reset() {
      clearTimeout(timer);
      feedback.textContent = 'Copy';
      button.removeAttribute('aria-labelledby');
    }
    button.addEventListener('click', async () => {
      let result = 'Copied';
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
      } catch {
        if (signal.aborted) return;
        const range = document.createRange();
        range.selectNodeContents(block.querySelector('code'));
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        result = 'Selected';
      }
      if (signal.aborted) return;
      clearTimeout(timer);
      feedback.textContent = result;
      // Retain the command label and include the visible confirmation in its name.
      button.setAttribute('aria-labelledby', `${button.id} ${feedback.id}`);
      timer = setTimeout(reset, 1800);
    }, {signal});
    signal.addEventListener('abort', reset, {once: true});
  }
}

const mounts = new WeakMap();
export function mount(root) {
  mounts.get(root)?.();
  const controller = new AbortController();
  root.querySelectorAll('.ct-ticket').forEach(ticket => mountTicket(ticket, controller.signal));
  root.querySelectorAll('.st-install').forEach(strip => mountStrip(strip, controller.signal));
  const stop = () => {
    controller.abort();
    if (mounts.get(root) === stop) mounts.delete(root);
  };
  mounts.set(root, stop);
  return stop;
}
