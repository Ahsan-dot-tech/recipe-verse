import { Link } from "react-router-dom";
import cover from "../../assets/cover.jpg";
import {
  h,
  Title,
  Cards,
  Status,
  Select,
  book,
  useMeals,
  useState,
} from "../ui.js";
export function Home() {
  const req = useMeals("f", "a");
  return h(
    "div",
    null,
    h(
      "section",
      { className: "hero" },
      h(
        "div",
        null,
        h("small", null, "THE RECIPE NOTEBOOK"),
        h("h1", null, "What’s cooking?"),
        h(
          "p",
          null,
          "Find something worth making, save the recipe and give it a place in your week.",
        ),
        h(Link, { className: "button", to: "/search" }, "Explore recipes →"),
      ),
      h("img", {
        src: cover,
        alt: "Rigatoni with tomatoes and basil on a ceramic plate",
      }),
    ),
    h(
      "div",
      { className: "sectionline" },
      h("h2", null, "From the recipe index"),
      h("small", null, "BROWSE THE LETTER A"),
    ),
    h(Status, { request: req }),
    h(Cards, { items: req.items.slice(0, 8) }),
  );
}
export function Search() {
  const [draft, setDraft] = useState(""),
    [query, setQuery] = useState(""),
    [cat, setCat] = useState(""),
    [area, setArea] = useState(""),
    [sort, setSort] = useState("A–Z");
  const req = useMeals(query ? "s" : "f", query || "a");
  const filters = (key) => [
    ["", "All"],
    ...Array.from(new Set(req.items.map((x) => x[key]).filter(Boolean))).sort(),
  ];
  const items = req.items
    .filter((x) => (!cat || x.category === cat) && (!area || x.area === area))
    .sort((a, b) => a.name.localeCompare(b.name) * (sort === "A–Z" ? 1 : -1));
  return h(
    "div",
    null,
    h(
      Title,
      { kicker: "DISCOVERY", title: "Explore recipes" },
      "Search by name, then narrow the returned recipes by cuisine or category.",
    ),
    h(
      "form",
      {
        className: "searchbar",
        onSubmit: (e) => {
          e.preventDefault();
          setQuery(draft.trim());
          setCat("");
          setArea("");
        },
      },
      h(
        "label",
        null,
        "Recipe name",
        h("input", {
          type: "search",
          value: draft,
          maxLength: 80,
          placeholder: "Try Arrabiata",
          onChange: (e) => setDraft(e.target.value),
        }),
      ),
      h("button", { className: "primary" }, "Search"),
    ),
    h(
      "div",
      { className: "filters" },
      h(Select, {
        label: "Category",
        value: cat,
        onChange: setCat,
        options: filters("category"),
      }),
      h(Select, {
        label: "Cuisine",
        value: area,
        onChange: setArea,
        options: filters("area"),
      }),
      h(Select, {
        label: "Sort by name",
        value: sort,
        onChange: setSort,
        options: ["A–Z", "Z–A"],
      }),
    ),
    h(
      "h2",
      null,
      query ? "Matches for “" + query + "”" : "Recipes beginning with A",
    ),
    h(Status, { request: { ...req, items } }),
    h(Cards, { items }),
  );
}
export function Detail({ id }) {
  const req = useMeals("i", id),
    r = req.items[0],
    { s, save } = book();
  if (!r)
    return h(
      "div",
      null,
      h(Title, { kicker: "COOKBOOK", title: "Recipe details" }),
      h(Status, { request: req, empty: "This recipe could not be found." }),
    );
  const saved = s.fav.some((x) => x.id === r.id);
  return h(
    "article",
    null,
    h(Title, {
      kicker: [r.area, r.category].filter(Boolean).join(" / "),
      title: r.name,
    }),
    h(
      "div",
      { className: "actions" },
      h(
        "button",
        { "aria-pressed": saved, onClick: () => save(r) },
        saved ? "♥ Saved" : "♡ Save recipe",
      ),
      h(
        Link,
        { className: "button", to: "/planner/" + r.id },
        "Plan this meal",
      ),
    ),
    h(
      "div",
      { className: "detail" },
      h(
        "aside",
        { className: "panel" },
        r.image &&
          h("img", {
            src: r.image,
            alt: r.name,
            onError: (e) => {
              e.target.hidden = true;
            },
          }),
        h("h2", null, "Ingredients"),
        r.ingredients.length
          ? h(
              "ul",
              null,
              r.ingredients.map(([n, m], i) =>
                h("li", { key: i }, [m, n].filter(Boolean).join(" · ")),
              ),
            )
          : h("p", null, "Ingredients unavailable."),
      ),
      h(
        "section",
        null,
        h("h2", null, "In the kitchen"),
        (r.instructions || "Instructions unavailable.")
          .split(/\n+/)
          .filter((x) => x.trim())
          .map((x, i) => h("p", { key: i }, x)),
        h("small", null, "RECIPE & RECIPE PHOTO · THEMEALDB"),
      ),
    ),
  );
}
export function Saved() {
  const { s } = book();
  return h(
    "div",
    null,
    h(
      Title,
      { kicker: "YOUR NOTEBOOK", title: "Saved recipes" },
      "Your collection stays in this browser.",
    ),
    s.fav.length
      ? h(Cards, { items: s.fav })
      : h(
          "div",
          { className: "panel" },
          h("h2", null, "Start your collection"),
          h(
            "p",
            null,
            "Save a recipe to keep its card here and use it in your planner.",
          ),
          h(Link, { className: "button", to: "/search" }, "Find a recipe"),
        ),
  );
}
export function Settings() {
  const { s, patch } = book();
  return h(
    "div",
    null,
    h(Title, { kicker: "YOUR NOTEBOOK", title: "Preferences" }),
    h(
      "section",
      { className: "panel pref" },
      h("h2", null, "Reading preferences"),
      h(Select, {
        label: "Colour theme",
        value: s.theme,
        onChange: (theme) => patch({ theme }),
        options: [
          ["light", "Light"],
          ["dark", "Dark"],
        ],
      }),
      h(Select, {
        label: "Date format",
        value: s.locale,
        onChange: (locale) => patch({ locale }),
        options: [
          ["en-IE", "English · Ireland"],
          ["en-US", "English · United States"],
          ["fr-FR", "French · France"],
        ],
      }),
      h(
        "p",
        null,
        "Date preview · " +
          new Intl.DateTimeFormat(s.locale, { dateStyle: "long" }).format(
            new Date(),
          ),
      ),
      h("p", null, "Preferences are saved automatically on this device."),
    ),
  );
}
