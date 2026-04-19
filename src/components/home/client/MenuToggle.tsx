import { useState } from "react";
import { X, Menu } from "lucide-react";

interface MenuToggleProps {
  onToggle: (isOpen: boolean) => void;
}

export default function MenuToggle({ onToggle }: MenuToggleProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleToggle = () => {
    const newState = !isOpen;
    setIsOpen(newState);
    onToggle(newState);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleToggle();
    }
  };

  return (
    <button
      className="md:hidden p-2 hover:bg-accent rounded-md"
      onClick={handleToggle}
      onKeyDown={handleKeyDown}
      aria-label={isOpen ? "关闭菜单" : "打开菜单"}
      aria-expanded={isOpen}
      aria-controls="mobile-menu"
    >
      {isOpen ? (
        <X className="w-5 h-5" aria-hidden="true" />
      ) : (
        <Menu className="w-5 h-5" aria-hidden="true" />
      )}
    </button>
  );
}
