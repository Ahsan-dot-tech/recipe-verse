import React, { Component, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  IonApp,
  IonContent,
  IonHeader,
  IonPage,
  IonRouterOutlet,
  IonToolbar,
  setupIonicReact,
  useIonViewDidEnter,
} from "@ionic/react";
import { IonReactRouter } from "@ionic/react-router";
import { Link, Redirect, Route, useLocation } from "react-router-dom";
import "@ionic/react/css/core.css";
import "./style.css";
import { Store } from "./ui.js";
import { restore, isId } from "./model.js";
import { Home, Search, Detail, Saved, Settings } from "./pages/recipes.js";
import { Planner } from "./pages/planner.js";

setupIonicReact({ mode: "md", animated: false });
const storageKey = "recipeverse.v1";
const destinations = [
  ["home", "Discover"],
  ["search", "Explore"],
  ["saved", "Saved"],
  ["planner", "Planner"],
  ["settings", "Preferences"],
];
const legacy = location.hash.match(
  /^#(home|search|saved|planner|settings|recipe)(\/\d{1,12})?$/,
);
if (legacy && location.pathname === "/")
  history.replaceState(null, "", "/" + legacy[1] + (legacy[2] || ""));

function readNotebook() {
  try {
    return {
      state: restore(JSON.parse(localStorage.getItem(storageKey))),
      warning: "",
    };
  } catch {
    return {
      state: restore(null),
      warning:
        "Your notebook could not be read. A new notebook is open for this session.",
    };
  }
}
function Notebook({ children }) {
  const [initial] = useState(readNotebook);
  const [s, set] = useState(initial.state);
  const [warning, warn] = useState(initial.warning);
  const current = useRef(s);
  function update(change) {
    const next = { ...current.current, ...change(current.current) };
    current.current = next;
    set(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      warn("");
    } catch {
      warn("Storage is unavailable. Changes will last only for this session.");
    }
  }
  useEffect(() => {
    document.documentElement.dataset.theme = s.theme;
  }, [s.theme]);
  useEffect(() => {
    function sync(event) {
      if (
        event.storageArea !== localStorage ||
        (event.key !== storageKey && event.key !== null)
      )
        return;
      const latest = readNotebook();
      current.current = latest.state;
      set(latest.state);
      warn(latest.warning);
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  function patch(changes) {
    update(() => changes);
  }
  function save(r) {
    update((state) => ({
      fav: state.fav.some((x) => x.id === r.id)
        ? state.fav.filter((x) => x.id !== r.id)
        : [
            ...state.fav,
            {
              id: r.id,
              name: r.name,
              image: r.image,
              area: r.area,
              category: r.category,
            },
          ],
    }));
  }
  return (
    <Store.Provider value={{ s, patch, save, warning }}>
      {children}
    </Store.Provider>
  );
}
function Page({ children, title }) {
  const main = useRef(null);
  const { pathname } = useLocation();
  const { warning } = React.useContext(Store);
  useIonViewDidEnter(() => {
    document.title = title + " · RecipeVerse";
    main.current?.focus({ preventScroll: true });
  }, [title]);
  return (
    <IonPage>
      <a
        className="skip"
        href="#content"
        onClick={(e) => {
          e.preventDefault();
          main.current?.focus();
        }}
      >
        Skip to content
      </a>
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <header className="mast">
            <Link to="/home" className="brand">
              Recipe<i>Verse</i>
            </Link>
            <nav aria-label="Main navigation">
              {destinations.map(([path, label]) => (
                <Link
                  key={path}
                  aria-current={
                    pathname.split("/")[1] === path ? "page" : undefined
                  }
                  to={"/" + path}
                >
                  {label}
                </Link>
              ))}
            </nav>
          </header>
        </IonToolbar>
      </IonHeader>
      <IonContent aria-label={title}>
        <div className="page-body" ref={main} tabIndex={-1}>
          {warning && (
            <p role="alert" className="notice">
              {warning}
            </p>
          )}
          {children}
        </div>
        <footer>
          RecipeVerse<span>Recipe data and recipe photos · TheMealDB</span>
        </footer>
      </IonContent>
    </IonPage>
  );
}
const simpleRoutes = [
  ["home", "Discover", Home],
  ["search", "Explore", Search],
  ["saved", "Saved recipes", Saved],
  ["settings", "Preferences", Settings],
];
const NotFound = () => (
  <>
    <h1>Page unavailable</h1>
    <Link to="/home">Return to Discover</Link>
  </>
);
function App() {
  return (
    <IonApp>
      <Notebook>
        <IonReactRouter>
          <IonRouterOutlet>
            <Route exact path="/" render={() => <Redirect to="/home" />} />
            {simpleRoutes.map(([path, title, View]) => (
              <Route
                exact
                key={path}
                path={"/" + path}
                render={() => (
                  <Page title={title}>
                    <View />
                  </Page>
                )}
              />
            ))}
            <Route
              exact
              path="/recipe/:id"
              render={({ match }) => (
                <Page title="Recipe details">
                  {isId(match.params.id) ? (
                    <Detail key={match.params.id} id={match.params.id} />
                  ) : (
                    <NotFound />
                  )}
                </Page>
              )}
            />
            <Route
              exact
              path="/planner/:id?"
              render={({ match }) => (
                <Page title="Meal planner">
                  {match.params.id && !isId(match.params.id) ? (
                    <NotFound />
                  ) : (
                    <Planner
                      key={match.params.id || "week"}
                      recipe={match.params.id || ""}
                    />
                  )}
                </Page>
              )}
            />
            <Route
              render={() => (
                <Page title="Page unavailable">
                  <NotFound />
                </Page>
              )}
            />
          </IonRouterOutlet>
        </IonReactRouter>
      </Notebook>
    </IonApp>
  );
}
class Recovery extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <main>
        <h1>The notebook could not open</h1>
        <p>Reload the application to try again.</p>
        <a className="button" href="/">
          Reopen RecipeVerse
        </a>
      </main>
    ) : (
      this.props.children
    );
  }
}
createRoot(document.getElementById("root")).render(
  <Recovery>
    <App />
  </Recovery>,
);
