import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { PasswordInput } from "./PasswordInput";
import { Field, FieldLabel } from "@/components/ui/field";
import { withWidth } from "@/stories/decorators";

const meta = {
  title: "Forms/PasswordInput",
  component: PasswordInput,
  decorators: [
    withWidth(300),
    (Story) => (
      <Field>
        <FieldLabel htmlFor="password">Password</FieldLabel>
        <Story />
      </Field>
    ),
  ],
  args: { id: "password", label: "Password", defaultValue: "correct-horse-battery" },
} satisfies Meta<typeof PasswordInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Hidden: Story = {};

export const Revealed: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /show password/i }));
    await waitFor(() => expect(canvas.getByLabelText("Password", { selector: "input" })).toHaveAttribute("type", "text"));
  },
};

export const Invalid: Story = {
  args: { "aria-invalid": true },
};
