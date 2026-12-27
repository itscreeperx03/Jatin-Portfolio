import { useCallback, useEffect, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { SPRING_SNAPPY, arrowDiagonalVariants } from "../motion/variants";

const NAV_ITEMS = [
  { id: "projects", label: "Projects" },
  { id: "about", label: "About" },
];

const SECTION_IDS = ["projects", "about", "contact"];

function computeActiveSection() {
  if (typeof window === "undefined") return "";

  const doc = document.documentElement;
  const scrollY = window.scrollY;

  if (scrollY < 100) {
    return "";
  }

  if (window.innerHeight + scrollY >= doc.scrollHeight - 24) {
    return "contact";
  }

  const navHeight = document.querySelector(".nav")?.getBoundingClientRect().height || 82;
  const triggerLine = navHeight + 90;

  let current = "";
  for (const id of SECTION_IDS) {
    const el = document.getElementById(id);
    if (!el) continue;
    const top = el.getBoundingClientRect().top;
    if (top <= triggerLine) {
      current = id;
    }
  }

  return current;
}

export default function Navbar() {
  const { scrollY } = useScroll();
  const shouldReduceMotion = useReducedMotion();
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState("");

  const syncScrollState = useCallback((latestY) => {
    const scrolled = latestY > 12;
    setIsScrolled((prev) => (prev === scrolled ? prev : scrolled));

    const nextActive = computeActiveSection();
    setActiveSection((prev) => (prev === nextActive ? prev : nextActive));
  }, []);

  useMotionValueEvent(scrollY, "change", syncScrollState);

  useEffect(() => {
    syncScrollState(window.scrollY);
    const handleResize = () => syncScrollState(window.scrollY);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [syncScrollState]);

  const handleNavClick = (event, targetId) => {
    event.preventDefault();
    const behavior = shouldReduceMotion ? "auto" : "smooth";

    if (targetId === "home") {
      setActiveSection("");
      window.scrollTo({ top: 0, behavior });
      if (window.location.hash) {
        window.history.replaceState(null, "", "#home");
      }
      return;
    }

    const target = document.getElementById(targetId);
    if (!target) return;

    setActiveSection(targetId);
    target.scrollIntoView({ behavior, block: "start" });
    window.history.replaceState(null, "", `#${targetId}`);
  };

  return (
    <header className={`nav${isScrolled ? " is-scrolled" : ""}`}>
      <motion.a
        className="brand"
        href="#home"
        aria-label="Jatin Rabha home"
        onClick={(e) => handleNavClick(e, "home")}
        initial="rest"
        whileHover="hover"
        whileTap="tap"
      >
        <motion.span
          className="mark"
          variants={{
            rest: { rotate: 0, scale: 1 },
            hover: { rotate: -6, scale: 1.06, transition: SPRING_SNAPPY },
            tap: { scale: 0.95 },
          }}
        >
          JR
        </motion.span>
        <span className="brand-name">Jatin Rabha</span>
      </motion.a>

      <nav className="links" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => handleNavClick(e, item.id)}
              className={isActive ? "is-active" : undefined}
              aria-current={isActive ? "location" : undefined}
            >
              {item.label}
              {isActive && (
                <motion.span
                  className="nav-underline"
                  layoutId="nav-active-indicator"
                  transition={SPRING_SNAPPY}
                />
              )}
            </a>
          );
        })}

        <motion.a
          className={`contact-link${activeSection === "contact" ? " is-active" : ""}`}
          href="#contact"
          onClick={(e) => handleNavClick(e, "contact")}
          aria-current={activeSection === "contact" ? "location" : undefined}
          initial="rest"
          whileHover="hover"
          whileTap={{ scale: 0.97 }}
        >
          Contact{" "}
          <motion.span
            className="arrow-nudge"
            aria-hidden="true"
            variants={arrowDiagonalVariants}
          >
            ↗
          </motion.span>
        </motion.a>
      </nav>
    </header>
  );
}
