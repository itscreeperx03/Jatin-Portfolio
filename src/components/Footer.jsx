import { motion } from "framer-motion";
import { EASE_OUT_EXPO } from "../motion/variants";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="footer">
      <span>© {year} Jatin Rabha</span>
      <motion.a
        href="#home"
        initial="rest"
        whileHover="hover"
      >
        Back to top{" "}
        <motion.span
          className="arrow-up"
          aria-hidden="true"
          variants={{
            rest: { y: 0 },
            hover: {
              y: -2,
              transition: { duration: 0.18, ease: EASE_OUT_EXPO },
            },
          }}
        >
          ↑
        </motion.span>
      </motion.a>
    </footer>
  );
}
