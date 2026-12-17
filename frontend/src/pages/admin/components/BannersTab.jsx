import React, { useState, useEffect, useRef } from 'react';
import {
  Image as ImageIcon,
  Plus,
  Edit,
  Trash2,
  Loader2,
  UploadCloud,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Layers,
  Monitor,
  Laptop,
  Tablet,
  Smartphone,
  Maximize2,
  RotateCcw,
  Sparkles,
  Crosshair,
  X,
  Eye,
  Calendar,
  Clock,
  HelpCircle,
  ZoomIn,
  ZoomOut,
  Lock,
  Unlock,
  Move,
  Scan,
  AlertTriangle,
  Sliders,
  ChevronDown,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Check,
  Video,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import ConfirmModal from './ConfirmModal';
import BannerDisplay from '../../../components/BannerDisplay';
import {
  BANNER_BREAKPOINTS,
  DEVICE_KEYS,
  createDefaultDeviceSettings,
  normalizeDeviceSettings,
  resolveFocalPoint,
  useElementWidth,
} from '../../../components/bannerBreakpoints';

/**
 * DeviceFrame: Renders BannerDisplay inside a true-width viewport (1600 / 1280 / 768 / 390px)
 * scaled down proportionally so container-width breakpoints match the live site 100%.
 */
function DeviceFrame({ targetWidth, children }) {
  const wrapperRef = useRef(null);
  const innerRef = useRef(null);
  const availWidth = useElementWidth(wrapperRef);
  const [innerHeight, setInnerHeight] = useState(0);

  useEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    const updateH = () => {
      const h = el.offsetHeight || el.getBoundingClientRect().height || 0;
      if (h > 0) setInnerHeight(h);
    };
    updateH();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateH);
      ro.observe(el);
      return () => ro.disconnect();
    }
  }, [targetWidth, children]);

  const scale = availWidth > 0 ? Math.min(1, availWidth / targetWidth) : 0.4;

  return (
    <div
      ref={wrapperRef}
      className="w-full relative overflow-hidden"
      style={{ height: innerHeight > 0 ? `${Math.ceil(innerHeight * scale)}px` : 'auto' }}
    >
      <div
        ref={innerRef}
        style={{
          width: `${targetWidth}px`,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
      >
        {children}
      </div>
    </div>
  );
}

export default function BannersTab({ token }) {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('CREATE');
  const [editingId, setEditingId] = useState(null);

  // Initial Form State
  const initialFormData = {
    title: '',
    subtitle: '',
    description: '',
    linkText: '',
    linkUrl: '/bo-mau',
    secondaryLinkText: '',
    secondaryLinkUrl: '',
    imageUrl: '',
    mobileImageUrl: '',
    mediaType: 'image', // 'image' | 'video'
    videoUrl: '',
    mobileVideoUrl: '',
    videoAutoplay: true,
    videoMuted: true,
    videoLoop: true,
    position: 'HOME_HERO',
    badge: '',
    isActive: true,
    sortOrder: 1,
    scheduleType: 'NOW',
    startDate: '',
    endDate: '',
    overlay: false,
    overlayOpacity: 30,
    isPureImage: false,
    aspectRatio: null,
    customRatioWidth: 1920,
    customRatioHeight: 800,
    heightSize: 'LARGE',
    customHeight: '',
    zoomX: 100,
    zoomY: 100,
    positionX: 0,
    positionY: 0,
    focalPoint: { x: 50, y: 50 },
    fitMode: 'contain',
    bgStyle: 'blur',
    lockAspectRatio: true,
    deviceSettings: createDefaultDeviceSettings(),
  };

  const [formData, setFormData] = useState(initialFormData);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  // Upload Refs & States (Unified 1 upload for all devices)
  const desktopInputRef = useRef(null);
  const desktopVideoInputRef = useRef(null);
  const [uploadingDesktop, setUploadingDesktop] = useState(false);
  const [uploadingDesktopVideo, setUploadingDesktopVideo] = useState(false);

  // Image Natural Dimensions
  const [naturalImageDimensions, setNaturalImageDimensions] = useState({ width: 0, height: 0, ratio: 0 });

  // Preview & Interactive Settings ('desktop' | 'laptop' | 'tablet' | 'mobile')
  const [previewDevice, setPreviewDevice] = useState('desktop');
  const [showFocalPointPicker, setShowFocalPointPicker] = useState(false);
  const [showFullscreenPreview, setShowFullscreenPreview] = useState(false);

  // Delete Confirmation
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // Custom Ratio active tab
  const [isCustomRatio, setIsCustomRatio] = useState(false);

  // Helper Toast
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Fetch Banners from API
  const fetchBanners = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/banners/admin', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setBanners(data.data);
      }
    } catch (err) {
      console.error('Lỗi tải banner:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBanners();
  }, []);

  // Inspect natural image dimensions when single imageUrl changes
  useEffect(() => {
    const targetUrl = formData.imageUrl || formData.mobileImageUrl;
    if (!targetUrl) {
      setNaturalImageDimensions({ width: 0, height: 0, ratio: 0 });
      return;
    }

    const img = new Image();
    img.onload = () => {
      const nw = img.naturalWidth || 0;
      const nh = img.naturalHeight || 0;
      if (nw > 0 && nh > 0) {
        const naturalRatio = Number((nw / nh).toFixed(2));
        setNaturalImageDimensions({ width: nw, height: nh, ratio: naturalRatio });
      }
    };
    img.src = targetUrl;
  }, [formData.imageUrl, formData.mobileImageUrl]);

  // Keyboard shortcut ESC for fullscreen preview
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && showFullscreenPreview) {
        setShowFullscreenPreview(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showFullscreenPreview]);

  // Current active device settings helper
  const activeDeviceSettings =
    formData.deviceSettings?.[previewDevice] || {
      aspectRatio: null,
      zoomX: 100,
      zoomY: 100,
      positionX: 0,
      positionY: 0,
    };

  const updateCurrentDeviceSetting = (patch) => {
    setFormData((prev) => {
      const currentAll = prev.deviceSettings || createDefaultDeviceSettings();
      const nextDevice = { ...(currentAll[previewDevice] || {}), ...patch };
      return {
        ...prev,
        deviceSettings: {
          ...currentAll,
          [previewDevice]: nextDevice,
        },
      };
    });
  };

  // Zoom Controls (per selected device)
  const handleZoomStep = (delta) => {
    setFormData((prev) => {
      const currentAll = prev.deviceSettings || createDefaultDeviceSettings();
      const cur = currentAll[previewDevice] || { zoomX: 100, zoomY: 100 };
      const nextZoom = Math.min(Math.max((cur.zoomX || 100) + delta, 50), 250);
      const nextDevice =
        prev.lockAspectRatio !== false
          ? { ...cur, zoomX: nextZoom, zoomY: nextZoom }
          : { ...cur, zoomX: nextZoom };
      return {
        ...prev,
        deviceSettings: { ...currentAll, [previewDevice]: nextDevice },
      };
    });
  };

  const handleZoomAxisChange = (axis, val) => {
    const num = Math.min(Math.max(Number(val) || 100, 50), 250);
    setFormData((prev) => {
      const currentAll = prev.deviceSettings || createDefaultDeviceSettings();
      const cur = currentAll[previewDevice] || { zoomX: 100, zoomY: 100 };
      const nextDevice =
        prev.lockAspectRatio !== false
          ? { ...cur, zoomX: num, zoomY: num }
          : { ...cur, [axis]: num };
      return {
        ...prev,
        deviceSettings: { ...currentAll, [previewDevice]: nextDevice },
      };
    });
  };

  // Reset current device or all devices
  const handleResetAdjustments = () => {
    updateCurrentDeviceSetting({
      aspectRatio: null,
      zoomX: 100,
      zoomY: 100,
      positionX: 0,
      positionY: 0,
    });
    setFormData((prev) => ({
      ...prev,
      focalPoint: { x: 50, y: 50 },
      lockAspectRatio: true,
    }));
    showToast(`Đã đặt lại căn chỉnh cho ${BANNER_BREAKPOINTS[previewDevice].label} về tự động!`);
  };

  // Tự động căn vừa trên tất cả mọi thiết bị (Mobile, Tablet, Laptop, Desktop)
  const handleAutoSmartFit = () => {
    setFormData((prev) => ({
      ...prev,
      fitMode: 'contain',
      aspectRatio: null,
      zoomX: 100,
      zoomY: 100,
      positionX: 0,
      positionY: 0,
      focalPoint: { x: 50, y: 50 },
      lockAspectRatio: true,
      deviceSettings: createDefaultDeviceSettings(),
    }));
    setIsCustomRatio(false);
    setShowFocalPointPicker(false);
    showToast('Đã bật chế độ Tự động căn vừa cho mọi thiết bị (Mobile, Tablet, Laptop, Desktop)!');
  };

  // Căn nhanh các hướng (tính theo % khung trên thiết bị đang chọn)
  const handleAlign = (type) => {
    switch (type) {
      case 'center':
        updateCurrentDeviceSetting({ positionX: 0, positionY: 0 });
        setFormData((prev) => ({ ...prev, focalPoint: { x: 50, y: 50 } }));
        break;
      case 'left':
        updateCurrentDeviceSetting({ positionX: -12 });
        setFormData((prev) => ({ ...prev, focalPoint: { x: 15, y: 50 } }));
        break;
      case 'right':
        updateCurrentDeviceSetting({ positionX: 12 });
        setFormData((prev) => ({ ...prev, focalPoint: { x: 85, y: 50 } }));
        break;
      case 'top':
        updateCurrentDeviceSetting({ positionY: -12 });
        setFormData((prev) => ({ ...prev, focalPoint: { x: 50, y: 15 } }));
        break;
      case 'bottom':
        updateCurrentDeviceSetting({ positionY: 12 });
        setFormData((prev) => ({ ...prev, focalPoint: { x: 50, y: 85 } }));
        break;
      default:
        break;
    }
  };

  // Xử lý Custom Aspect Ratio cho thiết bị đang chọn
  const handleCustomRatioChange = (w, h) => {
    const numW = Math.max(Number(w) || 1, 1);
    const numH = Math.max(Number(h) || 1, 1);
    const calculatedRatio = Number((numW / numH).toFixed(2));
    setFormData((prev) => {
      const currentAll = prev.deviceSettings || createDefaultDeviceSettings();
      return {
        ...prev,
        customRatioWidth: numW,
        customRatioHeight: numH,
        aspectRatio: calculatedRatio,
        deviceSettings: {
          ...currentAll,
          [previewDevice]: { ...(currentAll[previewDevice] || {}), aspectRatio: calculatedRatio },
        },
      };
    });
  };

  // Mở modal tạo mới
  const handleOpenCreate = () => {
    setModalMode('CREATE');
    setEditingId(null);
    setFormData({
      ...initialFormData,
      deviceSettings: createDefaultDeviceSettings(),
      sortOrder: banners.length + 1,
    });
    setFormError(null);
    setPreviewDevice('desktop');
    setShowFocalPointPicker(false);
    setIsCustomRatio(false);
    setIsModalOpen(true);
  };

  // Mở modal chỉnh sửa
  const handleOpenEdit = (b) => {
    setModalMode('EDIT');
    setEditingId(b._id);
    const normalizedDs = normalizeDeviceSettings(b);
    const resolvedFp = resolveFocalPoint(b.focalPoint);

    setFormData({
      title: b.title || '',
      subtitle: b.subtitle || '',
      description: b.description || '',
      linkText: b.linkText || '',
      linkUrl: b.linkUrl || '',
      secondaryLinkText: b.secondaryLinkText || '',
      secondaryLinkUrl: b.secondaryLinkUrl || '',
      imageUrl: b.imageUrl || b.mobileImageUrl || '',
      mobileImageUrl: b.mobileImageUrl || '',
      mediaType: b.mediaType || (b.videoUrl ? 'video' : 'image'),
      videoUrl: b.videoUrl || b.mobileVideoUrl || '',
      mobileVideoUrl: b.mobileVideoUrl || '',
      videoAutoplay: b.videoAutoplay !== false,
      videoMuted: b.videoMuted !== false,
      videoLoop: b.videoLoop !== false,
      position: b.position || 'HOME_HERO',
      badge: b.badge || '',
      isActive: b.isActive !== false,
      sortOrder: b.sortOrder || 1,
      scheduleType: b.scheduleType || 'NOW',
      startDate: b.startDate ? new Date(b.startDate).toISOString().slice(0, 16) : '',
      endDate: b.endDate ? new Date(b.endDate).toISOString().slice(0, 16) : '',
      overlay: Boolean(b.overlay),
      overlayOpacity: b.overlayOpacity !== undefined ? Number(b.overlayOpacity) : 30,
      isPureImage: Boolean(b.isPureImage),
      aspectRatio: b.aspectRatio || null,
      customRatioWidth: b.customRatioWidth || 1920,
      customRatioHeight: b.customRatioHeight || 800,
      heightSize: b.heightSize || 'LARGE',
      customHeight: b.customHeight || '',
      zoomX: b.zoomX !== undefined ? Number(b.zoomX) : 100,
      zoomY: b.zoomY !== undefined ? Number(b.zoomY) : 100,
      positionX: b.positionX !== undefined ? Number(b.positionX) : 0,
      positionY: b.positionY !== undefined ? Number(b.positionY) : 0,
      focalPoint: resolvedFp,
      fitMode: b.fitMode || 'contain',
      bgStyle: b.bgStyle || 'blur',
      lockAspectRatio: (normalizedDs.desktop?.zoomX ?? 100) === (normalizedDs.desktop?.zoomY ?? 100),
      deviceSettings: normalizedDs,
    });
    setIsCustomRatio(false);
    setFormError(null);
    setPreviewDevice('desktop');
    setShowFocalPointPicker(false);
    setIsModalOpen(true);
  };

  // Nén thông minh chỉ khi file > 3.2MB để tránh lỗi giới hạn 4.5MB của Vercel Serverless nhưng vẫn giữ độ nét cao (tối đa 1920px)
  const prepareImageForUpload = async (file) => {
    const MAX_BYTES = 3.2 * 1024 * 1024;
    if (
      file.size <= MAX_BYTES ||
      file.type === 'image/gif' ||
      file.type === 'image/svg+xml'
    ) {
      return file;
    }

    return new Promise((resolve) => {
      const img = new Image();
      const tempUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(tempUrl);
        const maxW = 1920;
        const scale = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
        const targetW = Math.round(img.naturalWidth * scale);
        const targetH = Math.round(img.naturalHeight * scale);

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, targetW, targetH);

        const tryExport = (quality) => {
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                resolve(file);
                return;
              }
              if (blob.size > MAX_BYTES && quality > 0.72) {
                tryExport(Number((quality - 0.1).toFixed(2)));
                return;
              }
              const baseName = file.name.replace(/\.[^.]+$/, '') || 'banner';
              resolve(new File([blob], `${baseName}.webp`, { type: 'image/webp' }));
            },
            'image/webp',
            quality
          );
        };
        tryExport(0.92);
      };
      img.onerror = () => {
        URL.revokeObjectURL(tempUrl);
        resolve(file);
      };
      img.src = tempUrl;
    });
  };

  // Upload 1 ảnh duy nhất cho mọi thiết bị — chỉ lưu URL vĩnh viễn từ máy chủ, tuyệt đối không lưu link tạm blob:
  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'image/svg+xml'];
    if (!validTypes.includes(file.type) && !file.name.match(/\.(jpg|jpeg|png|webp|gif|avif|svg)$/i)) {
      setFormError('Định dạng không hỗ trợ! Vui lòng chọn ảnh JPG, PNG, WEBP, GIF hoặc AVIF.');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setFormError('Ảnh vượt quá 15MB. Vui lòng chọn ảnh nhẹ hơn.');
      return;
    }

    setFormError(null);
    try {
      setUploadingDesktop(true);
      const readyFile = await prepareImageForUpload(file);

      const uploadData = new FormData();
      uploadData.append('image', readyFile);

      const res = await fetch('/api/banners/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: uploadData,
      });

      let data = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      const uploadedUrl = data?.imageUrl || data?.url || data?.data?.imageUrl || data?.data?.url;

      if (res.ok && data?.success && uploadedUrl && !String(uploadedUrl).startsWith('blob:')) {
        setFormData((prev) => ({
          ...prev,
          imageUrl: uploadedUrl,
          mobileImageUrl: '',
          fitMode: 'contain',
          aspectRatio: null,
          deviceSettings: createDefaultDeviceSettings(),
          focalPoint: { x: 50, y: 50 },
        }));
        showToast('Đã tải ảnh lên máy chủ thành công! Tự động tối ưu trên mọi thiết bị.');
      } else {
        setFormError(data?.message || `Tải ảnh thất bại (mã ${res.status}). Vui lòng thử lại.`);
      }
    } catch (err) {
      console.error('Lỗi upload banner:', err);
      setFormError('Không thể kết nối đến máy chủ khi tải ảnh. Vui lòng kiểm tra mạng và thử lại.');
    } finally {
      setUploadingDesktop(false);
      if (desktopInputRef.current) desktopInputRef.current.value = '';
    }
  };

  // Upload 1 video duy nhất cho mọi thiết bị (MP4, WEBM, MOV) — tuyệt đối không lưu link tạm blob:
  const handleVideoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 14 * 1024 * 1024) {
      setFormError('Video tải trực tiếp tối đa 14MB (với video dài hơn, vui lòng dán link YouTube hoặc MP4 trực tiếp).');
      return;
    }

    setFormError(null);
    setUploadingDesktopVideo(true);

    try {
      const uploadData = new FormData();
      uploadData.append('image', file);

      const res = await fetch('/api/banners/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: uploadData,
      });

      let data = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      const uploadedUrl = data?.videoUrl || data?.url || data?.imageUrl || data?.data?.videoUrl || data?.data?.url;

      if (res.ok && data?.success && uploadedUrl && !String(uploadedUrl).startsWith('blob:')) {
        setFormData((prev) => ({
          ...prev,
          mediaType: 'video',
          videoUrl: uploadedUrl,
          mobileVideoUrl: '',
        }));
        showToast('Đã tải video lên thành công!');
      } else {
        setFormError(data?.message || `Tải video thất bại (mã ${res.status}).`);
      }
    } catch (err) {
      console.error('Lỗi upload video:', err);
      setFormError('Không thể kết nối đến máy chủ khi tải video.');
    } finally {
      setUploadingDesktopVideo(false);
      if (desktopVideoInputRef.current) desktopVideoInputRef.current.value = '';
    }
  };

  // Submit banner to API
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (uploadingDesktop || uploadingDesktopVideo) {
      setFormError('Đang tải file lên máy chủ, vui lòng chờ hoàn tất trước khi lưu.');
      return;
    }

    // Tiêu đề bắt buộc nếu không ở chế độ thuần ảnh
    if (!formData.title.trim() && !formData.isPureImage) {
      setFormError('Vui lòng nhập tiêu đề banner hoặc bật chế độ "Banner ảnh thuần"');
      return;
    }

    // Kiểm tra media bắt buộc và chặn tuyệt đối link tạm blob:
    if (formData.mediaType === 'video') {
      if (!formData.videoUrl.trim() && !formData.imageUrl.trim()) {
        setFormError('Vui lòng tải lên video hoặc dán đường dẫn video cho banner');
        return;
      }
      if (/^blob:/i.test(formData.videoUrl) || /^blob:/i.test(formData.imageUrl)) {
        setFormError('Video/Ảnh hiện tại là link tạm chưa lưu được lên máy chủ. Vui lòng tải lại file.');
        return;
      }
    } else {
      if (!formData.imageUrl.trim()) {
        setFormError('Vui lòng tải lên ảnh cho banner');
        return;
      }
      if (/^blob:/i.test(formData.imageUrl)) {
        setFormError('Ảnh hiện tại là link tạm (blob) sẽ bị mất khi tải lại trang. Vui lòng bấm tải lại ảnh lên.');
        return;
      }
    }

    try {
      setSubmitting(true);
      setFormError(null);

      const currentDs = formData.deviceSettings || createDefaultDeviceSettings();
      const desktopDs = currentDs.desktop || {};
      const payload = {
        ...formData,
        // Đồng bộ 1 ảnh/video chung nếu admin đã upload ảnh chung
        mobileImageUrl: formData.mobileImageUrl || '',
        mobileVideoUrl: formData.mobileVideoUrl || '',
        // Giữ đồng bộ các trường top-level từ desktop để tương thích ngược
        aspectRatio: desktopDs.aspectRatio ?? formData.aspectRatio ?? null,
        zoomX: desktopDs.zoomX ?? formData.zoomX ?? 100,
        zoomY: desktopDs.zoomY ?? formData.zoomY ?? 100,
        positionX: desktopDs.positionX ?? formData.positionX ?? 0,
        positionY: desktopDs.positionY ?? formData.positionY ?? 0,
        // Nếu là banner ảnh thuần mà chưa có tiêu đề thì gán tiêu đề mặc định
        title: formData.title.trim() || 'Banner Ảnh Thuần',
        startDate: formData.startDate ? new Date(formData.startDate) : null,
        endDate: formData.endDate ? new Date(formData.endDate) : null,
      };

      const url = modalMode === 'CREATE' ? '/api/banners/admin' : `/api/banners/admin/${editingId}`;
      const method = modalMode === 'CREATE' ? 'POST' : 'PUT';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const result = await res.json();

      if (result.success) {
        setIsModalOpen(false);
        fetchBanners();
        showToast(modalMode === 'CREATE' ? 'Đã tạo banner mới thành công!' : 'Đã cập nhật banner thành công!');
      } else {
        setFormError(result.message || 'Lỗi khi lưu banner');
      }
    } catch (err) {
      console.error('Lỗi submit banner:', err);
      setFormError('Lỗi kết nối máy chủ');
    } finally {
      setSubmitting(false);
    }
  };

  // Toggle active banner
  const handleToggleActive = async (id) => {
    try {
      const res = await fetch(`/api/banners/admin/${id}/toggle`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await res.json();
      if (result.success) {
        fetchBanners();
        showToast(result.message || 'Đã thay đổi trạng thái banner');
      }
    } catch (err) {
      console.error('Lỗi toggle banner:', err);
    }
  };

  // Delete banner
  const handleConfirmDelete = async () => {
    try {
      const res = await fetch(`/api/banners/admin/${deletingId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await res.json();
      if (result.success) {
        setDeleteConfirmOpen(false);
        setDeletingId(null);
        fetchBanners();
        showToast('Đã xóa banner thành công');
      } else {
        alert(result.message || 'Không thể xóa banner');
      }
    } catch (err) {
      console.error('Lỗi xóa banner:', err);
    }
  };

  // Simulation device widths using BANNER_BREAKPOINTS
  const deviceConfig = BANNER_BREAKPOINTS;

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-[100] bg-emerald-800 text-white px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 text-xs font-semibold animate-slideUp">
          <CheckCircle2 className="w-4 h-4 text-emerald-300" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#8B1E21]" />
            <h2 className="text-lg font-bold text-gray-900">CMS Banner Trang Chủ</h2>
            <span className="text-[11px] bg-amber-50 text-[#8C6D18] border border-amber-200 px-2 py-0.5 rounded-full font-semibold">
              Live Preview Chuẩn 100%
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Hệ thống quản lý, cắt crop trực tiếp, căn chỉnh tỉ lệ và live preview thời gian thực cho trang chủ Phố Hàng Mã.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-[#8B1E21] hover:bg-[#A32427] text-white text-xs font-bold rounded-xl shadow-sm hover:shadow-md transition-all active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm Banner Mới</span>
        </button>
      </div>

      {/* Grid Danh Sách Banner Hiện Có */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {loading ? (
          <div className="col-span-2 py-16 text-center text-gray-400">
            <Loader2 className="w-7 h-7 animate-spin text-[#8B1E21] mx-auto mb-2" />
            <span className="text-xs font-medium">Đang tải danh sách banner...</span>
          </div>
        ) : banners.length === 0 ? (
          <div className="col-span-2 py-12 text-center text-gray-400 bg-white rounded-2xl border border-gray-200">
            Chưa có banner nào được tạo. Nhấp "Thêm Banner Mới" để bắt đầu.
          </div>
        ) : (
          banners.map((b) => (
            <div
              key={b._id}
              className={`bg-white rounded-2xl border shadow-xs overflow-hidden flex flex-col justify-between transition-all group ${
                b.isActive ? 'border-gray-200 hover:border-amber-500 hover:shadow-md' : 'border-gray-200 opacity-65'
              }`}
            >
              {/* Thumbnail hiển thị theo đúng logic render chuẩn */}
              <div className="relative h-48 bg-[#1E120D] overflow-hidden">
                <BannerDisplay
                  banner={b}
                  device="DESKTOP"
                  isInteractive={false}
                  isLivePreview={true}
                  aspectRatioOverride={2.63}
                  heightClassOverride="h-full w-full"
                  showDragHint={false}
                />

                {/* Status Badges on card */}
                <div className="absolute top-3 inset-x-3 z-30 flex items-center justify-between pointer-events-none">
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#8B1E21] text-white shadow-md uppercase tracking-wider">
                    {b.position === 'HOME_HERO' ? 'Đầu Trang (Hero)' : 'Giữa Trang (Middle)'}
                  </span>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleActive(b._id);
                    }}
                    className={`pointer-events-auto px-2.5 py-1 rounded-full text-[10.5px] font-bold shadow-md transition-all ${
                      b.isActive
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-gray-700 hover:bg-gray-800 text-gray-200'
                    }`}
                  >
                    {b.isActive ? '● Đang hiển thị' : '○ Tạm ẩn'}
                  </button>
                </div>
              </div>

              {/* Thông số chi tiết & Thao tác */}
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-serif font-bold text-sm text-gray-900 line-clamp-1">
                    {b.isPureImage ? '🖼️ [Ảnh thuần] ' : ''}
                    {b.title || 'Banner không tiêu đề'}
                  </h4>
                  <span className="text-[11px] font-mono text-gray-400">Thứ tự: {b.sortOrder || 1}</span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                  <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded font-medium">
                    ✨ Tự động mọi thiết bị
                  </span>
                  <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded font-mono">
                    Tỷ lệ: {b.aspectRatio ? `${Number(b.aspectRatio).toFixed(2)}:1` : 'Tự động'}
                  </span>
                  <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded">
                    Fit: {b.fitMode || 'contain'}
                  </span>
                  {b.overlay && (
                    <span className="bg-purple-50 text-purple-700 px-2 py-0.5 rounded font-medium">
                      Overlay: {b.overlayOpacity ?? 30}%
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs text-gray-500">
                  <div className="truncate max-w-[200px] text-[11px]">
                    {b.isPureImage ? (
                      <span className="text-gray-400 italic">Chế độ ảnh sản phẩm thuần</span>
                    ) : (
                      <span>Nút chính: <strong className="text-gray-700">{b.linkText || 'Không có nút'}</strong></span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEdit(b)}
                      className="p-1.5 text-[#8B1E21] hover:bg-red-50 rounded-lg transition-colors"
                      title="Chỉnh sửa banner"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        setDeletingId(b._id);
                        setDeleteConfirmOpen(true);
                      }}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      title="Xóa banner"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* ========================================================
          MODAL CHỈNH SỬA / THÊM BANNER CHUYÊN NGHIỆP (CMS BANNER)
         ======================================================== */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-7xl w-full max-h-[96vh] flex flex-col border border-gray-200 overflow-hidden">
            {/* Header Modal */}
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-white">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#8B1E21] text-white flex items-center justify-center font-bold text-sm shadow-sm">
                  {modalMode === 'CREATE' ? '+' : '✎'}
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 leading-tight">
                    {modalMode === 'CREATE' ? 'Thêm Banner Mới' : 'Chỉnh Sửa Banner Trang Chủ'}
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Live Preview thời gian thực · Cắt kéo trực tiếp trên ảnh · Đồng bộ 100% trang chủ
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowFullscreenPreview(true)}
                  className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-lg transition-colors"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Xem Toàn Màn Hình</span>
                </button>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body: 2 Cột chuẩn Responsive (Trái: Form Controls / Phải: Live Interactive Preview) */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-gray-50/50">
              {formError && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-medium flex items-center gap-2">
                  <XCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* ====================================================
                    CỘT TRÁI (COL 1-6): FORM THIẾT LẬP CHI TIẾT
                   ==================================================== */}
                <div className="lg:col-span-6 space-y-6">
                  {/* 1. NỘI DUNG BANNER */}
                  <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4">
                    <div className="flex items-center justify-between border-b pb-2.5">
                      <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-red-100 text-[#8B1E21] flex items-center justify-center text-[11px]">1</span>
                        <span>Nội Dung Banner</span>
                      </h4>

                      {/* CHẾ ĐỘ BANNER ẢNH THUẦN (Requirement 12) */}
                      <label className="flex items-center gap-2 cursor-pointer bg-amber-50 hover:bg-amber-100/70 border border-amber-200 px-2.5 py-1 rounded-lg transition-colors">
                        <input
                          type="checkbox"
                          checked={formData.isPureImage}
                          onChange={(e) => {
                            const isPure = e.target.checked;
                            setFormData((prev) => ({
                              ...prev,
                              isPureImage: isPure,
                              // Nếu bật ảnh thuần thì mặc định tắt overlay để ảnh sản phẩm sáng trong trẻo
                              overlay: isPure ? false : prev.overlay,
                            }));
                          }}
                          className="rounded text-[#8B1E21] focus:ring-[#8B1E21]"
                        />
                        <span className="text-[11px] font-bold text-[#8C6D18]">
                          Banner ảnh thuần (Ẩn toàn bộ chữ & nút)
                        </span>
                      </label>
                    </div>

                    {formData.isPureImage ? (
                      <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-xl text-xs text-amber-900 leading-relaxed">
                        ✨ <strong>Chế độ Ảnh thuần đang bật:</strong> Tiêu đề, mô tả, nút bấm và lớp phủ tối sẽ được ẩn đi để tôn vinh trọn vẹn bức ảnh nghệ nhân và không gian thực tế.
                      </div>
                    ) : (
                      <>
                        {/* Tiêu đề banner */}
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 mb-1">
                            Tiêu đề banner *
                          </label>
                          <input
                            type="text"
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            placeholder="VD: Đặt Bộ Mẫu Đàn Tràng – Tiết Kiệm Đến 25%"
                            className="w-full px-3.5 py-2 text-xs border border-gray-300 rounded-xl focus:outline-none focus:border-[#8B1E21] focus:ring-1 focus:ring-[#8B1E21]"
                          />
                        </div>

                        {/* Phụ đề (badge nhỏ phía trên tiêu đề) */}
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 mb-1">
                            Phụ đề / Huy hiệu nổi bật (Badge)
                          </label>
                          <input
                            type="text"
                            value={formData.subtitle}
                            onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                            placeholder="VD: DI SẢN THỦ CÔNG THĂNG LONG · CHUẨN KHOA NGHI"
                            className="w-full px-3.5 py-2 text-xs border border-gray-300 rounded-xl focus:outline-none focus:border-[#8B1E21]"
                          />
                        </div>

                        {/* Mô tả chi tiết */}
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 mb-1">
                            Mô tả ngắn gọn
                          </label>
                          <textarea
                            rows="2"
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            placeholder="Mô tả sản phẩm, chất liệu nan giang, giấy dó truyền thống..."
                            className="w-full px-3.5 py-2 text-xs border border-gray-300 rounded-xl focus:outline-none focus:border-[#8B1E21]"
                          />
                        </div>

                        {/* Nút 1 & Nút 2 (Requirement 11: Nếu rỗng thì hoàn toàn không render nút rỗng) */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <div className="space-y-1.5 p-3 bg-gray-50 rounded-xl border border-gray-200">
                            <span className="text-[11px] font-bold text-gray-800">Nút Chính 1</span>
                            <input
                              type="text"
                              value={formData.linkText}
                              onChange={(e) => setFormData({ ...formData, linkText: e.target.value })}
                              placeholder="Chữ nút (VD: Xem Ngay)"
                              className="w-full px-2.5 py-1.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-[#8B1E21] bg-white"
                            />
                            <input
                              type="text"
                              value={formData.linkUrl}
                              onChange={(e) => setFormData({ ...formData, linkUrl: e.target.value })}
                              placeholder="Đường dẫn (VD: /bo-mau)"
                              className="w-full px-2.5 py-1.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-[#8B1E21] bg-white"
                            />
                          </div>

                          <div className="space-y-1.5 p-3 bg-gray-50 rounded-xl border border-gray-200">
                            <span className="text-[11px] font-bold text-gray-800">Nút Phụ 2 (Tùy chọn)</span>
                            <input
                              type="text"
                              value={formData.secondaryLinkText}
                              onChange={(e) => setFormData({ ...formData, secondaryLinkText: e.target.value })}
                              placeholder="Chữ nút (VD: Xem thêm)"
                              className="w-full px-2.5 py-1.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-[#8B1E21] bg-white"
                            />
                            <input
                              type="text"
                              value={formData.secondaryLinkUrl}
                              onChange={(e) => setFormData({ ...formData, secondaryLinkUrl: e.target.value })}
                              placeholder="Đường dẫn (VD: /lien-he)"
                              className="w-full px-2.5 py-1.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-[#8B1E21] bg-white"
                            />
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  {/* 2. HÌNH ẢNH / VIDEO BANNER (1 LẦN ĐĂNG DÙNG CHO MỌI THIẾT BỊ) */}
                  <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4">
                    <div className="flex items-center justify-between border-b pb-2.5">
                      <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-red-100 text-[#8B1E21] flex items-center justify-center text-[11px]">2</span>
                        <span>Hình Ảnh / Video Banner (Tự Động Mọi Thiết Bị)</span>
                      </h4>
                      {naturalImageDimensions.width > 0 && formData.mediaType !== 'video' && (
                        <span className="text-[11px] font-mono text-gray-500">
                          {naturalImageDimensions.width} × {naturalImageDimensions.height}px ({naturalImageDimensions.ratio}:1)
                        </span>
                      )}
                    </div>

                    {/* Media Type Switcher: Ảnh vs Video */}
                    <div className="flex items-center gap-2 p-1 bg-gray-100 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setFormData((p) => ({ ...p, mediaType: 'image' }))}
                        className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                          formData.mediaType !== 'video'
                            ? 'bg-white text-gray-900 shadow-xs'
                            : 'text-gray-500 hover:text-gray-900'
                        }`}
                      >
                        <ImageIcon size={15} />
                        <span>Hình Ảnh (Mặc định)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData((p) => ({ ...p, mediaType: 'video' }))}
                        className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                          formData.mediaType === 'video'
                            ? 'bg-[#8B1E21] text-white shadow-xs'
                            : 'text-gray-500 hover:text-gray-900'
                        }`}
                      >
                        <Video size={15} />
                        <span>Video Nền (MP4 / WebM / YouTube)</span>
                      </button>
                    </div>

                    {/* GIAO DIỆN KHI CHỌN HÌNH ẢNH: CHỈ 1 UPLOAD DUY NHẤT */}
                    {formData.mediaType !== 'video' ? (
                      <div className="space-y-3">
                        <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-start gap-2">
                          <Sparkles className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                          <span>
                            <strong>Chỉ cần đăng 1 ảnh duy nhất:</strong> Hệ thống tự động căn kích thước & tỉ lệ hiển thị sắc nét, không bị cắt hay méo hình trên cả Điện thoại, Tablet, Laptop và Desktop.
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-semibold text-gray-700">
                              Ảnh Banner *
                            </label>
                            <span className="text-[10.5px] text-gray-400">Hỗ trợ JPG, PNG, WEBP, AVIF (Tối đa 10MB)</span>
                          </div>

                          <input
                            type="file"
                            ref={desktopInputRef}
                            onChange={handleUpload}
                            accept="image/*"
                            className="hidden"
                          />

                          <div
                            onClick={() => desktopInputRef.current?.click()}
                            className={`relative border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[140px] overflow-hidden ${
                              formData.imageUrl
                                ? 'border-emerald-300 bg-emerald-50/20 hover:border-emerald-400'
                                : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50'
                            }`}
                          >
                            {uploadingDesktop ? (
                              <div className="flex flex-col items-center gap-1.5">
                                <Loader2 className="w-7 h-7 text-[#8B1E21] animate-spin" />
                                <span className="text-xs text-gray-500">Đang tải ảnh lên...</span>
                              </div>
                            ) : formData.imageUrl ? (
                              <div className="space-y-2 w-full">
                                {/^blob:/i.test(formData.imageUrl) ? (
                                  <div className="p-3 bg-rose-50 border border-rose-300 rounded-lg text-rose-700 text-xs font-semibold">
                                    ⚠️ Ảnh cũ bị lưu dưới dạng link tạm (blob) nên bị mất khi tải lại trang. Vui lòng bấm vào đây để tải lại ảnh lên (sẽ lưu vĩnh viễn).
                                  </div>
                                ) : (
                                  <div className="h-24 w-full rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center border border-gray-200">
                                    <img
                                      src={formData.imageUrl}
                                      alt="Banner Preview"
                                      className="h-full w-full object-contain"
                                    />
                                  </div>
                                )}
                                <div className="text-xs font-semibold text-emerald-700 flex items-center justify-center gap-1">
                                  <Check className="w-4 h-4" />
                                  <span>Nhấp để thay ảnh khác (Dùng chung mọi thiết bị)</span>
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-1.5 text-gray-500">
                                <UploadCloud className="w-8 h-8 mx-auto text-gray-400" />
                                <div className="text-xs font-semibold">Bấm để chọn ảnh tải lên</div>
                                <div className="text-[11px] text-gray-400">Tự động căn vừa mọi màn hình điện thoại & máy tính</div>
                              </div>
                            )}
                          </div>

                          {formData.mobileImageUrl && (
                            <div className="flex items-center justify-between p-2.5 bg-blue-50 border border-blue-200 rounded-xl text-[11px] text-blue-800">
                              <span>Banner này trước đây có lưu kèm ảnh Mobile riêng.</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setFormData((prev) => ({ ...prev, mobileImageUrl: '' }));
                                  showToast('Đã đồng bộ dùng chung 1 ảnh duy nhất cho mọi thiết bị!');
                                }}
                                className="font-bold text-[#8B1E21] underline hover:no-underline ml-2 shrink-0"
                              >
                                Dùng 1 ảnh chung
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      /* GIAO DIỆN KHI CHỌN VIDEO NỀN: 1 VIDEO DUY NHẤT */
                      <div className="space-y-4 pt-1">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-semibold text-gray-700">Video Banner *</label>
                            <span className="text-[10px] text-gray-400">MP4, WEBM, MOV (Tối đa 60MB)</span>
                          </div>

                          <input
                            type="file"
                            ref={desktopVideoInputRef}
                            onChange={handleVideoUpload}
                            accept="video/mp4,video/webm,video/quicktime,video/*"
                            className="hidden"
                          />

                          <div
                            onClick={() => desktopVideoInputRef.current?.click()}
                            className={`relative border-2 border-dashed rounded-xl p-3 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[120px] overflow-hidden ${
                              formData.videoUrl
                                ? 'border-emerald-300 bg-emerald-50/20 hover:border-emerald-400'
                                : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50'
                            }`}
                          >
                            {uploadingDesktopVideo ? (
                              <div className="flex flex-col items-center gap-1">
                                <Loader2 className="w-6 h-6 text-[#8B1E21] animate-spin" />
                                <span className="text-[11px] text-gray-500">Đang nạp video...</span>
                              </div>
                            ) : formData.videoUrl ? (
                              <div className="space-y-1.5 w-full">
                                <div className="h-20 w-full rounded-lg overflow-hidden bg-black flex items-center justify-center border border-gray-200 relative">
                                  <video src={formData.videoUrl} className="h-full w-full object-contain" muted />
                                  <Play className="w-6 h-6 text-white absolute inset-auto drop-shadow-md" />
                                </div>
                                <div className="text-[11px] font-semibold text-emerald-700 flex items-center justify-center gap-1">
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Đã có video · Bấm để đổi file</span>
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-1 text-gray-500">
                                <UploadCloud className="w-6 h-6 mx-auto text-gray-400" />
                                <div className="text-xs font-semibold">Tải lên Video Banner</div>
                                <div className="text-[10px] text-gray-400">Hỗ trợ MP4, WebM, MOV · Tự động co giãn mọi thiết bị</div>
                              </div>
                            )}
                          </div>

                          <div className="pt-1">
                            <input
                              type="text"
                              value={formData.videoUrl}
                              onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value, mobileVideoUrl: '' })}
                              placeholder="Hoặc dán URL file MP4 / link YouTube..."
                              className="w-full px-2.5 py-1.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-[#8B1E21] bg-white font-mono"
                            />
                          </div>
                        </div>

                        {/* Ảnh Bìa Đại Diện (Poster Thumbnail) */}
                        <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-gray-800">Ảnh Bìa Đại Diện (Poster)</span>
                            <span className="text-[10.5px] text-gray-500">Hiển thị trước khi video chạy</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <input
                              type="text"
                              value={formData.imageUrl}
                              onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                              placeholder="Dán link ảnh bìa đại diện (Poster URL)..."
                              className="flex-1 px-2.5 py-1.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:border-[#8B1E21] bg-white"
                            />
                            <input
                              type="file"
                              ref={desktopInputRef}
                              onChange={handleUpload}
                              accept="image/*"
                              className="hidden"
                            />
                            <button
                              type="button"
                              onClick={() => desktopInputRef.current?.click()}
                              className="px-3 py-1.5 text-xs font-medium bg-white border border-gray-300 rounded-lg hover:bg-gray-100 flex items-center gap-1.5 shrink-0"
                            >
                              <UploadCloud size={14} />
                              <span>Chọn ảnh bìa</span>
                            </button>
                          </div>
                        </div>

                        {/* Video Settings Toggles */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                          <label className="flex items-center gap-2 p-2.5 bg-gray-50 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-100 transition-colors">
                            <input
                              type="checkbox"
                              checked={formData.videoAutoplay}
                              onChange={(e) => setFormData({ ...formData, videoAutoplay: e.target.checked })}
                              className="w-4 h-4 text-[#8B1E21] rounded"
                            />
                            <span className="text-xs font-medium text-gray-700">Tự động phát</span>
                          </label>

                          <label className="flex items-center gap-2 p-2.5 bg-gray-50 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-100 transition-colors">
                            <input
                              type="checkbox"
                              checked={formData.videoMuted}
                              onChange={(e) => setFormData({ ...formData, videoMuted: e.target.checked })}
                              className="w-4 h-4 text-[#8B1E21] rounded"
                            />
                            <span className="text-xs font-medium text-gray-700">Tắt tiếng mặc định</span>
                          </label>

                          <label className="flex items-center gap-2 p-2.5 bg-gray-50 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-100 transition-colors">
                            <input
                              type="checkbox"
                              checked={formData.videoLoop}
                              onChange={(e) => setFormData({ ...formData, videoLoop: e.target.checked })}
                              className="w-4 h-4 text-[#8B1E21] rounded"
                            />
                            <span className="text-xs font-medium text-gray-700">Lặp lại vô tận</span>
                          </label>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 3. TỶ LỆ & CHIỀU CAO KHUNG BANNER (TỰ ĐỘNG THEO THIẾT BỊ) */}
                  <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4">
                    <div className="flex items-center justify-between border-b pb-2.5">
                      <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-red-100 text-[#8B1E21] flex items-center justify-center text-[11px]">3</span>
                        <span>Tỷ Lệ Khung ({deviceConfig[previewDevice].label}) & Chiều Cao</span>
                      </h4>
                      <span className="text-xs font-mono font-bold text-[#8B1E21]">
                        {activeDeviceSettings.aspectRatio
                          ? `${Number(activeDeviceSettings.aspectRatio).toFixed(2)}:1`
                          : 'Tự động'}
                      </span>
                    </div>

                    {/* Presets Tỷ lệ Banner cho thiết bị đang chọn */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-semibold text-gray-700">
                          Tỉ lệ khung hình trên <strong>{deviceConfig[previewDevice].label}</strong>
                        </label>
                        <button
                          type="button"
                          onClick={handleAutoSmartFit}
                          className="text-[11px] font-bold text-emerald-700 hover:underline"
                        >
                          Đặt tất cả về Tự động
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {[
                          { id: null, label: 'Tự động', desc: 'Khớp theo ảnh' },
                          { id: 1.33, label: '4:3', desc: 'Chuẩn Mobile' },
                          { id: 1.78, label: '16:9', desc: 'Chuẩn HD' },
                          { id: 2.29, label: '16:7', desc: 'Laptop / Web' },
                          { id: 2.63, label: '21:8', desc: 'Desktop rộng' },
                        ].map((r) => {
                          const curRatio = activeDeviceSettings.aspectRatio;
                          const isSelected =
                            r.id === null
                              ? !isCustomRatio && (!curRatio || Number(curRatio) <= 0)
                              : !isCustomRatio && curRatio && Math.abs(Number(curRatio) - r.id) < 0.05;
                          return (
                            <button
                              key={r.label}
                              type="button"
                              onClick={() => {
                                setIsCustomRatio(false);
                                updateCurrentDeviceSetting({ aspectRatio: r.id });
                              }}
                              className={`p-2 rounded-xl border text-center transition-all ${
                                isSelected
                                  ? 'border-[#8B1E21] bg-red-50 text-[#8B1E21] font-bold shadow-xs'
                                  : 'border-gray-200 hover:border-gray-300 text-gray-700 bg-white'
                              }`}
                            >
                              <div className="text-xs">{r.label}</div>
                              <div className="text-[9.5px] text-gray-400 font-normal">{r.desc}</div>
                            </button>
                          );
                        })}
                      </div>

                      <div className="pt-1 flex items-center gap-3">
                        <span className="text-[11px] text-gray-500 shrink-0">Tinh chỉnh tỉ lệ:</span>
                        <input
                          type="range"
                          min="0.85"
                          max="3.5"
                          step="0.05"
                          value={
                            activeDeviceSettings.aspectRatio ||
                            naturalImageDimensions.ratio ||
                            deviceConfig[previewDevice].defaultRatio
                          }
                          onChange={(e) => {
                            setIsCustomRatio(false);
                            updateCurrentDeviceSetting({ aspectRatio: Number(e.target.value) });
                          }}
                          className="w-full accent-[#8B1E21]"
                        />
                        <span className="text-[11px] font-mono font-bold text-gray-700 w-12 text-right">
                          {activeDeviceSettings.aspectRatio
                            ? `${Number(activeDeviceSettings.aspectRatio).toFixed(2)}`
                            : 'Auto'}
                        </span>
                      </div>
                    </div>

                    {/* Chiều cao Banner trên trang chủ (Requirement 9) */}
                    <div className="space-y-2 pt-2 border-t border-gray-100">
                      <label className="block text-xs font-semibold text-gray-700">
                        Chiều cao banner trên trang chủ
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                        {[
                          { id: 'STANDARD', label: 'Ngắn gọn', desc: '~480px' },
                          { id: 'LARGE', label: 'Vừa chuẩn', desc: '~620px (Đề xuất)' },
                          { id: 'XLARGE', label: 'To cao', desc: '~700px' },
                          { id: 'FULL', label: 'Tràn màn', desc: '~85vh' },
                          { id: 'CUSTOM', label: 'Tùy chỉnh', desc: 'Nhập số px' },
                        ].map((h) => (
                          <button
                            key={h.id}
                            type="button"
                            onClick={() => setFormData({ ...formData, heightSize: h.id })}
                            className={`p-2 rounded-xl border text-center transition-all ${
                              formData.heightSize === h.id
                                ? 'border-[#8B1E21] bg-red-50 text-[#8B1E21] font-bold shadow-xs'
                                : 'border-gray-200 hover:border-gray-300 text-gray-700 bg-white'
                            }`}
                          >
                            <div className="text-xs">{h.label}</div>
                            <div className="text-[9.5px] text-gray-400 font-normal">{h.desc}</div>
                          </button>
                        ))}
                      </div>

                      {formData.heightSize === 'CUSTOM' && (
                        <div className="pt-2">
                          <input
                            type="text"
                            value={formData.customHeight}
                            onChange={(e) => setFormData({ ...formData, customHeight: e.target.value })}
                            placeholder="Nhập chiều cao CSS (VD: 550px hoặc 65vh)"
                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:outline-none focus:border-[#8B1E21] font-mono"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 4. OVERLAY & HIỆU ỨNG NỀN (Requirement 10) */}
                  <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4">
                    <div className="flex items-center justify-between border-b pb-2.5">
                      <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-red-100 text-[#8B1E21] flex items-center justify-center text-[11px]">4</span>
                        <span>Lớp Phủ Tối (Overlay) & Hiệu Ứng Nền</span>
                      </h4>

                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-gray-700">
                          {formData.overlay ? 'BẬT' : 'TẮT'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, overlay: !formData.overlay })}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                            formData.overlay ? 'bg-[#8B1E21]' : 'bg-gray-300'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                              formData.overlay ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    {formData.overlay && (
                      <div className="space-y-2 p-3 bg-gray-50 rounded-xl border border-gray-200">
                        <div className="flex items-center justify-between text-xs font-semibold text-gray-700">
                          <span>Độ mờ lớp phủ tối (Opacity)</span>
                          <span className="font-mono text-[#8B1E21] font-bold text-xs bg-red-50 px-2 py-0.5 rounded">
                            {formData.overlayOpacity ?? 30}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="90"
                          step="5"
                          value={formData.overlayOpacity ?? 30}
                          onChange={(e) => setFormData({ ...formData, overlayOpacity: Number(e.target.value) })}
                          className="w-full accent-[#8B1E21]"
                        />
                        <div className="flex justify-between text-[10px] text-gray-400">
                          <span>0% (Trong suốt)</span>
                          <span>20% (Rất nhẹ)</span>
                          <span>30% (Khuyên dùng)</span>
                          <span>50% (Đậm nét chữ)</span>
                          <span>90% (Tối)</span>
                        </div>
                      </div>
                    )}

                    {/* Kiểu nền ảnh viền ngoài */}
                    <div className="space-y-1.5 pt-1">
                      <label className="block text-xs font-semibold text-gray-700">
                        Hiệu ứng nền khung viền
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: 'blur', label: 'Nền Mờ Nghệ Thuật', desc: 'Lấy mờ từ ảnh gốc' },
                          { id: 'dark', label: 'Nâu Sẫm Thăng Long', desc: 'Màu gỗ cổ truyền' },
                          { id: 'black', label: 'Đen Sang Trọng', desc: 'Cổ điển tương phản' },
                        ].map((bg) => (
                          <button
                            key={bg.id}
                            type="button"
                            onClick={() => setFormData({ ...formData, bgStyle: bg.id })}
                            className={`p-2 rounded-xl border text-left transition-all ${
                              formData.bgStyle === bg.id
                                ? 'border-[#8B1E21] bg-red-50 text-[#8B1E21] font-bold shadow-xs'
                                : 'border-gray-200 hover:border-gray-300 text-gray-700 bg-white'
                            }`}
                          >
                            <div className="text-[11px] font-medium">{bg.label}</div>
                            <div className="text-[9.5px] text-gray-400 font-normal">{bg.desc}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* 5. THIẾT LẬP HIỂN THỊ & LỊCH PHÁT */}
                  <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4">
                    <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2 border-b pb-2.5">
                      <span className="w-5 h-5 rounded-full bg-red-100 text-[#8B1E21] flex items-center justify-center text-[11px]">5</span>
                      <span>Thứ Tự & Thời Gian Hiển Thị</span>
                    </h4>

                    <div className="grid grid-cols-2 gap-4 items-center">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">
                          Thứ tự hiển thị (Slider)
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={formData.sortOrder}
                          onChange={(e) => setFormData({ ...formData, sortOrder: Number(e.target.value) })}
                          className="w-full px-3.5 py-2 text-xs border border-gray-300 rounded-xl focus:outline-none focus:border-[#8B1E21]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">
                          Trạng thái hoạt động
                        </label>
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, isActive: !formData.isActive })}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                              formData.isActive ? 'bg-emerald-600' : 'bg-gray-300'
                            }`}
                          >
                            <span
                              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                formData.isActive ? 'translate-x-6' : 'translate-x-1'
                              }`}
                            />
                          </button>
                          <span className="text-xs font-bold text-gray-800">
                            {formData.isActive ? 'Đang bật' : 'Tạm ẩn'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Schedule Type */}
                    <div className="space-y-2 pt-1">
                      <label className="block text-xs font-semibold text-gray-700">
                        Thời gian phát banner
                      </label>
                      <div className="space-y-2 text-xs text-gray-700">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="scheduleType"
                            checked={formData.scheduleType === 'NOW'}
                            onChange={() => setFormData({ ...formData, scheduleType: 'NOW' })}
                            className="text-[#8B1E21] focus:ring-[#8B1E21]"
                          />
                          <span>Hiển thị liên tục (Mặc định)</span>
                        </label>

                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="scheduleType"
                            checked={formData.scheduleType === 'DATE_RANGE'}
                            onChange={() => setFormData({ ...formData, scheduleType: 'DATE_RANGE' })}
                            className="text-[#8B1E21] focus:ring-[#8B1E21]"
                          />
                          <span>Hẹn giờ theo khoảng ngày lễ</span>
                        </label>

                        {formData.scheduleType === 'DATE_RANGE' && (
                          <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 space-y-2 ml-4">
                            <div className="flex flex-col sm:flex-row items-center gap-2">
                              <div className="w-full">
                                <span className="text-[10px] text-gray-500 block mb-0.5">Bắt đầu:</span>
                                <input
                                  type="datetime-local"
                                  value={formData.startDate}
                                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                                  className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs"
                                />
                              </div>
                              <div className="w-full">
                                <span className="text-[10px] text-gray-500 block mb-0.5">Kết thúc:</span>
                                <input
                                  type="datetime-local"
                                  value={formData.endDate}
                                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                                  className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* ====================================================
                    CỘT PHẢI (COL 7-12): DEVICE FRAME PREVIEW & CĂN CHỈNH
                   ==================================================== */}
                <div className="lg:col-span-6 space-y-5">
                  {/* THANH ĐIỀU HƯỚNG PREVIEW 4 THIẾT BỊ THỰC TẾ */}
                  <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs space-y-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                        <Eye className="w-4 h-4 text-[#8B1E21]" />
                        <span>Xem trước theo thiết bị:</span>
                      </div>
                      <div className="flex items-center gap-1">
                        {[
                          { id: 'desktop', icon: Monitor, label: 'Desktop' },
                          { id: 'laptop', icon: Laptop, label: 'Laptop' },
                          { id: 'tablet', icon: Tablet, label: 'Tablet' },
                          { id: 'mobile', icon: Smartphone, label: 'Mobile' },
                        ].map((dev) => {
                          const IconComp = dev.icon;
                          const isSelected = previewDevice === dev.id;
                          return (
                            <button
                              key={dev.id}
                              type="button"
                              onClick={() => setPreviewDevice(dev.id)}
                              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                isSelected
                                  ? 'bg-[#8B1E21] text-white shadow-xs'
                                  : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                              }`}
                            >
                              <IconComp className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">{dev.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-gray-500 pt-1 border-t border-gray-100">
                      <span>Khung chuẩn: <strong>{deviceConfig[previewDevice].widthLabel}</strong></span>
                      <span className="font-semibold text-emerald-700">
                        ● 1 ảnh chung tự động căn vừa
                      </span>
                    </div>
                  </div>

                  {/* KHUNG DEVICEFRAME GIẢ LẬP ĐÚNG CHIỀU RỘNG THẬT (1600 / 1280 / 768 / 390px) */}
                  <div className="p-3 bg-slate-900/95 border border-slate-700 rounded-2xl overflow-hidden flex flex-col items-center justify-center min-h-[260px] shadow-xl relative">
                    <div
                      className={`w-full rounded-xl overflow-hidden shadow-2xl border border-white/10 relative ${
                        previewDevice === 'mobile' ? 'max-w-[300px] mx-auto ring-4 ring-slate-800' : ''
                      }`}
                    >
                      <DeviceFrame targetWidth={deviceConfig[previewDevice].previewWidth}>
                        <BannerDisplay
                          banner={formData}
                          isInteractive={true}
                          isFocalPointMode={showFocalPointPicker}
                          onPositionChange={({ positionX, positionY }) => {
                            updateCurrentDeviceSetting({ positionX, positionY });
                          }}
                          onFocalPointChange={(fp) => {
                            setFormData((prev) => ({ ...prev, focalPoint: fp }));
                            showToast(`Đã đặt tâm lấy nét tại (${fp.x}%, ${fp.y}%)`);
                          }}
                          onZoomChange={(delta) => handleZoomStep(delta)}
                          isLivePreview={true}
                          showDragHint={true}
                        />
                      </DeviceFrame>

                      {/* Thanh công cụ nổi trực tiếp trên góc ảnh Preview */}
                      <div className="absolute top-2.5 right-2.5 z-30 flex items-center gap-1 bg-black/75 backdrop-blur-md px-2 py-1 rounded-xl border border-white/20 text-white shadow-2xl">
                        <button
                          type="button"
                          onClick={() => handleZoomStep(-5)}
                          className="p-1 hover:bg-white/20 rounded transition-colors text-white"
                          title="Thu nhỏ (-5%)"
                        >
                          <ZoomOut className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-[11px] font-mono font-bold px-1 text-amber-300">
                          {activeDeviceSettings.zoomX ?? 100}%
                        </span>
                        <button
                          type="button"
                          onClick={() => handleZoomStep(5)}
                          className="p-1 hover:bg-white/20 rounded transition-colors text-white"
                          title="Phóng to (+5%)"
                        >
                          <ZoomIn className="w-3.5 h-3.5" />
                        </button>
                        <div className="h-3 w-px bg-white/30 mx-0.5" />
                        <button
                          type="button"
                          onClick={() => setShowFocalPointPicker((v) => !v)}
                          className={`p-1 rounded transition-colors ${
                            showFocalPointPicker ? 'bg-[#C59B27] text-black' : 'hover:bg-white/20 text-white'
                          }`}
                          title="Chọn điểm lấy nét (Click lên ảnh để đặt tâm Zoom)"
                        >
                          <Crosshair className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2.5 text-[11px] text-gray-300 flex items-center gap-1.5 text-center">
                      <Move className="w-3.5 h-3.5 text-[#C59B27] flex-shrink-0" />
                      <span>
                        {showFocalPointPicker
                          ? 'Chế độ chọn tâm Zoom: Click trực tiếp vào điểm chính trên ảnh.'
                          : 'Kéo ảnh để dịch chuyển · Lăn chuột để Zoom · Đổi tab trên để xem từng thiết bị.'}
                      </span>
                    </div>
                  </div>

                  {/* BẢNG CĂN CHỈNH THEO THIẾT BỊ */}
                  <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4">
                    <div className="flex items-center justify-between border-b pb-2.5 flex-wrap gap-2">
                      <div className="text-xs font-bold text-gray-900 flex items-center gap-2">
                        <Sliders className="w-4 h-4 text-[#8B1E21]" />
                        <span>Căn chỉnh cho {deviceConfig[previewDevice].label}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleAutoSmartFit}
                          className="px-2.5 py-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg flex items-center gap-1 transition-colors"
                          title="Tự động căn vừa mọi thiết bị (Không cắt ảnh, giữ màu gốc)"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Tự động căn vừa mọi thiết bị</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleResetAdjustments}
                          className="px-2.5 py-1 text-[11px] font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg flex items-center gap-1 transition-colors"
                          title="Đặt lại thông số của thiết bị đang chọn"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-gray-500" />
                          <span>Đặt lại</span>
                        </button>
                      </div>
                    </div>

                    {/* 1. CHẾ ĐỘ HIỂN THỊ TRONG KHUNG (Contain mặc định, Cover, Fill) */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold text-gray-700">
                        <span>Chế độ hiển thị ảnh (Object-Fit)</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: 'contain', icon: ImageIcon, label: 'Tự động vừa (Khuyên dùng)', desc: 'Thấy 100% ảnh, không cắt' },
                          { id: 'cover', icon: Scan, label: 'Lấp đầy (Cover)', desc: 'Phủ kín khung (có thể cắt mép)' },
                          { id: 'fill', icon: Maximize2, label: 'Kéo dãn (Fill)', desc: 'Ép sát 4 cạnh khung' },
                        ].map((m) => {
                          const IconComp = m.icon;
                          const isSelected = formData.fitMode === m.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => setFormData({ ...formData, fitMode: m.id })}
                              className={`p-2 rounded-xl border text-left transition-all ${
                                isSelected
                                  ? 'border-[#8B1E21] bg-red-50 text-[#8B1E21] font-bold shadow-xs'
                                  : 'border-gray-200 hover:border-gray-300 text-gray-700 bg-white'
                              }`}
                            >
                              <div className="text-[11px] flex items-center gap-1">
                                <IconComp className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{m.label}</span>
                              </div>
                              <div className="text-[9.5px] text-gray-400 font-normal mt-0.5">{m.desc}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 2. ĐIỂM LẤY NÉT & CĂN NHANH HƯỚNG */}
                    <div className="space-y-2 pt-1 border-t border-gray-100">
                      <div className="flex items-center justify-between text-xs font-semibold text-gray-700">
                        <span>Tâm phóng to (Focal Point) & Căn hướng</span>
                        <button
                          type="button"
                          onClick={() => setShowFocalPointPicker((v) => !v)}
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold flex items-center gap-1 border transition-colors ${
                            showFocalPointPicker
                              ? 'bg-[#C59B27] text-[#1E120D] border-[#C59B27]'
                              : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                          }`}
                        >
                          <Crosshair className="w-3 h-3" />
                          <span>{showFocalPointPicker ? 'Đang chọn trên ảnh...' : 'Chọn điểm lấy nét'}</span>
                        </button>
                      </div>
                      <div className="grid grid-cols-5 gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleAlign('center')}
                          className="px-2 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-[11px] font-semibold text-gray-700 flex items-center justify-center gap-1"
                        >
                          <Crosshair className="w-3.5 h-3.5 text-[#8B1E21]" />
                          <span>Giữa</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAlign('left')}
                          className="px-2 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-[11px] font-semibold text-gray-700 flex items-center justify-center gap-1"
                        >
                          <ArrowLeft className="w-3.5 h-3.5 text-gray-600" />
                          <span>Trái</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAlign('right')}
                          className="px-2 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-[11px] font-semibold text-gray-700 flex items-center justify-center gap-1"
                        >
                          <ArrowRight className="w-3.5 h-3.5 text-gray-600" />
                          <span>Phải</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAlign('top')}
                          className="px-2 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-[11px] font-semibold text-gray-700 flex items-center justify-center gap-1"
                        >
                          <ArrowUp className="w-3.5 h-3.5 text-gray-600" />
                          <span>Trên</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAlign('bottom')}
                          className="px-2 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-[11px] font-semibold text-gray-700 flex items-center justify-center gap-1"
                        >
                          <ArrowDown className="w-3.5 h-3.5 text-gray-600" />
                          <span>Dưới</span>
                        </button>
                      </div>
                    </div>

                    {/* 3. ĐIỀU CHỈNH ZOOM NGANG / DỌC RIÊNG THEO THIẾT BỊ */}
                    <div className="space-y-2 pt-1 border-t border-gray-100">
                      <div className="flex items-center justify-between text-xs font-semibold text-gray-700">
                        <div className="flex items-center gap-1.5">
                          <span>Thu phóng ({deviceConfig[previewDevice].label})</span>
                          <span className="font-mono text-[#8B1E21] font-bold text-xs bg-red-50 px-1.5 py-0.5 rounded">
                            {activeDeviceSettings.zoomX ?? 100}%
                            {formData.lockAspectRatio === false ? ` × ${activeDeviceSettings.zoomY ?? 100}%` : ''}
                          </span>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setFormData((p) => ({ ...p, lockAspectRatio: p.lockAspectRatio === false }))
                            }
                            className={`px-2 py-0.5 text-[11px] rounded font-semibold flex items-center gap-1 border transition-colors ${
                              formData.lockAspectRatio !== false
                                ? 'bg-gray-100 text-gray-700 border-gray-200'
                                : 'bg-amber-50 text-amber-800 border-amber-300'
                            }`}
                            title="Khóa hoặc tách riêng Zoom Ngang / Zoom Dọc"
                          >
                            {formData.lockAspectRatio !== false ? (
                              <>
                                <Lock className="w-3 h-3" />
                                <span>Khóa X/Y</span>
                              </>
                            ) : (
                              <>
                                <Unlock className="w-3 h-3" />
                                <span>Tách X/Y</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => updateCurrentDeviceSetting({ zoomX: 100, zoomY: 100 })}
                            className="px-2 py-0.5 text-[11px] bg-gray-100 hover:bg-gray-200 text-gray-700 rounded font-semibold transition-colors"
                          >
                            100%
                          </button>
                        </div>
                      </div>

                      {formData.lockAspectRatio !== false ? (
                        <input
                          type="range"
                          min="50"
                          max="250"
                          step="1"
                          value={activeDeviceSettings.zoomX ?? 100}
                          onChange={(e) => handleZoomAxisChange('zoomX', e.target.value)}
                          className="w-full accent-[#8B1E21]"
                        />
                      ) : (
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <div className="flex items-center justify-between text-[11px] text-gray-500 mb-1">
                              <span>Zoom Ngang (X)</span>
                              <span className="font-mono font-bold text-gray-800">{activeDeviceSettings.zoomX ?? 100}%</span>
                            </div>
                            <input
                              type="range"
                              min="50"
                              max="250"
                              step="1"
                              value={activeDeviceSettings.zoomX ?? 100}
                              onChange={(e) => handleZoomAxisChange('zoomX', e.target.value)}
                              className="w-full accent-[#8B1E21]"
                            />
                          </div>
                          <div>
                            <div className="flex items-center justify-between text-[11px] text-gray-500 mb-1">
                              <span>Zoom Dọc (Y)</span>
                              <span className="font-mono font-bold text-gray-800">{activeDeviceSettings.zoomY ?? 100}%</span>
                            </div>
                            <input
                              type="range"
                              min="50"
                              max="250"
                              step="1"
                              value={activeDeviceSettings.zoomY ?? 100}
                              onChange={(e) => handleZoomAxisChange('zoomY', e.target.value)}
                              className="w-full accent-[#8B1E21]"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 4. DỊCH CHUYỂN VỊ TRÍ X% / Y% TRÊN THIẾT BỊ ĐANG CHỌN */}
                    <div className="space-y-2 pt-1 border-t border-gray-100">
                      <div className="flex items-center justify-between text-xs font-semibold text-gray-700">
                        <div className="flex items-center gap-1.5">
                          <span>Dịch chuyển khung (%)</span>
                          <span className="font-mono text-gray-600 text-xs">
                            (X: {activeDeviceSettings.positionX ?? 0}% · Y: {activeDeviceSettings.positionY ?? 0}%)
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => updateCurrentDeviceSetting({ positionX: 0, positionY: 0 })}
                          className="text-[11px] text-[#8B1E21] hover:underline font-semibold"
                        >
                          Về 0%
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <div className="flex items-center justify-between text-[11px] text-gray-500 mb-1">
                            <span>Ngang (X)</span>
                            <span className="font-mono font-bold text-gray-800">{activeDeviceSettings.positionX ?? 0}%</span>
                          </div>
                          <input
                            type="range"
                            min="-50"
                            max="50"
                            step="1"
                            value={activeDeviceSettings.positionX ?? 0}
                            onChange={(e) => updateCurrentDeviceSetting({ positionX: Number(e.target.value) })}
                            className="w-full accent-[#8B1E21]"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-[11px] text-gray-500 mb-1">
                            <span>Dọc (Y)</span>
                            <span className="font-mono font-bold text-gray-800">{activeDeviceSettings.positionY ?? 0}%</span>
                          </div>
                          <input
                            type="range"
                            min="-50"
                            max="50"
                            step="1"
                            value={activeDeviceSettings.positionY ?? 0}
                            onChange={(e) => updateCurrentDeviceSetting({ positionY: Number(e.target.value) })}
                            className="w-full accent-[#8B1E21]"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* NÚT XEM TRƯỚC TOÀN MÀN HÌNH */}
                  <button
                    type="button"
                    onClick={() => setShowFullscreenPreview(true)}
                    className="w-full py-3 px-4 bg-white border border-[#8B1E21] text-[#8B1E21] hover:bg-red-50 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition-all active:scale-98"
                  >
                    <Maximize2 className="w-4 h-4" />
                    <span>Xem Trước Toàn Màn Hình (Như Khách Hàng Thấy)</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-gray-200 bg-white flex items-center justify-between">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-5 py-2.5 text-xs font-bold text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-xl transition-colors"
              >
                Hủy bỏ
              </button>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting || uploadingDesktop || uploadingDesktopVideo}
                className="px-8 py-2.5 text-xs font-bold text-white bg-[#8B1E21] hover:bg-[#A32427] rounded-xl shadow-md hover:shadow-lg flex items-center gap-2 transition-all disabled:opacity-50 active:scale-95"
              >
                {submitting || uploadingDesktop || uploadingDesktopVideo ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <UploadCloud className="w-4 h-4" />
                )}
                <span>
                  {uploadingDesktop || uploadingDesktopVideo
                    ? 'Đang tải file lên...'
                    : 'Lưu & Áp Dụng Banner'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          FULLSCREEN LIVE PREVIEW CHUẨN 100% (Requirement 13)
         ======================================================== */}
      {showFullscreenPreview && (
        <div className="fixed inset-0 z-[9999] bg-[#120B08] flex flex-col justify-between animate-fadeIn overflow-hidden">
          {/* Thanh công cụ điều khiển phía trên */}
          <div className="p-4 bg-black/85 backdrop-blur-md flex items-center justify-between text-white border-b border-white/10 z-50">
            <div className="flex items-center gap-3">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Live Preview Toàn Màn Hình · Phố Hàng Mã
              </span>
              <span className="hidden sm:inline-block text-[11px] text-gray-400">
                ({deviceConfig[previewDevice].widthLabel} · Zoom: {activeDeviceSettings.zoomX ?? 100}%)
              </span>
            </div>

            {/* Device switcher in fullscreen */}
            <div className="flex items-center gap-2">
              <div className="hidden md:flex items-center gap-1 bg-white/10 p-1 rounded-xl">
                {[
                  { id: 'desktop', icon: Monitor, label: 'Desktop' },
                  { id: 'laptop', icon: Laptop, label: 'Laptop' },
                  { id: 'tablet', icon: Tablet, label: 'Tablet' },
                  { id: 'mobile', icon: Smartphone, label: 'Mobile' },
                ].map((d) => {
                  const IconC = d.icon;
                  return (
                    <button
                      key={d.id}
                      onClick={() => setPreviewDevice(d.id)}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                        previewDevice === d.id ? 'bg-[#8B1E21] text-white' : 'text-gray-300 hover:text-white'
                      }`}
                    >
                      <IconC className="w-3.5 h-3.5" />
                      <span>{d.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => setShowFullscreenPreview(false)}
                className="px-4 py-2 bg-[#8B1E21] hover:bg-[#A32427] text-white rounded-xl text-xs font-bold shadow-lg transition-all flex items-center gap-1.5"
              >
                <X className="w-4 h-4" />
                <span>Đóng Xem Trước (ESC)</span>
              </button>
            </div>
          </div>

          {/* Vùng banner chính xác như hiển thị ngoài trang chủ */}
          <div className="flex-1 overflow-y-auto flex items-center justify-center p-4 bg-[#FAF7F2]">
            <div
              className="w-full shadow-2xl rounded-xl overflow-hidden bg-[#1E120D] transition-all duration-300"
              style={{ maxWidth: `${deviceConfig[previewDevice].previewWidth}px` }}
            >
              <DeviceFrame targetWidth={deviceConfig[previewDevice].previewWidth}>
                <BannerDisplay
                  banner={formData}
                  isInteractive={false}
                  isLivePreview={true}
                />
              </DeviceFrame>
            </div>
          </div>

          {/* Thanh hướng dẫn nhỏ phía dưới */}
          <div className="p-3 bg-black/85 text-center text-gray-400 text-xs border-t border-white/10 flex items-center justify-center gap-4">
            <span>✨ Khách hàng truy cập sẽ nhìn thấy giao diện chính xác như trên.</span>
            <button
              onClick={() => setShowFullscreenPreview(false)}
              className="text-amber-400 underline hover:no-underline font-semibold"
            >
              Quay lại chỉnh sửa
            </button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteConfirmOpen}
        title="Xóa Banner Quảng Cáo"
        message="Bạn có chắc chắn muốn xóa banner này vĩnh viễn không? Hành động này không thể hoàn tác."
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteConfirmOpen(false)}
      />
    </div>
  );
}
