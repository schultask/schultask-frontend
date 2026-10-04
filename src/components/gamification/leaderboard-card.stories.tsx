import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import type { LeaderboardEntry } from "@/types/shared";
import { LeaderboardCard } from "./leaderboard-card";

const entries: LeaderboardEntry[] = [
  { userId: "u1", userName: "Amina Hassan", points: 2840 },
  { userId: "u2", userName: "Liam Chen", points: 2310 },
  { userId: "u3", userName: "Priya Nair", points: 1975 },
  { userId: "u4", userName: "Jonas Weber", points: 1420 },
];

const meta = {
  component: LeaderboardCard,
  tags: ["ai-generated"],
  args: { entries, currentUserId: "u3" },
} satisfies Meta<typeof LeaderboardCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("1st place")).toBeVisible();
  },
};

export const CurrentUserIsTop: Story = { args: { entries, currentUserId: "u1" } };
