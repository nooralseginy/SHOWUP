"use client";

import { useEffect } from "react";

/** Safari outlines buttons that get focus from code, even after a tap. This lets the outline show only for keyboard users. */
export default function KeyboardFocus() {
  useEffect(() => {
    const root = document.documentElement;
    const key = (event: KeyboardEvent) => { if (event.key === "Tab" || event.key.startsWith("Arrow")) root.dataset.keys = ""; };
    const touch = () => { delete root.dataset.keys; };
    addEventListener("keydown", key, true);
    addEventListener("pointerdown", touch, true);
    return () => { removeEventListener("keydown", key, true); removeEventListener("pointerdown", touch, true); };
  }, []);
  return null;
}
