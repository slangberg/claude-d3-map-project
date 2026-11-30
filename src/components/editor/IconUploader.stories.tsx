import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { IconUploader } from "./IconUploader";
import { PARK_ICON_BODY } from "@/stories/fixtures";
import { withWidth } from "@/stories/decorators";

const meta = {
  title: "Editor/IconUploader",
  component: IconUploader,
  decorators: [withWidth(288)],
  args: {
    currentIconUrl: null,
    iconName: null,
    iconBody: null,
    color: "#ef4444",
    outlineColor: "#ffffff",
    onUpload: fn(),
    onPickGallery: fn(),
    onClear: fn(),
  },
} satisfies Meta<typeof IconUploader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DefaultPin: Story = {};

export const GalleryIcon: Story = {
  args: { iconName: "filled/park", iconBody: PARK_ICON_BODY, color: "#22c55e" },
};

export const GalleryOpen: Story = {
  args: { iconName: "filled/park", iconBody: PARK_ICON_BODY, color: "#22c55e", defaultGalleryOpen: true },
};
