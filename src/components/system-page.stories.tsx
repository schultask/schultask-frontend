import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";
import ErrorPage from "@/app/error";

// Figma "System · 500 Something went wrong" (node 87:1015). The 404 page needs the auth
// context and is checked in the mock-mode app instead.
const meta = {
  title: "System/500 page",
  component: ErrorPage,
  tags: ["ai-generated"],
  args: { error: Object.assign(new Error("boom"), { digest: "7f3a91c2" }), reset: fn() },
} satisfies Meta<typeof ErrorPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText("Something went wrong on our side")).toBeVisible();
    // Short error ID for support, no stack trace on the page.
    await expect(canvas.getByText(/Error ID\s+7F3A-91C2/)).toBeVisible();
    await expect(canvas.queryByText(/boom/)).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: /try again/i }));
    await expect(args.reset).toHaveBeenCalledTimes(1);
  },
};
