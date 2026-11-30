import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, screen, userEvent, within } from "storybook/test";
import { UserMenu } from "./UserMenu";
import { withThemeProvider } from "@/stories/decorators";

const meta = {
  title: "Auth/UserMenu",
  component: UserMenu,
  decorators: [withThemeProvider],
  args: { name: "Ada Lovelace", email: "ada@example.com" },
} satisfies Meta<typeof UserMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

export const Open: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: /account menu/i }));
    await expect(await screen.findByText("ada@example.com")).toBeInTheDocument();
  },
};

export const LongName: Story = {
  args: { name: "Bartholomew Montgomery-Fitzgerald", email: "bartholomew.montgomery-fitzgerald@example.org" },
};
