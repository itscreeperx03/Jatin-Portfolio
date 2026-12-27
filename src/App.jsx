import { useRef, useState } from "react";
import { MotionConfig } from "framer-motion";
import AboutSection from "./components/AboutSection";
import ContactSection from "./components/ContactSection";
import Footer from "./components/Footer";
import Hero from "./components/Hero";
import Navbar from "./components/Navbar";
import ProjectModal from "./components/ProjectModal";
import ProjectsSection from "./components/ProjectsSection";

export default function App() {
  const [isProjectOpen, setIsProjectOpen] = useState(false);
  const projectOpenBtnRef = useRef(null);

  return (
    <MotionConfig reducedMotion="user">
      <div className="wrap">
        <Navbar />
        <main id="home">
          <Hero />
          <ProjectsSection
            onOpenProject={() => setIsProjectOpen(true)}
            openButtonRef={projectOpenBtnRef}
          />
          <AboutSection />
          <ContactSection />
        </main>
        <Footer />
      </div>

      <ProjectModal
        isOpen={isProjectOpen}
        onClose={() => setIsProjectOpen(false)}
        returnFocusRef={projectOpenBtnRef}
      />
    </MotionConfig>
  );
}
