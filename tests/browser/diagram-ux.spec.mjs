import { expect, test } from "@playwright/test";

const bash = "/blogs/understanding-2-and-1-bash-redirection/";
const reviewers = "/blogs/teaching-machines-find-right-reviewers/";

function luminance(rgb) {
  const channels = rgb.match(/\d+/g).slice(0, 3).map((value) => {
    const s = Number(value) / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function contrast(foreground, background) {
  const first = luminance(foreground);
  const second = luminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

test.beforeEach(async ({ page }) => {
  await page.route("https://static.cloudflareinsights.com/**", (route) => route.fulfill({
    contentType: "application/javascript",
    body: "",
  }));
});

test("reduced motion preserves Mermaid geometry while disabling site transitions", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const [path, count] of [[bash, 3], [reviewers, 1]]) {
    async function measure(reducedMotion) {
      await page.emulateMedia({ reducedMotion });
      await page.goto(path);
      await page.locator("pre.mermaid").first().scrollIntoViewIfNeeded();
      const diagrams = page.locator("pre.mermaid > svg");
      await expect(diagrams).toHaveCount(count);
      return diagrams.evaluateAll((nodes) => nodes.map((node) => {
        const { x, y, width, height } = node.viewBox.baseVal;
        return [x, y, width, height];
      }));
    }

    const fullMotion = await measure("no-preference");
    const reducedMotion = await measure("reduce");
    for (const [index, dimensions] of fullMotion.entries()) {
      dimensions.forEach((value, dimension) => {
        expect(reducedMotion[index][dimension]).toBeCloseTo(value, 0);
      });
    }
    await expect(page.getByRole("button", { name: "Dark theme" }).locator("svg"))
      .toHaveCSS("transition-property", "none");
  }
});

test("narrow Mermaid diagrams keep readable labels and offer keyboard scrolling only when needed", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(bash);
  const diagram = page.locator("pre.mermaid").nth(1);
  await diagram.scrollIntoViewIfNeeded();
  await expect(diagram).toHaveRole("region");
  await expect(diagram).toHaveAccessibleName("Redirecting standard output only");
  await expect(diagram).toHaveAccessibleDescription(/Scroll sideways.*arrow keys/);
  const hint = diagram.locator("xpath=preceding-sibling::*[1]");
  await expect(hint).toBeVisible();
  await expect(diagram).toHaveAttribute("tabindex", "0");
  const renderedLabelSize = await diagram.locator(".nodeLabel").first().evaluate((label) => {
    const scale = label.closest("svg").getScreenCTM().a;
    return parseFloat(getComputedStyle(label).fontSize) * scale;
  });
  expect(renderedLabelSize).toBeGreaterThanOrEqual(14);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await diagram.focus();
  await page.keyboard.press("Tab");
  await expect(diagram).not.toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(diagram).toBeFocused();
  await expect(diagram).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => diagram.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0);

  await page.setViewportSize({ width: 1024, height: 800 });
  await expect(hint).toBeHidden();
  await expect(diagram).not.toHaveAttribute("tabindex", "0");
});

test("the reviewer pipeline uses the selected theme for its groups and labels", async ({ page }) => {
  await page.goto(reviewers);
  const diagram = page.locator("pre.mermaid");
  await diagram.scrollIntoViewIfNeeded();
  const group = diagram.locator(".cluster").first();
  const palette = () => group.evaluate((node) => [
    getComputedStyle(node.querySelector(".nodeLabel")).color,
    getComputedStyle(node.querySelector("rect")).fill,
  ]);
  const dark = await palette();
  expect(contrast(...dark)).toBeGreaterThanOrEqual(4.5);
  await page.getByRole("button", { name: "Light theme" }).click();
  await expect.poll(palette).not.toEqual(dark);
  const light = await palette();
  expect(luminance(light[1])).toBeGreaterThan(luminance(dark[1]));
  expect(contrast(...light)).toBeGreaterThanOrEqual(4.5);
});

test("both theme button icons contrast against their actual backgrounds in each theme", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of ["/", reviewers]) {
    await page.goto(path);
    const buttons = page.getByRole("group", { name: "Theme switcher" }).getByRole("button");
    for (const theme of ["Light theme", "Dark theme"]) {
      await page.getByRole("button", { name: theme }).click();
      await expect(buttons.and(page.getByRole("button", { pressed: true }))).toHaveAccessibleName(theme);
      await page.mouse.move(0, 0);
      for (const button of await buttons.all()) {
        const colors = await button.evaluate((element) => {
          const fill = getComputedStyle(element.querySelector("svg")).fill;
          let background = getComputedStyle(element).backgroundColor;
          for (let ancestor = element.parentElement; background === "rgba(0, 0, 0, 0)"; ancestor = ancestor.parentElement) {
            background = getComputedStyle(ancestor).backgroundColor;
          }
          return [fill, background];
        });
        expect(contrast(...colors), `${await button.getAttribute("aria-label")} in ${theme}`).toBeGreaterThanOrEqual(3);
      }
    }
  }
});
