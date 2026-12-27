import { useCallback, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "framer-motion";
import { EASE_OUT_EXPO, SPRING_SNAPPY, arrowDiagonalVariants } from "../motion/variants";

const NAV_ITEMS = [
  { id: "projects", label: "Projects" },
  { id: "about", label: "About" },
];

const MOBILE_NAV_ITEMS = [
  { id: "projects", label: "Projects" },
  { id: "about", label: "About" },
  { id: "arcade", label: "Space Arcade" },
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
  const headerRef = useRef(null);
  const toggleBtnRef = useRef(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const syncScrollState = useCallback((latestY) => {
    const scrolled = latestY > 12;
    setIsScrolled((prev) => (prev === scrolled ? prev : scrolled));

    const nextActive = computeActiveSection();
    setActiveSection((prev) => (prev === nextActive ? prev : nextActive));
  }, []);

  useMotionValueEvent(scrollY, "change", syncScrollState);

  useEffect(() => {
    syncScrollState(window.scrollY);
    const handleResize = () => {
      syncScrollState(window.scrollY);
      if (window.innerWidth > 640) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [syncScrollState]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        toggleBtnRef.current?.focus();
      }
    };
    const handlePointerDown = (event) => {
      if (headerRef.current && !headerRef.current.contains(event.target)) {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [mobileMenuOpen]);

  const handleNavClick = (event, targetId) => {
    event.preventDefault();
    setMobileMenuOpen(false);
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

    setActiveSection(targetId === "arcade" ? "about" : targetId);
    target.scrollIntoView({ behavior, block: "start" });
    window.history.replaceState(null, "", `#${targetId}`);
  };

  return (
    <header
      ref={headerRef}
      className={`nav${isScrolled ? " is-scrolled" : ""}${mobileMenuOpen ? " is-menu-open" : ""}`}
    >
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

      <button
        ref={toggleBtnRef}
        type="button"
        className="nav-toggle"
        aria-expanded={mobileMenuOpen}
        aria-controls="mobile-nav-menu"
        aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
        onClick={() => setMobileMenuOpen((open) => !open)}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          {mobileMenuOpen ? (
            <>
              <path d="M6 6l12 12" />
              <path d="M18 6L6 18" />
            </>
          ) : (
            <>
              <path d="M4 7h16" />
              <path d="M4 12h16" />
              <path d="M4 17h12" />
            </>
          )}
        </svg>
      </button>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.nav
            id="mobile-nav-menu"
            className="mobile-menu"
            aria-label="Mobile navigation"
            initial={shouldReduceMotion ? false : { opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
          >
            <div className="mobile-menu-list">
              {MOBILE_NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={(e) => handleNavClick(e, item.id)}
                    className={`mobile-menu-link${isActive ? " is-active" : ""}`}
                    aria-current={isActive ? "location" : undefined}
                  >
                    <span>{item.label}</span>
                    <span className="mobile-menu-arrow" aria-hidden="true">
                      →
                    </span>
                  </a>
                );
              })}

              <a
                href="#contact"
                onClick={(e) => handleNavClick(e, "contact")}
                className={`btn primary mobile-menu-cta${activeSection === "contact" ? " is-active" : ""}`}
                aria-current={activeSection === "contact" ? "location" : undefined}
              >
                <span>Contact</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
