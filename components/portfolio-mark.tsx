import Image from "next/image";
import styles from "./loading-screen.module.css";

const logoFragments = [
  { src: "/Icon/Vector.svg", x: 291, y: 176, width: 276, height: 264 },
  { src: "/Icon/Vector-1.svg", x: 337, y: 133, width: 240, height: 168 },
  { src: "/Icon/Vector-2.svg", x: 100, y: 185, width: 264, height: 264 },
  { src: "/Icon/Vector-3.svg", x: 83, y: 325, width: 228, height: 168 },
  { src: "/Icon/Vector-4.svg", x: 135, y: 46, width: 384, height: 48 },
  { src: "/Icon/Vector-5.svg", x: 149, y: 532, width: 372, height: 48 },
  { src: "/Icon/Vector-6.svg", x: 297, y: 49, width: 240, height: 84 },
  { src: "/Icon/Vector-7.svg", x: 127, y: 495, width: 204, height: 84 },
  { src: "/Icon/Vector-8.svg", x: 359, y: 498, width: 180, height: 84 },
  { src: "/Icon/Vector-9.svg", x: 458, y: 49, width: 120, height: 108 },
  { src: "/Icon/Vector-10.svg", x: 79, y: 473, width: 120, height: 108 },
  { src: "/Icon/Vector-11.svg", x: 63, y: 52, width: 96, height: 168 },
  { src: "/Icon/Vector-12.svg", x: 509, y: 414, width: 96, height: 168 },
  { src: "/Icon/Vector-13.svg", x: 119, y: 48, width: 144, height: 84 },
  { src: "/Icon/Vector-14.svg", x: 66, y: 138, width: 120, height: 84 },
  { src: "/Icon/Vector-15.svg", x: 482, y: 406, width: 120, height: 84 },
  { src: "/Icon/Vector-16.svg", x: 291, y: 458, width: 132, height: 72 },
  { src: "/Icon/Vector-17.svg", x: 233, y: 102, width: 132, height: 72 },
  { src: "/Icon/Vector-18.svg", x: 208, y: 331, width: 120, height: 156 },
  { src: "/Icon/Vector-19.svg", x: 290, y: 103, width: 156, height: 72 },
  { src: "/Icon/Vector-20.svg", x: 356, y: 459, width: 144, height: 72 },
  { src: "/Icon/Vector-21.svg", x: 209, y: 458, width: 132, height: 72 },
  { src: "/Icon/Vector-22.svg", x: 337, y: 138, width: 108, height: 156 },
  { src: "/Icon/Vector-23.svg", x: 164, y: 103, width: 108, height: 72 },
  { src: "/Icon/Vector-24.svg", x: 439, y: 411, width: 72, height: 84 },
  { src: "/Icon/Vector-25.svg", x: 161, y: 139, width: 60, height: 84 },
];

export const portfolioLogoAssetSources = logoFragments.map(({ src }) => src);

export function PortfolioMark() {
  return (
    <span
      className={styles.portfolioMark}
      role="img"
      aria-label="Afterform"
    >
      {logoFragments.map((fragment) => (
        <Image
          key={fragment.src}
          src={fragment.src}
          alt=""
          width={fragment.width}
          height={fragment.height}
          unoptimized
          loading="eager"
          style={{
            position: "absolute",
            left: `${(fragment.x / 660) * 100}%`,
            top: `${(fragment.y / 631) * 100}%`,
            width: `${(fragment.width / 660) * 100}%`,
            height: "auto",
          }}
        />
      ))}
    </span>
  );
}
