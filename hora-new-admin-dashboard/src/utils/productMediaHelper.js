// src/utils/productMediaHelper.js
import { BASE_URL } from "./apiconstant";

const VIDEO_EXT_REGEX = /\.(mp4|webm|ogg|mov|mkv|avi)$/i;

export const isVideoMedia = (entry) => {
  if (!entry) return false;
  if (typeof entry === "object" && entry.mediaType === "video") return true;
  const name =
    typeof entry === "string"
      ? entry
      : entry.fileName || entry.url || entry.src || "";
  return VIDEO_EXT_REGEX.test(name);
};

/**
 * Resolves single primary media (Image prioritized over Video regardless of index).
 * Returns: { isVideo: boolean, url: string, fallbackUrls: string[], fileName: string }
 */
export const getPrimaryProductMedia = (product, customImageFileName = "") => {
  // 1. Custom Product uploaded design takes top priority
  if (product?.name === "Custom Product" && customImageFileName) {
    const cleanName = customImageFileName.replace(/\.[^/.]+$/, "");
    const primaryUrl = /^https?:\/\//i.test(customImageFileName)
      ? customImageFileName
      : `${BASE_URL}/api/uploads/compressed_webp/${cleanName}.webp`;

    return {
      isVideo: false,
      url: primaryUrl,
      fallbackUrls: [
        `${BASE_URL}/api/uploads/compressed_webp/${customImageFileName}`,
        `${BASE_URL}/api/uploads/${customImageFileName}`,
      ],
      fileName: customImageFileName,
    };
  }

  if (!product) {
    return { isVideo: false, url: "", fallbackUrls: [], fileName: "" };
  }

  // Collect all raw entries from featured_images / featured_image / Image
  const entries = [];
  if (
    Array.isArray(product.featured_images) &&
    product.featured_images.length > 0
  ) {
    entries.push(...product.featured_images);
  } else if (Array.isArray(product.featured_image)) {
    entries.push(...product.featured_image);
  } else if (product.featured_image) {
    entries.push(product.featured_image);
  } else if (product.Image) {
    entries.push(product.Image);
  }

  if (entries.length === 0) {
    return { isVideo: false, url: "", fallbackUrls: [], fileName: "" };
  }

  // Pick FIRST IMAGE regardless of index; if NO image exists, pick FIRST VIDEO
  const firstImage = entries.find((item) => !isVideoMedia(item));
  const chosenEntry = firstImage || entries.find((item) => isVideoMedia(item));

  if (!chosenEntry) {
    return { isVideo: false, url: "", fallbackUrls: [], fileName: "" };
  }

  const isVideo = isVideoMedia(chosenEntry);
  const rawName =
    typeof chosenEntry === "string"
      ? chosenEntry
      : chosenEntry.fileName || chosenEntry.url || chosenEntry.src || "";

  if (!rawName) {
    return { isVideo: false, url: "", fallbackUrls: [], fileName: "" };
  }

  // Full URL already
  if (/^https?:\/\//i.test(rawName)) {
    return {
      isVideo,
      url: rawName,
      fallbackUrls: [],
      fileName: rawName,
    };
  }

  // Video URL resolution
  if (isVideo) {
    const primaryVideoUrl = `${BASE_URL}/api/uploads/compressed_webp/${rawName}`;
    return {
      isVideo: true,
      url: primaryVideoUrl,
      fallbackUrls: [
        `${BASE_URL}/api/uploads/compressed_webp/${rawName}`,
        `${BASE_URL}/api/uploads/${rawName}`,
      ],
      fileName: rawName,
    };
  }

  // Image URL resolution (.webp primary + original extension fallbacks)
  const baseName = rawName.replace(/\.[^/.]+$/, "");
  const primaryWebpUrl = `${BASE_URL}/api/uploads/compressed_webp/${baseName}.webp`;

  const fallbacks = [
    `${BASE_URL}/api/uploads/compressed_webp/${rawName}`,
    `${BASE_URL}/api/uploads/${rawName}`,
  ].filter((u) => u !== primaryWebpUrl);

  return {
    isVideo: false,
    url: primaryWebpUrl,
    fallbackUrls: fallbacks,
    fileName: rawName,
  };
};


/**
 * Returns ALL media items (Videos first -> Images after) with fallbacks
 */
export const getAllProductMedia = (product, customImageFileName = "") => {
  console.log('%c [ product ]', 'font-size:13px; background:pink; color:#bf2c9f;', product?.featured_images)
  if (product?.name === "Custom Product" && customImageFileName) {
    return [getPrimaryProductMedia(product, customImageFileName)];
  }
  if (!product) return [];

  const entries = [];
  if (Array.isArray(product.featured_images) && product.featured_images.length > 0) {
    entries.push(...product.featured_images);
  } else if (Array.isArray(product.featured_image)) {
    entries.push(...product.featured_image);
  } else if (product.featured_image) {
    entries.push(product.featured_image);
  }

  const videos = [];
  const images = [];

  entries.forEach((entry) => {
    const isVideo = isVideoMedia(entry);
    const rawName =
      typeof entry === "string"
        ? entry
        : entry.fileName || entry.url || entry.src || "";
    if (!rawName) return;

    if (/^https?:\/\//i.test(rawName)) {
      (isVideo ? videos : images).push({ isVideo, url: rawName, fallbackUrls: [] });
      return;
    }

    if (isVideo) {
      videos.push({
        isVideo: true,
        url: `${BASE_URL}/api/uploads/compressed_videos/${rawName}`,
        fallbackUrls: [
          `${BASE_URL}/api/uploads/compressed_webp/${rawName}`,
          `${BASE_URL}/api/uploads/${rawName}`,
        ],
      });
    } else {
      const baseName = rawName.replace(/\.[^/.]+$/, "");
      const primaryWebpUrl = `${BASE_URL}/api/uploads/compressed_webp/${baseName}.webp`;
      images.push({
        isVideo: false,
        url: primaryWebpUrl,
        fallbackUrls: [
          `${BASE_URL}/api/uploads/compressed_webp/${rawName}`,
          `${BASE_URL}/api/uploads/${rawName}`,
        ].filter((u) => u !== primaryWebpUrl),
      });
    }
  });

  // Videos first, then images
  const data = [...videos, ...images];
  console.log('%c [ data ]', 'font-size:13px; background:pink; color:#bf2c9f;', data)
  return data 
};