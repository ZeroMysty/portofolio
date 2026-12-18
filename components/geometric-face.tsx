import { useEffect, useRef, type CSSProperties } from "react";
import type { CameraSubscriber } from "./camera-types";
import styles from "./loading-screen.module.css";
import {
  getProjectForShard,
  portfolioProjects,
} from "./portfolio-projects";

export type CameraFollowState = {
  panX: number;
  panY: number;
  tiltX: number;
  tiltY: number;
  followX: number;
  followY: number;
};

type FaceStage = "loading" | "panic" | "exploding";

type FragmentStyle = CSSProperties & {
  "--fragment-x": string;
  "--fragment-y": string;
  "--fragment-scale-x": string;
  "--fragment-scale-y": string;
  "--fragment-turn": string;
  "--fragment-delay": string;
  "--tunnel-opacity"?: string;
  "--tunnel-transform"?: string;
};

type CameraStyle = CSSProperties & {
  "--camera-x": string;
  "--camera-y": string;
  "--camera-z": string;
  "--camera-scale": string;
  "--mesh-opacity": string;
  "--tilt-x": string;
  "--tilt-y": string;
  "--follow-x": string;
  "--follow-y": string;
};

type FaceFragment = {
  d: string;
  fill: string;
  cx: number;
  cy: number;
  x: number;
  y: number;
  scale: number;
  scaleX?: number;
  scaleY?: number;
  turn: number;
};

const facePath = {
  stroke: {
    stroke: "var(--face-stroke)",
    strokeLinejoin: "round" as const,
    strokeWidth: 3,
  },
};

function getPathBounds(d: string) {
  const tokens = d.match(/[MLHVZ]|-?\d+(?:\.\d+)?/g) ?? [];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let cmd = "M";
  let curX = 0;
  let curY = 0;
  let i = 0;

  while (i < tokens.length) {
    const token = tokens[i];
    if (/^[MLHVZ]$/.test(token)) {
      cmd = token;
      i += 1;
      continue;
    }

    if (cmd === "M" || cmd === "L") {
      curX = Number(token);
      curY = Number(tokens[i + 1]);
      i += 2;
    } else if (cmd === "H") {
      curX = Number(token);
      i += 1;
    } else if (cmd === "V") {
      curY = Number(token);
      i += 1;
    } else {
      i += 1;
    }

    if (curX < minX) minX = curX;
    if (curX > maxX) maxX = curX;
    if (curY < minY) minY = curY;
    if (curY > maxY) maxY = curY;
  }

  return {
    x: minX,
    y: minY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  };
}

const faceFragments: FaceFragment[] = [
  { d: "M220 21L323 54L301 133L220 94V21Z", fill: "var(--face-facet-01)", cx: 271.5, cy: 77, x: -196.5, y: 34, scale: 1, scaleX: 1.78, scaleY: 0.77, turn: 0 },
  { d: "M323 54L376 145L301 133L323 54Z", fill: "var(--face-facet-02)", cx: 338.5, cy: 99.5, x: -96.5, y: 18.5, scaleX: 1.1, scaleY: 0.73, turn: -18, scale: 1 },
  { d: "M376 145L357 245L302 209L301 133L376 145Z", fill: "var(--face-facet-03)", cx: 338.5, cy: 189, x: 330, y: -149, scale: 0.9, turn: -28 },
  { d: "M357 245L279 347L246 258L302 209L357 245Z", fill: "var(--face-facet-04)", cx: 301.5, cy: 278, x: 313.5, y: 210, scale: 1, turn: 16 },
  { d: "M279 347L187 371L210 308L246 258L279 347Z", fill: "var(--face-facet-05)", cx: 233, cy: 314.5, x: -102.5, y: -114.5, scaleX: 0.45, scaleY: 0.346, turn: 20, scale: 0.6 },
  { d: "M187 371L93 314L175 251L210 308L187 371Z", fill: "var(--face-facet-06)", cx: 151.5, cy: 311, x: 28.5, y: -81.3, scaleX: 0.145, scaleY: 0.136, turn: 30, scale: 0.4 },
  { d: "M93 314L54 218L127 197L175 251L93 314Z", fill: "var(--face-facet-07)", cx: 114.5, cy: 255.5, x: -110.2, y: -24.3, scaleX: 0.864, scaleY: 0.598, turn: -20, scale: 0.9 },
  { d: "M54 218L69 122L141 127L127 197L54 218Z", fill: "var(--face-facet-08)", cx: 97.5, cy: 170, x: -278.9, y: -229.7, scale: 0.9, turn: -14 },
  { d: "M69 122L124 65L220 21V94L141 127L69 122Z", fill: "var(--face-facet-09)", cx: 144.5, cy: 74, x: 213.9, y: 161.4, scale: 1.51, scaleX: 1.525, scaleY: 1.506, turn: 25 },
  { d: "M220 94L301 133L217 159L220 94Z", fill: "var(--face-facet-10)", cx: 259, cy: 126.5, x: -55.5, y: 69, scale: 0.24, turn: -18 },
  { d: "M301 133L302 209L246 258L217 159L301 133Z", fill: "var(--face-facet-11)", cx: 259.5, cy: 195.5, x: 363.5, y: 122.9, scale: 1.05, turn: 22 },
  { d: "M246 258L210 308L175 251L217 159L246 258Z", fill: "var(--face-facet-12)", cx: 210.5, cy: 233.5, x: -398.5, y: -14.6, scale: 1.1, turn: -24 },
  { d: "M175 251L127 197L141 127L217 159L175 251Z", fill: "var(--face-facet-13)", cx: 172, cy: 189, x: -207.8, y: 300, scale: 1.15, turn: 28 },
  { d: "M217 159L141 127L220 94L217 159Z", fill: "var(--face-facet-14)", cx: 180.5, cy: 126.5, x: -64.5, y: 126, scale: 0.56, scaleY: 0.58, turn: -18 },
  { d: "M124 65L220 21L69 122L124 65Z", fill: "var(--face-facet-15)", cx: 144.5, cy: 71.5, x: 271.5, y: -131.2, scale: 0.8, turn: 18 },
  { d: "M246 258L279 347L210 308L246 258Z", fill: "var(--face-facet-16)", cx: 244.5, cy: 302.5, x: -57, y: 0.3, scaleX: 0.805, scaleY: 0.744, turn: 25, scale: 0.75 },
  { d: "M93 314L187 371L175 251L93 314Z", fill: "var(--face-facet-17)", cx: 140, cy: 311, x: -337, y: 67, scale: 1.15, turn: -25 },
];

export const faceFragmentCount = faceFragments.length;
const cameraScale = 1.45;
const viewBoxCenterX = 217;
const viewBoxCenterY = 199;
// 20 interlocking faceted polygons forming a wide, organic abstract silhouette (x: -48..482, y: 58..340)
const aboutBoxFacets = [
  // Row 1 (y: 58..132, 5 facets)
  { d: "M-24 76L88 58L80 128L-46 136Z", fill: "#0c1426", cx: 24, cy: 100 },
  { d: "M88 58L206 70L196 132L80 128Z", fill: "#101b33", cx: 142, cy: 97 },
  { d: "M206 70L326 60L316 130L196 132Z", fill: "#0e172c", cx: 261, cy: 98 },
  { d: "M326 60L448 78L436 134L316 130Z", fill: "#121f3a", cx: 382, cy: 100 },
  { d: "M448 78L482 128L436 134Z", fill: "#0d162a", cx: 455, cy: 113 },
  // Row 2 (y: 128..202, 5 facets)
  { d: "M-46 136L80 128L88 198L-52 202Z", fill: "#0f1930", cx: 18, cy: 166 },
  { d: "M80 128L196 132L192 200L88 198Z", fill: "#0b1324", cx: 139, cy: 164 },
  { d: "M196 132L316 130L322 199L192 200Z", fill: "#111c36", cx: 256, cy: 165 },
  { d: "M316 130L436 134L428 201L322 199Z", fill: "#0d162a", cx: 376, cy: 166 },
  { d: "M436 134L482 128L486 198L428 201Z", fill: "#101b33", cx: 458, cy: 165 },
  // Row 3 (y: 198..272, 5 facets)
  { d: "M-52 202L88 198L78 268L-26 280Z", fill: "#0c1528", cx: 22, cy: 237 },
  { d: "M88 198L192 200L202 270L78 268Z", fill: "#121e38", cx: 140, cy: 234 },
  { d: "M192 200L322 199L312 269L202 270Z", fill: "#0c1426", cx: 257, cy: 235 },
  { d: "M322 199L428 201L418 268L312 269Z", fill: "#101b33", cx: 370, cy: 234 },
  { d: "M428 201L486 198L466 270L418 268Z", fill: "#0e172c", cx: 450, cy: 234 },
  // Row 4 (y: 268..340, 5 facets)
  { d: "M-26 280L78 268L68 334L8 322Z", fill: "#101a32", cx: 32, cy: 301 },
  { d: "M78 268L202 270L192 332L68 334Z", fill: "#0d162a", cx: 135, cy: 301 },
  { d: "M202 270L312 269L322 340L192 332Z", fill: "#0f1930", cx: 257, cy: 303 },
  { d: "M312 269L418 268L408 330L322 340Z", fill: "#0b1324", cx: 365, cy: 302 },
  { d: "M418 268L466 270L440 322L408 330Z", fill: "#111c36", cx: 433, cy: 298 },
];

// 20 interlocking faceted polygons split into 3 organic abstract Service panels:
// Left (Starter: x -75..95), Center (UMKM: x 132..302), Right (Bisnis: x 339..509), y: 24..374
const serviceBoxFacets = [
  // Left Panel — Starter (7 facets)
  { d: "M-66 34L12 24L8 112L-75 118Z", fill: "#0c1426", cx: -30, cy: 72 },
  { d: "M12 24L92 36L88 114L8 112Z", fill: "#101b33", cx: 50, cy: 72 },
  { d: "M-75 118L8 112L14 202L-72 206Z", fill: "#0f1930", cx: -31, cy: 160 },
  { d: "M8 112L88 114L95 204L14 202Z", fill: "#0b1324", cx: 51, cy: 160 },
  { d: "M-72 206L14 202L6 292L-68 296Z", fill: "#0c1528", cx: -30, cy: 249 },
  { d: "M14 202L95 204L90 294L6 292Z", fill: "#121e38", cx: 51, cy: 248 },
  { d: "M-68 296L90 294L82 370L-56 364Z", fill: "#101a32", cx: 12, cy: 331 },
  // Center Panel — UMKM (6 facets)
  { d: "M136 34L218 24L214 114L132 118Z", fill: "#0e172c", cx: 175, cy: 72 },
  { d: "M218 24L298 36L302 116L214 114Z", fill: "#121f3a", cx: 258, cy: 72 },
  { d: "M132 118L214 114L220 226L134 230Z", fill: "#111c36", cx: 175, cy: 172 },
  { d: "M214 114L302 116L298 228L220 226Z", fill: "#0d162a", cx: 258, cy: 171 },
  { d: "M134 230L220 226L216 374L142 364Z", fill: "#0c1426", cx: 178, cy: 298 },
  { d: "M220 226L298 228L290 366L216 374Z", fill: "#101b33", cx: 256, cy: 298 },
  // Right Panel — Bisnis (7 facets)
  { d: "M342 36L424 24L420 112L339 116Z", fill: "#0c1426", cx: 381, cy: 72 },
  { d: "M424 24L502 38L509 118L420 112Z", fill: "#101b33", cx: 464, cy: 73 },
  { d: "M339 116L420 112L426 204L342 206Z", fill: "#0f1930", cx: 382, cy: 160 },
  { d: "M420 112L509 118L506 206L426 204Z", fill: "#0b1324", cx: 465, cy: 160 },
  { d: "M342 206L426 204L418 292L344 294Z", fill: "#0c1528", cx: 382, cy: 249 },
  { d: "M426 204L506 206L500 296L418 292Z", fill: "#121e38", cx: 462, cy: 249 },
  { d: "M344 294L500 296L488 366L354 372Z", fill: "#111c36", cx: 422, cy: 332 },
];

const tileWidth = 800;
const tileHeight = 540;

// 20 evenly-spaced faceted crystal vectors across an 800x540 repeating tile (minimal gaps, zero empty holes)
const projectPhotoVectors = [
  // Row 1 (y ~ -202)
  { d: "M-64 -46 L56 -52 L70 34 L-48 50 L-70 6 Z", wx: -320, wy: -202, turn: -3, scale: 1.0 },
  { d: "M-60 -50 L62 -42 L56 46 L-54 42 L-68 -8 Z", wx: -160, wy: -210, turn: 2, scale: 0.98 },
  { d: "M-58 -48 L66 -50 L58 44 L-62 38 Z", wx: 0, wy: -198, turn: -2, scale: 1.02 },
  { d: "M-66 -40 L54 -54 L68 30 L-44 48 L-64 10 Z", wx: 160, wy: -208, turn: 4, scale: 0.98 },
  { d: "M-60 -48 L62 -38 L52 46 L-62 36 Z", wx: 320, wy: -200, turn: -3, scale: 1.0 },

  // Row 2 (y ~ -68, staggered horizontally)
  { d: "M-62 -44 L58 -50 L66 38 L-50 48 L-68 2 Z", wx: -260, wy: -70, turn: 3, scale: 1.0 },
  { d: "M-66 -46 L58 -50 L70 36 L-46 52 L-66 8 Z", wx: -100, wy: -62, turn: -2, scale: 1.02 },
  { d: "M-60 -48 L64 -40 L56 48 L-58 42 L-66 -6 Z", wx: 60, wy: -72, turn: 3, scale: 1.0 },
  { d: "M-58 -50 L62 -44 L60 42 L-60 46 Z", wx: 220, wy: -64, turn: -3, scale: 1.0 },
  { d: "M-64 -42 L60 -50 L68 38 L-50 50 L-70 4 Z", wx: 380, wy: -74, turn: 2, scale: 0.98 },

  // Row 3 (y ~ 68)
  { d: "M-60 -50 L64 -42 L58 46 L-56 44 L-66 -4 Z", wx: -320, wy: 68, turn: -2, scale: 1.02 },
  { d: "M-64 -46 L58 -50 L68 36 L-48 52 L-64 8 Z", wx: -160, wy: 60, turn: 3, scale: 1.02 },
  { d: "M-58 -48 L66 -44 L58 46 L-60 40 Z", wx: 0, wy: 70, turn: -3, scale: 1.0 },
  { d: "M-64 -46 L56 -50 L66 38 L-52 48 L-68 2 Z", wx: 160, wy: 62, turn: 2, scale: 1.0 },
  { d: "M-60 -48 L62 -44 L56 46 L-58 40 L-66 -6 Z", wx: 320, wy: 72, turn: -2, scale: 0.99 },

  // Row 4 (y ~ 202, staggered horizontally)
  { d: "M-66 -42 L56 -52 L68 34 L-46 50 L-66 8 Z", wx: -260, wy: 200, turn: 3, scale: 1.0 },
  { d: "M-60 -50 L64 -40 L58 46 L-58 42 Z", wx: -100, wy: 208, turn: -3, scale: 1.0 },
  { d: "M-62 -46 L60 -50 L68 36 L-50 50 L-68 4 Z", wx: 60, wy: 198, turn: 2, scale: 1.0 },
  { d: "M-58 -48 L64 -44 L56 48 L-60 42 L-66 -4 Z", wx: 220, wy: 206, turn: -2, scale: 1.02 },
  { d: "M-64 -44 L58 -50 L66 38 L-48 48 L-68 6 Z", wx: 380, wy: 196, turn: 4, scale: 0.98 },
];

function wrapCoord(value: number, size: number) {
  const half = size / 2;
  return (((value + half) % size) + size) % size - half;
}

function getEdgeFade(wrapped: number, size: number, threshold = 0.8) {
  const ratio = Math.abs(wrapped) / (size / 2);
  if (ratio <= threshold) return 1;
  return Math.max(0, 1 - (ratio - threshold) / (1 - threshold));
}

function lerp(start: number, end: number, t: number) {
  return start + (end - start) * t;
}

function getPanShardPose(index: number, panX: number, panY: number) {
  const vector = projectPhotoVectors[index % projectPhotoVectors.length];
  const wrappedX = wrapCoord(vector.wx + panX, tileWidth);
  const wrappedY = wrapCoord(vector.wy + panY, tileHeight);
  const opacity =
    0.94 *
    getEdgeFade(wrappedX, tileWidth, 0.78) *
    getEdgeFade(wrappedY, tileHeight, 0.56);

  return {
    x: viewBoxCenterX + wrappedX,
    y: viewBoxCenterY + wrappedY,
    scaleX: vector.scale,
    scaleY: vector.scale,
    turn: vector.turn,
    opacity,
  };
}

function getCameraStyle(
  fragment: (typeof faceFragments)[number],
  isProjectZoomed: boolean,
  isInteractivePan: boolean,
): CameraStyle {
  if (isInteractivePan || !isProjectZoomed) {
    return {
      "--camera-x": "0px",
      "--camera-y": "0px",
      "--camera-z": "0px",
      "--camera-scale": "1",
      "--mesh-opacity": "1",
      "--tilt-x": "0deg",
      "--tilt-y": "0deg",
      "--follow-x": "0px",
      "--follow-y": "0px",
    };
  }

  const focusX = fragment.cx + fragment.x - viewBoxCenterX;
  const focusY = fragment.cy + fragment.y - viewBoxCenterY;

  return {
    "--camera-x": `${-focusX * cameraScale}px`,
    "--camera-y": `${-focusY * cameraScale}px`,
    "--camera-z": "320px",
    "--camera-scale": String(cameraScale),
    "--mesh-opacity": "1",
    "--tilt-x": "0deg",
    "--tilt-y": "0deg",
    "--follow-x": "0px",
    "--follow-y": "0px",
  };
}

function getFragmentStyle(
  fragment: (typeof faceFragments)[number],
  index: number,
  isInteractivePan: boolean,
): FragmentStyle {
  if (isInteractivePan) {
    const pose = getPanShardPose(index, 0, 0);
    return {
      "--fragment-x": `${pose.x.toFixed(2)}px`,
      "--fragment-y": `${pose.y.toFixed(2)}px`,
      "--fragment-scale-x": pose.scaleX.toFixed(4),
      "--fragment-scale-y": pose.scaleY.toFixed(4),
      "--fragment-turn": `${pose.turn.toFixed(2)}deg`,
      "--fragment-delay": `${index * 24}ms`,
      "--tunnel-opacity": "0",
      "--tunnel-transform": `translate3d(${pose.x.toFixed(2)}px, ${pose.y.toFixed(2)}px, 0) rotate(${pose.turn.toFixed(2)}deg) scale(${pose.scaleX.toFixed(4)}, ${pose.scaleY.toFixed(4)})`,
    };
  }

  return {
    "--fragment-x": `${fragment.x}px`,
    "--fragment-y": `${fragment.y}px`,
    "--fragment-scale-x": String(fragment.scaleX ?? fragment.scale),
    "--fragment-scale-y": String(fragment.scaleY ?? fragment.scale),
    "--fragment-turn": `${fragment.turn}deg`,
    "--fragment-delay": `${index * 24}ms`,
  };
}

export function GeometricFace({
  stage,
  activeShardIndex = 0,
  isProjectZoomed = false,
  subscribeCamera,
  onProjectHover,
}: {
  stage: FaceStage | "mosaic";
  activeShardIndex?: number;
  isProjectZoomed?: boolean;
  subscribeCamera?: (cb: CameraSubscriber) => () => void;
  onProjectHover?: (hovering: boolean) => void;
}) {
  const activeFragment = faceFragments[activeShardIndex];
  const isInteractivePan = stage === "mosaic" && Boolean(subscribeCamera);
  const shardCount = isInteractivePan
    ? projectPhotoVectors.length
    : faceFragments.length;

  const faceMeshRef = useRef<SVGGElement>(null);
  const photoGroupRefs = useRef<Array<SVGGElement | null>>([]);
  const morphFaceRefs = useRef<Array<SVGPathElement | null>>([]);
  const aboutGroupRef = useRef<SVGGElement>(null);
  const serviceGroupRef = useRef<SVGGElement>(null);
  const aboutBoxRefs = useRef<Array<SVGPathElement | null>>([]);
  const serviceBoxRefs = useRef<Array<SVGPathElement | null>>([]);

  useEffect(() => {
    if (!isInteractivePan || !subscribeCamera) return;

    return subscribeCamera((frame) => {
      if (faceMeshRef.current) {
        faceMeshRef.current.style.transform = `translate3d(${frame.followX.toFixed(2)}px, ${frame.followY.toFixed(2)}px, 0) rotateX(${frame.tiltX.toFixed(2)}deg) rotateY(${frame.tiltY.toFixed(2)}deg)`;
      }

      const blend = frame.entryBlend;
      const eased =
        blend < 0.5
          ? 4 * blend * blend * blend
          : 1 - Math.pow(-2 * blend + 2, 3) / 2;

      const about = frame.aboutBlend;
      const aboutEased =
        about < 0.5
          ? 4 * about * about * about
          : 1 - Math.pow(-2 * about + 2, 3) / 2;

      const service = frame.serviceBlend;
      const serviceEased =
        service < 0.5
          ? 4 * service * service * service
          : 1 - Math.pow(-2 * service + 2, 3) / 2;

      const panelMerge = Math.max(aboutEased, serviceEased);

      if (aboutGroupRef.current) {
        aboutGroupRef.current.style.display = aboutEased > 0.001 ? "" : "none";
      }
      if (serviceGroupRef.current) {
        serviceGroupRef.current.style.display =
          serviceEased > 0.001 ? "" : "none";
      }

      for (let i = 0; i < projectPhotoVectors.length; i += 1) {
        const pose = getPanShardPose(i, frame.panX, frame.panY);
        const photoEl = photoGroupRefs.current[i];
        const morphEl = morphFaceRefs.current[i];
        const aboutEl = aboutBoxRefs.current[i];
        const serviceEl = serviceBoxRefs.current[i];

        if (panelMerge > 0.001) {
          // Determine target facet (About 1-panel vs Service 2-panel, or direct About <-> Service morph)
          const aboutFacet = aboutBoxFacets[i];
          const serviceFacet = serviceBoxFacets[i];

          if (aboutEased > 0.001 && serviceEased > 0.001) {
            // Direct smooth morph between About 1-panel and Service 2-panels
            const ratio = serviceEased / (aboutEased + serviceEased);
            if (morphEl) morphEl.style.display = "none";
            if (photoEl) photoEl.style.opacity = "0";
            if (aboutEl) {
              if (ratio >= 0.5) {
                aboutEl.style.display = "none";
              } else {
                const t = ratio * 2;
                const tx = lerp(0, serviceFacet.cx - aboutFacet.cx, t);
                const ty = lerp(0, serviceFacet.cy - aboutFacet.cy, t);
                const sx = Math.max(0.05, 1 - t * 0.85);
                aboutEl.style.display = "";
                aboutEl.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, 1)`;
                aboutEl.style.opacity = (0.94 * (1 - t)).toFixed(3);
              }
            }
            if (serviceEl) {
              if (ratio < 0.5) {
                serviceEl.style.display = "none";
              } else {
                const t = (ratio - 0.5) * 2;
                const tx = lerp(aboutFacet.cx - serviceFacet.cx, 0, t);
                const ty = lerp(aboutFacet.cy - serviceFacet.cy, 0, t);
                const sx = Math.max(0.05, lerp(0.15, 1, t));
                serviceEl.style.display = "";
                serviceEl.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, 1)`;
                serviceEl.style.opacity = (0.94 * t).toFixed(3);
              }
            }
            continue;
          }

          // Work <-> About or Work <-> Service
          const activeFacet = serviceEased > aboutEased ? serviceFacet : aboutFacet;
          const activeEl = serviceEased > aboutEased ? serviceEl : aboutEl;
          const inactiveEl = serviceEased > aboutEased ? aboutEl : serviceEl;
          if (inactiveEl) inactiveEl.style.display = "none";

          if (panelMerge < 0.5) {
            const flipOut = panelMerge * 2; // 0 -> 1
            if (morphEl) morphEl.style.display = "none";
            if (activeEl) activeEl.style.display = "none";
            if (photoEl) {
              const px = lerp(pose.x, activeFacet.cx, flipOut * 0.65);
              const py = lerp(pose.y, activeFacet.cy, flipOut * 0.65);
              const flipScaleX = Math.max(0.02, pose.scaleX * (1 - flipOut));
              photoEl.style.transform = `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0) rotate(${pose.turn.toFixed(2)}deg) scale(${flipScaleX.toFixed(4)}, ${pose.scaleY.toFixed(4)})`;
              photoEl.style.opacity = (pose.opacity * (1 - flipOut * 0.35)).toFixed(4);
            }
          } else {
            const mergeIn = (panelMerge - 0.5) * 2; // 0 -> 1
            if (morphEl) morphEl.style.display = "none";
            if (photoEl) {
              photoEl.style.opacity = "0";
            }
            if (activeEl) {
              const startX = lerp(pose.x, activeFacet.cx, 0.65) - activeFacet.cx;
              const startY = lerp(pose.y, activeFacet.cy, 0.65) - activeFacet.cy;
              const mx = lerp(startX, 0, mergeIn);
              const my = lerp(startY, 0, mergeIn);
              const msx = Math.max(0.04, lerp(0.04, 1, mergeIn));
              const msy = lerp(0.85, 1, mergeIn);
              const mturn = lerp(pose.turn, 0, mergeIn);
              activeEl.style.display = "";
              activeEl.style.transform = `translate3d(${mx.toFixed(2)}px, ${my.toFixed(2)}px, 0) rotate(${mturn.toFixed(2)}deg) scale(${msx.toFixed(4)}, ${msy.toFixed(4)})`;
              activeEl.style.opacity = lerp(0.68, 0.94, mergeIn).toFixed(3);
            }
          }
          continue;
        }

        if (aboutEl) {
          aboutEl.style.display = "none";
        }
        if (serviceEl) {
          serviceEl.style.display = "none";
        }

        if (i < faceFragments.length) {
          const frag = faceFragments[i];
          const startX = frag.cx + frag.x;
          const startY = frag.cy + frag.y;
          const baseSx = frag.scaleX ?? frag.scale;
          const baseSy = frag.scaleY ?? frag.scale;

          if (morphEl) {
            if (eased >= 0.995) {
              morphEl.style.display = "none";
            } else {
              morphEl.style.display = "";
              const mx = lerp(frag.x, pose.x - frag.cx, eased);
              const my = lerp(frag.y, pose.y - frag.cy, eased);
              const msx = lerp(baseSx, pose.scaleX * 0.75, eased);
              const msy = lerp(baseSy, pose.scaleY * 0.75, eased);
              const mturn = lerp(frag.turn, pose.turn, eased);
              morphEl.style.transform = `translate3d(${mx.toFixed(2)}px, ${my.toFixed(2)}px, 0) rotate(${mturn.toFixed(2)}deg) scale(${msx.toFixed(4)}, ${msy.toFixed(4)})`;
              morphEl.style.opacity = (0.68 * (1 - eased)).toFixed(3);
            }
          }

          if (photoEl) {
            const px = eased >= 0.995 ? pose.x : lerp(startX, pose.x, eased);
            const py = eased >= 0.995 ? pose.y : lerp(startY, pose.y, eased);
            const psx = eased >= 0.995 ? pose.scaleX : lerp(0.55, pose.scaleX, eased);
            const psy = eased >= 0.995 ? pose.scaleY : lerp(0.55, pose.scaleY, eased);
            const pturn = eased >= 0.995 ? pose.turn : lerp(frag.turn, pose.turn, eased);
            photoEl.style.transform = `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0) rotate(${pturn.toFixed(2)}deg) scale(${psx.toFixed(4)}, ${psy.toFixed(4)})`;
            photoEl.style.opacity = (pose.opacity * eased).toFixed(4);
          }
        } else if (photoEl) {
          photoEl.style.transform = `translate3d(${pose.x.toFixed(2)}px, ${pose.y.toFixed(2)}px, 0) rotate(${pose.turn.toFixed(2)}deg) scale(${pose.scaleX.toFixed(4)}, ${pose.scaleY.toFixed(4)})`;
          photoEl.style.opacity = (pose.opacity * eased).toFixed(4);
        }
      }
    });
  }, [isInteractivePan, subscribeCamera]);

  return (
    <svg
      className={styles.face}
      viewBox="0 0 434 398"
      preserveAspectRatio={stage === "mosaic" ? "xMidYMid meet" : undefined}
      role="img"
      aria-label={
        stage === "mosaic"
          ? "Pecahan wajah sebagai proyek portofolio"
          : "Wajah geometris yang sedang memuat"
      }
      data-stage={stage}
      data-project-zoomed={isProjectZoomed}
      data-camera-index={activeShardIndex}
      data-continuous-zoom={isInteractivePan ? "true" : undefined}
      style={getCameraStyle(activeFragment, isProjectZoomed, isInteractivePan)}
    >
      <defs>
        {Array.from({ length: shardCount }, (_, index) => (
          <clipPath key={`clip-${index}`} id={`shard-clip-${index}`}>
            <path
              d={
                isInteractivePan
                  ? projectPhotoVectors[index].d
                  : faceFragments[index].d
              }
            />
          </clipPath>
        ))}
      </defs>
      <g ref={faceMeshRef} className={styles.faceMesh}>
        {Array.from({ length: shardCount }, (_, index) => {
          const fragment = faceFragments[index % faceFragments.length];
          const project = getProjectForShard(portfolioProjects, index);
          const vectorPath = isInteractivePan
            ? projectPhotoVectors[index].d
            : fragment.d;
          const bounds = getPathBounds(vectorPath);
          const baseSx = fragment.scaleX ?? fragment.scale;
          const baseSy = fragment.scaleY ?? fragment.scale;

          return (
            <g
              key={index}
              className={styles.projectShard}
              style={getFragmentStyle(fragment, index, isInteractivePan)}
              data-project-id={project.id}
              data-project-active={
                isProjectZoomed && activeShardIndex === index
              }
              onPointerEnter={
                stage === "mosaic" && onProjectHover
                  ? () => onProjectHover(true)
                  : undefined
              }
              onPointerLeave={
                stage === "mosaic" && onProjectHover
                  ? () => onProjectHover(false)
                  : undefined
              }
            >
              {isInteractivePan ? (
                <>
                  {index < faceFragments.length && (
                    <path
                      ref={(el) => {
                        morphFaceRefs.current[index] = el;
                      }}
                      className={styles.faceFragment}
                      style={{
                        transformOrigin: `${fragment.cx}px ${fragment.cy}px`,
                        transform: `translate3d(${fragment.x}px, ${fragment.y}px, 0) rotate(${fragment.turn}deg) scale(${baseSx}, ${baseSy})`,
                        opacity: 0.68,
                      }}
                      d={fragment.d}
                      fill={fragment.fill}
                      vectorEffect="non-scaling-stroke"
                      {...facePath.stroke}
                    />
                  )}
                  <g
                    ref={(el) => {
                      photoGroupRefs.current[index] = el;
                    }}
                    className={styles.photoShardGroup}
                    style={{
                      transformOrigin: "0px 0px",
                      transform: `translate3d(${fragment.cx + fragment.x}px, ${fragment.cy + fragment.y}px, 0) scale(0.55)`,
                      opacity: 0,
                    }}
                  >
                    <g
                      className={
                        index % 2 === 0
                          ? styles.projectFloatA
                          : styles.projectFloatB
                      }
                      style={{
                        animationDelay: `${(index % 7) * -1.1}s`,
                      }}
                    >
                      <g clipPath={`url(#shard-clip-${index})`}>
                        <image
                          href={project.image}
                          x={bounds.x}
                          y={bounds.y}
                          width={bounds.width}
                          height={bounds.height}
                          preserveAspectRatio="xMidYMid slice"
                          aria-hidden="true"
                        />
                      </g>
                      <path
                        className={styles.faceFragmentOutline}
                        d={vectorPath}
                        fill="transparent"
                        vectorEffect="non-scaling-stroke"
                        {...facePath.stroke}
                      />
                    </g>
                  </g>
                </>
              ) : (
                <>
                  <path
                    className={styles.faceFragment}
                    d={fragment.d}
                    fill={fragment.fill}
                    {...facePath.stroke}
                  />
                  {stage === "mosaic" && (
                    <g
                      className={styles.projectShardImageGroup}
                      clipPath={`url(#shard-clip-${index})`}
                    >
                      <image
                        href={project.image}
                        x={bounds.x}
                        y={bounds.y}
                        width={bounds.width}
                        height={bounds.height}
                        preserveAspectRatio="xMidYMid slice"
                        aria-hidden="true"
                      />
                    </g>
                  )}
                  {stage === "mosaic" && (
                    <path
                      className={styles.faceFragmentOutline}
                      d={fragment.d}
                      fill="none"
                      {...facePath.stroke}
                    />
                  )}
                </>
              )}
            </g>
          );
        })}
        {isInteractivePan && (
          <g ref={aboutGroupRef} style={{ display: "none" }} aria-hidden="true">
            {aboutBoxFacets.map((facet, index) => (
              <path
                key={`about-facet-${index}`}
                ref={(el) => {
                  aboutBoxRefs.current[index] = el;
                }}
                className={styles.aboutBoxFacet}
                style={{
                  transformOrigin: `${facet.cx}px ${facet.cy}px`,
                }}
                d={facet.d}
                fill={facet.fill}
                stroke="rgba(142, 186, 255, 0.22)"
                strokeLinejoin="round"
                strokeWidth={1.2}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </g>
        )}
        {isInteractivePan && (
          <g ref={serviceGroupRef} style={{ display: "none" }} aria-hidden="true">
            {serviceBoxFacets.map((facet, index) => (
              <path
                key={`service-facet-${index}`}
                ref={(el) => {
                  serviceBoxRefs.current[index] = el;
                }}
                className={styles.aboutBoxFacet}
                style={{
                  transformOrigin: `${facet.cx}px ${facet.cy}px`,
                }}
                d={facet.d}
                fill={facet.fill}
                stroke="rgba(33, 194, 243, 0.24)"
                strokeLinejoin="round"
                strokeWidth={1.2}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </g>
        )}
      </g>

      <g className={`${styles.eye} ${styles.eyeLeft}`}>
        <path d="M104 184L150 174L176 183L149 206L113 209L104 184Z" fill="var(--face-stroke)" {...facePath.stroke} />
        <path className={styles.pupil} d="M118 187L151 181L145 191L122 197L118 187Z" fill="var(--face-eye-white)" {...facePath.stroke} />
      </g>
      <g className={`${styles.eye} ${styles.eyeRight}`}>
        <path d="M219 173H275L265 193L231 196L219 173Z" fill="var(--face-stroke)" {...facePath.stroke} />
        <path className={styles.pupil} d="M232 177H263L253 187L235 188L232 177Z" fill="var(--face-eye-white)" {...facePath.stroke} />
      </g>
      <path className={styles.mouth} d="M180 224H209L194 240L180 224Z" fill="var(--face-stroke)" {...facePath.stroke} />
      <path
        className={styles.panicMouth}
        d="M183 224C188 219 202 220 207 224C209 233 204 245 196 248C187 245 181 235 183 224Z"
        fill="var(--face-stroke)"
        {...facePath.stroke}
      />
    </svg>
  );
}
