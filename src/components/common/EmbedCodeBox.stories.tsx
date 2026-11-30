import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { userEvent, within } from "storybook/test";
import { EmbedCodeBox } from "./EmbedCodeBox";
import { withWidth } from "@/stories/decorators";

const meta = {
  title: "App/EmbedCodeBox",
  component: EmbedCodeBox,
  decorators: [withWidth(360)],
  args: { mapId: "bef75c79-f1df-4f9c-b07c-ce2aa99bcd5f" },
} satisfies Meta<typeof EmbedCodeBox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Embed: Story = {};

export const Link: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("tab", { name: "Link" }));
  },
};
