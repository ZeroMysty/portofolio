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

      for (let i = 0; i < projectPhotoVectors.length; i += 1) {
        const pose = getPanShardPose(i, frame.panX, frame.panY);
        const photoEl = photoGroupRefs.current[i];
        const morphEl = morphFaceRefs.current[i];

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
