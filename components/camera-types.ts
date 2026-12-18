export type PortfolioSection = "work" | "about" | "service";

export type CameraFrame = {
  panX: number;
  panY: number;
  tiltX: number;
  tiltY: number;
  followX: number;
  followY: number;
  entryBlend: number;
  aboutBlend: number;
  serviceBlend: number;
};

export type CameraSubscriber = (frame: CameraFrame) => void;
