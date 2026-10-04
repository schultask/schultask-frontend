import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import type { GamificationBadge } from "@/types/shared";
import { BadgesGrid } from "./badges-grid";

const badges: GamificationBadge[] = [
  { id: "b1", label: "First lesson", icon: "check", unlocked: true },
  { id: "b2", label: "Fast learner", icon: "zap", unlocked: true },
  { id: "b3", label: "Sharpshooter", icon: "target", unlocked: false },
  { id: "b4", label: "Rising star", icon: "star", unlocked: false },
  { id: "b5", label: "Top performer", icon: "award", unlocked: false },
  { id: "b6", label: "Champion", icon: "medal", unlocked: false },
];

const meta = {
  component: BadgesGrid,
  tags: ["ai-generated"],
  args: { badges },
} satisfies Meta<typeof BadgesGrid>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Mixed: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("2 of 6 unlocked.")).toBeVisible();
  },
};

export const AllUnlocked: Story = { args: { badges: badges.map((b) => ({ ...b, unlocked: true })) } };
export const NoneUnlocked: Story = { args: { badges: badges.map((b) => ({ ...b, unlocked: false })) } };
