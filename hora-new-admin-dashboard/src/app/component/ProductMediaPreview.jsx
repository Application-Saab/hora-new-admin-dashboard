// "use client";

// import React, { useState, useEffect } from "react";
// import { getPrimaryProductMedia } from "../../utils/productMediaHelper";


// const ProductMediaPreview = ({
//   product,
//   customImageFileName = "",
//   alt = "Product",
//   className = "",
//   style = {},
//   autoPlayVideo = true,
//   hideOnError = false,
//   mediaItem = {}
// }) => {
// //   const media = getPrimaryProductMedia(product, customImageFileName);
//   const media = mediaItem || getPrimaryProductMedia(product, customImageFileName);
//   const [currentSrc, setCurrentSrc] = useState(media.url);
//   const [fallbackIdx, setFallbackIdx] = useState(0);
//   const [hidden, setHidden] = useState(false);

//   useEffect(() => {
//     setCurrentSrc(media.url);
//     setFallbackIdx(0);
//     setHidden(false);
//   }, [media.url]);

//   if (!currentSrc || hidden) return null;

//   const handleMediaError = () => {
//     if (fallbackIdx < media.fallbackUrls.length) {
//       setCurrentSrc(media.fallbackUrls[fallbackIdx]);
//       setFallbackIdx((prev) => prev + 1);
//     } else if (hideOnError) {
//       setHidden(true);
//     }
//   };

//   if (media.isVideo) {
//     return (
//       <video
//         src={currentSrc}
//         className={className}
//         style={{ objectFit: "cover", ...style }}
//         muted
//         loop
//         playsInline
//         autoPlay={autoPlayVideo}
//         preload="metadata"
//         onError={handleMediaError}
//       />
//     );
//   }

//   return (
//     <img
//       src={currentSrc}
//       alt={alt || product?.name || "Product"}
//       className={className}
//       style={style}
//       onError={handleMediaError}
//     />
//   );
// };

// export default ProductMediaPreview;





"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  getAllProductMedia,
  getPrimaryProductMedia,
} from "@/utils/productMediaHelper";

const SingleMediaSlide = ({ mediaItem, alt, style, autoPlay, isActive, onVideoEnded }) => {
  const [currentSrc, setCurrentSrc] = useState(mediaItem.url);
  const [fallbackIdx, setFallbackIdx] = useState(0);
  const mainVidRef = useRef(null);
  const mirrorVidRef = useRef(null);

  useEffect(() => {
    setCurrentSrc(mediaItem.url);
    setFallbackIdx(0);
  }, [mediaItem.url]);

  // Play when slide is active, pause & reset when inactive
  useEffect(() => {
    if (!mediaItem.isVideo) return;
    const mainVid = mainVidRef.current;
    const mirrorVid = mirrorVidRef.current;

    if (isActive && autoPlay) {
      if (mainVid) {
        mainVid.currentTime = 0;
        mainVid.play().catch(() => {});
      }
      if (mirrorVid) {
        mirrorVid.currentTime = 0;
        mirrorVid.play().catch(() => {});
      }
    } else {
      if (mainVid) {
        mainVid.pause();
        mainVid.currentTime = 0;
      }
      if (mirrorVid) {
        mirrorVid.pause();
        mirrorVid.currentTime = 0;
      }
    }
  }, [isActive, autoPlay, mediaItem.isVideo, currentSrc]);

  const handleError = () => {
    if (fallbackIdx < (mediaItem.fallbackUrls?.length || 0)) {
      setCurrentSrc(mediaItem.fallbackUrls[fallbackIdx]);
      setFallbackIdx((prev) => prev + 1);
    }
  };

  if (!currentSrc) return null;

  if (mediaItem.isVideo) {
    return (
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          backgroundColor: "#141414",
        }}
      >
        {/* Blurred X-axis Mirror Background */}
        <video
          ref={mirrorVidRef}
          src={currentSrc}
          muted
          playsInline
          preload="metadata"
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: "-15%",
            width: "130%",
            height: "130%",
            objectFit: "cover",
            filter: "blur(16px) brightness(0.75) saturate(1.2)",
            transform: "scale(1.1)",
            zIndex: 1,
            pointerEvents: "none",
          }}
        />

        {/* Uncropped Contain Video */}
        <video
          ref={mainVidRef}
          src={currentSrc}
          muted
          playsInline
          preload="metadata"
          onError={handleError}
          onEnded={onVideoEnded}
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            objectFit: "contain",
            zIndex: 2,
            display: "block",
          }}
        />
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      onError={handleError}
      style={{
        width: "100%",
        height: "100%",
        objectFit: "cover",
        display: "block",
        ...style,
      }}
    />
  );
};

const ProductMediaPreview = ({
  product,
  customImageFileName = "",
  alt = "Product",
  className = "",
  style = {},
  autoPlayVideo = true,
  multi = false, // true karne par all videos + images carousel me chalenge
}) => {
  const mediaList = React.useMemo(() => {
    if (multi) {
      return getAllProductMedia(product, customImageFileName);
    }
    const single = getPrimaryProductMedia(product, customImageFileName);
    return single.url ? [single] : [];
  }, [product, customImageFileName, multi]);

  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const sliderRef = useRef(null);

  const isMultiSlide = mediaList.length > 1;
  const currentMedia = mediaList[activeSlide] || mediaList[0];
  const isCurrentSlideVideo = Boolean(currentMedia?.isVideo);

  const goToSlide = useCallback((index) => {
    setActiveSlide(index);
    if (sliderRef.current) {
      sliderRef.current.scrollTo({
        left: index * sliderRef.current.clientWidth,
        behavior: "smooth",
      });
    }
  }, []);

  useEffect(() => {
    setActiveSlide(0);
    if (sliderRef.current) {
      sliderRef.current.scrollTo({ left: 0, behavior: "auto" });
    }
  }, [product?._id, mediaList.length]);

  // Auto-scroll ONLY when current slide is an IMAGE
  useEffect(() => {
    if (!isMultiSlide || isPaused || isCurrentSlideVideo) return;

    const interval = setInterval(() => {
      const next = (activeSlide + 1) % mediaList.length;
      goToSlide(next);
    }, 2800);

    return () => clearInterval(interval);
  }, [
    isMultiSlide,
    isPaused,
    isCurrentSlideVideo,
    activeSlide,
    mediaList.length,
    goToSlide,
  ]);

  const handleVideoEnded = (idx) => {
    if (idx !== activeSlide) return;
    if (mediaList.length > 1) {
      goToSlide((idx + 1) % mediaList.length);
    } else {
      // Single video replay
      setActiveSlide(0);
    }
  };

  const handleManualScroll = () => {
    if (!sliderRef.current) return;
    const { scrollLeft, clientWidth } = sliderRef.current;
    if (clientWidth > 0) {
      const idx = Math.round(scrollLeft / clientWidth);
      if (idx !== activeSlide && idx < mediaList.length) {
        setActiveSlide(idx);
      }
    }
  };

  if (mediaList.length === 0) return null;

  return (
    <div
      className={className}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
      style={{
        position: "relative",
        width: "200px",
        height: "200px",
        overflow: "hidden",
        borderRadius: "8px",
        backgroundColor: "#f7f3f7",
        ...style,
      }}
    >
      {/* Horizontal Carousel Track */}
      <div
        ref={sliderRef}
        onScroll={handleManualScroll}
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          overflowX: "auto",
          scrollSnapType: "x mandatory",
          scrollBehavior: "smooth",
          scrollbarWidth: "none",
          msOverflowStyle: "none",
        }}
      >
        {mediaList.map((item, idx) => (
          <div
            key={idx}
            style={{
              flex: "0 0 100%",
              width: "100%",
              height: "100%",
              scrollSnapAlign: "start",
              position: "relative",
            }}
          >
            <SingleMediaSlide
              mediaItem={item}
              alt={`${alt} - ${idx + 1}`}
              autoPlay={autoPlayVideo}
              isActive={activeSlide === idx}
              onVideoEnded={() => handleVideoEnded(idx)}
            />
          </div>
        ))}
      </div>

      {/* Left / Right Quick Nav Buttons for Desktop Admin Panel */}
      {isMultiSlide && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goToSlide((activeSlide - 1 + mediaList.length) % mediaList.length);
            }}
            aria-label="Previous slide"
            style={{
              position: "absolute",
              left: 6,
              top: "50%",
              transform: "translateY(-50%)",
              width: 24,
              height: 24,
              borderRadius: "50%",
              border: "none",
              background: "rgba(0,0,0,0.55)",
              color: "#fff",
              cursor: "pointer",
              zIndex: 5,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "13px",
              lineHeight: 1,
            }}
          >
            ‹
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goToSlide((activeSlide + 1) % mediaList.length);
            }}
            aria-label="Next slide"
            style={{
              position: "absolute",
              right: 6,
              top: "50%",
              transform: "translateY(-50%)",
              width: 24,
              height: 24,
              borderRadius: "50%",
              border: "none",
              background: "rgba(0,0,0,0.55)",
              color: "#fff",
              cursor: "pointer",
              zIndex: 5,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "13px",
              lineHeight: 1,
            }}
          >
            ›
          </button>

          {/* Swiper Dots Indicator */}
          <div
            style={{
              position: "absolute",
              bottom: 8,
              left: "50%",
              transform: "translateX(-50%)",
              display: "flex",
              alignItems: "center",
              gap: "4px",
              zIndex: 5,
              padding: "2px 6px",
              borderRadius: "10px",
              background: "rgba(0,0,0,0.3)",
            }}
          >
            {mediaList.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                onClick={(e) => {
                  e.stopPropagation();
                  goToSlide(idx);
                }}
                style={{
                  width: activeSlide === idx ? "16px" : "6px",
                  height: "6px",
                  borderRadius: "10px",
                  border: "none",
                  padding: 0,
                  cursor: "pointer",
                  transition: "all 0.25s ease",
                  background:
                    activeSlide === idx ? "#97538c" : "rgba(255,255,255,0.9)",
                }}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default ProductMediaPreview;