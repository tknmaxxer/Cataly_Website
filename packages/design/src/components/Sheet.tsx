import { useLayoutEffect, useRef } from 'react';
import '../fieldGuide/styles.css';
import { chapters } from '../fieldGuide/content.js';
import { sheetHtml, beats, mountInstruments } from '../fieldGuide/sheet.js';

export type SheetProps = {
  /** Chapter id from content.js, e.g. "get-started". */
  id: string;
  /** Which beat is live (0-based). */
  beat?: number;
};

/** One chapter sheet at rest, outside the board: for reviewing a scene and its instrument. */
export default function Sheet({ id, beat = 0 }: SheetProps) {
  const ref = useRef<HTMLDivElement>(null);
  const chapter = chapters.find(c => c.id === id);
  useLayoutEffect(() => {
    const root = ref.current!;
    const stop = mountInstruments(root);
    beats(root).forEach(b => b.set(beat));
    return stop;
  }, [id, beat]);
  if (!chapter) throw new Error(`Unknown chapter: ${id}`);
  return <div ref={ref} className="fg fg-solo" dangerouslySetInnerHTML={{ __html: sheetHtml(chapter) }} />;
}
