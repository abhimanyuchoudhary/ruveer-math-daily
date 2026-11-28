import { useEffect, useState } from "react";
import { Home } from "./components/Home";
import { Parent } from "./components/Parent";
import { Practice } from "./components/Practice";
import { getDay } from "./data/days";
import { usePractice } from "./hooks/usePractice";
import { useDecPractice } from "./hooks/useDecPractice";
import { DecHome } from "./components/DecHome";
import { DecParent } from "./components/DecParent";
import { DecPractice } from "./components/DecPractice";
import { getDecDay } from "./lib/dec-storage";

type Route =
  | { name: "home" }
  | { name: "day"; day: number }
  | { name: "parent" }
  | { name: "dec" }
  | { name: "decDay"; date: string }
  | { name: "parentDec" };

function parseRoute(hash: string): Route {
  const path = hash.replace(/^#/, "") || "/";
  if (path === "/parent") return { name: "parent" };
  if (path === "/parent/dec") return { name: "parentDec" };
  if (path === "/dec") return { name: "dec" };
  const decMatch = path.match(/^\/dec\/(\d{4}-\d{2}-\d{2})$/);
  if (decMatch) return { name: "decDay", date: decMatch[1]! };
  const match = path.match(/^\/day\/(\d+)$/);
  if (match) {
    const day = Number(match[1]);
    if (day >= 1 && day <= 30) return { name: "day", day };
  }
  return { name: "home" };
}

function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

function go(hash: string) {
  window.location.hash = hash;
  window.scrollTo(0, 0);
}

export default function App() {
  const route = useRoute();
  const practice = usePractice();
  const dec = useDecPractice();

  if (route.name === "parentDec") {
    return (
      <DecParent
        submissions={dec.submissions}
        onBack={() => go("#/dec")}
        onOpenOriginal={() => go("#/parent")}
        onClearDay={dec.clearDay}
        onClearAll={dec.clearAll}
        onImport={dec.importDays}
      />
    );
  }

  if (route.name === "decDay") {
    const decDay = getDecDay(route.date);
    if (decDay) {
      return (
        <DecPractice
          key={decDay.date}
          day={decDay}
          submission={dec.store.submissions[decDay.date]}
          saveBlocked={dec.saveBlocked}
          onBack={() => go("#/dec")}
          onSave={dec.saveDay}
        />
      );
    }
  }

  if (route.name === "dec" || route.name === "decDay") {
    return (
      <DecHome
        submissions={dec.submissions}
        saveBlocked={dec.saveBlocked}
        onOpenDay={(date) => go(`#/dec/${date}`)}
        onOpenParent={() => go("#/parent/dec")}
      />
    );
  }

  if (route.name === "parent") {
    return (
      <Parent
        onOpenDec={() => go("#/parent/dec")}
        submissions={practice.submissions}
        onBack={() => go("#/")}
        onClearDay={practice.clearDay}
        onClearAll={practice.clearAll}
        onImport={practice.importDays}
      />
    );
  }

  if (route.name === "day") {
    const day = getDay(route.day);
    if (day) {
      return (
        <Practice
          key={day.day}
          day={day}
          submission={practice.store.submissions[String(day.day)]}
          saveBlocked={practice.saveBlocked}
          onBack={() => go("#/")}
          onSave={practice.saveDay}
        />
      );
    }
  }

  return (
    <Home
      submissions={practice.submissions}
      saveBlocked={practice.saveBlocked}
      onOpenDay={(day) => go(`#/day/${day}`)}
      onOpenParent={() => go("#/parent")}
    />
  );
}
