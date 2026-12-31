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

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: springGentle },
};

export const scaleIn: Variants = {
  hidden: { opacity: 0, y: 18, scale: 0.94 },
  show: { opacity: 1, y: 0, scale: 1, transition: springBouncy },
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
