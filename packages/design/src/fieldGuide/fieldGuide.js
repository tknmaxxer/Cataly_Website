// The homepage: a fixed bar, an empty scroll track, and a stage looking at the
// board. The opening and the eight chapters are sheets on the board; the last
// stop shows the whole board beside one invitation to install.
import { openingHtml, defineOpening } from "./opening.ts";
import { chapters, install } from "./content.js";
import { sheetHtml, beats, mountInstruments, fitSheets } from "./sheet.js";
import { mountBoard } from "./board.js";

const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Board layout in sheet units (top-left corner of each sheet). The path turns
// right, down, left and back, so no two camera moves look alike.
const layout = [[0, 0], [1, .22], [1, 1.36], [0, 1.52], [0, 2.66], [1, 2.84], [2, 2.7], [2, 3.86], [1, 4.02]];
// How each sheet arrives (board.js MOVES), chosen with the direction of the move.
const moves = ["lift", "flip", "whip", "mosaic", "dive", "spin", "rise", "deal"];

const closingHtml = `<section class="fg-closing" id="start" aria-labelledby="start-title" inert>
  <h2 id="start-title">Give Cataly its first goal.</h2>
  <p class="fg-closing-lede">Install it on the machine where your code lives, run <code>cataly setup</code>, then write a goal in #cataly.</p>
  <div class="fg-closing-command"><code>${esc(install.command)}</code><button class="st-copy" type="button" data-copy="${esc(install.command)}" aria-label="Copy command: npm">Copy</button></div>
  <ul class="fg-links"><li><a href="#get-started">Other ways to install</a></li><li><a href="${install.source}">Source on GitHub</a></li></ul>
  <p class="fg-closing-legal">Open source under the GNU AGPL 3.0. Cataly runs on oh-my-pi (OMP), installed separately.</p>
</section>`;

/** Static markup for the whole page. */
export const pageHtml = () => `<header class="cv-bar">
  <a class="cv-brand" href="#opening">Cataly</a>
  <nav aria-label="Main"><a href="#get-started">Install</a><a href="${install.source}">GitHub</a></nav>
</header>
<div class="cv-track" aria-hidden="true"></div>
<main class="cv-stage">
  <div class="cv-paper" aria-hidden="true"></div>
  <div class="cv-world">
    ${openingHtml}
    <article id="field-guide" aria-label="Cataly field guide"><h2 class="fg-sr">Cataly field guide</h2>${chapters.map(sheetHtml).join("")}</article>
  </div>
  ${closingHtml}
</main>`;

export { introGate } from "../components/openingIntro.ts";

/**
 * Wire the page rendered from `pageHtml()` inside `page` (by a server or in
 * the browser); returns cleanup.
 */
export function mountFieldGuide(page) {
  defineOpening();
  const opening = page.querySelector("opening-progress");
  const stage = page.querySelector(".cv-stage");
  const guide = page.querySelector("#field-guide");
  guide.querySelectorAll(".fg-chapter").forEach(el => el.classList.add("cv-spread"));
  const stopInstruments = mountInstruments(page);
  const sheets = beats(guide);
  const layers = (el, head, states, bg) => ({ head: el.querySelector(head), states: states && el.querySelector(states), bg: el.querySelector(bg) });
  const spreads = [
    { el: opening, at: layout[0], dwell: 3.2, ground: "dark", layers: layers(opening, ".lane", ".request", ".portrait") },
    ...sheets.map((s, i) => ({
      el: s.el, at: layout[i + 1], dwell: .35 + s.count * .75, move: moves[i],
      ground: s.el.dataset.theme === "rose" ? "rose" : "dark",
      // Whole-scene sheets lift their title and art only (see board.css).
      layers: layers(s.el, ".fg-head", s.el.hasAttribute("data-whole") ? null : ".fg-states", ".fg-bg"),
    })),
    { el: page.querySelector(".fg-closing"), overview: true, dwell: .5, ground: "paper", move: "overview" },
  ];
  const board = mountBoard({
    page, stage,
    world: page.querySelector(".cv-world"),
    paper: page.querySelector(".cv-paper"),
    track: page.querySelector(".cv-track"),
    spreads,
    reduce: matchMedia("(prefers-reduced-motion: reduce)"),
    onDwell(i, f) {
      // The opening plays through 80% of its dwell, then holds the lane and
      // its install action before the camera moves on.
      if (i === 0) { opening.progress = Math.min(1, f / .8); return; }
      const sheet = sheets[i - 1];
      if (sheet) sheet.set(Math.floor(f * sheet.count));
    },
  });
  // Sheets have their size once the board is placed.
  const stopFit = fitSheets(guide);
  return () => { stopFit(); board.destroy(); stopInstruments(); };
}
