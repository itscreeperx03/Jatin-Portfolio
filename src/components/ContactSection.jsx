import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import ContactForm from "./ContactForm";
import { EMAIL_CHANNELS, SOCIAL_CHANNELS } from "../data/profile";
import {
  EASE_OUT_EXPO,
  SPRING_SNAPPY,
  VIEWPORT_ONCE,
  arrowDiagonalVariants,
  revealVariants,
} from "../motion/variants";

const GRID_CONTAINER_VARIANTS = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.075,
      delayChildren: 0.04,
    },
  },
};

const CARD_VARIANTS = {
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

function SocialIcon({ id }) {
  switch (id) {
    case "linkedin":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
        </svg>
      );
    case "github":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49 0-.24-.01-1.05-.01-1.9-2.78.62-3.37-1.21-3.37-1.21-.45-1.19-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.57 2.34 1.12 2.91.85.09-.66.35-1.12.63-1.37-2.22-.26-4.56-1.14-4.56-5.06 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.27 2.75 1.05a9.3 9.3 0 0 1 5 0c1.91-1.32 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.93-2.34 4.8-4.57 5.05.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.6.69.49A10.24 10.24 0 0 0 22 12.23C22 6.58 17.52 2 12 2Z" />
        </svg>
      );
    case "discord":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M19.27 5.33C17.94 4.71 16.5 4.26 15 4a.09.09 0 0 0-.07.03c-.18.33-.39.76-.53 1.09a16.09 16.09 0 0 0-4.8 0c-.14-.34-.35-.76-.54-1.09-.01-.02-.04-.03-.07-.03-1.5.26-2.93.71-4.27 1.33-.01 0-.02.01-.03.02-2.72 4.07-3.47 8.03-3.1 11.95 0 .02.01.04.03.05 1.8 1.32 3.53 2.12 5.24 2.65.03.01.06 0 .07-.02.4-.55.76-1.13 1.07-1.74.02-.04 0-.08-.04-.09-.57-.22-1.11-.48-1.64-.78-.04-.02-.04-.08-.01-.11.11-.08.22-.17.33-.25.02-.02.05-.02.07-.01 3.44 1.57 7.15 1.57 10.55 0 .02-.01.05-.01.07.01.11.09.22.17.33.26.04.03.04.09-.01.11-.52.31-1.07.56-1.64.78-.04.01-.05.06-.04.09.32.61.68 1.19 1.07 1.74.03.02.06.03.09.02 1.72-.53 3.45-1.33 5.25-2.65.02-.01.03-.03.03-.05.44-4.53-.73-8.46-3.1-11.95-.01-.01-.02-.02-.04-.02ZM8.52 14.91c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.84 2.12-1.89 2.12Zm6.97 0c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.83 2.12-1.89 2.12Z" />
        </svg>
      );
    case "instagram":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    default:
      return null;
  }
}

function MailIcon({ isAcademic }) {
  if (isAcademic) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
        <path d="M6 12v5c3 3 9 3 12 0v-5" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

function CopyIcon({ copied }) {
  if (copied) {
    return (
      <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="m4.5 10.5 3.5 3.5 7.5-8" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="7" y="7" width="9" height="10" rx="2" />
      <path d="M5 13H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back to textarea copy when Clipboard API rejects
    }
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand("copy");
  document.body.removeChild(textarea);
  return copied;
}

export default function ContactSection() {
  const [copiedId, setCopiedId] = useState("");
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopyEmail = async (id, address) => {
    try {
      const ok = await copyTextToClipboard(address);
      if (!ok) return;
      setCopiedId(id);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      timerRef.current = setTimeout(() => {
        setCopiedId((current) => (current === id ? "" : current));
      }, 2000);
    } catch {
      // Clipboard access denied by browser permissions
    }
  };

  return (
    <section className="section" id="contact" aria-labelledby="contact-heading">
      <motion.div
        className="section-head"
        variants={revealVariants}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        custom={0}
      >
        <div>
          <div className="eyebrow">Contact &amp; Social Media</div>
          <h2 id="contact-heading">Reach out directly</h2>
        </div>
        <span className="section-note">Email &amp; social channels</span>
      </motion.div>

      <motion.div
        className="contact-emails-grid"
        variants={GRID_CONTAINER_VARIANTS}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
      >
        {EMAIL_CHANNELS.map((item) => {
          const isCopied = copiedId === item.id;
          return (
            <motion.article
              key={item.id}
              className="card contact-card email-card"
              variants={CARD_VARIANTS}
              whileHover="hover"
            >
              <div className="contact-card-glow" aria-hidden="true" />
              <div className="contact-card-head">
                <motion.div
                  className="contact-iconbox"
                  aria-hidden="true"
                  variants={{
                    hidden: { scale: 1 },
                    visible: { scale: 1 },
                    hover: { scale: 1.08, rotate: -3, transition: SPRING_SNAPPY },
                  }}
                >
                  <MailIcon isAcademic={item.id === "college-email"} />
                </motion.div>
                <span className="tag">{item.badge}</span>
              </div>

              <h3>{item.label}</h3>
              <p className="contact-card-note">{item.note}</p>

              <a
                className="contact-email contact-email-link"
                href={`mailto:${item.address}`}
              >
                {item.address}
              </a>

              <div className="contact-email-actions">
                <motion.a
                  className="textlink contact-send-link"
                  href={`mailto:${item.address}`}
                  initial="rest"
                  whileHover="hover"
                  whileTap={{ scale: 0.98 }}
                >
                  <span>Send email</span>
                  <motion.span
                    className="arrow-nudge"
                    aria-hidden="true"
                    variants={arrowDiagonalVariants}
                  >
                    ↗
                  </motion.span>
                </motion.a>

                <motion.button
                  type="button"
                  className={`copy-email-btn${isCopied ? " is-copied" : ""}`}
                  onClick={() => handleCopyEmail(item.id, item.address)}
                  aria-label={`Copy ${item.label}: ${item.address}`}
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SPRING_SNAPPY}
                >
                  <CopyIcon copied={isCopied} />
                  <span>{isCopied ? "Copied!" : "Copy email"}</span>
                </motion.button>
              </div>
            </motion.article>
          );
        })}
      </motion.div>

      <motion.div
        className="contact-socials-grid"
        variants={GRID_CONTAINER_VARIANTS}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
      >
        {SOCIAL_CHANNELS.map((social) => (
          <motion.a
            key={social.id}
            className="card contact-card social-card"
            href={social.href}
            target="_blank"
            rel="noopener noreferrer"
            style={{ "--social-glow": social.accentGlow }}
            variants={CARD_VARIANTS}
            whileHover="hover"
            whileTap={{ scale: 0.985 }}
          >
            <div className="contact-card-glow" aria-hidden="true" />
            <div className="contact-card-head">
              <motion.div
                className="contact-iconbox"
                aria-hidden="true"
                variants={{
                  hidden: { scale: 1 },
                  visible: { scale: 1 },
                  hover: { scale: 1.08, rotate: -4, transition: SPRING_SNAPPY },
                }}
              >
                <SocialIcon id={social.id} />
              </motion.div>
              <motion.span
                className="arrow-nudge social-open-arrow"
                aria-hidden="true"
                variants={{
                  hidden: { x: 0, y: 0 },
                  visible: {
                    x: 0,
                    y: 0,
                    transition: { duration: 0.18, ease: EASE_OUT_EXPO },
                  },
                  hover: {
                    x: 3,
                    y: -2,
                    transition: { duration: 0.18, ease: EASE_OUT_EXPO },
                  },
                }}
              >
                ↗
              </motion.span>
            </div>

            <h3>{social.name}</h3>
            <span className="social-handle">{social.handle}</span>
            <p className="contact-card-note">{social.description}</p>
          </motion.a>
        ))}
      </motion.div>

      <ContactForm />

      <span className="sr-only" role="status" aria-live="polite">
        {copiedId
          ? `${EMAIL_CHANNELS.find((item) => item.id === copiedId)?.label ?? "Email"} copied to clipboard.`
          : ""}
      </span>
    </section>
  );
}
