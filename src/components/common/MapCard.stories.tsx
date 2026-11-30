import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { MapCard } from "./MapCard";
import { sampleMap } from "@/stories/fixtures";
import { withWidth } from "@/stories/decorators";

const meta = {
  title: "App/MapCard",
  component: MapCard,
  decorators: [withWidth(300)],
  args: { map: sampleMap },
} satisfies Meta<typeof MapCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LongTitle: Story = {
  args: { map: { ...sampleMap, title: "Riverside Park & Botanical Gardens — Summer Events Guide 2026" } },
};

export const Grid: Story = {
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <div className="grid max-w-5xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Story />
        <MapCard map={{ ...sampleMap, id: "2", title: "Campus Tour" }} />
        <MapCard map={{ ...sampleMap, id: "3", title: "Festival Grounds" }} />
      </div>
    ),
  ],
};
