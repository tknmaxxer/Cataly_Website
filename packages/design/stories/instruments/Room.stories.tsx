import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, spyOn, userEvent, within } from 'storybook/test';
import Sheet from '../../src/components/Sheet';

const meta = {
  title: 'Instruments/Room',
  component: Sheet,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Sheet>;
export default meta;
type Story = StoryObj<typeof meta>;

export const InstallPick: Story = {
  args: { id: 'get-started', beat: 0 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('radio', { name: 'Script' }));
    await userEvent.click(canvas.getByRole('radio', { name: 'npm' }));
    await expect(canvas.getByText('npm install --global cataly')).toBeVisible();
    await userEvent.click(canvas.getByRole('radio', { name: 'Bun' }));
    await expect(canvas.getByText('bun add --global cataly')).toBeVisible();
    await expect(canvas.getByText('npm install --global cataly')).not.toBeVisible();
    const write = spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
    try {
      const copy = canvas.getByRole('button', { name: 'Copy command: Bun' });
      await userEvent.click(copy);
      await expect(write).toHaveBeenCalledWith('bun add --global cataly');
      await expect(copy).toHaveTextContent('Copied');
    } finally {
      write.mockRestore();
    }
  },
};

export const InstallFit: Story = {
  args: { id: 'get-started', beat: 1 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const status = canvas.getByRole('status');
    await expect(status).toHaveTextContent('Linux on x86_64');
    await userEvent.click(canvas.getByRole('radio', { name: 'macOS' }));
    await userEvent.click(canvas.getByRole('radio', { name: 'arm64' }));
    await expect(status).toHaveTextContent('macOS on arm64 (Apple silicon)');
    await expect(status).toHaveTextContent('Passes the same tests');
    await userEvent.click(canvas.getByRole('radio', { name: 'Windows' }));
    await expect(status).toHaveTextContent('Not supported');
  },
};

export const RequestBrief: Story = {
  args: { id: 'example', beat: 0 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const goal = canvas.getByRole('textbox', { name: 'What should change?' });
    await userEvent.clear(goal);
    await userEvent.type(goal, 'Fix the login retry.');
    await userEvent.click(canvas.getByRole('button', { name: 'Seal brief' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Sealed goal: Fix the login retry.');
    await expect(canvas.getByRole('link', { name: 'Route this brief' })).toBeVisible();
  },
};

export const RequestSentence: Story = {
  args: { id: 'example', beat: 1 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const proof = canvas.getByRole('button', { name: /show the test results/ });
    await userEvent.click(proof);
    await expect(proof).toHaveAttribute('aria-pressed', 'true');
    await expect(canvas.getByRole('complementary')).toHaveTextContent('Name the test that ran and what it showed.');
  },
};

export const Room: Story = {
  args: { id: 'channels' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('radio', { name: 'Telegram' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('From #cataly on Telegram');
  },
};
