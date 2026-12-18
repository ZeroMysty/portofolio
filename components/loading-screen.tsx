import type { CameraSubscriber } from "./camera-types";
import { GeometricFace } from "./geometric-face";
import { LoadingProgress } from "./loading-progress";
import { OrbitRings } from "./orbit-rings";
import styles from "./loading-screen.module.css";

type LoadingStage = "loading" | "panic" | "exploding" | "mosaic";

export function LoadingScreen({
  stage = "loading",
  progress = 0,
  activeShardIndex = 0,
  isProjectZoomed = false,
  subscribeCamera,
  onProjectHover,
}: {
  stage?: LoadingStage;
  progress?: number;
  activeShardIndex?: number;
  isProjectZoomed?: boolean;
  subscribeCamera?: (cb: CameraSubscriber) => () => void;
  onProjectHover?: (hovering: boolean) => void;
}) {
  const isMosaic = stage === "mosaic";

  return (
    <div
      className={styles.screen}
      aria-label={isMosaic ? undefined : "Memuat portofolio"}
      aria-hidden={isMosaic ? true : undefined}
      role={isMosaic ? undefined : "status"}
      data-stage={stage}
    >
      <div className={styles.introCurtain} aria-hidden="true" />
      <div className={styles.composition}>
        <div className={styles.artwork}>
          <OrbitRings />
          <GeometricFace
            stage={stage}
            activeShardIndex={activeShardIndex}
            isProjectZoomed={isProjectZoomed}
            subscribeCamera={subscribeCamera}
            onProjectHover={onProjectHover}
          />
        </div>
        <LoadingProgress progress={progress} />
      </div>
    </div>
  );
}
