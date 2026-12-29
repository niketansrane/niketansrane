import { readdir } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const bash = "/blogs/understanding-2-and-1-bash-redirection/";
const evals = "/blogs/evals-for-ai-code-reviewers/";
const routes = (await readdir(new URL("../../dist/", import.meta.url), { recursive: true }))
  .filter((file) => file.endsWith(".html"))
  .map((file) => `/${file.replaceAll("\\", "/").replace(/(^|\/)index\.html$/, "$1")}`)
  .sort();
const narrowViewports = [320, 375];

test.beforeEach(async ({ page }) => {
  // Preview doesn't serve Vercel's managed analytics endpoint.
  await page.route("**/_vercel/**", (route) => route.fulfill({ status: 204 }));
});

for (const route of routes) {
  test(`${route} fits narrow screens`, async ({ page }) => {
    for (const width of narrowViewports) {
      await test.step(`${width}px`, async () => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(route);
        await page.evaluate(() => document.fonts.ready.then(() => undefined));
        const overflow = await page.evaluate(() =>
          document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect.soft(overflow, `document overflow at ${width}px`).toBeLessThanOrEqual(1);
      });
    }
  });

  test(`${route} has one page heading and marks only its own nav link current`, async ({ page }) => {
    await page.goto(route);
    await expect(page.locator("main h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveCount(1);
    const current = page.locator('header.top-bar a[aria-current="page"]');
    if (["/", "/blogs/", "/projects/", "/about/"].includes(route)) {
      await expect(current).toHaveAttribute("href", route);
    } else {
      await expect(current).toHaveCount(0);
    }
  });

  test(`${route} advertises the actual social image dimensions`, async ({ page }) => {
    await page.goto(route);
    const url = new URL(await page.locator('meta[property="og:image"]').getAttribute("content"));
    expect(url.origin).toBe("https://www.niketansrane.com");
    const declared = await Promise.all(["width", "height"].map(async (dimension) =>
      Number(await page.locator(`meta[property="og:image:${dimension}"]`).getAttribute("content"))));
    const actual = await page.evaluate(async (source) => {
      const image = new Image();
      image.src = source;
      await image.decode();
      return [image.naturalWidth, image.naturalHeight];
    }, url.pathname);
    expect(declared).toEqual(actual);
  });
}

test("mobile skip link lands below the sticky header", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/about/");
  const skipLink = page.getByRole("link", { name: "Skip to main content" });
  await page.keyboard.press("Tab");
  await expect(skipLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main-content$/);
  await expect(page.locator("main")).toBeFocused();
  const overlap = await page.evaluate(() =>
    document.querySelector(".top-bar").getBoundingClientRect().bottom -
    document.querySelector("main").getBoundingClientRect().top);
  expect(overlap).toBeLessThanOrEqual(1);
});

test("About has readable links and stacks role dates on narrow screens", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/about/");
  await expect(page.getByRole("link", { name: "View my résumé" })).toBeVisible();
  await expect(page.locator("main p").filter({ hasText: "Developer Agents" }).first())
    .toContainText("recently featured at Microsoft Build 2025");
  const roleHeaders = page.locator(".experience-item .item-header");
  expect(await roleHeaders.count()).toBeGreaterThan(0);
  for (const row of await roleHeaders.all()) {
    const title = await row.getByRole("heading").boundingBox();
    const dates = await row.locator(".item-date").boundingBox();
    expect(dates.y).toBeGreaterThanOrEqual(title.y + title.height);
  }
});

test("wide article tables scroll inside a keyboard-focusable region", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(bash);
  const region = page.getByRole("region", { name: "Scrollable table" });
  await expect(region.getByRole("table")).toBeVisible();
  await region.focus();
  await expect(region).toBeFocused();
  expect(await region.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeGreaterThan(0);
});

test("reduced motion keeps article videos paused without removing controls or poster", async ({ page }) => {
  await page.goto(bash);
  const video = page.locator("main video");
  await expect(video).toHaveJSProperty("autoplay", false);
  await expect(video).toHaveJSProperty("paused", true);
  await expect(video).toHaveJSProperty("controls", true);
  await expect(video).toHaveAttribute("poster", /\.png$/);
});

test("Writing filters update the cards and expose their selection", async ({ page }) => {
  await page.goto("/blogs/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Writing");
  const cards = page.locator("article[data-category]");
  const group = page.getByRole("group", { name: "Filter articles by category" });
  for (const filter of ["Technical", "Personal", "All"]) {
    await group.getByRole("button", { name: filter, exact: true }).click();
    const expected = filter === "All" ? cards : cards.and(page.locator(`[data-category="${filter.toLowerCase()}"]`));
    const count = await expected.count();
    expect(count).toBeGreaterThan(0);
    await expect(cards.filter({ visible: true })).toHaveCount(count);
    await expect(expected.filter({ visible: true })).toHaveCount(count);
    await expect(group.getByRole("button", { pressed: true })).toHaveText(filter);
  }
});

test("theme selection is announced and persists when navigating between routes", async ({ page }) => {
  await page.goto("/");
  const switcher = page.getByRole("group", { name: "Theme switcher" });
  for (const [label, expected] of [["Sublime", "sublime"], ["Light", null], ["Dark", "dark"]]) {
    await switcher.getByRole("button", { name: `${label} theme` }).click();
    await page.goto("/projects/");
    expect(await page.locator("html").getAttribute("data-theme")).toBe(expected);
    await expect(switcher.getByRole("button", { pressed: true })).toHaveAccessibleName(`${label} theme`);
  }
});

// Keep representative screenshots for review without brittle pixel comparisons.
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

for (const route of ["/about/", "/404.html", "/blogs/", "/projects/", bash, evals]) {
  for (const theme of ["light", "dark", "sublime"]) {
    test(`${route} ${theme} theme text contrast`, async ({ page }) => {
      await page.addInitScript((theme) => localStorage.setItem("preferred-theme", theme), theme);
      await page.goto(route);
      const { violations } = await new AxeBuilder({ page }).include("main").withRules(["color-contrast"]).analyze();
      expect(violations.flatMap(({ nodes }) => nodes.map(({ target, failureSummary }) => ({ target, failureSummary })))).toEqual([]);
    });
  }
}
