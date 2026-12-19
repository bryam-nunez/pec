import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { ControlCenter } from "./control-center";
import { exampleFleet } from "./example-fleet";

const meta = {
  title: "Control Center/Workspace",
  component: ControlCenter,
  args: { fleet: null },
} satisfies Meta<typeof ControlCenter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Preview: Story = {
  play: async ({ canvas }) => {
    const map = canvas.getByRole("main", { name: "Railway map" });
    const assistant = canvas.getByRole("complementary", { name: "Assistant" });
    const header = canvas.getByRole("banner");
    const footer = canvas.getByRole("contentinfo");
    await expect(header).toHaveTextContent("Rail control center");
    await expect(footer).toHaveTextContent("Waiting for fleet data…");
    await expect(map).toBeVisible();
    await expect(assistant).toBeVisible();
    const area = map.getBoundingClientRect();
    const panel = assistant.getBoundingClientRect();
    if (window.matchMedia("(min-width: 48rem)").matches) {
      const top = header.getBoundingClientRect();
      const bottom = footer.getBoundingClientRect();
      await expect(panel.left).toBe(area.right);
      await expect(panel.left).toBe(top.right);
      await expect(panel.left).toBe(bottom.right);
      await expect(panel.top).toBe(top.top);
      await expect(panel.bottom).toBe(bottom.bottom);
    } else {
      await expect(panel.top).toBe(area.bottom);
      await expect(panel.bottom).toBe(footer.getBoundingClientRect().top);
    }
  },
};

export const Phone: Story = {
  ...Preview,
  globals: { viewport: { value: "mobile1", isRotated: false } },
};

export const EmptyFleet: Story = {
  args: { fleet: exampleFleet(0) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("contentinfo")).toHaveTextContent("0 trains");
    await expect(canvas.getByRole("main", { name: "Railway map" })).toBeVisible();
  },
};

export const Reconnecting: Story = {
  args: { fleet: exampleFleet(102), warning: "Reconnecting…" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("contentinfo")).toHaveTextContent("102 trains · Reconnecting…");
  },
};
