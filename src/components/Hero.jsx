import { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import CosmicOrb from "./CosmicOrb";
import {
  EASE_OUT_EXPO,
  SPRING_PARALLAX,
  arrowDiagonalVariants,
  heroArtVariants,
  heroContainerVariants,
  heroItemVariants,
} from "../motion/variants";

export default function Hero() {
  const heroRef = useRef(null);
  const [finePointer, setFinePointer] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const rawSpotX = useMotionValue(82);
  const rawSpotY = useMotionValue(45);
  const rawOffsetX = useMotionValue(0);
  const rawOffsetY = useMotionValue(0);

  const spotX = useSpring(rawSpotX, SPRING_PARALLAX);
  const spotY = useSpring(rawSpotY, SPRING_PARALLAX);
  const offsetX = useSpring(rawOffsetX, SPRING_PARALLAX);
  const offsetY = useSpring(rawOffsetY, SPRING_PARALLAX);

  const heroBackground = useMotionTemplate`radial-gradient(420px circle at ${spotX}% ${spotY}%, rgba(174, 131, 255, 0.14), transparent 65%), radial-gradient(ellipse at 85% 45%, #36234f 0%, #20192c 32%, #18171e 68%)`;

  useEffect(() => {
    const media = window.matchMedia("(pointer: fine)");
    const update = () => setFinePointer(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const handlePointerMove = (event) => {
    if (!finePointer || shouldReduceMotion || !heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const relX = (event.clientX - rect.left) / rect.width;
    const relY = (event.clientY - rect.top) / rect.height;

    rawSpotX.set(relX * 100);
    rawSpotY.set(relY * 100);
    rawOffsetX.set((relX - 0.5) * 14);
    rawOffsetY.set((relY - 0.5) * 14);
  };

  const handlePointerLeave = () => {
    rawSpotX.set(82);
    rawSpotY.set(45);
    rawOffsetX.set(0);
    rawOffsetY.set(0);
  };

  return (
    <motion.section
      ref={heroRef}
      className="hero"
      aria-labelledby="intro-title"
      style={{ background: heroBackground }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      initial="hidden"
      animate="visible"
    >
      <motion.div className="hero-copy" variants={heroContainerVariants}>
        <motion.div className="eyebrow" variants={heroItemVariants}>
          <motion.span
            className="dot"
            aria-hidden="true"
            animate={{
              scale: [1, 1.24, 1],
              opacity: [0.85, 1, 0.85],
            }}
            transition={{
              duration: 2.8,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />{" "}
          Student · Developer
        </motion.div>

        <motion.h1 id="intro-title" variants={heroItemVariants}>
          Jatin <span>Rabha.</span>
        </motion.h1>

        <motion.p variants={heroItemVariants}>
          I build digital projects with creativity and purpose. Explore my work,
          including contributions to a digital voting system used at my college.
        </motion.p>

        <motion.div className="actions" variants={heroItemVariants}>
          <motion.a
            className="btn primary"
            href="#projects"
            initial="rest"
            whileHover="hover"
            whileTap={{ scale: 0.98 }}
            variants={{
              rest: { y: 0 },
              hover: {
                y: -2,
                transition: { duration: 0.18, ease: EASE_OUT_EXPO },
              },
            }}
          >
            Explore my work{" "}
            <motion.span
              className="arrow-nudge"
              aria-hidden="true"
              variants={arrowDiagonalVariants}
            >
              ↗
            </motion.span>
          </motion.a>

          <motion.a
            className="btn"
            href="#about"
            whileHover={{ y: -2, transition: { duration: 0.18, ease: EASE_OUT_EXPO } }}
            whileTap={{ scale: 0.98 }}
          >
            About me
          </motion.a>
        </motion.div>
      </motion.div>

      <motion.div
        className="hero-art-wrap"
        variants={heroArtVariants}
        style={
          finePointer && !shouldReduceMotion
            ? { x: offsetX, y: offsetY }
            : undefined
        }
      >
        <CosmicOrb reducedMotion={Boolean(shouldReduceMotion)} />
      </motion.div>
    </motion.section>
  );
}
