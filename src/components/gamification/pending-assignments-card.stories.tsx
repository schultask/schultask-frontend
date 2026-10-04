import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import type { AssignmentTarget, Course } from "@/types/shared";
import { PendingAssignmentsCard } from "./pending-assignments-card";

function makeCourse(overrides: Partial<Course>): Course {
  return {
    id: "course-1",
    orgId: "org-1",
    title: "Untitled course",
    description: null,
    status: "published",
    aiGenerated: false,
    thumbnailKey: null,
    createdBy: "user-1",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeTarget(id: string, courseTitle: string, dueDate: string | null): AssignmentTarget {
  return {
    assignmentId: id,
    userId: "user-1",
    assignment: {
      id,
      orgId: "org-1",
      courseId: `${id}-course`,
      dueDate,
      createdBy: "manager-1",
      createdAt: "2026-01-01T00:00:00.000Z",
      course: makeCourse({ id: `${id}-course`, title: courseTitle }),
    },
  };
}

const targets: AssignmentTarget[] = [
  makeTarget("a1", "Workplace Safety Refresher", "2026-11-15T00:00:00.000Z"),
  makeTarget("a2", "Data Privacy Fundamentals", null),
];

const meta = {
  component: PendingAssignmentsCard,
  tags: ["ai-generated"],
} satisfies Meta<typeof PendingAssignmentsCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { targets },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Workplace Safety Refresher")).toBeVisible();
  },
};

export const Empty: Story = { args: { targets: [] } };
