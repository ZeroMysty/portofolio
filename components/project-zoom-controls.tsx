import { portfolioProjects, type ProjectDirection } from "./portfolio-projects";
import styles from "./loading-screen.module.css";

export function ProjectZoomControls({
  activeProjectIndex,
  onNavigate,
}: {
  activeProjectIndex: number;
  onNavigate: (direction: ProjectDirection) => void;
}) {
  const activeNumber = String(activeProjectIndex + 1).padStart(2, "0");
  const totalNumber = String(portfolioProjects.length).padStart(2, "0");

  return (
    <nav className={styles.projectZoomControls} aria-label="Navigasi proyek">
      <button
        className={styles.projectZoomControl}
        type="button"
        aria-label="Proyek sebelumnya"
        onClick={() => onNavigate(-1)}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="m10 3-5 5 5 5" />
        </svg>
      </button>
      <span
        className={styles.projectZoomCounter}
        aria-label={`${portfolioProjects[activeProjectIndex].title}, ${activeNumber} dari ${totalNumber}`}
        aria-live="polite"
        aria-atomic="true"
      >
        {activeNumber} / {totalNumber}
      </span>
      <button
        className={styles.projectZoomControl}
        type="button"
        aria-label="Proyek berikutnya"
        onClick={() => onNavigate(1)}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="m6 3 5 5-5 5" />
        </svg>
      </button>
    </nav>
  );
}
