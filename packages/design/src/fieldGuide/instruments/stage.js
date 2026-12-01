// The instrument owns the decision; the stage owns its framing. Never infer
// an outcome from a click: a rejected input must not change the exposure.
export function frame(instrument, position) {
  instrument.closest('.fg-chapter').style.setProperty('--shot', position);
}
