"use client";

import { useEffect, useRef } from "react";
import type { CameraSubscriber } from "./camera-types";
import styles from "./loading-screen.module.css";

const stars = [
  [24, 21, 1], [91, 64, 1], [172, 38, 1.2], [260, 96, 0.8],
  [356, 42, 1], [448, 79, 0.8], [564, 26, 1], [650, 108, 1.2],
  [748, 52, 0.8], [856, 86, 1], [940, 31, 1.2], [1042, 112, 0.8],
  [1154, 57, 1], [1270, 98, 1.2], [1392, 42, 0.8], [52, 216, 0.8],
  [196, 174, 1], [308, 245, 1.2], [426, 194, 0.8], [576, 236, 1],
  [712, 176, 0.8], [842, 252, 1.2], [1010, 203, 0.8], [1182, 250, 1],
  [1338, 184, 1.2], [106, 379, 1], [244, 444, 0.8], [382, 356, 1.2],
  [1074, 386, 1], [1232, 458, 0.8], [1410, 368, 1.2], [42, 586, 0.8],
  [198, 662, 1.2], [356, 578, 0.8], [1128, 664, 1], [1304, 592, 0.8],
  [146, 824, 1], [484, 782, 0.8], [922, 842, 1.2], [1258, 786, 1],
];

const fallingStars = [
  { x: 180, y: 80, len: 115, delay: "0.4s", duration: "5.2s" },
  { x: 640, y: 50, len: 135, delay: "2.1s", duration: "6.0s" },
  { x: 1080, y: 120, len: 100, delay: "3.7s", duration: "5.6s" },
  { x: 420, y: 230, len: 125, delay: "5.0s", duration: "6.4s" },
  { x: 920, y: 190, len: 110, delay: "6.6s", duration: "5.8s" },
];

function wrapMod(value: number, size: number) {
  return ((value % size) + size) % size;
}

export function AmbientStars({
  subscribeCamera,
  showFallingStars = true,
}: {
  subscribeCamera?: (cb: CameraSubscriber) => () => void;
  showFallingStars?: boolean;
}) {
  const starLayerRef = useRef<SVGGElement>(null);

  useEffect(() => {
    if (!subscribeCamera) return;
    return subscribeCamera((frame) => {
      if (!starLayerRef.current) return;
      const sx = wrapMod(frame.panX * 0.25, 1440) - 1440;
      const sy = wrapMod(frame.panY * 0.25, 900) - 900;
      starLayerRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
    });
  }, [subscribeCamera]);

  return (
    <svg
      className={styles.ambientStars}
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="falling-star-trail" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--star-color)" stopOpacity="0" />
          <stop offset="70%" stopColor="var(--loader-cyan)" stopOpacity="0.45" />
          <stop offset="100%" stopColor="var(--loader-white)" stopOpacity="0.95" />
        </linearGradient>
        <g id="star-tile">
          {stars.map(([cx, cy, radius], index) => (
            <circle
              key={index}
              cx={cx}
              cy={cy}
              r={radius}
              className={styles.star}
              style={{ animationDelay: `${(index % 9) * -0.7}s` }}
            />
          ))}
        </g>
      </defs>
      <g ref={starLayerRef} className={styles.starLayer}>
        <use href="#star-tile" x="0" y="0" />
        <use href="#star-tile" x="1440" y="0" />
        <use href="#star-tile" x="0" y="900" />
        <use href="#star-tile" x="1440" y="900" />
      </g>
      {showFallingStars && (
        <g className={styles.fallingStarsLayer}>
          {fallingStars.map((star, index) => (
            <g
              key={`falling-${index}`}
              transform={`translate(${star.x} ${star.y})`}
            >
              <g
                className={styles.fallingStar}
                style={{
                  animationDelay: star.delay,
                  animationDuration: star.duration,
                }}
              >
                <line
                  x1={-star.len}
                  y1={-star.len * 0.58}
                  x2={0}
                  y2={0}
                  stroke="url(#falling-star-trail)"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
                <circle cx={0} cy={0} r={1.6} fill="var(--loader-white)" />
              </g>
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}
