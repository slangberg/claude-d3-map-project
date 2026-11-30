import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ThemeToggle } from "./ThemeToggle";
import { withThemeProvider } from "@/stories/decorators";

const meta = {
  title: "App/ThemeToggle",
  component: ThemeToggle,
  decorators: [withThemeProvider],
} satisfies Meta<typeof ThemeToggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
