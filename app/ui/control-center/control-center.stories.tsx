import type { Meta, StoryObj } from "@storybook/react-vite";
import { GeoJSONSource } from "maplibre-gl";
import { expect, spyOn, waitFor, within } from "storybook/test";
import type { FleetSnapshot } from "@/app/interfaces/fleet";
import { ControlCenter } from "./control-center";
import { exampleFleet } from "./example-fleet";

const meta = {
  title: "Control Center/Workspace",
  component: ControlCenter,
  args: { fleet: null },
} satisfies Meta<typeof ControlCenter>;

export default meta;
type Story = StoryObj<typeof meta>;

async function checkAlignment(
  map: HTMLElement,
  assistant: HTMLElement,
  header: HTMLElement,
  footer: HTMLElement,
): Promise<void> {
  const area = map.getBoundingClientRect();
  const panel = assistant.getBoundingClientRect();

  const top = header.getBoundingClientRect();
  const bottom = footer.getBoundingClientRect();
  await expect(bottom.height).toBe(top.height);
  await expect(panel.left).toBe(area.right);
  await expect(top.left).toBeGreaterThan(0);
  await expect(panel.left - top.right).toBeCloseTo(top.left, 0);
  await expect(bottom.right).toBe(top.right);
  const surface = map.querySelector(".map-surface")?.getBoundingClientRect();
  await expect(surface?.left).toBe(0);
  await expect(surface?.right).toBeCloseTo(window.innerWidth, 0);
  await expect(surface?.height).toBeCloseTo(window.innerHeight, 0);
  await expect(panel.top).toBe(top.top);
  const title = within(assistant).getByRole("heading", { name: "AI assistant" });
  await expect(title.parentElement?.getBoundingClientRect().bottom).toBe(top.bottom);
  const input = within(assistant).getByRole("textbox", { name: "Question for the assistant" });
  await expect(input.parentElement?.getBoundingClientRect().top).toBe(bottom.top);
  await expect(panel.bottom).toBe(bottom.bottom);
}

export const Preview: Story = {
  play: async ({ canvas, userEvent }) => {
    const map = canvas.getByRole("main", { name: "Railway map" });
    if (!window.matchMedia("(min-width: 48rem)").matches) {
      await expect(canvas.getByRole("button", { name: "Open AI assistant" })).toBeVisible();
      return;
    }
    const assistant = canvas.getByRole("complementary", { name: "AI assistant" });
    const header = canvas.getByRole("banner");
    const footer = canvas.getByRole("contentinfo");
    await expect(header).toHaveTextContent("Rail control center");
    await expect(footer).toHaveTextContent("Waiting for fleet data…");
    await expect(map).toBeVisible();
    await expect(assistant).toBeVisible();
    await checkAlignment(map, assistant, header, footer);
    const toggle = canvas.getByRole("button", { name: "Collapse AI assistant" });
    await userEvent.click(toggle);
    await expect(assistant).not.toBeVisible();
    await expect(map.clientWidth).toBe(window.innerWidth);
    await userEvent.click(canvas.getByRole("button", { name: "Expand AI assistant" }));
    await expect(assistant).toBeVisible();
    await checkAlignment(map, assistant, header, footer);
  },
};

export const Phone: Story = {
  ...Preview,
  globals: { viewport: { value: "mobile1", isRotated: false } },
};

export const PhoneSettings: Story = {
  ...Phone,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Open AI assistant" }));
    const gear = canvas.getByRole("button", { name: "Model settings" });
    await userEvent.click(gear);
    const dialog = canvas.getByRole("dialog", { name: "Model settings" });
    await expect(dialog).toBeVisible();
    await userEvent.keyboard("f");
    await expect(canvas.queryByRole("complementary", { name: "Filters" })).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: "Close model settings" }));
    await expect(gear).toBeVisible();
  },
};

export const TrainStops: Story = {
  args: { fleet: exampleFleet(2) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Filters" }));
    const stops = canvas.getByRole("button", { name: "Train stops" });
    await expect(stops).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(stops);
    await expect(stops).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(canvas.getByRole("button", { name: "Service" }));
    await expect(stops).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(stops);
    const field = canvas.getByRole("combobox", { name: "Train stops" });
    await userEvent.type(field, "nonexistentstation");
    await expect(canvas.getByText("No matching stops")).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect(field).toHaveValue("");
    await userEvent.keyboard("{Escape}");
    await expect(field).not.toBeInTheDocument();
  },
};

export const EmptyFleet: Story = {
  args: { fleet: exampleFleet(0) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("contentinfo")).toHaveTextContent("0 trains");
    await expect(canvas.getByRole("main", { name: "Railway map" })).toBeVisible();
  },
};

// Synthetic reports at positions from the 16 December recording.
const cadiz = { latitude: 36.499893, longitude: -6.2706466 };
const positions = [
  { latitude: 40.64007, longitude: -4.5857377 },
  cadiz,
  { latitude: 43.257153, longitude: -8.451004 },
  { latitude: 41.109867, longitude: 1.2508173 },
  { latitude: 38.902294, longitude: -6.970805 },
  { latitude: 41.97972, longitude: 2.8161173 },
];

function fleetAt(points: typeof positions, delays: (number | null)[] = []): FleetSnapshot {
  const sample = exampleFleet(points.length);
  return {
    ...sample,
    trains: sample.trains.map((train, index) => ({
      ...train,
      ...points[index],
      delayMinutes: delays[index] ?? null,
    })),
  };
}

const fleet = fleetAt(positions);

export const TrainPositions: Story = {
  args: { fleet },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("contentinfo")).toHaveTextContent("6 trains");
    await expect(canvas.getByRole("main", { name: "Railway map" })).toBeVisible();
  },
};

// Zoom into Madrid to split four reports into a group of three and one train.
const shared = { latitude: 40.40654, longitude: -3.6895106 };
const nearby = { latitude: 40.47113, longitude: -3.6828332 };
const clustered = [shared, shared, shared, nearby, cadiz];

export const UnknownDelays: Story = {
  args: { fleet: fleetAt(clustered) },
};

const labels = [
  { line: "C4", productName: "Cercanías", productColor: "#e12e3a", destinationName: "Parla" },
  {
    line: "C2",
    productName: "Cercanías",
    productColor: "#e12e3a",
    destinationName: "Guadalajara",
    nextStationName: "Meco",
  },
  { productName: "Alvia", productColor: "#5b064b", destinationName: "Madrid" },
  {},
  { productName: "Media Distancia", productColor: "#5b064b", destinationName: "Sevilla" },
];
const sample = fleetAt(clustered, [0, 7, 1, null, 11]);
const labeled = {
  ...sample,
  trains: sample.trains.map((train, index) => ({ ...train, ...labels[index] })),
};

async function openStationChoices(map: GeoJSONSource["map"]): Promise<void> {
  map.jumpTo({ center: [shared.longitude, shared.latitude], zoom: 14.5 });
  await waitFor(
    async () => {
      const groups = map.queryRenderedFeatures({ layers: ["train-clusters"] });
      await expect(groups.some((group) => group.properties.point_count === 3)).toBe(true);
    },
    { timeout: 20000 },
  );
  map.fire("click", { point: map.project([shared.longitude, shared.latitude]) });
}

async function waitForClusterMap(sources: unknown[]): Promise<GeoJSONSource["map"]> {
  return waitFor(
    async () => {
      const source = sources
        .filter((item) => item instanceof GeoJSONSource)
        .findLast((item) => item.id === "trains");
      if (!source) throw new Error("Waiting for train positions");
      const groups = source.map.queryRenderedFeatures({ layers: ["train-clusters"] });
      await expect(groups.some((group) => group.properties.point_count === 4)).toBe(true);
      return source.map;
    },
    { timeout: 30000 },
  );
}

export const TrainClusters: Story = {
  args: { fleet: labeled },
  play: async ({ canvas, mount, step, userEvent }) => {
    // The count lives on the WebGL canvas. Observe the real source to query it.
    const updates = spyOn(GeoJSONSource.prototype, "setData");
    try {
      await mount();
      await expect(canvas.getByRole("contentinfo")).toHaveTextContent("5 trains");
      const map = await waitForClusterMap(updates.mock.contexts);
      const point = map.project([shared.longitude, shared.latitude]);
      await step("Preview the Madrid group and the Cádiz train", async () => {
        map.fire("mousemove", { point });
        const preview = await canvas.findByRole("tooltip");
        await expect(preview).toHaveTextContent("4 trains");
        await expect(preview).toHaveTextContent("2 running late");
        await expect(preview).toHaveTextContent("Worst delay 7 min");
        map.fire("mousemove", { point: map.project([cadiz.longitude, cadiz.latitude]) });
        const individual = await canvas.findByRole("tooltip");
        await expect(individual).toHaveTextContent(/Media Distancia.*Sevilla.*11 min late.*00005/);
        const band = canvas.getByRole("button", { name: /6–15 min late ·/ });
        await waitFor(async () => expect(band).toHaveTextContent("+11 min"));
        map.fire("mouseout", { originalEvent: new MouseEvent("mouseout") });
        await expect(canvas.queryByRole("tooltip")).not.toBeInTheDocument();
        await waitFor(async () => expect(band).not.toHaveTextContent("+11 min"));
      });

      await step("Open a train card while keeping the assistant visible", async () => {
        await openStationChoices(map);
        const list = await canvas.findByRole("list", { name: "Trains at this position" });
        const assistant = canvas.getByRole("complementary", { name: "AI assistant" });
        const train = within(list).getByRole("button", { name: /00002/ });
        await expect(train).toHaveTextContent(/C2.*Guadalajara.*Meco.*7 min late/);
        await userEvent.click(train);
        const card = canvas.getByRole("complementary", { name: /C2.*Guadalajara/ });
        await expect(canvas.getByRole("main")).toContainElement(card);
        await expect(assistant).toBeVisible();
        await userEvent.click(canvas.getByRole("button", { name: "Close train details" }));
        await expect(card).not.toBeInTheDocument();
      });
    } finally {
      updates.mockRestore();
    }
  },
};

export const Reconnecting: Story = {
  args: { fleet, warning: "Reconnecting…" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("contentinfo")).toHaveTextContent("Reconnecting…");
  },
};
