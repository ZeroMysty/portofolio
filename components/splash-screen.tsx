import {
  useEffect,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
  type WheelEvent,
} from "react";
import type { CameraSubscriber, PortfolioSection } from "./camera-types";
import { PortfolioMark } from "./portfolio-mark";
import { ProjectZoomControls } from "./project-zoom-controls";
import type { ProjectDirection } from "./portfolio-projects";
import styles from "./loading-screen.module.css";

export function SplashScreen({
  activeProjectIndex,
  isProjectZoomed,
  isDragging = false,
  activeSection = "work",
  visibleContent = "none",
  subscribeCamera,
  onSelectSection,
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
  activeSection?: PortfolioSection;
  visibleContent?: "none" | "about" | "service";
  subscribeCamera?: (cb: CameraSubscriber) => () => void;
  onSelectSection?: (section: PortfolioSection) => void;
  onNavigate: (direction: ProjectDirection) => void;
  onDragStart?: () => void;
  onDragPan?: (dx: number, dy: number) => void;
  onDragEnd?: (vx: number, vy: number) => void;
  onMouseFollow?: (nx: number, ny: number) => void;
  onWheelPan?: (dx: number, dy: number) => void;
}) {
  const lastWheelAt = useRef(0);
  const aboutPanelRef = useRef<HTMLDivElement>(null);
  const servicePanelRef = useRef<HTMLDivElement>(null);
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

  useEffect(() => {
    if (!subscribeCamera) return;
    return subscribeCamera((frame) => {
      // Scale SVG follow units to approximate CSS pixels so text stays locked to the 3D SVG panel
      const pxScale = Math.min(window.innerWidth, window.innerHeight) / 398;
      const tx = frame.followX * pxScale;
      const ty = frame.followY * pxScale;
      const transform = `perspective(1100px) translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) rotateX(${frame.tiltX.toFixed(2)}deg) rotateY(${frame.tiltY.toFixed(2)}deg)`;

      if (aboutPanelRef.current) {
        aboutPanelRef.current.style.transform = transform;
      }
      if (servicePanelRef.current) {
        servicePanelRef.current.style.transform = transform;
      }
    });
  }, [subscribeCamera]);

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
          <button
            type="button"
            className={styles.navItem}
            data-active={activeSection === "work" ? "true" : undefined}
            aria-current={activeSection === "work" ? "page" : undefined}
            onClick={() => onSelectSection?.("work")}
          >
            Work
          </button>
          <button
            type="button"
            className={styles.navItem}
            data-active={activeSection === "about" ? "true" : undefined}
            aria-current={activeSection === "about" ? "page" : undefined}
            onClick={() => onSelectSection?.("about")}
          >
            About
          </button>
          <button
            type="button"
            className={styles.navItem}
            data-active={activeSection === "service" ? "true" : undefined}
            aria-current={activeSection === "service" ? "page" : undefined}
            onClick={() => onSelectSection?.("service")}
          >
            Service
          </button>
        </nav>
        <span className={styles.languageLabel}>ENG / IDN</span>
      </header>
      <section
        className={styles.sectionOverlay}
        data-visible={visibleContent === "about" ? "true" : "false"}
        aria-hidden={visibleContent !== "about"}
      >
        <div ref={aboutPanelRef} className={styles.aboutPanel}>
          <p className={styles.aboutBio}>
            Jesper Landberg, Swedish design engineer, named Awwwards
            Independent of the Year in 2022 and 2024, building visually rich,
            motion-driven websites. Usually lead or sole developer, responsible
            for front-end architecture, animation, interaction and CMS,
            alongside international agencies and creative teams.
          </p>
          <p className={styles.aboutAwards}>
            77 AWARDS — 30× AWWWARDS, 40× FWA, 3× WEBBY, 2× LOVIE
          </p>
          <div className={styles.aboutLinks}>
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              className={styles.aboutLink}
            >
              INSTAGRAM
            </a>
            <a
              href="https://x.com"
              target="_blank"
              rel="noreferrer"
              className={styles.aboutLink}
            >
              X
            </a>
            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noreferrer"
              className={styles.aboutLink}
            >
              LINKEDIN
            </a>
            <a
              href="mailto:hello@afterform.studio"
              className={styles.aboutLink}
            >
              EMAIL
            </a>
          </div>
        </div>
      </section>
      <section
        className={styles.sectionOverlay}
        data-visible={visibleContent === "service" ? "true" : "false"}
        aria-hidden={visibleContent !== "service"}
      >
        <div ref={servicePanelRef} className={styles.serviceLayout}>
          <div className={styles.serviceColumn}>
            <header className={styles.serviceHeader}>
              <span className={styles.serviceBadge}>Paket 01</span>
              <h2 className={styles.serviceName}>Starter</h2>
              <p className={styles.serviceSummary}>
                Untuk personal branding, profil usaha, atau bisnis yang baru mulai go digital.
              </p>
              <div className={styles.servicePrice}>
                <span>Rp349.000</span>
                <small>/ project</small>
              </div>
            </header>
            <div className={styles.serviceInclude}>
              <span className={styles.serviceGroupLabel}>Sudah Termasuk</span>
              <ul>
                <li>Gratis nama domain (.my.id) tahun pertama</li>
                <li>Server cepat &amp; aman tanpa biaya bulanan</li>
                <li>Website langsung online &amp; siap diakses</li>
              </ul>
            </div>
            <div className={styles.serviceFeatures}>
              <span className={styles.serviceGroupLabel}>Yang Anda Dapatkan</span>
              <ul>
                <li>Website profil rapi (hingga 3 halaman)</li>
                <li>Tampilan nyaman di HP maupun laptop</li>
                <li>Tombol chat langsung ke WhatsApp Anda</li>
                <li>Info kontak &amp; peta lokasi usaha</li>
                <li>Mudah ditemukan di pencarian Google</li>
              </ul>
            </div>
            <a
              href="https://wa.me/6280000000000?text=Halo%20Afterform%20Studio,%20saya%20tertarik%20dengan%20Paket%20Starter"
              target="_blank"
              rel="noreferrer"
              className={styles.serviceCta}
            >
              Pilih Paket Starter ↗
            </a>
          </div>

          <div className={styles.serviceColumn}>
            <header className={styles.serviceHeader}>
              <span className={styles.serviceBadge}>Paket 02 · Populer</span>
              <h2 className={styles.serviceName}>UMKM</h2>
              <p className={styles.serviceSummary}>
                Untuk toko, kuliner, atau jasa lokal yang ingin tampil lebih lengkap &amp; meyakinkan.
              </p>
              <div className={styles.servicePrice}>
                <span>Rp599.000</span>
                <small>/ project</small>
              </div>
            </header>
            <div className={styles.serviceInclude}>
              <span className={styles.serviceGroupLabel}>Sudah Termasuk</span>
              <ul>
                <li>Gratis nama domain (.my.id) tahun pertama</li>
                <li>Server cepat &amp; aman tanpa biaya bulanan</li>
                <li>Terima beres dari desain hingga online</li>
              </ul>
            </div>
            <div className={styles.serviceFeatures}>
              <span className={styles.serviceGroupLabel}>Yang Anda Dapatkan</span>
              <ul>
                <li>Semua fitur pada paket Starter</li>
                <li>Website lebih lengkap (hingga 5 halaman)</li>
                <li>Katalog produk / daftar layanan &amp; galeri foto</li>
                <li>Formulir pesan &amp; WhatsApp otomatis terformat</li>
                <li>Loading cepat &amp; ramah pencarian Google</li>
              </ul>
            </div>
            <a
              href="https://wa.me/6280000000000?text=Halo%20Afterform%20Studio,%20saya%20tertarik%20dengan%20Paket%20UMKM"
              target="_blank"
              rel="noreferrer"
              className={styles.serviceCta}
              data-featured="true"
            >
              Pilih Paket UMKM ↗
            </a>
          </div>

          <div className={styles.serviceColumn}>
            <header className={styles.serviceHeader}>
              <span className={styles.serviceBadge}>Paket 03 · Pro</span>
              <h2 className={styles.serviceName}>Bisnis</h2>
              <p className={styles.serviceSummary}>
                Untuk perusahaan, klinik, atau usaha yang butuh fitur khusus &amp; tampilan eksklusif.
              </p>
              <div className={styles.servicePrice}>
                <span>Rp999.000</span>
                <small>/ project</small>
              </div>
            </header>
            <div className={styles.serviceInclude}>
              <span className={styles.serviceGroupLabel}>Sudah Termasuk</span>
              <ul>
                <li>Gratis nama domain (.com / .id) tahun pertama</li>
                <li>Server performa tinggi &amp; keamanan penuh</li>
                <li>Prioritas pengerjaan &amp; pendampingan</li>
              </ul>
            </div>
            <div className={styles.serviceFeatures}>
              <span className={styles.serviceGroupLabel}>Yang Anda Dapatkan</span>
              <ul>
                <li>Semua fitur pada paket UMKM</li>
                <li>Halaman lengkap &amp; fleksibel (hingga 10 halaman)</li>
                <li>Desain eksklusif dengan animasi interaktif</li>
                <li>Sistem booking / katalog produk dinamis</li>
                <li>Optimasi kecepatan &amp; pencarian Google lanjutan</li>
              </ul>
            </div>
            <a
              href="https://wa.me/6280000000000?text=Halo%20Afterform%20Studio,%20saya%20tertarik%20dengan%20Paket%20Bisnis"
              target="_blank"
              rel="noreferrer"
              className={styles.serviceCta}
            >
              Pilih Paket Bisnis ↗
            </a>
          </div>
        </div>
      </section>
      <div
        className={styles.controlsWrapper}
        data-hidden={activeSection !== "work" ? "true" : undefined}
      >
        <ProjectZoomControls
          activeProjectIndex={activeProjectIndex}
          onNavigate={onNavigate}
        />
      </div>
      <footer className={styles.splashFooter}>Afterform Studio</footer>
    </main>
  );
}
