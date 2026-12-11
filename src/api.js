import { normalize } from "./model.js";
export async function meals(field, value, signal) {
  const endpoint = field === "i" ? "lookup" : "search";
  const url = new URL(
    "https://www.themealdb.com/api/json/v1/1/" + endpoint + ".php",
  );
  url.searchParams.set(field, value);
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error("The recipe service returned an error.");
  const data = await response.json();
  if (data?.meals === null) return [];
  if (!Array.isArray(data?.meals))
    throw Error("The recipe service returned unexpected data.");
  const items = data.meals.map(normalize).filter(Boolean);
  if (data.meals.length && !items.length)
    throw Error("No readable recipe records were returned.");
  return items;
}
