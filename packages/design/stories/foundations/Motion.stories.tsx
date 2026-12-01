import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within, waitFor } from 'storybook/test';
import { MotionSpecimen } from './specimens';

const meta = {
  title: 'Foundations/Motion',
  component: MotionSpecimen,
} satisfies Meta<typeof MotionSpecimen>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Entrance: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Replay entrance' }));
    await waitFor(() => expect(canvas.getByText('From request to proof.')).toBeVisible());
  },
};

export const ReducedMotion: Story = {
  globals: { reducedMotion: 'reduce' },
  play: async ({ canvasElement }) => {
    const subject = within(canvasElement).getByText('From request to proof.');
    await expect(subject).toBeVisible();
    await expect(getComputedStyle(subject).animationName).toBe('none');
  },
};
