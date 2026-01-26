"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePageTransition } from "@/components/providers/PageTransitionProvider";
import { type ComponentProps, useCallback } from "react";

type TransitionLinkProps = ComponentProps<typeof Link>;

export function TransitionLink({
  href,
  onClick,
  children,
  ...props
}: TransitionLinkProps) {
  const router = useRouter();
  const { startTransition } = usePageTransition();

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      // Call original onClick if provided
      onClick?.(e);

      // If default was prevented, don't handle transition
      if (e.defaultPrevented) return;

      e.preventDefault();

      // Start the transition animation
      startTransition();

      // Navigate after the fade-in has progressed
      setTimeout(() => {
        router.push(href.toString());
      }, 350);
    },
    [href, onClick, router, startTransition]
  );

  return (
    <Link href={href} onClick={handleClick} {...props}>
      {children}
    </Link>
  );
}
