import { readdir } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const bash = "/blogs/understanding-2-and-1-bash-redirection/";
const openid = "/blogs/understanding-authentication-openid/";
const oauth = "/blogs/understanding-authentication-oauth/";
const evals = "/blogs/evals-for-ai-code-reviewers/";
const routes = (await readdir(new URL("../../dist/", import.meta.url), { recursive: true }))
  .filter((file) => file.endsWith(".html"))
  .map((file) => `/${file.replaceAll("\\", "/").replace(/(^|\/)index\.html$/, "$1")}`)
  .sort();
const narrowViewports = [320, 375];

// Document only defects observed on the current site. New failures are not exempt.
// Run SITE_STRICT_UI=1 to see the unwaived assertions (until the fixes land).
function knownIssue(info, matches, description) {
  if (!matches || process.env.SITE_STRICT_UI === "1") return false;
  info.annotations.push({ type: "known UI issue", description });
  return true;
}

// Allow for platform monospace font metrics, but only on the affected route/width pairs.
const knownOverflow = {
  [bash]: { 320: 32 },
  [openid]: { 320: 112, 375: 60 },
  [oauth]: { 320: 72 },
};
const missingMainTitle = new Set(["/", "/about/", "/404.html"]);
const knownImageSizes = {
  ...Object.fromEntries([
    bash, openid, oauth, evals,
    "/blogs/claude-agent-continuous-codebase-improvement/",
    "/blogs/shanashma-claude-code-plugin-azure-devops/",
    "/blogs/teaching-machines-find-right-reviewers/",
    "/blogs/workflow-ai-assisted-development/",
  ].map((route) => [route, [1920, 1080]])),
  "/projects/shanashma/": [1408, 768],
};

test.beforeEach(async ({ page }) => {
  // Preview doesn't serve Vercel's managed analytics endpoint.
  await page.route("**/_vercel/**", (route) => route.fulfill({ status: 204 }));
});

for (const route of routes) {
  test(`${route} fits narrow screens`, async ({ page }, info) => {
    for (const width of narrowViewports) {
      await test.step(`${width}px`, async () => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(route);
        await page.evaluate(() => document.fonts.ready.then(() => undefined));
        const overflow = await page.evaluate(() =>
          document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (knownIssue(info, overflow > 1 && overflow <= (knownOverflow[route]?.[width] ?? 0),
          `${route} overflows by ${overflow}px at ${width}px`)) return;
        expect.soft(overflow, `document overflow at ${width}px`).toBeLessThanOrEqual(1);
      });
    }
  });

  test(`${route} has a single page heading`, async ({ page }, info) => {
    await page.goto(route);
    const mainHeadings = await page.locator("main h1").count();
    const headings = await page.locator("h1").count();
    const brandHeading = await page.locator('header.top-bar h1 a[href="/"]').count();
    if (knownIssue(info, brandHeading === 1 && headings === mainHeadings + 1 &&
      (missingMainTitle.has(route) ? mainHeadings === 0 : mainHeadings === 1),
    "The shared brand is an h1 instead of a link outside the page's heading hierarchy")) return;
    await expect(page.locator("main h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveCount(1);
  });

  test(`${route} advertises the actual social image dimensions`, async ({ page }, info) => {
    await page.goto(route);
    const image = new URL(await page.locator('meta[property="og:image"]').getAttribute("content"));
    expect(image.origin).toBe("https://www.niketansrane.com");
    const declared = await Promise.all(["width", "height"].map(async (dimension) =>
      Number(await page.locator(`meta[property="og:image:${dimension}"]`).getAttribute("content"))));
    const actual = await page.evaluate(async (source) => {
      const image = new Image();
      image.src = source;
      await image.decode();
      return [image.naturalWidth, image.naturalHeight];
    }, image.pathname);
    if (knownIssue(info, declared.join() === "1200,630" &&
      actual.join() === knownImageSizes[route]?.join(),
    `Default social dimensions emitted for a ${actual.join("×")} image`)) return;
    expect(declared).toEqual(actual);
  });
}

test("mobile skip link lands below the sticky header", async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/about/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main-content$/);
  const overlap = await page.evaluate(() =>
    document.querySelector(".top-bar").getBoundingClientRect().bottom -
    document.querySelector("main").getBoundingClientRect().top);
  if (knownIssue(info, overlap > 1 && overlap <= 165,
    `The sticky header covers ${Math.round(overlap)}px of the skip destination`)) return;
  expect(overlap).toBeLessThanOrEqual(1);
  await expect(page.locator("main")).toBeFocused();
});

test("About has spaces before inline links", async ({ page }, info) => {
  await page.goto("/about/");
  const paragraphs = await page.locator(".about-content > p").allTextContents();
  for (const joined of ["availablehere", "recentlyfeatured"]) {
    const count = paragraphs.join("\n").split(joined).length - 1;
    if (!knownIssue(info, count === 1, joined)) expect.soft(count, joined).toBe(0);
  }
});

test("Writing filters update the cards and expose their selection", async ({ page }, info) => {
  await page.goto("/blogs/");
  const cards = page.locator("article[data-category]");
  for (const filter of ["Technical", "Personal", "All"]) {
    const button = page.getByRole("button", { name: filter, exact: true });
    await button.click();
    const expected = filter === "All" ? cards : cards.and(page.locator(`[data-category="${filter.toLowerCase()}"]`));
    const count = await expected.count();
    expect(count).toBeGreaterThan(0);
    await expect(cards.filter({ visible: true })).toHaveCount(count);
    await expect(expected.filter({ visible: true })).toHaveCount(count);
    if (!knownIssue(info, await button.getAttribute("aria-pressed") === null &&
      await button.evaluate((element) => element.classList.contains("active")),
    "The active category has a visual class but no announced selected state")) {
      await expect(button).toHaveAttribute("aria-pressed", "true");
    }
  }
});

test("theme selection persists when navigating between routes", async ({ page }) => {
  await page.goto("/");
  for (const [label, expected] of [["Sublime", "sublime"], ["Light", null], ["Dark", "dark"]]) {
    await page.getByRole("button", { name: `${label} theme` }).click();
    await page.goto("/projects/");
    expect(await page.locator("html").getAttribute("data-theme")).toBe(expected);
  }
});

// Keep representative screenshots for review, not pixel baselines of known-broken pages.
for (const route of ["/", "/about/", "/blogs/", evals]) {
  test(`${route} mobile review screenshot`, async ({ page }, info) => {
    await page.setViewportSize({ width: 375, height: 900 });
    await page.goto(route);
    await info.attach("mobile preview", {
      body: await page.screenshot({ animations: "disabled" }),
      contentType: "image/png",
    });
  });
}

// Audit main content in each theme; known violations are limited to specific page elements.
const educationTitle = [".item-title:not(h3)"];
const primaryButton = [".btn-primary"];
const strongText = [".prose strong"];
const knownContrast = {
  "/about/": { light: educationTitle, dark: educationTitle, sublime: educationTitle },
  "/404.html": { light: primaryButton, dark: primaryButton, sublime: primaryButton },
  "/blogs/": { sublime: [".post-category-badge.technical"] },
  "/projects/": { sublime: [".post-category-badge.technical", ".post-tag"] },
  [bash]: {
    light: ["pre[data-language=plaintext] span", ...strongText],
    dark: strongText,
    sublime: [".post-tag", ".prose :not(pre) > code", ...strongText],
  },
  [evals]: { light: strongText, dark: strongText, sublime: [".post-tag", ...strongText] },
};
for (const route of ["/about/", "/404.html", "/blogs/", "/projects/", bash, evals]) {
  for (const theme of ["light", "dark", "sublime"]) {
    test(`${route} ${theme} theme text contrast`, async ({ page }, info) => {
      await page.addInitScript((theme) => localStorage.setItem("preferred-theme", theme), theme);
      await page.goto(route);
      const { violations } = await new AxeBuilder({ page }).include("main").withRules(["color-contrast"]).analyze();
      const unexpected = [];
      for (const node of violations.flatMap(({ nodes }) => nodes)) {
        const allowed = knownContrast[route]?.[theme] ?? [];
        const target = node.target.length === 1 && typeof node.target[0] === "string" && node.target[0];
        const matches = allowed.length && target && await page.locator(target).evaluateAll((elements, selectors) =>
          elements.length > 0 && elements.every((element) => selectors.some((selector) => element.matches(selector))), allowed);
        if (!knownIssue(info, matches, `Contrast: ${node.target.join(" ")}`)) {
          unexpected.push({ target: node.target, summary: node.failureSummary });
        }
      }
      expect(unexpected).toEqual([]);
    });
  }
}
