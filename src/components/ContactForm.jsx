import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import ContactParticles from "./ContactParticles";
import {
  EASE_OUT_EXPO,
  SPRING_SNAPPY,
  VIEWPORT_ONCE,
  arrowDiagonalVariants,
} from "../motion/variants";

const FORMSPREE_ENDPOINT = "https://formspree.io/f/mwlbazwa";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_MESSAGE_LENGTH = 3000;
const MIN_FILL_MS = 1200;

const SUBJECT_SUGGESTIONS = [
  "Project Collaboration",
  "Job Opportunity",
  "Freelance Inquiry",
  "Just Say Hi",
];

const INITIAL_FORM = {
  name: "",
  email: "",
  subject: "",
  message: "",
  website: "",
};

function validateField(fieldName, value) {
  const trimmed = String(value ?? "").trim();

  switch (fieldName) {
    case "name":
      if (!trimmed || trimmed.length < 2) {
        return "Please enter your name (at least 2 characters).";
      }
      return "";
    case "email":
      if (!trimmed || !EMAIL_PATTERN.test(trimmed)) {
        return "Please enter a valid email address.";
      }
      return "";
    case "subject":
      if (!trimmed || trimmed.length < 3) {
        return "Please enter a subject (at least 3 characters).";
      }
      return "";
    case "message":
      if (!trimmed || trimmed.length < 10) {
        return "Please enter a message (at least 10 characters).";
      }
      if (trimmed.length > MAX_MESSAGE_LENGTH) {
        return `Message must be ${MAX_MESSAGE_LENGTH.toLocaleString()} characters or fewer.`;
      }
      return "";
    default:
      return "";
  }
}

function validateForm(values) {
  const errors = {};
  for (const field of ["name", "email", "subject", "message"]) {
    const err = validateField(field, values[field]);
    if (err) errors[field] = err;
  }
  return errors;
}

export default function ContactForm() {
  const shouldReduceMotion = useReducedMotion();
  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [status, setStatus] = useState("idle"); // idle | submitting | success | error
  const [feedback, setFeedback] = useState("");
  const [errorPulse, setErrorPulse] = useState(0);

  const cardRef = useRef(null);
  const subjectInputRef = useRef(null);
  const pointerRef = useRef({ x: 0, y: 0, active: false });
  const startedAtRef = useRef(Date.now());

  const isSubmitting = status === "submitting";
  const messageCount = form.message.length;
  const nearLimit = messageCount >= MAX_MESSAGE_LENGTH * 0.9;

  const handlePointerMove = (event) => {
    if (shouldReduceMotion || event.pointerType !== "mouse" || !cardRef.current) {
      return;
    }
    const rect = cardRef.current.getBoundingClientRect();
    pointerRef.current = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      active: true,
    };
  };

  const handlePointerLeave = () => {
    pointerRef.current.active = false;
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));

    if (touched[name] || fieldErrors[name]) {
      const nextErr = validateField(name, value);
      setFieldErrors((prev) => {
        const next = { ...prev };
        if (nextErr) next[name] = nextErr;
        else delete next[name];
        return next;
      });
    }

    if (status === "success" || status === "error") {
      setStatus("idle");
      setFeedback("");
    }
  };

  const handleBlur = (event) => {
    const { name, value } = event.target;
    if (!["name", "email", "subject", "message"].includes(name)) return;

    setTouched((prev) => ({ ...prev, [name]: true }));
    const err = validateField(name, value);
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (err) next[name] = err;
      else delete next[name];
      return next;
    });
  };

  const handleSelectSuggestion = (suggestion) => {
    if (isSubmitting) return;
    setForm((prev) => ({ ...prev, subject: suggestion }));
    setTouched((prev) => ({ ...prev, subject: true }));
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.subject;
      return next;
    });
    if (status === "success" || status === "error") {
      setStatus("idle");
      setFeedback("");
    }
    subjectInputRef.current?.focus();
  };

  const triggerErrorState = (message, nextFieldErrors = null) => {
    if (nextFieldErrors) {
      setFieldErrors(nextFieldErrors);
    }
    setStatus("error");
    setFeedback(message);
    setErrorPulse((n) => n + 1);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    setTouched({ name: true, email: true, subject: true, message: true });
    const clientErrors = validateForm(form);
    if (Object.keys(clientErrors).length > 0) {
      triggerErrorState(
        "Please fix the highlighted fields before sending.",
        clientErrors,
      );
      return;
    }

    if (form.website.trim()) {
      triggerErrorState(
        "Unable to submit message. Please email itscreeperx03@gmail.com directly.",
      );
      return;
    }

    if (Date.now() - startedAtRef.current < MIN_FILL_MS) {
      triggerErrorState("Please take a moment to review your message before sending.");
      return;
    }

    setStatus("submitting");
    setFeedback("");
    setFieldErrors({});

    try {
      const response = await fetch(FORMSPREE_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          subject: form.subject.trim(),
          message: form.message.trim(),
        }),
      });

      const data = await response.json().catch(() => null);
      const accepted = response.ok && data?.ok === true;

      if (!accepted) {
        const formspreeErrors = Array.isArray(data?.errors) ? data.errors : [];
        const mappedFieldErrors = {};
        for (const err of formspreeErrors) {
          if (
            err?.field &&
            ["name", "email", "subject", "message"].includes(err.field) &&
            err.message
          ) {
            mappedFieldErrors[err.field] = err.message;
          }
        }
        const errorMessage =
          formspreeErrors.map((e) => e?.message).filter(Boolean).join(" ") ||
          data?.error ||
          "Formspree could not accept your message right now. Please try again or email itscreeperx03@gmail.com directly.";
        triggerErrorState(
          errorMessage,
          Object.keys(mappedFieldErrors).length > 0 ? mappedFieldErrors : null,
        );
        return;
      }

      const senderEmail = form.email.trim();
      setForm(INITIAL_FORM);
      setTouched({});
      startedAtRef.current = Date.now();
      setStatus("success");
      setFeedback(
        `Message sent! Thank you for reaching out — I’ll reply to ${senderEmail} soon.`,
      );
    } catch {
      triggerErrorState(
        "Network error while sending your message. Please check your connection or email itscreeperx03@gmail.com directly.",
      );
    }
  };

  return (
    <motion.article
      ref={cardRef}
      className="card contact-card contact-form-card"
      aria-labelledby="contact-form-title"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      initial={{ opacity: 0, y: 22 }}
      whileInView={{
        opacity: 1,
        y: 0,
        transition: { duration: 0.65, delay: 0.08, ease: EASE_OUT_EXPO },
      }}
      viewport={VIEWPORT_ONCE}
    >
      <ContactParticles
        pointerRef={pointerRef}
        reducedMotion={Boolean(shouldReduceMotion)}
      />
      <div className="contact-card-glow" aria-hidden="true" />

      <div className="contact-form-content">
        <div className="contact-form-header">
          <div>
            <span className="tag">Direct Message</span>
            <h3 id="contact-form-title">Send me a message</h3>
            <p className="contact-card-note">
              Send a message directly here — no email app needed.
            </p>
          </div>
        </div>

        <form className="contact-form" onSubmit={handleSubmit} noValidate>
          {/* Honeypot spam trap */}
          <div className="contact-hp" aria-hidden="true">
            <label htmlFor="contact-website">Website</label>
            <input
              id="contact-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={form.website}
              onChange={handleChange}
            />
          </div>

          <div className="contact-form-row">
            <div className="contact-field">
              <div
                className={[
                  "floating-field",
                  form.name.trim() ? "has-value" : "",
                  fieldErrors.name ? "has-error" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  maxLength={100}
                  placeholder=" "
                  value={form.name}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={
                    fieldErrors.name ? "contact-name-error" : undefined
                  }
                />
                <label htmlFor="contact-name">
                  Name <span aria-hidden="true">*</span>
                </label>
                <span className="floating-focus-line" aria-hidden="true" />
              </div>

              <AnimatePresence>
                {fieldErrors.name && (
                  <motion.span
                    className="field-error"
                    id="contact-name-error"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                  >
                    {fieldErrors.name}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>

            <div className="contact-field">
              <div
                className={[
                  "floating-field",
                  form.email.trim() ? "has-value" : "",
                  fieldErrors.email ? "has-error" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={160}
                  placeholder=" "
                  value={form.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={
                    fieldErrors.email ? "contact-email-error" : undefined
                  }
                />
                <label htmlFor="contact-email">
                  Email <span aria-hidden="true">*</span>
                </label>
                <span className="floating-focus-line" aria-hidden="true" />
              </div>

              <AnimatePresence>
                {fieldErrors.email && (
                  <motion.span
                    className="field-error"
                    id="contact-email-error"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                  >
                    {fieldErrors.email}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="contact-field">
            <div
              className="subject-suggestions"
              role="group"
              aria-label="Quick subject suggestions"
            >
              <span className="subject-suggestions-label">Quick topics:</span>
              {SUBJECT_SUGGESTIONS.map((suggestion) => {
                const isSelected = form.subject.trim() === suggestion;
                return (
                  <motion.button
                    key={suggestion}
                    type="button"
                    className={`subject-pill${isSelected ? " is-selected" : ""}`}
                    aria-pressed={isSelected}
                    disabled={isSubmitting}
                    onClick={() => handleSelectSuggestion(suggestion)}
                    whileHover={isSubmitting ? undefined : { y: -2, scale: 1.02 }}
                    whileTap={isSubmitting ? undefined : { scale: 0.97 }}
                    transition={SPRING_SNAPPY}
                  >
                    {suggestion}
                  </motion.button>
                );
              })}
            </div>

            <div
              className={[
                "floating-field",
                form.subject.trim() ? "has-value" : "",
                fieldErrors.subject ? "has-error" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <input
                ref={subjectInputRef}
                id="contact-subject"
                name="subject"
                type="text"
                autoCapitalize="sentences"
                enterKeyHint="next"
                required
                maxLength={160}
                placeholder=" "
                value={form.subject}
                onChange={handleChange}
                onBlur={handleBlur}
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.subject)}
                aria-describedby={
                  fieldErrors.subject ? "contact-subject-error" : undefined
                }
              />
              <label htmlFor="contact-subject">
                Subject <span aria-hidden="true">*</span>
              </label>
              <span className="floating-focus-line" aria-hidden="true" />
            </div>

            <AnimatePresence>
              {fieldErrors.subject && (
                <motion.span
                  className="field-error"
                  id="contact-subject-error"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                >
                  {fieldErrors.subject}
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          <div className="contact-field">
            <div
              className={[
                "floating-field floating-textarea",
                form.message.trim() ? "has-value" : "",
                fieldErrors.message ? "has-error" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <textarea
                id="contact-message"
                name="message"
                rows={5}
                autoCapitalize="sentences"
                enterKeyHint="enter"
                required
                maxLength={MAX_MESSAGE_LENGTH}
                placeholder=" "
                value={form.message}
                onChange={handleChange}
                onBlur={handleBlur}
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.message)}
                aria-describedby={
                  fieldErrors.message ? "contact-message-error" : undefined
                }
              />
              <label htmlFor="contact-message">
                Message <span aria-hidden="true">*</span>
              </label>
              <span className="floating-focus-line" aria-hidden="true" />
            </div>

            <div className="contact-message-meta">
              <AnimatePresence>
                {fieldErrors.message ? (
                  <motion.span
                    className="field-error"
                    id="contact-message-error"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                  >
                    {fieldErrors.message}
                  </motion.span>
                ) : (
                  <span className="contact-message-tip">
                    Minimum 10 characters
                  </span>
                )}
              </AnimatePresence>

              <span
                className={`contact-char-count${nearLimit ? " is-near-limit" : ""}`}
                aria-live="off"
              >
                {messageCount} / {MAX_MESSAGE_LENGTH}
              </span>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {(status === "success" || status === "error") && feedback && (
              <motion.div
                key={`${status}-${errorPulse}`}
                className={`contact-status-banner is-${status}`}
                role={status === "error" ? "alert" : "status"}
                aria-live="polite"
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  transition: { duration: 0.3, ease: EASE_OUT_EXPO },
                }}
                exit={{
                  opacity: 0,
                  y: -6,
                  scale: 0.98,
                  transition: { duration: 0.18, ease: "easeIn" },
                }}
              >
                <span className="contact-status-icon" aria-hidden="true">
                  {status === "success" ? (
                    <svg viewBox="0 0 20 20" fill="none">
                      <motion.path
                        d="M5 10.5l3.3 3.3L15 6.8"
                        stroke="currentColor"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={shouldReduceMotion ? false : { pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.38, ease: EASE_OUT_EXPO }}
                      />
                    </svg>
                  ) : (
                    "!"
                  )}
                </span>
                <span>{feedback}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="contact-form-footer">
            <motion.button
              type="submit"
              className={`btn primary contact-submit-btn${
                status === "success" ? " is-sent" : ""
              }${status === "error" ? " is-error-state" : ""}`}
              disabled={isSubmitting}
              initial="rest"
              animate={
                status === "error" && !shouldReduceMotion
                  ? { x: [0, -5, 5, -3, 3, 0], transition: { duration: 0.34 } }
                  : { x: 0 }
              }
              whileHover={isSubmitting ? undefined : "hover"}
              whileTap={isSubmitting ? undefined : { scale: 0.98 }}
              variants={{
                rest: { y: 0 },
                hover: {
                  y: -2,
                  transition: { duration: 0.18, ease: EASE_OUT_EXPO },
                },
              }}
            >
              {isSubmitting ? (
                <>
                  <span className="contact-spinner" aria-hidden="true" />
                  <span>Sending message...</span>
                </>
              ) : status === "success" ? (
                <>
                  <span aria-hidden="true">✓</span>
                  <span>Message Sent</span>
                </>
              ) : (
                <>
                  <span>{status === "error" ? "Try Again" : "Send Message"}</span>
                  <motion.span
                    className="arrow-nudge"
                    aria-hidden="true"
                    variants={arrowDiagonalVariants}
                  >
                    ↗
                  </motion.span>
                </>
              )}
            </motion.button>

            <span className="contact-form-hint">
              Delivered directly via Formspree · Replies sent to your email
            </span>
          </div>
        </form>
      </div>
    </motion.article>
  );
}
