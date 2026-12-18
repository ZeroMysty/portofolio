"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import type { CameraSubscriber } from "./camera-types";
import styles from "./loading-screen.module.css";

const viewBoxCenterX = 217;
const viewBoxCenterY = 199;

const shardStroke = {
  stroke: "var(--face-stroke)",
  strokeLinejoin: "round" as const,
  strokeWidth: 1.5,
};

// Local-centered polygon shapes (around 0,0) arranged symmetrically on left & right edges
const decorativeRingShards = [
  { d: "M-24 -14 L22 -22 L14 20 L-18 12 Z", fill: "var(--face-facet-02)", angle: 0.28, rx: 255, ry: 150, depthOffset: 0.2, scale: 0.85, variant: "driftA" },
  { d: "M-22 -16 L24 -8 L12 22 L-20 14 Z", fill: "var(--face-facet-09)", angle: Math.PI - 0.28, rx: 255, ry: 150, depthOffset: 0.5, scale: 0.85, variant: "driftB" },
  { d: "M-18 -20 L22 0 L-12 22 Z", fill: "var(--face-facet-10)", angle: -0.45, rx: 270, ry: 165, depthOffset: 1.0, scale: 0.72, variant: "driftC" },
  { d: "M-20 -12 L24 -18 L18 18 L-14 20 Z", fill: "var(--face-facet-14)", angle: Math.PI + 0.45, rx: 270, ry: 165, depthOffset: 1.3, scale: 0.72, variant: "driftA" },
  { d: "M-28 -10 L18 -22 L28 12 L-16 22 Z", fill: "var(--face-facet-15)", angle: 1.05, rx: 245, ry: 175, depthOffset: 1.7, scale: 0.78, variant: "driftB" },
  { d: "M-20 -22 L26 -10 L14 24 L-24 10 Z", fill: "var(--face-facet-16)", angle: Math.PI - 1.05, rx: 245, ry: 175, depthOffset: 2.0, scale: 0.78, variant: "driftC" },
  { d: "M-22 -14 L24 -14 L10 22 L-20 14 Z", fill: "var(--face-facet-08)", angle: -1.08, rx: 250, ry: 178, depthOffset: 2.4, scale: 0.76, variant: "driftA" },
  { d: "M-16 -24 L24 -6 L12 24 L-24 12 Z", fill: "var(--face-facet-11)", angle: Math.PI + 1.08, rx: 250, ry: 178, depthOffset: 2.7, scale: 0.76, variant: "driftB" },
  { d: "M-26 -16 L24 -20 L18 22 L-22 14 Z", fill: "var(--face-facet-13)", angle: 0.08, rx: 355, ry: 160, depthOffset: 0.8, scale: 0.92, variant: "driftC" },
  { d: "M-24 -20 L26 -12 L20 20 L-18 18 Z", fill: "var(--face-facet-04)", angle: Math.PI - 0.08, rx: 355, ry: 160, depthOffset: 1.4, scale: 0.92, variant: "driftA" },
  { d: "M-16 -18 L20 -4 L-8 20 Z", fill: "var(--face-facet-07)", angle: -0.32, rx: 385, ry: 190, depthOffset: 2.2, scale: 0.65, variant: "driftB" },
  { d: "M-18 -14 L22 -18 L12 18 L-20 10 Z", fill: "var(--face-facet-12)", angle: Math.PI + 0.32, rx: 385, ry: 190, depthOffset: 2.9, scale: 0.65, variant: "driftC" },
  { d: "M-9 -6 L10 -8 L4 10 Z", fill: "var(--face-facet-14)", angle: 0.68, rx: 315, ry: 135, depthOffset: 0.4, scale: 0.7, variant: "pulse" },
  { d: "M-8 -8 L10 -4 L-2 10 Z", fill: "var(--face-facet-09)", angle: Math.PI - 0.68, rx: 315, ry: 135, depthOffset: 1.5, scale: 0.7, variant: "pulse" },
  { d: "M-10 -5 L8 -9 L6 9 Z", fill: "var(--face-facet-10)", angle: -0.72, rx: 325, ry: 145, depthOffset: 1.9, scale: 0.68, variant: "pulse" },
  { d: "M-7 -9 L9 -3 L-4 9 Z", fill: "var(--face-facet-15)", angle: Math.PI + 0.72, rx: 325, ry: 145, depthOffset: 2.6, scale: 0.68, variant: "pulse" },
] as const;

const tileWidth = 800;
const tileHeight = 540;

function wrapOffset(value: number, size: number) {
  const half = size / 2;
  return (((value + half) % size) + size) % size - half;
}

export function DecorativeShards({
  stage,
  subscribeCamera,
}: {
  stage: "loading" | "panic" | "exploding" | "mosaic";
  subscribeCamera?: (cb: CameraSubscriber) => () => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const shardRefs = useRef<Array<SVGGElement | null>>([]);

  useEffect(() => {
    if (!subscribeCamera) return;
    return subscribeCamera((frame) => {
      if (svgRef.current) {
        svgRef.current.style.transform = `translate(-50%, -50%) perspective(1100px) rotateX(${(frame.tiltX * 0.65).toFixed(2)}deg) rotateY(${(frame.tiltY * 0.65).toFixed(2)}deg)`;
      }

      const service = frame.serviceBlend;
      const serviceEased =
        service < 0.5
          ? 4 * service * service * service
          : 1 - Math.pow(-2 * service + 2, 3) / 2;

      for (let i = 0; i < decorativeRingShards.length; i += 1) {
        const el = shardRefs.current[i];
        if (!el) continue;
        const shard = decorativeRingShards[i];
        const baseOffsetX = Math.cos(shard.angle) * shard.rx;
        const baseOffsetY = Math.sin(shard.angle) * shard.ry;
        const wrappedX = wrapOffset(baseOffsetX + frame.panX * 0.55, tileWidth);
        const wrappedY = wrapOffset(baseOffsetY + frame.panY * 0.55, tileHeight);
        const edgeFadeX = Math.max(
          0,
          1 - Math.max(0, Math.abs(wrappedX) / (tileWidth / 2) - 0.78) / 0.22,
        );
        const edgeFadeY = Math.max(
          0,
          1 - Math.max(0, Math.abs(wrappedY) / (tileHeight / 2) - 0.56) / 0.44,
        );
        const pushOut = 1 + serviceEased * 0.35;
        const tx = viewBoxCenterX + wrappedX * pushOut;
        const ty = viewBoxCenterY + wrappedY * pushOut;
        const scale = shard.scale * 0.34;
        const opacity =
          0.52 * edgeFadeX * edgeFadeY * frame.entryBlend * (1 - serviceEased * 0.45);
        const turn = (i % 2 === 0 ? 1 : -1) * (shard.depthOffset * 16);

        el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${turn.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
        el.style.opacity = opacity.toFixed(3);
      }
    });
  }, [subscribeCamera]);

  if (stage !== "exploding" && stage !== "mosaic") return null;

  return (
    <svg
      ref={svgRef}
      className={styles.decorativeBackground}
      data-stage={stage}
      viewBox="0 0 434 398"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      {decorativeRingShards.map((shard, index) => {
        const baseOffsetX = Math.cos(shard.angle) * shard.rx;
        const baseOffsetY = Math.sin(shard.angle) * shard.ry;
        const wrappedX = wrapOffset(baseOffsetX, tileWidth);
        const wrappedY = wrapOffset(baseOffsetY, tileHeight);
        const tx = viewBoxCenterX + wrappedX;
        const ty = viewBoxCenterY + wrappedY;
        const scale = shard.scale * 0.34;
        const turn = (index % 2 === 0 ? 1 : -1) * (shard.depthOffset * 16);
        const variantClass =
          shard.variant === "driftA"
            ? styles.decorDriftA
            : shard.variant === "driftB"
              ? styles.decorDriftB
              : shard.variant === "driftC"
                ? styles.decorDriftC
                : styles.decorPulse;

        const style: CSSProperties = {
          animationDelay: `${(index % 6) * -0.9}s`,
        };

        return (
          <g
            key={index}
            ref={(el) => {
              shardRefs.current[index] = el;
            }}
            style={{
              transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${turn.toFixed(1)}deg) scale(${scale.toFixed(3)})`,
              opacity: 0,
            }}
          >
            <path
              className={variantClass}
              style={style}
              d={shard.d}
              fill={shard.fill}
              vectorEffect="non-scaling-stroke"
              {...shardStroke}
            />
          </g>
        );
      })}
    </svg>
  );
}
