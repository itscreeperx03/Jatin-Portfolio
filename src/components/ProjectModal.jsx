import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import GitHubIcon from "./GitHubIcon";
import { VOTING_SYSTEM_PROJECT } from "../data/projects";
import {
  EASE_OUT_EXPO,
  SPRING_SNAPPY,
  arrowDiagonalVariants,
} from "../motion/variants";

export default function ProjectModal({ isOpen, onClose, returnFocusRef }) {
  const closeButtonRef = useRef(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true;
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      closeButtonRef.current?.focus();

      const handleKeyDown = (event) => {
        if (event.key === "Escape") {
          onClose();
        }
      };

      window.addEventListener("keydown", handleKeyDown);
      return () => {
        document.body.style.overflow = previousOverflow;
        window.removeEventListener("keydown", handleKeyDown);
      };
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      returnFocusRef?.current?.focus();
    }

    return undefined;
  }, [isOpen, onClose, returnFocusRef]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              onClose();
            }
          }}
        >
          <motion.div
            className="modal-dialog"
            id="project-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialog-title"
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              transition: { duration: 0.28, ease: EASE_OUT_EXPO },
            }}
            exit={{
              opacity: 0,
              y: 8,
              scale: 0.97,
              transition: { duration: 0.18, ease: "easeInOut" },
            }}
          >
            <motion.button
              ref={closeButtonRef}
              className="close"
              id="project-close"
              type="button"
              aria-label="Close project details"
              onClick={onClose}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.94 }}
            >
              ×
            </motion.button>
            <span className="tag">● &nbsp; {VOTING_SYSTEM_PROJECT.badge}</span>
            <h2 id="dialog-title">{VOTING_SYSTEM_PROJECT.title}</h2>
            <p>{VOTING_SYSTEM_PROJECT.description}</p>
            <p className="muted">{VOTING_SYSTEM_PROJECT.contributionSummary}</p>

            <div className="chips">
              {VOTING_SYSTEM_PROJECT.contributions.map((item) => (
                <motion.span
                  key={item}
                  className="chip"
                  whileHover={{ y: -2, scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SPRING_SNAPPY}
                >
                  {item}
                </motion.span>
              ))}
            </div>

            <div className="modal-actions">
              <motion.a
                className="btn showcase-github-btn"
                href={VOTING_SYSTEM_PROJECT.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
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
                <GitHubIcon />
                <span>View on GitHub</span>
                <motion.span
                  className="arrow-nudge"
                  aria-hidden="true"
                  variants={arrowDiagonalVariants}
                >
                  ↗
                </motion.span>
              </motion.a>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
