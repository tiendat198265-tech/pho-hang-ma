import { useEffect, useState } from 'react';

export const DEVICE_KEYS = ['desktop', 'laptop', 'tablet', 'mobile'];

export const BANNER_BREAKPOINTS = {
  mobile: {
    key: 'mobile',
    label: 'Mobile',
    maxWidth: 639,
    defaultRatio: 4 / 3,
    minAutoRatio: 0.85,
    maxAutoRatio: 1.85,
    previewWidth: 390,
    widthLabel: '390px (Điện thoại)',
  },
  tablet: {
    key: 'tablet',
    label: 'Tablet',
    maxWidth: 1023,
    defaultRatio: 16 / 9,
    minAutoRatio: 1.33,
    maxAutoRatio: 2.2,
    previewWidth: 768,
    widthLabel: '768px (iPad / Máy tính bảng)',
  },
  laptop: {
    key: 'laptop',
    label: 'Laptop',
    maxWidth: 1535,
    defaultRatio: 16 / 7,
    minAutoRatio: 1.75,
    maxAutoRatio: 2.8,
    previewWidth: 1280,
    widthLabel: '1280px (Laptop)',
  },
  desktop: {
    key: 'desktop',
    label: 'Desktop',
    maxWidth: Infinity,
    defaultRatio: 21 / 8,
    minAutoRatio: 1.9,
    maxAutoRatio: 3.1,
    previewWidth: 1600,
    widthLabel: '1600px (Màn hình lớn)',
  },
};

export function createDefaultDeviceSettings() {
  return {
    desktop: { aspectRatio: null, zoomX: 100, zoomY: 100, positionX: 0, positionY: 0 },
    laptop: { aspectRatio: null, zoomX: 100, zoomY: 100, positionX: 0, positionY: 0 },
    tablet: { aspectRatio: null, zoomX: 100, zoomY: 100, positionX: 0, positionY: 0 },
    mobile: { aspectRatio: null, zoomX: 100, zoomY: 100, positionX: 0, positionY: 0 },
  };
}

export function getDeviceKey(width) {
  if (!width || width <= 0) {
    if (typeof window !== 'undefined') {
      const vw = window.innerWidth;
      if (vw < 640) return 'mobile';
      if (vw < 1024) return 'tablet';
      if (vw < 1536) return 'laptop';
      return 'desktop';
    }
    return 'desktop';
  }
  if (width < 640) return 'mobile';
  if (width < 1024) return 'tablet';
  if (width < 1536) return 'laptop';
  return 'desktop';
}

export function mapDevicePropToKey(device) {
  if (!device) return null;
  const lower = String(device).toLowerCase();
  if (DEVICE_KEYS.includes(lower)) return lower;
  return null;
}

export function useElementWidth(ref) {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = ref?.current;
    if (!el) return;

    const update = () => {
      const next = el.clientWidth || el.getBoundingClientRect().width || 0;
      if (next > 0) setWidth(next);
    };

    update();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const w = entry.contentRect?.width || el.clientWidth;
          if (w > 0) setWidth(w);
        }
      });
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [ref]);

  return width;
}

export function normalizeDeviceSettings(banner = {}) {
  const defaults = createDefaultDeviceSettings();
  const raw = banner.deviceSettings || {};
  const result = {};

  for (const key of DEVICE_KEYS) {
    const src = raw[key] || {};
    const ratio = src.aspectRatio !== undefined && src.aspectRatio !== null && Number(src.aspectRatio) > 0
      ? Number(src.aspectRatio)
      : null;

    result[key] = {
      aspectRatio: ratio,
      zoomX: src.zoomX !== undefined ? Number(src.zoomX) : (banner.zoomX !== undefined ? Number(banner.zoomX) : defaults[key].zoomX),
      zoomY: src.zoomY !== undefined ? Number(src.zoomY) : (banner.zoomY !== undefined ? Number(banner.zoomY) : defaults[key].zoomY),
      positionX: src.positionX !== undefined ? Number(src.positionX) : 0,
      positionY: src.positionY !== undefined ? Number(src.positionY) : 0,
    };
  }

  return result;
}

export function resolveAspectRatio({
  deviceKey = 'desktop',
  deviceSettings = null,
  naturalRatio = 0,
  aspectRatioOverride = null,
  fallbackAspectRatio = null,
}) {
  if (aspectRatioOverride && Number(aspectRatioOverride) > 0) {
    return Number(aspectRatioOverride);
  }

  const perDeviceRatio = deviceSettings?.[deviceKey]?.aspectRatio;
  if (perDeviceRatio && Number(perDeviceRatio) > 0) {
    return Number(perDeviceRatio);
  }

  const bp = BANNER_BREAKPOINTS[deviceKey] || BANNER_BREAKPOINTS.desktop;

  if (naturalRatio && naturalRatio > 0) {
    return Number(Math.min(Math.max(naturalRatio, bp.minAutoRatio), bp.maxAutoRatio).toFixed(3));
  }

  if (fallbackAspectRatio && Number(fallbackAspectRatio) > 0) {
    return Number(Math.min(Math.max(Number(fallbackAspectRatio), bp.minAutoRatio), bp.maxAutoRatio).toFixed(3));
  }

  return bp.defaultRatio;
}

export function resolveFocalPoint(focalPoint) {
  if (focalPoint && typeof focalPoint === 'object' && focalPoint.x !== undefined && focalPoint.y !== undefined) {
    return {
      x: Math.min(Math.max(Number(focalPoint.x) || 50, 0), 100),
      y: Math.min(Math.max(Number(focalPoint.y) || 50, 0), 100),
    };
  }

  const str = typeof focalPoint === 'string' ? focalPoint.toLowerCase().trim() : 'center';
  switch (str) {
    case 'left center':
    case 'left':
      return { x: 15, y: 50 };
    case 'right center':
    case 'right':
      return { x: 85, y: 50 };
    case 'center top':
    case 'top':
      return { x: 50, y: 15 };
    case 'center bottom':
    case 'bottom':
      return { x: 50, y: 85 };
    default:
      return { x: 50, y: 50 };
  }
}

export function formatTransformOrigin(focalPoint) {
  const { x, y } = resolveFocalPoint(focalPoint);
  return `${x}% ${y}%`;
}
