"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";

interface PageTransitionContextValue {
  isTransitioning: boolean;
  startTransition: () => void;
}

const PageTransitionContext = createContext<PageTransitionContextValue>({
  isTransitioning: false,
  startTransition: () => {},
});

export function usePageTransition() {
  return useContext(PageTransitionContext);
}

interface PageTransitionProviderProps {
  children: ReactNode;
}

export function PageTransitionProvider({
  children,
}: PageTransitionProviderProps) {
  const pathname = usePathname();
  const [isAnimating, setIsAnimating] = useState(false);

  // Determine if current route should have darkened background
  const isProjectPage = pathname.startsWith("/project/");

  // Start transition animation (called before navigation)
  const startTransition = useCallback(() => {
    setIsAnimating(true);
  }, []);

  // Reset animation state after route change completes
  useEffect(() => {
    if (isAnimating) {
      const timeout = setTimeout(() => {
        setIsAnimating(false);
      }, 800);
      return () => clearTimeout(timeout);
    }
  }, [pathname, isAnimating]);

  // The overlay should be visible (darkened) on project pages
  const shouldShowOverlay = isProjectPage;

  return (
    <PageTransitionContext.Provider value={{ isTransitioning: isAnimating, startTransition }}>
      {children}
      {/* Persistent overlay that darkens background on project pages */}
      <div
        className="fixed inset-0 z-0 pointer-events-none transition-opacity ease-in-out"
        style={{
          backgroundColor: "rgba(0, 0, 0, 0.8)",
          opacity: shouldShowOverlay ? 1 : 0,
          transitionDuration: "800ms",
        }}
        aria-hidden="true"
      />
    </PageTransitionContext.Provider>
  );
}
