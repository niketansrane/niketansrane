import { readdir } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const bash = "/blogs/understanding-2-and-1-bash-redirection/";
const evals = "/blogs/evals-for-ai-code-reviewers/";
const routes = (await readdir(new URL("../../dist/", import.meta.url), { recursive: true }))
  .filter((file) => file.endsWith(".html"))
  .map((file) => `/${file.replaceAll("\\", "/").replace(/(^|\/)index\.html$/, "$1")}`)
  .sort();
const narrowViewports = [320, 375, 768];
const writing = routes.filter((route) => route.startsWith("/blogs/") && route !== "/blogs/");

test.beforeEach(async ({ page }) => {
  // Keep the preview independent of the analytics CDN and out of traffic reports.
  await page.route("https://static.cloudflareinsights.com/**", (route) => route.fulfill({
    contentType: "application/javascript",
    body: "",
  }));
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
        for (const link of await page.locator(".social-links a:visible").all()) {
          const box = await link.boundingBox();
          expect.soft(Math.min(box.width, box.height), "social link target size").toBeGreaterThanOrEqual(24);
        }
      });
    }
  });

  test(`${route} has one page heading and marks only its own nav link current`, async ({ page }) => {
    await page.goto(route);
    await expect(page.locator("main h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveCount(1);
    if (route === "/" || route === "/about/") {
      await expect(page.locator('main h1 [lang="mr"]')).toHaveText("(निकेतन)");
    }
    await expect(page.locator('footer a[href="/feed.xml"]')).toHaveAccessibleName(/RSS/i);
    const current = page.locator('header.top-bar a[aria-current="page"]');
    if (["/", "/blogs/", "/projects/", "/about/"].includes(route)) {
      await expect(current).toHaveAttribute("href", route);
    } else {
      await expect(current).toHaveCount(0);
      if (route.startsWith("/blogs/") || route.startsWith("/projects/")) {
        const section = route.startsWith("/blogs/") ? "/blogs/" : "/projects/";
        await expect(page.locator('header.top-bar a[aria-current="location"]')).toHaveAttribute("href", section);
      }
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

test("mobile skip link moves keyboard focus to the main content", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/about/");
  const skipLink = page.getByRole("link", { name: "Skip to main content" });
  await page.keyboard.press("Tab");
  await expect(skipLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main-content$/);
  await expect(page.locator("main")).toBeFocused();
  await expect(page.locator("main")).toBeInViewport();
});

test("About surfaces contact and résumé on mobile and links work to related writing", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/about/");
  const main = page.getByRole("main");
  const social = main.getByRole("group", { name: "Social and profile links" });
  await expect(social.getByRole("link")).toHaveCount(5);
  await expect(social.getByRole("link", { name: "View Niketan's resume" })).toBeInViewport();
  await expect(social.getByRole("link", { name: "Compose in Gmail" })).toBeInViewport();
  await expect(main).toContainText("my posts on this site");
  const work = main.getByRole("list", { name: "Things I’ve built" });
  await expect(work.getByRole("listitem").first()).toHaveCSS("border-top-width", "1px");
  await expect(work.getByRole("link", { name: "Explore Shanashma" })).toHaveAttribute("href", "/projects/shanashma/");
  await expect(main.getByRole("link", { name: "Read the reviewer assignment story" }))
    .toHaveAttribute("href", "/blogs/teaching-machines-find-right-reviewers/");
  await work.getByRole("link", { name: "Read the evals playbook" }).click();
  await expect(page).toHaveURL(new RegExp(`${evals}$`));
});

test("tables fit naturally and support keyboard scrolling if their content grows", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(evals);
  const table = page.locator(".table-scroll").last();
  await expect(table.getByRole("table")).toBeVisible();
  expect(await table.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
  await expect(table).not.toHaveAttribute("tabindex", "0");
  await table.getByRole("table").evaluate((element) => { element.style.minWidth = "700px"; });
  await expect(table).toHaveAttribute("tabindex", "0");
  await table.focus();
  await expect(table).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => table.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
});

test("all article videos are opt-in, named, and reserve space before loading", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  let videos = 0;
  for (const route of writing) {
    await page.goto(route);
    await expect(page.locator(".post-header").locator("h1, .post-meta").first()).toHaveRole("heading");
    for (const video of await page.locator("main video").all()) {
      videos++;
      await expect(video).toHaveJSProperty("autoplay", false);
      await expect(video).toHaveJSProperty("paused", true);
      await expect(video).toHaveJSProperty("controls", true);
      await expect(video).toHaveAttribute("poster", /\.png$/);
      await expect(video).toHaveAttribute("aria-label", /\S/);
      await expect(video).toHaveAttribute("preload", "none");
      await expect(video).toHaveAttribute("width", /^[1-9]\d*$/);
      await expect(video).toHaveAttribute("height", /^[1-9]\d*$/);
      const description = video.locator("xpath=ancestor::p[1]/following-sibling::*[1][self::p]");
      await expect(description).toBeVisible();
      await expect(description).toContainText(/\S.{24,}/);
    }
  }
  expect(videos).toBeGreaterThan(0);
});

test("the error page identifies itself in its main heading", async ({ page }) => {
  await page.goto("/404.html");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
});

test("examples follow their introduction and long walkthroughs have headings", async ({ page }) => {
  await page.goto("/blogs/understanding-authentication-oauth/");
  expect(await page.locator(".prose :is(h2, video)").evaluateAll((nodes) => nodes.map((node) => node.tagName)))
    .toEqual(["H2", "H2", "H2", "VIDEO"]);
  await page.goto("/blogs/workflow-ai-assisted-development/");
  await expect(page.locator(".prose h2")).toHaveCount(4);
});

test("rendered diagrams expose their names and descriptions", async ({ page }) => {
  for (const [route, count] of [[bash, 3], ["/blogs/teaching-machines-find-right-reviewers/", 1]]) {
    await page.goto(route);
    await page.locator("pre.mermaid").first().scrollIntoViewIfNeeded();
    const graphics = page.locator("pre.mermaid svg");
    await expect(graphics).toHaveCount(count);
    for (const graphic of await graphics.all()) {
      await expect(graphic).toHaveAccessibleName(/\S/);
      await expect(graphic).toHaveAccessibleDescription(/\S/);
    }
  }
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
    await expect(page.getByRole("main").getByRole("status"))
      .toHaveText(`Showing ${count} ${count === 1 ? "article" : "articles"}.`);
  }
});

test("Writing category URLs survive reload, Back, and More writing", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/blogs/?category=personal");
  const personal = page.getByRole("button", { name: "Personal" });
  await expect(personal).toHaveAttribute("aria-pressed", "true");
  const status = page.getByRole("main").getByRole("status");
  await expect(status).toHaveText("Showing 1 article.");
  await expect(status).toBeInViewport();
  await page.reload();
  await expect(personal).toHaveAttribute("aria-pressed", "true");
  const post = page.getByRole("link", { name: /Returning to Myself/ });
  await post.click();
  await expect(page).toHaveURL(/\/returning-to-myself\/\?from=personal$/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/returning-to-myself\/$/);
  await page.goBack();
  await expect(personal).toHaveAttribute("aria-pressed", "true");
  await expect(post).toBeFocused();
  await post.click();
  await page.getByRole("link", { name: "More writing" }).click();
  await expect(page).toHaveURL(/\/blogs\/\?category=personal$/);
  await expect(personal).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Technical" }).click();
  await expect(page).toHaveURL(/category=technical$/);
  await page.goBack();
  await expect(personal).toHaveAttribute("aria-pressed", "true");
});

test("Writing stays readable without JavaScript and hides inactive controls", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  try {
    await page.goto("/blogs/");
    await expect(page.getByRole("group", { name: "Filter articles by category" })).toHaveCount(0);
    expect(await page.locator("article[data-category]:visible").count()).toBeGreaterThan(1);
  } finally {
    await page.close();
  }
});

test("results have row headers and article sections have shareable links", async ({ page }) => {
  await page.goto(evals);
  await expect(page.getByRole("rowheader", { name: "Mean time per review" })).toBeVisible();
  const link = page.getByRole("link", { name: "Permalink to Results table" });
  await expect(link).toHaveAttribute("href", "#results-table");
  await link.click();
  await expect(page).toHaveURL(/#results-table$/);
  await expect(page.getByRole("heading", { name: "Results table" })).toBeInViewport();
});

test("home and posts share simple underlined navigation", async ({ page }) => {
  for (const width of [320, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/", bash]) {
      await page.goto(path);
      const header = page.locator(".top-bar");
      await expect(header).toBeVisible();
      expect((await header.boundingBox()).y).toBe(0);
      const nav = page.getByRole("navigation", { name: "Main navigation" });
      await expect(nav.getByRole("link")).toHaveCount(3);
      for (const name of ["Writing", "Projects", "About"]) {
        const link = nav.getByRole("link", { name, exact: true });
        await expect(link).toBeVisible();
        await expect(link).toHaveCSS("text-decoration-line", "underline");
      }
      await expect(page.locator("header .social-links")).toHaveCount(0);
      await expect(page.locator("footer .social-links a").first()).toBeVisible();
    }
  }
});

test("copies the canonical RSS URL without leaving the current page", async ({ context, page }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/about/");
  const footer = page.locator(".site-footer");
  await expect(footer.getByRole("link", { name: "RSS feed (XML)" })).toHaveAttribute("href", "/feed.xml");
  const copy = footer.getByRole("button", { name: "Copy feed link" });
  await copy.focus();
  await page.keyboard.press("Enter");
  await expect(copy).toBeFocused();
  await expect(footer.getByRole("status")).toHaveText("Feed link copied.");
  await expect(page).toHaveURL(/\/about\/$/);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("https://www.niketansrane.com/feed.xml");
});

test("copies plain install commands from both Shanashma pages on mobile", async ({ context, page }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 320, height: 800 });
  const commands = [
    "/plugin marketplace add https://github.com/niketansrane/shanashma",
    "/plugin install ado-flow@shanashma",
  ].join("\n");
  for (const route of ["/projects/shanashma/", "/blogs/shanashma-claude-code-plugin-azure-devops/"]) {
    await page.goto(route);
    const block = page.locator("[data-copy-install]");
    await block.getByRole("button", { name: "Copy install commands" }).click();
    await expect(block.getByRole("status")).toHaveText("Install commands copied.");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(commands);
  }
});

test("copy failure leaves the RSS link and install commands available", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async () => { throw new Error("Clipboard denied"); } },
    });
  });
  await page.goto("/projects/shanashma/");
  const block = page.locator("[data-copy-install]");
  await block.getByRole("button", { name: "Copy install commands" }).click();
  await expect(block.getByRole("status")).toHaveText(/Couldn’t copy.*manually/);
  await expect(block.locator("code")).toContainText("/plugin install ado-flow@shanashma");
  const footer = page.locator(".site-footer");
  await footer.getByRole("button", { name: "Copy feed link" }).click();
  await expect(footer.getByRole("status")).toHaveText(/Couldn’t copy.*RSS link/);
  await expect(footer.getByRole("link", { name: "RSS feed (XML)" })).toHaveAttribute("href", "/feed.xml");
});

test("footer icons stay together in one row on home, About, and posts", async ({ page }) => {
  for (const width of [320, 375, 769, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    for (const route of ["/", "/about/", evals]) {
      await page.goto(route);
      const links = page.locator(".site-footer .social-links a");
      await expect(links).toHaveCount(5);
      const tops = await links.evaluateAll((items) => items.map((item) => item.getBoundingClientRect().top));
      expect(new Set(tops).size, `${route} at ${width}px`).toBe(1);
    }
  }
});

test("homepage and footer social icons are labeled and animate only with motion enabled", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const intro = page.locator(".home-intro");
  const social = intro.getByRole("group", { name: "Social and profile links" });
  await expect(social.getByRole("link")).toHaveCount(5);
  await expect(social.getByRole("link", { name: "View Niketan's resume" })).toBeVisible();
  await expect(intro.getByRole("link", { name: "Blog", exact: true })).toHaveCount(0);
  const gmail = new URL(await social.getByRole("link", { name: "Compose in Gmail" }).getAttribute("href"));
  expect(gmail.hostname).toBe("mail.google.com");
  expect(gmail.searchParams.get("to")).toBe("niketan.iiita@gmail.com");

  const footer = page.locator(".site-footer .social-links");
  for (const [name, animation] of [
    ["LinkedIn profile", "mutual-connection"], ["X profile", "crossing-traces"],
    ["GitHub profile", "diff-review-mark"], ["Compose in Gmail", "paper-tuck-note"],
    ["View Niketan's resume", "sheet-lift-back"],
  ]) {
    const link = footer.getByRole("link", { name, exact: true });
    await link.hover();
    const effect = link.locator(".social-motion");
    await expect.poll(() => effect.evaluate((node) => getComputedStyle(node, "::before").animationName))
      .toBe(animation);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  const linkedin = social.getByRole("link", { name: "LinkedIn profile" });
  await linkedin.hover();
  await expect.poll(() => linkedin.locator(".social-motion").evaluate((node) =>
    getComputedStyle(node, "::before").animationName)).toBe("none");
});

test("one theme button swaps its icon and action label and keeps the selected theme", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("preferred-theme", "sublime"));
  await page.reload();
  const toggle = page.getByRole("navigation", { name: "Main navigation" }).getByRole("button");
  await expect(toggle).toHaveCount(1);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(toggle).toHaveAccessibleName("Switch to light theme");
  await expect(toggle.locator(".theme-bhakari")).toHaveCSS("z-index", "2");
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAccessibleName("Switch to dark theme");
  await expect(toggle.locator(".theme-dosa")).toHaveCSS("z-index", "2");
  await page.goto("/projects/");
  expect(await page.locator("html").getAttribute("data-theme")).toBeNull();
  await expect(toggle).toHaveAccessibleName("Switch to dark theme");
  await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(toggle).toHaveAccessibleName("Switch to light theme");
  await expect(toggle.locator(".theme-bhakari")).toHaveCSS("z-index", "2");
});

test("code panels and their foreground follow the reader's theme", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("preferred-theme", "light"));
  await page.goto(bash);
  const code = page.locator("pre.astro-code").first();
  const style = () => code.evaluate((node) => {
    const { color, backgroundColor } = getComputedStyle(node);
    return [color, backgroundColor];
  });
  const light = await style();
  expect(light[1]).toBe("rgb(249, 248, 243)");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect.poll(style).not.toEqual(light);
  expect(await style()).toEqual(["rgb(240, 243, 246)", "rgb(43, 45, 38)"]);
});

// Keep representative screenshots for review without brittle pixel comparisons.
for (const route of ["/", "/about/", "/blogs/", evals]) {
  test(`${route} mobile review screenshot`, async ({ page }, info) => {
    await page.setViewportSize({ width: 375, height: 900 });
    await page.addInitScript(() => localStorage.setItem("preferred-theme", "light"));
    await page.goto(route);
    await info.attach("mobile preview", {
      body: await page.screenshot({ animations: "disabled" }),
      contentType: "image/png",
    });
  });
}

for (const route of routes) {
  for (const theme of ["light", "dark"]) {
    test(`${route} ${theme} theme text contrast`, async ({ page }) => {
      await page.addInitScript((theme) => localStorage.setItem("preferred-theme", theme), theme);
      await page.goto(route);
      const { violations } = await new AxeBuilder({ page }).include("main").withRules(["color-contrast"]).analyze();
      expect(violations.flatMap(({ nodes }) => nodes.map(({ target, failureSummary }) => ({ target, failureSummary })))).toEqual([]);
    });
  }
}
