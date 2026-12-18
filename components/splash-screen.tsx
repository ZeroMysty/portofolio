import {
  useRef,
  type KeyboardEvent,
  type PointerEvent,
  type WheelEvent,
} from "react";
import { PortfolioMark } from "./portfolio-mark";
import { ProjectZoomControls } from "./project-zoom-controls";
import type { ProjectDirection } from "./portfolio-projects";
import styles from "./loading-screen.module.css";

export function SplashScreen({
  activeProjectIndex,
  isProjectZoomed,
  isDragging = false,
  onNavigate,
  onDragStart,
  onDragPan,
  onDragEnd,
  onMouseFollow,
  onWheelPan,
}: {
  activeProjectIndex: number;
  isProjectZoomed: boolean;
  isDragging?: boolean;
  onNavigate: (direction: ProjectDirection) => void;
  onDragStart?: () => void;
  onDragPan?: (dx: number, dy: number) => void;
  onDragEnd?: (vx: number, vy: number) => void;
  onMouseFollow?: (nx: number, ny: number) => void;
  onWheelPan?: (dx: number, dy: number) => void;
}) {
  const lastWheelAt = useRef(0);
  const pointerStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    lastX: number;
    lastY: number;
    vx: number;
    vy: number;
    lastTime: number;
  }>({
    active: false,
    pointerId: null,
    lastX: 0,
    lastY: 0,
    vx: 0,
    vy: 0,
    lastTime: 0,
  });

  function handlePointerDown(event: PointerEvent<HTMLElement>) {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    if ((event.target as HTMLElement).closest("button, a, nav")) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    pointerStateRef.current = {
      active: true,
      pointerId: event.pointerId,
      lastX: event.clientX,
      lastY: event.clientY,
      vx: 0,
      vy: 0,
      lastTime: performance.now(),
    };
    onDragStart?.();
  }

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    const { innerWidth, innerHeight } = window;
    if (onMouseFollow && innerWidth > 0 && innerHeight > 0) {
      const nx = (event.clientX / innerWidth - 0.5) * 2;
      const ny = (event.clientY / innerHeight - 0.5) * 2;
      onMouseFollow(nx, ny);
    }

    const state = pointerStateRef.current;
    if (!state.active || state.pointerId !== event.pointerId) return;

    const now = performance.now();
    const dt = Math.max(8, now - state.lastTime);
    const dx = event.clientX - state.lastX;
    const dy = event.clientY - state.lastY;

    state.vx = (dx / dt) * 16;
    state.vy = (dy / dt) * 16;
    state.lastX = event.clientX;
    state.lastY = event.clientY;
    state.lastTime = now;

    onDragPan?.(dx, dy);
  }

  function handlePointerUp(event: PointerEvent<HTMLElement>) {
    const state = pointerStateRef.current;
    if (!state.active || state.pointerId !== event.pointerId) return;

    state.active = false;
    state.pointerId = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    onDragEnd?.(state.vx, state.vy);
  }

  function handlePointerLeave() {
    onMouseFollow?.(0, 0);
  }

  function handleWheel(event: WheelEvent<HTMLElement>) {
    if (onWheelPan) {
      onWheelPan(event.deltaX, event.deltaY);
      return;
    }

    if (Math.abs(event.deltaY) < 5) return;
    const now = Date.now();
    if (now - lastWheelAt.current < 650) return;

    lastWheelAt.current = now;
    onNavigate(event.deltaY > 0 ? 1 : -1);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    const direction =
      event.key === "ArrowDown" || event.key === "PageDown" || event.key === "ArrowRight"
        ? 1
        : event.key === "ArrowUp" || event.key === "PageUp" || event.key === "ArrowLeft"
          ? -1
          : null;

    if (direction === null) return;
    event.preventDefault();
    onNavigate(direction);
  }

  return (
    <main
      className={styles.splashScreen}
      aria-label="Portofolio Afterform"
      data-project-zoomed={isProjectZoomed}
      data-dragging={isDragging ? "true" : undefined}
      tabIndex={0}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      onWheel={handleWheel}
      onKeyDown={handleKeyDown}
    >
      <header className={styles.splashHeader}>
        <PortfolioMark />
        <nav className={styles.splashNavigation} aria-label="Navigasi portofolio">
          <span>Work</span>
          <span>About</span>
          <span>Contact</span>
        </nav>
        <span className={styles.languageLabel}>ENG / IDN</span>
      </header>
      <ProjectZoomControls
        activeProjectIndex={activeProjectIndex}
        onNavigate={onNavigate}
      />
      <footer className={styles.splashFooter}>Afterform Studio</footer>
    </main>
  );
}
