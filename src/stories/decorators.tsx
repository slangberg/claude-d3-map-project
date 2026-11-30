import type { Decorator } from "@storybook/nextjs-vite";
import { ThemeProvider } from "next-themes";
import { SAMPLE_MAP_IMAGE } from "./fixtures";

/** Gives components that read `useTheme()` a real provider. */
export const withThemeProvider: Decorator = (Story) => (
  <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
    <Story />
  </ThemeProvider>
);

/** A map-sized, relatively positioned box with the sample map behind, for floating canvas overlays. */
export const withMapCanvas: Decorator = (Story) => (
  <div
    className="relative h-[460px] w-[720px] overflow-hidden rounded-xl border bg-canvas bg-cover bg-center"
    style={{ backgroundImage: `url("${SAMPLE_MAP_IMAGE}")` }}
  >
    <Story />
  </div>
);

/** Fixed-width column, e.g. for sidebars and forms. */
export const withWidth = (width: number): Decorator =>
  function WithWidth(Story) {
    return (
      <div style={{ width }}>
        <Story />
      </div>
    );
  };
