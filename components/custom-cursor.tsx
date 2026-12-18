"use client";

import { useEffect, useRef } from "react";
import styles from "./loading-screen.module.css";

const TRAIL_POINTS = 14;

export function CustomCursor({
  active,
  isDragging,
  isHoveringProject,
}: {
  active: boolean;
  isDragging: boolean;
  isHoveringProject: boolean;
}) {
  const cursorRef = useRef<HTMLDivElement>(null);
  const trailPathRef = useRef<SVGPathElement>(null);
  const trailGradRef = useRef<SVGLinearGradientElement>(null);

  useEffect(() => {
    if (!active) return;

    const finePointer = window.matchMedia("(pointer: fine)").matches;
    if (!finePointer) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let mouseX = -100;
    let mouseY = -100;
    let curX = -100;
    let curY = -100;
    let visible = false;
    let rafId = 0;

    const history: Array<{ x: number; y: number }> = Array.from(
      { length: TRAIL_POINTS },
      () => ({ x: -100, y: -100 }),
    );

    const onPointerMove = (event: PointerEvent) => {
      mouseX = event.clientX;
      mouseY = event.clientY;
      if (!visible) {
        visible = true;
        curX = mouseX;
        curY = mouseY;
        for (let i = 0; i < TRAIL_POINTS; i += 1) {
          history[i].x = mouseX;
          history[i].y = mouseY;
        }
        if (cursorRef.current) {
          cursorRef.current.style.opacity = "1";
        }
      }
    };

    const onPointerLeave = () => {
      visible = false;
      if (cursorRef.current) {
        cursorRef.current.style.opacity = "0";
      }
      if (trailPathRef.current) {
        trailPathRef.current.setAttribute("d", "");
      }
    };

    const tick = () => {
      if (visible) {
        curX += (mouseX - curX) * 0.38;
        curY += (mouseY - curY) * 0.38;

        if (cursorRef.current) {
          cursorRef.current.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0)`;
        }

        if (!reducedMotion && trailPathRef.current) {
          history[0].x = curX;
          history[0].y = curY;
          for (let i = 1; i < TRAIL_POINTS; i += 1) {
            history[i].x += (history[i - 1].x - history[i].x) * 0.42;
            history[i].y += (history[i - 1].y - history[i].y) * 0.42;
          }

          let d = `M ${history[0].x.toFixed(1)} ${history[0].y.toFixed(1)}`;
          for (let i = 1; i < TRAIL_POINTS; i += 1) {
            d += ` L ${history[i].x.toFixed(1)} ${history[i].y.toFixed(1)}`;
          }
          trailPathRef.current.setAttribute("d", d);

          if (trailGradRef.current) {
            const tail = history[TRAIL_POINTS - 1];
            trailGradRef.current.setAttribute("x1", history[0].x.toFixed(1));
            trailGradRef.current.setAttribute("y1", history[0].y.toFixed(1));
            trailGradRef.current.setAttribute("x2", tail.x.toFixed(1));
            trailGradRef.current.setAttribute("y2", tail.y.toFixed(1));
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("mouseleave", onPointerLeave);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div
      className={styles.customCursorLayer}
      aria-hidden="true"
      data-dragging={isDragging ? "true" : undefined}
      data-hovering={isHoveringProject ? "true" : undefined}
    >
      <svg className={styles.cursorTrailSvg}>
        <defs>
          <linearGradient
            ref={trailGradRef}
            id="cursor-trail-grad"
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="0"
            x2="0"
            y2="0"
          >
            <stop offset="0%" stopColor="var(--loader-cyan)" stopOpacity="0.65" />
            <stop offset="100%" stopColor="var(--loader-violet)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          ref={trailPathRef}
          className={styles.cursorTrailPath}
          fill="none"
          stroke="url(#cursor-trail-grad)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div ref={cursorRef} className={styles.cursorReticle}>
        <svg viewBox="0 0 32 32" className={styles.cursorVector}>
          <polygon
            points="16,3 27,16 16,29 5,16"
            className={styles.cursorOuterDiamond}
          />
          <polygon
            points="16,9 21,16 16,23 11,16"
            className={styles.cursorInnerDiamond}
          />
          <circle cx="16" cy="16" r="1.6" className={styles.cursorCenterDot} />
        </svg>
      </div>
    </div>
  );
}
