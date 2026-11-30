import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { PinListPanel } from "./PinListPanel";
import { samplePins } from "@/stories/fixtures";
import { withMapCanvas } from "@/stories/decorators";

const meta = {
  title: "Map/PinListPanel",
  component: PinListPanel,
  decorators: [withMapCanvas],
  args: { pins: samplePins, selectedPinId: "pin-2", onPinSelect: fn() },
  render: function Render(args) {
    const [selected, setSelected] = useState(args.selectedPinId);
    return (
      <PinListPanel
        {...args}
        selectedPinId={selected}
        onPinSelect={(id) => {
          setSelected(id);
          args.onPinSelect(id);
        }}
      />
    );
  },
} satisfies Meta<typeof PinListPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

/** More than five pins shows the search box. */
export const WithSearch: Story = {};

export const FewPins: Story = { args: { pins: samplePins.slice(0, 3) } };

export const Empty: Story = { args: { pins: [], selectedPinId: null } };

export const Collapsed: Story = { args: { defaultOpen: false } };
