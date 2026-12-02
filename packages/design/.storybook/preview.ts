import { createElement } from 'react';
import type { Preview } from '@storybook/react-vite';
import '../generated/tokens.css';
import '../src/assets/fonts.css';
import '../stories/foundations/specimens.css';

const preview: Preview = {
  parameters: {
    layout: 'fullscreen',
    a11y: { test: 'error' },
    viewport: {
      options: {
        phone: { name: 'Phone · 390', styles: { width: '390px', height: '844px' } },
        tablet: { name: 'Tablet · 768', styles: { width: '768px', height: '1024px' } },
        desktop: { name: 'Desktop · 1440', styles: { width: '1440px', height: '1000px' } },
      },
    },
  },
  globalTypes: {
    reducedMotion: {
      description: 'Motion preference for all specimens',
      toolbar: {
        title: 'Motion',
        items: [
          { value: 'user', title: 'Use device preference' },
          { value: 'reduce', title: 'Reduce motion' },
        ],
      },
    },
  },
  initialGlobals: { reducedMotion: 'user' },
  decorators: [
    (Story, context) => createElement('div', {
      className: 'cataly-specimen',
      'data-reduced-motion': context.globals.reducedMotion,
    }, createElement(Story)),
  ],
};

export default preview;
