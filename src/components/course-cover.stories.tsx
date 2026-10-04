import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CourseCover } from "./course-cover";

const meta = {
  component: CourseCover,
  tags: ["ai-generated"],
  args: { className: "h-40 w-64 rounded-lg" },
} satisfies Meta<typeof CourseCover>;

export default meta;
type Story = StoryObj<typeof meta>;

// aria-hidden decorative cover — no accessible content to assert, the
// deterministic color+icon mapping is the only thing worth varying.
export const CourseOne: Story = { args: { id: "course-onboarding-101" } };
export const CourseTwo: Story = { args: { id: "course-advanced-react" } };
export const CourseThree: Story = { args: { id: "course-security-basics" } };
