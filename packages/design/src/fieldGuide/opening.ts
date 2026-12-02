import { introHtml, mountOpeningIntro } from '../components/openingIntro';
import portrait from '../assets/cataly-opening.webp?url';
import portrait768 from '../assets/cataly-opening-768.webp?url';
import portrait1152 from '../assets/cataly-opening-1152.webp?url';
import lanes from '../assets/scene-lanes.webp?url';

/** The opening sheet's markup: the first-visit loader, portrait and wordmark, the goal, the lane. */
export const openingHtml = `<opening-progress class="fg-opening cv-spread" id="opening">
  <div class="screen">${introHtml}
    <div class="portrait"><img src="${portrait}" srcset="${portrait768} 768w, ${portrait1152} 1152w, ${portrait} 1536w" sizes="100vw" alt="Cataly with crimson eyes, overlooking a city at dusk" width="1536" height="1024" fetchpriority="high"></div>
    <section class="intro" aria-labelledby="name">
      <p class="verbs">Read.<br>Build.<br>Verify.</p>
      <h1 id="name">Cataly</h1>
      <p class="description">An AI teammate for software work.</p>
    </section>
    <section class="request" aria-labelledby="goal">
      <h2 id="goal">Give it a goal.</h2>
      <p>Tell Cataly what you want and what must stay intact.</p>
      <a href="#example" class="guide-entry">Draft an example brief</a>
    </section>
    <div class="world" aria-hidden="true"><img data-src="${lanes}" alt="" width="1536" height="1024"></div>
    <svg class="clip-definitions" width="0" height="0" aria-hidden="true"><defs><clipPath id="world-tiles" clipPathUnits="objectBoundingBox"><path></path></clipPath></defs></svg>
    <p class="follow" aria-hidden="true">Follow the work.</p>
    <section class="lane" aria-labelledby="lane-title">
      <h2 id="lane-title">A lane opens.</h2>
      <p>For a larger task, Cataly opens a dedicated coding session with a brief and a clear finish line.</p>
      <a class="guide-entry" href="#get-started">Install Cataly</a>
    </section>
  </div>
</opening-progress>`;

// A diagonal front, broken into deterministic clusters. Reverse scroll uncovers
// exactly the same cells; no timers or second animation loop drive the reveal.
function cutFrames(columns: number, rows: number) {
  const bands = Array.from({ length: 20 }, () => '');
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const grain = ((x * 31 + y * 47 + x * y * 7) % 19) / 19;
      const rank = .48 * (1 - x / columns) + .24 * (y / rows) + .28 * grain;
      bands[Math.floor(rank * bands.length)] += `M${x / columns},${y / rows}H${(x + 1) / columns}V${(y + 1) / rows}H${x / columns}Z`;
    }
  }
  const frames = [''];
  for (const band of bands) frames.push(frames[frames.length - 1] + band);
  return frames;
}

/**
 * Define <opening-progress> (browser only; the markup above also renders on a
 * server). Defining upgrades the opening already in the page.
 */
export function defineOpening() {
  if (customElements.get('opening-progress')) return;
  customElements.define('opening-progress', OpeningProgress());
}

// The opening is the first spread on the board. The board's camera owns the
// scroll; it hands this element its dwell progress (0..1) through `progress`.
// Built on call: HTMLElement does not exist where the markup is rendered.
const OpeningProgress = () => class extends HTMLElement {
  private release?: () => void;
  private paintAt?: (value: number) => void;
  set progress(value: number) { this.paintAt?.(value); }

  connectedCallback() {
    const intro = this.querySelector<HTMLElement>('.intro')!;
    const request = this.querySelector<HTMLElement>('.request')!;
    const follow = this.querySelector<HTMLElement>('.follow')!;
    const lane = this.querySelector<HTMLElement>('.lane')!;
    const clip = this.querySelector<SVGPathElement>('#world-tiles path')!;
    // The lane's world only shows at the end of the opening: fetch it once the
    // page has loaded (the portrait first), or as soon as the lane starts.
    const world = this.querySelector<HTMLImageElement>('.world img')!;
    const fetchWorld = () => { if (!world.getAttribute('src')) world.src = world.dataset.src!; };
    if (document.readyState === 'complete') fetchWorld(); else window.addEventListener('load', fetchWorld, { once: true });
    const frames = cutFrames(22, 14);
    let lastFrame = -1;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let progress = 0;
    const paint = () => {
      // Each half of the track keeps the original 160svh scroll distance.
      const opening = Math.min(progress * 2, 1);
      const next = Math.max(progress * 2 - 1, 0);
      if (next > 0) fetchWorld();
      const phase = motion.matches ? Number(opening >= .5) : opening;
      const advance = motion.matches ? (next < .2 ? 0 : next < .6 ? .38 : 1) : next;
      this.style.setProperty('--opening-phase', String(phase));
      this.style.setProperty('--lane-phase', String(advance));
      const reveal = Math.min(1, Math.max(0, (advance - .62) / .35));
      const frame = Math.floor(reveal * (frames.length - 1));
      if (frame !== lastFrame) {
        clip.setAttribute('d', frames[frame]);
        this.toggleAttribute('data-world-open', frame === frames.length - 1);
        lastFrame = frame;
      }
      intro.inert = phase >= .65;
      request.inert = phase < .65 || advance >= .2;
      follow.setAttribute('aria-hidden', String(advance < .2 || advance >= .54));
      lane.inert = advance < .56;
      intro.setAttribute('aria-hidden', String(intro.inert));
      request.setAttribute('aria-hidden', String(request.inert));
      lane.setAttribute('aria-hidden', String(lane.inert));
    };
    this.classList.add('js');
    const finishIntro = mountOpeningIntro(
      this.querySelector<HTMLElement>('.screen')!,
      new URLSearchParams(location.search).get('intro') === 'replay',
    );
    paint();
    this.paintAt = value => {
      if (value === progress) return;
      progress = value;
      paint();
    };
    motion.addEventListener('change', paint);
    this.release = () => {
      finishIntro();
      motion.removeEventListener('change', paint);
      this.paintAt = undefined;
      this.classList.remove('js');
      this.style.removeProperty('--opening-phase');
      this.style.removeProperty('--lane-phase');
      this.removeAttribute('data-world-open');
      clip.removeAttribute('d');
      intro.inert = request.inert = lane.inert = false;
      intro.removeAttribute('aria-hidden');
      request.removeAttribute('aria-hidden');
      lane.removeAttribute('aria-hidden');
      follow.setAttribute('aria-hidden', 'true');
    };
  }

  disconnectedCallback() {
    this.release?.();
  }
};
