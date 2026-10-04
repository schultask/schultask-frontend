import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import { Button } from "./button";

const meta = {
  component: Button,
  tags: ["ai-generated"],
  args: { children: "Continue" },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: /continue/i })).toBeVisible();
  },
};

export const Destructive: Story = { args: { variant: "destructive", children: "Delete course" } };
export const Outline: Story = { args: { variant: "outline", children: "Cancel" } };
export const Secondary: Story = { args: { variant: "secondary", children: "Save draft" } };
export const Ghost: Story = { args: { variant: "ghost", children: "Dismiss" } };
export const Link: Story = { args: { variant: "link", children: "View details" } };
export const Small: Story = { args: { size: "sm", children: "Small" } };
export const Large: Story = { args: { size: "lg", children: "Large" } };

// default variant uses bg-primary — rgb(79, 71, 229) in light mode
// (--primary in src/app/globals.css). Fails if Tailwind/global CSS didn't load.
export const CssCheck: Story = {
  args: { children: "Submit" },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: /submit/i });
    await expect(getComputedStyle(button).backgroundColor).toBe("rgb(79, 71, 229)");
  },
};
