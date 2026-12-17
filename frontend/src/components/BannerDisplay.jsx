import React, { useRef, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Move, Volume2, VolumeX, Crosshair } from 'lucide-react';
import {
  useElementWidth,
  getDeviceKey,
  mapDevicePropToKey,
  resolveAspectRatio,
  resolveFocalPoint,
  formatTransformOrigin,
} from './bannerBreakpoints';

/**
 * Helper to render either internal React Router <Link> or external <a>
 */
function SmartBannerLink({ url, className, children, isLivePreview }) {
  if (isLivePreview) {
    return <span className={className}>{children}</span>;
  }
  const targetUrl = url || '/bo-mau';
  if (/^https?:\/\//i.test(targetUrl)) {
    return (
      <a
        href={targetUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
      >
        {children}
      </a>
    );
  }
  return (
    <Link to={targetUrl} className={className}>
      {children}
    </Link>
  );
}

/**
 * BannerDisplay: Shared responsive banner component used by
 * HomePage (Customer facing) and Admin BannersTab (DeviceFrame & Fullscreen Preview).
 * Automatically adapts frame ratio & layout to container width (mobile/tablet/laptop/desktop)
 * from a single uploaded image without cropping or stretching.
 */
export default function BannerDisplay({
  banner = {},
  device = null, // Optional override: 'DESKTOP' | 'LAPTOP' | 'TABLET' | 'MOBILE' | null (auto-measure)
  isInteractive = false, // Enables dragging image (%) or picking focal point
  isFocalPointMode = false, // When true, click sets focalPoint { x, y }
  onPositionChange, // ({ positionX, positionY }) => void (percentages)
  onFocalPointChange, // ({ x, y }) => void (percentages)
  onZoomChange, // (delta) => void
  onNaturalDimensions, // ({ width, height, ratio }) => void
  isLivePreview = false,
  aspectRatioOverride = null,
  heightClassOverride = '',
  showDragHint = true,
  className = '',
  isActive = true,
}) {
  const {
    title = '',
    subtitle = '',
    description = '',
    linkText = '',
    linkUrl = '/bo-mau',
    secondaryLinkText = '',
    secondaryLinkUrl = '',
    imageUrl = '',
    mobileImageUrl = '',
    mediaType = 'image',
    videoUrl = '',
    mobileVideoUrl = '',
    videoAutoplay = true,
    videoMuted = true,
    videoLoop = true,
    overlay = false,
    overlayOpacity = 30,
    aspectRatio = null,
    heightSize = 'LARGE',
    customHeight = '',
    zoomX = 100,
    zoomY = 100,
    positionX = 0,
    positionY = 0,
    focalPoint = { x: 50, y: 50 },
    fitMode = 'contain',
    bgStyle = 'blur',
    isPureImage = false,
    deviceSettings = null,
  } = banner;

  const rootRef = useRef(null);
  const mediaFrameRef = useRef(null);
  const videoRef = useRef(null);

  const measuredWidth = useElementWidth(rootRef);
  const deviceKey = mapDevicePropToKey(device) || getDeviceKey(measuredWidth);

  const [naturalRatio, setNaturalRatio] = useState(0);
  const [imageError, setImageError] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ startX: 0, startY: 0, posX: 0, posY: 0, frameW: 1, frameH: 1 });
  const [isMuted, setIsMuted] = useState(videoMuted !== false);

  useEffect(() => {
    setIsMuted(videoMuted !== false);
  }, [videoMuted]);

  // Reset natural ratio & error state when image source changes
  const activeImage =
    deviceKey === 'mobile' && mobileImageUrl
      ? mobileImageUrl
      : imageUrl || mobileImageUrl || '';

  useEffect(() => {
    setNaturalRatio(0);
    setImageError(false);
  }, [activeImage]);

  // Video playback management
  useEffect(() => {
    if (!videoRef.current) return;
    if (isActive) {
      const playPromise = videoRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {});
      }
    } else {
      videoRef.current.pause();
    }
  }, [isActive]);

  const activeVideo =
    deviceKey === 'mobile' && mobileVideoUrl
      ? mobileVideoUrl
      : videoUrl || mobileVideoUrl || (/\.(mp4|webm|mov|ogg)($|\?)/i.test(imageUrl) ? imageUrl : '');

  const isVideo = mediaType === 'video' || Boolean(activeVideo);

  const getYouTubeId = (url) => {
    if (!url) return null;
    const match = url.match(
      /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
    );
    return match ? match[1] : null;
  };
  const youTubeId = isVideo && activeVideo ? getYouTubeId(activeVideo) : null;

  // Resolve per-device transform settings
  const perDevice = deviceSettings?.[deviceKey] || null;
  const activeZoomX = perDevice?.zoomX !== undefined ? Number(perDevice.zoomX) : Number(zoomX ?? 100);
  const activeZoomY = perDevice?.zoomY !== undefined ? Number(perDevice.zoomY) : Number(zoomY ?? 100);
  const activePosX = perDevice?.positionX !== undefined ? Number(perDevice.positionX) : Number(positionX ?? 0);
  const activePosY = perDevice?.positionY !== undefined ? Number(perDevice.positionY) : Number(positionY ?? 0);

  const resolvedFocal = resolveFocalPoint(focalPoint);
  const transformOrigin = formatTransformOrigin(resolvedFocal);

  // Resolve responsive aspect ratio for the current device
  const frameAspectRatio = resolveAspectRatio({
    deviceKey,
    deviceSettings,
    naturalRatio,
    aspectRatioOverride,
    fallbackAspectRatio: aspectRatio,
  });

  // Max height cap for desktop/laptop/tablet so tall images don't push the page down excessively
  const getMaxHeightStyle = () => {
    if (heightClassOverride) return {};
    if (heightSize === 'CUSTOM' && customHeight) {
      return { height: customHeight };
    }
    if (deviceKey === 'mobile') {
      return { maxHeight: '78vh' };
    }
    switch (heightSize) {
      case 'STANDARD':
        return { maxHeight: 'min(500px, 68vh)' };
      case 'XLARGE':
        return { maxHeight: 'min(760px, 84vh)' };
      case 'FULL':
        return { maxHeight: '86vh' };
      case 'LARGE':
      default:
        return { maxHeight: 'min(640px, 76vh)' };
    }
  };

  // Pointer drag / focal-point click handling
  useEffect(() => {
    if (!isInteractive || !isDragging || isFocalPointMode) return;

    const handlePointerMove = (e) => {
      const clientX = e.clientX ?? e.touches?.[0]?.clientX;
      const clientY = e.clientY ?? e.touches?.[0]?.clientY;
      if (clientX === undefined || clientY === undefined) return;

      const { startX, startY, posX, posY, frameW, frameH } = dragStartRef.current;
      const deltaPctX = ((clientX - startX) / Math.max(frameW, 1)) * 100;
      const deltaPctY = ((clientY - startY) / Math.max(frameH, 1)) * 100;

      const nextX = Math.round(Math.min(Math.max(posX + deltaPctX, -60), 60) * 10) / 10;
      const nextY = Math.round(Math.min(Math.max(posY + deltaPctY, -60), 60) * 10) / 10;

      if (onPositionChange) {
        onPositionChange({ positionX: nextX, positionY: nextY });
      }
    };

    const handlePointerUp = () => {
      setIsDragging(false);
    };

    window.addEventListener('mousemove', handlePointerMove);
    window.addEventListener('mouseup', handlePointerUp);
    window.addEventListener('touchmove', handlePointerMove);
    window.addEventListener('touchend', handlePointerUp);

    return () => {
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('mouseup', handlePointerUp);
      window.removeEventListener('touchmove', handlePointerMove);
      window.removeEventListener('touchend', handlePointerUp);
    };
  }, [isInteractive, isDragging, isFocalPointMode, onPositionChange]);

  const handlePointerDown = (e) => {
    if (!isInteractive) return;
    if (e.button !== undefined && e.button !== 0) return;

    const rect = mediaFrameRef.current?.getBoundingClientRect();
    const clientX = e.clientX ?? e.touches?.[0]?.clientX;
    const clientY = e.clientY ?? e.touches?.[0]?.clientY;
    if (clientX === undefined || clientY === undefined) return;

    if (isFocalPointMode && rect && rect.width > 0 && rect.height > 0) {
      e.preventDefault();
      const x = Math.round(Math.min(Math.max(((clientX - rect.left) / rect.width) * 100, 0), 100));
      const y = Math.round(Math.min(Math.max(((clientY - rect.top) / rect.height) * 100, 0), 100));
      if (onFocalPointChange) {
        onFocalPointChange({ x, y });
      }
      return;
    }

    e.preventDefault();
    setIsDragging(true);
    dragStartRef.current = {
      startX: clientX,
      startY: clientY,
      posX: activePosX || 0,
      posY: activePosY || 0,
      frameW: rect?.width || 400,
      frameH: rect?.height || 200,
    };
  };

  const handleWheel = (e) => {
    if (!isInteractive || !onZoomChange) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 5 : -5;
    onZoomChange(delta);
  };

  const bgContainerClass =
    bgStyle === 'dark' ? 'bg-[#1E120D]' : bgStyle === 'black' ? 'bg-black' : 'bg-[#1A120E]';

  const hasText =
    !isPureImage &&
    Boolean(
      title?.trim() ||
        subtitle?.trim() ||
        description?.trim() ||
        linkText?.trim() ||
        secondaryLinkText?.trim()
    );

  // On mobile (<640px), place text & buttons below the image so the photo is never obscured
  const stackTextBelowOnMobile = deviceKey === 'mobile' && hasText && !heightClassOverride;

  const typography = {
    badge:
      deviceKey === 'mobile'
        ? 'text-[10px] px-2.5 py-0.5'
        : deviceKey === 'tablet'
        ? 'text-[11px] px-2.5 py-0.5'
        : 'text-[11.5px] px-3 py-1',
    title:
      deviceKey === 'mobile'
        ? 'text-lg font-bold leading-snug'
        : deviceKey === 'tablet'
        ? 'text-xl font-bold leading-tight'
        : 'text-2xl lg:text-4xl font-bold leading-tight',
    desc:
      deviceKey === 'mobile'
        ? 'text-xs line-clamp-3'
        : deviceKey === 'tablet'
        ? 'text-xs line-clamp-2'
        : 'text-sm lg:text-[15px] line-clamp-3',
    btn:
      deviceKey === 'mobile'
        ? 'text-xs px-4 py-2'
        : deviceKey === 'tablet'
        ? 'text-xs px-4 py-2'
        : 'text-sm px-5 py-2.5',
    padding:
      deviceKey === 'tablet' ? 'p-5 sm:p-7' : 'p-6 lg:p-12',
  };

  const effectiveFitClass =
    fitMode === 'cover'
      ? 'object-cover'
      : fitMode === 'fill'
      ? 'object-fill'
      : 'object-contain';

  const renderTextBlock = (isMobileStacked = false) => (
    <div className={isMobileStacked ? 'space-y-2' : 'max-w-2xl space-y-2 sm:space-y-3 pointer-events-auto'}>
      {subtitle?.trim() && (
        <div
          className={`transition-all duration-700 ease-out transform ${
            isActive ? 'opacity-100 translate-y-0 delay-100' : 'opacity-0 translate-y-3'
          }`}
        >
          <span
            className={`inline-block bg-[#C59B27] text-[#1E120D] font-bold rounded-sm shadow-md uppercase tracking-wider ${typography.badge}`}
          >
            {subtitle}
          </span>
        </div>
      )}

      {title?.trim() && (
        <h2
          className={`font-serif text-white transition-all duration-700 ease-out transform ${
            isMobileStacked ? '' : 'drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]'
          } ${typography.title} ${
            isActive ? 'opacity-100 translate-y-0 delay-200' : 'opacity-0 translate-y-4'
          }`}
        >
          {title}
        </h2>
      )}

      {description?.trim() && (
        <p
          className={`text-gray-200 font-light leading-relaxed max-w-xl transition-all duration-700 ease-out transform ${
            isMobileStacked ? '' : 'drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]'
          } ${typography.desc} ${
            isActive ? 'opacity-100 translate-y-0 delay-300' : 'opacity-0 translate-y-4'
          }`}
        >
          {description}
        </p>
      )}

      {(linkText?.trim() || secondaryLinkText?.trim()) && (
        <div
          className={`pt-2 flex items-center gap-2.5 sm:gap-3.5 flex-wrap transition-all duration-700 ease-out transform ${
            isActive ? 'opacity-100 translate-y-0 delay-500' : 'opacity-0 translate-y-4'
          }`}
        >
          {linkText?.trim() && (
            <SmartBannerLink
              url={linkUrl || '/bo-mau'}
              isLivePreview={isLivePreview}
              className={`inline-flex items-center gap-1.5 bg-[#8B1E21] hover:bg-[#A32427] text-white font-semibold rounded-[4px] shadow-lg border border-[#A32427] transition-all hover:scale-105 active:scale-95 cursor-pointer ${typography.btn}`}
            >
              <span>{linkText}</span>
              <ArrowRight size={14} />
            </SmartBannerLink>
          )}

          {secondaryLinkText?.trim() && (
            <SmartBannerLink
              url={secondaryLinkUrl || '/lien-he'}
              isLivePreview={isLivePreview}
              className={`inline-flex items-center gap-1.5 bg-black/45 hover:bg-black/65 backdrop-blur-md text-white font-medium rounded-[4px] border border-white/30 transition-all cursor-pointer ${typography.btn}`}
            >
              <span>{secondaryLinkText}</span>
            </SmartBannerLink>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div
      ref={rootRef}
      className={`w-full select-none ${bgContainerClass} ${heightClassOverride} ${className}`}
    >
      {/* MEDIA FRAME (Auto-adapts aspect ratio per device width) */}
      <div
        ref={mediaFrameRef}
        style={
          heightClassOverride
            ? undefined
            : {
                aspectRatio: String(frameAspectRatio),
                ...getMaxHeightStyle(),
              }
        }
        className={`relative w-full overflow-hidden ${bgContainerClass} ${
          heightClassOverride ? 'h-full' : ''
        }`}
        onWheel={handleWheel}
      >
        {/* 1. Soft Blurred Backdrop (Preserves original photo colors, fills side/top gaps seamlessly) */}
        {bgStyle === 'blur' && activeImage && !imageError && !isVideo && (
          <div
            className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none"
            style={{ transform: 'translateZ(0)' }}
          >
            <img
              src={activeImage}
              alt=""
              aria-hidden="true"
              className="w-full h-full object-cover scale-110 opacity-90"
              style={{
                filter: 'blur(24px)',
                transform: 'scale(1.12) translateZ(0)',
              }}
              decoding="async"
            />
          </div>
        )}

        {/* 2. Primary Image / Video Canvas */}
        <div
          onMouseDown={handlePointerDown}
          onTouchStart={handlePointerDown}
          className={`absolute inset-0 w-full h-full overflow-hidden flex items-center justify-center ${
            isInteractive
              ? isFocalPointMode
                ? 'cursor-crosshair'
                : isDragging
                ? 'cursor-grabbing'
                : 'cursor-grab'
              : ''
          }`}
          title={
            isInteractive
              ? isFocalPointMode
                ? 'Nhấp vào điểm quan trọng trên ảnh để đặt tâm lấy nét (Focal Point)'
                : 'Kéo ảnh trực tiếp trong khung để căn góc · Lăn chuột để Zoom'
              : undefined
          }
        >
          {isVideo && youTubeId ? (
            <div className="w-full h-full relative overflow-hidden pointer-events-none flex items-center justify-center">
              {isActive && (
                <iframe
                  className="w-[120%] h-[120%] absolute pointer-events-none"
                  src={`https://www.youtube.com/embed/${youTubeId}?autoplay=1&mute=1&loop=1&playlist=${youTubeId}&controls=0&showinfo=0&rel=0&modestbranding=1`}
                  title={title || 'Banner Video'}
                  allow="autoplay; encrypted-media"
                  allowFullScreen
                />
              )}
            </div>
          ) : isVideo && activeVideo ? (
            <div
              className="w-full h-full overflow-hidden flex items-center justify-center"
              style={{
                transform: `translate(${activePosX}%, ${activePosY}%) scale(${activeZoomX / 100}, ${
                  activeZoomY / 100
                })`,
                transformOrigin,
                willChange: isInteractive ? 'transform' : 'auto',
              }}
            >
              <video
                ref={videoRef}
                key={activeVideo}
                src={activeVideo}
                poster={activeImage || undefined}
                autoPlay={videoAutoplay !== false}
                muted={isMuted}
                loop={videoLoop !== false}
                playsInline
                preload="auto"
                onLoadedMetadata={(e) => {
                  const vw = e.currentTarget.videoWidth;
                  const vh = e.currentTarget.videoHeight;
                  if (vw > 0 && vh > 0) {
                    const ratio = Number((vw / vh).toFixed(3));
                    setNaturalRatio(ratio);
                    if (onNaturalDimensions) {
                      onNaturalDimensions({ width: vw, height: vh, ratio });
                    }
                  }
                }}
                style={{
                  willChange: 'transform',
                  transform: 'translateZ(0)',
                  backfaceVisibility: 'hidden',
                }}
                className={`w-full h-full pointer-events-none select-none ${effectiveFitClass}`}
              />
            </div>
          ) : activeImage && !imageError ? (
            <div
              className="w-full h-full overflow-hidden flex items-center justify-center"
              style={{
                transform: `translate(${activePosX}%, ${activePosY}%) scale(${activeZoomX / 100}, ${
                  activeZoomY / 100
                })`,
                transformOrigin,
                willChange: isInteractive ? 'transform' : 'auto',
              }}
            >
              <img
                src={activeImage}
                alt={title || 'Phố Hàng Mã Banner'}
                draggable={false}
                decoding="async"
                fetchPriority={isActive ? 'high' : 'low'}
                onLoad={(e) => {
                  setImageError(false);
                  const nw = e.currentTarget.naturalWidth;
                  const nh = e.currentTarget.naturalHeight;
                  if (nw > 0 && nh > 0) {
                    const ratio = Number((nw / nh).toFixed(3));
                    setNaturalRatio(ratio);
                    if (onNaturalDimensions) {
                      onNaturalDimensions({ width: nw, height: nh, ratio });
                    }
                  }
                }}
                onError={() => {
                  setImageError(true);
                }}
                style={{
                  willChange: 'transform',
                  transform: 'translateZ(0)',
                  backfaceVisibility: 'hidden',
                }}
                className={`w-full h-full pointer-events-none select-none ${effectiveFitClass}`}
              />
            </div>
          ) : isInteractive || isLivePreview ? (
            <div className="flex flex-col items-center justify-center text-white/60 gap-2 p-4 text-center">
              <span className="text-sm font-light">
                {imageError
                  ? 'Không tải được ảnh banner (link ảnh cũ bị lỗi hoặc đã hết hạn)'
                  : 'Chưa có hình ảnh hoặc video banner'}
              </span>
              <span className="text-xs text-white/40">
                Vui lòng tải lên 1 ảnh duy nhất để tự động tối ưu mọi thiết bị
              </span>
            </div>
          ) : null}
        </div>

        {/* Focal Point Marker when picking focal point in Admin */}
        {isInteractive && isFocalPointMode && (
          <div
            className="absolute z-30 pointer-events-none -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${resolvedFocal.x}%`, top: `${resolvedFocal.y}%` }}
          >
            <div className="w-7 h-7 rounded-full border-2 border-[#C59B27] bg-black/50 flex items-center justify-center shadow-lg">
              <Crosshair className="w-4 h-4 text-[#C59B27]" />
            </div>
          </div>
        )}

        {/* Audio Mute/Unmute toggle for video */}
        {isVideo && activeVideo && !youTubeId && !isLivePreview && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsMuted((prev) => !prev);
            }}
            className="absolute bottom-3 right-3 sm:bottom-5 sm:right-5 z-30 p-2 sm:px-3 sm:py-1.5 rounded-full bg-black/60 hover:bg-[#8B1E21] text-white backdrop-blur-md border border-white/20 transition-all duration-200 hover:scale-105 active:scale-95 shadow-xl flex items-center gap-1.5 text-xs"
            title={isMuted ? 'Bật âm thanh video' : 'Tắt tiếng video'}
            aria-label={isMuted ? 'Bật âm thanh video' : 'Tắt tiếng video'}
          >
            {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            <span className="text-[11px] hidden sm:inline font-medium">{isMuted ? 'Bật tiếng' : 'Tắt tiếng'}</span>
          </button>
        )}

        {/* 3. Optional Dark Overlay (OFF by default to preserve 100% original image colors) */}
        {overlay && (
          <div
            className="absolute inset-0 pointer-events-none z-10 transition-all duration-500"
            style={{
              backgroundColor: `rgba(0, 0, 0, ${(overlayOpacity ?? 30) / 100})`,
            }}
          />
        )}

        {/* 4. Overlaid Text (Tablet / Laptop / Desktop only, or when heightClassOverride is used) */}
        {hasText && !stackTextBelowOnMobile && (
          <div
            className={`absolute inset-0 z-20 flex flex-col justify-end text-white pointer-events-none ${typography.padding}`}
          >
            {renderTextBlock(false)}
          </div>
        )}

        {/* 5. Interactive Hints */}
        {isInteractive && showDragHint && (
          <div className="absolute bottom-2.5 right-2.5 z-30 pointer-events-none flex items-center gap-1.5 bg-black/75 backdrop-blur-md text-white px-2.5 py-1 rounded-full border border-white/20 text-[10.5px] shadow-lg">
            {isFocalPointMode ? (
              <>
                <Crosshair className="w-3 h-3 text-[#C59B27]" />
                <span>Nhấp lên ảnh để chọn tâm lấy nét ({resolvedFocal.x}%, {resolvedFocal.y}%)</span>
              </>
            ) : (
              <>
                <Move className="w-3 h-3 text-[#C59B27]" />
                <span>Kéo ảnh để căn góc · Lăn chuột để Zoom</span>
              </>
            )}
          </div>
        )}

        {/* 6. Live Drag Coordinates Badge */}
        {isInteractive && isDragging && (
          <div className="absolute top-3 left-3 z-30 pointer-events-none bg-[#8B1E21]/90 backdrop-blur-md text-white px-3 py-1 rounded-lg text-xs font-mono font-bold shadow-2xl border border-red-400">
            X: {activePosX}% · Y: {activePosY}%
          </div>
        )}
      </div>

      {/* MOBILE STACKED CONTENT BELOW IMAGE (Never covers the image on small screens) */}
      {stackTextBelowOnMobile && (
        <div className="bg-[#1E120D] px-4 py-4 border-t border-white/10 text-white">
          {renderTextBlock(true)}
        </div>
      )}
    </div>
  );
}
