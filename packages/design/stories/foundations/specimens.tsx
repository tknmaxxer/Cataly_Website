import { useEffect, useState, type CSSProperties } from 'react';
import catalog from '../../generated/catalog.generated.json';

export function TypographySpecimen() {
  return <section className="foundation">
    {['display', 'title', 'lead', 'subhead', 'body', 'small', 'caption', 'code', 'numeral'].map((role) => (
      <div key={role} className="foundation-type">
        <code>{role}</code>
        <p style={{
          fontFamily: `var(--type-${role}-family)`,
          fontSize: `var(--type-${role}-size)`,
          fontWeight: `var(--type-${role}-weight)`,
          lineHeight: `var(--type-${role}-height)`,
          letterSpacing: `var(--type-${role}-tracking)`,
        } as CSSProperties}>Give it an outcome.</p>
        <p lang="ko" style={{
          fontFamily: `var(--type-${role}-family)`,
          fontSize: `var(--type-${role}-size)`,
          fontWeight: `var(--type-${role}-weight)`,
          lineHeight: `var(--type-${role}-height)`,
          letterSpacing: `var(--type-${role}-tracking)`,
        } as CSSProperties}>요청에서 검증까지.</p>
      </div>
    ))}
  </section>;
}

export function ColorContrast() {
  const [ratios, setRatios] = useState<Record<string, string>>({});
  // The pairs DESIGN.md states; the browser recomputes them from the tokens.
  const pairs = [
    ['light', 'ink'], ['light-muted', 'ink'], ['light', 'wine'], ['light', 'dusk'],
    ['light', 'crimson'], ['apricot', 'crimson'], ['paper-ink', 'rose'], ['rose-muted', 'rose'],
    ['ruby-deep', 'rose'], ['paper-ink', 'paper'], ['paper-quiet', 'paper'], ['ruby', 'ink'],
    ['ink', 'ruby'], ['mint', 'ink'],
  ];
  useEffect(() => {
    const probe = document.createElement('canvas').getContext('2d');
    if (!probe) return;
    const luminance = (name: string) => {
      probe.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim();
      probe.fillRect(0, 0, 1, 1);
      const rgb = Array.from(probe.getImageData(0, 0, 1, 1).data).slice(0, 3).map((channel) => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      });
      return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
    };
    setRatios(Object.fromEntries(pairs.map(([foreground, background]) => {
      const a = luminance(foreground);
      const b = luminance(background);
      return [`${foreground}/${background}`, ((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2)];
    })));
  }, []);
  return <ul className="foundation">
    {pairs.map(([foreground, background]) => (
      <li key={foreground + background}>
        <span className="foundation-contrast" style={{ color: `var(--color-${foreground})`, background: `var(--color-${background})` }}>
          {foreground} on {background}
        </span>{' '}{ratios[`${foreground}/${background}`] ?? 'Measuring'}:1
      </li>
    ))}
  </ul>;
}

export function MotionSpecimen() {
  const [replay, setReplay] = useState(0);
  return <section className="foundation">
    <h1>Motion</h1>
    <p>Replay the entrance. Reduced motion presents the final state immediately.
      Scroll remains native throughout the system.</p>
    <button className="foundation-button" onClick={() => setReplay(replay + 1)}>Replay entrance</button>
    <div className="foundation-motion-track">
      <p key={replay} className="foundation-motion-subject">From request to proof.</p>
    </div>
    <dl>{catalog.motion.map((token) => (
      <div key={token.path}><dt>{token.path}</dt><dd>{String(token.resolved)}</dd></div>
    ))}</dl>
  </section>;
}
