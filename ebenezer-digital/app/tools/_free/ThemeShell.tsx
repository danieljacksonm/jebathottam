"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Moon } from "lucide-react";
import { FreeHeader } from "./FreeHeader";

/** Wrapper providing dark/light theme (system default, remembered in localStorage). */
export function ThemeShell({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<"system" | "light" | "dark">("system");
  useEffect(() => {
    const t = localStorage.getItem("ft-theme");
    if (t === "light" || t === "dark") setTheme(t);
  }, []);
  const next = () => {
    const isDark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    const t = isDark ? "light" : "dark";
    setTheme(t);
    localStorage.setItem("ft-theme", t);
  };
  return (
    <div className="ft" data-theme={theme === "system" ? undefined : theme}>
      <FreeHeader />
      <div className="ft-themebar">
        <button type="button" className="ft-theme" onClick={next} aria-label="Toggle dark or light theme" title="Dark / light">
          <Moon width={16} height={16} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
      {children}
    </div>
  );
}
