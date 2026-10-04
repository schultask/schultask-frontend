import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import { Badge } from "./badge";

const meta = {
  component: Badge,
  tags: ["ai-generated"],
  args: { children: "New" },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("New")).toBeVisible();
  },
};

export const Secondary: Story = { args: { variant: "secondary", children: "Draft" } };
export const Destructive: Story = { args: { variant: "destructive", children: "Overdue" } };
export const Outline: Story = { args: { variant: "outline", children: "Archived" } };
