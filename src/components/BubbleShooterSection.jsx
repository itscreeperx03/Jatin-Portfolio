import { motion } from "framer-motion";
import { BUBBLE_COLORS } from "../game/bubbleEngine";
import {
  EASE_OUT_EXPO,
  VIEWPORT_ONCE,
  arrowDiagonalVariants,
  revealVariants,
} from "../motion/variants";

export default function BubbleShooterSection({
  bestScore,
  onPlayGame,
  playButtonRef,
}) {
  return (
    <section className="section" id="arcade" aria-labelledby="arcade-heading">
      <motion.div
        className="section-head"
        variants={revealVariants}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        custom={0}
      >
        <div>
          <div className="eyebrow">Interactive Mini-Game</div>
          <h2 id="arcade-heading">Space Bubble Shooter</h2>
        </div>
        <span className="section-note">Endless cosmic arcade</span>
      </motion.div>

      <motion.article
        className="card arcade-teaser-card"
        variants={{
          hidden: { opacity: 0, y: 22 },
          visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.65, delay: 0.08, ease: EASE_OUT_EXPO },
          },
          hover: {
            y: -4,
            transition: { duration: 0.26, ease: EASE_OUT_EXPO },
          },
        }}
        initial="hidden"
        whileInView="visible"
        whileHover="hover"
        viewport={VIEWPORT_ONCE}
      >
        <div className="arcade-teaser-body">
          <div className="featured-live-badges">
            <span className="tag">Endless Mode</span>
            <span className="updated-indicator">
              Personal Best: <strong>{bestScore}</strong>
            </span>
          </div>

          <h3>Launch, bounce, and clear cosmic clusters</h3>
          <p>
            Aim with mouse, touch, or keyboard to match 3 or more glowing cosmic
            bubbles, trigger chain drops for bonus points, and survive escalating
            speed and color tiers.
          </p>

          <div className="arcade-teaser-actions">
            <motion.button
              ref={playButtonRef}
              type="button"
              className="btn primary"
              id="arcade-play-btn"
              onClick={onPlayGame}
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
              <span>Play Game</span>
              <motion.span
                className="arrow-nudge"
                aria-hidden="true"
                variants={arrowDiagonalVariants}
              >
                ↗
              </motion.span>
            </motion.button>
            <span className="featured-live-domain">
              Mouse · Touch · Keyboard · Optional SFX
            </span>
          </div>
        </div>

        <div className="project-art arcade-teaser-visual" aria-hidden="true">
          <motion.div
            className="arcade-preview-cluster"
            variants={{
              hidden: { y: 0, scale: 1 },
              visible: { y: 0, scale: 1 },
              hover: {
                y: -4,
                scale: 1.03,
                transition: { duration: 0.4, ease: EASE_OUT_EXPO },
              },
            }}
          >
            <div className="arcade-preview-row">
              {BUBBLE_COLORS.slice(0, 5).map((color) => (
                <span
                  key={color.id}
                  className="arcade-preview-bubble"
                  style={{
                    background: `radial-gradient(circle at 35% 35%, ${color.core}, ${color.mid} 55%, ${color.edge})`,
                    boxShadow: `0 0 14px ${color.glow}`,
                  }}
                />
              ))}
            </div>
            <div className="arcade-preview-row is-offset">
              {BUBBLE_COLORS.slice(1, 5).map((color) => (
                <span
                  key={color.id}
                  className="arcade-preview-bubble"
                  style={{
                    background: `radial-gradient(circle at 35% 35%, ${color.core}, ${color.mid} 55%, ${color.edge})`,
                    boxShadow: `0 0 14px ${color.glow}`,
                  }}
                />
              ))}
            </div>
            <div className="arcade-preview-ship">▲</div>
          </motion.div>
        </div>
      </motion.article>
    </section>
  );
}
