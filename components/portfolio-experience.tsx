"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type WheelEvent,
} from "react";
import { AmbientStars } from "./ambient-stars";
import type {
  CameraFrame,
  CameraSubscriber,
  PortfolioSection,
} from "./camera-types";
import { CustomCursor } from "./custom-cursor";
import { DecorativeShards } from "./decorative-shards";
import {
  portfolioProjects,
  type ProjectDirection,
} from "./portfolio-projects";
import { faceFragmentCount } from "./geometric-face";
import { LoadingScreen } from "./loading-screen";
import { portfolioLogoAssetSources } from "./portfolio-mark";
import { SplashScreen } from "./splash-screen";
import styles from "./loading-screen.module.css";

type Stage = "loading" | "panic" | "exploding" | "mosaic";

const stageDuration: Record<Exclude<Stage, "mosaic">, number> = {
  loading: 3200,
  panic: 1050,
  exploding: 860,
};

export function PortfolioExperience() {
  const [stage, setStage] = useState<Stage>("loading");
  const [displayProgress, setDisplayProgress] = useState(0);
  const [activeShardIndex, setActiveShardIndex] = useState(0);
  const [isProjectZoomed, setIsProjectZoomed] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isHoveringProject, setIsHoveringProject] = useState(false);
  const [activeSection, setActiveSection] = useState<PortfolioSection>("work");
  const [visibleContent, setVisibleContent] = useState<"none" | "about" | "service">("none");

  const settledAssetCount = useRef(0);
  const loadingElapsed = useRef(false);
  const targetPanRef = useRef({ x: 0, y: 0 });
  const currentPanRef = useRef({ x: 0, y: 0 });
  const targetFollowRef = useRef({ nx: 0, ny: 0 });
  const currentFollowRef = useRef({ nx: 0, ny: 0 });
  const entryBlendRef = useRef(0);
  const entryStartRef = useRef<number | null>(null);
  const aboutBlendRef = useRef(0);
  const targetAboutRef = useRef(0);
  const serviceBlendRef = useRef(0);
  const targetServiceRef = useRef(0);
  const activeSectionRef = useRef<PortfolioSection>("work");
  const sectionTimerRef = useRef<number | null>(null);
  const cameraRafRef = useRef<number | null>(null);
  const rawAssetProgressRef = useRef(0);
  const subscribersRef = useRef(new Set<CameraSubscriber>());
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

  const activeProjectIndex = activeShardIndex % portfolioProjects.length;
  const progress = stage === "loading" ? Math.min(displayProgress, 100) : 100;

  useEffect(() => {
    let active = true;
    const settledAssets = new Set<number>();
    let loadedCount = 0;
    const images = portfolioLogoAssetSources.map(() => new window.Image());

    const settleAsset = (index: number, src: string, loaded: boolean) => {
      if (!active || settledAssets.has(index)) return;

      settledAssets.add(index);
      if (loaded) {
        loadedCount += 1;
        rawAssetProgressRef.current = Math.floor(
          (loadedCount / portfolioLogoAssetSources.length) * 100,
        );
      } else {
        console.error(`Failed to preload portfolio logo asset: ${src}`);
      }

      settledAssetCount.current = settledAssets.size;
      if (
        loadingElapsed.current &&
        settledAssetCount.current === portfolioLogoAssetSources.length
      ) {
        setStage("panic");
      }
    };

    images.forEach((image, index) => {
      const src = portfolioLogoAssetSources[index];
      image.onload = () => settleAsset(index, src, true);
      image.onerror = () => settleAsset(index, src, false);
      image.src = src;

      if (image.complete) {
        settleAsset(index, src, image.naturalWidth > 0);
      }
    });

    return () => {
      active = false;
      images.forEach((image) => {
        image.onload = null;
        image.onerror = null;
      });
    };
  }, []);

  // Smoothly interpolate loading progress over the loading duration
  useEffect(() => {
    if (stage !== "loading") return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reducedMotion) {
      const rafId = window.requestAnimationFrame(() => {
        setDisplayProgress(rawAssetProgressRef.current);
      });
      return () => window.cancelAnimationFrame(rafId);
    }

    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / stageDuration.loading);
      // Ease out cubic for a natural loading curve
      const eased = 1 - Math.pow(1 - t, 3);
      const timeTarget = Math.round(eased * 100);
      const assetCap =
        settledAssetCount.current === portfolioLogoAssetSources.length
          ? 100
          : Math.max(85, rawAssetProgressRef.current);

      setDisplayProgress(Math.min(timeTarget, assetCap));

      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [stage]);

  const emitCameraFrame = useCallback((frame: CameraFrame) => {
    subscribersRef.current.forEach((cb) => cb(frame));
  }, []);

  const startCameraLoop = useCallback(() => {
    if (cameraRafRef.current !== null) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (entryStartRef.current !== null && entryBlendRef.current < 1) {
        entryBlendRef.current = reducedMotion
          ? 1
          : Math.min(1, (now - entryStartRef.current) / 1850);
      }

      const tPan = targetPanRef.current;
      const cPan = currentPanRef.current;
      const tFol = targetFollowRef.current;
      const cFol = currentFollowRef.current;

      const panDx = tPan.x - cPan.x;
      const panDy = tPan.y - cPan.y;
      const folDx = tFol.nx - cFol.nx;
      const folDy = tFol.ny - cFol.ny;

      const panAlpha = 1 - Math.exp(-8.5 * dt);
      const folAlpha = 1 - Math.exp(-6.0 * dt);
      const sectionStep = dt / 0.92;

      if (reducedMotion) {
        cPan.x = tPan.x;
        cPan.y = tPan.y;
        cFol.nx = tFol.nx;
        cFol.ny = tFol.ny;
        aboutBlendRef.current = targetAboutRef.current;
        serviceBlendRef.current = targetServiceRef.current;
      } else {
        cPan.x += panDx * panAlpha;
        cPan.y += panDy * panAlpha;
        cFol.nx += folDx * folAlpha;
        cFol.ny += folDy * folAlpha;

        if (aboutBlendRef.current < targetAboutRef.current) {
          aboutBlendRef.current = Math.min(
            targetAboutRef.current,
            aboutBlendRef.current + sectionStep,
          );
        } else if (aboutBlendRef.current > targetAboutRef.current) {
          aboutBlendRef.current = Math.max(
            targetAboutRef.current,
            aboutBlendRef.current - sectionStep,
          );
        }

        if (serviceBlendRef.current < targetServiceRef.current) {
          serviceBlendRef.current = Math.min(
            targetServiceRef.current,
            serviceBlendRef.current + sectionStep,
          );
        } else if (serviceBlendRef.current > targetServiceRef.current) {
          serviceBlendRef.current = Math.max(
            targetServiceRef.current,
            serviceBlendRef.current - sectionStep,
          );
        }
      }

      if (
        activeSectionRef.current === "about" &&
        aboutBlendRef.current >= 0.96 &&
        serviceBlendRef.current <= 0.04
      ) {
        setVisibleContent((prev) => (prev === "about" ? prev : "about"));
      } else if (
        activeSectionRef.current === "service" &&
        serviceBlendRef.current >= 0.96 &&
        aboutBlendRef.current <= 0.04
      ) {
        setVisibleContent((prev) => (prev === "service" ? prev : "service"));
      }

      emitCameraFrame({
        panX: cPan.x,
        panY: cPan.y,
        tiltX: cFol.ny * -6,
        tiltY: cFol.nx * 7.5,
        followX: cFol.nx * -14,
        followY: cFol.ny * -10,
        entryBlend: entryBlendRef.current,
        aboutBlend: aboutBlendRef.current,
        serviceBlend: serviceBlendRef.current,
      });

      const isSettled =
        reducedMotion ||
        (entryBlendRef.current >= 1 &&
          Math.abs(aboutBlendRef.current - targetAboutRef.current) < 0.001 &&
          Math.abs(serviceBlendRef.current - targetServiceRef.current) < 0.001 &&
          Math.abs(panDx) < 0.08 &&
          Math.abs(panDy) < 0.08 &&
          Math.abs(folDx) < 0.001 &&
          Math.abs(folDy) < 0.001);

      if (isSettled) {
        cPan.x = tPan.x;
        cPan.y = tPan.y;
        cFol.nx = tFol.nx;
        cFol.ny = tFol.ny;
        aboutBlendRef.current = targetAboutRef.current;
        serviceBlendRef.current = targetServiceRef.current;
        emitCameraFrame({
          panX: cPan.x,
          panY: cPan.y,
          tiltX: cFol.ny * -6,
          tiltY: cFol.nx * 7.5,
          followX: cFol.nx * -14,
          followY: cFol.ny * -10,
          entryBlend: entryBlendRef.current,
          aboutBlend: aboutBlendRef.current,
          serviceBlend: serviceBlendRef.current,
        });
        cameraRafRef.current = null;
        return;
      }

      cameraRafRef.current = window.requestAnimationFrame(step);
    };

    cameraRafRef.current = window.requestAnimationFrame(step);
  }, [emitCameraFrame]);

  const subscribeCamera = useCallback(
    (cb: CameraSubscriber) => {
      subscribersRef.current.add(cb);
      cb({
        panX: currentPanRef.current.x,
        panY: currentPanRef.current.y,
        tiltX: currentFollowRef.current.ny * -6,
        tiltY: currentFollowRef.current.nx * 7.5,
        followX: currentFollowRef.current.nx * -14,
        followY: currentFollowRef.current.ny * -10,
        entryBlend: entryBlendRef.current,
        aboutBlend: aboutBlendRef.current,
        serviceBlend: serviceBlendRef.current,
      });
      return () => {
        subscribersRef.current.delete(cb);
      };
    },
    [],
  );

  useEffect(() => {
    if (stage === "loading") {
      const timer = window.setTimeout(
        () => {
          loadingElapsed.current = true;
          if (settledAssetCount.current === portfolioLogoAssetSources.length) {
            setDisplayProgress(100);
            setStage("panic");
          }
        },
        stageDuration.loading,
      );
      return () => window.clearTimeout(timer);
    }

    if (stage === "mosaic") {
      entryBlendRef.current = 0;
      entryStartRef.current = performance.now();
      startCameraLoop();
      return;
    }

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const timer = window.setTimeout(
      () => {
        setStage(stage === "panic" ? "exploding" : "mosaic");
      },
      reducedMotion ? 0 : stageDuration[stage],
    );

    return () => window.clearTimeout(timer);
  }, [stage, startCameraLoop]);

  useEffect(() => {
    return () => {
      if (cameraRafRef.current !== null) {
        window.cancelAnimationFrame(cameraRafRef.current);
      }
      if (sectionTimerRef.current !== null) {
        window.clearTimeout(sectionTimerRef.current);
      }
    };
  }, []);

  const handleSelectSection = (nextSection: PortfolioSection) => {
    if (nextSection === activeSectionRef.current) return;

    const prevSection = activeSectionRef.current;
    activeSectionRef.current = nextSection;
    setActiveSection(nextSection);
    setVisibleContent("none");
    setIsHoveringProject(false);

    if (sectionTimerRef.current !== null) {
      window.clearTimeout(sectionTimerRef.current);
      sectionTimerRef.current = null;
    }

    const fadeOutDelay = prevSection === "work" ? 0 : 280;
    const triggerTransition = () => {
      targetAboutRef.current = nextSection === "about" ? 1 : 0;
      targetServiceRef.current = nextSection === "service" ? 1 : 0;
      startCameraLoop();
    };

    if (fadeOutDelay === 0) {
      triggerTransition();
    } else {
      sectionTimerRef.current = window.setTimeout(triggerTransition, fadeOutDelay);
    }
  };

  const navigateProject = (direction: ProjectDirection) => {
    const nextIndex =
      (activeShardIndex + direction + faceFragmentCount) % faceFragmentCount;
    setActiveShardIndex(nextIndex);
    setIsProjectZoomed(true);
    targetPanRef.current.x += direction * -220;
    targetPanRef.current.y += direction * -120;
    startCameraLoop();
  };

  const handleDragPan = (dx: number, dy: number) => {
    // Convert screen pixels to SVG viewBox units smoothly
    const scale = 398 / Math.max(320, window.innerHeight);
    targetPanRef.current.x += dx * scale * 1.15;
    targetPanRef.current.y += dy * scale * 1.15;
    startCameraLoop();
  };

  const handleDragEnd = (vx: number, vy: number) => {
    setIsDragging(false);
    const scale = 398 / Math.max(320, window.innerHeight);
    // Add natural coasting momentum when releasing drag
    targetPanRef.current.x += Math.max(-320, Math.min(320, vx * scale * 12));
    targetPanRef.current.y += Math.max(-320, Math.min(320, vy * scale * 12));
    startCameraLoop();
  };

  const handleMouseFollow = (nx: number, ny: number) => {
    targetFollowRef.current.nx = Math.max(-1, Math.min(1, nx));
    targetFollowRef.current.ny = Math.max(-1, Math.min(1, ny));
    startCameraLoop();
  };

  const handleWheelPan = (dx: number, dy: number) => {
    targetPanRef.current.x -= dx * 0.45;
    targetPanRef.current.y -= dy * 0.45;
    startCameraLoop();
  };

  const handleStagePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (stage !== "mosaic" || activeSectionRef.current !== "work") return;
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
    setIsDragging(true);
  };

  const handleStagePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (stage !== "mosaic") return;
    const { innerWidth, innerHeight } = window;
    if (innerWidth > 0 && innerHeight > 0) {
      const nx = (event.clientX / innerWidth - 0.5) * 2;
      const ny = (event.clientY / innerHeight - 0.5) * 2;
      handleMouseFollow(nx, ny);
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

    handleDragPan(dx, dy);
  };

  const handleStagePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const state = pointerStateRef.current;
    if (!state.active || state.pointerId !== event.pointerId) return;

    state.active = false;
    state.pointerId = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    handleDragEnd(state.vx, state.vy);
  };

  const handleStagePointerLeave = () => {
    if (stage !== "mosaic") return;
    handleMouseFollow(0, 0);
  };

  const handleStageWheel = (event: WheelEvent<HTMLDivElement>) => {
    if (stage !== "mosaic" || activeSectionRef.current !== "work") return;
    handleWheelPan(event.deltaX, event.deltaY);
  };

  return (
    <div
      className={styles.experienceStage}
      data-stage={stage}
      data-dragging={isDragging ? "true" : undefined}
      onDragStart={(event) => event.preventDefault()}
      onPointerDown={handleStagePointerDown}
      onPointerMove={handleStagePointerMove}
      onPointerUp={handleStagePointerUp}
      onPointerCancel={handleStagePointerUp}
      onPointerLeave={handleStagePointerLeave}
      onWheel={handleStageWheel}
    >
      <AmbientStars
        subscribeCamera={subscribeCamera}
        showFallingStars={stage === "mosaic"}
      />
      <DecorativeShards stage={stage} subscribeCamera={subscribeCamera} />
      <LoadingScreen
        stage={stage}
        progress={progress}
        activeShardIndex={activeShardIndex}
        isProjectZoomed={isProjectZoomed}
        subscribeCamera={subscribeCamera}
        onProjectHover={setIsHoveringProject}
      />
      {stage === "mosaic" && <div className={styles.viewportEdgeFade} aria-hidden="true" />}
      {stage === "mosaic" && (
        <SplashScreen
          activeProjectIndex={activeProjectIndex}
          isProjectZoomed={isProjectZoomed}
          isDragging={isDragging}
          activeSection={activeSection}
          visibleContent={visibleContent}
          subscribeCamera={subscribeCamera}
          onSelectSection={handleSelectSection}
          onNavigate={navigateProject}
        />
      )}
      <CustomCursor
        active={stage === "mosaic"}
        isDragging={isDragging}
        isHoveringProject={isHoveringProject}
      />
    </div>
  );
}
