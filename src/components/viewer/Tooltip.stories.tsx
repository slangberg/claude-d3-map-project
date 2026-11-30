import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { Tooltip } from "./Tooltip";
import { samplePins } from "@/stories/fixtures";
import { withMapCanvas } from "@/stories/decorators";

/** The pin details card shown when a viewer clicks a pin. */
const meta = {
  title: "Map/PinTooltip",
  component: Tooltip,
  decorators: [
    withMapCanvas,
    (Story) => (
      <>
        <span className="absolute top-[300px] left-[360px] size-4 -translate-1/2 rounded-full bg-blue-500 ring-2 ring-white" />
        <Story />
      </>
    ),
  ],
  args: { pin: samplePins[0], x: 360, y: 300, onClose: fn() },
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithCategoryAndContent: Story = {};

export const TitleOnly: Story = { args: { pin: { ...samplePins[0], category: "", content: "" } } };

export const LongContent: Story = {
  args: {
    pin: {
      ...samplePins[0],
      content:
        "The visitor center has maps, restrooms, a water refill station and bike rentals. Rangers lead a free walk every Saturday at 10am from the front steps.",
    },
  },
};
