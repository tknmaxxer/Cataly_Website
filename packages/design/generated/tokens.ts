// Generated from DESIGN.md by design-tokens. Do not edit.
// Motion durations are milliseconds; colors and easings are resolved CSS values.
export const tokens = {
  "colors": {
    "accent": "#ff5b78",
    "action": "#fff6f1",
    "amber": "#f4b183",
    "apricot": "#ffd0a0",
    "canvas": "#1c131d",
    "crimson": "#5d0b20",
    "crimsonDeep": "#2a0812",
    "dusk": "#1f1833",
    "focus": "#ff5b78",
    "ink": "#1c131d",
    "light": "#fff6f1",
    "lightMuted": "#d9c4cb",
    "mint": "#8fe0b4",
    "mintDeep": "#1d6e46",
    "muted": "#d9c4cb",
    "onAction": "#1c131d",
    "paper": "#fff9f3",
    "paperInk": "#2a1420",
    "paperMark": "#e9d3cb",
    "paperQuiet": "#6b4a58",
    "rose": "#f3e7e1",
    "roseMuted": "#5e3d4f",
    "ruby": "#ff5b78",
    "rubyDeep": "#a80c2a",
    "shade": "#12060c",
    "stroke": "#e9d3cb",
    "text": "#fff6f1",
    "wine": "#2b1226"
  },
  "motion": {
    "duration": {
      "instant": 70,
      "long": 400,
      "medium": 240,
      "quick": 110,
      "short": 150,
      "signature": 1350
    },
    "easing": {
      "expressive": {
        "entrance": "cubic-bezier(.2,.7,.2,1)",
        "exit": "cubic-bezier(.5,0,.75,0)",
        "standard": "cubic-bezier(.4,0,.2,1)"
      },
      "productive": {
        "entrance": "cubic-bezier(0,0,.2,1)",
        "exit": "cubic-bezier(.4,0,1,1)",
        "standard": "cubic-bezier(.2,0,0,1)"
      }
    }
  }
} as const;
export type Tokens = typeof tokens;
export type MotionDuration = keyof Tokens['motion']['duration'];
export type ColorToken = keyof Tokens['colors'];
