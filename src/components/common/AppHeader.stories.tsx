import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { EyeIcon, PlusIcon, Share2Icon } from "lucide-react";
import { AppHeader } from "./AppHeader";
import { ThemeToggle } from "./ThemeToggle";
import { UserMenu } from "@/components/auth/UserMenu";
import { Button } from "@/components/ui/button";
import { withThemeProvider } from "@/stories/decorators";

const meta = {
  title: "App/AppHeader",
  component: AppHeader,
  parameters: { layout: "fullscreen" },
  decorators: [withThemeProvider],
} satisfies Meta<typeof AppHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SignedOut: Story = {
  args: {
    children: (
      <>
        <ThemeToggle />
        <Button>Sign in</Button>
      </>
    ),
  },
};

export const SignedIn: Story = {
  args: {
    children: (
      <>
        <Button>
          <PlusIcon /> New map
        </Button>
        <UserMenu name="Ada Lovelace" email="ada@example.com" />
      </>
    ),
  },
};

export const WithPageTitle: Story = {
  args: {
    title: <span className="truncate text-sm font-medium">Riverside Park</span>,
    children: (
      <>
        <Button variant="outline" size="sm">
          <EyeIcon /> Preview
        </Button>
        <Button size="sm">
          <Share2Icon /> Share
        </Button>
      </>
    ),
  },
};
