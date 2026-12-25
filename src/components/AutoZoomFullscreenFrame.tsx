import {useCallback, useLayoutEffect, useRef, useState, type ReactNode} from 'react';
import {computeStageAutoScale} from '../utils/embedFrame';

interface AutoZoomFullscreenFrameProps {
  enabled: boolean;
  preferredWidth: number;
  resetKey: string;
  children: ReactNode;
}

export function AutoZoomFullscreenFrame({
  enabled,
  preferredWidth,
  resetKey,
  children,
}: AutoZoomFullscreenFrameProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [layout, setLayout] = useState({
    baseWidth: preferredWidth,
    scale: 1,
    scaledWidth: preferredWidth,
    scaledHeight: 0,
    measured: false,
  });

  const measure = useCallback(() => {
    if (!enabled) return;
    const vp = viewportRef.current;
    const ct = contentRef.current;
    if (!vp || !ct) return;

    const cs = window.getComputedStyle(vp);
    const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    const availWidth = Math.max(0, vp.clientWidth - padX);
    const availHeight = Math.max(0, vp.clientHeight - padY);
    if (availWidth <= 0 || availHeight <= 0) return;

    const nextBaseWidth = Math.min(preferredWidth, Math.max(260, Math.floor(availWidth)));
    const contentWidth = ct.offsetWidth || nextBaseWidth;
    const contentHeight = ct.offsetHeight;
    if (contentHeight <= 0) return;

    const box = computeStageAutoScale({
      availWidth,
      availHeight,
      contentWidth,
      contentHeight,
    });

    setLayout((prev) => {
      if (
        prev.measured &&
        prev.baseWidth === nextBaseWidth &&
        prev.scale === box.scale &&
        prev.scaledWidth === box.scaledWidth &&
        prev.scaledHeight === box.scaledHeight
      ) {
        return prev;
      }
      return {
        baseWidth: nextBaseWidth,
        scale: box.scale,
        scaledWidth: box.scaledWidth,
        scaledHeight: box.scaledHeight,
        measured: true,
      };
    });
  }, [enabled, preferredWidth]);

  useLayoutEffect(() => {
    const syncCanvasSizes = () => window.dispatchEvent(new Event('resize'));

    if (!enabled) {
      setLayout((prev) =>
        prev.scale === 1 && !prev.measured && prev.baseWidth === preferredWidth
          ? prev
          : {
              baseWidth: preferredWidth,
              scale: 1,
              scaledWidth: preferredWidth,
              scaledHeight: 0,
              measured: false,
            },
      );
      const raf = window.requestAnimationFrame(syncCanvasSizes);
      return () => window.cancelAnimationFrame(raf);
    }

    measure();
    const raf = window.requestAnimationFrame(() => {
      syncCanvasSizes();
      measure();
    });

    const vp = viewportRef.current;
    const ct = contentRef.current;
    const ro = new ResizeObserver(() => {
      measure();
    });
    if (vp) ro.observe(vp);
    if (ct) ro.observe(ct);

    const onResizeOrFs = () => {
      measure();
    };
    window.addEventListener('resize', onResizeOrFs);
    document.addEventListener('fullscreenchange', onResizeOrFs);

    return () => {
      window.cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('resize', onResizeOrFs);
      document.removeEventListener('fullscreenchange', onResizeOrFs);
    };
  }, [enabled, preferredWidth, resetKey, measure]);

  return (
    <div
      ref={viewportRef}
      data-testid="local-stage-viewport"
      data-autozoom={enabled ? 'active' : 'off'}
      data-scale={enabled ? String(layout.scale) : '1'}
      className={
        enabled
          ? 'w-full flex-1 h-full min-h-0 flex pt-12 pb-3 px-3 sm:pt-12 sm:pb-5 sm:px-5 overflow-hidden'
          : 'w-full'
      }
    >
      <div
        data-testid="local-stage-sizer"
        className={enabled ? 'm-auto shrink-0 relative' : 'w-full'}
        style={
          enabled && layout.measured && layout.scaledHeight > 0
            ? {width: `${layout.scaledWidth}px`, height: `${layout.scaledHeight}px`}
            : undefined
        }
      >
        <div
          ref={contentRef}
          data-testid="local-stage-content"
          className={enabled ? 'origin-top-left' : 'w-full'}
          style={
            enabled
              ? {
                  width: `${layout.baseWidth}px`,
                  transform: `scale(${layout.scale})`,
                  transformOrigin: 'top left',
                }
              : undefined
          }
        >
          {children}
        </div>
      </div>
    </div>
  );
}
