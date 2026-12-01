import {frame as frameScene} from './stage.js';
export const controlArt = `<section class="cr-demo fg-surface" data-instrument="approval" data-state="ready" aria-labelledby="cr-title">
  <header class="cr-header"><div><span class="cr-strip fg-label">Local demo, no deployment</span><h3 id="cr-title">Deploy to staging?</h3></div><div class="cr-seal"><svg class="cr-mesh" viewBox="-80 -66 160 132" role="img" aria-label="Faceted ruby seal; drag to rotate"></svg><button class="cr-turn" type="button">Rotate seal</button></div></header>
  <dl class="cr-evidence"><div><dt>Constraint</dt><dd>Keep the public API</dd></div><div><dt>Preflight</dt><dd class="cr-pass fg-status" data-tone="ok">Passed</dd></div></dl>
  <div class="cr-controls"><button type="button" class="fg-button" data-choice="approve">Approve</button><button type="button" class="fg-button fg-button--quiet" data-choice="hold">Hold</button><button type="button" class="fg-button fg-button--quiet" data-choice="reset" aria-disabled="true">Reset</button></div>
  <div class="cr-outcome"><div class="cr-result" role="status" aria-live="polite" aria-atomic="true"><strong>Awaiting decision</strong><span>No deploy attempt yet.</span></div>
  <a class="cr-open" hidden href="#ops" data-control-open>Open example log</a></div>
</section>`;

function showReceipt(ops) {
  if (!ops) return;
  delete ops.dataset.watchTape;
  ops.querySelector('[data-control-log]').hidden = false;
  ops.querySelector('.fg-cap h3').textContent = 'Your decision, recorded.';
  ops.querySelector('.fg-cap p').textContent = 'This receipt belongs to the local example, not a running service.';
}

const controlMounts = new WeakMap();
const transitionMounts = new WeakMap();

export function mountControl(root) {
 if (controlMounts.has(root)) return controlMounts.get(root);
 const card = root.querySelector('#control .cr-demo');
 if (!card) return () => {};
 const controller = new AbortController();
 const {signal} = controller;
 const on = (node, type, handler) => node.addEventListener(type, handler, {signal});
 const doc = card.ownerDocument;
 const ops = root.querySelector('#ops');
 const slot = ops?.querySelector('[data-control-log]');
 const caption = ops?.querySelector('.fg-cap');
 const captionTitle = caption?.querySelector('h3');
 const captionBody = caption?.querySelector('p');
 const originalCaption = ops && [captionTitle.textContent, captionBody.textContent];
 const mesh = card.querySelector('.cr-mesh');
 const link = card.querySelector('.cr-open');
 const status = card.querySelector('.cr-result');
 const states={ready:['Awaiting decision','No deploy attempt yet.'],failed:['Release incomplete','Post-deploy /health check failed: HTTP 503.'],held:['Release held','No deploy attempt. No /health check ran.']};
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 // Local x is the longitudinal axis. Each half has its own girdle and cap.
 const poses={ready:[0.35,-0.48,-0.91,0],held:[0.15,0,0,0],failed:[0.42,-0.22,-0.50,18]};
 let pose=poses.ready.slice(), target=pose.slice(), frame=0, last=0, drag=null;
 const faces=[], ns='http://www.w3.org/2000/svg', N=8;
 function face(side,points,tone){const el=doc.createElementNS(ns,'polygon');mesh.append(el);faces.push({side,points,tone,el});}
 for(const s of [-1,1]){
  const ring=(x,r)=>Array.from({length:N},(_,i)=>[s*x,r*Math.cos(i*2*Math.PI/N),r*Math.sin(i*2*Math.PI/N)]);
  const waist=ring(0,23), shoulder=ring(18,21), tip=[s*58,0,0];
  face(s,waist,0.4);
  for(let i=0;i<N;i++){const j=(i+1)%N;face(s,[waist[i],waist[j],shoulder[j]],0.94);face(s,[waist[i],shoulder[j],shoulder[i]],0.72);face(s,[shoulder[i],shoulder[j],tip],1.08);}
 }
 function draw(){const [a,b,c,g]=pose,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c);
  for(const f of faces){const p=f.points.map(([x,y,z])=>{x+=f.side*g;const v=y*ca-z*sa,w=y*sa+z*ca,u=x*cb+w*sb;return [u*cc-v*sc,u*sc+v*cc,-x*sb+w*cb];});
   f.depth=p.reduce((v,q)=>v+q[2],0)/p.length;const d=p[1].map((q,i)=>q-p[0][i]),e=p[2].map((q,i)=>q-p[0][i]);let nx=d[1]*e[2]-d[2]*e[1],ny=d[2]*e[0]-d[0]*e[2],nz=d[0]*e[1]-d[1]*e[0];const k=(nz<0?-1:1)/(Math.hypot(nx,ny,nz)||1),light=Math.max(0,(-.45*nx-.72*ny+.51*nz)*k);const tint=Math.min(100, 14+light*light*85*f.tone);
   f.el.setAttribute('points',p.map(([x,y,z])=>{const scale=280/(280-z);return `${(x*scale).toFixed(2)},${(y*scale).toFixed(2)}`;}).join(' '));f.el.setAttribute('fill',`color-mix(in srgb, var(--scene-accent) ${tint}%, var(--scene-bg))`);
  }faces.sort((a,b)=>a.depth-b.depth).forEach(f=>mesh.append(f.el));
 }
 function stop(){cancelAnimationFrame(frame);frame=0;last=0;}
 function settle(){stop();pose=target.slice();draw();}
 function tick(t){const k=1-Math.exp(-Math.min(64,last?t-last:16)/82);last=t;pose=pose.map((v,i)=>v+(target[i]-v)*k);if(pose.every((v,i)=>Math.abs(v-target[i])<0.001))return settle();draw();frame=requestAnimationFrame(tick);}
 function move(next){target=next.slice();if(media.matches)settle();else if(!frame)frame=requestAnimationFrame(tick);}
 on(media, 'change',()=>{if(media.matches)settle();});
 on(mesh, 'pointerdown',e=>{if(drag||e.button!==0)return;stop();target=pose.slice();drag=[e.pointerId,e.clientX,e.clientY];mesh.setPointerCapture(e.pointerId);});
 on(mesh, 'pointermove',e=>{if(drag?.[0]!==e.pointerId)return;pose[1]+=(e.clientX-drag[1])*.017;pose[0]+=(e.clientY-drag[2])*.017;drag=[e.pointerId,e.clientX,e.clientY];target=pose.slice();draw();});on(mesh, 'lostpointercapture',()=>{drag=null;});
 on(card.querySelector('.cr-turn'), 'click', () => move([target[0]+.55,target[1]+.64,target[2],target[3]]));
 function render(state) {
   card.dataset.state = state;
   frameScene(card, {ready:0, held:.45, failed:1}[state]);
   const ready = state === 'ready';
   const [title, detail] = states[state];
   status.firstElementChild.textContent = title;
   status.lastElementChild.textContent = detail;
   link.hidden = ready || !slot;
   for (const button of card.querySelectorAll('[data-choice]')) {
     button.setAttribute('aria-disabled', button.dataset.choice === 'reset' ? ready : !ready);
   }
   if (!slot) return;
   slot.hidden = ready;
   delete ops.dataset.watchTape;
   slot.replaceChildren();
   if (ready) {
     delete ops.dataset.decision;
     [captionTitle.textContent, captionBody.textContent] = originalCaption;
     return;
   }
   ops.dataset.decision = state;
   showReceipt(ops);
   const heading = doc.createElement('strong');
   const body = doc.createElement('p');
   heading.textContent = `Example log: ${title.toLowerCase()}`;
   body.textContent = `Public API unchanged. Preflight passed. ${detail}`;
   const watch = doc.createElement('button');
   watch.type = 'button';
   watch.className = 'fg-button fg-button--quiet';
   watch.textContent = 'Explore the watch recording';
   slot.append(heading, body, watch);
 }
 if (slot) on(slot, 'click', event => {
   if (!event.target.closest('button')) return;
   ops.dataset.watchTape = 'open';
   slot.hidden = true;
   [captionTitle.textContent, captionBody.textContent] = originalCaption;
   ops.querySelector('.ci-play').focus({preventScroll:true});
 });
 on(card, 'click', event => {
   const button = event.target.closest('button[data-choice]');
   if (!button || button.getAttribute('aria-disabled') === 'true') return;
   const next = {approve:'failed', hold:'held', reset:'ready'}[button.dataset.choice];
   render(next);
   move(poses[next]);
   if (next === 'ready') card.querySelector('[data-choice="approve"]').focus({preventScroll:true});
 });
 render('ready');
 draw();
 const cleanup = () => {
   if (signal.aborted) return;
   controller.abort();
   stop();
   render('ready');
   mesh.replaceChildren();
   controlMounts.delete(root);
 };
 controlMounts.set(root, cleanup);
 return cleanup;
}

// Explicit story links carry work across chapters; the reading rail remains
// native navigation. Neither scrolling nor making a choice advances the user.
export function connectLogTransition(root) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const ops = root.querySelector('#ops');
  const log = ops?.querySelector('[data-control-log]');
  if (!log) return () => {};
  if (transitionMounts.has(root)) return transitionMounts.get(root);
  const controller = new AbortController();
  log.tabIndex = -1;
  let crossing = false;
  root.addEventListener('click', event => {
    const link = event.target.closest('[data-control-open], [data-scene-cut]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const destination = root.querySelector(link.hash);
    if (!destination) return;
    event.preventDefault();
    if (crossing) return;
    const receipt = link.hasAttribute('data-control-open');
    const arrive = () => {
      if (controller.signal.aborted) return;
      if (receipt) showReceipt(ops);
      location.hash = link.hash;
      destination.scrollIntoView({behavior:'instant'});
      const focus = receipt ? log : destination.querySelector('.fg-head h2');
      focus.tabIndex = -1;
      focus.focus({preventScroll:true});
    };
    if (motion.matches || !document.startViewTransition) { arrive(); return; }
    crossing = true;
    document.documentElement.dataset.logCut = receipt ? ops.dataset.decision : link.dataset.sceneCut;
    // Rendering is paused in this callback: waiting for a frame here would
    // deadlock the snapshot. The target clip is opened by the branch style.
    const transition = document.startViewTransition(arrive);
    transition.finished.finally(() => {
      delete document.documentElement.dataset.logCut;
      crossing = false;
    });
  }, {signal: controller.signal});
  const cleanup = () => {
    if (controller.signal.aborted) return;
    controller.abort();
    transitionMounts.delete(root);
  };
  transitionMounts.set(root, cleanup);
  return cleanup;
}
