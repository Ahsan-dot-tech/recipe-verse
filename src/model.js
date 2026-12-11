export const types = ["Breakfast", "Lunch", "Dinner", "Snack"];
export const clean = (value) => (typeof value === "string" ? value.trim() : "");
export const isId = (value) =>
  /^\d{1,12}$/.test(String(value)) &&
  ["string", "number"].includes(typeof value);
export function photo(value) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" &&
      ["www.themealdb.com", "themealdb.com"].includes(u.hostname)
      ? u.href
      : "";
  } catch {
    return "";
  }
}
export function normalize(raw) {
  if (!raw || !isId(raw.idMeal) || !clean(raw.strMeal)) return null;
  const ingredients = [];
  for (let i = 1; i <= 20; i++) {
    const name = clean(raw["strIngredient" + i]);
    if (name) ingredients.push([name, clean(raw["strMeasure" + i])]);
  }
  return {
    id: String(raw.idMeal),
    name: clean(raw.strMeal),
    image: photo(raw.strMealThumb),
    area: clean(raw.strArea),
    category: clean(raw.strCategory),
    instructions: clean(raw.strInstructions),
    ingredients,
  };
}
export function day(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function validDate(s) {
  return /^\d{4}-\d\d-\d\d$/.test(s) && day(new Date(s + "T12:00:00")) === s;
}
export function move(s, n) {
  const d = new Date(s + "T12:00:00");
  d.setDate(d.getDate() + n);
  return day(d);
}
export function monday(s) {
  return move(s, -((new Date(s + "T12:00:00").getDay() + 6) % 7));
}
export function problems(p, ids) {
  const errors = {};
  if (!ids.includes(p.recipe))
    errors.recipe = "Choose one of the available recipes.";
  if (!validDate(p.date)) errors.date = "Enter a valid calendar date.";
  if (!types.includes(p.type)) errors.type = "Select a meal type.";
  if (!/^([1-9]|1[0-9]|20)$/.test(String(p.servings)))
    errors.servings = "Enter a whole number from 1 to 20.";
  if (typeof p.notes !== "string" || p.notes.length > 300)
    errors.notes = "Keep notes within 300 characters.";
  return errors;
}
export function restore(raw) {
  const s = raw && typeof raw === "object" ? raw : {};
  const fav = Array.isArray(s.fav)
    ? s.fav
        .filter((x) => x && isId(x.id) && clean(x.name))
        .map((x) => ({
          id: String(x.id),
          name: clean(x.name),
          image: photo(x.image),
          area: clean(x.area),
          category: clean(x.category),
        }))
    : [];
  const plans = Array.isArray(s.plans)
    ? s.plans.filter(
        (x) =>
          x &&
          typeof x.id === "string" &&
          isId(x.recipe) &&
          clean(x.name) &&
          !Object.keys(problems(x, [x.recipe])).length,
      )
    : [];
  return {
    fav,
    plans,
    theme: s.theme === "dark" ? "dark" : "light",
    locale: ["en-IE", "en-US", "fr-FR"].includes(s.locale) ? s.locale : "en-IE",
  };
}
