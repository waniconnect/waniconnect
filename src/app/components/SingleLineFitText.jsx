import { useLayoutEffect, useRef } from 'react';

/**
 * Keeps children on one line and shrinks to fit the container width.
 * Never wraps and never shows ellipsis — full text stays visible.
 */
export function SingleLineFitText({
  as: Comp = 'span',
  children,
  className = '',
  minFontPx = 11,
  title,
}) {
  const containerRef = useRef(null);
  const textRef = useRef(null);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const text = textRef.current;
    if (!container || !text) return;

    const fit = () => {
      text.style.fontSize = '';
      text.style.transform = '';
      text.style.width = '';

      const computed = parseFloat(getComputedStyle(text).fontSize);
      if (!Number.isFinite(computed) || computed <= 0) return;

      let size = computed;
      text.style.fontSize = `${size}px`;

      while (size > minFontPx && text.scrollWidth > container.clientWidth + 0.5) {
        size = Math.max(minFontPx, size - 0.5);
        text.style.fontSize = `${size}px`;
      }

      // If still too wide at the floor, scale horizontally so nothing is clipped.
      const available = container.clientWidth;
      if (available > 0 && text.scrollWidth > available + 0.5) {
        const scale = available / text.scrollWidth;
        text.style.transform = `scale(${scale})`;
        text.style.transformOrigin = 'left center';
      }
    };

    fit();
    const ro = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(fit)
      : null;
    ro?.observe(container);
    window.addEventListener('resize', fit);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, [children, minFontPx, className]);

  return (
    <Comp
      ref={containerRef}
      className={`min-w-0 overflow-hidden ${className}`.trim()}
      title={title}
    >
      <span ref={textRef} className="inline-block max-w-none whitespace-nowrap">
        {children}
      </span>
    </Comp>
  );
}
