const Banner = require('../models/Banner');
const BannerMedia = require('../models/BannerMedia');
const path = require('path');
const fs = require('fs');

const hasBlobUrl = (body = {}) => {
  const fields = ['imageUrl', 'mobileImageUrl', 'videoUrl', 'mobileVideoUrl'];
  return fields.some((k) => typeof body[k] === 'string' && body[k].trim().toLowerCase().startsWith('blob:'));
};

// Lấy danh sách banner đang hoạt động cho trang khách
exports.getBanners = async (req, res) => {
  try {
    const { position = 'HOME_HERO' } = req.query;
    const now = new Date();

    const query = {
      isActive: true,
      position,
      $and: [
        { $or: [{ startDate: null }, { startDate: { $lte: now } }] },
        { $or: [{ endDate: null }, { endDate: { $gte: now } }] },
      ],
    };

    const banners = await Banner.find(query).sort({ sortOrder: 1, createdAt: -1 });

    res.json({
      success: true,
      count: banners.length,
      data: banners,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin: Lấy toàn bộ danh sách banner (kể cả đang ẩn)
exports.getAdminBanners = async (req, res) => {
  try {
    const { search, position } = req.query;
    const query = {};

    if (position && position !== 'ALL') {
      query.position = position;
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { subtitle: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const banners = await Banner.find(query).sort({ sortOrder: 1, createdAt: -1 });

    res.json({
      success: true,
      count: banners.length,
      data: banners,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin: Lấy chi tiết banner
exports.getBannerById = async (req, res) => {
  try {
    const banner = await Banner.findById(req.params.id);
    if (!banner) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy banner' });
    }
    res.json({ success: true, data: banner });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin: Tạo banner mới
exports.createBanner = async (req, res) => {
  try {
    if (hasBlobUrl(req.body)) {
      return res.status(400).json({
        success: false,
        message: 'Ảnh/Video chưa được tải lên máy chủ hoàn tất (phát hiện link tạm blob). Vui lòng đợi tải lên xong rồi lưu lại.',
      });
    }
    const {
      title,
      subtitle,
      description,
      imageUrl,
      linkUrl,
      linkText,
      secondaryLinkUrl,
      secondaryLinkText,
      position,
      badge,
      cardTitle,
      cardSubtitle,
      cardPriceNote,
      isActive,
      sortOrder,
      startDate,
      endDate,
    } = req.body;

    const banner = await Banner.create({
      title,
      subtitle,
      description,
      imageUrl,
      linkUrl: linkUrl !== undefined ? linkUrl : '/bo-mau',
      linkText: linkText !== undefined ? linkText : '',
      secondaryLinkUrl,
      secondaryLinkText,
      position: position || 'HOME_HERO',
      badge: badge !== undefined ? badge : '',
      cardTitle,
      cardSubtitle,
      cardPriceNote,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
      sortOrder: Number(sortOrder) || 0,
      startDate: startDate || null,
      endDate: endDate || null,
      mobileImageUrl: req.body.mobileImageUrl || '',
      mediaType: req.body.mediaType || 'image',
      videoUrl: req.body.videoUrl || '',
      mobileVideoUrl: req.body.mobileVideoUrl || '',
      videoAutoplay: req.body.videoAutoplay !== undefined ? Boolean(req.body.videoAutoplay) : true,
      videoMuted: req.body.videoMuted !== undefined ? Boolean(req.body.videoMuted) : true,
      videoLoop: req.body.videoLoop !== undefined ? Boolean(req.body.videoLoop) : true,
      overlay: req.body.overlay !== undefined ? Boolean(req.body.overlay) : false,
      overlayOpacity: req.body.overlayOpacity !== undefined ? Number(req.body.overlayOpacity) : 30,
      isPureImage: req.body.isPureImage !== undefined ? Boolean(req.body.isPureImage) : false,
      scheduleType: req.body.scheduleType || 'NOW',
      aspectRatio: req.body.aspectRatio !== undefined && req.body.aspectRatio !== '' ? req.body.aspectRatio : null,
      customRatioWidth: req.body.customRatioWidth ? Number(req.body.customRatioWidth) : 0,
      customRatioHeight: req.body.customRatioHeight ? Number(req.body.customRatioHeight) : 0,
      heightSize: req.body.heightSize || 'LARGE',
      customHeight: req.body.customHeight || '',
      zoomX: req.body.zoomX !== undefined ? Number(req.body.zoomX) : 100,
      zoomY: req.body.zoomY !== undefined ? Number(req.body.zoomY) : 100,
      positionX: req.body.positionX !== undefined ? Number(req.body.positionX) : 0,
      positionY: req.body.positionY !== undefined ? Number(req.body.positionY) : 0,
      focalPoint: req.body.focalPoint || { x: 50, y: 50 },
      fitMode: req.body.fitMode || 'contain',
      bgStyle: req.body.bgStyle || 'blur',
      deviceSettings: req.body.deviceSettings || undefined,
    });

    res.status(201).json({
      success: true,
      message: 'Tạo banner mới thành công',
      data: banner,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin: Cập nhật banner
exports.updateBanner = async (req, res) => {
  try {
    if (hasBlobUrl(req.body)) {
      return res.status(400).json({
        success: false,
        message: 'Ảnh/Video chưa được tải lên máy chủ hoàn tất (phát hiện link tạm blob). Vui lòng đợi tải lên xong rồi lưu lại.',
      });
    }
    const banner = await Banner.findByIdAndUpdate(
      req.params.id,
      { ...req.body },
      { new: true, runValidators: true }
    );

    if (!banner) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy banner' });
    }

    res.json({
      success: true,
      message: 'Cập nhật banner thành công',
      data: banner,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin: Bật/Tắt nhanh trạng thái hiển thị
exports.toggleBannerStatus = async (req, res) => {
  try {
    const banner = await Banner.findById(req.params.id);
    if (!banner) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy banner' });
    }

    banner.isActive = !banner.isActive;
    await banner.save();

    res.json({
      success: true,
      message: `Banner đã được ${banner.isActive ? 'kích hoạt hiển thị' : 'tạm ẩn'}`,
      data: banner,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin: Xóa banner
exports.deleteBanner = async (req, res) => {
  try {
    const banner = await Banner.findByIdAndDelete(req.params.id);
    if (!banner) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy banner' });
    }

    res.json({
      success: true,
      message: 'Đã xóa banner thành công',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Public: Phục vụ ảnh/media banner lưu trữ vĩnh viễn từ MongoDB
exports.getBannerMedia = async (req, res) => {
  try {
    const media = await BannerMedia.findById(req.params.id);
    if (!media || !media.data) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy ảnh banner' });
    }

    res.setHeader('Content-Type', media.contentType || 'image/jpeg');
    res.setHeader('Content-Length', media.data.length);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    return res.send(media.data);
  } catch (error) {
    return res.status(404).json({ success: false, message: 'Ảnh banner không tồn tại' });
  }
};

// Admin: Tải ảnh hoặc video banner lên máy chủ (lưu vĩnh viễn trên Cloudinary hoặc MongoDB)
exports.uploadBannerImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Vui lòng chọn file ảnh hoặc video để tải lên' });
    }

    const originalName = req.file.originalname || 'banner-media';
    const ext = path.extname(originalName).toLowerCase() || '.jpg';
    const base = path.basename(originalName, ext).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 30) || 'banner';
    const safeFilename = `${base}-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;

    const isVideo = Boolean(
      (req.file.mimetype && req.file.mimetype.startsWith('video/')) ||
        ['.mp4', '.webm', '.mov', '.ogg'].includes(ext)
    );

    const fileBuffer = req.file.buffer || (req.file.path ? fs.readFileSync(req.file.path) : null);
    if (!fileBuffer) {
      return res.status(400).json({ success: false, message: 'Không đọc được dữ liệu file tải lên' });
    }

    let fileUrl = '';
    const { isCloudinaryConfigured, uploadBufferToCloudinary, uploadToCloudinary } = require('../config/cloudinary');

    // 1. Ưu tiên Cloudinary nếu đã cấu hình
    if (isCloudinaryConfigured()) {
      try {
        const cloudResult = req.file.buffer
          ? await uploadBufferToCloudinary(req.file.buffer, 'pho-hang-ma/banners')
          : await uploadToCloudinary(req.file.path, 'pho-hang-ma/banners');
        fileUrl = cloudResult.secure_url;
      } catch (cErr) {
        console.warn('Cloudinary upload warning, falling back to MongoDB BannerMedia:', cErr.message);
      }
    }

    // 2. Lưu vĩnh viễn vào MongoDB (không bị mất khi reload trang hoặc serverless cold start)
    if (!fileUrl) {
      if (fileBuffer.length <= 14 * 1024 * 1024) {
        const mediaDoc = await BannerMedia.create({
          filename: safeFilename,
          contentType: req.file.mimetype || (isVideo ? 'video/mp4' : 'image/jpeg'),
          size: fileBuffer.length,
          data: fileBuffer,
        });
        fileUrl = `/api/banners/media/${mediaDoc._id}`;
      } else if (!process.env.VERCEL && !process.env.AWS_LAMBDA_FUNCTION_NAME) {
        const localDir = path.join(__dirname, '../uploads');
        if (!fs.existsSync(localDir)) fs.mkdirSync(localDir, { recursive: true });
        fs.writeFileSync(path.join(localDir, safeFilename), fileBuffer);
        fileUrl = `/uploads/${safeFilename}`;
      } else {
        return res.status(400).json({
          success: false,
          message: 'File vượt quá giới hạn 14MB trên máy chủ. Vui lòng chọn file nhẹ hơn hoặc dán URL trực tiếp.',
        });
      }
    }

    res.json({
      success: true,
      message: isVideo ? 'Tải video lên thành công' : 'Tải ảnh lên thành công',
      url: fileUrl,
      imageUrl: fileUrl,
      videoUrl: fileUrl,
      isVideo,
      mediaType: isVideo ? 'video' : 'image',
      data: {
        url: fileUrl,
        imageUrl: fileUrl,
        videoUrl: fileUrl,
        isVideo,
        mediaType: isVideo ? 'video' : 'image',
        filename: safeFilename,
      },
      filename: safeFilename,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
