import styles from "./loading-screen.module.css";

export function LoadingProgress({ progress }: { progress: number }) {
  return (
    <div className={styles.progressGroup}>
      <div className={styles.progressTrack} aria-hidden="true">
        <span
          className={styles.progressFill}
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className={styles.progressDetails}>
        <span className={styles.progressValue}>{progress}%</span>
        <span className={styles.progressCaption}>Assembling geometry</span>
      </div>
      <span
        className={styles.srOnly}
        role="progressbar"
        aria-label="Progres pemuatan"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        aria-valuetext={`${progress} persen`}
      />
    </div>
  );
}
