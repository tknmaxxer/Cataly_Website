import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, userEvent, within } from 'storybook/test';
import Sheet from '../../src/components/Sheet';

const meta = { title: 'Instruments/Work', component: Sheet, parameters: { layout: 'fullscreen' } } satisfies Meta<typeof Sheet>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Lanes: Story = {
  args: { id: 'lanes' },
  play: async ({ canvasElement }) => {
    const slider = within(canvasElement).getByRole('slider', { name: 'Cross-section depth' });
    await fireEvent.input(slider, { target: { value: '3' } });
    await expect(slider).toHaveAttribute('aria-valuetext', '4 of 4: Thread');
    await expect(slider.closest('.fg-chapter')).toHaveStyle({ '--depth': '3' });
  },
};
export const Evidence: Story = {
  args: { id: 'proof' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const lens = canvas.getByRole('button', { name: 'Hold to inspect the example report' });
    await userEvent.tab();
    await expect(lens).toHaveFocus();
    await fireEvent.keyDown(lens, { key: 'Enter' });
    await expect(canvas.getByText('Unverified')).toBeVisible();
    await fireEvent.keyUp(lens, { key: 'Enter' });
    await expect(canvas.getByText('Unverified')).not.toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Pin report' }));
    await expect(canvas.getByRole('button', { name: 'Unpin report' })).toHaveAttribute('aria-pressed', 'true');
    await expect(canvas.getByText('Unverified')).toBeVisible();
  },
};
export const Approval: Story = {
  args: { id: 'control' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const status = canvas.getByRole('status');
    await userEvent.click(canvas.getByRole('button', { name: 'Approve' }));
    await expect(status).toHaveTextContent('Post-deploy /health check failed: HTTP 503');
    await userEvent.click(canvas.getByRole('button', { name: 'Reset' }));
    await expect(status).toHaveTextContent('Awaiting decision');
    await userEvent.click(canvas.getByRole('button', { name: 'Hold' }));
    await expect(status).toHaveTextContent('No deploy attempt. No /health check ran.');
  },
};
export const Ops: Story = {
  args: { id: 'ops' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /09:10/ }));
    await expect(canvasElement.querySelector('.ci-time')).toHaveTextContent('09:10');
    await expect(canvas.getByRole('status')).toHaveTextContent('pull request has merged');
  },
};
export const Workers: Story = {
  args: { id: 'workers' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Lane out' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Remote' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Remote offline. Lane waiting; no session started.');
    await userEvent.click(canvas.getByRole('button', { name: 'Restore remote' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Remote online. Session 1 running on remote.');
  },
};
