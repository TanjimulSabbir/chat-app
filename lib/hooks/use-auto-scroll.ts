"use client";

import { useEffect, useRef, useState, useCallback } from "react";

const NEAR_BOTTOM_THRESHOLD = 96;

/**
 * Drives the "stick to bottom unless the user scrolled up" behavior for the
 * message list: auto-scrolls on new content only while the user is already
 * near the bottom, and exposes a manual jump-to-latest affordance otherwise.
 */
export function useAutoScroll<T>(dependencyList: T[]) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isNearBottom, setIsNearBottom] = useState(true);
  const [hasNewBelow, setHasNewBelow] = useState(false);
  const prevLength = useRef(dependencyList.length);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    const el = containerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
    setHasNewBelow(false);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onScroll = () => {
      const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
      const near = distanceFromBottom < NEAR_BOTTOM_THRESHOLD;
      setIsNearBottom(near);
      if (near) setHasNewBelow(false);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const grew = dependencyList.length > prevLength.current;
    prevLength.current = dependencyList.length;
    if (!grew) return;

    if (isNearBottom) {
      // Wait a frame so the new bubble has been laid out before measuring.
      requestAnimationFrame(() => scrollToBottom("smooth"));
    } else {
      setHasNewBelow(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dependencyList.length]);

  return { containerRef, isNearBottom, hasNewBelow, scrollToBottom };
}
