import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import { ThemeToggle, THEME_STORAGE_KEY } from "./theme-toggle";

const meta = {
  component: ThemeToggle,
  tags: ["ai-generated"],
} satisfies Meta<typeof ThemeToggle>;

export default meta;
type Story = StoryObj<typeof meta>;

// The button stays `invisible` until its mount effect syncs state — wait for
// it, then assert the aria-label flip on click (clicking toggles dark mode
// globally, so restore it after to keep the shared preview's reset honest).
export const ToggleToDark: Story = {
  play: async ({ canvas, userEvent }) => {
    const toggle = await canvas.findByRole("switch", { name: /switch to dark theme/i });
    await expect(toggle).toHaveAttribute("aria-checked", "false");

    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute("aria-label", "Switch to light theme");
    await expect(toggle).toHaveAttribute("aria-checked", "true");
    await expect(document.documentElement.classList.contains("dark")).toBe(true);

    await userEvent.click(toggle);
    document.documentElement.classList.remove("dark");
    localStorage.removeItem(THEME_STORAGE_KEY);
  },
};
