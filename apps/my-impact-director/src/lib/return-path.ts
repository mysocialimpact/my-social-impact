export function safeReturnPath(value?: string, fallback = "/reviews") {
  if (
    !value ||
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\u0000-\u001f]/.test(value)
  )
    return fallback;
  const url = new URL(value, "https://www.myimpactdirector.com");
  return url.origin === "https://www.myimpactdirector.com" &&
    (/^\/reviews(?:\/|$)/.test(url.pathname) ||
      (url.pathname === "/shared" &&
        /^#named\.[a-f0-9-]{36}\.[\w-]{43}$/i.test(url.hash)) ||
      url.pathname === "/account" ||
      /^\/excellence\/(?:snapshot(?:\/results)?|dashboard|account|staff(?:\/[a-z0-9-]{1,100})?|purpose(?:\/assessment|\/evidence)?|data(?:\/assessment)?|assessments|reports(?:\/[a-z0-9-]{1,64})?|join\/[a-f0-9]{64})$/.test(
        url.pathname,
      ) ||
      [
        "/about",
        "/great-british-impact-challenge",
        "/great-african-impact-challenge",
        "/african-impact-challenge",
        "/bespoke-solutions",
        "/bespoke-solutions/ai-ready",
        "/book",
        "/account/research",
        "/founder/impact",
        "/founder/roadmap",
        "/founder/meetings",
        "/founder/promo-codes",
      ].includes(url.pathname) ||
      url.pathname === "/account/security" ||
      url.pathname === "/founder" ||
      url.pathname === "/founder/engagement/records" ||
      /^\/founder\/engagement(?:\/[a-f0-9-]{36})?$/.test(url.pathname) ||
      /^\/founder\/people(?:\/[a-zA-Z0-9_-]+)?$/.test(url.pathname) ||
      url.pathname === "/admin" ||
      url.pathname === "/review" ||
      url.pathname === "/")
    ? value
    : fallback;
}
