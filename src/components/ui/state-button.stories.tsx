import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import { Copy, Send } from "lucide-react";
import { StateButton } from "./state-button";
import { useFeedbackAction } from "@/lib/use-feedback-action";

// Mirrors Figma "COMPONENTS · Feedback states" (node 40:1376): every state of
// the same control, in one place, for a side-by-side visual check.
const meta = {
  component: StateButton,
  tags: ["ai-generated"],
  args: { labels: { idle: "Mark complete", loading: "Saving…", success: "Done" } },
} satisfies Meta<typeof StateButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Idle: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: /mark complete/i })).toBeVisible();
  },
};
export const Loading: Story = { args: { state: "loading" } };
export const Success: Story = { args: { state: "success" } };
export const Failed: Story = { args: { state: "error" } };

export const DisabledWithReason: Story = {
  args: { disabledReason: "Submit the quiz first." },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: /mark complete/i })).toBeDisabled();
    await expect(canvas.getByText("Submit the quiz first.")).toBeVisible();
  },
};

export const SmallCopy: Story = {
  args: {
    size: "sm",
    idleIcon: <Copy className="size-3.5" aria-hidden />,
    labels: { idle: "Copy link", loading: "Copying…", success: "Copied" },
  },
};
export const SmallCopied: Story = { args: { ...SmallCopy.args, state: "success" } };
export const SmallResend: Story = {
  args: {
    size: "sm",
    idleIcon: <Send className="size-3.5" aria-hidden />,
    labels: { idle: "Resend invite", loading: "Sending…", success: "Invite sent" },
  },
};

function Demo({ fail }: { fail?: boolean }) {
  const { state, run } = useFeedbackAction(
    () => new Promise<void>((resolve, reject) => setTimeout(() => (fail ? reject(new Error("x")) : resolve()), 400)),
    { successMs: 500 },
  );
  return <StateButton state={state} labels={{ idle: "Save changes", loading: "Saving…", success: "Saved" }} onClick={run} />;
}

// The real transitions: idle → loading → success → idle.
export const LiveSuccess: Story = {
  render: () => <Demo />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /save changes/i }));
    await expect(await canvas.findByRole("button", { name: "Saved" })).toBeVisible();
  },
};

// Failure stays on the button with "Failed · Retry" (no toast).
export const LiveFailure: Story = {
  render: () => <Demo fail />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /save changes/i }));
    await expect(await canvas.findByRole("button", { name: "Failed · Retry" })).toBeVisible();
  },
};

// Same layout as the first Figma "Feedback card" (Mark complete): all four
// states stacked, for a screenshot comparison with node 40:1377.
export const FigmaCard: Story = {
  render: () => (
    <div className="flex w-[300px] flex-col gap-4 rounded-xl border border-border bg-card p-6">
      <div className="flex flex-col gap-0.5">
        <p className="text-base font-semibold text-foreground">Mark complete</p>
        <p className="text-[13px] text-muted-foreground">Lesson player</p>
      </div>
      {(["idle", "loading", "success", "error"] as const).map((state) => (
        <div key={state} className="flex flex-col gap-1">
          <p className="text-[10px] font-medium text-muted-foreground uppercase">{state}</p>
          <StateButton state={state} className="w-[168px]" labels={{ idle: "Mark complete", loading: "Saving…", success: "Done" }} />
        </div>
      ))}
      <p className="text-xs text-muted-foreground">Next lesson opens after Done.</p>
    </div>
  ),
};
