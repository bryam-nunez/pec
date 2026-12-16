import type { Meta, StoryObj } from "@storybook/react-vite";
import Home from "@/app/page";

const meta = {
  title: "Starter/Home",
  component: Home,
} satisfies Meta<typeof Home>;

export default meta;

export const Default: StoryObj<typeof meta> = {};
