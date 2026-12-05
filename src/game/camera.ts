import { WORLD_HEIGHT, WORLD_WIDTH } from './houseLayout';

export type CameraMode = 'follow' | 'overview';

export interface CameraState {
  x: number; // World x at viewport center
  y: number; // World y at viewport center
  zoom: number;
  mode: CameraMode;
}

export interface CameraTarget {
  x: number;
  y: number;
  zoom: number;
}

/**
 * Computes the ideal camera center & zoom for either mobile-game-style follow mode
 * or full-world overview mode, cleanly clamped to world boundaries.
 */
export function computeCameraTarget(
  mode: CameraMode,
  charX: number,
  charY: number,
  facing: 1 | -1,
  viewW: number,
  viewH: number
): CameraTarget {
  if (mode === 'overview') {
    const padX = Math.max(16, viewW * 0.02);
    const padY = Math.max(24, viewH * 0.04);
    const scale = Math.min(
      (viewW - padX * 2) / WORLD_WIDTH,
      (viewH - padY * 2) / WORLD_HEIGHT
    );
    return {
      x: WORLD_WIDTH / 2,
      y: WORLD_HEIGHT / 2,
      zoom: Math.max(0.25, scale),
    };
  }

  // Follow mode ("人走到哪，摄像头就会跟到哪，就像手机游戏那样")
  // Choose a cozy close-up zoom that scales naturally on both desktop and mobile screens
  const isCompact = viewW < 640;
  const desiredVisibleW = isCompact ? 560 : 1060;
  const desiredVisibleH = isCompact ? 620 : 620;
  const zoom = Math.max(
    0.65,
    Math.min(1.65, Math.min(viewW / desiredVisibleW, viewH / desiredVisibleH))
  );

  const halfViewWorldW = viewW / (2 * zoom);
  const halfViewWorldH = viewH / (2 * zoom);

  // Subtle forward look-ahead in the direction the character is facing
  const rawX = charX + facing * 34;
  const rawY = charY - 82;

  const minX = Math.min(WORLD_WIDTH / 2, halfViewWorldW);
  const maxX = Math.max(WORLD_WIDTH / 2, WORLD_WIDTH - halfViewWorldW);
  const minY = Math.min(WORLD_HEIGHT / 2, halfViewWorldH - 56);
  const maxY = Math.max(WORLD_HEIGHT / 2, WORLD_HEIGHT - halfViewWorldH + 22);

  return {
    x: Math.max(minX, Math.min(maxX, rawX)),
    y: Math.max(minY, Math.min(maxY, rawY)),
    zoom,
  };
}

/**
 * Smoothly damps camera position and zoom toward the target (framerate-independent).
 */
export function stepCamera(
  cam: CameraState,
  target: CameraTarget,
  dt: number,
  snap = false
): void {
  if (snap) {
    cam.x = target.x;
    cam.y = target.y;
    cam.zoom = target.zoom;
    return;
  }
  const posAlpha = 1 - Math.exp(-6.8 * dt);
  const zoomAlpha = 1 - Math.exp(-5.4 * dt);
  cam.x += (target.x - cam.x) * posAlpha;
  cam.y += (target.y - cam.y) * posAlpha;
  cam.zoom += (target.zoom - cam.zoom) * zoomAlpha;
}

/**
 * Converts a viewport screen coordinate into world coordinates using current camera transform.
 */
export function screenPointToWorld(
  screenX: number,
  screenY: number,
  viewW: number,
  viewH: number,
  cam: CameraState
): { x: number; y: number } {
  return {
    x: (screenX - viewW / 2) / cam.zoom + cam.x,
    y: (screenY - viewH / 2) / cam.zoom + cam.y,
  };
}
