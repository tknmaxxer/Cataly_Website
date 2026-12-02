/** Static markup for the whole page; safe to render on a server. */
export function pageHtml(): string;
/** Wire the page rendered from `pageHtml()` inside `page`; returns cleanup. */
export function mountFieldGuide(page: HTMLElement): () => void;
/** Inline <head> script: decides the first-visit loader before the first paint. */
export const introGate: string;
