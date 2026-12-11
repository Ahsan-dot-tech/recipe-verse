import { test, expect } from "@playwright/test";
const dishes = [
  {
    idMeal: "52771",
    strMeal: "Spicy Arrabiata Penne",
    strCategory: "Vegetarian",
    strArea: "Italian",
    strIngredient1: "Penne",
    strMeasure1: "100 g",
    strInstructions: "Boil the pasta.",
  },
  {
    idMeal: "54321",
    strMeal: "Apple Pie",
    strArea: "British",
    strCategory: "Dessert",
    strIngredient1: "Apple",
    strMeasure1: "2",
    strInstructions: "Bake until golden.",
  },
];
const api = "**/api/json/v1/1/*.php?*";
test.beforeEach(async ({ page }) => {
  await page.route(api, (route) => {
    const params = new URL(route.request().url()).searchParams;
    const matches = dishes.filter((d) =>
      params.has("i")
        ? d.idMeal === params.get("i")
        : !params.has("s") ||
          d.strMeal.toLowerCase().includes(params.get("s").toLowerCase()),
    );
    return route.fulfill({ json: { meals: matches.length ? matches : null } });
  });
});
const visiblePage = (p) =>
  p.locator(".ion-page:not(.ion-page-hidden):visible").last();
const nav = (p, name) =>
  visiblePage(p)
    .getByRole("navigation")
    .getByRole("link", { name, exact: true });
test("search, sort, filter, details, back and empty search", async ({
  page: p,
}) => {
  await p.goto("/search");
  const view = visiblePage(p);
  await expect(view.locator(".card h3")).toHaveText([
    "Apple Pie",
    "Spicy Arrabiata Penne",
  ]);
  await view.getByLabel("Sort by name").selectOption("Z–A");
  await expect(view.locator(".card h3").first()).toHaveText(
    "Spicy Arrabiata Penne",
  );
  await view.getByLabel("Category").selectOption("Vegetarian");
  await view.getByLabel("Cuisine").selectOption("Italian");
  await expect(view.locator(".card")).toHaveCount(1);
  await view
    .getByRole("link", { name: "Spicy Arrabiata Penne", exact: true })
    .click();
  await expect(p).toHaveURL(/recipe\/52771$/);
  await expect(view.getByText("100 g · Penne")).toBeVisible();
  await p.goBack();
  await expect(
    view.getByRole("heading", { name: "Explore recipes" }),
  ).toBeVisible();
  await view.getByRole("searchbox").fill("missing");
  await view.getByRole("button", { name: "Search", exact: true }).click();
  await expect(view.getByText(/No matching recipes/)).toBeVisible();
});
test("planner route preselects recipe; edits survive refresh and favourite removal", async ({
  page: p,
}) => {
  await p.goto("/recipe/52771");
  const view = visiblePage(p);
  await view.getByRole("button", { name: /Save recipe/ }).click();
  await view.getByRole("link", { name: "Plan this meal" }).click();
  await expect(
    view.getByRole("combobox", { name: "Recipe", exact: true }),
  ).toHaveValue("52771");
  await view.getByLabel("Notes (optional)").fill("Fresh basil");
  await view.getByRole("button", { name: "Add meal" }).click();
  await expect(view.getByText("Meal added.")).toBeVisible();
  await view.getByRole("button", { name: "Edit", exact: true }).click();
  await view.getByLabel("Servings").fill("3");
  await view.getByRole("button", { name: "Update meal" }).click();
  await p.reload();
  await expect(view.getByText("Dinner · 3 serving(s)")).toBeVisible();
  await nav(p, "Saved").click();
  await view.getByRole("button", { name: /Saved/ }).click();
  await nav(p, "Planner").click();
  await expect(view.getByText("Fresh basil")).toBeVisible();
  await view.getByRole("button", { name: "Next week" }).click();
  await expect(view.getByText("Fresh basil")).toHaveCount(0);
  await view.getByRole("button", { name: "Previous week" }).click();
  await view.getByRole("button", { name: "Remove" }).click();
  await p.reload();
  await expect(view.getByText("Fresh basil")).toHaveCount(0);
});
test("invalid submission focuses first error and leaves storage unmodified", async ({
  page: p,
}) => {
  await p.goto("/planner");
  const view = visiblePage(p);
  await view.getByLabel("Servings").fill("0");
  await view.getByRole("button", { name: "Add meal" }).click();
  await expect(
    view.getByRole("combobox", { name: "Recipe", exact: true }),
  ).toBeFocused();
  await expect(view.getByText(/whole number from 1 to 20/)).toBeVisible();
  expect(
    await p.evaluate(() => localStorage.getItem("recipeverse.v1")),
  ).toBeNull();
});
test("pending request, HTTP error and retry are distinct states", async ({
  page: p,
}) => {
  let release;
  const gate = new Promise((resolve) => (release = resolve));
  let first = true;
  await p.route(api, async (route) => {
    if (first) {
      first = false;
      await gate;
      return route.fulfill({ status: 503, body: "" });
    }
    return route.fallback();
  });
  await p.goto("/home");
  const view = visiblePage(p);
  await expect(view.getByText(/Fetching recipes/)).toBeVisible();
  release();
  await view.getByRole("button", { name: "Retry" }).click();
  await expect(view.locator(".card")).toHaveCount(2);
});
test("mobile layout, settings and existing notebook survive reload", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto("/settings");
  const view = visiblePage(p);
  await view.getByLabel("Colour theme").selectOption("dark");
  await view.getByLabel("Date format").selectOption("fr-FR");
  await p.reload();
  await expect(view.getByLabel("Date format")).toHaveValue("fr-FR");
  await expect(p.locator("html")).toHaveAttribute("data-theme", "dark");
  await nav(p, "Planner").click();
  await expect(
    view.getByRole("heading", { name: "Meal planner" }),
  ).toBeVisible();
  expect(
    await view
      .locator(".page-body")
      .evaluate((m) => m.scrollWidth <= m.clientWidth),
  ).toBe(true);
});
test("storage denial leaves a usable session with a warning", async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    Storage.prototype.setItem = function () {
      throw new DOMException("Denied", "SecurityError");
    };
  });
  await p.goto("/recipe/52771");
  const view = visiblePage(p);
  await view.getByRole("button", { name: /Save recipe/ }).click();
  await expect(view.getByText(/Storage is unavailable/)).toBeVisible();
  await nav(p, "Saved").click();
  await expect(view.locator(".card h3")).toHaveText("Spicy Arrabiata Penne");
});
test("old hash bookmarks and direct routes remain usable", async ({
  page: p,
}) => {
  await p.goto("/#recipe/52771");
  await expect(
    visiblePage(p).getByRole("heading", { name: "Spicy Arrabiata Penne" }),
  ).toBeVisible();
  await expect(p).toHaveURL(/\/recipe\/52771$/);
  await p.goto("/bad-address");
  await expect(
    visiblePage(p).getByRole("heading", { name: "Page unavailable" }),
  ).toBeVisible();
});
test("corrupt notebook recovers and a favourite survives reopening a tab", async ({
  page: p,
  context,
}) => {
  await p.goto("/saved");
  await p.evaluate(() => localStorage.setItem("recipeverse.v1", "{"));
  await p.reload();
  await expect(visiblePage(p).getByText(/could not be read/)).toBeVisible();
  await p.goto("/recipe/52771");
  await visiblePage(p)
    .getByRole("button", { name: /Save recipe/ })
    .click();
  await p.close();
  const next = await context.newPage();
  await next.goto("/saved");
  await expect(visiblePage(next).locator(".card h3")).toHaveText(
    "Spicy Arrabiata Penne",
  );
});
test("framework boots from local assets while external requests are blocked", async ({
  page: p,
}) => {
  const remoteScripts = [];
  const exceptions = [];
  p.on("pageerror", (e) => exceptions.push(e.message));
  await p.route("https://**/*", (route) => {
    if (route.request().resourceType() === "script")
      remoteScripts.push(route.request().url());
    return route.abort();
  });
  await p.goto("/home");
  await expect(
    visiblePage(p).getByRole("button", { name: "Retry" }),
  ).toBeVisible();
  await nav(p, "Preferences").click();
  await expect(visiblePage(p).getByLabel("Colour theme")).toBeVisible();
  expect(exceptions).toEqual([]);
  expect(remoteScripts).toEqual([]);
});
test("skip navigation activates main content with the keyboard", async ({
  page: p,
}) => {
  await p.goto("/settings");
  const view = visiblePage(p);
  const skip = view.getByRole("link", { name: "Skip to content" });
  await skip.focus();
  await p.keyboard.press("Enter");
  await expect(view.getByRole("main")).toHaveCount(1);
  await expect(view.locator(".page-body")).toBeFocused();
  await p.keyboard.press("Tab");
  await expect(view.getByLabel("Colour theme")).toBeFocused();
});
test("preference changes propagate to a second open tab", async ({
  page: p,
  context,
}) => {
  await p.goto("/settings");
  const second = await context.newPage();
  await second.goto("/settings");
  await visiblePage(p).getByLabel("Colour theme").selectOption("dark");
  await expect(visiblePage(second).getByLabel("Colour theme")).toHaveValue(
    "dark",
  );
});
