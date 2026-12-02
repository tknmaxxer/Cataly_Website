// The field guide's copy and structure, in reading order. Installation comes
// first, then one example request followed from the room to the proof. Each
// chapter keeps one hands-on instrument; a second beat appears only where the
// same example needs one more step. Instruments own their markup (`art`).
import sceneInstall from "../assets/scene-install.webp?url";
import sceneRequest from "../assets/scene-request.webp?url";
import sceneChannels from "../assets/scene-channels.webp?url";
import sceneLanes from "../assets/scene-lanes.webp?url";
import sceneEvidence from "../assets/scene-evidence.webp?url";
import sceneApproval from "../assets/scene-approval.webp?url";
import sceneOps from "../assets/scene-ops.webp?url";
import sceneEnvironment from "../assets/scene-environment.webp?url";
import * as setup from "./instruments/setup.js";
import * as signal from "./instruments/signal.js";
import * as objects from "./instruments/objects.js";
import * as operations from "./instruments/operations.js";
import { controlArt } from "./instruments/control.js";

// The documentation pages the sheets point to for the full answer.
export const docs = {
  quickstart: "/docs/quickstart/",
  lanes: "/docs/lanes/",
  korean: "/ko/",
};

/**
 * @typedef {{ h: string, p: string, art: string }} Beat
 * @typedef {{ id: string, title: string, art: string, theme: string, col: "left" | "right",
 *   whole?: boolean, states: Beat[] }} Chapter
 */

/** @type {Chapter[]} */
export const chapters = [
  {
    id: "get-started", title: "Get started.", art: sceneInstall, theme: "dusk", col: "left",
    states: [
      {
        h: "Pick one install, then run setup",
        p: "Installing starts nothing and writes no configuration. cataly setup shows a summary and changes nothing until you say yes. Then write a goal in #cataly.",
        art: setup.art.install,
      },
      {
        h: "Check where it runs",
        p: "Linux x86_64 has seen the most use. macOS and arm64 pass the same tests. Windows is not supported.",
        art: setup.art.fit,
      },
    ],
  },
  {
    id: "example", title: "Give it an outcome, not a script.", art: sceneRequest, theme: "ink", col: "left",
    states: [
      {
        h: "A goal, in your own words",
        p: "Say what you want and what must stay intact. This is an example brief; nothing is sent.",
        art: signal.art.example,
      },
      {
        h: "Three things in one sentence",
        p: "The flaky test is the symptom. The request also says what must not change and how the fix should be proven.",
        art: signal.art.principles,
      },
    ],
  },
  {
    id: "channels", title: "Write in a room. The lead picks it up.", art: sceneChannels, theme: "wine", col: "left",
    states: [
      {
        h: "A request arrives",
        p: "Write in your home room, #cataly after setup, on Discord, Telegram or Slack. The hub on your machine passes it to the lead: one long-running OMP session.",
        art: signal.art.channels,
      },
    ],
  },
  {
    id: "lanes", title: "Big work gets its own lane.", art: sceneLanes, theme: "dusk", col: "left", whole: true,
    states: [
      {
        h: "A lane is a session with a job",
        p: `The lead answers small requests itself. For a bigger job it opens a lane: another OMP session in its own worktree, with a brief, done checks and its own thread. <a href="${docs.lanes}">How lanes work</a>`,
        art: objects.art.lanes,
      },
    ],
  },
  {
    id: "proof", title: "Done is checked, not claimed.", art: sceneEvidence, theme: "rose", col: "right", whole: true,
    states: [
      {
        h: "A lane saying it is done is not proof",
        p: `Done checks are agreed when the lane opens. Cataly runs them and reports what passed and what remains unverified. <a href="${docs.lanes}#done-checks">How Cataly checks a lane is done</a>`,
        art: objects.art.proof,
      },
    ],
  },
  {
    id: "control", title: "You stay in control.", art: sceneApproval, theme: "ink", col: "left",
    states: [
      {
        h: "Permission is not proof",
        p: "Cataly asks in your room before it deploys, merges, publishes, deletes or spends. Approving lets it try; the release still has to pass its checks.",
        art: controlArt,
      },
    ],
  },
  {
    id: "ops", title: "One quiet room for status.", art: sceneOps, theme: "wine", col: "right",
    states: [
      {
        h: "Only post what changed",
        p: "Watch jobs stay quiet until something matters, then post it in #cataly-ops. Play this example watch, or jump to any time on the tape.",
        art: `<div class="example-log" data-control-log hidden></div>${operations.art.ops}`,
      },
    ],
  },
  {
    id: "workers", title: "More machines, one hub.", art: sceneEnvironment, theme: "dusk", col: "left",
    states: [
      {
        h: "Other machines become workers",
        p: "One hub and one bot can use other machines as workers over SSH. If a worker is offline the lane waits; if the connection drops, the same session resumes.",
        art: operations.art.workers,
      },
    ],
  },
];

export const install = {
  command: "npm install --global cataly",
  guide: docs.quickstart,
  source: "https://github.com/vntrevx/Cataly",
};
