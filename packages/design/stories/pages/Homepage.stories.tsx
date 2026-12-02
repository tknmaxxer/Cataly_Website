import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import Homepage from '../../src/components/Homepage';

const meta = {
  title: 'Pages/Homepage',
  component: Homepage,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Homepage>;
export default meta;
type Story = StoryObj<typeof meta>;

/** The full page at full length. Scroll the canvas to move the camera across the board. */
export const Full: Story = {
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(page.getByRole('heading', { name: 'Cataly', level: 1 })).toBeInTheDocument();
    await expect(page.getByRole('link', { name: 'Install' })).toBeVisible();
  },
};

/** The last stop: the whole board beside the invitation to install. */
export const Closing: Story = {
  play: async ({ canvasElement }) => {
    const stage = await waitFor(() => {
      const el = canvasElement.querySelector<HTMLElement>('.cv-stage[data-settled]');
      if (!el) throw new Error('board not ready');
      return el;
    });
    window.scrollTo(0, document.documentElement.scrollHeight);
    await waitFor(() => expect(stage.dataset.at).toBe('start'), { timeout: 5000 });
    const closing = canvasElement.querySelector<HTMLElement>('.fg-closing')!;
    await waitFor(() => expect(getComputedStyle(closing).opacity).toBe('1'));
    await expect(within(closing).getByRole('button', { name: 'Copy command: npm' })).toBeVisible();
  },
};
