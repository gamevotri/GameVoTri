import {useEffect, useRef, useState} from 'react';
import type {UiStyleMode} from '../utils/uiSettings';
import {ViewportScrollbar} from './ViewportScrollbar';

interface CustomCursorProps {
  enabled: boolean;
  uiStyle: UiStyleMode;
  reduceMotion: boolean;
  cursorScale?: number;
}

const INTERACTIVE_SELECTOR =
  'a, button, summary, label, select, [role="button"], [role="link"], [role="tab"], [role="switch"], [role="option"], input[type="checkbox"], input[type="radio"], input[type="range"]';

const TEXT_INPUT_SELECTOR =
  'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="button"]):not([type="submit"]), textarea, [contenteditable="true"]';

function isPointerOnViewportScrollbar(x: number, y: number): boolean {
  const docEl = document.documentElement;
  const onVerticalScrollbar =
    x >= docEl.clientWidth - 1 && x <= window.innerWidth + 1 && y >= 0 && y <= window.innerHeight;
  const onHorizontalScrollbar =
    y >= docEl.clientHeight - 1 && y <= window.innerHeight + 1 && x >= 0 && x <= window.innerWidth;
  return onVerticalScrollbar || onHorizontalScrollbar;
}

/**
 * Custom desktop cursor that automatically hides the native OS cursor (including over scrollbars)
 * while active, adapts to Modern / Blocky / Retro UI styles, scales via CSS --custom-cursor-scale,
 * shows a dedicated pointing-hand "link" graphic on clickable links/controls, hides the ring until
 * pressed, gracefully yields to iframes & touch devices, and spawns click burst ripples.
 */
export function CustomCursor({
  enabled,
  uiStyle,
  reduceMotion,
  cursorScale = 1,
}: CustomCursorProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const arrowRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const burstLayerRef = useRef<HTMLDivElement | null>(null);
  const styleRef = useRef<UiStyleMode>(uiStyle);
  const reduceMotionRef = useRef<boolean>(reduceMotion);
  const scaleRef = useRef<number>(cursorScale);
  const [overlayScrollbarActive, setOverlayScrollbarActive] = useState(false);

  styleRef.current = uiStyle;
  reduceMotionRef.current = reduceMotion;
  scaleRef.current = cursorScale;

  useEffect(() => {
    const html = document.documentElement;
    if (!enabled || typeof window === 'undefined') {
      html.removeAttribute('data-custom-cursor');
      html.removeAttribute('data-custom-scrollbar-overlay');
      setOverlayScrollbarActive(false);
      return;
    }

    const mediaQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!mediaQuery.matches) {
      html.removeAttribute('data-custom-cursor');
      html.removeAttribute('data-custom-scrollbar-overlay');
      setOverlayScrollbarActive(false);
      return;
    }

    html.setAttribute('data-custom-scrollbar-overlay', 'true');
    setOverlayScrollbarActive(true);

    let rafId = 0;
    let pointerX = -120;
    let pointerY = -120;
    let ringX = -120;
    let ringY = -120;
    let visible = false;
    let pressing = false;
    let hoverKind: 'default' | 'interactive' | 'text' | 'hidden' = 'default';

    const syncCursorVisibility = () => {
      const container = rootRef.current;
      if (!container) return;
      const shouldShow = visible && hoverKind !== 'hidden';
      container.style.opacity = shouldShow ? '1' : '0';
      if (shouldShow) {
        html.setAttribute('data-custom-cursor', 'active');
      } else {
        html.removeAttribute('data-custom-cursor');
      }
      container.setAttribute('data-cursor-mode', hoverKind);
      container.setAttribute('data-cursor-pressed', pressing ? 'true' : 'false');
    };

    const renderFrame = () => {
      rafId = 0;
      const arrow = arrowRef.current;
      const ring = ringRef.current;
      if (!arrow || !ring) return;

      const lerpFactor = reduceMotionRef.current ? 1 : 0.32;
      ringX += (pointerX - ringX) * lerpFactor;
      ringY += (pointerY - ringY) * lerpFactor;

      arrow.style.transform = `translate3d(${pointerX}px, ${pointerY}px, 0)`;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;

      const dist = Math.hypot(pointerX - ringX, pointerY - ringY);
      if (dist > 0.35 && visible && hoverKind !== 'hidden') {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const scheduleFrame = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const detectTarget = (target: EventTarget | null, x: number, y: number) => {
      if (isPointerOnViewportScrollbar(x, y)) {
        hoverKind = 'default';
        return;
      }
      const el =
        target instanceof Element
          ? target
          : typeof document.elementFromPoint === 'function'
            ? document.elementFromPoint(x, y)
            : null;
      if (!(el instanceof Element)) {
        hoverKind = 'default';
        return;
      }
      if (el.tagName === 'IFRAME' || el.closest('iframe')) {
        hoverKind = 'hidden';
        return;
      }
      if (el.closest(TEXT_INPUT_SELECTOR)) {
        hoverKind = 'text';
        return;
      }
      if (el.closest(INTERACTIVE_SELECTOR)) {
        hoverKind = 'interactive';
        return;
      }
      hoverKind = 'default';
    };

    const spawnClickBurst = (x: number, y: number) => {
      if (reduceMotionRef.current) return;
      const layer = burstLayerRef.current;
      if (!layer) return;

      const burst = document.createElement('span');
      burst.className = `custom-cursor-burst custom-cursor-burst--${styleRef.current}`;
      burst.style.left = `${x}px`;
      burst.style.top = `${y}px`;
      burst.style.setProperty('--burst-scale', String(scaleRef.current));

      for (let i = 0; i < 4; i++) {
        const spark = document.createElement('span');
        spark.className = 'custom-cursor-spark';
        spark.style.setProperty('--spark-angle', `${i * 90 + 45}deg`);
        burst.appendChild(spark);
      }

      layer.appendChild(burst);
      window.setTimeout(() => {
        burst.remove();
      }, 460);
    };

    const updateFromCoords = (x: number, y: number, target: EventTarget | null) => {
      const firstShow = !visible;
      pointerX = x;
      pointerY = y;
      if (firstShow || pressing) {
        ringX = x;
        ringY = y;
      }
      visible = true;
      detectTarget(target, x, y);
      syncCursorVisibility();
      scheduleFrame();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') {
        visible = false;
        syncCursorVisibility();
        return;
      }
      updateFromCoords(e.clientX, e.clientY, e.target);
    };

    const onMouseMoveCapture = (e: MouseEvent) => {
      updateFromCoords(e.clientX, e.clientY, e.target);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      pointerX = e.clientX;
      pointerY = e.clientY;
      ringX = e.clientX;
      ringY = e.clientY;
      visible = true;
      pressing = true;
      detectTarget(e.target, e.clientX, e.clientY);
      syncCursorVisibility();
      scheduleFrame();
      if (hoverKind !== 'hidden') {
        spawnClickBurst(e.clientX, e.clientY);
      }
    };

    const onPointerUp = () => {
      if (!pressing) return;
      pressing = false;
      syncCursorVisibility();
    };

    const onPointerLeaveDoc = (e: MouseEvent) => {
      // Moving onto the root viewport scrollbar triggers document mouseleave in Chromium.
      // Keep the custom cursor active when the pointer is still inside window bounds on a scrollbar.
      if (isPointerOnViewportScrollbar(e.clientX, e.clientY)) {
        updateFromCoords(e.clientX, e.clientY, null);
        return;
      }
      if (
        e.clientX > 0 &&
        e.clientY > 0 &&
        e.clientX < window.innerWidth - 1 &&
        e.clientY < window.innerHeight - 1 &&
        e.relatedTarget !== null
      ) {
        return;
      }
      visible = false;
      pressing = false;
      syncCursorVisibility();
    };

    const onBlurWindow = () => {
      visible = false;
      pressing = false;
      syncCursorVisibility();
    };

    const onMediaChange = () => {
      if (!mediaQuery.matches) {
        visible = false;
        html.removeAttribute('data-custom-scrollbar-overlay');
        setOverlayScrollbarActive(false);
        syncCursorVisibility();
      } else {
        html.setAttribute('data-custom-scrollbar-overlay', 'true');
        setOverlayScrollbarActive(true);
      }
    };

    window.addEventListener('pointermove', onPointerMove, {capture: true, passive: true});
    window.addEventListener('mousemove', onMouseMoveCapture, {capture: true, passive: true});
    window.addEventListener('pointerdown', onPointerDown, {capture: true, passive: true});
    window.addEventListener('pointerup', onPointerUp, {capture: true, passive: true});
    window.addEventListener('pointercancel', onPointerUp, {capture: true, passive: true});
    document.addEventListener('mouseleave', onPointerLeaveDoc);
    window.addEventListener('blur', onBlurWindow);
    mediaQuery.addEventListener('change', onMediaChange);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      html.removeAttribute('data-custom-cursor');
      html.removeAttribute('data-custom-scrollbar-overlay');
      window.removeEventListener('pointermove', onPointerMove, {capture: true});
      window.removeEventListener('mousemove', onMouseMoveCapture, {capture: true});
      window.removeEventListener('pointerdown', onPointerDown, {capture: true});
      window.removeEventListener('pointerup', onPointerUp, {capture: true});
      window.removeEventListener('pointercancel', onPointerUp, {capture: true});
      document.removeEventListener('mouseleave', onPointerLeaveDoc);
      window.removeEventListener('blur', onBlurWindow);
      mediaQuery.removeEventListener('change', onMediaChange);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      <ViewportScrollbar active={overlayScrollbarActive} />
      <div aria-hidden="true" className="custom-cursor-portal">
        <div ref={burstLayerRef} className="custom-cursor-bursts" />

      <div
        ref={rootRef}
        className={`custom-cursor-root custom-cursor--${uiStyle}`}
        style={{opacity: 0}}
        data-cursor-mode="default"
        data-cursor-pressed="false"
      >
        {/* Ring only appears during mouse press */}
        <div ref={ringRef} className="custom-cursor-ring-anchor">
          <div className="custom-cursor-ring" />
        </div>

        {/* Pointer heads: default arrow, link pointing hand, and text I-beam */}
        <div ref={arrowRef} className="custom-cursor-head-anchor">
          {/* Default arrow pointer (hotspot top-left 2,2) */}
          <div className="custom-cursor-head custom-cursor-head--default">
            {uiStyle === 'blocky' ? (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path
                  d="M2 2H10V6H14V10H18V14H12V18H8V22H2V2Z"
                  fill="var(--color-accent)"
                  stroke="var(--color-ink)"
                  strokeWidth="2.2"
                  strokeLinejoin="miter"
                />
                <rect x="4" y="4" width="4" height="4" fill="#ffffff" fillOpacity="0.45" />
              </svg>
            ) : uiStyle === 'retro' ? (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" style={{shapeRendering: 'crispEdges'}}>
                <path
                  d="M2 2H5V4H7V6H9V8H11V10H13V12H15V14H10V17H12V20H9V17H7V15H5V17H2V2Z"
                  fill="var(--color-surface)"
                  stroke="var(--color-ink)"
                  strokeWidth="1.8"
                />
                <rect x="4" y="5" width="2" height="8" fill="var(--color-accent)" />
              </svg>
            ) : (
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                <path
                  d="M3 2.5L18.5 10.5L11.2 12.2L8.4 19L3 2.5Z"
                  fill="var(--color-ink)"
                  stroke="var(--color-surface)"
                  strokeWidth="1.75"
                  strokeLinejoin="round"
                />
                <circle cx="8" cy="8.5" r="1.4" fill="var(--color-accent)" />
              </svg>
            )}
          </div>

          {/* Link pointing-hand cursor (fingertip hotspot at ~8,2) */}
          <div className="custom-cursor-head custom-cursor-head--link">
            {uiStyle === 'blocky' ? (
              <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
                <path
                  d="M8 2H12V9H15V10H18V11H21V18H19V22H9V20H6V16H3V12H7V13H8V2Z"
                  fill="var(--color-surface)"
                  stroke="var(--color-ink)"
                  strokeWidth="2.1"
                  strokeLinejoin="miter"
                />
                <rect x="9" y="19" width="9" height="3" fill="var(--color-accent)" />
                <rect x="9" y="3" width="2" height="5" fill="var(--color-accent)" />
              </svg>
            ) : uiStyle === 'retro' ? (
              <svg width="26" height="26" viewBox="0 0 26 26" fill="none" style={{shapeRendering: 'crispEdges'}}>
                <path
                  d="M8 2H11V9H14V10H17V11H20V17H18V22H9V19H6V16H3V13H7V14H8V2Z"
                  fill="var(--color-surface)"
                  stroke="var(--color-ink)"
                  strokeWidth="1.9"
                />
                <rect x="10" y="18" width="7" height="3" fill="var(--color-accent)" />
                <line x1="11" y1="10" x2="11" y2="15" stroke="var(--color-ink)" strokeWidth="1.2" />
                <line x1="14" y1="11" x2="14" y2="15" stroke="var(--color-ink)" strokeWidth="1.2" />
                <line x1="17" y1="12" x2="17" y2="15" stroke="var(--color-ink)" strokeWidth="1.2" />
              </svg>
            ) : (
              <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
                <path
                  d="M9.5 2.5C10.6 2.5 11.4 3.3 11.4 4.4V11.2H12.2C13 11.2 13.7 11.7 14 12.4C14.3 12 14.9 11.8 15.5 11.8C16.3 11.8 17 12.3 17.3 13C17.6 12.6 18.2 12.4 18.8 12.4C19.8 12.4 20.6 13.2 20.6 14.2V17.4C20.6 20.4 18.3 22.8 15.3 22.8H11.4C9.5 22.8 7.8 21.8 6.8 20.1L3.7 14.8C3.2 13.9 3.5 12.8 4.4 12.3C5.3 11.8 6.4 12.1 6.9 12.9L7.6 14.1V4.4C7.6 3.3 8.4 2.5 9.5 2.5Z"
                  fill="var(--color-surface)"
                  stroke="var(--color-ink)"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <circle cx="9.5" cy="4.8" r="1.25" fill="var(--color-accent)" />
                <path
                  d="M11.4 19.6H16.6"
                  stroke="var(--color-accent)"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </div>

          <div className="custom-cursor-ibeam" />
        </div>
      </div>
      </div>
    </>
  );
}
