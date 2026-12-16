"use client";
import Link from "next/link";
import Image from "next/image";
import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { excellence, impactFrameworks } from "@/lib/impact-frameworks";
import { designReviewPath } from "@/lib/service-journeys";
import { FOUNDER_OWNER } from "@/lib/founder-policy";
import { api, useSession } from "./session";
import { SectionNavigation } from "./section-navigation";
import { Arrow } from "./icons";
import { recordVisit } from "./service-contact";
const topicLinks = [
  { name: "Our Impact", path: "/impact" },
  ...impactFrameworks,
  { name: "The Impact Design Review", path: designReviewPath },
];
const builtAt = new Date(process.env.MID_BUILD_TIME!);
const buildLabel = process.env.MID_BUILD_LABEL;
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
function FutureLink({
  active,
  compact,
  dismiss,
}: {
  active: boolean;
  compact?: boolean;
  dismiss: () => void;
}) {
  return (
    <Link
      className={`header-future header-future-${compact ? "compact" : "secondary"}`}
      href="/beyond-the-report"
      aria-current={active ? "page" : undefined}
      onClick={dismiss}
    >
      <span className="future-spark" aria-hidden="true" />
      {compact ? "Future of Impact" : "The Future of Impact"}
      <Arrow diagonal />
    </Link>
  );
}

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
  // Vercel can render the revalidated homepage under its internal /index route.
  const pathname = usePathname();
  const path = pathname === "/index" ? "/" : pathname;
  const [open, setOpen] = useState(false),
    header = useRef<HTMLElement>(null),
    toggle = useRef<HTMLButtonElement>(null),
    nav = useRef<HTMLElement>(null);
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
  const inExcellence = path.startsWith("/excellence/");
  const topicCurrent = (href: string) =>
    path === href
      ? "page"
      : inExcellence && href === excellence.path
        ? "location"
        : undefined;
  const onFuture =
    path === "/beyond-the-report" || path.startsWith("/beyond-the-report/");
  const [atContact, setAtContact] = useState(false);
  const contactCurrent = path === "/about" && atContact;
  const dismiss = () => setOpen(false);

  useEffect(() => {
    if (path !== "/about") return;
    const update = () => {
      const contact = document
        .getElementById("contact")
        ?.getBoundingClientRect();
      const edge =
        (header.current?.getBoundingClientRect().bottom ?? 0) +
        (document.querySelector(".global-workspace")?.getBoundingClientRect()
          .height ?? 0);
      setAtContact(
        !!contact && contact.top <= edge + 48 && contact.bottom > edge,
      );
    };
    const observer = new ResizeObserver(update);
    if (header.current) observer.observe(header.current);
    const workspace = document.querySelector(".global-workspace");
    if (workspace) observer.observe(workspace);
    const main = document.getElementById("main");
    if (main) observer.observe(main);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
    };
  }, [path]);

  const inReview = /^\/reviews\/[a-f0-9-]{36}/.test(path);
  const accountHref = signedIn
    ? "/account"
    : inReview
      ? "/login?next=" + encodeURIComponent(path)
      : "/login";
  const accountLabel = signedIn ? "My account" : "Log in / Sign up";
  const accountCurrent = (
    signedIn
      ? path.startsWith("/account")
      : ["/login", "/register", "/signup"].includes(path)
  )
    ? "page"
    : undefined;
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
    return () => {
      o.disconnect();
      document.documentElement.style.removeProperty("--header-height");
    };
  }, [onFuture]);
  // Initial fragments can be positioned with the previous route's header or
  // fallback font. Correct once the new page has settled, unless the reader moves on.
  useEffect(() => {
    const hash = location.hash;
    if (!hash || path === "/shared") return;
    const target = document.getElementById(hash.slice(1));
    if (!target || (!onFuture && !target.hasAttribute("data-chapter"))) return;
    const controller = new AbortController();
    const cancel = () => controller.abort();
    for (const type of [
      "keydown",
      "pointerdown",
      "wheel",
      "touchstart",
      "popstate",
    ])
      window.addEventListener(type, cancel, {
        passive: true,
        signal: controller.signal,
      });
    void document.fonts.ready.then(() => {
      requestAnimationFrame(() => {
        if (
          !controller.signal.aborted &&
          location.hash === hash &&
          target.isConnected
        )
          target.scrollIntoView({ block: "start", behavior: "instant" });
        cancel();
      });
    });
    return cancel;
  }, [path, onFuture]);
  useEffect(() => {
    setOpen(false);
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
    const dismissOnRestore = (event: PageTransitionEvent) => {
      if (event.persisted) dismiss();
    };
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus({ preventScroll: true });
    };

    // Touching an iOS link can blur the current item before the click arrives.
    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("focusin", dismissOutside);
    window.addEventListener("hashchange", dismiss);
    window.addEventListener("pageshow", dismissOnRestore);
    window.addEventListener("keydown", dismissOnEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("focusin", dismissOutside);
      window.removeEventListener("hashchange", dismiss);
      window.removeEventListener("pageshow", dismissOnRestore);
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
        className="site-header campaign-header simple-header"
        data-theme={onFuture ? "dark" : "light"}
      >
        <div className="header-inner">
          <div
            className={showBuild ? "header-founder-brand" : "header-brand-slot"}
          >
            <Link className="brand" href="/" onClick={() => setOpen(false)}>
              <Image
                src={
                  onFuture
                    ? "/brand/my-impact-director-dark.svg"
                    : "/brand/my-impact-director-horizontal.svg"
                }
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
                aria-label={`${buildLabel}, ${buildDate} at ${buildTime} Kampala time`}
              >
                <strong>{buildLabel}</strong>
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
            <MenuLink href="/" aria-current={path === "/" ? "page" : undefined}>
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
            <MenuLink
              href="/about"
              aria-current={
                path === "/about" && !contactCurrent ? "page" : undefined
              }
            >
              About Us
            </MenuLink>
            <MenuLink
              href="/pricing"
              aria-current={path === "/pricing" ? "page" : undefined}
            >
              Pricing
            </MenuLink>
            <MenuLink
              href="/about#contact"
              aria-current={contactCurrent ? "location" : undefined}
              onClick={() => {
                if (open) requestAnimationFrame(() => setOpen(false));
              }}
            >
              Contact
            </MenuLink>
            <MenuLink
              className="progress-link"
              href="/reviews"
              aria-current={path.startsWith("/reviews") ? "page" : undefined}
            >
              My Progress
            </MenuLink>
            <MenuLink
              className="header-menu-framework"
              href="/beyond-the-report"
            >
              The Future of Impact
            </MenuLink>
            {/* Document navigation opens these pages at the top in mobile WebKit. */}
            {topicLinks.map(({ name, path: href }) => (
              <a
                key={href}
                className="header-menu-framework"
                href={href}
                aria-current={topicCurrent(href)}
              >
                {name}
              </a>
            ))}
            <MenuLink
              href="/review"
              className="header-menu-review"
              aria-current={path === "/review" ? "page" : undefined}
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
            className="progress-link progress-mobile"
            href="/reviews"
            onClick={dismiss}
          >
            My Progress
          </Link>
          <Link
            href={accountHref}
            className="header-auth"
            aria-current={accountCurrent}
            onClick={() => setOpen(false)}
          >
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <circle cx="12" cy="7" r="4" />
              <path d="M4 21v-1a8 6 0 0 1 16 0v1" />
            </svg>
            {accountLabel}
          </Link>
          {path === excellence.path || inExcellence ? (
            <Link
              className="header-review"
              href="/excellence/snapshot"
              onClick={dismiss}
            >
              Assess maturity
              <Arrow />
            </Link>
          ) : (
            (!inReview || signedIn) && (
              <Link
                href={
                  inReview
                    ? "/reviews"
                    : path === "/review"
                      ? "/review#upload"
                      : "/review"
                }
                className="header-review"
                onClick={dismiss}
                aria-current={path === "/review" ? "page" : undefined}
              >
                {inReview
                  ? "My review workspace"
                  : path === "/review"
                    ? "Go to upload"
                    : "Free report review"}
                <Arrow />
              </Link>
            )
          )}
          <button
            ref={toggle}
            className="menu-toggle"
            aria-expanded={open}
            aria-controls="main-nav"
            onClick={() => setOpen(!open)}
          >
            <span>{open ? "Close" : "Menu"}</span>
            <svg
              aria-hidden="true"
              width="22"
              height="22"
              viewBox="0 0 22 22"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                d={open ? "M4 4L18 18M4 18L18 4" : "M1 5H21M1 11H21M1 17H21"}
              />
            </svg>
          </button>
          <nav className="header-frameworks" aria-label="Methods and future">
            {topicLinks.map(({ name, path: href }) => (
              <a key={href} href={href} aria-current={topicCurrent(href)}>
                {name}
              </a>
            ))}
            <FutureLink active={onFuture} dismiss={dismiss} />
          </nav>
        </div>
        {onFuture && <SectionNavigation dismiss={dismiss} />}
      </header>
    </>
  );
}
