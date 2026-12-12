import { useEffect, useRef, useState } from 'react';

const DARK_SURFACE_SELECTOR = [
  '.hero__cta-primary',
  '.home-industries',
  '.footer',
  '.menu-drawer',
  '.product-panel__media-wrap',
  '.footer__emblem-stage',
  '.founder__portrait-wrap',
  '.video-modal',
  '.showreel-stage',
  '.showreel-controls',
  '.contact-modal',
  '.legal-modal',
  '.a11y-panel',
  '.preloader',
].join(', ');

const LIGHT_OVERRIDE_SELECTOR = [
  '.hero__orbit-card',
  '.hero__cta-secondary',
  '.nav-capsule',
  '.showreel-head',
].join(', ');

function isTargetOverDark(target) {
  if (!(target instanceof Element)) return false;
  const lightAncestor = target.closest(LIGHT_OVERRIDE_SELECTOR);
  const darkAncestor = target.closest(DARK_SURFACE_SELECTOR);
  if (!darkAncestor) return false;
  if (lightAncestor && darkAncestor.contains(lightAncestor)) return false;
  return true;
}

export default function CustomCursor() {
  const ballRef = useRef(null);
  const tooltipRef = useRef(null);
  const [cursorMode, setCursorMode] = useState('default'); // default | play | pause

  useEffect(() => {
    const ball = ballRef.current;
    const tooltip = tooltipRef.current;
    if (!ball || !tooltip) return undefined;

    const root = document.documentElement;
    const fineMq = window.matchMedia('(hover: hover) and (pointer: fine)');

    let mx = -100;
    let my = -100;
    let cx = -100;
    let cy = -100;
    let isActive = false;
    let lastTouchAt = 0;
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

    const syncSurfaceContrast = (target) => {
      ball.classList.toggle('is-over-dark', isTargetOverDark(target));
    };

    const deactivate = () => {
      if (isActive) {
        isActive = false;
        root.classList.remove('custom-cursor-active');
      }
      mx = -100;
      my = -100;
      clearTimeout(tensionTimer);
      ball.classList.remove('is-over-dark');
      setCursorLabel('', false, 'default');
    };

    const activateAt = (x, y, target, isMotionEvent = true) => {
      if (!fineMq.matches || !Number.isFinite(x) || !Number.isFinite(y)) return;

      const justEntered = !isActive;
      mx = x;
      my = y;
      if (justEntered) {
        isActive = true;
        cx = x;
        cy = y;
        lastMx = x;
        lastMy = y;
        lastTime = performance.now();
        root.classList.add('custom-cursor-active');
        ball.style.transform = `translate3d(${cx - 9}px, ${cy - 9}px, 0)`;
      }

      const resolvedTarget = target instanceof Element ? target : document.elementFromPoint(x, y);
      syncSurfaceContrast(resolvedTarget);

      const modeEl = resolvedTarget?.closest?.('[data-cursor-mode]');
      const customEl = resolvedTarget?.closest?.('[data-cursor]');

      if (modeEl) {
        clearTimeout(tensionTimer);
        const modeVal = modeEl.getAttribute('data-cursor-mode') || 'play';
        setCursorLabel('', true, modeVal);
        return;
      }
      if (customEl) {
        clearTimeout(tensionTimer);
        setCursorLabel(customEl.getAttribute('data-cursor') || '', true, 'default');
        return;
      }
      if (resolvedTarget?.closest?.('a, button')) {
        clearTimeout(tensionTimer);
        setCursorLabel('', false, 'default');
        return;
      }

      if (isMotionEvent && !justEntered) {
        const now = performance.now();
        const dt = Math.max(8, now - lastTime);
        const speed = Math.hypot(mx - lastMx, my - lastMy) / dt;
        lastMx = mx;
        lastMy = my;
        lastTime = now;

        if (speed > 2.6) {
          setCursorLabel(speed > 4.0 ? 'DO YOU FEEL THE TENSION?' : 'DO YOU FEEL IT?', true, 'default');
          clearTimeout(tensionTimer);
          tensionTimer = window.setTimeout(() => setCursorLabel('', false, 'default'), 750);
          return;
        }
      }

      if (!currentLabel.startsWith('DO YOU FEEL')) {
        setCursorLabel('', false, 'default');
      }
    };

    const onPointerEvent = (e) => {
      if (e.pointerType === 'touch') {
        lastTouchAt = performance.now();
        deactivate();
        return;
      }
      if ((e.type === 'mousemove' || !e.pointerType) && performance.now() - lastTouchAt < 1000) {
        return;
      }
      if (typeof e.clientX !== 'number' || typeof e.clientY !== 'number') return;
      activateAt(e.clientX, e.clientY, e.target, e.type === 'pointermove' || e.type === 'mousemove');
    };

    const onScrollSync = () => {
      if (!isActive || mx < 0 || my < 0) return;
      const el = document.elementFromPoint(mx, my);
      syncSurfaceContrast(el);
    };

    const onTouchStart = () => {
      lastTouchAt = performance.now();
      deactivate();
    };

    const onMediaChange = (e) => {
      if (!e.matches) {
        deactivate();
      }
    };

    window.addEventListener('pointermove', onPointerEvent, { passive: true });
    window.addEventListener('mousemove', onPointerEvent, { passive: true });
    root.addEventListener('pointerenter', onPointerEvent, { passive: true });
    root.addEventListener('mouseenter', onPointerEvent, { passive: true });
    document.addEventListener('mouseleave', deactivate);
    window.addEventListener('blur', deactivate);
    window.addEventListener('scroll', onScrollSync, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    fineMq.addEventListener?.('change', onMediaChange);

    const tick = () => {
      if (isActive) {
        cx += (mx - cx) * 0.24;
        cy += (my - cy) * 0.24;
        ball.style.transform = `translate3d(${cx - 9}px, ${cy - 9}px, 0)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(tensionTimer);
      root.classList.remove('custom-cursor-active');
      window.removeEventListener('pointermove', onPointerEvent);
      window.removeEventListener('mousemove', onPointerEvent);
      root.removeEventListener('pointerenter', onPointerEvent);
      root.removeEventListener('mouseenter', onPointerEvent);
      document.removeEventListener('mouseleave', deactivate);
      window.removeEventListener('blur', deactivate);
      window.removeEventListener('scroll', onScrollSync);
      window.removeEventListener('touchstart', onTouchStart);
      fineMq.removeEventListener?.('change', onMediaChange);
    };
  }, []);

  return (
    <div ref={ballRef} className="cursor__ball" aria-hidden="true">
      <div className="cursor__ring">
        {cursorMode === 'play' ? (
          <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" overflow="visible">
            <polygon points="6,4 16,10 6,16" />
          </svg>
        ) : cursorMode === 'pause' ? (
          <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" overflow="visible">
            <rect x="5" y="4" width="3.5" height="12" />
            <rect x="11.5" y="4" width="3.5" height="12" />
          </svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" overflow="visible">
            <polygon points="10,2 18,17 2,17" />
          </svg>
        )}
      </div>
      <span ref={tooltipRef} className="cursor__tooltip" />
    </div>
  );
}
