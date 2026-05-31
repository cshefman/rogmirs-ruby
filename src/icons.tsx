import {
  IconBarbell,
  IconFlame,
  IconMountain,
  IconPaw,
  IconRobot,
  IconShield,
  type IconProps,
} from "@tabler/icons-react";
import type { FC } from "react";

/** Map a power's icon name (powers.ts) to its Tabler icon component. */
export const POWER_ICONS: Record<string, FC<IconProps>> = {
  mountain: IconMountain,
  shield: IconShield,
  robot: IconRobot,
  barbell: IconBarbell,
  paw: IconPaw,
  flame: IconFlame,
};
