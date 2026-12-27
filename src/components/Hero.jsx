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

  const rawSpotX = useMotionValue(74);
  const rawSpotY = useMotionValue(44);

  const spotX = useSpring(rawSpotX, SPRING_PARALLAX);
  const spotY = useSpring(rawSpotY, SPRING_PARALLAX);

  // Dark cinematic background with subtle cyan hologram glow + existing violet cosmic depth
  const heroBackground = useMotionTemplate`radial-gradient(460px circle at ${spotX}% ${spotY}%, rgba(56, 189, 248, 0.11), rgba(174, 131, 255, 0.08) 42%, transparent 72%), radial-gradient(ellipse at 74% 46%, #071929 0%, #090d16 38%, #15141c 74%, #18171e 100%)`;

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
  };

  const handlePointerLeave = () => {
    rawSpotX.set(74);
    rawSpotY.set(44);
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
            animate={
              shouldReduceMotion
                ? undefined
                : {
                    scale: [1, 1.24, 1],
                    opacity: [0.85, 1, 0.85],
                  }
            }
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

      <motion.div className="hero-art-wrap hero-portrait-wrap" variants={heroArtVariants}>
        <CosmicOrb reducedMotion={Boolean(shouldReduceMotion)} />
      </motion.div>
    </motion.section>
  );
}
