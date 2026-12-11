import test from "node:test";
import assert from "node:assert/strict";
import { meals } from "../src/api.js";
import {
  normalize,
  photo,
  restore,
  problems,
  monday,
  move,
  validDate,
} from "../src/model.js";
const meal = {
  idMeal: "42",
  strMeal: " Test meal ",
  strIngredient3: " onion ",
  strMeasure3: "1",
};
const plan = {
  id: "test",
  name: "Test meal",
  recipe: "42",
  date: "2028-02-29",
  type: "Lunch",
  servings: "2",
  notes: "",
};
test("sparse ingredient pairs preserve measures", () =>
  assert.deepEqual(normalize(meal).ingredients, [["onion", "1"]]));
test("bad identity and unsafe image are rejected", () => {
  assert.equal(normalize({ idMeal: "NaN" }), null);
  assert.equal(photo("javascript:alert(1)"), "");
  assert.equal(photo("https://www.themealdb.com.evil.test/a"), "");
});
test("leap day and impossible date", () => {
  assert.ok(validDate(plan.date));
  assert.equal(validDate("2027-02-29"), false);
});
test("Monday weeks across years", () => {
  assert.equal(monday("2027-01-01"), "2026-12-28");
  assert.equal(move("2026-12-28", 7), "2027-01-04");
});
test("whole serving limits", () => {
  for (const n of ["1", "20"])
    assert.deepEqual(problems({ ...plan, servings: n }, ["42"]), {});
  for (const n of ["0", "21", "1.5", ""])
    assert.ok(problems({ ...plan, servings: n }, ["42"]).servings);
});
test("all invalid fields receive a message", () =>
  assert.equal(
    Object.keys(problems({ notes: "a".repeat(301) }, [])).length,
    5,
  ));
test("stored plans survive missing favourites", () =>
  assert.deepEqual(restore({ plans: [plan], fav: [] }).plans, [plan]));
test("corrupt entries and unsupported locale recover", () =>
  assert.deepEqual(
    restore({ plans: [null, {}], fav: [false], locale: "invalid" }),
    restore(null),
  ));
async function withFetch(handler, run) {
  const previous = globalThis.fetch;
  globalThis.fetch = handler;
  try {
    await run();
  } finally {
    globalThis.fetch = previous;
  }
}
test("API encodes search text and normalizes results", () =>
  withFetch(
    async (url) => {
      assert.equal(url.searchParams.get("s"), "A & B");
      return Response.json({ meals: [meal] });
    },
    async () => assert.equal((await meals("s", "A & B"))[0].name, "Test meal"),
  ));
test("API null yields empty list", () =>
  withFetch(
    async () => Response.json({ meals: null }),
    async () => assert.deepEqual(await meals("s", "xyz"), []),
  ));
test("bad HTTP, shape and unreadable records reject", async () => {
  for (const response of [
    new Response(null, { status: 503 }),
    Response.json({}),
    Response.json({ meals: [{}] }),
  ])
    await withFetch(
      async () => response,
      () => assert.rejects(meals("s", "abc")),
    );
});
test("restoration sanitizes malformed favourite metadata and canonicalizes numeric IDs", () => {
  const saved = restore({
    fav: [
      {
        id: 42,
        name: " Onion ",
        area: { x: 1 },
        category: ["Beef"],
        image: "javascript:test",
      },
    ],
  });
  assert.deepEqual(saved.fav, [
    { id: "42", name: "Onion", area: "", category: "", image: "" },
  ]);
});
test("array-shaped identifiers do not become recipe IDs", () => {
  assert.equal(normalize({ ...meal, idMeal: ["42"] }), null);
});
