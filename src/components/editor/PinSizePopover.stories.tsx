import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn, userEvent, within } from "storybook/test";
import { PinSizePopover } from "./PinSizePopover";

const meta = {
  title: "Editor/PinSizePopover",
  component: PinSizePopover,
  args: { pinSize: 2, pinMaxSize: 2, onChange: fn(), onCommit: fn() },
  render: function Render(args) {
    const [values, setValues] = useState({ pinSize: args.pinSize, pinMaxSize: args.pinMaxSize });
    return (
      <PinSizePopover
        {...args}
        {...values}
        onChange={(patch) => {
          setValues((v) => ({ ...v, ...patch }));
          args.onChange(patch);
        }}
      />
    );
  },
} satisfies Meta<typeof PinSizePopover>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

export const Open: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: /pin size/i }));
  },
};
