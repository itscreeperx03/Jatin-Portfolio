import { motion } from "framer-motion";
import votingBoxIllustration from "../../assets/images/voting-box.svg";
import GitHubIcon from "./GitHubIcon";
import {
  GITHUB_PROFILE_URL,
  REPOSITORY_PROJECTS,
  SHOWCASE_PROJECTS,
  VOTING_SYSTEM_PROJECT,
} from "../data/projects";
import {
  EASE_OUT_EXPO,
  SPRING_SNAPPY,
  VIEWPORT_ONCE,
  arrowDiagonalVariants,
  revealVariants,
} from "../motion/variants";

const REPO_GRID_VARIANTS = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.075,
      delayChildren: 0.04,
    },
  },
};

const REPO_CARD_VARIANTS = {
  hidden: { opacity: 0, y: 22 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: EASE_OUT_EXPO },
  },
  hover: {
    y: -4,
    transition: { duration: 0.26, ease: EASE_OUT_EXPO },
  },
};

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

function ShowcaseVisual({ type }) {
  if (type === "agriculture") {
    return (
      <svg
        className="showcase-illustration"
        viewBox="0 0 280 112"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="agriLeaf" x1="115" y1="22" x2="170" y2="82" gradientUnits="userSpaceOnUse">
            <stop stopColor="#e2ceff" />
            <stop offset="0.55" stopColor="#b496ff" />
            <stop offset="1" stopColor="#5930ac" />
          </linearGradient>
          <linearGradient id="agriRing" x1="80" y1="16" x2="200" y2="96" gradientUnits="userSpaceOnUse">
            <stop stopColor="#c7adff" stopOpacity="0.65" />
            <stop offset="1" stopColor="#7c4dff" stopOpacity="0.15" />
          </linearGradient>
        </defs>
        {/* Topographic / GIS field contours */}
        <path
          d="M22 86 C64 66, 102 98, 142 78 C182 58, 218 90, 258 70"
          stroke="#9d7dff"
          strokeOpacity="0.32"
          strokeWidth="1.4"
        />
        <path
          d="M32 96 C78 78, 114 104, 152 88 C192 72, 224 96, 252 82"
          stroke="#cbb4ff"
          strokeOpacity="0.22"
          strokeWidth="1.2"
        />
        {/* Satellite NDVI scan orbit */}
        <ellipse
          cx="140"
          cy="56"
          rx="66"
          ry="26"
          transform="rotate(-14 140 56)"
          stroke="url(#agriRing)"
          strokeWidth="1.3"
          strokeDasharray="4 5"
        />
        <circle cx="201" cy="39" r="3.5" fill="#e2ceff" />
        <circle cx="79" cy="72" r="2.5" fill="#b496ff" fillOpacity="0.85" />
        {/* Leaf / crop sprout core */}
        <path
          d="M140 78 C140 54, 140 42, 166 28 C166 54, 156 72, 140 78 Z"
          fill="url(#agriLeaf)"
        />
        <path
          d="M140 78 C140 60, 133 48, 114 38 C115 58, 125 73, 140 78 Z"
          fill="#cbb4ff"
          fillOpacity="0.8"
        />
        <path
          d="M140 78 V90 M140 66 L154 46 M140 68 L124 52"
          stroke="#f5f3fa"
          strokeOpacity="0.55"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      className="showcase-illustration"
      viewBox="0 0 280 112"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="eduBook" x1="94" y1="26" x2="186" y2="86" gradientUnits="userSpaceOnUse">
          <stop stopColor="#e2ceff" />
          <stop offset="0.55" stopColor="#ad82ff" />
          <stop offset="1" stopColor="#5930ac" />
        </linearGradient>
      </defs>
      {/* Subtle orbital knowledge arc */}
      <ellipse
        cx="140"
        cy="58"
        rx="68"
        ry="25"
        transform="rotate(12 140 58)"
        stroke="#b496ff"
        strokeOpacity="0.32"
        strokeWidth="1.2"
        strokeDasharray="3 6"
      />
      {/* Open academic book */}
      <path
        d="M92 34 C112 28, 128 31, 140 38 C152 31, 168 28, 188 34 V78 C168 72, 152 75, 140 82 C128 75, 112 72, 92 78 Z"
        fill="url(#eduBook)"
        fillOpacity="0.24"
        stroke="#cbb4ff"
        strokeOpacity="0.65"
        strokeWidth="1.4"
      />
      <path d="M140 38 V82" stroke="#e2ceff" strokeOpacity="0.65" strokeWidth="1.3" />
      {/* Math Sigma & quiz check lines inside pages */}
      <path
        d="M122 47 H108 L117 55 L108 63 H122"
        stroke="#f5f3fa"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M152 48 H174 M152 56 H170 M152 64 H166"
        stroke="#e2ceff"
        strokeOpacity="0.72"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Floating verified badge & star */}
      <circle cx="188" cy="30" r="10" fill="#2b213a" stroke="#b496ff" strokeWidth="1.3" />
      <path
        d="M183.5 30.2 L186.6 33.2 L192.5 27"
        stroke="#e2ceff"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M84 36v8m-4-4h8" stroke="#cbb4ff" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export default function ProjectsSection({ onOpenProject, openButtonRef }) {
  return (
    <section className="section" id="projects">
      <motion.div
        className="section-head"
        variants={revealVariants}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        custom={0}
      >
        <div>
          <div className="eyebrow">Selected work</div>
          <h2>Projects &amp; practice</h2>
        </div>
        <span className="section-note">A closer look at my work</span>
      </motion.div>

      <motion.article
        className="card featured-live"
        aria-labelledby="rls-project-title"
        variants={createCardVariants(0.06)}
        initial="hidden"
        whileInView="visible"
        whileHover="hover"
        viewport={VIEWPORT_ONCE}
      >
        <div className="featured-live-body">
          <div className="featured-live-badges">
            <span className="tag featured-live-badge">
              <span className="live-badge-dot" aria-hidden="true" />
              Live Project
            </span>
            <span className="updated-indicator">
              <svg
                className="updated-indicator-icon"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M13.5 8a5.5 5.5 0 1 1-1.35-3.6" />
                <path d="M13.5 2.5v2.9h-2.9" />
              </svg>
              Regularly Updated
            </span>
          </div>

          <h3 id="rls-project-title">Rabha Literary Society</h3>
          <p>
            Official web portal for the Rabha Literary Society at PDUAM Amjonga,
            dedicated to preserving Rabha language, literature, and cultural
            heritage. Features heritage archives, an annual events calendar,
            official notices, cultural photo galleries, and committee and student
            sections.
          </p>

          <div className="featured-live-actions">
            <motion.a
              className="btn primary"
              href="https://rls.pduamamjonga.ac.in/"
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
              <span>Visit Website</span>
              <motion.span
                className="arrow-nudge"
                aria-hidden="true"
                variants={arrowDiagonalVariants}
              >
                ↗
              </motion.span>
            </motion.a>
            <span className="featured-live-domain">rls.pduamamjonga.ac.in</span>
          </div>
        </div>

        <div className="project-art featured-live-visual" aria-hidden="true">
          <motion.div
            className="portal-preview"
            variants={{
              hidden: { y: 0, scale: 1 },
              visible: {
                y: 0,
                scale: 1,
                transition: { duration: 0.5, ease: EASE_OUT_EXPO },
              },
              hover: {
                y: -4,
                scale: 1.02,
                transition: { duration: 0.45, ease: EASE_OUT_EXPO },
              },
            }}
          >
            <div className="portal-preview-bar">
              <span className="portal-dot" />
              <span className="portal-dot" />
              <span className="portal-dot" />
              <span className="portal-url">rls.pduamamjonga.ac.in</span>
            </div>
            <div className="portal-preview-title">ৰাভা সাহিত্য চ&apos;ৰা</div>
            <div className="portal-preview-sub">PDUAM Amjonga · Cultural &amp; Literary Portal</div>
            <div className="portal-preview-pills">
              <span>Heritage</span>
              <span>Events</span>
              <span>Notices</span>
              <span>Gallery</span>
              <span>Committee</span>
              <span>Student</span>
            </div>
          </motion.div>
        </div>
      </motion.article>

      <div className="grid">
        <motion.article
          className="card featured"
          variants={createCardVariants(0.08)}
          initial="hidden"
          whileInView="visible"
          whileHover="hover"
          viewport={VIEWPORT_ONCE}
        >
          <div className="project-art">
            <motion.img
              className="project-illustration"
              src={votingBoxIllustration}
              alt="Ballot entering a voting box"
              variants={{
                hidden: { y: 0, scale: 1 },
                visible: {
                  y: 0,
                  scale: 1,
                  transition: { duration: 0.5, ease: EASE_OUT_EXPO },
                },
                hover: {
                  y: -4,
                  scale: 1.03,
                  transition: { duration: 0.5, ease: EASE_OUT_EXPO },
                },
              }}
            />
          </div>
          <div className="card-body featured-body">
            <span className="tag">● &nbsp; {VOTING_SYSTEM_PROJECT.badge}</span>
            <h3>{VOTING_SYSTEM_PROJECT.title}</h3>
            <p>{VOTING_SYSTEM_PROJECT.description}</p>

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

            <div className="project-links showcase-links">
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
                <span>GitHub</span>
                <motion.span
                  className="arrow-nudge"
                  aria-hidden="true"
                  variants={arrowDiagonalVariants}
                >
                  ↗
                </motion.span>
              </motion.a>

              <motion.button
                ref={openButtonRef}
                className="textlink featured-details-btn"
                id="project-open"
                type="button"
                onClick={onOpenProject}
                initial="rest"
                whileHover="hover"
                whileTap={{ scale: 0.98 }}
              >
                View project details{" "}
                <motion.span
                  className="arrow-nudge"
                  aria-hidden="true"
                  variants={arrowDiagonalVariants}
                >
                  ↗
                </motion.span>
              </motion.button>
            </div>
          </div>
        </motion.article>

        <div className="stack">
          {SHOWCASE_PROJECTS.map((project) => (
            <motion.article
              key={project.id}
              className="card showcase-card"
              variants={createCardVariants(project.delay)}
              initial="hidden"
              whileInView="visible"
              whileHover="hover"
              viewport={VIEWPORT_ONCE}
            >
              <div className="project-art showcase-art">
                <motion.div
                  className="showcase-art-inner"
                  variants={{
                    hidden: { y: 0, scale: 1 },
                    visible: {
                      y: 0,
                      scale: 1,
                      transition: { duration: 0.45, ease: EASE_OUT_EXPO },
                    },
                    hover: {
                      y: -3,
                      scale: 1.03,
                      transition: { duration: 0.4, ease: EASE_OUT_EXPO },
                    },
                  }}
                >
                  <ShowcaseVisual type={project.visual} />
                </motion.div>
              </div>

              <div className="card-body showcase-body">
                <div className="project-card-top">
                  <span className="tag">{project.category}</span>
                  {project.liveUrl && (
                    <span className="live-badge">
                      <span className="live-badge-dot" aria-hidden="true" />
                      Live
                    </span>
                  )}
                </div>

                <h3>{project.title}</h3>
                <p>{project.description}</p>

                <div className="chips">
                  {project.badges.map((badge) => (
                    <motion.span
                      key={badge}
                      className="chip"
                      whileHover={{ y: -2, scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      transition={SPRING_SNAPPY}
                    >
                      {badge}
                    </motion.span>
                  ))}
                </div>

                <div className="project-links showcase-links">
                  <motion.a
                    className="btn showcase-github-btn"
                    href={project.githubUrl}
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
                    <span>GitHub</span>
                    <motion.span
                      className="arrow-nudge"
                      aria-hidden="true"
                      variants={arrowDiagonalVariants}
                    >
                      ↗
                    </motion.span>
                  </motion.a>

                  {project.liveUrl && (
                    <motion.a
                      className="project-demo-pill"
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      initial="rest"
                      whileHover="hover"
                      whileTap={{ scale: 0.97 }}
                    >
                      <span>Live demo</span>
                      <motion.span
                        className="arrow-nudge"
                        aria-hidden="true"
                        variants={arrowDiagonalVariants}
                      >
                        ↗
                      </motion.span>
                    </motion.a>
                  )}
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>

      <motion.div
        className="projects-subhead"
        variants={revealVariants}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        custom={0.08}
      >
        <div className="eyebrow">GitHub repositories</div>
        <motion.a
          className="textlink projects-profile-link"
          href={GITHUB_PROFILE_URL}
          target="_blank"
          rel="noopener noreferrer"
          initial="rest"
          whileHover="hover"
          whileTap={{ scale: 0.98 }}
        >
          @itscreeperx03{" "}
          <motion.span
            className="arrow-nudge"
            aria-hidden="true"
            variants={arrowDiagonalVariants}
          >
            ↗
          </motion.span>
        </motion.a>
      </motion.div>

      <motion.div
        className="projects-grid"
        variants={REPO_GRID_VARIANTS}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
      >
        {REPOSITORY_PROJECTS.map((project) => (
          <motion.article
            key={project.id}
            className="card project-card"
            variants={REPO_CARD_VARIANTS}
            whileHover="hover"
          >
            <div className="project-card-top">
              <span className="tag">{project.category}</span>
              {project.liveUrl && (
                <span className="live-badge">
                  <span className="live-badge-dot" aria-hidden="true" />
                  Live
                </span>
              )}
            </div>

            <h3>{project.title}</h3>
            <p>{project.description}</p>

            <div className="chips">
              {project.technologies.map((tech) => (
                <motion.span
                  key={tech}
                  className="chip"
                  whileHover={{ y: -2, scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SPRING_SNAPPY}
                >
                  {tech}
                </motion.span>
              ))}
            </div>

            <div className="project-links">
              <motion.a
                className="textlink project-action-link"
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                initial="rest"
                whileHover="hover"
                whileTap={{ scale: 0.98 }}
              >
                <GitHubIcon />
                <span>GitHub</span>
                <motion.span
                  className="arrow-nudge"
                  aria-hidden="true"
                  variants={arrowDiagonalVariants}
                >
                  ↗
                </motion.span>
              </motion.a>

              {project.liveUrl && (
                <motion.a
                  className="project-demo-pill"
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  initial="rest"
                  whileHover="hover"
                  whileTap={{ scale: 0.97 }}
                >
                  <span>Live demo</span>
                  <motion.span
                    className="arrow-nudge"
                    aria-hidden="true"
                    variants={arrowDiagonalVariants}
                  >
                    ↗
                  </motion.span>
                </motion.a>
              )}
            </div>
          </motion.article>
        ))}
      </motion.div>
    </section>
  );
}
