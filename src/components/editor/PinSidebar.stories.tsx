import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { PinSidebar } from "./PinSidebar";
import { PARK_ICON_BODY, samplePins } from "@/stories/fixtures";

const meta = {
  title: "Editor/PinSidebar",
  component: PinSidebar,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div className="flex h-screen justify-end bg-canvas">
        <Story />
      </div>
    ),
  ],
  args: {
    pin: samplePins[0],
    allCategories: ["Activities", "Facilities"],
    onUpdate: fn(async () => {}),
    onDelete: fn(),
    onClose: fn(),
    isMoving: false,
    onToggleMoving: fn(),
  },
} satisfies Meta<typeof PinSidebar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const EditingPin: Story = {};

export const NoSelection: Story = { args: { pin: null } };

export const WithGalleryIcon: Story = {
  args: { pin: { ...samplePins[2], iconName: "filled/park", iconBody: PARK_ICON_BODY } },
};

export const MovingPin: Story = { args: { isMoving: true } };

export const UnsavedChanges: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const title = canvas.getByLabelText("Title");
    await userEvent.clear(title);
    await userEvent.type(title, "Welcome Center");
    await expect(await canvas.findByText("Unsaved")).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: /save changes/i }));
    await waitFor(() => expect(args.onUpdate).toHaveBeenCalledWith("pin-1", expect.objectContaining({ title: "Welcome Center" })));
  },
};

export const SaveFails: Story = {
  args: {
    onUpdate: fn(async () => {
      throw new Error("Couldn't save the pin");
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText("Title"), "!");
    await userEvent.click(canvas.getByRole("button", { name: /save changes/i }));
    await expect(await canvas.findByText("Couldn't save the pin")).toBeInTheDocument();
  },
};
