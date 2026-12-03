import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/reviews",
        "/admin",
        "/login",
        "/register",
        "/signup",
        "/founder",
        "/review",
        "/access",
        "/open/",
        "/shared",
      ],
    },
    sitemap: "https://www.myimpactdirector.com/sitemap.xml",
  };
}
