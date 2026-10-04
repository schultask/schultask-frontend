import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import { StatusBadge } from "./status-badge";

const meta = {
  component: StatusBadge,
  tags: ["ai-generated"],
} satisfies Meta<typeof StatusBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Draft: Story = {
  args: { status: "draft", children: "Draft" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Draft")).toBeVisible();
  },
};

export const Published: Story = { args: { status: "published", children: "Published" } };
export const NotStarted: Story = { args: { status: "not_started", children: "Not started" } };
export const InProgress: Story = { args: { status: "in_progress", children: "In progress" } };
export const Completed: Story = { args: { status: "completed", children: "Completed" } };
