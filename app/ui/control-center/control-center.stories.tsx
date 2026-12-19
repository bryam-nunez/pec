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

// Synthetic reports at six positions from the 16 December recording.
const positions = [
  { latitude: 40.64007, longitude: -4.5857377 },
  { latitude: 36.499893, longitude: -6.2706466 },
  { latitude: 43.257153, longitude: -8.451004 },
  { latitude: 41.109867, longitude: 1.2508173 },
  { latitude: 38.902294, longitude: -6.970805 },
  { latitude: 41.97972, longitude: 2.8161173 },
];
const sample = exampleFleet(positions.length);
const fleet = {
  ...sample,
  trains: sample.trains.map((train, index) => ({ ...train, ...positions[index] })),
};

export const TrainPositions: Story = {
  args: { fleet },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("contentinfo")).toHaveTextContent("6 trains");
    await expect(canvas.getByRole("main", { name: "Railway map" })).toBeVisible();
  },
};

export const Reconnecting: Story = {
  args: { fleet, warning: "Reconnecting…" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("contentinfo")).toHaveTextContent("6 trains · Reconnecting…");
  },
};
