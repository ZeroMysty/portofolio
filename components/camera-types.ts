export type CameraFrame = {
  panX: number;
  panY: number;
  tiltX: number;
  tiltY: number;
  followX: number;
  followY: number;
  entryBlend: number;
};

export type CameraSubscriber = (frame: CameraFrame) => void;
