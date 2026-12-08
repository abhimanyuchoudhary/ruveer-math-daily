type SetTabsProps = {
  active: "original" | "dec" | "q1";
};

/** Three big tabs at the top of each home screen. They are plain links, so the phone's back button works. */
export function SetTabs({ active }: SetTabsProps) {
  const base =
    "flex min-h-12 flex-1 items-center justify-center rounded-xl px-1.5 text-center text-sm leading-tight font-extrabold transition";
  return (
    <nav className="mb-4 flex gap-1 rounded-2xl bg-paper-deep p-1" aria-label="Practice sets">
      <a
        href="#/"
        aria-current={active === "original" ? "page" : undefined}
        className={`${base} ${active === "original" ? "bg-card text-teal shadow-sm" : "text-stone"}`}
      >
        Days 1–30
      </a>
      <a
        href="#/dec"
        aria-current={active === "dec" ? "page" : undefined}
        className={`${base} ${active === "dec" ? "bg-card text-teal shadow-sm" : "text-stone"}`}
      >
        Nov–Dec 2026
      </a>
      <a
        href="#/q1"
        aria-current={active === "q1" ? "page" : undefined}
        className={`${base} ${active === "q1" ? "bg-card text-teal shadow-sm" : "text-stone"}`}
      >
        Jan–Mar 2027
      </a>
    </nav>
  );
}
