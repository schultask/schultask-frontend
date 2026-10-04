import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import { TopBar } from "./top-bar";

// Figma "Top bar" (node 50:1558) on a 1120px content width, date fixed to the design's.
const meta = {
  component: TopBar,
  tags: ["ai-generated"],
  args: { now: new Date(2026, 9, 3) },
  decorators: [(Story) => <div className="w-[1120px]"><Story /></div>],
} satisfies Meta<typeof TopBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("SATURDAY, 3 OCTOBER")).toBeVisible();
    await expect(canvas.getByRole("searchbox", { name: /search courses/i })).toBeVisible();
  },
};
export const WithUnread: Story = { args: { unreadCount: 2 } };
export const ManyUnread: Story = {
  args: { unreadCount: 14 },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("9+")).toBeVisible();
  },
};
