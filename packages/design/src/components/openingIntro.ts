import css from './intro.css?raw';
import tokens from '../../generated/tokens.css?raw';

const sessionKey = 'cataly:opening-intro:1';
const nothing = () => {};
// Abstract the two shapes on the original character: the C pin and hanging ruby.
/** The crescent pin and hanging jewel, one 96×92 tile; the board paper reuses it. */
export const markPath = 'M26 16a15 15 0 1 0 9 22A13 13 0 0 1 26 16ZM72 59l5 11-5 16-5-16zM72 45v9M12 67h7';
const engraving = `<svg aria-hidden="true" class="field"><defs><pattern id="jewels" width="96" height="92" patternUnits="userSpaceOnUse" patternTransform="rotate(-12)"><g fill="none" stroke="currentColor" stroke-width="1.4"><path d="${markPath}"/></g></pattern></defs><rect width="100%" height="100%" fill="url(#jewels)"/></svg>`;

/** Start on an unscrolled opening. The original DOM remains usable without JS. */
export function mountOpeningIntro(root: HTMLElement, review = false): () => void {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const preference = root.closest('[data-reduced-motion]');
  if (reduced.matches || preference?.getAttribute('data-reduced-motion') === 'reduce' || document.hidden || scrollY > 2 || (location.hash && location.hash !== '#opening')) return nothing;
  try { if (!review && sessionStorage.getItem(sessionKey)) return nothing; } catch { /* Storage is optional. */ }

  const host = document.createElement('div');
  host.setAttribute('data-cataly-intro', '');
  const shadow = host.attachShadow({mode:'open'});
  const style = document.createElement('style');
  style.textContent = tokens.replace(':root', ':host') + css;
  shadow.append(style);
  for (let i = 0; i < 5; i++) {
    const strip = document.createElement('div');
    strip.className = 'strip';
    strip.setAttribute('aria-hidden','true');
    strip.style.setProperty('--top', (i*20-.1)+'%');
    strip.style.setProperty('--bottom', (80-i*20-.1)+'%');
    strip.style.setProperty('--exit', (i%2 ? 102 : -102)+'%');
    strip.innerHTML = engraving.replaceAll('jewels','jewels-'+i) + '<span class="signature">Cataly</span>';
    shadow.append(strip);
  }
  const skip = document.createElement('button');
  skip.type='button'; skip.className='skip'; skip.textContent='Skip intro';
  shadow.append(skip);
  root.prepend(host);
  const controller = new AbortController();
  const options = {signal:controller.signal};
  const observer = new MutationObserver(() => { if (preference?.getAttribute('data-reduced-motion')==='reduce') finish(); });
  if (preference) observer.observe(preference,{attributes:true,attributeFilter:['data-reduced-motion']});
  function finish() {
    if (controller.signal.aborted) return;
    controller.abort(); observer.disconnect(); clearTimeout(timer);
    const hadFocus = shadow.activeElement === skip;
    host.remove();
    if (hadFocus) root.querySelector<HTMLAnchorElement>('header a')?.focus({preventScroll:true});
  }
  // Keep the safety cutoff tied to the computed animation even if an animationend is lost.
  const runtime = getComputedStyle(host).getPropertyValue('--component-intro-runtime').trim();
  const timer = window.setTimeout(finish, Number.parseFloat(runtime)*(runtime.endsWith('ms')?1:1000)+100);
  shadow.querySelector('.strip')?.addEventListener('animationend', e => { if ((e as AnimationEvent).animationName==='unfold') finish(); },options);
  skip.addEventListener('click',finish, options);
  document.addEventListener('keydown',e=>{if (e.key==='Escape'||e.key==='Tab') finish();}, options);
  window.addEventListener('scroll',finish,{...options,passive:true});
  document.addEventListener('pointerdown',e=>{if(!e.composedPath().includes(skip)) finish();},{...options,capture:true});
  reduced.addEventListener('change',e=>{if(e.matches)finish();},options);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)finish();},options);
  window.addEventListener('pagehide',finish,options);
  try { if (!review) sessionStorage.setItem(sessionKey,'seen'); } catch { /* The visit still works. */ }
  return finish;
}
