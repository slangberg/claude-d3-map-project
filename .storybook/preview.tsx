import type { Preview } from "@storybook/nextjs-vite";
import { withThemeByClassName } from "@storybook/addon-themes";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import "../src/app/globals.css";

const preview: Preview = {
  parameters: {
    // App Router hooks (useRouter, usePathname) work in stories
    nextjs: { appDirectory: true },
    layout: "centered",
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    a11y: { test: "todo" },
  },
  decorators: [
    // Matches the app: dark by default, switchable from the toolbar
    withThemeByClassName({ themes: { dark: "dark", light: "" }, defaultTheme: "dark" }),
    (Story) => (
      <TooltipProvider delayDuration={300}>
        <div className="font-sans text-foreground antialiased">
          <Story />
        </div>
        <Toaster position="bottom-center" />
      </TooltipProvider>
    ),
  ],
};

export default preview;
