import styles from "./loading-screen.module.css";

export function OrbitRings() {
  return (
    <svg
      className={styles.orbitRings}
      viewBox="0 0 380 380"
      aria-hidden="true"
    >
      <circle className={styles.orbitWide} cx="190" cy="190" r="182" />
      <circle className={styles.orbitOuter} cx="190" cy="190" r="155" />
      <circle className={styles.orbitInner} cx="190" cy="190" r="130" />
      <g className={styles.orbitingSlow}>
        <rect className={styles.orbitBounds} width="380" height="380" />
        <polygon
          className={styles.orbitShardCyan}
          points="190,4 198,14 186,18"
        />
        <polygon
          className={styles.orbitShardViolet}
          points="366,190 356,198 352,184"
        />
        <polygon
          className={styles.orbitShardAmber}
          points="190,374 182,364 196,360"
        />
        <polygon
          className={styles.orbitShardCyan}
          points="14,190 24,182 28,196"
        />
        <circle className={styles.orbitDot} cx="62" cy="62" r="2.2" />
        <circle className={styles.orbitDot} cx="318" cy="318" r="2.2" />
      </g>
      <g className={styles.orbitingMarkers}>
        <rect className={styles.orbitBounds} width="380" height="380" />
        <path className={styles.cyanMarker} d="M190 27 194 33 190 39 186 33Z" />
        <path className={styles.cyanMarker} d="m318 70 13-9 5 15-13 9Z" />
        <path className={styles.amberMarker} d="m322 268 15 4-5 14-15-4Z" />
        <path className={styles.violetMarker} d="m91 286 8-14 12 7-8 14Z" />
        <polygon
          className={styles.orbitShardViolet}
          points="72,115 84,108 82,124"
        />
        <polygon
          className={styles.orbitShardCyan}
          points="292,296 304,288 302,304"
        />
      </g>
      <path className={styles.orbitCross} d="M190 24v8m-4-4h8M35 190v8m-4-4h8M345 190v8m-4-4h8" />
    </svg>
  );
}
