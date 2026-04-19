import { useEffect, useCallback, useState } from "react";
import { useResumeStore } from "@/store/useResumeStore";

export function useKeyboardShortcuts() {
  const { undo, redo, canUndo, canRedo } = useResumeStore();
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf("MAC") >= 0;
      const ctrlKey = isMac ? e.metaKey : e.ctrlKey;

      if (!ctrlKey) return;

      switch (e.key.toLowerCase()) {
        case "z":
          if (e.shiftKey) {
            e.preventDefault();
            if (canRedo) {
              redo();
            }
          } else {
            e.preventDefault();
            if (canUndo) {
              undo();
            }
          }
          break;

        case "y":
          e.preventDefault();
          if (canRedo) {
            redo();
          }
          break;

        case "k":
          e.preventDefault();
          setCommandPaletteOpen((prev) => !prev);
          break;
      }
    },
    [undo, redo, canUndo, canRedo]
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("keydown", handleKeyDown);
      }
    };
  }, [handleKeyDown]);

  return {
    commandPaletteOpen,
    setCommandPaletteOpen,
  };
}
