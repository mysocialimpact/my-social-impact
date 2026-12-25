import { chromium, expect } from "@playwright/test";

const baseURL = process.env.QA_BASE_URL || "http://localhost:3000";
const browser = await chromium.launch({
  executablePath: process.env.QA_BROWSER,
  args: ["--no-sandbox"],
});
const regions = [
  [
    "The Great British Impact Challenge",
    "/great-british-impact-challenge",
    "uk",
  ],
  ["The African Impact Challenge", "/african-impact-challenge", "africa"],
];

try {
  for (const width of [1440, 768, 390, 320]) {
    const page = await browser.newPage({
      baseURL,
      viewport: { width, height: width === 320 ? 640 : 860 },
      reducedMotion: "reduce",
    });
    await page.route("**/api/**", (route) => route.fulfill({ json: {} }));
    await page.goto("/great-african-impact-challenge");
    const header = page.locator(".header-frameworks");
    const entry = header.getByRole("link", {
      name: "The Great Impact Challenge",
      exact: true,
    });
    for (const [name, path, region] of regions) {
      await expect(entry).toBeInViewport({ ratio: 0.99 });
      await expect(entry).toHaveAttribute("href", "/great-impact-challenge");
      await entry.click();
      await expect(page).toHaveURL("/great-impact-challenge");
      const choices = page.getByRole("main").getByRole("link");
      await expect(choices).toHaveCount(2);
      for (const choice of await choices.all()) {
        await expect(choice).toBeInViewport({ ratio: 0.99 });
      }
      const link = page
        .getByRole("main")
        .getByRole("link", { name, exact: true });
      await link.press("Enter");
      await expect(page).toHaveURL(path);
      await expect(page.locator("article[data-region]")).toHaveAttribute(
        "data-region",
        region,
      );
    }
    await expect(entry).toBeVisible();
    await page.close();
    console.log(`Both regional journeys passed at ${width}px`);
  }
} finally {
  await browser.close();
}
