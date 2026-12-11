import React from "react";
import { Link } from "react-router-dom";
import { IonCard, IonSpinner } from "@ionic/react";
import { meals } from "./api.js";
export const h = React.createElement;
export const { useState, useEffect, useRef, useContext, createContext } = React;
export const Store = createContext(null);
export const book = () => useContext(Store);
export function useMeals(field, value) {
  const [attempt, retry] = useState(0),
    [result, set] = useState({ status: "loading", items: [] });
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    set({ status: "loading", items: [] });
    const timer = setTimeout(() => controller.abort(), 10000);
    meals(field, value, controller.signal)
      .then((items) => {
        if (active) set({ status: "ready", items });
      })
      .catch(() => {
        if (active) set({ status: "error", items: [] });
      })
      .finally(() => clearTimeout(timer));
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [field, value, attempt]);
  return { ...result, retry: () => retry((n) => n + 1) };
}
export function Status({
  request,
  empty = "No matching recipes. Try another name or filter.",
}) {
  if (request.status === "loading")
    return h(
      "p",
      { role: "status", className: "notice" },
      h(IonSpinner, { name: "dots", "aria-hidden": true }),
      " Fetching recipes…",
    );
  if (request.status === "error")
    return h(
      "div",
      { role: "alert", className: "notice" },
      "The recipe service could not be reached. ",
      h("button", { onClick: request.retry }, "Retry"),
    );
  if (!request.items.length)
    return h("p", { className: "notice", role: "status" }, empty);
  return null;
}
export function Title({ kicker, title, children }) {
  return h(
    "header",
    { className: "title" },
    h("small", null, kicker),
    h("h1", null, title),
    children && h("p", null, children),
  );
}
export function Cards({ items }) {
  const { s, save } = book();
  return h(
    "div",
    { className: "cards" },
    items.map((r) =>
      h(
        IonCard,
        { className: "card", key: r.id },
        h(
          Link,
          {
            to: "/recipe/" + r.id,
            className: "photo",
            "aria-label": "Open " + r.name,
          },
          r.image &&
            h("img", {
              src: r.image,
              alt: "",
              loading: "lazy",
              onError: (e) => {
                e.target.hidden = true;
              },
            }),
        ),
        h(
          "div",
          { className: "cardBody" },
          h("small", null, [r.area, r.category].filter(Boolean).join(" / ")),
          h("h3", null, h(Link, { to: "/recipe/" + r.id }, r.name)),
          h(
            "button",
            {
              className: "quiet",
              "aria-pressed": s.fav.some((x) => x.id === r.id),
              onClick: () => save(r),
            },
            s.fav.some((x) => x.id === r.id) ? "♥ Saved" : "♡ Save recipe",
          ),
        ),
      ),
    ),
  );
}
export function Select({ label, value, onChange, options, ...rest }) {
  return h(
    "label",
    null,
    label,
    h(
      "select",
      { value, onChange: (e) => onChange(e.target.value), ...rest },
      options.map((item) => {
        const [v, t] = Array.isArray(item) ? item : [item, item];
        return h("option", { key: v, value: v }, t);
      }),
    ),
  );
}
