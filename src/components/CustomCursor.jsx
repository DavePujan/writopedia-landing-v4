import { useEffect, useRef, useState } from 'react';

export default function CustomCursor() {
  const ballRef = useRef(null);
  const tooltipRef = useRef(null);
  const [cursorMode, setCursorMode] = useState('default'); // default | play | pause

  useEffect(() => {
    const ball = ballRef.current;
    const tooltip = tooltipRef.current;
    if (!ball || !tooltip) return undefined;

    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!isFinePointer) return undefined;

    let mx = -100;
    let my = -100;
    let cx = -100;
    let cy = -100;
    let lastMx = 0;
    let lastMy = 0;
    let lastTime = performance.now();
    let tensionTimer = 0;
    let raf = 0;
    let currentLabel = '';
    let currentMode = 'default';

    const setCursorLabel = (label, big = false, mode = 'default') => {
      if (currentLabel !== label) {
        currentLabel = label;
        tooltip.textContent = label;
      }
      if (currentMode !== mode) {
        currentMode = mode;
        setCursorMode(mode);
      }
      ball.classList.toggle('has-tooltip', Boolean(label));
      ball.classList.toggle('is-big', big);
    };

    const onMove = (e) => {
      mx = e.clientX;
      my = e.clientY;
      const now = performance.now();
      const dt = Math.max(8, now - lastTime);
      const speed = Math.hypot(mx - lastMx, my - lastMy) / dt;
      lastMx = mx;
      lastMy = my;
      lastTime = now;

      const target = e.target;
      const modeEl = target?.closest?.('[data-cursor-mode]');
      const customEl = target?.closest?.('[data-cursor]');
      if (modeEl) {
        clearTimeout(tensionTimer);
        const modeVal = modeEl.getAttribute('data-cursor-mode') || 'play';
        setCursorLabel('', true, modeVal);
      } else if (customEl) {
        clearTimeout(tensionTimer);
        setCursorLabel(customEl.getAttribute('data-cursor') || '', true, 'default');
      } else if (target?.closest?.('a, button')) {
        clearTimeout(tensionTimer);
        setCursorLabel('', false, 'default');
      } else if (speed > 2.6) {
        setCursorLabel(speed > 4.0 ? 'DO YOU FEEL THE TENSION?' : 'DO YOU FEEL IT?', true, 'default');
        clearTimeout(tensionTimer);
        tensionTimer = window.setTimeout(() => setCursorLabel('', false, 'default'), 750);
      } else if (!currentLabel.startsWith('DO YOU FEEL')) {
        setCursorLabel('', false, 'default');
      }
    };

    const onLeave = () => {
      mx = -100;
      my = -100;
      setCursorLabel('', false, 'default');
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    const tick = () => {
      cx += (mx - cx) * 0.24;
      cy += (my - cy) * 0.24;
      ball.style.transform = `translate3d(${cx - 9}px, ${cy - 9}px, 0)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(tensionTimer);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  return (
    <div ref={ballRef} className="cursor__ball" aria-hidden="true">
      <div className="cursor__ring">
        {cursorMode === 'play' ? (
          <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
            <polygon points="6,4 16,10 6,16" />
          </svg>
        ) : cursorMode === 'pause' ? (
          <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
            <rect x="5" y="4" width="3.5" height="12" />
            <rect x="11.5" y="4" width="3.5" height="12" />
          </svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor">
            <polygon points="10,2 18,17 2,17" />
          </svg>
        )}
      </div>
      <span ref={tooltipRef} className="cursor__tooltip" />
    </div>
  );
}
