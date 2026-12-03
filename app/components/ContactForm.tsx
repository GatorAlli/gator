"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";

/* Contact brief: three one-tap questions, then contact details, sent via mailto */
const EMAIL = "gator.alli.dev@gmail.com";

type ChoiceKey = "project" | "budget" | "timeline";
type ChoiceStep = {
  key: ChoiceKey;
  label: string;
  question: string;
  options: { value: string; hint?: string }[];
};

const CHOICE_STEPS: ChoiceStep[] = [
  {
    key: "project",
    label: "Project",
    question: "What are we building?",
    options: [
      { value: "A new website", hint: "Brand, portfolio or landing page" },
      { value: "A web app", hint: "Bookings, dashboards or tools" },
      { value: "A redesign", hint: "A site you already have" },
      { value: "Not sure yet", hint: "We can work it out together" },
    ],
  },
  {
    key: "budget",
    label: "Budget",
    question: "What’s your budget?",
    options: [
      { value: "<15k BDT" },
      { value: "15-30k BDT" },
      { value: "30-60k BDT" },
      { value: "60k+ BDT" },
    ],
  },
  {
    key: "timeline",
    label: "Timeline",
    question: "When do you need it?",
    options: [
      { value: "As soon as possible" },
      { value: "In 1–2 months" },
      { value: "In 3+ months" },
      { value: "Just exploring" },
    ],
  },
];

const LABELS = [...CHOICE_STEPS.map((s) => s.label), "Contact"];
const TOTAL = LABELS.length;
const LAST = TOTAL - 1;

const EMPTY_ANSWERS: Record<ChoiceKey, string> = {
  project: "",
  budget: "",
  timeline: "",
};
const EMPTY_CONTACT = { name: "", email: "", note: "" };

function fieldError(el: HTMLInputElement) {
  if (el.validity.valueMissing)
    return el.type === "email"
      ? "We need an email to reply to."
      : "Tell us what to call you.";
  if (el.validity.typeMismatch) return "That email looks off. Check for typos.";
  return "";
}

export default function ContactForm() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState(EMPTY_ANSWERS);
  const [contact, setContact] = useState(EMPTY_CONTACT);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({ name: "", email: "" });
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const legendRef = useRef<HTMLLegendElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // Move focus to the new question after the visitor changes step.
  useEffect(() => {
    if (!moved.current) return;
    (sent ? doneRef.current : legendRef.current)?.focus();
  }, [step, sent]);

  const goTo = (next: number) => {
    moved.current = true;
    setError("");
    setStep(next);
  };

  const subject = `New project brief from ${contact.name.trim()}`;
  const body = [
    "Hi Gator,",
    "",
    ...CHOICE_STEPS.map((s) => `${s.label}: ${answers[s.key]}`),
    ...(contact.note.trim() ? ["", contact.note.trim()] : []),
    "",
    contact.name.trim(),
    contact.email.trim(),
  ].join("\n");

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (step < LAST) {
      if (!answers[CHOICE_STEPS[step].key]) {
        setError("Pick one to continue.");
        form.querySelector<HTMLInputElement>('input[type="radio"]')?.focus();
        return;
      }
      goTo(step + 1);
      return;
    }
    const nameEl = form.elements.namedItem("full_name") as HTMLInputElement;
    const emailEl = form.elements.namedItem("email") as HTMLInputElement;
    const next = { name: fieldError(nameEl), email: fieldError(emailEl) };
    setErrors(next);
    if (next.name || next.email) {
      (next.name ? nameEl : emailEl).focus();
      return;
    }
    const crlf = (text: string) =>
      encodeURIComponent(text.replace(/\n/g, "\r\n"));
    window.location.assign(
      `mailto:${EMAIL}?subject=${crlf(subject)}&body=${crlf(body)}`,
    );
    moved.current = true;
    setSent(true);
  };

  const copyBrief = async () => {
    try {
      await navigator.clipboard.writeText(
        `To: ${EMAIL}\nSubject: ${subject}\n\n${body}`,
      );
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const restart = () => {
    setAnswers(EMPTY_ANSWERS);
    setContact(EMPTY_CONTACT);
    setErrors({ name: "", email: "" });
    setCopied(false);
    setSent(false);
    goTo(0);
  };

  const current = step < LAST ? CHOICE_STEPS[step] : null;

  return (
    <div className="brief">
      <div className="brief-bar">
        <span>{sent ? "Done" : LABELS[step]}</span>
        <span aria-hidden="true">
          {sent ? `${TOTAL} of ${TOTAL}` : `${step + 1} of ${TOTAL}`}
        </span>
      </div>
      <progress
        className="brief-progress"
        max={TOTAL}
        value={sent ? TOTAL : step + 1}
        aria-label={
          sent
            ? "Brief complete"
            : `Step ${step + 1} of ${TOTAL}: ${LABELS[step]}`
        }
      />

      {sent ? (
        <div className="brief-body brief-done">
          <h3 ref={doneRef} tabIndex={-1}>
            Now hit send.
          </h3>
          <p>
            Your email app should be open with your answers filled in. Send it
            and it comes straight to us.
          </p>
          <p>
            Nothing opened?{" "}
            <button type="button" className="brief-link" onClick={copyBrief}>
              Copy the brief
            </button>{" "}
            and email it to{" "}
            <a className="brief-link" href={`mailto:${EMAIL}`}>
              {EMAIL}
            </a>
            .
          </p>
          <p className="brief-status" role="status">
            {copied ? "Copied to your clipboard." : ""}
          </p>
          <div className="brief-nav">
            <button type="button" className="brief-back" onClick={restart}>
              Start over
            </button>
          </div>
        </div>
      ) : (
        <form
          ref={formRef}
          className="brief-body"
          aria-labelledby="contact-title"
          noValidate
          onSubmit={onSubmit}
        >
          {current ? (
            <fieldset
              key={step}
              className="brief-step"
              aria-describedby={error ? "brief-error" : undefined}
            >
              <legend ref={legendRef} tabIndex={-1} className="brief-q">
                {current.question}
              </legend>
              <div className="brief-options">
                {current.options.map((option) => (
                  <label className="brief-option" key={option.value}>
                    <input
                      type="radio"
                      name={current.key}
                      value={option.value}
                      checked={answers[current.key] === option.value}
                      onChange={() => {
                        setAnswers((a) => ({
                          ...a,
                          [current.key]: option.value,
                        }));
                        setError("");
                      }}
                    />
                    <span className="opt-text">
                      {option.value}
                      {option.hint && <small>{option.hint}</small>}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : (
            <fieldset key={step} className="brief-step">
              <legend ref={legendRef} tabIndex={-1} className="brief-q">
                Where can we reach you?
              </legend>
              <p className="brief-recap">
                {CHOICE_STEPS.map((s, index) => (
                  <span key={s.key}>
                    {index > 0 && <span aria-hidden="true"> · </span>}
                    <button
                      type="button"
                      onClick={() => goTo(index)}
                      aria-label={`Change ${s.label.toLowerCase()}: ${answers[s.key]}`}
                    >
                      {answers[s.key]}
                    </button>
                  </span>
                ))}
              </p>
              <div className="brief-fields">
                <div className="brief-field">
                  <label htmlFor="brief-name">Your name</label>
                  <input
                    id="brief-name"
                    name="full_name"
                    autoComplete="name"
                    enterKeyHint="next"
                    maxLength={100}
                    required
                    value={contact.name}
                    aria-invalid={errors.name ? true : undefined}
                    aria-describedby="brief-name-error"
                    onChange={(e) => {
                      setContact((c) => ({ ...c, name: e.target.value }));
                      if (errors.name && !fieldError(e.target))
                        setErrors((x) => ({ ...x, name: "" }));
                    }}
                    onBlur={(e) => {
                      if (e.target.value)
                        setErrors((x) => ({
                          ...x,
                          name: fieldError(e.target),
                        }));
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        formRef.current
                          ?.querySelector<HTMLInputElement>("#brief-email")
                          ?.focus();
                      }
                    }}
                  />
                  <p
                    id="brief-name-error"
                    className="field-error"
                    aria-live="polite"
                  >
                    {errors.name}
                  </p>
                </div>
                <div className="brief-field">
                  <label htmlFor="brief-email">Email</label>
                  <input
                    id="brief-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="send"
                    maxLength={160}
                    required
                    value={contact.email}
                    aria-invalid={errors.email ? true : undefined}
                    aria-describedby="brief-email-error"
                    onChange={(e) => {
                      setContact((c) => ({ ...c, email: e.target.value }));
                      if (errors.email && !fieldError(e.target))
                        setErrors((x) => ({ ...x, email: "" }));
                    }}
                    onBlur={(e) => {
                      if (e.target.value)
                        setErrors((x) => ({
                          ...x,
                          email: fieldError(e.target),
                        }));
                    }}
                  />
                  <p
                    id="brief-email-error"
                    className="field-error"
                    aria-live="polite"
                  >
                    {errors.email}
                  </p>
                </div>
                <div className="brief-field brief-field-wide">
                  <label htmlFor="brief-note">
                    Anything else? <span>Optional</span>
                  </label>
                  <textarea
                    id="brief-note"
                    name="note"
                    rows={2}
                    maxLength={600}
                    value={contact.note}
                    onChange={(e) =>
                      setContact((c) => ({ ...c, note: e.target.value }))
                    }
                  />
                </div>
              </div>
            </fieldset>
          )}
          <p id="brief-error" className="brief-error" aria-live="polite">
            {error}
          </p>
          <div className="brief-nav">
            {step > 0 ? (
              <button
                type="button"
                className="brief-back"
                onClick={() => goTo(step - 1)}
              >
                Back
              </button>
            ) : (
              <span />
            )}
            <button type="submit" className="primary-link brief-next">
              {step < LAST ? "Next" : "Send brief"}
            </button>
          </div>
        </form>
      )}

      <style jsx global>{`
        .gator-home .brief {
          --brief-error: #ffb199;
          position: relative;
          max-width: 860px;
          background: var(--bg);
          color: var(--text);
          text-align: left;
          accent-color: var(--primary);
        }
        .gator-home .contact .brief :focus-visible {
          outline-color: var(--primary);
        }
        .gator-home .brief-bar {
          display: flex;
          justify-content: space-between;
          gap: 16px;
          padding: 20px clamp(20px, 3.5vw, 40px) 14px;
          font: 600 14px/1.4 var(--font-sans);
          color: var(--muted);
        }
        .gator-home .brief-progress {
          display: block;
          width: 100%;
          height: 2px;
          appearance: none;
          border: 0 solid;
          overflow: clip;
          background: var(--line);
        }
        .gator-home .brief-progress::-webkit-progress-bar {
          background: transparent;
        }
        .gator-home .brief-progress::-webkit-progress-value {
          background: var(--primary);
          transition: inline-size 0.3s ease-out;
        }
        .gator-home .brief-progress::-moz-progress-bar {
          background: var(--primary);
        }
        .gator-home .brief-body {
          padding: clamp(28px, 4vw, 48px) clamp(20px, 3.5vw, 40px)
            clamp(20px, 3vw, 28px);
        }
        .gator-home .brief-step {
          border: 0;
          margin: 0;
          padding: 0;
          min-width: 0;
        }
        .gator-home .brief-q,
        .gator-home .brief-done h3 {
          float: none;
          display: block;
          width: 100%;
          padding: 0;
          margin: 0 0 28px;
          font: 400 clamp(28px, 3.6vw, 44px) / 1.05 var(--font-display);
          letter-spacing: -0.03em;
          scroll-margin-top: 120px;
        }
        .gator-home .brief-q:focus,
        .gator-home .brief-done h3:focus {
          outline: none;
        }
        .gator-home .brief-options {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 8px;
        }
        .gator-home .brief-option {
          display: flex;
          align-items: center;
          gap: 14px;
          min-height: 64px;
          padding: 14px 18px;
          border: 1px solid var(--line);
          border-radius: 6px;
          cursor: pointer;
          transition: border-color 0.15s;
        }
        .gator-home .brief-option input {
          width: 18px;
          height: 18px;
          margin: 0;
          flex-shrink: 0;
        }
        .gator-home .opt-text {
          display: flex;
          flex-direction: column;
          gap: 2px;
          font: 600 17px/1.3 var(--font-sans);
        }
        .gator-home .opt-text small {
          font: 400 14px/1.4 var(--font-sans);
          color: var(--muted);
        }
        @media (hover: hover) {
          .gator-home .brief-option:hover {
            border-color: var(--muted);
          }
        }
        .gator-home .brief-option:has(input:checked) {
          border-color: var(--primary);
        }
        .gator-home .brief-error,
        .gator-home .field-error {
          min-height: 1.5em;
          margin-top: 10px;
          font: 500 14px/1.5 var(--font-sans);
          color: var(--brief-error);
        }
        .gator-home .field-error {
          margin-top: 4px;
        }
        .gator-home .brief-recap {
          margin: -14px 0 28px;
          font: 500 15px/1.6 var(--font-sans);
          color: var(--muted);
        }
        .gator-home .brief-recap button {
          padding: 0;
          border: 0;
          background: none;
          font: inherit;
          color: var(--text);
          text-decoration: underline;
          text-decoration-color: var(--line);
          text-underline-offset: 4px;
        }
        @media (hover: hover) {
          .gator-home .brief-recap button:hover {
            text-decoration-color: currentColor;
          }
        }
        .gator-home .brief-fields {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 6px 24px;
        }
        .gator-home .brief-field-wide {
          grid-column: 1 / -1;
        }
        .gator-home .brief-field label {
          display: block;
          margin-bottom: 8px;
          font: 600 14px/1.4 var(--font-sans);
        }
        .gator-home .brief-field label span {
          margin-left: 6px;
          font-weight: 400;
          color: var(--muted);
        }
        .gator-home .brief-field input,
        .gator-home .brief-field textarea {
          display: block;
          width: 100%;
          min-height: 50px;
          padding: 12px 14px;
          border: 1px solid var(--line);
          border-radius: 6px;
          background: #0b120b;
          color: var(--text);
          font: 500 max(1rem, 17px) / 1.4 var(--font-sans);
          transition: border-color 0.15s;
        }
        .gator-home .brief-field textarea {
          resize: vertical;
          max-height: 260px;
        }
        .gator-home .brief-field input:focus,
        .gator-home .brief-field textarea:focus {
          outline: 2px solid var(--primary);
          outline-offset: -1px;
          border-color: var(--primary);
        }
        .gator-home .brief-field [aria-invalid="true"] {
          border-color: var(--brief-error);
        }
        .gator-home .brief-nav {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          margin-top: 8px;
        }
        .gator-home .brief-back {
          min-height: 48px;
          padding: 12px 0;
          border: 0;
          background: none;
          font: 600 15px/1.4 var(--font-sans);
          color: var(--muted);
        }
        @media (hover: hover) {
          .gator-home .brief-back:hover {
            color: var(--text);
          }
        }
        .gator-home .brief-next {
          justify-content: center;
          min-width: 140px;
        }
        .gator-home .brief-done > p {
          max-width: 54ch;
          margin-bottom: 12px;
          font: 500 17px/1.6 var(--font-sans);
          color: var(--muted);
        }
        .gator-home .brief-done .brief-status {
          min-height: 1.6em;
          color: var(--text);
          font-size: 15px;
        }
        .gator-home .brief-link {
          padding: 0;
          border: 0;
          background: none;
          font: inherit;
          color: var(--text);
          text-decoration: underline;
          text-underline-offset: 4px;
        }
        @media (max-width: 680px) {
          .gator-home .brief-options,
          .gator-home .brief-fields {
            grid-template-columns: minmax(0, 1fr);
          }
          .gator-home .brief-option {
            min-height: 58px;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .gator-home .brief-progress::-webkit-progress-value {
            transition: none;
          }
        }
      `}</style>
    </div>
  );
}
