import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { BackgroundUploader } from "./BackgroundUploader";
import { withWidth } from "@/stories/decorators";

/** Drop or browse for an image. In Storybook the upload request fails (no API), which shows the error state. */
const meta = {
  title: "Editor/BackgroundUploader",
  component: BackgroundUploader,
  decorators: [withWidth(560)],
  args: { onUpload: fn() },
} satisfies Meta<typeof BackgroundUploader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
