import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";
import { SignInForm } from "./SignInForm";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const meta = {
  title: "Auth/SignInForm",
  component: SignInForm,
  decorators: [
    (Story) => (
      <Card className="w-sm">
        <CardHeader>
          <CardTitle className="text-lg">Welcome to Pinscape</CardTitle>
          <CardDescription>Sign in to create and edit your maps.</CardDescription>
        </CardHeader>
        <CardContent>
          <Story />
        </CardContent>
      </Card>
    ),
  ],
  args: { next: "/", methods: { google: false, apple: false, emailPassword: true } },
} satisfies Meta<typeof SignInForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const EmailOnly: Story = {};

export const AllMethods: Story = {
  args: { methods: { google: true, apple: true, emailPassword: true } },
};

export const SocialOnly: Story = {
  args: { methods: { google: true, apple: true, emailPassword: false } },
};

export const SignUpPasswordMismatch: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("tab", { name: "Create account" }));
    await userEvent.type(canvas.getByLabelText("Password", { selector: "input" }), "correct-horse");
    await userEvent.type(canvas.getByLabelText("Confirm password", { selector: "input" }), "battery-staple");
    await expect(await canvas.findByText(/passwords don.t match/i)).toBeInTheDocument();
  },
};
