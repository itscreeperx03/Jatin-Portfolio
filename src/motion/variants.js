/**
 * Shared Framer Motion transitions, easings, and variants.
 */
export const EASE_OUT_EXPO = [0.16, 1, 0.3, 1];

export const SPRING_SNAPPY = {
  type: "spring",
  stiffness: 420,
  damping: 28,
};

export const SPRING_PARALLAX = {
  stiffness: 160,
  damping: 22,
  mass: 0.6,
};

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.15,
};

export const heroContainerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.06,
    },
  },
};

export const heroItemVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.65,
      ease: EASE_OUT_EXPO,
    },
  },
};

export const heroArtVariants = {
  hidden: { opacity: 0, y: 16, scale: 0.94 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.8,
      delay: 0.18,
      ease: EASE_OUT_EXPO,
    },
  },
};

export const revealVariants = {
  hidden: { opacity: 0, y: 22 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.65,
      delay,
      ease: EASE_OUT_EXPO,
    },
  }),
};

export const arrowDiagonalVariants = {
  rest: { x: 0, y: 0 },
  hover: {
    x: 3,
    y: -2,
    transition: { duration: 0.18, ease: EASE_OUT_EXPO },
  },
};
