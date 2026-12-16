"use client";
import Link from "next/link";
import Image from "next/image";
import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { impactFrameworks } from "@/lib/impact-frameworks";
import { FOUNDER_OWNER } from "@/lib/founder-policy";
import { api, useSession } from "./session";
import { recordVisit } from "./service-contact";
const builtAt = new Date(process.env.MID_BUILD_TIME!);
const buildNumber = Math.floor(builtAt.getTime() / 1000);
const buildDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Kampala",
  day: "2-digit",
  month: "short",
  year: "numeric",
}).format(builtAt);
const buildTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Kampala",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
}).format(builtAt);
export function Header() {
  const path = usePathname();
  return /^\/reviews\/[a-f0-9-]{36}$/.test(path) ? (
    <Suspense fallback={<HeaderContents />}>
      <ReviewHeader />
    </Suspense>
  ) : (
    <HeaderContents />
  );
}
function ReviewHeader() {
  return <HeaderContents audience={useSearchParams().get("audience")} />;
}
function HeaderContents({ audience }: { audience?: string | null }) {
  const [open, setOpen] = useState(false),
    path = usePathname(),
    header = useRef<HTMLElement>(null),
    toggle = useRef<HTMLButtonElement>(null),
    nav = useRef<HTMLElement>(null),
    frameworks = useRef<HTMLDetailsElement>(null);
  const { user } = useSession(),
    preview =
      user?.founder && (audience === "customer" || audience === "visitor"),
    signedIn =
      !!user && !user.anonymous && !(preview && audience === "visitor");
  const showBuild =
    !preview &&
    signedIn &&
    user.emailVerified &&
    user.founder &&
    user.id === FOUNDER_OWNER;
  const [switching, setSwitching] = useState(false),
    [switchError, setSwitchError] = useState("");
  async function changeWorkspace(mode: "founder" | "user") {
    if (switching) return;
    setSwitching(true);
    setSwitchError("");
    try {
      await api("/api/account/workspace-mode", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const url = new URL(location.href);
      if (inReview) {
        url.searchParams.delete("audience");
        if (url.href === location.href) location.reload();
        else location.replace(url.href);
      } else location.assign(mode === "user" ? "/reviews" : "/founder");
    } catch (e) {
      setSwitching(false);
      setSwitchError(
        e instanceof Error ? e.message : "Could not switch workspace.",
      );
    }
  }
  const inReview = /^\/reviews\/[a-f0-9-]{36}/.test(path);
  const accountHref = signedIn
    ? "/account"
    : inReview
      ? "/login?next=" + encodeURIComponent(path)
      : "/login";
  const accountLabel = signedIn ? "My account" : "Log in / Sign up";
  const accountCurrent =
    path === (signedIn ? "/account" : "/login") ? "page" : undefined;
  useEffect(() => {
    recordVisit();
  }, []);
  useEffect(() => {
    const el = header.current;
    if (!el) return;
    const measure = () =>
      document.documentElement.style.setProperty(
        "--header-height",
        `${el.getBoundingClientRect().height}px`,
      );
    measure();
    const o = new ResizeObserver(measure);
    o.observe(el);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    setOpen(false);
    frameworks.current?.removeAttribute("open");
    if (path === "/" && location.hash === "#upload")
      requestAnimationFrame(() =>
        document
          .querySelector<HTMLElement>(
            '#hero-report-file, #upload input[name="email"]',
          )
          ?.focus({ preventScroll: true }),
      );
  }, [path]);
  useEffect(() => {
    if (!open) return;
    nav.current?.querySelector("a")?.focus({ preventScroll: true });

    const dismissOutside = (event: Event) => {
      if (
        event.target instanceof Node &&
        !header.current?.contains(event.target)
      )
        setOpen(false);
    };
    const dismiss = () => setOpen(false);
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus({ preventScroll: true });
    };

    // Touching an iOS link can blur the current item before the click arrives.
    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("focusin", dismissOutside);
    window.addEventListener("hashchange", dismiss);
    window.addEventListener("pageshow", dismiss);
    window.addEventListener("keydown", dismissOnEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("focusin", dismissOutside);
      window.removeEventListener("hashchange", dismiss);
      window.removeEventListener("pageshow", dismiss);
      window.removeEventListener("keydown", dismissOnEscape);
    };
  }, [open]);

  // Let the browser follow links from the expanded menu, including anchors.
  const MenuLink = open ? "a" : Link;
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header
        ref={header}
        className={`site-header campaign-header simple-header ${["/login", "/register", "/signup"].includes(path) ? "is-auth-page" : ""}`}
      >
        <div
          className={showBuild ? "header-founder-brand" : "header-brand-slot"}
        >
          <Link className="brand" href="/" onClick={() => setOpen(false)}>
            <Image
              src="/brand/my-impact-director-horizontal.svg"
              alt="My Impact Director — Home"
              width={580}
              height={190}
              sizes="(max-width:700px) 130px, 194px"
              priority
            />
          </Link>
          {showBuild && (
            <time
              className="founder-build-stamp"
              dateTime={builtAt.toISOString()}
              aria-label={`Build ${buildNumber}, ${buildDate} at ${buildTime} Kampala time`}
            >
              <strong>Build {buildNumber}</strong>
              <span>{buildDate}</span>
              <span>{buildTime} EAT</span>
            </time>
          )}
        </div>
        <nav
          ref={nav}
          id="main-nav"
          aria-label="Main navigation"
          className={open ? "is-open" : ""}
        >
          <MenuLink
            className="header-menu-extra"
            href="/"
            aria-current={path === "/" ? "page" : undefined}
          >
            Home
          </MenuLink>
          <MenuLink
            href="/impact-report-reviews"
            aria-current={
              path === "/impact-report-reviews" ? "page" : undefined
            }
          >
            Report Reviews
          </MenuLink>
          <details
            ref={frameworks}
            className="header-frameworks"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget))
                event.currentTarget.open = false;
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape" && event.currentTarget.open) {
                event.currentTarget.open = false;
                event.currentTarget.querySelector("summary")?.focus();
              }
            }}
          >
            <summary>Frameworks</summary>
            <div className="header-framework-links">
              {impactFrameworks.map(({ name, path: href }) => (
                <a key={href} href={href} aria-current={path === href ? "page" : undefined}>
                  {name}
                </a>
              ))}
            </div>
          </details>
          <MenuLink
            href="/about"
            aria-current={path === "/about" ? "page" : undefined}
          >
            About Us
          </MenuLink>
          <MenuLink
            href="/impact"
            aria-current={path === "/impact" ? "page" : undefined}
          >
            Our Impact
          </MenuLink>
          <MenuLink
            href="/pricing"
            aria-current={path === "/pricing" ? "page" : undefined}
          >
            Pricing
          </MenuLink>
          <MenuLink
            href="/games"
            className="header-menu-extra"
            aria-current={path === "/games" ? "page" : undefined}
          >
            Games
          </MenuLink>
          <MenuLink
            className="header-menu-extra"
            href="/about#contact"
            onClick={() => {
              if (open) requestAnimationFrame(() => setOpen(false));
            }}
          >
            Contact
          </MenuLink>
          <MenuLink
            href="/reviews"
            aria-current={path.startsWith("/reviews") ? "page" : undefined}
          >
            My Reports
          </MenuLink>
          {/* Document navigation opens these pages at the top in mobile WebKit. */}
          {impactFrameworks.map(({ name, path: href }) => (
            <a
              key={href}
              className="header-menu-framework"
              href={href}
              aria-current={path === href ? "page" : undefined}
            >
              {name}
            </a>
          ))}
          <MenuLink
            href="/review"
            className="header-menu-review"
          >
            Free report review
          </MenuLink>
          <MenuLink
            className="header-menu-auth"
            href={accountHref}
            aria-current={accountCurrent}
          >
            {accountLabel}
          </MenuLink>
          {!preview &&
            signedIn &&
            user.emailVerified &&
            (user.founder || user.founderInUserMode) && (
              <div
                role="group"
                aria-label="Workspace view"
                className="workspace-switch"
              >
                <button
                  type="button"
                  aria-label="User workspace"
                  aria-pressed={!!user.founderInUserMode}
                  disabled={switching}
                  onClick={() => void changeWorkspace("user")}
                >
                  User
                </button>
                <button
                  type="button"
                  aria-label="Founder workspace"
                  aria-pressed={user.founder}
                  disabled={switching}
                  onClick={() => void changeWorkspace("founder")}
                >
                  Founder
                </button>
                {switchError && <span role="alert">{switchError}</span>}
              </div>
            )}
        </nav>
        <Link
          className="header-future"
          href="/beyond-the-report"
          aria-current={path === "/beyond-the-report" ? "page" : undefined}
          onClick={() => setOpen(false)}
        >
          Future of Impact
        </Link>
        <Link
          href={accountHref}
          className="header-auth"
          aria-current={accountCurrent}
          onClick={() => setOpen(false)}
        >
          {accountLabel}
        </Link>
        {(!inReview || signedIn) && (
          <Link
            href={
              inReview
                ? "/reviews"
                : path === "/review"
                  ? "/review#upload"
                  : "/review"
            }
            className="header-review"
            onClick={(e) => {
              setOpen(false);
            }}
          >
            {inReview
              ? "My review workspace"
              : path === "/review"
                ? "Go to upload"
                : "Free report review"}
          </Link>
        )}
        <button
          ref={toggle}
          className="menu-toggle"
          aria-expanded={open}
          aria-controls="main-nav"
          onClick={() => setOpen(!open)}
        >
          {open ? "Close" : "Menu"}
          <span aria-hidden="true">{open ? "×" : "+"}</span>
        </button>
      </header>
    </>
  );
}
