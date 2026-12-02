// One large board of paper. The opening and every chapter are sheets laid out
// on it; native scroll moves a camera across the board. Between sheets the
// camera pulls back so the paper and the neighbouring sheets show, tilts toward
// where it is going, and each sheet's title, instrument and art lift off the
// board to different depths. At rest it sits exactly on one sheet, flat and
// unscaled, so controls are crisp and hit-test normally. The last stop is the
// whole board, fitted beside the closing invitation.
//
// Scroll stays native (keyboard, wheel, touch, trackpads, history, find); only
// the camera is smoothed toward the scroll position. Every value is a function
// of the scroll position, so moves reverse exactly. All tuning values come
// from DESIGN.md through generated custom properties (--component-board-*).

import { markPath } from "../components/openingIntro";

// Each move between two sheets has its own choreography, after the KPR
// scroll presentation: the hero shrinking into a card, a page laid down, a
// whip pan, glyph tiles, a dive over the board, a turn of the paper, a
// parallax rise, a dealt card. Values scale the board tokens; each kind is a
// pure function of the move's progress, so it plays backwards exactly.
// `drift` is the momentum every kind shares (see dress): whip and rise move
// their layers along the move themselves, mosaic keeps its words still.
const MOVES = {
  rest:     { pull: 0, tilt: 0, lift: 0, spin: 0, skew: 0, overhead: 0, drift: 0 },
  lift:     { pull: 1, tilt: 1, lift: 1, spin: 0, skew: 0, overhead: 0, drift: 1 },
  flip:     { pull: .45, tilt: .3, lift: .2, spin: 0, skew: 0, overhead: 0, drift: 1 },
  whip:     { pull: .12, tilt: .5, lift: 0, spin: 0, skew: 1, overhead: 0, drift: 0 },
  mosaic:   { pull: .22, tilt: 0, lift: 0, spin: 0, skew: 0, overhead: 0, drift: 0 },
  dive:     { pull: 1.4, tilt: .4, lift: 1.4, spin: 0, skew: 0, overhead: 2, drift: 1 },
  spin:     { pull: .75, tilt: 0, lift: .7, spin: 1, skew: 0, overhead: 0, drift: 1 },
  rise:     { pull: 0, tilt: 0, lift: 0, spin: 0, skew: 0, overhead: 0, drift: 0 },
  deal:     { pull: .3, tilt: .3, lift: 0, spin: 0, skew: 0, overhead: 0, drift: 1 },
  overview: { pull: 1, tilt: 1, lift: 1, spin: 0, skew: 0, overhead: 0, drift: 1 },
};
// How far each layer trails along a move, in sheet widths or heights: the
// title leads, the instrument follows, the art lags behind the sheet.
const DRIFT = { head: .1, states: .06, bg: -.025 };
const clamp01 = n => Math.min(1, Math.max(0, n));

const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const round2 = n => Math.round(n * 100) / 100;

/**
 * @param {{
 *   page: HTMLElement, stage: HTMLElement, world: HTMLElement, paper: HTMLElement, track: HTMLElement,
 *   spreads: { el: HTMLElement, dwell: number, overview?: boolean, move?: string,
 *              ground: "dark" | "rose" | "paper", layers?: Record<string, HTMLElement | null> }[],
 *   paths: { at: [number, number][], moves: string[] }[],
 *   roundC: number,
 *   onDwell: (index: number, fraction: number) => void,
 *   reduce: MediaQueryList,
 * }} options `paths` lays the sheets (every spread but the overview, in
 *   order) and names each arrival's move; the board takes the path whose
 *   whole shape, at this screen's sheet size, comes closest to `roundC`
 *   (width over height).
 */
export function mountBoard({ page, stage, world, paper, track, spreads, paths, roundC, onDwell, reduce }) {
  const abort = new AbortController();
  const { signal } = abort;
  // Sheet art waits for the page's own load, so the opening art has the line to itself.
  let artReady = document.readyState === "complete";
  if (!artReady) addEventListener("load", () => { artReady = true; render(true); }, { signal, once: true });
  const sheets = spreads.filter(s => !s.overview);
  const last = spreads.length - 1;
  let W = 0, H = 0, Hs = 1, pos = [], segments = [], total = 0, overview = null;
  let tune = {}, paperFloor = .5, ground = "", reveal = -1, boardNight = -1;
  let current = 0, target = 0, stamp = 0, frame = 0, lastKey = "", restingOn = "";
  const probe = document.createElement("i");
  probe.style.cssText = "position:absolute;top:0;left:0;width:1px;height:100svh;visibility:hidden;pointer-events:none";
  track.append(probe);

  function readTune() {
    const css = getComputedStyle(stage);
    const n = name => parseFloat(css.getPropertyValue(`--component-board-${name}`));
    const [tx, ty] = css.getPropertyValue("--component-board-tile").trim().split(/\s+/).map(parseFloat);
    tune = {
      gap: n("gap"), travel: n("travel"), pull: n("pull"), pullNarrow: n("pull-narrow"),
      tilt: n("tilt"), tiltNarrow: n("tilt-narrow"), smoothing: n("smoothing"),
      lift: { head: n("lift-head"), states: n("lift-states"), bg: n("lift-art") },
      tile: [tx, ty],
    };
  }

  // The paper marks: the loader's crescent and jewel, painted once as a
  // background in the token colour (a mask would be composited every frame).
  function paintPaper() {
    const mark = getComputedStyle(stage).getPropertyValue("--color-paper-mark").trim();
    const [w, h] = tune.tile;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 96 92"><g fill="none" stroke="${mark}" stroke-width="1.4" transform="rotate(-12 48 46)"><path d="${markPath}"/></g></svg>`;
    paper.style.backgroundImage = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }

  // Glyph tiles for the mosaic move: a diagonal front broken into clusters,
  // one cumulative clip path per step (px of the sheet), computed per layout.
  let tiles = [];
  function cutTiles() {
    const cols = W > 700 ? 16 : 8, rows = W > 700 ? 10 : 14, gapPx = Math.max(2, Math.round(W / 320));
    const bands = Array.from({ length: 18 }, () => "");
    const cw = W / cols, ch = H / rows;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const grain = ((x * 31 + y * 47 + x * y * 7) % 19) / 19;
      const rank = .5 * (x / cols) + .2 * (y / rows) + .3 * grain;
      const x0 = round2(x * cw + gapPx), y0 = round2(y * ch + gapPx), x1 = round2((x + 1) * cw - gapPx), y1 = round2((y + 1) * ch - gapPx);
      bands[Math.min(bands.length - 1, Math.floor(rank * bands.length))] += `M${x0} ${y0}H${x1}V${y1}H${x0}Z`;
    }
    tiles = [];
    let acc = "";
    for (const band of bands) { acc += band; tiles.push(acc); }
  }

  // A sheet's own pose during a move: its role ("from", "to" or none), the
  // move's kind and progress. Rest leaves every inline style empty.
  function dress(s, role, kind, u, e, bump, dx, dy, back) {
    const el = s.el, L = s.layers ?? {};
    let sheet = "", origin = "", clip = "", layer = { head: "", states: "", bg: "" }, fade = "";
    const lift = MOVES[kind]?.lift ?? 0, drift = MOVES[kind]?.drift ?? 0;
    // Momentum: the leaving sheet's layers run ahead out of view and the
    // arriving sheet's come in from the same side, each at its own speed, so
    // the two sheets read as one motion whatever the kind of move.
    if (role && (lift || drift)) {
      const away = role === "from" ? e : e - 1;
      for (const [name, depth] of Object.entries(tune.lift)) {
        const k = DRIFT[name] * drift * away;
        layer[name] = `translate3d(${round2(-dx * W * k)}px, ${round2(-dy * H * k)}px, ${round2(depth * lift * bump)}px)`;
      }
    }
    if (kind === "flip" && role === "to") {
      // The next page lies hinged on its lower edge and is laid down flat.
      const t = ease(clamp01(u * 1.2 - .1));
      origin = "50% 100%"; sheet = `rotateX(${round2(82 * (1 - t))}deg)`;
    } else if (kind === "whip" && role) {
      // A fast pan: layers trail at different speeds along the move.
      const away = role === "from" ? e : e - 1;
      layer = { head: `translate3d(${round2(-dx * W * .22 * away)}px, 0, 0)`, states: `translate3d(${round2(-dx * W * .12 * away)}px, 0, 0)`, bg: `translate3d(${round2(dx * W * .06 * away)}px, 0, 0)` };
    } else if (kind === "rise" && role) {
      // One camera rise: the title leaves first, the art last; the next sheet mirrors it.
      const away = role === "from" ? e : e - 1, v = dy || 1;
      layer = { head: `translate3d(0, ${round2(-v * H * .28 * away)}px, 0)`, states: `translate3d(0, ${round2(-v * H * .16 * away)}px, 0)`, bg: `translate3d(0, ${round2(v * H * .04 * away)}px, 0)` };
    } else if (kind === "mosaic" && role === "to") {
      // The next sheet rides with the camera and appears tile by tile over the old one.
      const t = e, step = Math.floor(clamp01((u - .08) / .8) * tiles.length);
      sheet = `translate3d(${round2(back[0] * (1 - t))}px, ${round2(back[1] * (1 - t))}px, 0)`;
      clip = step >= tiles.length ? "" : step <= 0 ? "inset(0 0 100% 0)" : `path("${tiles[step - 1]}")`;
    }
    // Tiles never cut through words: the old sheet's text leaves before the
    // tiles reach it, the new sheet's text arrives once they have filled in.
    if (kind === "mosaic" && role) fade = String(round2(role === "from" ? 1 - clamp01(u * 5) : clamp01((u - .82) * 6))); else if (kind === "deal" && role === "to") {
      // Dealt like a card: thrown in from above and beyond, it lands flat.
      const t = ease(clamp01((u - .05) / .9));
      sheet = `translate3d(${round2((dx || 1) * W * .7 * (1 - t))}px, ${round2(-H * .75 * (1 - t))}px, ${round2(420 * (1 - t))}px) rotateZ(${round2(-(dx || 1) * 16 * (1 - t))}deg)`;
    }
    if (el.style.transform !== sheet) el.style.transform = sheet;
    if (el.style.transformOrigin !== origin) el.style.transformOrigin = origin;
    if (el.style.clipPath !== clip) el.style.clipPath = clip;
    for (const name of ["head", "states", "bg"]) {
      const node = L[name];
      if (node && node.style.transform !== layer[name]) node.style.transform = layer[name];
    }
    // Text layers fade by opacity alone, which (unlike a transform) never
    // becomes the containing block of a whole-scene instrument.
    s.texts ??= [...el.querySelectorAll(":scope .fg-head, :scope .fg-states, :scope .lane, :scope .request")];
    for (const node of s.texts) if (node.style.opacity !== fade) node.style.opacity = fade;
  }

  function layout() {
    readTune();
    paintPaper();
    W = stage.clientWidth; H = stage.clientHeight; Hs = probe.offsetHeight || H;
    const gap = Math.round(Math.min(W, H) * tune.gap);
    // The same letter keeps its round shape whether the sheets are landscape
    // or a phone's portrait: take the path closest to roundC at this size.
    const span = (at, i) => (Math.max(...at.map(p => p[i])) - Math.min(...at.map(p => p[i])) + 1);
    const offRound = p => Math.abs(Math.log((span(p.at, 0) * (W + gap) - gap) / (span(p.at, 1) * (H + gap) - gap) / roundC));
    const path = paths.reduce((best, p) => offRound(p) < offRound(best) ? p : best);
    sheets.forEach((s, k) => { s.at = path.at[k]; if (k) s.move = path.moves[k - 1]; });
    pos = spreads.map(s => s.at ? [Math.round(s.at[0] * (W + gap)), Math.round(s.at[1] * (H + gap))] : null);
    sheets.forEach(s => {
      const [x, y] = pos[spreads.indexOf(s)];
      Object.assign(s.el.style, { left: `${x}px`, top: `${y}px`, width: `${W}px`, height: `${H}px` });
    });
    // The closing overview fits the whole board beside the invitation:
    // to the right on wide screens, above it on narrow ones.
    const xs = sheets.map(s => pos[spreads.indexOf(s)][0]), ys = sheets.map(s => pos[spreads.indexOf(s)][1]);
    const box = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) + W - Math.min(...xs), h: Math.max(...ys) + H - Math.min(...ys) };
    // The board takes whatever the invitation leaves: beside it on wide
    // screens, above it on narrow ones, below the bar either way.
    const copy = spreads[last].el.getBoundingClientRect(), bar = page.querySelector(".cv-bar")?.offsetHeight ?? 0;
    const air = Math.round(Math.min(W, H) * .05);
    const region = W > 900
      ? { x: copy.right + air * 2, y: bar + air, w: W - copy.right - air * 3, h: H - bar - air * 2 }
      : { x: air, y: bar + air, w: W - air * 2, h: copy.top - bar - air * 2 };
    const s = Math.min(region.w / box.w, region.h / box.h);
    overview = {
      scale: s,
      cx: box.x + box.w / 2 - (region.x + region.w / 2 - W / 2) / s,
      cy: box.y + box.h / 2 - (region.y + region.h / 2 - H / 2) / s,
    };
    // The paper layer only covers the view at the deepest travel pull-back;
    // further out (the overview) its marks stop shrinking. A layer sized for
    // the overview scale would be tens of millions of pixels.
    paperFloor = 1 - Math.max(tune.pull, tune.pullNarrow);
    paper.style.width = `${Math.ceil(W / paperFloor) + tune.tile[0] * 2}px`;
    paper.style.height = `${Math.ceil(H / paperFloor) + tune.tile[1] * 2}px`;
    // Scroll budget in small-viewport screens: a dwell per stop, a move between.
    segments = []; total = 0;
    spreads.forEach((sp, i) => {
      segments.push({ kind: "dwell", i, start: total, len: sp.dwell }); total += sp.dwell;
      if (i < last) { segments.push({ kind: "travel", i, start: total, len: tune.travel }); total += tune.travel; }
    });
    track.style.height = `calc(${(total + 1).toFixed(3)} * 100svh)`;
    cutTiles();
    // The scroll budget for tools and tests: [kind, stop id, start, length] in screens.
    track.dataset.segments = JSON.stringify(segments.map(g => [g.kind, spreads[g.i].el.id, +g.start.toFixed(3), g.len, g.kind === "travel" ? spreads[g.i + 1].move ?? "lift" : null]));
    lastKey = "";
    render(true);
  }

  const dwellTop = i => segments.find(g => g.kind === "dwell" && g.i === i).start * Hs;
  const at = p => {
    const g = segments.find(s => p < s.start + s.len) ?? segments[segments.length - 1];
    const f = Math.min(1, Math.max(0, (p - g.start) / g.len));
    return g.kind === "dwell" ? { a: g.i, b: g.i, u: 0, f, dwell: true } : { a: g.i, b: g.i + 1, u: f, f: 0, dwell: false };
  };
  // Camera pose (centre, scale) at a stop.
  const pose = i => spreads[i].overview
    ? { cx: overview.cx, cy: overview.cy, scale: overview.scale }
    : { cx: pos[i][0] + W / 2, cy: pos[i][1] + H / 2, scale: 1 };

  function render(force = false) {
    const { a, b, u, f, dwell } = at(current);
    const still = reduce.matches;
    const e = still ? (u < .5 ? 0 : 1) : ease(u);
    const bump = still ? 0 : Math.sin(Math.PI * u);
    const A = pose(a), B = pose(b);
    const narrow = W <= 700;
    const kind = still || u === 0 ? "rest" : spreads[b].move ?? "lift";
    const style = MOVES[kind] ?? MOVES.lift;
    const cx = A.cx + (B.cx - A.cx) * e, cy = A.cy + (B.cy - A.cy) * e;
    const dx = Math.sign(B.cx - A.cx), dy = Math.sign(B.cy - A.cy);
    // Scale travels on a log curve; each kind of move dips below it by its own amount.
    const base = Math.exp(Math.log(A.scale) + (Math.log(B.scale) - Math.log(A.scale)) * e);
    const dip = Math.min(.8, (narrow ? tune.pullNarrow : tune.pull) * style.pull * bump);
    const scale = base * (1 - dip);
    const baseTilt = narrow ? tune.tiltNarrow : tune.tilt, tilt = baseTilt * style.tilt;
    const ry = dx * tilt * bump, rx = -dy * tilt * .8 * bump + style.overhead * baseTilt * bump;
    const rz = style.spin * (dx || dy || 1) * baseTilt * 1.3 * bump, skew = -style.skew * dx * baseTilt * .6 * bump;
    const resting = u === 0 && !spreads[a].overview;
    const key = `${kind}|${round2(cx)}|${round2(cy)}|${round2(scale * 100)}|${round2(rx)}|${round2(ry)}|${round2(rz)}|${round2(skew)}|${round2(u * 100)}`;
    if (force || key !== lastKey) {
      lastKey = key;
      // At rest on a sheet this is a whole-pixel translate: no scale, no rotation.
      world.style.transform = resting
        ? `translate3d(${Math.round(W / 2 - cx)}px, ${Math.round(H / 2 - cy)}px, 0)`
        : `translate3d(${round2(W / 2)}px, ${round2(H / 2)}px, 0) rotateZ(${round2(rz)}deg) rotateX(${round2(rx)}deg) rotateY(${round2(ry)}deg) skewX(${round2(skew)}deg) scale(${round2(scale * 1000) / 1000}) translate3d(${round2(-cx)}px, ${round2(-cy)}px, 0)`;
      // The paper moves and scales with the camera as one composited layer,
      // shifted by whole tiles: it is never repainted.
      const [tw, th] = tune.tile, ps = Math.max(scale, paperFloor);
      const sx = tw * ps, sy = th * ps, tx = W / 2 - cx * scale, ty = H / 2 - cy * scale;
      paper.style.transform = `translate3d(${round2(((tx % sx) + sx) % sx - sx)}px, ${round2(((ty % sy) + sy) % sy - sy)}px, 0) scale(${round2(ps * 1000) / 1000})`;
      const wide = Boolean(spreads[a].overview || spreads[b].overview);
      sheets.forEach(s => {
        const i = spreads.indexOf(s);
        const far = !wide && Math.min(Math.abs(i - a), Math.abs(i - b)) > 2;
        s.el.toggleAttribute("data-far", far);
        // A sheet's art loads once the sheet can come into view and the page
        // has loaded (the opening art first). The browser's own lazy loading
        // never fires behind the stage's clip.
        if (!far && artReady && !s.artRequested) {
          s.artRequested = true;
          for (const img of s.el.querySelectorAll('img[loading="lazy"]')) { img.fetchPriority = "low"; img.loading = "eager"; }
        }
        // Far out (the overview, a dive) a bystander sheet is a thumbnail: art and title only.
        s.el.toggleAttribute("data-thumb", (wide && i !== a) || (kind === "dive" && i !== a && i !== b));
        const role = kind === "rest" ? "" : i === a ? "from" : i === b ? "to" : "";
        dress(s, role, kind, u, e, bump, dx, dy, i === b ? [pos[a][0] - pos[b][0], pos[a][1] - pos[b][1]] : [0, 0]);
      });
      const travelling = kind !== "rest";
      stage.toggleAttribute("data-travelling", travelling);
      stage.dataset.move = kind;
      // Between chapters the board is at night, so no move flashes paper
      // between two dark sheets; it turns to paper only on the way out to the
      // closing overview (board.css reads --board-night).
      const night = a === last ? 0 : b === last ? round2(1 - clamp01((e - .4) / .45)) : 1;
      if (night !== boardNight) { boardNight = night; stage.style.setProperty("--board-night", String(night)); }
      // The bar reads on the board while it shows, on the sheet at rest.
      const showsBoard = (travelling && dip > .08) || (spreads[u < .5 ? a : b].overview);
      const g = showsBoard ? (night > .5 ? "dark" : "paper") : spreads[u < .5 ? a : b].ground;
      if (g !== ground) { ground = g; page.dataset.ground = g; }
      // The closing invitation arrives with the overview, once the sheets
      // have nearly settled into it: never over sheets still in flight.
      const closing = spreads[last].el;
      const shown = round2(a === last ? 1 : b === last ? Math.max(0, (e - .8) / .2) : 0);
      if (shown !== reveal) {
        reveal = shown;
        closing.style.opacity = String(shown);
        closing.inert = shown < 1;
      }
    }
    const now = u < .5 ? a : b;
    const id = spreads[now].el.id;
    if (id !== restingOn) { restingOn = id; stage.dataset.at = id; page.dataset.at = id; }
    // Only the sheet under a resting camera takes input.
    if (world.inert === resting) world.inert = !resting;
    // A move holds the departing stop at its end and the arriving one at its
    // start, including the instant the move begins (u = 0).
    if (dwell) onDwell(a, f);
    else { onDwell(a, 1); onDwell(b, 0); }
  }

  function tick(now) {
    const dt = Math.min(64, now - (stamp || now)); stamp = now;
    const gap = target - current;
    // Far jumps (a link, Home, End) cut; nearby motion glides.
    if (Math.abs(gap) > 2.5 || reduce.matches) current = target;
    else current += gap * (1 - Math.exp(-dt / tune.smoothing));
    if (Math.abs(target - current) < .0005) current = target;
    render();
    stage.toggleAttribute("data-settled", current === target);
    frame = current === target ? 0 : requestAnimationFrame(tick);
    if (!frame) stamp = 0;
  }
  function onScroll() {
    target = Math.min(total, scrollY / Hs);
    stage.toggleAttribute("data-settled", current === target);
    if (!frame) frame = requestAnimationFrame(tick);
  }

  /** Bring the camera to a stop by id: the start of its dwell, or `fraction` of it. */
  function land(id, instant = false, fraction) {
    const i = spreads.findIndex(s => s.el.id === id);
    if (i < 0) return false;
    const dwell = segments.find(g => g.kind === "dwell" && g.i === i);
    const y = dwellTop(i) + (fraction === undefined ? (i === 0 ? 0 : Hs * .02) : dwell.len * Hs * fraction);
    if (instant) { target = current = y / Hs; render(true); }
    scrollTo({ top: y, behavior: "instant" });
    return true;
  }
  page.addEventListener("click", ev => {
    const link = ev.target.closest('a[href^="#"]');
    // An instrument that runs its own handoff (the approval receipt) has
    // already taken the click; the camera follows its hash change instead.
    if (!link || ev.defaultPrevented) return;
    const id = decodeURIComponent(link.hash.slice(1));
    if (!land(id)) return;
    ev.preventDefault();
    history.pushState(null, "", `#${id}`);
    // Reading continues at the stop's heading, as an in-page link would.
    const heading = spreads.find(s => s.el.id === id).el.querySelector("h1, h2");
    if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
  }, { signal });
  // The camera owns the scroll position for history steps; the browser's own
  // restoration would put it back where the link was clicked.
  const restoration = history.scrollRestoration;
  history.scrollRestoration = "manual";
  signal.addEventListener("abort", () => { history.scrollRestoration = restoration; });
  // popstate covers Back, Forward and a typed fragment in every engine. A
  // hashchange listener would land the same step twice, and in WebKit it
  // arrives a task later, pulling the camera back after focus has moved it.
  addEventListener("popstate", () => land(decodeURIComponent(location.hash.slice(1)) || spreads[0].el.id), { signal });
  // Keyboard focus that reaches another sheet brings the camera there, to the
  // beat that holds the focused control, so that beat stays live.
  page.addEventListener("focusin", ev => {
    const i = spreads.findIndex(s => s.el.contains(ev.target));
    if (i < 0 || stage.dataset.at === spreads[i].el.id) return;
    const beat = ev.target.closest?.(".fg-state");
    const count = spreads[i].el.querySelectorAll(".fg-state").length;
    land(spreads[i].el.id, true, beat ? (Number(beat.dataset.k) + .5) / count : undefined);
  }, { signal });
  addEventListener("scroll", onScroll, { passive: true, signal });
  const resize = new ResizeObserver(layout);
  resize.observe(stage);
  reduce.addEventListener("change", () => render(true), { signal });

  layout();
  if (location.hash) land(decodeURIComponent(location.hash.slice(1)), true);
  else { target = current = Math.min(total, scrollY / Hs); render(true); }
  stage.toggleAttribute("data-settled", true);
  // The camera is placed: a server-rendered first frame hands over (board.css).
  stage.toggleAttribute("data-board", true);

  return {
    land,
    destroy() {
      abort.abort(); resize.disconnect(); cancelAnimationFrame(frame);
      probe.remove(); world.inert = false; stage.removeAttribute("data-board");
    },
  };
}
