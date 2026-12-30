"use client";
import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
export default function Theme() {
  const [dark, set] = useState(false);
  useEffect(() => {
    const value =
      localStorage.getItem("forge-theme") ||
      (matchMedia("(prefers-color-scheme:dark)").matches ? "dark" : "light");
    document.documentElement.dataset.theme = value;
    set(value === "dark");
  }, []);
  const label = dark ? "Use light mode" : "Use dark mode";
  return (
    <button
      aria-label={label}
      title={label}
      onClick={() => {
        const value = dark ? "light" : "dark";
        document.documentElement.dataset.theme = value;
        localStorage.setItem("forge-theme", value);
        set(!dark);
      }}
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
