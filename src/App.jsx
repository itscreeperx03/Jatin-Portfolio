import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { MotionConfig, motion, useReducedMotion } from "framer-motion";
import AboutSection from "./components/AboutSection";
import BubbleShooterSection from "./components/BubbleShooterSection";
import ContactSection from "./components/ContactSection";
import CosmicLoader from "./components/CosmicLoader";
import Footer from "./components/Footer";
import Hero from "./components/Hero";
import Navbar from "./components/Navbar";
import ProjectsSection from "./components/ProjectsSection";
import { readStoredBestScore } from "./game/bubbleEngine";
import { EASE_OUT_EXPO } from "./motion/variants";

const ProjectModal = lazy(() => import("./components/ProjectModal"));
const BubbleShooterModal = lazy(() => import("./components/BubbleShooterModal"));

function shouldShowInitialLoader() {
  if (typeof window === "undefined") return false;
  try {
    const navEntry = performance.getEntriesByType?.("navigation")?.[0];
    if (navEntry?.type === "back_forward") return false;
  } catch {
    // Ignore Navigation Timing errors
  }
  return true;
}

export default function App() {
  const shouldReduceMotion = useReducedMotion();
  const [showLoader, setShowLoader] = useState(() => shouldShowInitialLoader());
  const [isProjectOpen, setIsProjectOpen] = useState(false);
  const [hasLoadedProjectModal, setHasLoadedProjectModal] = useState(false);
  const [isArcadeOpen, setIsArcadeOpen] = useState(false);
  const [hasLoadedArcadeModal, setHasLoadedArcadeModal] = useState(false);
  const [bestScore, setBestScore] = useState(() => readStoredBestScore());

  const projectOpenBtnRef = useRef(null);
  const arcadePlayBtnRef = useRef(null);

  useEffect(() => {
    if (!showLoader) return undefined;

    let minTimer = null;
    let maxTimer = null;
    let windowLoaded = document.readyState === "complete";
    let fontsSettled = !document.fonts?.ready;
    let minElapsed = false;

    const tryFinish = () => {
      if (windowLoaded && fontsSettled && minElapsed) {
        setShowLoader(false);
      }
    };

    const minDuration = shouldReduceMotion ? 220 : 1350;
    minTimer = setTimeout(() => {
      minElapsed = true;
      tryFinish();
    }, minDuration);

    // Safety cap so slow subresources never artificially delay homepage access
    maxTimer = setTimeout(() => {
      setShowLoader(false);
    }, 2400);

    const onWindowLoad = () => {
      windowLoaded = true;
      tryFinish();
    };

    if (!windowLoaded) {
      window.addEventListener("load", onWindowLoad, { once: true });
    }

    if (document.fonts?.ready) {
      Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 250)),
      ]).then(() => {
        fontsSettled = true;
        tryFinish();
      });
    }

    return () => {
      clearTimeout(minTimer);
      clearTimeout(maxTimer);
      window.removeEventListener("load", onWindowLoad);
    };
  }, [shouldReduceMotion, showLoader]);

  return (
    <MotionConfig reducedMotion="user">
      <CosmicLoader
        isVisible={showLoader}
        onFinish={() => setShowLoader(false)}
      />

      <motion.div
        className="wrap"
        initial={shouldReduceMotion ? false : { opacity: 0.9 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.48, ease: EASE_OUT_EXPO }}
      >
        <Navbar />
        <motion.main
          id="home"
          initial={shouldReduceMotion ? false : { scale: 0.965, opacity: 0.88 }}
          animate={
            showLoader && !shouldReduceMotion
              ? { scale: 0.965, opacity: 0.88 }
              : { scale: 1, opacity: 1 }
          }
          transition={{ duration: 0.62, ease: EASE_OUT_EXPO }}
        >
          <Hero />
          <ProjectsSection
            onOpenProject={() => {
              setHasLoadedProjectModal(true);
              setIsProjectOpen(true);
            }}
            openButtonRef={projectOpenBtnRef}
          />
          <AboutSection />
          <BubbleShooterSection
            bestScore={bestScore}
            onPlayGame={() => {
              setHasLoadedArcadeModal(true);
              setIsArcadeOpen(true);
            }}
            playButtonRef={arcadePlayBtnRef}
          />
          <ContactSection />
        </motion.main>
        <Footer />
      </motion.div>

      <Suspense fallback={null}>
        {hasLoadedProjectModal && (
          <ProjectModal
            isOpen={isProjectOpen}
            onClose={() => setIsProjectOpen(false)}
            returnFocusRef={projectOpenBtnRef}
          />
        )}

        {hasLoadedArcadeModal && (
          <BubbleShooterModal
            isOpen={isArcadeOpen}
            onClose={() => setIsArcadeOpen(false)}
            returnFocusRef={arcadePlayBtnRef}
            bestScore={bestScore}
            onBestScoreChange={setBestScore}
          />
        )}
      </Suspense>
    </MotionConfig>
  );
}
