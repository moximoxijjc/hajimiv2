import { useCallback, useEffect, useRef, useState } from "react";

interface UseFocusTrapOptions {
  active?: boolean;
  initialFocus?: boolean;
  restoreFocus?: boolean;
}

export function useFocusTrap<T extends HTMLElement = HTMLDivElement>(
  options: UseFocusTrapOptions = {}
) {
  const { active = true, initialFocus = true, restoreFocus = true } = options;
  const containerRef = useRef<T>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!active || !containerRef.current) return;

    previousFocusRef.current = document.activeElement as HTMLElement;

    const focusableSelectors = [
      'a[href]:not([disabled])',
      'button:not([disabled])',
      'textarea:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      '[tabindex]:not([tabindex="-1"])',
    ].join(', ');

    const getFocusableElements = () => {
      if (!containerRef.current) return [];
      return Array.from(
        containerRef.current.querySelectorAll<HTMLElement>(focusableSelectors)
      ).filter(
        (el) => el.offsetParent !== null || el.getAttribute('aria-hidden') === 'true'
      );
    };

    if (initialFocus) {
      const focusableElements = getFocusableElements();
      if (focusableElements.length > 0) {
        setTimeout(() => focusableElements[0].focus(), 0);
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !containerRef.current) return;

      const focusableElements = getFocusableElements();
      if (focusableElements.length === 0) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement.focus();
        }
      } else {
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      if (typeof document !== 'undefined') {
        document.removeEventListener('keydown', handleKeyDown);
      }
      if (restoreFocus && previousFocusRef.current) {
        setTimeout(() => previousFocusRef.current?.focus(), 0);
      }
    };
  }, [active, initialFocus, restoreFocus]);

  return containerRef;
}

export function useFocusManagement() {
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const itemsRef = useRef<HTMLElement[]>([]);

  const registerItem = useCallback((element: HTMLElement | null, index: number) => {
    if (element) {
      itemsRef.current[index] = element;
    }
  }, []);

  const focusItem = useCallback((index: number) => {
    const items = itemsRef.current.filter(Boolean);
    if (index >= 0 && index < items.length) {
      items[index].focus();
      setFocusedIndex(index);
    }
  }, []);

  const focusFirst = useCallback(() => {
    focusItem(0);
  }, [focusItem]);

  const focusLast = useCallback(() => {
    const items = itemsRef.current.filter(Boolean);
    focusItem(items.length - 1);
  }, [focusItem]);

  const focusNext = useCallback(() => {
    const items = itemsRef.current.filter(Boolean);
    const nextIndex = focusedIndex < items.length - 1 ? focusedIndex + 1 : 0;
    focusItem(nextIndex);
  }, [focusedIndex, focusItem]);

  const focusPrevious = useCallback(() => {
    const items = itemsRef.current.filter(Boolean);
    const prevIndex = focusedIndex > 0 ? focusedIndex - 1 : items.length - 1;
    focusItem(prevIndex);
  }, [focusedIndex, focusItem]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent, onSelect?: () => void) => {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          focusNext();
          break;
        case 'ArrowUp':
          e.preventDefault();
          focusPrevious();
          break;
        case 'Home':
          e.preventDefault();
          focusFirst();
          break;
        case 'End':
          e.preventDefault();
          focusLast();
          break;
        case 'Enter':
        case ' ':
          e.preventDefault();
          onSelect?.();
          break;
      }
    },
    [focusNext, focusPrevious, focusFirst, focusLast]
  );

  return {
    focusedIndex,
    setFocusedIndex,
    registerItem,
    focusItem,
    focusFirst,
    focusLast,
    focusNext,
    focusPrevious,
    handleKeyDown,
  };
}

export function useAnnounce() {
  const announceRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!announceRef.current) {
      const div = document.createElement('div');
      div.setAttribute('aria-live', 'polite');
      div.setAttribute('aria-atomic', 'true');
      div.className = 'sr-only';
      div.style.cssText = 'position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;';
      document.body.appendChild(div);
      announceRef.current = div;
    }

    return () => {
      if (announceRef.current && announceRef.current.parentNode) {
        announceRef.current.parentNode.removeChild(announceRef.current);
      }
    };
  }, []);

  const announce = useCallback((message: string, priority: 'polite' | 'assertive' = 'polite') => {
    if (announceRef.current) {
      announceRef.current.setAttribute('aria-live', priority);
      announceRef.current.textContent = '';
      setTimeout(() => {
        if (announceRef.current) {
          announceRef.current.textContent = message;
        }
      }, 100);
    }
  }, []);

  return announce;
}

export function useRovingTabIndex(items: string[]) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const getTabIndex = useCallback(
    (index: number) => (index === currentIndex ? 0 : -1),
    [currentIndex]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent, index: number) => {
      let newIndex = index;

      switch (e.key) {
        case 'ArrowDown':
        case 'ArrowRight':
          e.preventDefault();
          newIndex = (index + 1) % items.length;
          break;
        case 'ArrowUp':
        case 'ArrowLeft':
          e.preventDefault();
          newIndex = (index - 1 + items.length) % items.length;
          break;
        case 'Home':
          e.preventDefault();
          newIndex = 0;
          break;
        case 'End':
          e.preventDefault();
          newIndex = items.length - 1;
          break;
        default:
          return;
      }

      setCurrentIndex(newIndex);
      const element = e.currentTarget.parentElement?.children[newIndex] as HTMLElement;
      element?.focus();
    },
    [items.length]
  );

  return {
    currentIndex,
    setCurrentIndex,
    getTabIndex,
    handleKeyDown,
  };
}
