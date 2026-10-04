import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import { KpiCard } from "./kpi-card";

const meta = {
  component: KpiCard,
  tags: ["ai-generated"],
} satisfies Meta<typeof KpiCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { label: "Active learners", value: "428" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("428")).toBeVisible();
  },
};

export const Hero: Story = { args: { label: "Completion rate", value: "92%", hero: true } };
