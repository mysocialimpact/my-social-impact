"use client";

import { CustomerError } from "@/components/customer-error";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { Arrow } from "@/components/icons";
import s from "./assessment.module.css";

export function Panel({
  label,
  title,
  children,
  disabled = false,
  icon,
}: {
  label: ReactNode;
  title: string;
  children: ReactNode;
  disabled?: boolean;
  icon?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        className={s.help}
        onClick={() => ref.current?.showModal()}
        disabled={disabled}
        aria-haspopup="dialog"
      >
        {icon}
        {label}
      </button>
      <dialog
        ref={ref}
        aria-label={title}
        className={s.dialog}
        onCancel={(e) => {
          if (disabled) e.preventDefault();
        }}
        onClick={(e) => {
          if (!disabled && e.target === e.currentTarget) ref.current?.close();
        }}
      >
        <div>
          <header>
            <h2>{title}</h2>
            <button
              type="button"
              className={s.close}
              aria-label="Close"
              disabled={disabled}
              onClick={() => ref.current?.close()}
            >
              ×
            </button>
          </header>
          {children}
        </div>
      </dialog>
    </>
  );
}

type FrameProps = {
  title: string;
  account?: string;
  journey?: ReactNode;
  exit?: () => void;
  returnToWebsite?: boolean;
  busy?: boolean;
  children: ReactNode;
  progress?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
};
export function AssessmentFrame({
  title,
  account,
  journey,
  exit,
  returnToWebsite,
  busy,
  children,
  progress,
  subtitle,
  actions,
}: FrameProps) {
  return (
    <div className={s.frame}>
      <header className={s.head}>
        <Link href="/" className={s.logo}>
          <img
            src="/brand/my-impact-director-horizontal.svg"
            alt="My Impact Director"
          />
        </Link>
        <Link
          className={s.brand}
          href="/social-impact-excellence"
          aria-current="location"
        >
          Social Impact Excellence
        </Link>
        <div className={s.tools}>
          {account && (
            <span className={s.account} title={account}>
              {account}
            </span>
          )}
          {journey && (
            <Panel
              title="Your journey"
              label="Journey"
              icon={<span aria-hidden="true">◇</span>}
            >
              <p>{account}</p>
              {journey}
              <p>
                <a href="mailto:marcus@mysocialimpact.org">
                  Need a hand? Contact Marcus Warry →
                </a>
              </p>
            </Panel>
          )}
          {exit ? (
            <button
              type="button"
              className={s.exit}
              data-website={returnToWebsite}
              disabled={busy}
              onClick={exit}
            >
              {returnToWebsite ? "Save & return to website" : "Save & exit"}
            </button>
          ) : (
            <Link className={s.exit} href="/excellence/dashboard">
              Dashboard
            </Link>
          )}
        </div>
      </header>
      <div className={s.body}>
        <div className={s.top}>
          <div className={s.title}>
            <h2>{title}</h2>
            {typeof subtitle === "string" ? <span>{subtitle}</span> : subtitle}
          </div>
          {progress}
        </div>
        <div className={s.content}>{children}</div>
      </div>
      {actions}
    </div>
  );
}

export function Controls({
  back,
  next,
  disabled,
  first,
  error,
  label,
  children,
}: {
  back: () => void;
  next: () => void;
  disabled?: boolean;
  first?: boolean;
  error?: string;
  label: string;
  children?: ReactNode;
}) {
  return (
    <nav className={s.footer} aria-label="Assessment navigation">
      <div>
        <button className={s.back} disabled={first || disabled} onClick={back}>
          <Arrow /> Back
        </button>
        <div className={s.status}>
          {error ? <CustomerError message={error} /> : children}
        </div>
        <button className={s.next} disabled={disabled} onClick={next}>
          {label}
          <Arrow />
        </button>
      </div>
    </nav>
  );
}

export function Rating({
  labels,
  descriptions,
  score,
  choose,
  disabled,
}: {
  labels: readonly string[];
  descriptions: readonly string[];
  score: number | null;
  choose: (level: number) => void;
  disabled?: boolean;
}) {
  const [level, setLevel] = useState(score ?? 1);
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <div className={s.rating}>
      <div className={s.scaleHead}>
        <strong>Choose a score</strong>
        <button
          className={s.help}
          aria-haspopup="dialog"
          onClick={() => {
            setLevel(score ?? 1);
            dialog.current?.showModal();
          }}
        >
          <span aria-hidden="true">?</span> Score guide
        </button>
      </div>
      <div
        className={s.options}
        role="group"
        aria-label="Select a score from 1 to 5"
      >
        {labels.map((text, i) => (
          <button
            key={text}
            disabled={disabled}
            aria-pressed={score === i + 1}
            onClick={() => choose(i + 1)}
          >
            <b>
              {i + 1}{" "}
              <svg
                aria-hidden="true"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="m12 1 3.3 6.9 7.6 1.1-5.5 5.3 1.3 7.6-6.7-3.6-6.7 3.6 1.3-7.6L1.1 9l7.6-1.1Z" />
              </svg>
            </b>
            <span>{text}</span>
            <i aria-hidden="true">{score === i + 1 ? "✓" : ""}</i>
          </button>
        ))}
      </div>
      <dialog className={s.dialog} ref={dialog} aria-label="Score guide">
        <div>
          <header>
            <h2>Score guide</h2>
            <button
              className={s.close}
              aria-label="Close"
              onClick={() => dialog.current?.close()}
            >
              ×
            </button>
          </header>
          <div className={s.levels}>
            {labels.map((text, i) => (
              <button
                key={text}
                aria-label={`Level ${i + 1} · ${text}`}
                aria-pressed={level === i + 1}
                onClick={() => setLevel(i + 1)}
              >
                {i + 1} ★
              </button>
            ))}
          </div>
          <div aria-live="polite">
            <h3>{labels[level - 1]}</h3>
            <p>{descriptions[level - 1]}</p>
          </div>
          <button
            className={s.next}
            onClick={() => {
              choose(level);
              dialog.current?.close();
            }}
          >
            Select level {level}
            <Arrow />
          </button>
        </div>
      </dialog>
    </div>
  );
}
