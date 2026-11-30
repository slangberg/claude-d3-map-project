import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { ColorSwatchPicker } from "./ColorSwatchPicker";
import { PRESET_COLORS } from "@/components/editor/PinSidebar";

const meta = {
  title: "Forms/ColorSwatchPicker",
  component: ColorSwatchPicker,
  args: { label: "Pin colour", presets: PRESET_COLORS, value: "#3b82f6", onChange: fn() },
  // Keep the selection in sync while clicking around
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return (
      <ColorSwatchPicker
        {...args}
        value={value}
        onChange={(c) => {
          setValue(c);
          args.onChange(c);
        }}
      />
    );
  },
} satisfies Meta<typeof ColorSwatchPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PinColour: Story = {};

export const CustomColourSelected: Story = { args: { value: "#14b8a6" } };

export const OutlineWithNone: Story = {
  args: { label: "Outline colour", presets: ["#ffffff", "#000000"], allowNone: true, value: null },
};

export const Disabled: Story = { args: { disabled: true } };
