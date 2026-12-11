import { h, Title, Select, book, useState, useMeals, Status } from "../ui.js";
import { day, move, monday, types, problems, isId } from "../model.js";
const blank = (recipe = "", date = day()) => ({
  recipe,
  date,
  type: "Dinner",
  servings: "2",
  notes: "",
});
function PlannerForm({ choices, initial, onSave, onCancel }) {
  const [p, set] = useState(initial),
    [errors, show] = useState({});
  const field = (key, v) => {
    set({ ...p, [key]: v });
    show((old) => ({ ...old, [key]: undefined }));
  };
  function submit(e) {
    e.preventDefault();
    const errors = problems(
      p,
      choices.map((x) => x.id),
    );
    show(errors);
    if (Object.keys(errors).length) {
      e.currentTarget.elements.namedItem(Object.keys(errors)[0])?.focus();
      return;
    }
    onSave({ ...p, name: choices.find((x) => x.id === p.recipe).name });
  }
  const props = (key) => ({
    name: key,
    required: key !== "notes",
    "aria-invalid": !!errors[key],
    "aria-describedby": errors[key] ? "err-" + key : undefined,
  });
  const err = (key) =>
    errors[key] &&
    h(
      "span",
      { id: "err-" + key, className: "error", role: "alert" },
      errors[key],
    );
  return h(
    "form",
    { className: "panel mealform", noValidate: true, onSubmit: submit },
    h("h2", null, p.id ? "Edit meal" : "Plan a meal"),
    h(Select, {
      ...props("recipe"),
      label: "Recipe",
      value: p.recipe,
      onChange: (v) => field("recipe", v),
      options: [["", "Choose a recipe"], ...choices.map((x) => [x.id, x.name])],
    }),
    err("recipe"),
    h(
      "label",
      null,
      "Meal date",
      h("input", {
        ...props("date"),
        type: "date",
        value: p.date,
        onChange: (e) => field("date", e.target.value),
      }),
    ),
    err("date"),
    h(Select, {
      ...props("type"),
      label: "Meal type",
      value: p.type,
      onChange: (v) => field("type", v),
      options: types,
    }),
    err("type"),
    h(
      "label",
      null,
      "Servings",
      h("input", {
        ...props("servings"),
        type: "number",
        min: 1,
        max: 20,
        step: 1,
        value: p.servings,
        onChange: (e) => field("servings", e.target.value),
      }),
    ),
    err("servings"),
    h(
      "label",
      null,
      "Notes (optional)",
      h("textarea", {
        ...props("notes"),
        maxLength: 300,
        value: p.notes,
        onChange: (e) => field("notes", e.target.value),
      }),
    ),
    err("notes"),
    h(
      "div",
      { className: "actions" },
      h("button", { className: "primary" }, p.id ? "Update meal" : "Add meal"),
      p.id && h("button", { type: "button", onClick: onCancel }, "Cancel edit"),
    ),
  );
}
export function Planner({ recipe = "" }) {
  const { s, patch } = book(),
    [week, weekTo] = useState(monday(day())),
    [editing, edit] = useState(null),
    [revision, bump] = useState(0),
    [msg, say] = useState("");
  const req = useMeals(isId(recipe) ? "i" : "f", isId(recipe) ? recipe : "a");
  const choices = Array.from(
    new Map(
      [
        ...s.plans.map((p) => ({ id: p.recipe, name: p.name })),
        ...s.fav,
        ...req.items,
      ].map((x) => [x.id, x]),
    ).values(),
  );
  const format = (sdate, options) =>
    new Intl.DateTimeFormat(s.locale, options).format(
      new Date(sdate + "T12:00:00"),
    );
  function done(p) {
    const item = { ...p, id: p.id || crypto.randomUUID() };
    patch({ plans: [...s.plans.filter((x) => x.id !== item.id), item] });
    weekTo(monday(p.date));
    edit(null);
    bump((n) => n + 1);
    say(p.id ? "Meal updated." : "Meal added.");
  }
  return h(
    "div",
    null,
    h(
      Title,
      { kicker: "WEEKLY NOTEBOOK", title: "Meal planner" },
      "Set a date, choose your portions and keep a note for cooking day.",
    ),
    h("div", { role: "status" }, msg),
    h(
      "div",
      { className: "planner" },
      h(
        "section",
        null,
        h(
          "div",
          { className: "week" },
          h(
            "button",
            {
              "aria-label": "Previous week",
              onClick: () => weekTo(move(week, -7)),
            },
            "←",
          ),
          h("strong", null, "Week of " + format(week, { dateStyle: "medium" })),
          h(
            "button",
            { "aria-label": "Next week", onClick: () => weekTo(move(week, 7)) },
            "→",
          ),
        ),
        Array.from({ length: 7 }, (_, i) => {
          const date = move(week, i);
          const entries = s.plans.filter((p) => p.date === date);
          return h(
            "div",
            { className: "day", key: date },
            h(
              "small",
              null,
              format(date, {
                weekday: "short",
                day: "numeric",
                month: "short",
              }),
            ),
            entries.length
              ? entries.map((p) =>
                  h(
                    "div",
                    { key: p.id },
                    h("strong", null, p.name),
                    h("p", null, p.type + " · " + p.servings + " serving(s)"),
                    p.notes && h("p", null, p.notes),
                    h(
                      "button",
                      {
                        onClick: () => {
                          edit(p);
                          say("Editing " + p.name);
                          setTimeout(
                            () =>
                              document
                                .querySelector(
                                  "ion-page:not(.ion-page-hidden) .mealform select, .ion-page:not(.ion-page-hidden) .mealform select",
                                )
                                ?.focus(),
                            0,
                          );
                        },
                      },
                      "Edit",
                    ),
                    h(
                      "button",
                      {
                        onClick: () => {
                          patch({
                            plans: s.plans.filter((x) => x.id !== p.id),
                          });
                          if (editing?.id === p.id) edit(null);
                          say("Meal removed.");
                        },
                      },
                      "Remove",
                    ),
                  ),
                )
              : h("span", null, "No meal planned"),
          );
        }),
      ),
      h(
        "aside",
        null,
        req.status !== "ready" && h(Status, { request: req }),
        h(PlannerForm, {
          key: [editing?.id, revision, recipe].join("/"),
          choices,
          initial: editing || blank(recipe),
          onSave: done,
          onCancel: () => edit(null),
        }),
      ),
    ),
  );
}
