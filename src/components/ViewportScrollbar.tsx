import {useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent} from 'react';

interface ViewportScrollbarProps {
  active: boolean;
}

const MIN_THUMB_PX = 40;

/**
 * Theme-aware DOM viewport scrollbar rendered BELOW CustomCursor (z-index 9990 vs 2147483647).
 * Ensures the custom cursor always renders strictly ON TOP of the scrollbar (unlike native OS
 * root scrollbars which sit in browser chrome above all web layers) and never paints solid black.
 */
export function ViewportScrollbar({active}: ViewportScrollbarProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const thumbRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef<{startY: number; startScrollTop: number; maxScroll: number; maxThumbTop: number} | null>(null);
  const [dragging, setDragging] = useState(false);
  const [scrollable, setScrollable] = useState(false);

  const syncMetrics = useCallback(() => {
    const docEl = document.documentElement;
    const body = document.body;
    const scrollHeight = Math.max(docEl.scrollHeight, body ? body.scrollHeight : 0);
    const viewportHeight = window.innerHeight;
    const maxScroll = scrollHeight - viewportHeight;

    // Respect scroll locks (e.g. modals/fullscreen stages setting overflow: hidden)
    const htmlOverflow = window.getComputedStyle(docEl).overflowY;
    const bodyOverflow = body ? window.getComputedStyle(body).overflowY : 'visible';
    const isLocked = htmlOverflow === 'hidden' || bodyOverflow === 'hidden';

    if (!active || isLocked || maxScroll <= 2) {
      setScrollable(false);
      return;
    }

    setScrollable(true);
    const trackEl = trackRef.current;
    const thumbEl = thumbRef.current;
    if (!trackEl || !thumbEl) return;

    const trackHeight = trackEl.clientHeight || viewportHeight;
    const rawThumbHeight = (viewportHeight / scrollHeight) * trackHeight;
    const thumbHeight = Math.max(MIN_THUMB_PX, Math.min(trackHeight, rawThumbHeight));
    const maxThumbTop = Math.max(0, trackHeight - thumbHeight);
    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    const thumbTop = ratio * maxThumbTop;

    thumbEl.style.height = `${thumbHeight}px`;
    thumbEl.style.transform = `translate3d(0, ${thumbTop}px, 0)`;
  }, [active]);

  useEffect(() => {
    if (!active || typeof window === 'undefined') {
      setScrollable(false);
      return;
    }

    let rafId = 0;
    const scheduleSync = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        syncMetrics();
      });
    };

    syncMetrics();
    window.addEventListener('scroll', scheduleSync, {passive: true});
    window.addEventListener('resize', scheduleSync, {passive: true});

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(scheduleSync);
      resizeObserver.observe(document.documentElement);
      if (document.body) resizeObserver.observe(document.body);
    }

    const mutationObserver = new MutationObserver(scheduleSync);
    mutationObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['style', 'class', 'data-theme', 'data-ui-style', 'data-holiday', 'data-font-scale'],
    });
    if (document.body) {
      mutationObserver.observe(document.body, {
        attributes: true,
        attributeFilter: ['style', 'class'],
      });
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleSync);
      window.removeEventListener('resize', scheduleSync);
      resizeObserver?.disconnect();
      mutationObserver.disconnect();
    };
  }, [active, syncMetrics]);

  // Re-measure immediately once rendered into the DOM
  useEffect(() => {
    if (scrollable) {
      syncMetrics();
    }
  }, [scrollable, syncMetrics]);

  const handleThumbPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const trackEl = trackRef.current;
    const thumbEl = thumbRef.current;
    if (!trackEl || !thumbEl) return;

    const docEl = document.documentElement;
    const scrollHeight = Math.max(docEl.scrollHeight, document.body?.scrollHeight ?? 0);
    const maxScroll = Math.max(0, scrollHeight - window.innerHeight);
    const maxThumbTop = Math.max(0, trackEl.clientHeight - thumbEl.offsetHeight);
    if (maxScroll <= 0 || maxThumbTop <= 0) return;

    draggingRef.current = {
      startY: e.clientY,
      startScrollTop: window.scrollY,
      maxScroll,
      maxThumbTop,
    };
    setDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleThumbPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = draggingRef.current;
    if (!drag) return;
    const deltaY = e.clientY - drag.startY;
    const nextScrollTop = drag.startScrollTop + (deltaY / drag.maxThumbTop) * drag.maxScroll;
    window.scrollTo({top: Math.max(0, Math.min(drag.maxScroll, nextScrollTop)), behavior: 'instant' as ScrollBehavior});
  };

  const handleThumbPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = null;
    setDragging(false);
    try {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    } catch {
      // Ignore if pointer capture already released
    }
  };

  const handleTrackPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.target === thumbRef.current) return;
    const trackEl = trackRef.current;
    const thumbEl = thumbRef.current;
    if (!trackEl || !thumbEl) return;

    const rect = trackEl.getBoundingClientRect();
    const clickY = e.clientY - rect.top;
    const thumbHeight = thumbEl.offsetHeight || MIN_THUMB_PX;
    const docEl = document.documentElement;
    const scrollHeight = Math.max(docEl.scrollHeight, document.body?.scrollHeight ?? 0);
    const maxScroll = Math.max(0, scrollHeight - window.innerHeight);
    const maxThumbTop = Math.max(1, rect.height - thumbHeight);
    const ratio = Math.min(1, Math.max(0, (clickY - thumbHeight / 2) / maxThumbTop));

    window.scrollTo({top: ratio * maxScroll, behavior: 'smooth'});
  };

  if (!active || !scrollable) return null;

  return (
    <div
      ref={trackRef}
      aria-hidden="true"
      data-viewport-scrollbar="true"
      data-dragging={dragging ? 'true' : 'false'}
      onPointerDown={handleTrackPointerDown}
      className="viewport-scrollbar-track"
    >
      <div
        ref={thumbRef}
        onPointerDown={handleThumbPointerDown}
        onPointerMove={handleThumbPointerMove}
        onPointerUp={handleThumbPointerUp}
        onPointerCancel={handleThumbPointerUp}
        className="viewport-scrollbar-thumb"
      />
    </div>
  );
}
