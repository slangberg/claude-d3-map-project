import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { ZoomControls } from "./ZoomControls";
import { withMapCanvas } from "@/stories/decorators";

const meta = {
  title: "Map/ZoomControls",
  component: ZoomControls,
  decorators: [withMapCanvas],
  args: { onZoomIn: fn(), onZoomOut: fn(), onReset: fn() },
} satisfies Meta<typeof ZoomControls>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
