import type { Transition, Variants } from "motion/react";

export const springPop = {
  type: "spring",
  stiffness: 520,
  damping: 28,
  mass: 0.7,
} satisfies Transition;

export const springBouncy = {
  type: "spring",
  stiffness: 360,
  damping: 18,
  mass: 0.8,
} satisfies Transition;

export const springGentle = {
  type: "spring",
  stiffness: 220,
  damping: 25,
  mass: 0.9,
} satisfies Transition;

export const EASE_OUT = [0.16, 1, 0.3, 1] as const;

// Primary content variants animate transforms only. Starting at opacity 0
// would hide server-rendered content until hydration and delay FCP/LCP.
export const riseUp: Variants = {
  hidden: { y: 16 },
  show: { y: 0, transition: springGentle },
};

export const scaleUp: Variants = {
  hidden: { y: 18, scale: 0.94 },
  show: { y: 0, scale: 1, transition: springBouncy },
};

export const staggerChildren: Variants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.07,
      delayChildren: 0.04,
    },
  },
};
