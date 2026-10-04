import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import { getLevelProgress } from "@/lib/gamification-levels";
import { PointsLevelCard } from "./points-level-card";

const meta = {
  component: PointsLevelCard,
  tags: ["ai-generated"],
} satisfies Meta<typeof PointsLevelCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const MidLevel: Story = {
  args: { progress: getLevelProgress(820) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Level 3/)).toBeVisible();
  },
};

export const JustStarted: Story = { args: { progress: getLevelProgress(40) } };
export const MaxLevel: Story = { args: { progress: getLevelProgress(3000) } };
