import { useLayoutEffect, useRef } from 'react';
import '../fieldGuide/styles.css';
import { pageHtml, mountFieldGuide } from '../fieldGuide/fieldGuide.js';

/**
 * The whole homepage: the opening and eight chapters as sheets on one board,
 * a camera driven by native scroll, and the closing invitation to install.
 * The board is laid out before the first paint, so the unplaced sheets never
 * show (and never count as a layout shift).
 */
export default function Homepage() {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => mountFieldGuide(ref.current!), []);
  return <div ref={ref} className="fg fg-page" data-ground="dark" dangerouslySetInnerHTML={{ __html: pageHtml() }} />;
}
