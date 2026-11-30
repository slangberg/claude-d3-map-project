import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { IconGallery } from "./IconGallery";
import { withWidth } from "@/stories/decorators";

const never = () => new Promise<never>(() => {});
const failing = () => Promise.reject(new Error("Couldn't load the icon set"));

/** Material icon picker. Uses the real generated icon index (src/generated/icons). */
const meta = {
  title: "Editor/IconGallery",
  component: IconGallery,
  decorators: [withWidth(288)],
  args: { color: "#22c55e", selected: { style: "filled", name: "park" }, onPick: fn() },
} satisfies Meta<typeof IconGallery>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Loading: Story = { args: { load: never } };

export const LoadError: Story = { args: { load: failing } };
