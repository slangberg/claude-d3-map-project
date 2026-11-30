import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Trash2Icon } from "lucide-react";
import { DeleteMapDialog } from "./DeleteMapDialog";
import { Button } from "@/components/ui/button";

const meta = {
  title: "App/DeleteMapDialog",
  component: DeleteMapDialog,
  args: { mapId: "map-1", mapTitle: "Riverside Park" },
} satisfies Meta<typeof DeleteMapDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Click the trigger to open. Confirming calls DELETE /api/maps/[id]. */
export const WithTrigger: Story = {
  args: {
    trigger: (
      <Button variant="destructive">
        <Trash2Icon /> Delete map
      </Button>
    ),
  },
};

export const Open: Story = {
  args: { open: true },
};
