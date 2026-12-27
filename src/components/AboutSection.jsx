import { motion } from "framer-motion";
import { getContactLinks, profile } from "../data/profile";
import {
  EASE_OUT_EXPO,
  VIEWPORT_ONCE,
  arrowDiagonalVariants,
  revealVariants,
} from "../motion/variants";

function createCardVariants(delay) {
  return {
    hidden: { opacity: 0, y: 22 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.65, delay, ease: EASE_OUT_EXPO },
    },
    hover: {
      y: -4,
      transition: { duration: 0.26, ease: EASE_OUT_EXPO },
    },
  };
}

export default function AboutSection() {
  const contactLinks = getContactLinks(profile);

  return (
    <section className="section" id="about">
      <motion.div
        className="section-head"
        variants={revealVariants}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        custom={0}
      >
        <div>
          <div className="eyebrow">Get to know me</div>
          <h2>About me</h2>
        </div>
      </motion.div>

      <div className="bottom">
        <motion.article
          className="card"
          variants={createCardVariants(0.08)}
          initial="hidden"
          whileInView="visible"
          whileHover="hover"
          viewport={VIEWPORT_ONCE}
        >
          <h3>Hi, I’m Jatin.</h3>
          <p>
            I’m a student and developer building projects to solve practical
            problems. I’m interested in opportunities to grow as a developer,
            collaborate on creative work, and take on freelance projects.
          </p>
        </motion.article>

        <motion.article
          className="card"
          variants={createCardVariants(0.16)}
          initial="hidden"
          whileInView="visible"
          whileHover="hover"
          viewport={VIEWPORT_ONCE}
        >
          <h3>Let’s connect</h3>
          <p>For job opportunities, freelance work, or collaboration.</p>
          <div id="contact-content">
            {contactLinks.length ? (
              <div className="actions" style={{ marginTop: "16px" }}>
                {contactLinks.map((contact) => (
                  <motion.a
                    key={contact.label}
                    className="btn"
                    href={contact.href}
                    target={contact.isExternal ? "_blank" : undefined}
                    rel={contact.isExternal ? "noopener noreferrer" : undefined}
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
                    {contact.label}{" "}
                    <motion.span
                      className="arrow-nudge"
                      aria-hidden="true"
                      variants={arrowDiagonalVariants}
                    >
                      ↗
                    </motion.span>
                  </motion.a>
                ))}
              </div>
            ) : (
              <p className="muted">
                Contact links will be available here once added.
              </p>
            )}
          </div>
        </motion.article>
      </div>
    </section>
  );
}
