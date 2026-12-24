"use client";

import React, { useEffect, useRef, useState } from "react";

const LABEL_W = 82;
const MIN_LEN = 0.2; // bar ki sabse chhoti lambai (seconds)
const r1 = (v) => Math.round(v * 10) / 10;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* Canva jaisa timeline: bar khiskao = time badlo, kinare kheencho = start / end badlo */
export default function VideoTimeline({ videoRef, keys, labels, elements, selected, onSelect, onChange }) {
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const headRef = useRef(null);
  const clockRef = useRef(null);
  const dragRef = useRef(null);

  useEffect(() => {
    let frame;
    const tick = () => {
      const video = videoRef.current;
      const d = video && Number.isFinite(video.duration) ? video.duration : 0;
      const t = video?.currentTime || 0;
      setDuration(d);
      setPlaying(Boolean(video && !video.paused));
      if (headRef.current) headRef.current.style.left = `${d ? (t / d) * 100 : 0}%`;
      if (clockRef.current) clockRef.current.textContent = `${t.toFixed(1)}s / ${d.toFixed(1)}s`;
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [videoRef]);

  const seek = (t) => {
    if (videoRef.current) videoRef.current.currentTime = clamp(t, 0, duration);
  };

  const rangeOf = (key) => {
    const start = clamp(Number(elements[key].showAt) || 0, 0, duration);
    const hide = Number(elements[key].hideAt) || 0;
    return { start, end: hide ? clamp(hide, start, duration) : duration };
  };

  // shuru / end pe ho to "" save hota hai (matlab koi limit nahi)
  const save = (key, start, end) =>
    onChange(key, {
      showAt: start > 0.05 ? r1(start) : "",
      hideAt: end < duration - 0.05 ? r1(end) : "",
    });

  const timeAt = (event, node) => {
    const rect = node.getBoundingClientRect();
    return clamp((event.clientX - rect.left) / rect.width, 0, 1) * duration;
  };

  const scrubProps = {
    onPointerDown: (event) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      videoRef.current?.pause();
      seek(timeAt(event, event.currentTarget));
    },
    onPointerMove: (event) => {
      if (event.buttons === 1) seek(timeAt(event, event.currentTarget));
    },
  };

  const barProps = (key, mode) => ({
    onPointerDown: (event) => {
      event.stopPropagation();
      event.currentTarget.setPointerCapture(event.pointerId);
      videoRef.current?.pause();
      onSelect(key);
      const track = event.currentTarget.closest("[data-track]");
      const range = rangeOf(key);
      dragRef.current = { x: event.clientX, width: track.getBoundingClientRect().width, ...range };
      // text preview mein dikhe, isliye playhead bar ke andar le aao
      const now = videoRef.current?.currentTime || 0;
      if (now < range.start || now >= range.end) seek(range.start);
    },
    onPointerMove: (event) => {
      event.stopPropagation();
      const drag = dragRef.current;
      if (!drag || event.buttons !== 1) return;
      const delta = ((event.clientX - drag.x) / drag.width) * duration;
      let { start, end } = drag;
      if (mode === "start") start = clamp(start + delta, 0, end - MIN_LEN);
      else if (mode === "end") end = clamp(end + delta, start + MIN_LEN, duration);
      else {
        const length = end - start;
        start = clamp(start + delta, 0, duration - length);
        end = start + length;
      }
      save(key, start, end);
      seek(mode === "end" ? end - 0.05 : start);
    },
    onPointerUp: () => {
      dragRef.current = null;
    },
  });

  if (!duration) return <div className="tb-preview-size">Timeline load ho rahi hai...</div>;

  const pct = (t) => `${(t / duration) * 100}%`;
  const step = Math.max(1, Math.ceil(duration / 6));
  const marks = Array.from({ length: Math.floor(duration / step) + 1 }, (_, i) => i * step);
  const handle = { position: "absolute", top: 0, bottom: 0, width: 10, background: "rgba(255,255,255,.75)", cursor: "ew-resize", touchAction: "none" };
  const button = { padding: "6px 12px", border: "1px solid #e0e3ed", borderRadius: 8, background: "#fff", color: "#20243a", cursor: "pointer", fontWeight: 700 };

  return (
    <div style={{ marginTop: 10, padding: 10, border: "1px solid #e6e8f0", borderRadius: 12, background: "#fff", color: "#20243a", userSelect: "none" }}>
      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 8 }}>
        <button
          type="button"
          style={button}
          onClick={() => {
            const video = videoRef.current;
            if (video?.paused) video.play();
            else video?.pause();
          }}
        >
          {playing ? "❚❚ Pause" : "▶ Play"}
        </button>
        <span ref={clockRef} style={{ fontSize: 12, fontVariantNumeric: "tabular-nums" }} />
      </div>

      <div style={{ position: "relative" }}>
        {/* ruler: click / drag = video aage peeche */}
        <div {...scrubProps} style={{ marginLeft: LABEL_W, height: 18, position: "relative", cursor: "pointer", touchAction: "none", borderBottom: "1px solid #e6e8f0" }}>
          {marks.map((t) => (
            <span key={t} style={{ position: "absolute", left: pct(t), fontSize: 10, color: "#626982", pointerEvents: "none" }}>{t}s</span>
          ))}
        </div>

        {keys.map((key) => {
          const { start, end } = rangeOf(key);
          const active = selected === key;
          return (
            <div key={key} style={{ display: "flex", alignItems: "center", marginTop: 4 }}>
              <button
                type="button"
                onClick={() => onSelect(key)}
                style={{ width: LABEL_W, flex: "0 0 auto", border: 0, background: "none", padding: 0, textAlign: "left", fontSize: 11, color: "#20243a", fontWeight: active ? 800 : 500, cursor: "pointer" }}
              >
                {labels[key]}
              </button>
              <div data-track {...scrubProps} style={{ flex: 1, height: 24, position: "relative", background: "#f0f1f7", borderRadius: 6, touchAction: "none" }}>
                <div
                  {...barProps(key, "move")}
                  title={`${start.toFixed(1)}s se ${end.toFixed(1)}s tak`}
                  style={{ position: "absolute", top: 0, bottom: 0, left: pct(start), width: pct(end - start), background: active ? "#567AAE" : "#a9bbd8", borderRadius: 6, cursor: "grab", touchAction: "none", overflow: "hidden" }}
                >
                  <div {...barProps(key, "start")} style={{ ...handle, left: 0 }} />
                  <div {...barProps(key, "end")} style={{ ...handle, right: 0 }} />
                </div>
              </div>
            </div>
          );
        })}

        {/* playhead */}
        <div style={{ position: "absolute", top: 0, bottom: 0, left: LABEL_W, right: 0, pointerEvents: "none" }}>
          <div ref={headRef} style={{ position: "absolute", top: 0, bottom: 0, width: 2, marginLeft: -1, background: "#e11d48" }} />
        </div>
      </div>
    </div>
  );
}