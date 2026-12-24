"use client";

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  BASE_URL,
  IMAGE_BASE_URL,
  GET_TEMPLATES_BY_ID,
  UPLOAD_TEMPLATE_ENDPOINT,
  UPDATE_TEMPLATE_ENDPOINT,
  TEMPLATE_ASSESTS_URL_BASE,
} from "@/utils/apiconstant";
import VideoTimeline from "../VideoTimeline";
import "./TemplateBuilder.css";

/* ------------------------------------------------------------------
   Constants
------------------------------------------------------------------- */
const UPLOAD_URL = `${BASE_URL}${UPLOAD_TEMPLATE_ENDPOINT}`;
const UPDATE_URL = `${BASE_URL}${UPDATE_TEMPLATE_ENDPOINT}`;
const TEMPLATE_URL = `${BASE_URL}${GET_TEMPLATES_BY_ID}`;
const TOKEN_KEY = "token";
const BG_BASE_URL = "";

const DEFAULT_SIZE = { w: 377, h: 416 };
// Edit border (dashed box around fields) ka default color. Saved as `configs.borderColor`.
// Photo ka apna border color alag hai: `elements.hero.borderColor` (cssCode mein jata hai).
const DEFAULT_EDIT_BORDER_COLOR = "#e11d48";

// Preview-only defaults for the Date / Time inputs (never saved to the database)
const DEFAULT_PREVIEW_DATE = "2026-06-12"; // yyyy-mm-dd (what <input type="date"> gives)
const DEFAULT_PREVIEW_TIME = "19:30"; // HH:mm (what <input type="time"> gives)

// Category dropdown list. Add / remove names here to match your categories.
const CATEGORIES = [
  "Birthday",
  "Wedding",
  "Baptism",
  "Anniversary",
  "Baby Shower",
  "Engagement",
  "Housewarming",
  "Naming Ceremony",
  "Graduation",
  "Festival",
  "Other",
];

// + Add se banayi hui categories is browser mein yaad rehti hain
const CATEGORY_STORAGE_KEY = "tb_custom_categories";
const CATEGORY_LIST_URL = `${BASE_URL}/api/photo/templates`;

const cleanCategory = (name) => String(name || "").trim().replace(/\s+/g, " ");

// duplicate hata deta hai ("haldi" aur "Haldi" ek hi), "Other" hamesha last mein
const mergeCategories = (...lists) => {
  const map = new Map();
  lists.flat().forEach((item) => {
    const name = cleanCategory(item);
    if (name && !map.has(name.toLowerCase())) map.set(name.toLowerCase(), name);
  });
  const all = [...map.values()];
  return [...all.filter((c) => c !== "Other"), ...all.filter((c) => c === "Other")];
};

const readStoredCategories = () => {
  try {
    const list = JSON.parse(window.localStorage.getItem(CATEGORY_STORAGE_KEY) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

/* Invitation name: Theme Name + Age Number + Event Name + Format Type */
const NAME_SEPARATOR = " "; // chaho to " - " ya " | " kar do
const FORMAT_TYPES = [
  { group: "Plain poster invite", options: ["Classic Card", "Static Invite"] },
  { group: "GIF invite", options: ["Motion Card", "Animated Invite"] },
  { group: "Video invite", options: ["Video Story", "Cinematic Invite"] },
  { group: "Javascript Video Invite", options: ["Interactive Video", "Smart Video Invite"] },
  { group: "AI generated premium video invites", options: ["Bespoke Film", "Director's Cut Invite"] },
];
const buildInviteName = (meta) =>
  meta.themeName?.trim() && meta.formatType
    ? [meta.themeName, meta.ageNumber, meta.eventName?.trim() || meta.category, meta.formatType]
        .map((part) => String(part || "").trim())
        .filter(Boolean)
        .join(NAME_SEPARATOR)
    : "";

// Dropdown options for Name case / Second name case / Address case / Month case / Time case
const CASE_OPTIONS = [
  { value: "default", label: "Default (as typed)" },
  { value: "upper", label: "UPPER CASE" },
  { value: "lower", label: "lower case" },
  { value: "title", label: "Title Case" },
];

// Time case -> CSS text-transform (renderer ko change nahi karna padta, ye cssCode mein jata hai)
const TIME_TRANSFORM = { upper: "uppercase", lower: "lowercase", title: "capitalize" };
const TIME_TRANSFORM_REVERSE = { uppercase: "upper", lowercase: "lower", capitalize: "title" };

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

const getToken = () => {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(TOKEN_KEY) || "";
};

const MAX_VIDEO_MB = 50;

// First frame of a video (blob / same-origin url) as a JPEG blob. Used as the preview image
// when the user uploaded only a video. Gives null if the frame cannot be read.
const captureVideoFrame = (url) =>
  new Promise((resolve) => {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    const finish = (blob) => {
      video.removeAttribute("src");
      video.load();
      resolve(blob);
    };
    video.onloadeddata = () => {
      video.currentTime = Math.min(0.1, (video.duration || 0.2) / 2);
    };
    video.onseeked = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext("2d").drawImage(video, 0, 0);
        canvas.toBlob((blob) => finish(blob), "image/jpeg", 0.85);
      } catch {
        finish(null);
      }
    };
    video.onerror = () => finish(null);
    video.src = url;
  });

/* ------------------------------------------------------------------
   Date formats
------------------------------------------------------------------- */
function dateFormatter(dateString, caseNo) {
  if (!dateString) return "";

  const date = new Date(dateString);
  const day = String(date.getDate()).padStart(2, "0");
  const monthNum = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  const month = (locale, style = "long") => date.toLocaleDateString(locale, { month: style });

  switch (String(caseNo)) {
    case "1": return `${month("en-US")} ${day}, ${year}`; // January 05, 2024
    case "2": return `${day} ${month("en-GB")} ${year}`; // 05 January 2024
    case "3": return `${day} ${month("en-GB")}`; // 05 January
    case "4": return { full: `${day}.${monthNum}.${year}`, day, month: monthNum, year }; // 05.12.2024
    case "5": return `${month("en-GB")} ${day}`; // January 05
    case "6": return { day, month: month("en-GB"), year }; // long month, parts
    case "7": return { day, month: month("en-GB", "short"), year }; // short month, parts
    default: return "";
  }
}

/*
  Day / month / year as separate parts for EVERY format (used by "alag alag" mode).
  Formats without a year (3, 5) give an empty year, so that element simply stays empty.
*/
function splitDateParts(dateString, caseNo) {
  const date = new Date(dateString);
  const day = String(date.getDate()).padStart(2, "0");
  const monthLong = date.toLocaleDateString("en-GB", { month: "long" });
  const year = String(date.getFullYear());

  switch (String(caseNo)) {
    case "3":
    case "5": return { day, month: monthLong, year: "" };
    case "4": return { day, month: String(date.getMonth() + 1).padStart(2, "0"), year };
    case "7": return { day, month: date.toLocaleDateString("en-GB", { month: "short" }), year };
    default: return { day, month: monthLong, year }; // 1, 2, 6
  }
}

// "19:30" (from <input type="time">) -> "07:30 PM"
function formatTime(timeString) {
  const match = /^(\d{1,2}):(\d{2})/.exec(String(timeString || "").trim());
  if (!match) return "";
  const hours = Number(match[1]);
  const minutes = match[2];
  if (!Number.isFinite(hours) || hours > 23) return "";
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${String(hour12).padStart(2, "0")}:${minutes} ${suffix}`;
}

const DATE_FORMATS = [
  { value: "1", label: "January 05, 2024" },
  { value: "2", label: "05 January 2024" },
  { value: "3", label: "05 January" },
  { value: "4", label: "05.12.2024 (numeric month)" },
  { value: "5", label: "January 05" },
  { value: "6", label: "05 | January | 2024 (alag alag)" },
  { value: "7", label: "05 | Jan | 2024 (short month)" },
];

// "Month / Date / Year alag alag" mode: day, month and year become three separate elements
const SPLIT_KEYS = ["day", "month", "year"];

// Which split parts exist for each date format (formats 3 and 5 have no year)
const SPLIT_PARTS_BY_FORMAT = {
  "1": ["day", "month", "year"],
  "2": ["day", "month", "year"],
  "3": ["day", "month"],
  "4": ["day", "month", "year"],
  "5": ["day", "month"],
  "6": ["day", "month", "year"],
  "7": ["day", "month", "year"],
};

const getSplitParts = (formatCase) =>
  SPLIT_PARTS_BY_FORMAT[String(formatCase)] || SPLIT_KEYS;

// Only the numeric format (4) gets a separator: 10-02-2027. Every other format stays as it is.
const SEPARATOR_FORMAT = "4";
const DATE_SEPARATOR = "-";

/* ------------------------------------------------------------------
   Small helpers
------------------------------------------------------------------- */
const isBlank = (v) => v === "" || v === null || v === undefined;
const numeric = (value, fallback = 0) =>
  isBlank(value) || !Number.isFinite(Number(value)) ? fallback : Number(value);
const clamp = (value, min, max) =>
  Math.max(min, Math.min(max, Number.isFinite(Number(value)) ? Number(value) : min));
const round1 = (value) => Math.round(Number(value) * 10) / 10;
const r2 = (value) => Math.round(Number(value) * 100) / 100;

// box-shadow: user CSS jaisa likhta hai ("0 4px 12px rgba(0,0,0,.3)"). "box-shadow:" prefix,
// "!important" aur ";" hata diye jate hain.
const cleanShadow = (v) =>
  String(v || "")
    .replace(/^\s*box-shadow\s*:/i, "")
    .replace(/!important/gi, "")
    .replace(/;+\s*$/, "")
    .trim();

// px values ko --s se scale karta hai (preview aur invite page mein same dikhe)
const scaleShadow = (v) =>
  cleanShadow(v).replace(/(-?\d*\.?\d+)px/g, (_m, n) => `calc(${n}px * var(--s, 1))`);

// Edit mode: saved cssCode se wapas user wali shadow text
const unscaleShadow = (v) =>
  String(v || "").replace(/calc\((-?[\d.]+)px \* var\(--s, 1\)\)/g, "$1px");

const appendNestedFormData = (formData, key, value) => {
  if (value === undefined || value === null) return;

  if (Array.isArray(value)) {
    value.forEach((item, index) => appendNestedFormData(formData, `${key}[${index}]`, item));
    return;
  }
  if (typeof value === "object") {
    Object.entries(value).forEach(([childKey, childValue]) =>
      appendNestedFormData(formData, `${key}[${childKey}]`, childValue)
    );
    return;
  }
  formData.append(key, String(value));
};

const applyCase = (value, mode) => {
  const text = String(value || "");
  if (mode === "upper") return text.toUpperCase();
  if (mode === "lower") return text.toLowerCase();
  if (mode === "title") return text.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
  return text;
};

const fillTemplate = (template, data) =>
  template
    .replace(/{{#if (.*?)}}([\s\S]*?){{\/if}}/g, (_m, key, content) => (data[key.trim()] ? content : ""))
    .replace(/{{(.*?)}}/g, (_m, key) => data[key.trim()] ?? "");

const scopeCss = (css, scope) =>
  css.replace(
    /(^|\})\s*([^{}@][^{}]*)\{/g,
    (_m, close, selector) =>
      `${close}\n${selector
        .split(",")
        .map((part) => `${scope} ${part.trim()}`)
        .join(", ")} {`
  );

/* ------------------------------------------------------------------
   Element definitions
   FIELDS = names of the saved `templateinfo` keys for every element (one table, no repeats)
------------------------------------------------------------------- */
const TEXT_KEYS = ["name", "name2", "age", "date", "day", "month", "year", "time", "address"];

// Ye fields curve ho sakte hain (single text wale). Date row / split parts mein curve nahi hai.
const CURVE_KEYS = ["name", "name2", "age", "time", "address"];

const textFields = (prefix, size = "Size", pos = "Position") => ({
  pos: prefix + pos,
  size: prefix + size,
  left: `${prefix}Left`,
  rotate: `${prefix}Rotate`,
  width: `${prefix}Width`,
});

const FIELDS = {
  name: textFields("templateName"),
  name2: textFields("templateName2"),
  age: textFields("templateAge"),
  date: textFields("templateDateTime"),
  day: textFields("templateDay"),
  month: textFields("templateMonth"),
  year: textFields("templateYear"),
  time: textFields("templateday", "fontSize", "position"),
  address: textFields("templateAddress"),
  hero: { pos: "templateCirclePosition", left: "templateCircleLeft", rotate: "templateCircleRotate" },
};

// [default size, default max width] used only when saving a value that is not a number
const TEXT_DEFAULTS = {
  name: [35, 80],
  name2: [25, 80],
  age: [22, 40],
  date: [20, 80],
  day: [20, 30],
  month: [20, 40],
  year: [20, 30],
  time: [30, 70],
  address: [12, 80],
};

const LABELS = {
  name: "Name",
  name2: "Second name",
  age: "Age",
  hero: "Photo",
  date: "Date",
  day: "Date (day)",
  month: "Month",
  year: "Year",
  time: "Time",
  address: "Address",
};

// Selector used to measure the real rendered size of each text element in the preview
const CLASS_MAP = {
  name: ".name",
  name2: ".name2",
  age: ".age",
  date: ".date-row",
  day: ".date-day",
  month: ".date-month",
  year: ".date-year",
  time: ".time",
  address: ".address",
  hero: ".template-image-wrapper",
};

const PLACEHOLDER_IMG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#cbd5e1"/><circle cx="50" cy="38" r="18" fill="#94a3b8"/><ellipse cx="50" cy="90" rx="32" ry="26" fill="#94a3b8"/></svg>'
  );

const DEFAULT_TEXT = {
  on: true,
  color: "#567AAE",
  font: "Story Script",
  weight: 400,
  italic: false,
  letterSpacing: 0,
  lineHeight: 1.2,
  opacity: 1,
  shadowSize: 0,
  textShadow: "",
  strokeWidth: 0,
  strokeColor: "#ffffff",
  rotate: 0,
  curve: 0, // -100 se 100: + upar arch, - neeche smile, 0 = seedha (cssCode mein --curve)
  align: "center", // center | left | right: text kis taraf se likhna shuru ho
};

const makeEls = () => ({
  name: { ...DEFAULT_TEXT, top: 117, left: 0, size: 35, width: 80, sample: "Aarav" },
  name2: { ...DEFAULT_TEXT, top: 155, left: 0, size: 25, width: 80, sample: "Sharma" },
  // AGE: user sirf number dalega, prefix / suffix template ka fixed text hai (jaise "25th Birthday")
  age: {
    ...DEFAULT_TEXT,
    top: 200,
    left: 0,
    size: 22,
    width: 40,
    sample: "25",
    prefix: "",
    suffix: "th Birthday",
    suffixSize: 100,
    suffixX: 0,
    suffixY: 0,
  },
  hero: {
    on: true,
    top: 102,
    left: 0,
    w: 120,
    h: 120,
    shape: "circle", // circle | oval | rounded | square
    radius: "", // px, sab corners ke liye (blank = shape ka default)
    // har corner ka alag radius (blank = upar wala "radius" lega)
    radiusTL: "",
    radiusTR: "",
    radiusBR: "",
    radiusBL: "",
    borderColor: "#567AAE", // sirf photo ka border
    borderWidth: 0,
    opacity: 1,
    rotate: 0,
    boxShadow: "", // CSS jaise: 0 4px 12px rgba(0,0,0,0.3)
  },
  date: { ...DEFAULT_TEXT, top: 255, left: 0, size: 20, width: 80 },
  // separate date parts (used only when "Month / Date / Year alag alag" is on)
  day: { ...DEFAULT_TEXT, top: 255, left: 0, size: 20, width: 30 },
  month: { ...DEFAULT_TEXT, top: 255, left: -75, size: 20, width: 40 },
  year: { ...DEFAULT_TEXT, top: 255, left: 75, size: 20, width: 30 },
  time: { ...DEFAULT_TEXT, top: 348, left: 0, size: 30, width: 70, prefix: "AT " },
  address: {
    ...DEFAULT_TEXT,
    top: 335,
    left: 0,
    size: 12,
    width: 80,
    sample: "12 Park Street, Bhopal, Madhya Pradesh",
  },
});

// Edit mode starts from EMPTY values: only what was really saved gets filled in.
const BLANK_TEXT = {
  on: false,
  color: "",
  font: "",
  weight: "",
  italic: false,
  letterSpacing: "",
  lineHeight: "",
  opacity: "",
  shadowSize: "",
  textShadow: "",
  strokeWidth: "",
  strokeColor: "",
  rotate: "",
  curve: "",
  align: "",
  top: "",
  left: "",
  size: "",
  width: "",
  sample: "",
  prefix: "",
  suffix: "",
  suffixSize: "",
  suffixX: "",
  suffixY: "",
};

const BLANK_HERO = {
  on: false,
  top: "",
  left: "",
  w: "",
  h: "",
  shape: "",
  radius: "",
  radiusTL: "",
  radiusTR: "",
  radiusBR: "",
  radiusBL: "",
  borderColor: "",
  borderWidth: "",
  opacity: "",
  rotate: "",
  boxShadow: "",
};

const makeBlankEls = () => {
  const out = { hero: { ...BLANK_HERO } };
  TEXT_KEYS.forEach((key) => {
    out[key] = { ...BLANK_TEXT };
  });
  return out;
};

const makeMeta = () => ({
  category: "Birthday",
  themeName: "",
  ageNumber: "",
  eventName: "",
  formatType: "",
  dateFormatCase: "6",
  dateSplit: false,
  nameCase: "upper",
  addressCase: "title",
  monthCase: "upper",
  timeCase: "default",
  nameLimit: "21",
  name2Limit: "21",
  addressLimit: "70",
  ageLimit: "3",
  name2Case: "upper",
  isBgRemove: false,
  // edit border (sab fields ka dashed border) -> saved as configs.borderColor
  editBorderColor: DEFAULT_EDIT_BORDER_COLOR,
  // preview only (not saved)
  previewDate: DEFAULT_PREVIEW_DATE,
  previewTime: DEFAULT_PREVIEW_TIME,
});

/*
  Keeps an element inside the template (W x H).
  - hero: fixed w/h box, rotation included.
  - text: no fixed height. `width` is only the MAX width in %.
  Blank fields stay blank (edit mode must show only what was really saved).
*/
const CORNER_KEYS = ["radiusTL", "radiusTR", "radiusBR", "radiusBL"];

const constrainEl = (key, el, W, H) => {
  const out = { ...el };

  if (key === "hero") {
    const rad = (numeric(el.rotate, 0) * Math.PI) / 180;
    const cos = Math.abs(Math.cos(rad));
    const sin = Math.abs(Math.sin(rad));

    const w = clamp(numeric(el.w, 120), 10, W);
    const h = clamp(numeric(el.h, 120), 10, H);
    if (!isBlank(el.w)) out.w = w;
    if (!isBlank(el.h)) out.h = h;

    const bw = w * cos + h * sin;
    const bh = w * sin + h * cos;

    const maxLeft = Math.max(0, (W - bw) / 2);
    if (!isBlank(el.left)) out.left = round1(clamp(numeric(el.left, 0), -maxLeft, maxLeft));

    const minTop = (bh - h) / 2;
    const maxTop = Math.max(minTop, H - (h + bh) / 2);
    if (!isBlank(el.top)) out.top = round1(clamp(numeric(el.top, 0), minTop, maxTop));
    if (!isBlank(el.radius)) out.radius = clamp(numeric(el.radius, 0), 0, Math.max(w, h));
    CORNER_KEYS.forEach((k) => {
      if (!isBlank(el[k])) out[k] = clamp(numeric(el[k], 0), 0, Math.max(w, h));
    });
    return out;
  }

  if (!isBlank(el.width)) out.width = clamp(numeric(el.width, 80), 10, 100);
  const maxLeft = W / 2;
  if (!isBlank(el.left)) out.left = round1(clamp(numeric(el.left, 0), -maxLeft, maxLeft));
  if (!isBlank(el.top)) out.top = round1(clamp(numeric(el.top, 0), 0, Math.max(0, H - 10)));
  if (!isBlank(el.curve)) out.curve = clamp(numeric(el.curve, 0), -100, 100);
  return out;
};

/* ------------------------------------------------------------------
   Fonts
------------------------------------------------------------------- */
const FONT_URLS = (els) => {
  const fonts = new Map();

  TEXT_KEYS.forEach((key) => {
    const element = els[key];
    if (!element.on || !element.font?.trim()) return;
    const font = element.font.trim();
    if (!fonts.has(font)) fonts.set(font, new Set());
    fonts.get(font).add(numeric(element.weight, 400));
  });
  const age = els.age;
  const sfxFont = (age.suffixFont || age.font || "").trim();
  if (age.on && sfxFont) {
    if (!fonts.has(sfxFont)) fonts.set(sfxFont, new Set());
    fonts.get(sfxFont).add(numeric(age.suffixWeight, numeric(age.weight, 400)));
  }
  return [...fonts.entries()].map(([font, weights]) => {
    const family = encodeURIComponent(font).replace(/%20/g, "+");
    const sorted = [...new Set([400, ...weights])].sort((a, b) => a - b);
    const spec = sorted.length === 1 ? family : `${family}:wght@${sorted.join(";")}`;
    return `https://fonts.googleapis.com/css2?family=${spec}&display=swap`;
  });
};

// If the weighted URL fails, try the plain URL (default weight only)
const plainFontUrl = (url) => url.replace(/:wght@[^&]*/, "");

const getCurve = (key, el) =>
  CURVE_KEYS.includes(key) ? Math.round(clamp(numeric(el.curve, 0), -100, 100)) : 0;

const curveGeometry = (el, W) => {
  const L = r2((clamp(numeric(el.width, 80), 10, 100) / 100) * W);
  const fs = numeric(el.size, 20);
  const y = r2(fs * 1.1); // baseline (upar letters ke liye jagah)
  const S = r2(L / 2); // --curve: 100 pe kinare kitne neeche
  return {
    L,
    vbH: r2(fs * 1.4),
    d: `M 0 ${r2(y + S)} Q ${r2(L / 2)} ${r2(y - S)} ${L} ${r2(y + S)}`,
  };
};

const curveWrap = (key, el, inner, W) => {
  if (!getCurve(key, el)) return inner; // curve 0 = seedha text, koi SVG nahi
  const { L, vbH, d } = curveGeometry(el, W);
  // unique id: ek page pe kai cards hon to bhi har card apna hi arc use kare
  const id = `tbc-${key}-${Math.random().toString(36).slice(2, 8)}`;
  return `<svg class="curve-svg" viewBox="0 0 ${L} ${vbH}" xmlns="http://www.w3.org/2000/svg"><path id="${id}" class="curve-path" d="${d}" fill="none"/><text><textPath href="#${id}" startOffset="50%" text-anchor="middle">${inner}</textPath></text></svg>`;
};

// SVG ka size, curve (scaleY), aur stroke / shadow. Sab `--curve` variable padhte hain.
const curveCss = (className, el) => {
  const stroke = numeric(el.strokeWidth, 0);
  const shadow = numeric(el.shadowSize, 0);
  const svg = [
    "display: block;",
    "width: 100%;",
    "height: auto;",
    "overflow: visible;",
  ];
  const custom = customShadowList(el.textShadow);
  if (custom.length) {
    svg.push(`filter: ${custom.map((s) => `drop-shadow(${scaleShadow(s)})`).join(" ")};`);
  } else if (shadow > 0) {
    svg.push(
      `filter: drop-shadow(0 calc(${r2(shadow / 4)}px * var(--s, 1)) calc(${r2(shadow / 2)}px * var(--s, 1)) rgba(0,0,0,.35));`
    );
  }
  const path = [
    "transform: scaleY(calc(var(--curve, 0) / 100 + 0.001));",
    "transform-box: fill-box;",
    "transform-origin: center top;",
  ];
  const text = [`font-size: ${numeric(el.size, 20)}px;`, "fill: currentColor;", "text-shadow: none;"];
  if (stroke > 0) {
    text.push(
      `stroke: ${el.strokeColor || "#ffffff"};`,
      `stroke-width: ${r2(stroke * 2)}px;`,
      "stroke-linejoin: round;",
      "paint-order: stroke fill;"
    );
  }
  const block = (sel, rules) => `${sel} {\n${rules.map((rule) => `  ${rule}`).join("\n")}\n}`;
  return [
    block(`.${className} .curve-svg`, svg),
    block(`.${className} .curve-path`, path),
    block(`.${className} .curve-svg text`, text),
  ].join("\n");
};

/* ------------------------------------------------------------------
   CSS / HTML generators
------------------------------------------------------------------- */

/*
  Smooth rounded stroke using stacked text-shadows (no blur) in a ring.
  -webkit-text-stroke makes sharp spiky corners on script fonts, this does not.
  Also works in html2canvas (download image).
*/
// text-shadow mein spread (4th value) nahi hota, isliye wo hata dete hain
const customShadowList = (value) =>
  cleanShadow(String(value || "").replace(/^\s*text-shadow\s*:/i, ""))
    .split(/,(?![^(]*\))/)
    .map((part) =>
      part
        .trim()
        .replace(/((?:-?[\d.]+(?:px)?\s+){2}[\d.]+(?:px)?)\s+-?[\d.]+(?:px)?(?=\s|$)/, "$1")
    )
    .filter(Boolean);

// edit mode mein value wapas padhne ke liye
const customShadowVar = (element) => {
  const list = customShadowList(element.textShadow);
  return list.length ? `--custom-shadow: ${list.join(", ")};` : "";
};

const buildTextShadow = (element) => {
  const parts = [];
  const width = numeric(element.strokeWidth, 0);
  const color = element.strokeColor || "#ffffff";

  if (width > 0) {
    const steps = 24;
    const rings = width > 2 ? [width, width / 2] : [width];
    rings.forEach((radius) => {
      for (let i = 0; i < steps; i += 1) {
        const angle = (i / steps) * Math.PI * 2;
        const x = Math.round(Math.cos(angle) * radius * 100) / 100;
        const y = Math.round(Math.sin(angle) * radius * 100) / 100;
        parts.push(`calc(${x}px * var(--s, 1)) calc(${y}px * var(--s, 1)) 0 ${color}`);
      }
    });
  }

  // Shadow: `shadowSize` = blur in px (typed by the user, 0 = off). Offset is size / 4.
  const custom = customShadowList(element.textShadow);
  const shadowSize = numeric(element.shadowSize, 0);
  if (custom.length) {
    parts.push(...custom.map(scaleShadow));
  } else if (shadowSize > 0) {
    const offset = Math.round((shadowSize / 4) * 100) / 100;
    parts.push(`0 calc(${offset}px * var(--s, 1)) calc(${shadowSize}px * var(--s, 1)) rgba(0,0,0,.35)`);
  }
  return parts.join(", ");
};

// --s = scale (renderer / preview sets it). All px values scale with it.
const sc = (n) => `(${n}px * var(--s, 1))`;

// Auto-fit box: box hugs the text. `width` = MAX width (%) before wrapping.
// Element `left` point par anchor hota hai (center / left edge / right edge, align ke hisaab se).
// Curved text: box ki width = max width (arc utni chaudi hoti hai), hamesha center.
const textCss = (className, element, withPos = false) => {
  const maxWidth = clamp(numeric(element.width, 80), 10, 100);
  const curve = getCurve(className, element);
  // align: curve wale text mein hamesha center
  const align = curve ? "center" : ["left", "right"].includes(element.align) ? element.align : "center";
  const shiftX = align === "left" ? "0" : align === "right" ? "-100%" : "-50%";
  const rules = [
    // CURVE: sirf ye ek line badlo (-100 se 100). 0 = seedha.
    ...(curve ? [`--curve: ${curve};`] : []),
    "position: absolute;",
    `left: calc(50% + ${sc(numeric(element.left, 0))}) !important;`,
    "right: auto !important;",
    `width: ${curve ? `${maxWidth}%` : "max-content"} !important;`,
    `max-width: ${maxWidth}% !important;`,
    "height: auto !important;",
    "margin: 0;",
    `padding: ${curve ? "0" : "0 calc(4px * var(--s, 1))"};`,
    "box-sizing: border-box;",
    `text-align: ${align} !important;`,
    // sirf wahi font jo user ne likha, koi extra fallback nahi
    ...(element.font ? [`font-family: '${element.font}';`] : []),
    `font-weight: ${numeric(element.weight, 400)};`,
    ...(element.color ? [`color: ${element.color};`] : []),
    `line-height: ${numeric(element.lineHeight, 1.2)};`,
    `opacity: ${numeric(element.opacity, 1)};`,
    "white-space: normal;",
    "overflow-wrap: break-word;",
  ];
  if (withPos) {
    // split date parts: top / font-size live in the CSS (no inline style / placeholders)
    rules.push(`top: calc(${sc(numeric(element.top, 0))}) !important;`);
    rules.push(`font-size: calc(${sc(numeric(element.size, 20))}) !important;`);
  }
  if (element.textTransform) rules.push(`text-transform: ${element.textTransform};`);
  if (element.italic) rules.push("font-style: italic;");
  if (numeric(element.letterSpacing, 0)) rules.push(`letter-spacing: ${numeric(element.letterSpacing, 0)}em;`);
  const textShadow = buildTextShadow(element);
  if (textShadow) rules.push(`text-shadow: ${textShadow};`);
  if (customShadowVar(element)) rules.push(customShadowVar(element));
  rules.push(`transform: translateX(${shiftX}) rotate(${numeric(element.rotate, 0)}deg);`);
  rules.push("transform-origin: center center;");
  const base = `.${className} {\n${rules.map((rule) => `  ${rule}`).join("\n")}\n}`;
  return curve ? `${base}\n${curveCss(className, element)}` : base;
};

/*
  `sep` = date separator ("-", "/", "."  or "").
  - split mode: every split part (except the right-most one on screen) gets a
    separator span. It is position:absolute, so the element's centre never moves.
  - normal mode: separator spans are put inside .date-row (see buildJs).
  Nothing here needs a change in the renderer: it all lives inside cssCode / jsCode.
*/
const SPLIT_CLASS = { day: "date-day", month: "date-month", year: "date-year" };

const buildCss = (els, sep = "", timeCase = "default") => {
  const css = [
    `.invite-wrapper {
  position: relative;
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  width: 100%;
  height: 100%;
}`,
    `.invite-card {
  position: relative;
  width: 100%;
  text-align: center;
}`,
  ];

  if (els.name.on) css.push(textCss("name", els.name));
  if (els.name2.on) css.push(textCss("name2", els.name2));
  if (els.age.on) {
    css.push(textCss("age", els.age));
    if (!getCurve("age", els.age)) css.push(ageSuffixCss(els.age));
  }

  if (els.hero.on) {
    const { hero } = els;
    // circle / oval = hamesha 50% (oval mein width != height hoti hai, isliye ellipse banta hai).
    // Warna: agar koi corner alag bhara hai to 4 values (TL TR BR BL), khali corner "radius" ki value leta hai.
    // Warna "radius" (px), warna shape ka default.
    const corners = [hero.radiusTL, hero.radiusTR, hero.radiusBR, hero.radiusBL];
    const baseRadius = !isBlank(hero.radius) ? numeric(hero.radius, 0) : hero.shape === "rounded" ? 16 : 0;
    const radius =
      ["circle", "oval"].includes(hero.shape)
        ? "50%"
        : corners.some((v) => !isBlank(v))
          ? corners.map((v) => `calc${sc(isBlank(v) ? baseRadius : numeric(v, 0))}`).join(" ") // TL TR BR BL
          : !isBlank(hero.radius)
            ? `calc${sc(numeric(hero.radius, 0))}`
            : hero.shape === "rounded"
              ? "16px"
              : "0";

    const heroShadow = cleanShadow(hero.boxShadow);

    // Centered with plain `left` math (no translateX), so nothing else that sets
    // `transform` on the photo box (drag / zoom) can push it off position.
    const heroRotate = numeric(hero.rotate, 0);
    css.push(`.template-image-wrapper {
  position: absolute;
  left: calc(50% + ${sc(numeric(hero.left, 0))} - ${sc(numeric(hero.w, 120) / 2)});
  right: auto;
  margin: 0;${heroRotate ? `\n  transform: rotate(${heroRotate}deg) !important;` : ""}
  transform-origin: center center;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: ${radius};
  border: ${numeric(hero.borderWidth, 0)}px solid ${hero.borderColor};
  opacity: ${numeric(hero.opacity, 1)};${heroShadow ? `\n  box-shadow: ${scaleShadow(heroShadow)};` : ""}
}`);
    css.push(`.template-image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}`);
  }

  if (els.date.on) {
    const { date } = els;
    const shadow = buildTextShadow(date);
    // align: left / center / right (baaki fields jaisa): `left` value us edge / center ka point hai
    const dAlign = ["left", "right"].includes(date.align) ? date.align : "center";
    const dShift = dAlign === "left" ? "0" : dAlign === "right" ? "-100%" : "-50%";
    const dJustify = dAlign === "left" ? "flex-start" : dAlign === "right" ? "flex-end" : "center";
    css.push(`.date-row {
  position: absolute;
  left: calc(50% + ${sc(numeric(date.left, 0))});
  right: auto;
  width: max-content;
  max-width: ${clamp(numeric(date.width, 80), 10, 100)}%;
  height: auto;
  margin: 0;
  padding: 0 calc(4px * var(--s, 1));
  box-sizing: border-box;
  transform: translateX(${dShift}) rotate(${numeric(date.rotate, 0)}deg);
  transform-origin: center center;
  display: flex;
  justify-content: ${dJustify};
  align-items: center;
  flex-wrap: wrap;
  gap: calc(${sep ? 2 : 8}px * var(--s, 1));
  text-align: ${dAlign};
  line-height: ${numeric(date.lineHeight, 1.2)};
  opacity: ${numeric(date.opacity, 1)};
}`);
    css.push(`.month, .day {
  ${date.font ? `font-family: '${date.font}';\n  ` : ""}font-weight: ${numeric(date.weight, 400)};${date.color ? `\n  color: ${date.color};` : ""}${date.italic ? "\n  font-style: italic;" : ""}${
      numeric(date.letterSpacing, 0) ? `\n  letter-spacing: ${numeric(date.letterSpacing, 0)}em;` : ""
    }${shadow ? `\n  text-shadow: ${shadow};` : ""}${customShadowVar(date) ? `\n  ${customShadowVar(date)}` : ""}
}`);
  }

  // split date parts (+ separator after every part except the right-most one on screen)
  const splitOrder = SPLIT_KEYS.filter((key) => els[key].on).sort(
    (a, b) => numeric(els[a].left, 0) - numeric(els[b].left, 0)
  );
  SPLIT_KEYS.forEach((key) => {
    if (!els[key].on) return;
    css.push(textCss(SPLIT_CLASS[key], els[key], true));
  });
  // separator is a real <span> inside the element (works in preview, invite page and download)
  if (sep && splitOrder.length > 1) {
    css.push(`.date-sep-abs {
  position: absolute;
  left: 100%;
  top: 0;
  padding-left: calc(2px * var(--s, 1));
  white-space: nowrap;
}`);
  }

  if (els.time.on) css.push(textCss("time", { ...els.time, textTransform: TIME_TRANSFORM[timeCase] }));
  if (els.address.on) css.push(textCss("address", els.address));

  return css.join("\n");
};

// AGE: st / nd / rd / th ko alag span mein daalte hain, taaki uska size / position set ho sake
const ordinalSuffix = (value) => {
  const n = parseInt(value, 10);
  if (n % 100 >= 11 && n % 100 <= 13) return "th";
  return { 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th";
};

const wrapAgeSuffix = (suffix) => {
  const text = suffix || "";
  const span = (t) => `<span class="age-suffix">${t}</span>`;
  if (!text.trim()) return span("th") + text;
  const hit = text.match(/^(\s*)(st|nd|rd|th)(?=$|[^a-z]|birthday|bday|anniversary)/i);
  if (hit) return hit[1] + span(hit[2]) + text.slice(hit[0].length);
  if (/^\s*(birthday|bday|b'day|anniversary)/i.test(text)) return span("th") + text;
  return text; // jaise " Years"
};

const ageSuffixCss = (el) => {
  const rules = [
    "display: inline-block;",
    "position: relative;",
    `font-size: ${clamp(numeric(el.suffixSize, 100), 10, 300)}%;`,
    `left: calc(${sc(numeric(el.suffixX, 0))});`,
    `top: calc(${sc(numeric(el.suffixY, 0))});`,
  ];
  if (el.suffixColor) rules.push(`color: ${el.suffixColor};`);
  if (el.suffixFont) rules.push(`font-family: '${el.suffixFont}';`);
  if (!isBlank(el.suffixWeight)) rules.push(`font-weight: ${numeric(el.suffixWeight, 400)};`);
  if (el.suffixItalic !== undefined) rules.push(`font-style: ${el.suffixItalic ? "italic" : "normal"};`);
  if (!isBlank(el.suffixLetterSpacing)) rules.push(`letter-spacing: ${numeric(el.suffixLetterSpacing, 0)}em;`);
  if (!isBlank(el.suffixOpacity)) rules.push(`opacity: ${numeric(el.suffixOpacity, 1)};`);
  if (numeric(el.suffixRotate, 0)) rules.push(`transform: rotate(${numeric(el.suffixRotate, 0)}deg);`);

  const ownShadow = ["suffixStrokeWidth", "suffixStrokeColor", "suffixShadowSize", "suffixTextShadow"]
    .some((k) => !isBlank(el[k]));
  if (ownShadow) {
    const style = {
      strokeWidth: isBlank(el.suffixStrokeWidth) ? el.strokeWidth : el.suffixStrokeWidth,
      strokeColor: el.suffixStrokeColor || el.strokeColor,
      shadowSize: isBlank(el.suffixShadowSize) ? el.shadowSize : el.suffixShadowSize,
      textShadow: !isBlank(el.suffixTextShadow)
        ? el.suffixTextShadow
        : isBlank(el.suffixShadowSize) ? el.textShadow : "",
    };
    rules.push(`text-shadow: ${buildTextShadow(style) || "none"};`);
    if (customShadowVar(style)) rules.push(customShadowVar(style));
  }
  return `.age .age-suffix {\n${rules.map((r) => `  ${r}`).join("\n")}\n}`;
};

// W = template width (curve ke arc ki geometry ke liye)
const buildJs = (els, sep = "", W = 377) => {
  const rows = [];

  if (els.name.on) {
    rows.push(`<div class="name editable editborder" data-field="name" style="font-size:{{nameFontSize}}px;top:{{namePosition}}px;">${curveWrap("name", els.name, `{{name}}${els.name.suffix || ""}`, W)}</div>`);
  }
  if (els.name2.on) {
    rows.push(`<div class="name2 editable editborder" data-field="name2" style="font-size:{{name2FontSize}}px;top:{{name2Position}}px;">${curveWrap("name2", els.name2, "{{name2}}", W)}</div>`);
  }
  if (els.age.on) {
    // prefix / suffix are fixed template text, {{age}} is filled by the renderer
    // curve (SVG) mein span nahi chalta
    const ageSuffix = getCurve("age", els.age) ? els.age.suffix || "" : wrapAgeSuffix(els.age.suffix);
    const ageInner = `${els.age.prefix || ""}{{age}}${ageSuffix}`;
    rows.push(`<div class="age editable editborder" data-field="age" style="font-size:{{ageFontSize}}px;top:{{agePosition}}px;">${curveWrap("age", els.age, ageInner, W)}</div>`);
  }
  if (els.hero.on) {
    rows.push(`<div class="template-image-wrapper" id="heroImage" style="top:{{imgCirclePosition}}px;width:{{imgCircleWidth}}px;height:{{imgCircleHeight}}px;">
{{#if image}}<img src="{{image}}" alt="host image" class="template-image" />{{/if}}
</div>`);
  }
  if (els.date.on) {
    // With a separator the order is always day SEP month SEP year.
    // The separator span has class "month date-sep" so it gets the same font / color / stroke.
    const s = sep ? `<span class="month date-sep">${sep}</span>` : "";
    const parts = sep
      ? `<span class="day">{{day}}</span>${s}<span class="month">{{month}}</span>${s}<span class="month">{{year}}</span>`
      : `<span class="month">{{month}}</span>
<span class="day">{{day}}</span>
<span class="month">{{year}}</span>`;
    rows.push(`<div class="date-row editable editborder" data-field="date" style="top:{{dateTimePosition}}px;font-size:{{dateTimeFontSize}}px;">
${parts}
</div>`);
  }
  // split parts: separator goes after every part except the right-most one on screen
  const splitOrder = SPLIT_KEYS.filter((key) => els[key].on).sort(
    (a, b) => numeric(els[a].left, 0) - numeric(els[b].left, 0)
  );
  const lastSplit = splitOrder[splitOrder.length - 1];
  const tail = (key) => (sep && key !== lastSplit ? `<span class="date-sep-abs">${sep}</span>` : "");
  if (els.day.on) rows.push(`<div class="date-day editable editborder" data-field="day">{{day}}${tail("day")}</div>`);
  if (els.month.on) rows.push(`<div class="date-month editable editborder" data-field="month">{{month}}${tail("month")}</div>`);
  if (els.year.on) rows.push(`<div class="date-year editable editborder" data-field="year">{{year}}${tail("year")}</div>`);
  if (els.time.on) {
    const timeInner = `${els.time.prefix || ""}{{time}}`;
    rows.push(`<div class="time editable editborder" data-field="time" style="top:{{dayPosition}}px;font-size:{{dayFontSize}}px;">${curveWrap("time", els.time, timeInner, W)}</div>`);
  }
  if (els.address.on) {
    rows.push(`<div class="address editable editborder" data-field="address" style="top:{{addressPosition}}px;font-size:{{addressFontSize}}px;">${curveWrap("address", els.address, "{{address}}", W)}</div>`);
  }

  return `<div class="invite-wrapper">
<div class="invite-card" style="height:{{imgHeight}}px;position:relative;">
${rows.join("\n")}
</div>
</div>`;
};

/* ------------------------------------------------------------------
   UI pieces
------------------------------------------------------------------- */
const styles = {
  page: {
    padding: "24px clamp(12px, 2.2vw, 32px)",
    maxWidth: 1600,
    margin: "0 auto",
    fontFamily: "Inter, Arial, sans-serif",
    color: "#20243a",
    background: "#f5f6fb",
  },
  layout: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr) minmax(320px, 460px)",
    gap: 22,
    alignItems: "start",
  },
  panel: {
    border: "1px solid #e6e8f0",
    borderRadius: 18,
    padding: 22,
    background: "#fff",
    marginBottom: 16,
    boxShadow: "0 8px 24px rgba(31, 41, 72, .045)",
  },
  label: {
    display: "block",
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: ".025em",
    color: "#626982",
    marginBottom: 8,
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(2,minmax(0,1fr))",
    gap: 14,
  },
  button: {
    padding: "10px 15px",
    border: "1px solid #e0e3ed",
    borderRadius: 10,
    background: "#fff",
    color: "#454b63",
    fontSize: 13,
    fontWeight: 700,
    cursor: "pointer",
    transition: "all .15s ease",
  },
};

function Field({ label, children }) {
  return (
    <label style={{ display: "block", minWidth: 0 }}>
      <span style={styles.label}>{label}</span>
      {children}
    </label>
  );
}

/*
  Keep the exact text typed by the user in React state.
  Empty string stays empty; partial decimal values such as "0." are allowed.
*/
function NumberField({ value, onChange }) {
  return (
    <input
      className="tb-field-input"
      type="text"
      inputMode="decimal"
      value={value ?? ""}
      autoComplete="off"
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

// Convert any valid hex (#abc, #aabbcc, #aabbccdd) to the 6-digit form <input type="color"> needs
const toPicker = (v) => {
  const t = (v || "").trim();
  if (/^#[0-9a-f]{6}$/i.test(t)) return t;
  if (/^#[0-9a-f]{3}$/i.test(t)) return "#" + [...t.slice(1)].map((c) => c + c).join("");
  if (/^#[0-9a-f]{8}$/i.test(t)) return t.slice(0, 7);
  return "#000000";
};

/*
  Color picker + text box. You can pick a color OR paste a hex code
  (with or without "#"). The value is applied as soon as it is a valid hex.
*/
function ColorField({ value, onChange }) {
  const [text, setText] = useState(value || "");

  useEffect(() => {
    setText(value || "");
  }, [value]);

  const handleText = (raw) => {
    setText(raw);
    let t = raw.trim();
    if (/^([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(t)) t = `#${t}`; // pasting without "#"
    if (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(t)) onChange(t);
  };

  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <input
        type="color"
        className="tb-field-input"
        style={{ width: 52, padding: 2, flex: "0 0 auto" }}
        value={toPicker(value)}
        onChange={(event) => onChange(event.target.value)}
      />
      <input
        className="tb-field-input"
        type="text"
        value={text}
        placeholder="#567AAE"
        spellCheck={false}
        autoComplete="off"
        onChange={(event) => handleText(event.target.value)}
      />
    </div>
  );
}

// Field + NumberField bound to one property of an element
const NumField = ({ label, element, prop, onChange }) => (
  <Field label={label}>
    <NumberField value={element[prop]} onChange={(value) => onChange({ [prop]: value })} />
  </Field>
);

/*
  Curve slider (YouTube ki progress line jaisa). Beech = 0 (seedha),
  right = upar arch, left = neeche smile. Number box mein exact value bhi likh sakte ho.
  Ye value elements[key].curve hai -> cssCode mein `--curve: N;` banke save hoti hai.
*/
const CurveSlider = ({ value, onChange }) => {
  const current = Math.round(clamp(numeric(value, 0), -100, 100));
  return (
    <Field label={`Curve: ${current} (left = neeche smile, beech = seedha, right = upar arch)`}>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <input
          type="range"
          min={-100}
          max={100}
          step={1}
          value={current}
          onChange={(event) => onChange(Number(event.target.value))}
          onDoubleClick={() => onChange(0)}
          title="Double click = seedha (0)"
          style={{ flex: 1, minWidth: 0, accentColor: "#567AAE", cursor: "pointer" }}
        />
        <input
          className="tb-field-input"
          type="text"
          inputMode="numeric"
          value={value ?? ""}
          onChange={(event) => onChange(event.target.value)}
          style={{ width: 64, flex: "0 0 auto", textAlign: "center" }}
        />
      </div>
    </Field>
  );
};
const SuffixStyle = ({ element, onChange }) => {
  const input = (label, prop, base) => (
    <Field label={label}>
      <input
        className="tb-field-input"
        value={element[prop] ?? ""}
        placeholder={String(element[base] ?? "")}
        onChange={(e) => onChange({ [prop]: e.target.value })}
      />
    </Field>
  );
  const color = (label, prop, base) => (
    <Field label={label}>
      <ColorField value={element[prop] || element[base]} onChange={(v) => onChange({ [prop]: v })} />
    </Field>
  );

  return (
    <>
      <div className="tb-editor-section-title">st / nd / rd / th ka style (khali = Age jaisa)</div>
      <div style={styles.grid}>
        {color("Color", "suffixColor", "color")}
        {input("Font family", "suffixFont", "font")}
        {input("Font weight", "suffixWeight", "weight")}
        {input("Letter spacing (em)", "suffixLetterSpacing", "letterSpacing")}
        {input("Opacity (0-1)", "suffixOpacity")}
        {input("Rotate (degrees)", "suffixRotate")}
        {input("Stroke width (px)", "suffixStrokeWidth", "strokeWidth")}
        {color("Stroke color", "suffixStrokeColor", "strokeColor")}
        {input("Shadow (px)", "suffixShadowSize", "shadowSize")}
        {input("Custom shadow", "suffixTextShadow", "textShadow")}
      </div>
      <label className="tb-check-label">
        <input
          type="checkbox"
          checked={!!(element.suffixItalic ?? element.italic)}
          onChange={(e) => onChange({ suffixItalic: e.target.checked })}
        /> Italic
      </label>
    </>
  );
};
const TextEditor = ({ elementKey, element, onChange, onReset }) => {
  const isSample = ["name", "name2", "address", "age"].includes(elementKey);
  const canCurve = CURVE_KEYS.includes(elementKey);
  const fields = FIELDS[elementKey];
  const n = (label, prop) => <NumField label={label} element={element} prop={prop} onChange={onChange} />;

  return (
    <div style={{ display: "grid", gap: 10 }}>
      {isSample && (
        <Field label={elementKey === "age" ? "Preview age (database mein save nahi hota)" : "Preview text (database mein save nahi hota)"}>
          <input
            className="tb-field-input"
            value={element.sample ?? ""}
            inputMode={elementKey === "age" ? "numeric" : undefined}
            onChange={(event) => onChange({ sample: event.target.value })}
          />
        </Field>
      )}

      {elementKey === "name" && (
        <Field label="Name ke baad fixed text (jaise: ’s)">
          <input
            className="tb-field-input"
            value={element.suffix ?? ""}
            onChange={(event) => onChange({ suffix: event.target.value })}
          />
        </Field>
      )}

      {elementKey === "time" && (
        <Field label="Time prefix">
          <input
            className="tb-field-input"
            value={element.prefix ?? ""}
            onChange={(event) => onChange({ prefix: event.target.value })}
          />
        </Field>
      )}

      {elementKey === "age" && (
        <div style={styles.grid}>
          <Field label="Age prefix (jaise: Turning )">
            <input
              className="tb-field-input"
              value={element.prefix ?? ""}
              onChange={(event) => onChange({ prefix: event.target.value })}
            />
          </Field>
          <Field label="Age suffix (jaise: th Birthday / Years)">
            <input
              className="tb-field-input"
              value={element.suffix ?? ""}
              onChange={(event) => onChange({ suffix: event.target.value })}
            />
          </Field>
        </div>
      )}

      {elementKey === "age" && (
        <>
          <div className="tb-editor-section-title">st / nd / rd / th ka size aur position</div>
          {numeric(element.curve, 0) !== 0 ? (
            <div className="tb-message" style={{ margin: 0 }}>
              Curve wale age mein ye kaam nahi karega. Iske liye Curve 0 karo.
            </div>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              {[
                ["suffixSize", "Size (%)", 20, 200, 100],
                ["suffixX", "Left / Right (px, minus = left)", -100, 100, 0],
                ["suffixY", "Upar / Neeche (px, minus = upar)", -100, 100, 0],
              ].map(([prop, label, min, max, fallback]) => (
                <Field key={prop} label={label}>
                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <input
                      type="range"
                      min={min}
                      max={max}
                      value={numeric(element[prop], fallback)}
                      onChange={(event) => onChange({ [prop]: Number(event.target.value) })}
                      style={{ flex: 1, minWidth: 0, accentColor: "#567AAE" }}
                    />
                    <input
                      className="tb-field-input"
                      type="text"
                      value={element[prop] ?? ""}
                      onChange={(event) => onChange({ [prop]: event.target.value })}
                      style={{ width: 64, flex: "0 0 auto", textAlign: "center" }}
                    />
                  </div>
                </Field>
              ))}
            </div>
          )}
        </>
      )}
      {elementKey === "age" && !numeric(element.curve, 0) && (
        <SuffixStyle element={element} onChange={onChange} />
      )}
      <div className="tb-editor-section-title">Position &amp; max width (border text ke size ke hisaab se auto hoga)</div>
      <div style={styles.grid}>
        {n(`${fields.pos} (top px)`, "top")}
        {n(`${fields.left} (left/right px)`, "left")}
        {n(canCurve && numeric(element.curve, 0) ? "Max width (%) - curve ke arc ki chaudai" : "Max width (%) - isse lamba ho to wrap hoga", "width")}
      </div>

      <div className="tb-editor-section-title">Font</div>
      <div style={styles.grid}>
        {n(`${fields.size} (px)`, "size")}
        <Field label="Font family (Google Font ka naam, jaise Bangers)">
          <input
            className="tb-field-input"
            value={element.font ?? ""}
            onChange={(event) => onChange({ font: event.target.value })}
          />
        </Field>
        {n("Font weight (300–900)", "weight")}
        <Field label="Text color (hex paste kar sakte ho)">
          <ColorField value={element.color} onChange={(value) => onChange({ color: value })} />
        </Field>
        {n("Line height", "lineHeight")}
        {n("Letter spacing (em)", "letterSpacing")}
        {n("Opacity (0-1)", "opacity")}
      </div>

      <div className="tb-editor-section-title">Stroke (text outline) &amp; Shadow</div>
      <div style={styles.grid}>
        {n("Stroke width (px, 0 = off)", "strokeWidth")}
        <Field label="Stroke color (hex paste kar sakte ho)">
          <ColorField value={element.strokeColor} onChange={(value) => onChange({ strokeColor: value })} />
        </Field>
        {n("Shadow (px likho, 0 = off)", "shadowSize")}
        <Field label="Custom shadow (jaise: 0px 4px 12px rgba(255, 0, 0, 0.30))">
          <input
            className="tb-field-input"
            type="text"
            value={element.textShadow ?? ""}
            placeholder="0px 4px 12px rgba(255, 0, 0, 0.30)"
            spellCheck={false}
            autoComplete="off"
            onChange={(event) => onChange({ textShadow: event.target.value })}
          />
        </Field>
      </div>

      <div className="tb-editor-section-title">Text align</div>
      <Field label="Text align (left = left se likhna shuru, right = right se, center = beech se)">
        <select
          className="tb-field-input"
          value={element.align || "center"}
          disabled={canCurve && numeric(element.curve, 0) !== 0}
          onChange={(event) => onChange({ align: event.target.value })}
        >
          <option value="center">Center</option>
          <option value="left">Left</option>
          <option value="right">Right</option>
        </select>
      </Field>
      {element.align && element.align !== "center" && !(canCurve && numeric(element.curve, 0) !== 0) && (
        <div className="tb-message" style={{ margin: 0 }}>
          {element.align === "left"
            ? "Left align: upar wali left value text ki LEFT edge hai, text right ki taraf badhega."
            : "Right align: upar wali left value text ki RIGHT edge hai, text left ki taraf badhega."}
        </div>
      )}

      <div className="tb-editor-section-title">Rotate &amp; Curve</div>
      {n(`${fields.rotate} (degrees)`, "rotate")}
      {canCurve && (
        <CurveSlider value={element.curve} onChange={(curve) => onChange({ curve })} />
      )}
      {canCurve && numeric(element.curve, 0) !== 0 && (
        <div className="tb-message" style={{ margin: 0 }}>
          Save karne par cssCode mein ye line jayegi: <code>--curve: {getCurve(elementKey, element)};</code> Curve wala text wrap nahi hota, sabse lamba naam arc mein fit ho itni max width rakho. Curve mein align kaam nahi karta (hamesha center).
        </div>
      )}

      <div style={{ display: "flex", gap: 16 }}>
        <label className="tb-check-label">
          <input type="checkbox" checked={!!element.italic} onChange={(event) => onChange({ italic: event.target.checked })} /> Italic
        </label>
      </div>

      <button type="button" className="tb-action-button" style={styles.button} onClick={onReset}>
        Reset {LABELS[elementKey]}
      </button>
    </div>
  );
};

const PhotoEditor = ({ element, onChange, onReset }) => {
  const isCircle = element.shape === "circle";
  const isRound = isCircle || element.shape === "oval"; // dono mein border-radius 50% hota hai
  const n = (label, prop) => <NumField label={label} element={element} prop={prop} onChange={onChange} />;

  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div className="tb-editor-section-title">Photo position &amp; dimensions</div>
      <div style={styles.grid}>
        {n("templateCirclePosition (top px)", "top")}
        {n("templateCircleLeft (left/right px)", "left")}
        <Field label="templateCircleWidth (px)">
          <NumberField
            value={element.w}
            onChange={(value) => onChange({ w: value, ...(isCircle ? { h: value } : {}) })}
          />
        </Field>
        <Field label="templateCircleHeight (px)">
          <NumberField
            value={element.h}
            onChange={(value) => onChange({ h: value, ...(isCircle ? { w: value } : {}) })}
          />
        </Field>
        <Field label="Shape">
          <select
            className="tb-field-input"
            value={element.shape ?? ""}
            onChange={(event) => {
              const shape = event.target.value;
              onChange({ shape, ...(shape === "circle" ? { h: element.w } : {}) });
            }}
          >
            {isBlank(element.shape) && <option value="">-- select shape --</option>}
            <option value="circle">Circle</option>
            <option value="oval">Oval (width aur height alag)</option>
            <option value="rounded">Rounded rectangle</option>
            <option value="square">Square / Rectangle</option>
          </select>
        </Field>
        <Field label={isRound ? "Border radius (px) — circle/oval mein kaam nahi karta" : "Border radius (sab corners, px)"}>
          <NumberField
            value={element.radius}
            onChange={(value) =>
              onChange({ radius: value, radiusTL: "", radiusTR: "", radiusBR: "", radiusBL: "" })
            }
          />
        </Field>
      </div>

      {!isRound && (
        <>
          <div className="tb-editor-section-title">
            Corners alag alag (pehle &quot;sab corners&quot; bharo, phir jo corner alag chahiye sirf wahi badlo)
          </div>
          <div style={styles.grid}>
            {n("Top-left radius (px)", "radiusTL")}
            {n("Top-right radius (px)", "radiusTR")}
            {n("Bottom-left radius (px)", "radiusBL")}
            {n("Bottom-right radius (px)", "radiusBR")}
          </div>
        </>
      )}

      <div className="tb-editor-section-title">Photo border</div>
      <div style={styles.grid}>
        {n("Border width (px)", "borderWidth")}
        <Field label="Photo border color (sirf photo ka)">
          <ColorField value={element.borderColor} onChange={(value) => onChange({ borderColor: value })} />
        </Field>
        {n("Opacity (0-1)", "opacity")}
        {n("templateCircleRotate (degrees)", "rotate")}
      </div>

      <div className="tb-editor-section-title">Box shadow (CSS jaise likho)</div>
      <Field label="box-shadow (jaise: 0 4px 12px rgba(0,0,0,0.3))">
        <input
          className="tb-field-input"
          type="text"
          value={element.boxShadow ?? ""}
          placeholder="0 4px 12px 2px rgba(0,0,0,0.3)"
          spellCheck={false}
          autoComplete="off"
          onChange={(event) => onChange({ boxShadow: event.target.value })}
        />
      </Field>
      <div className="tb-message" style={{ margin: 0 }}>
        Format: <code>x y blur spread color</code>. Multiple shadows comma se alag karo. &quot;box-shadow:&quot; prefix ya &quot;;&quot; paste karoge to bhi chalega. <code>inset</code> shadow photo ke andar nahi dikhega (image uske upar hoti hai).
      </div>

      <button type="button" className="tb-action-button" style={styles.button} onClick={onReset}>
        Reset photo
      </button>
    </div>
  );
};

/* ------------------------------------------------------------------
   EDIT MODE: rebuild builder state from a saved template.
   Numbers come from configs.templateinfo; font / color / stroke / etc.
   are read back out of the saved cssCode (curve bhi: --curve).
------------------------------------------------------------------- */
const getRuleBlock = (css, selectorRegex) => {
  const match = css.match(new RegExp(`${selectorRegex}\\s*\\{([^}]*)\\}`));
  return match ? match[1] : "";
};

const getProp = (block, prop) => {
  const match = block.match(new RegExp(`(?:^|[;\\s])${prop}\\s*:\\s*([^;]+);`));
  return match ? match[1].replace(/\s*!important/, "").trim() : "";
};

const RING_REGEX =
  /calc\((-?[\d.]+)px \* var\(--s, 1\)\)\s+calc\((-?[\d.]+)px \* var\(--s, 1\)\)\s+0\s+(#[0-9a-fA-F]{3,8}|[a-zA-Z]+)/g;

const parseTextStyle = (block) => {
  const out = {};
  if (!block) return out;

  // purane templates mein ", cursive" bhi hota hai: sirf pehla naam uthate hain
  const family = getProp(block, "font-family").match(/^['"]?([^'",]+)['"]?/);
  if (family) out.font = family[1].trim();

  const color = getProp(block, "color");
  if (color) out.color = color;

  [
    ["weight", "font-weight"],
    ["lineHeight", "line-height"],
    ["opacity", "opacity"],
    ["letterSpacing", "letter-spacing"],
  ].forEach(([name, prop]) => {
    const value = parseFloat(getProp(block, prop));
    if (Number.isFinite(value)) out[name] = value;
  });

  out.italic = /font-style:\s*italic/.test(block);

  // text-align: left / right / center
  const ta = getProp(block, "text-align");
  if (["left", "right", "center"].includes(ta)) out.align = ta;

  const shadowValue = getProp(block, "text-shadow");
  // new format: 0 calc(Ypx * var(--s, 1)) calc(Bpx * var(--s, 1)) rgba(0,0,0,.35)
  // old format: 0 1px 4px rgba(0,0,0,.35)
  const shadowHit =
    shadowValue.match(
      /0\s+calc\((-?[\d.]+)px \* var\(--s, 1\)\)\s+calc\(([\d.]+)px \* var\(--s, 1\)\)\s+rgba\(0,\s*0,\s*0,\s*\.35\)/
    ) || shadowValue.match(/0\s+(-?[\d.]+)px\s+([\d.]+)px\s+rgba\(0,\s*0,\s*0,\s*\.35\)/);
  out.shadowSize = shadowHit ? Number(shadowHit[2]) : 0;

  let maxRadius = 0;
  let strokeColor = "";
  let hit;
  RING_REGEX.lastIndex = 0;
  while ((hit = RING_REGEX.exec(shadowValue)) !== null) {
    maxRadius = Math.max(maxRadius, Math.hypot(Number(hit[1]), Number(hit[2])));
    if (!strokeColor) strokeColor = hit[3];
  }
  if (maxRadius > 0) out.strokeWidth = Math.round(maxRadius * 100) / 100;
  if (strokeColor) out.strokeColor = strokeColor;

  out.textShadow = getProp(block, "--custom-shadow");
  if (out.textShadow) out.shadowSize = 0;

  return out;
};

const TEXT_SELECTORS = {
  day: "\\.date-day",
  month: "\\.date-month",
  year: "\\.date-year",
  name: "\\.name",
  name2: "\\.name2",
  age: "\\.age",
  time: "\\.time",
  address: "\\.address",
};

const CLASS_CHECKS = {
  day: 'class="date-day ',
  month: 'class="date-month ',
  year: 'class="date-year ',
  name: 'class="name ',
  name2: 'class="name2 ',
  age: 'class="age ',
  date: 'class="date-row',
  time: 'class="time ',
  address: 'class="address ',
  hero: "template-image-wrapper",
};

const str = (v) => (v === undefined || v === null ? "" : String(v));
const num = (value, fallback) => (isBlank(value) || !Number.isFinite(Number(value)) ? fallback : Number(value));

// All places the background image might live. The preview <img> moves to the next one on error.
const buildBackgroundCandidates = (template, bgImageName) => {
  if (!bgImageName) {
    return typeof template.backgroundUrl === "string" && template.backgroundUrl ? [template.backgroundUrl] : [];
  }

  const list = [
    // EXACT same URL the renderer uses
    `${TEMPLATE_ASSESTS_URL_BASE}/${bgImageName}`,
    `${IMAGE_BASE_URL}/templates/${bgImageName}`,
  ];
  if (typeof template.backgroundUrl === "string" && template.backgroundUrl) list.push(template.backgroundUrl);
  if (BG_BASE_URL) list.push(`${BG_BASE_URL.replace(/\/+$/, "")}/${bgImageName}`);

  // The template's preview (webpUrl) is on S3, the background is most likely beside it
  if (typeof template.webpUrl === "string" && /^https?:\/\//.test(template.webpUrl)) {
    try {
      const { origin } = new URL(template.webpUrl);
      const dir = template.webpUrl.slice(0, template.webpUrl.lastIndexOf("/"));
      list.push(`${origin}/templates/${bgImageName}`, `${dir}/${bgImageName}`, `${origin}/${bgImageName}`);
    } catch {
      /* ignore bad url */
    }
  }

  list.push(
    `${BASE_URL}/uploads/templates/${bgImageName}`,
    `${BASE_URL}/templates/${bgImageName}`,
    `${BASE_URL}/uploads/${bgImageName}`
  );
  return [...new Set(list)];
};

// All places the background VIDEO might live (same idea as the image). The <video> tries the next on error.
const buildVideoCandidates = (template, videoName) => {
  const direct = [template.backgroundVideoUrl, template.bgVideoUrl, template.videoUrl].filter(
    (value) => typeof value === "string" && value
  );
  if (!videoName) return [...new Set(direct)];

  const list = [
    `${TEMPLATE_ASSESTS_URL_BASE}/${videoName}`,
    `${IMAGE_BASE_URL}/templates/${videoName}`,
    ...direct,
  ];
  if (typeof template.webpUrl === "string" && /^https?:\/\//.test(template.webpUrl)) {
    try {
      const { origin } = new URL(template.webpUrl);
      const dir = template.webpUrl.slice(0, template.webpUrl.lastIndexOf("/"));
      list.push(`${origin}/templates/${videoName}`, `${dir}/${videoName}`, `${origin}/${videoName}`);
    } catch {
      /* ignore bad url */
    }
  }
  list.push(`${BASE_URL}/uploads/templates/${videoName}`, `${BASE_URL}/templates/${videoName}`);
  return [...new Set(list)];
};

/* ------------------------------------------------------------------
   VIDEO TEXT TIMING (sirf video template)
   Har element ka showAt / hideAt (seconds) cssCode mein save hota hai:
   .name { --show-at: 27; --hide-at: 0; }   (0 = koi limit nahi)
------------------------------------------------------------------- */
const buildTimingCss = (els) =>
  Object.entries(CLASS_MAP)
    .map(([key, selector]) => {
      const show = numeric(els[key]?.showAt, 0);
      const hide = numeric(els[key]?.hideAt, 0);
      if (!els[key]?.on || (!show && !hide)) return "";
      return `${selector} { --show-at: ${show}; --hide-at: ${hide}; }`;
    })
    .filter(Boolean)
    .join("\n");

const readTiming = (css, selector) => {
  const hit = css.match(
    new RegExp(`\\${selector}\\s*\\{\\s*--show-at:\\s*([\\d.]+);\\s*--hide-at:\\s*([\\d.]+);`)
  );
  return { showAt: Number(hit?.[1]) || "", hideAt: Number(hit?.[2]) || "" };
};

const configsToBuilderState = (template) => {
  const cfg = template?.configs || {};
  const info = cfg.templateinfo || {};
  const css = cfg.cssCode || "";
  const js = cfg.jsCode || "";

  const elements = makeBlankEls();

  Object.keys(elements).forEach((key) => {
    elements[key].on = Boolean(js) && js.includes(CLASS_CHECKS[key]);
  });

  TEXT_KEYS.forEach((key) => {
    const base = elements[key];
    const f = FIELDS[key];
    const patch = {
      top: num(info[f.pos], base.top),
      left: num(info[f.left], base.left),
      width: num(info[f.width], base.width),
      size: num(info[f.size], base.size),
      rotate: num(info[f.rotate], base.rotate),
    };

    if (key === "date") {
      Object.assign(patch, parseTextStyle(getRuleBlock(css, "\\.month,\\s*\\.day")));
      const rowBlock = getRuleBlock(css, "\\.date-row");
      const rowLineHeight = parseFloat(getProp(rowBlock, "line-height"));
      const rowOpacity = parseFloat(getProp(rowBlock, "opacity"));
      if (Number.isFinite(rowLineHeight)) patch.lineHeight = rowLineHeight;
      if (Number.isFinite(rowOpacity)) patch.opacity = rowOpacity;
      // date ka align .date-row ke text-align se aata hai
      const rowAlign = getProp(rowBlock, "text-align");
      if (["left", "right", "center"].includes(rowAlign)) patch.align = rowAlign;
    } else {
      Object.assign(patch, parseTextStyle(getRuleBlock(css, TEXT_SELECTORS[key])));
    }

    // CURVE: cssCode ke `.name { --curve: 30; }` se padha jata hai
    if (CURVE_KEYS.includes(key) && elements[key].on) {
      const cssCurve = parseFloat(getProp(getRuleBlock(css, TEXT_SELECTORS[key]), "--curve"));
      const oldHit = js.match(new RegExp(`data-field="${key}"[^>]*?data-curve="(-?[\\d.]+)"`));
      const hasSvg = js.includes(`tbc-${key}-`);
      patch.curve = hasSvg && Number.isFinite(cssCurve) ? cssCurve : oldHit ? Number(oldHit[1]) : 0;
    }

    // curve hone par text <svg><text><textPath> ke andar hota hai, isliye (?:<svg...)? optional hai
    if (key === "time") {
      const prefix = js.match(/data-field="time"[^>]*>(?:<svg[\s\S]*?<textPath[^>]*>)?([^{<]*)\{\{time\}\}/);
      if (prefix) patch.prefix = prefix[1];
    }

    if (key === "name") {
      const hit = js.match(/data-field="name"[^>]*>(?:<svg[\s\S]*?<textPath[^>]*>)?\{\{name\}\}([^<]*)/);
      if (hit) patch.suffix = hit[1];
    }

    // AGE: prefix / suffix are read back from the saved jsCode
    if (key === "age") {
      const sfx = getRuleBlock(css, "\\.age \\.age-suffix");
      patch.suffixSize = num(parseFloat(getProp(sfx, "font-size")), 100);
      const offset = (prop) => num(parseFloat((getProp(sfx, prop).match(/-?[\d.]+(?=px)/) || [])[0]), 0);
      patch.suffixX = offset("left");
      patch.suffixY = offset("top");
            const s = parseTextStyle(sfx);
      const put = (key, value) => {
        if (value !== undefined && value !== "") patch[key] = value;
      };
      put("suffixColor", s.color);
      put("suffixFont", s.font);
      put("suffixWeight", s.weight);
      put("suffixLetterSpacing", s.letterSpacing);
      put("suffixOpacity", s.opacity);
      put("suffixRotate", (sfx.match(/rotate\((-?[\d.]+)deg\)/) || [])[1]);
      if (/font-style:/.test(sfx)) patch.suffixItalic = s.italic;
      if (/text-shadow\s*:/.test(sfx)) {
        put("suffixStrokeWidth", s.strokeWidth || 0);
        put("suffixStrokeColor", s.strokeColor);
        put("suffixShadowSize", s.shadowSize);
        put("suffixTextShadow", s.textShadow);
      }
      const ageMatch = js.replace(/<span class="age-suffix">([^<]*)<\/span>/g, "$1").match(
        /data-field="age"[^>]*>(?:<svg[\s\S]*?<textPath[^>]*>)?([^{<]*)\{\{age\}\}([^<]*)<\/(?:div|textPath)>/
      );
      if (ageMatch) {
        patch.prefix = ageMatch[1];
        patch.suffix = ageMatch[2];
      }
    }

    elements[key] = { ...base, ...patch };
  });

  const heroBlock = getRuleBlock(css, "\\.template-image-wrapper");
  const heroPatch = {
    top: num(info.templateCirclePosition, elements.hero.top),
    left: num(info.templateCircleLeft, elements.hero.left),
    w: num(info.templateCircleWidth, elements.hero.w),
    h: num(info.templateCircleHeight, elements.hero.h),
    rotate: num(info.templateCircleRotate, elements.hero.rotate),
  };
  const radius = getProp(heroBlock, "border-radius");
  heroPatch.shape = !radius ? "" : radius.includes("50%") ? "circle" : radius !== "0" ? "rounded" : "square";
  // 50% radius + width != height = oval
  if (heroPatch.shape === "circle" && heroPatch.w !== heroPatch.h) heroPatch.shape = "oval";
  // radius: 1 value = sab corners, 4 values = TL TR BR BL
  const radiusVals = [...radius.matchAll(/calc\((-?[\d.]+)px \* var\(--s, 1\)\)/g)].map((m) => Number(m[1]));
  if (!radius.includes("50%")) {
    if (radiusVals.length === 4) {
      [heroPatch.radiusTL, heroPatch.radiusTR, heroPatch.radiusBR, heroPatch.radiusBL] = radiusVals;
    } else if (radiusVals.length === 1) {
      heroPatch.radius = radiusVals[0];
    } else {
      const px = radius.match(/(-?[\d.]+)px/);
      if (px) heroPatch.radius = Number(px[1]);
    }
  }
  // photo ka border color cssCode se aata hai (configs.borderColor ab sirf edit border ka hai)
  const border = getProp(heroBlock, "border").match(/([\d.]+)px\s+solid\s+(\S+)/);
  if (border) {
    heroPatch.borderWidth = Number(border[1]);
    heroPatch.borderColor = border[2];
  }
  const heroOpacity = parseFloat(getProp(heroBlock, "opacity"));
  if (Number.isFinite(heroOpacity)) heroPatch.opacity = heroOpacity;
  // box-shadow: scaled calc() hata ke wahi text jo user ne likha tha
  const heroShadow = getProp(heroBlock, "box-shadow");
  if (heroShadow) heroPatch.boxShadow = unscaleShadow(heroShadow);
  elements.hero = { ...elements.hero, ...heroPatch };

  Object.entries(CLASS_MAP).forEach(([key, selector]) =>
    Object.assign(elements[key], readTiming(css, selector))
  );

  const categoryName =
    typeof template.category === "string"
      ? template.category
      : template.category?.name || template.categoryName || "";

  const meta = {
    category: categoryName,
    themeName: str(cfg.nameParts?.themeName),
    ageNumber: str(cfg.nameParts?.ageNumber),
    eventName: str(cfg.nameParts?.eventName),
    formatType: str(cfg.nameParts?.formatType),
    dateFormatCase: str(cfg.dateFormatCase),
    dateSplit: Boolean(js) && js.includes('class="date-day '),
    nameCase: str(cfg.nameCase),
    name2Case: str(cfg.name2Case),
    addressCase: str(cfg.addressCase),
    monthCase: str(cfg.monthCase),
    // time case cssCode ke `.time { text-transform: ... }` se padha jata hai
    timeCase: TIME_TRANSFORM_REVERSE[getProp(getRuleBlock(css, "\\.time"), "text-transform")] || "default",
    nameLimit: str(cfg.charLimits?.name),
    name2Limit: str(cfg.charLimits?.name2),
    addressLimit: str(cfg.charLimits?.address),
    ageLimit: str(cfg.charLimits?.age),
    isBgRemove: cfg.isBgRemove === true || cfg.isBgRemove === "true",
    editBorderColor: str(cfg.borderColor),
    // preview only (not saved)
    previewDate: DEFAULT_PREVIEW_DATE,
    previewTime: DEFAULT_PREVIEW_TIME,
  };

  const bgImageName = cfg.bgImageName || template.bgImageName || "";
  const bgVideoName = cfg.bgVideoName || template.bgVideoName || "";

  return {
    meta,
    elements,
    size: { w: num(info.templateWidth, ""), h: num(info.templateHeight, "") },
    bgImageName,
    previewImageUrl:
      [template.webpUrl, template.previewUrl, template.previewImage].find(
        (value) => typeof value === "string" && value
      ) || "",
    backgroundCandidates: buildBackgroundCandidates(template, bgImageName),
    bgVideoName,
    videoCandidates: buildVideoCandidates(template, bgVideoName),
  };
};

/* ------------------------------------------------------------------
   Main component
------------------------------------------------------------------- */
export default function TemplateBuilder() {
  const [meta, setMeta] = useState(makeMeta);
  const [categories, setCategories] = useState(CATEGORIES);
  const [newCategory, setNewCategory] = useState("");

  const rememberCategory = useCallback((name) => {
    setCategories((prev) => mergeCategories(prev, [name]));
    try {
      const stored = mergeCategories(readStoredCategories(), [name]);
      window.localStorage.setItem(CATEGORY_STORAGE_KEY, JSON.stringify(stored));
    } catch {
      /* storage band ho to ignore */
    }
  }, []);

  // dropdown = default + is browser mein add ki hui + database ke templates wali
  useEffect(() => {
    setCategories((prev) => mergeCategories(prev, readStoredCategories()));

    (async () => {
      try {
        const res = await fetch(CATEGORY_LIST_URL, { headers: { Authorization: getToken() } });
        if (!res.ok) return;
        const json = await res.json();
        const list = Array.isArray(json) ? json : json.templates || json.data?.templates || json.data || [];
        if (!Array.isArray(list)) return;
        const names = list.map((t) =>
          typeof t.category === "string" ? t.category : t.category?.name || t.categoryName
        );
        setCategories((prev) => mergeCategories(prev, names));
      } catch (error) {
        console.error("[categories] load failed:", error);
      }
    })();
  }, []);

  const handleAddCategory = () => {
    const typed = cleanCategory(newCategory);
    if (!typed) return;
    const name = categories.find((c) => c.toLowerCase() === typed.toLowerCase()) || typed;
    rememberCategory(name);
    setMeta((prev) => ({ ...prev, category: name }));
    setNewCategory("");
  };
  // "image" ya "video": ek template mein dono background saath nahi ho sakte
  const [templateType, setTemplateType] = useState("image");

  const [size, setSize] = useState(DEFAULT_SIZE);
  const [elements, setElements] = useState(makeEls);
  const [selected, setSelected] = useState("name");
  const [backgroundFile, setBackgroundFile] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(""); // reference image shown above the live preview
  const [backgroundUrl, setBackgroundUrl] = useState("");
  const [previewWidth, setPreviewWidth] = useState(400);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [boxes, setBoxes] = useState({}); // real rendered size of text elements
  const [fileKey, setFileKey] = useState(0); // changing this clears the file input
  const [editId, setEditId] = useState(""); // set when opened as ?edit=<templateId>
  const [loadingTemplate, setLoadingTemplate] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [existingBgName, setExistingBgName] = useState("");
  const [bgCandidates, setBgCandidates] = useState([]); // fallback bg URLs (edit mode)
  const [backgroundVideoFile, setBackgroundVideoFile] = useState(null);
  const [backgroundVideoUrl, setBackgroundVideoUrl] = useState(""); // blob url (new) or saved url (edit)
  const [existingVideoName, setExistingVideoName] = useState("");
  const [videoCandidates, setVideoCandidates] = useState([]); // fallback video URLs (edit mode)
  const [videoKey, setVideoKey] = useState(0); // changing this clears the video file input
  const [previewVideoFile, setPreviewVideoFile] = useState(null);
  const [previewVideoUrl, setPreviewVideoUrl] = useState(""); // reference video shown above the live preview
  const [previewVideoKey, setPreviewVideoKey] = useState(0); // changing this clears the preview video input


  const router = useRouter();
  const pathname = usePathname() || "";
  const listRoute = pathname.replace(/\/+$/, "").replace(/\/template-builder$/, "") || "/";

  const bgTriedRef = useRef([]); // bg URLs that already failed
  const videoTriedRef = useRef([]); // video URLs that already failed
  const stageRef = useRef(null);
  const asideRef = useRef(null);
  const dragRef = useRef(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef(0);
  const videoRef = useRef(null); // background video

  // Video template: video ke time ke hisaab se preview mein text dikhao / chhupao
  useEffect(() => {
    if (templateType !== "video") return undefined;
    const root = stageRef.current;
    const all = Object.values(CLASS_MAP).join(",");
    let frame;
    const tick = () => {
      const video = videoRef.current;
      const t = video?.currentTime || 0;
      Object.entries(CLASS_MAP).forEach(([key, selector]) => {
        const node = root?.querySelector(selector);
        if (!node) return;
        const css = window.getComputedStyle(node);
        const show = parseFloat(css.getPropertyValue("--show-at")) || 0;
        const hide = parseFloat(css.getPropertyValue("--hide-at")) || 0;
        const visibility = !video || (t >= show && (!hide || t < hide)) ? "" : "hidden";
        node.style.visibility = visibility;
        // text ke saath uska edit border (dashed box) bhi chhupe / dikhe
        root.querySelectorAll(`[data-overlay="${key}"]`).forEach((box) => (box.style.visibility = visibility));
      });
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => {
      cancelAnimationFrame(frame);
      root?.querySelectorAll(`${all}, [data-overlay]`).forEach((node) => (node.style.visibility = ""));
    };
  }, [templateType]);

  useEffect(() => {
    const node = asideRef.current;
    if (!node) return undefined;
    const updateWidth = () => {
      const cs = window.getComputedStyle(node);
      const inner = node.clientWidth - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0);
      setPreviewWidth(Math.max(200, Math.min(480, Math.floor(inner))));
    };
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Free blob URLs when they are replaced / the page closes
  useEffect(
    () => () => {
      if (backgroundUrl.startsWith("blob:")) URL.revokeObjectURL(backgroundUrl);
    },
    [backgroundUrl]
  );
  useEffect(
    () => () => {
      if (previewUrl.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl]
  );
  useEffect(
    () => () => {
      if (backgroundVideoUrl.startsWith("blob:")) URL.revokeObjectURL(backgroundVideoUrl);
    },
    [backgroundVideoUrl]
  );
  useEffect(
    () => () => {
      if (previewVideoUrl.startsWith("blob:")) URL.revokeObjectURL(previewVideoUrl);
    },
    [previewVideoUrl]
  );
  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  // Edit mode: /template-builder?edit=<templateId> loads that template into the builder
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("edit");
    if (!id) return undefined;

    let active = true;
    setEditId(id);
    setLoadingTemplate(true);

    (async () => {
      try {
        const res = await fetch(`${TEMPLATE_URL}/${id}`);
        const json = await res.json().catch(() => ({}));
        if (!active) return;

        const template =
          json.template || json.data?.template || json.data || (json.configs ? json : null);
        if (!res.ok || !template || !template.configs) {
          throw new Error(json.message || `Template nahi mila (status ${res.status})`);
        }

        const state = configsToBuilderState(template);
        setLoadError("");
        setMeta(state.meta);
        setSize(state.size);
        setElements(state.elements);
        setExistingBgName(state.bgImageName);
        // the saved preview can be an image or an MP4 (both are stored in the same place)
        const savedIsVideo = /\.mp4(\?|#|$)/i.test(state.previewImageUrl);
        setPreviewUrl(savedIsVideo ? "" : state.previewImageUrl);
        setPreviewVideoUrl(savedIsVideo ? state.previewImageUrl : "");
        bgTriedRef.current = [];
        setBackgroundUrl(state.backgroundCandidates[0] || "");
        setBgCandidates(state.backgroundCandidates.slice(1));
        setExistingVideoName(state.bgVideoName);
        videoTriedRef.current = [];
        setBackgroundVideoUrl(state.videoCandidates[0] || "");
        setVideoCandidates(state.videoCandidates.slice(1));
        setSelected("name");

        // purane template mein dono hon to video maana jayega (website bhi video hi dikhati hai)
        const hasVideo = Boolean(state.bgVideoName || state.videoCandidates.length);
        setTemplateType(hasVideo ? "video" : "image");
        if (hasVideo) {
          setExistingBgName("");
          setBackgroundUrl("");
          setBgCandidates([]);
        }
      } catch (error) {
        console.error("[edit] load failed:", error);
        if (active) setLoadError(`Template load nahi hua: ${error.message}`);
      } finally {
        if (active) setLoadingTemplate(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const W = numeric(size.w, 377);
  const H = numeric(size.h, 416);
  const scale = previewWidth / Math.max(1, W);

  // Always-valid copy of elements (kept inside the template).
  // Unused date parts are switched off here, so css / js / fonts / save payload / overlay
  // all drop them automatically.
  const safeElements = useMemo(() => {
    const out = Object.fromEntries(
      Object.entries(elements).map(([key, el]) => [key, constrainEl(key, el, W, H)])
    );

    if (meta.dateSplit) {
      out.date = { ...out.date, on: false };
      const allowed = getSplitParts(meta.dateFormatCase);
      SPLIT_KEYS.forEach((key) => {
        if (!allowed.includes(key)) out[key] = { ...out[key], on: false };
      });
    } else {
      SPLIT_KEYS.forEach((key) => {
        out[key] = { ...out[key], on: false };
      });
    }
    return out;
  }, [elements, W, H, meta.dateSplit, meta.dateFormatCase]);

  // which elements are shown as tabs / overlay boxes / "Show" checkboxes
  const visibleKeys = useMemo(() => {
    const allowed = getSplitParts(meta.dateFormatCase);
    return Object.keys(LABELS).filter((key) => {
      if (!meta.dateSplit) return !SPLIT_KEYS.includes(key);
      if (key === "date") return false;
      if (SPLIT_KEYS.includes(key)) return allowed.includes(key);
      return true;
    });
  }, [meta.dateSplit, meta.dateFormatCase]);

  // If the selected tab got hidden (e.g. Year tab, then format 3 / 5 chosen), move to a visible one
  useEffect(() => {
    if (!visibleKeys.includes(selected)) setSelected(visibleKeys[0] || "name");
  }, [visibleKeys, selected]);

  // Separator only for the numeric format (4), in both normal and split mode
  const dateSep = useMemo(
    () => (String(meta.dateFormatCase) === SEPARATOR_FORMAT ? DATE_SEPARATOR : ""),
    [meta.dateFormatCase]
  );

  const fontUrls = useMemo(() => FONT_URLS(safeElements), [safeElements]);
  const cssCode = useMemo(() => {
    const base = buildCss(safeElements, dateSep, meta.timeCase);
    return templateType === "video" ? `${base}\n${buildTimingCss(safeElements)}` : base;
  }, [safeElements, dateSep, meta.timeCase, templateType]);
  const jsCode = useMemo(() => buildJs(safeElements, dateSep, W), [safeElements, dateSep, W]);
  // --s is set on the preview container, so no manual scaling is needed here
  const previewCss = useMemo(() => scopeCss(cssCode, ".tb-preview"), [cssCode]);

  const updateMeta = (key, value) => setMeta((previous) => ({ ...previous, [key]: value }));

  const updateElement = useCallback((key, patch) => {
    setElements((previous) => ({ ...previous, [key]: { ...previous[key], ...patch } }));
  }, []);

  const updateElementSafe = useCallback(
    (key, patch) =>
      setElements((prev) => ({ ...prev, [key]: constrainEl(key, { ...prev[key], ...patch }, W, H) })),
    [W, H]
  );

  const fitElement = useCallback(
    (key) => setElements((prev) => ({ ...prev, [key]: constrainEl(key, prev[key], W, H) })),
    [W, H]
  );

  // Template size change: pull everything back inside
  useEffect(() => {
    setElements((prev) =>
      Object.fromEntries(Object.entries(prev).map(([key, el]) => [key, constrainEl(key, el, W, H)]))
    );
  }, [W, H]);

  const toggleDateSplit = (checked) => {
    setMeta((prev) => ({ ...prev, dateSplit: checked }));
    if (checked) {
      // edit mode: old templates have blank day / month / year, so start them from defaults
      setElements((prev) => {
        const defaults = makeEls();
        const next = { ...prev };
        SPLIT_KEYS.forEach((key) => {
          if (isBlank(prev[key].top)) next[key] = { ...defaults[key] };
        });
        return next;
      });
      setSelected((current) => (current === "date" ? "day" : current));
    } else {
      setSelected((current) => (SPLIT_KEYS.includes(current) ? "date" : current));
    }
  };

  // Show / hide checkbox. Edit mode: an old template has a blank Age, so turning it on
  // starts it from the defaults (otherwise it would have no position / font).
  const toggleElement = (key, checked) => {
    setElements((prev) => {
      const current = prev[key];
      if (checked && key !== "hero" && isBlank(current.top) && isBlank(current.size)) {
        return { ...prev, [key]: { ...makeEls()[key], on: true } };
      }
      return { ...prev, [key]: { ...current, on: checked } };
    });
  };

  const handleBackground = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setBackgroundFile(file);
    setBgCandidates([]);
    setLoadError("");
    const objectUrl = URL.createObjectURL(file);
    setBackgroundUrl(objectUrl);

    // Template size follows the real image size
    const image = new window.Image();
    image.onload = () => {
      if (image.naturalWidth && image.naturalHeight) {
        setSize({ w: image.naturalWidth, h: image.naturalHeight });
      }
    };
    image.src = objectUrl;
  };

  const handlePreviewFile = (event) => {
    const file = event.target.files?.[0] || null;
    setPreviewFile(file);
    if (!file) return;
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleBackgroundVideo = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== "video/mp4" && !/\.mp4$/i.test(file.name)) {
      setMessage("Sirf MP4 video chalegi.");
      setVideoKey((key) => key + 1);
      return;
    }
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
      setMessage(`Video ${MAX_VIDEO_MB}MB se chhoti honi chahiye.`);
      setVideoKey((key) => key + 1);
      return;
    }

    setMessage("");
    setLoadError("");
    setBackgroundVideoFile(file);
    setVideoCandidates([]);
    const objectUrl = URL.createObjectURL(file);
    setBackgroundVideoUrl(objectUrl);

    // Template size follows the real video size
    const probe = document.createElement("video");
    probe.preload = "metadata";
    probe.onloadedmetadata = () => {
      if (probe.videoWidth && probe.videoHeight) {
        setSize({ w: probe.videoWidth, h: probe.videoHeight });
      }
    };
    probe.src = objectUrl;
  };

  const removeBackgroundVideo = () => {
    setBackgroundVideoFile(null);
    setBackgroundVideoUrl("");
    setVideoCandidates([]);
    setExistingVideoName("");
    setVideoKey((key) => key + 1);
  };

  const handlePreviewVideo = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const isMp4 = file.type === "video/mp4" || /\.mp4$/i.test(file.name);
    if (!isMp4 || file.size > MAX_VIDEO_MB * 1024 * 1024) {
      setMessage(isMp4 ? `Video ${MAX_VIDEO_MB}MB se chhoti honi chahiye.` : "Sirf MP4 video chalegi.");
      setPreviewVideoKey((key) => key + 1);
      return;
    }

    setMessage("");
    setPreviewVideoFile(file);
    setPreviewVideoUrl(URL.createObjectURL(file));
  };

  const removePreviewVideo = () => {
    setPreviewVideoFile(null);
    setPreviewVideoUrl("");
    setPreviewVideoKey((key) => key + 1);
  };

  // Type badalne par dusre type ki saari files hata do
  const changeTemplateType = (type) => {
    if (type === templateType) return;
    setTemplateType(type);
    setMessage("");
    setLoadError("");
    setBackgroundFile(null);
    setBackgroundUrl("");
    setBgCandidates([]);
    setExistingBgName("");
    setPreviewFile(null);
    setPreviewUrl("");
    setFileKey((key) => key + 1);
    removeBackgroundVideo();
    removePreviewVideo();
  };

  const previewHtml = useMemo(() => {
    // Date shown in the preview follows the selected "Date format" dropdown
    // and the Preview date / Preview time inputs (preview only, never saved).
    const previewFormat = meta.dateFormatCase || "6";
    const previewDate = meta.previewDate || DEFAULT_PREVIEW_DATE;
    const formatted = meta.dateSplit
      ? splitDateParts(previewDate, previewFormat)
      : dateFormatter(previewDate, previewFormat);
    const dateParts =
      typeof formatted === "object" && formatted
        ? { day: formatted.day, month: formatted.month, year: String(formatted.year) }
        : { day: "", month: formatted, year: "" }; // string formats go fully in the month span

    const px = (key, prop, fallback) => scale * numeric(safeElements[key][prop], fallback);
    const text = (key, caseKey, limitKey, fallback) =>
      applyCase(safeElements[key].sample || fallback, meta[caseKey]).slice(0, Number(meta[limitKey]) || 99);

    const data = {
      imgHeight: scale * H,
      nameFontSize: px("name", "size", 35),
      namePosition: px("name", "top", 0),
      name2FontSize: px("name2", "size", 25),
      name2Position: px("name2", "top", 0),
      ageFontSize: px("age", "size", 22),
      agePosition: px("age", "top", 0),
      dateTimeFontSize: px("date", "size", 20),
      dateTimePosition: px("date", "top", 0),
      dayFontSize: px("time", "size", 30),
      dayPosition: px("time", "top", 0),
      addressFontSize: px("address", "size", 12),
      addressPosition: px("address", "top", 0),
      imgCirclePosition: px("hero", "top", 0),
      imgCircleWidth: px("hero", "w", 0),
      imgCircleHeight: px("hero", "h", 0),
      name: text("name", "nameCase", "nameLimit", "Name"),
      name2: text("name2", "name2Case", "name2Limit", "Name 2"),
      age: String(safeElements.age.sample || "25").slice(0, Number(meta.ageLimit) || 3),
      address: text("address", "addressCase", "addressLimit", "Address"),
      time: formatTime(meta.previewTime) || formatTime(DEFAULT_PREVIEW_TIME),
      day: dateParts.day,
      month: applyCase(dateParts.month, meta.monthCase),
      year: dateParts.year,
      image: PLACEHOLDER_IMG,
    };

    const previewJs = jsCode.replace(
      /(<span class="age-suffix">)(?:st|nd|rd|th)(<\/span>)/i,
      (_m, open, close) => {
        const sfx = ordinalSuffix(data.age);
        return open + sfx + close;
      }
    );
    return fillTemplate(previewJs, data);
  }, [jsCode, scale, H, safeElements, meta]);

  /*
    Measure the REAL rendered size of each text element in the preview,
    so the selection box always matches the text (auto-fit border).
  */
  const measureBoxes = useCallback(() => {
    const root = stageRef.current;
    if (!root) return;

    // Real position of each element inside the preview. Rotation happens around the
    // centre, so the centre of the bounding rect is the true centre of the unrotated box.
    const stage = root.getBoundingClientRect();
    const r1 = (v) => Math.round(v * 10) / 10;
    const next = {};
    Object.entries(CLASS_MAP).forEach(([key, selector]) => {
      const node = root.querySelector(selector);
      if (!node) return;
      // curved text: box asli letters ke hisaab se (poore arc ke hisaab se nahi)
      const curvedText = node.querySelector(".curve-svg text");
      const rect = (curvedText || node).getBoundingClientRect();
      next[key] = {
        w: curvedText ? r1(rect.width) : node.offsetWidth,
        h: curvedText ? r1(rect.height) : node.offsetHeight,
        cx: r1(rect.left + rect.width / 2 - stage.left - root.clientLeft),
        cy: r1(rect.top + rect.height / 2 - stage.top - root.clientTop),
        curved: Boolean(curvedText),
      };
    });

    // AGE: st / nd / rd / th ka apna box (haath se drag karne ke liye)
    const suffixNode = root.querySelector(".age-suffix");
    if (suffixNode) {
      const rect = suffixNode.getBoundingClientRect();
      next.ageSuffix = {
        w: r1(rect.width),
        h: r1(rect.height),
        cx: r1(rect.left + rect.width / 2 - stage.left - root.clientLeft),
        cy: r1(rect.top + rect.height / 2 - stage.top - root.clientTop),
      };
    }

    setBoxes((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  }, []);

  useIsoLayoutEffect(() => {
    measureBoxes();
    document.fonts?.ready?.then(measureBoxes).catch(() => {});
  }, [previewHtml, previewCss, previewWidth, measureBoxes]);

  useEffect(() => {
    const node = stageRef.current;
    if (!node || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(() => measureBoxes());
    observer.observe(node);
    return () => observer.disconnect();
  }, [measureBoxes]);

  /*
    Load Google Fonts into <head> for the preview.
    - 500ms debounce: no request on every letter while typing a font name.
    - If the weighted URL fails, the plain URL is tried (e.g. Bangers + 700).
  */
  useEffect(() => {
    const cleanups = [];

    const timer = setTimeout(() => {
      const remeasure = () => {
        measureBoxes();
        document.fonts?.ready?.then(measureBoxes).catch(() => {});
      };

      const addLink = (url, onError) => {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = url;
        link.setAttribute("data-tb-font", url);
        if (onError) link.addEventListener("error", onError);
        document.head.appendChild(link);
        return link;
      };

      fontUrls.forEach((url) => {
        const link =
          document.head.querySelector(`link[data-tb-font="${url}"]`) ||
          addLink(url, () => {
            const fallback = plainFontUrl(url);
            if (fallback === url || document.head.querySelector(`link[data-tb-font="${fallback}"]`)) return;
            addLink(fallback).addEventListener("load", remeasure);
          });

        link.addEventListener("load", remeasure);
        cleanups.push(() => link.removeEventListener("load", remeasure));
      });

      remeasure();
    }, 500);

    return () => {
      clearTimeout(timer);
      cleanups.forEach((fn) => fn());
    };
  }, [fontUrls, measureBoxes]);

  /* ---------------- drag / resize ---------------- */
  const startDrag = (event, key, mode = "move") => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setSelected(key);

    const el = safeElements[key];
    // corner resize ke liye: box ka centre aur height (drag shuru hote waqt)
    const box = mode === "scale" ? event.currentTarget.parentElement : null;
    const rect = box?.getBoundingClientRect();
    dragRef.current = {
      cx: rect ? rect.left + rect.width / 2 : 0,
      cy: rect ? rect.top + rect.height / 2 : 0,
      boxH: box?.offsetHeight || 0,
      startSize: numeric(el.size, TEXT_DEFAULTS[key]?.[0] || 20),
      key,
      mode,
      startX: event.clientX,
      startY: event.clientY,
      startLeft: numeric(el.left, 0),
      startTop: numeric(el.top, 0),
      startWidth: numeric(el.width, 80),
      startW: numeric(el.w, 0),
      startH: numeric(el.h, 0),
      startSuffixX: numeric(el.suffixX, 0),
      startSuffixY: numeric(el.suffixY, 0),
      startSuffixSize: numeric(el.suffixSize, 100),
      rotate: numeric(el.rotate, 0),
    };
  };

  const applyDrag = () => {
    const drag = dragRef.current;
    if (!drag) return;
    const deltaX = (pointerRef.current.x - drag.startX) / scale;
    const deltaY = (pointerRef.current.y - drag.startY) / scale;

    // AGE: st / nd / rd / th move (age rotate ho to bhi mouse ki direction mein) aur resize
    if (drag.mode === "suffix-move") {
      const rad = (drag.rotate * Math.PI) / 180;
      updateElement("age", {
        suffixX: round1(drag.startSuffixX + deltaX * Math.cos(rad) + deltaY * Math.sin(rad)),
        suffixY: round1(drag.startSuffixY - deltaX * Math.sin(rad) + deltaY * Math.cos(rad)),
      });
      return;
    }
    if (drag.mode === "suffix-size") {
      updateElement("age", {
        suffixSize: Math.round(clamp(drag.startSuffixSize + deltaX + deltaY, 10, 300)),
      });
      return;
    }

    // Corner handle (Canva jaisa): centre se door = bada, paas = chhota
    if (drag.mode === "scale") {
      const from = Math.hypot(drag.startX - drag.cx, drag.startY - drag.cy);
      const to = Math.hypot(pointerRef.current.x - drag.cx, pointerRef.current.y - drag.cy);
      const ratio = to / Math.max(1, from);
      if (drag.key === "hero") {
        // width / height ek saath, shape bigde nahi, centre wahi rahe
        const k = clamp(
          ratio,
          10 / Math.max(1, Math.min(drag.startW, drag.startH)),
          Math.min(W / Math.max(1, drag.startW), H / Math.max(1, drag.startH))
        );
        updateElementSafe("hero", {
          w: Math.round(drag.startW * k),
          h: Math.round(drag.startH * k),
          top: round1(drag.startTop + (drag.startH * (1 - k)) / 2),
        });
      } else {
        const size = round1(clamp(drag.startSize * ratio, 6, 300));
        const k = size / Math.max(1, drag.startSize);
        updateElementSafe(drag.key, {
          size,
          width: round1(clamp(drag.startWidth * k, 10, 100)),
          top: round1(drag.startTop + ((drag.boxH / scale) * (1 - k)) / 2),
        });
      }
      return;
    }

    // Left / right edge resize
    if (drag.mode === "resize-left" || drag.mode === "resize-right") {
      const direction = drag.mode === "resize-right" ? 1 : -1;
      const horizontalDelta = deltaX * direction;

      if (drag.key === "hero") {
        const nextW = Math.max(10, drag.startW + horizontalDelta);
        const widthChange = nextW - drag.startW;
        const isCircle = safeElements.hero.shape === "circle";
        updateElementSafe("hero", {
          w: Math.round(nextW),
          h: isCircle ? Math.round(nextW) : drag.startH,
          left: round1(drag.startLeft + (direction * widthChange) / 2),
        });
      } else {
        // Text: only changes the MAX width. Element stays centered, so `left` is untouched.
        // (Both edges move symmetrically, hence * 2.)
        const nextWidth = clamp(
          drag.startWidth + ((horizontalDelta * 2) / Math.max(1, W)) * 100,
          10,
          100
        );
        updateElementSafe(drag.key, { width: round1(nextWidth) });
      }
      return;
    }

    // Top / bottom edge resize (photo only; circle mein nahi, oval / rounded / square mein chalta hai)
    if (drag.mode === "resize-top" || drag.mode === "resize-bottom") {
      if (drag.key !== "hero") return;
      const direction = drag.mode === "resize-bottom" ? 1 : -1;
      const nextH = Math.max(10, drag.startH + deltaY * direction);
      updateElementSafe("hero", {
        h: Math.round(nextH),
        top: direction === -1 ? round1(drag.startTop + (drag.startH - nextH)) : drag.startTop,
      });
      return;
    }

    // Move
    updateElementSafe(drag.key, {
      left: Math.round(drag.startLeft + deltaX),
      top: Math.round(drag.startTop + deltaY),
    });
  };

  // At most one state update per animation frame while dragging
  const moveDrag = (event) => {
    if (!dragRef.current) return;
    pointerRef.current = { x: event.clientX, y: event.clientY };
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      applyDrag();
    });
  };

  const stopDrag = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      applyDrag(); // flush the last pointer position
    }
    dragRef.current = null;
  };

  const dragProps = (key, mode) => ({
    onPointerDown: (event) => startDrag(event, key, mode),
    onPointerMove: moveDrag,
    onPointerUp: stopDrag,
    onPointerCancel: stopDrag,
  });

  /* ---------------- save payload ---------------- */
  const configs = useMemo(() => {
    // Edit mode: a blank field is NOT sent, so nothing invented overwrites the saved data.
    const ti = (key, prop, fallback) =>
      editId && isBlank(elements[key]?.[prop]) ? undefined : numeric(safeElements[key][prop], fallback);
    const lim = (value, fallback) => (editId && isBlank(value) ? undefined : Number(value) || fallback);

    const templateinfo = { templateWidth: W, templateHeight: H };
    TEXT_KEYS.forEach((key) => {
      // split part that this date format does not use (e.g. year for formats 3 / 5):
      // don't save its fields
      if (meta.dateSplit && SPLIT_KEYS.includes(key) && !safeElements[key].on) return;

      const f = FIELDS[key];
      const [defaultSize, defaultWidth] = TEXT_DEFAULTS[key];
      templateinfo[f.size] = ti(key, "size", defaultSize);
      templateinfo[f.width] = ti(key, "width", defaultWidth);
      templateinfo[f.pos] = ti(key, "top", 0);
      templateinfo[f.left] = ti(key, "left", 0);
      templateinfo[f.rotate] = ti(key, "rotate", 0);
    });
    Object.assign(templateinfo, {
      templateCircleHeight: ti("hero", "h", 120),
      templateCirclePosition: ti("hero", "top", 0),
      templateCircleWidth: ti("hero", "w", 120),
      templateCircleLeft: ti("hero", "left", 0),
      templateCircleRotate: ti("hero", "rotate", 0),
    });

    const hero = safeElements.hero;
    const isCircle = hero.shape === "circle";
    // oval bhi "round" crop hai, bas width / height alag hoti hai
    const isRound = isCircle || hero.shape === "oval";

    return {
      fontUrls: [JSON.stringify(fontUrls)],
      cssCode,
      jsCode,
      bgImageName: backgroundFile?.name || existingBgName || "",
      // MP4 background. Empty string = no video (also clears an old one in edit mode)
      bgVideoName: backgroundVideoFile?.name || existingVideoName || "",
      charLimits: {
        name: lim(meta.nameLimit, 21),
        name2: lim(meta.name2Limit, 21),
        address: lim(meta.addressLimit, 70),
        age: lim(meta.ageLimit, 3),
      },
      dateFormatCase: lim(meta.dateFormatCase, 1),
      templateinfo,
      addressCase: meta.addressCase,
      monthCase: meta.monthCase,
      nameCase: meta.nameCase,
      name2Case: meta.name2Case,
      // edit border (sab fields ka dashed border). Photo ka border color cssCode mein hai.
      borderColor:
        editId && isBlank(meta.editBorderColor)
          ? undefined
          : meta.editBorderColor || DEFAULT_EDIT_BORDER_COLOR,
      heroImageConfig: {
        // renderer reads cropShape === "round" for circle / oval, otherwise treats it as rect
        cropShape: isRound ? "round" : "rect",
        // ratio always follows the real photo box, so the user photo is never stretched
        cropRatio: isCircle
          ? { width: 1, height: 1 }
          : {
              width: Math.max(1, Math.round(numeric(hero.w, 120))),
              height: Math.max(1, Math.round(numeric(hero.h, 120))),
            },
        cropSize: { height: numeric(hero.h, 120), width: numeric(hero.w, 120) },
      },
      templateId: editId || "",
      ...(buildInviteName(meta)
        ? {
            templateName: buildInviteName(meta),
            nameParts: {
              themeName: meta.themeName.trim(),
              ageNumber: meta.ageNumber.trim(),
              eventName: meta.eventName.trim(),
              formatType: meta.formatType,
            },
          }
        : {}),
      newConfigs: "{}",
      // Backend update only $sets keys that are sent. In edit mode an empty string is
      // sent when the box is unchecked, otherwise the old "true" would stay forever.
      ...(meta.isBgRemove ? { isBgRemove: "true" } : editId ? { isBgRemove: "" } : {}),
    };
  }, [fontUrls, cssCode, jsCode, backgroundFile, existingBgName, backgroundVideoFile, existingVideoName, editId, meta, W, H, safeElements, elements]);

  // Clear every input / selection back to defaults (used after a successful save)
  const resetAll = useCallback(() => {
    setMeta(makeMeta());
    setTemplateType("image");
    setSize(DEFAULT_SIZE);
    setElements(makeEls());
    setSelected("name");
    setBackgroundFile(null);
    setPreviewFile(null);
    setPreviewUrl("");
    setBackgroundUrl("");
    setBgCandidates([]);
    setExistingBgName("");
    setBackgroundVideoFile(null);
    setBackgroundVideoUrl("");
    setVideoCandidates([]);
    setExistingVideoName("");
    setBoxes({});
    setPreviewVideoFile(null);
    setPreviewVideoUrl("");
    setPreviewVideoKey((key) => key + 1);
    setFileKey((key) => key + 1);
    setVideoKey((key) => key + 1);
  }, []);

  const handleSave = async () => {
    if (!meta.category.trim()) {
      setMessage("Category zaroori hai.");
      return;
    }
    // naya template: naam zaroori. Purana template: naam bharna start kiya to pura bharo.
    if ((!editId || meta.themeName.trim() || meta.formatType) && !buildInviteName(meta)) {
      setMessage("Theme name aur Format type dono bharo.");
      return;
    }
    if (templateType === "image" && !backgroundUrl) {
      setMessage("Background image upload karo.");
      return;
    }
    if (templateType === "video" && !backgroundVideoUrl) {
      setMessage("Background MP4 video upload karo.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const formData = new FormData();
      formData.append("category", meta.category.trim());

      // Keep nested multipart fields exactly as expected by the existing backend.
      Object.entries(configs).forEach(([key, value]) => appendNestedFormData(formData, key, value));

      // In edit mode both images are optional: not sent = old ones stay.
      // Preview video is saved in the same place as the preview image (`previewImage` field)
      let imageToPreview = previewVideoFile || previewFile;
      // edit mode: nothing new chosen and a preview video is already saved -> keep it
      const keepSavedVideo = editId && previewVideoUrl && !previewVideoUrl.startsWith("blob:");
      if (!imageToPreview && !keepSavedVideo) imageToPreview = backgroundFile;
      // only a background video was uploaded: use its first frame as the preview image
      if (!imageToPreview && !keepSavedVideo && backgroundVideoFile) {
        const frame = await captureVideoFrame(backgroundVideoUrl);
        if (frame) imageToPreview = new File([frame], "preview.jpg", { type: "image/jpeg" });
      }
      if (imageToPreview) {
        const safeName =
          buildInviteName(meta).replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-") ||
          `${meta.category.trim().toLowerCase().replace(/\s+/g, "-")}-${Date.now()}`;
        const extension = imageToPreview.name.match(/\.[a-z0-9]+$/i)?.[0] || ".webp";
        formData.append("previewImage", imageToPreview, `${safeName}${extension}`);
      }
      if (backgroundFile) formData.append("bgImage", backgroundFile, backgroundFile.name);
      if (backgroundVideoFile) formData.append("bgVideo", backgroundVideoFile, backgroundVideoFile.name);

      const response = await fetch(editId ? `${UPDATE_URL}/${editId}` : UPLOAD_URL, {
        method: editId ? "PUT" : "POST",
        headers: { Authorization: getToken() },
        body: formData,
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || `Server error (${response.status})`);
      rememberCategory(meta.category);

      if (editId) {
        setMessage("Template update ho gaya ✅");
        router.push(listRoute);
      } else {
        resetAll();
        setMessage("Template save ho gaya ✅");
      }
    } catch (error) {
      setMessage(`Save failed: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const selectedElement = elements[selected];
  // edit border ka color ab alag hai (photo ke border se juda nahi)
  const overlayColor = meta.editBorderColor || DEFAULT_EDIT_BORDER_COLOR;

  const resetSelected = () => {
    const isHero = selected === "hero";
    updateElement(
      selected,
      editId
        ? { ...(isHero ? makeBlankEls().hero : makeBlankEls()[selected]), on: elements[selected].on }
        : makeEls()[selected]
    );
  };

  /* ---------------- render ---------------- */
  return (
    <div className="tb-page" style={styles.page}>
      <div className="tb-heading">
        <div className="tb-eyebrow">Template Studio</div>
        <h2 className="tb-title">Template Builder</h2>
        <p className="tb-subtitle">Edit template details and element fields from here.</p>
        <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 10, flexWrap: "wrap" }}>
          <button type="button" className="tb-action-button" style={styles.button} onClick={() => router.push(listRoute)}>
            ← All templates
          </button>
          {loadError && <span style={{ color: "#b42318", fontWeight: 700, fontSize: 13 }}>{loadError}</span>}
          {editId && !loadError && (
            <span className="tb-message">
              {loadingTemplate
                ? "Template load ho raha hai..."
                : "Editing existing template — Update dabane par yahi template update hoga"}
            </span>
          )}
        </div>
      </div>

      <div className="tb-layout" style={styles.layout}>
        <div className="tb-form-column">
          <section className="tb-panel" style={styles.panel}>
            <b>1. Template files and details</b>
            <div className="tb-form-stack">
              <div>
                <span style={styles.label}>Template type</span>
                <div style={{ display: "flex", gap: 18 }}>
                  {[
                    ["image", "Image template"],
                    ["video", "Video template"],
                  ].map(([value, label]) => (
                    <label key={value} className="tb-check-label">
                      <input
                        type="radio"
                        name="templateType"
                        checked={templateType === value}
                        disabled={saving || loadingTemplate}
                        onChange={() => changeTemplateType(value)}
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>

              {templateType === "image" ? (
                <>
                  <Field label={editId ? "Background image (naya choose na karo to purani hi rahegi)" : "Background image (SVG / PNG / JPG)"}>
                    <input key={`bg-${fileKey}`} className="tb-field-input" type="file" accept="image/*" onChange={handleBackground} />
                  </Field>
                  <Field label="Preview image (optional)">
                    <input key={`preview-${fileKey}`} className="tb-field-input" type="file" accept="image/*" onChange={handlePreviewFile} />
                  </Field>
                </>
              ) : (
                <>
                  <Field label={editId ? "Background video MP4 (naya choose na karo to purani hi rahegi)" : "Background video MP4"}>
                    <input key={`video-${videoKey}`} className="tb-field-input" type="file" accept="video/mp4,.mp4" onChange={handleBackgroundVideo} />
                  </Field>
                  {backgroundVideoUrl && (
                    <div>
                      <button type="button" className="tb-action-button" style={styles.button} onClick={removeBackgroundVideo}>
                        Remove video
                      </button>
                    </div>
                  )}
                  <Field label={editId ? "Preview video MP4 (optional - naya choose na karo to purani hi rahegi)" : "Preview video MP4 (optional)"}>
                    <input key={`preview-video-${previewVideoKey}`} className="tb-field-input" type="file" accept="video/mp4,.mp4" onChange={handlePreviewVideo} />
                  </Field>
                  {previewVideoFile && (
                    <div>
                      <button type="button" className="tb-action-button" style={styles.button} onClick={removePreviewVideo}>
                        Remove preview video
                      </button>
                    </div>
                  )}
                </>
              )}
              <div className="tb-grid" style={styles.grid}>
                <div style={{ minWidth: 0 }}>
                  <Field label="Category">
                    <select
                      className="tb-field-input"
                      value={meta.category}
                      onChange={(event) => updateMeta("category", event.target.value)}
                    >
                      {isBlank(meta.category) && <option value="">-- select category --</option>}
                      {!isBlank(meta.category) && !categories.includes(meta.category) && (
                        <option value={meta.category}>{meta.category}</option>
                      )}
                      {categories.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                    <input
                      className="tb-field-input"
                      style={{ flex: 1, minWidth: 0 }}
                      value={newCategory}
                      placeholder="Nayi category"
                      onChange={(event) => setNewCategory(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          handleAddCategory();
                        }
                      }}
                    />
                    <button type="button" className="tb-action-button" style={styles.button} onClick={handleAddCategory}>
                      + Add
                    </button>
                  </div>
                </div>
                <Field label="Theme name">
                  <input className="tb-field-input" value={meta.themeName} onChange={(event) => updateMeta("themeName", event.target.value)} placeholder="Jungle Safari" />
                </Field>
                <Field label="Age number (optional)">
                  <input className="tb-field-input" value={meta.ageNumber} onChange={(event) => updateMeta("ageNumber", event.target.value)} placeholder="1st" />
                </Field>
                <Field label="Event name (khali = category)">
                  <input className="tb-field-input" value={meta.eventName} onChange={(event) => updateMeta("eventName", event.target.value)} placeholder={meta.category} />
                </Field>
                <Field label="Format type">
                  <select className="tb-field-input" value={meta.formatType} onChange={(event) => updateMeta("formatType", event.target.value)}>
                    <option value="">-- select format type --</option>
                    {FORMAT_TYPES.map(({ group, options }) => (
                      <optgroup key={group} label={group}>
                        {options.map((o) => (
                          <option key={o} value={o}>{o}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </Field>
                <div style={{ gridColumn: "1 / -1" }}>
                  <Field label="Invitation name (auto, yahi save hoga)">
                    <input className="tb-field-input" readOnly value={buildInviteName(meta)} placeholder="Theme name aur Format type bharo" />
                  </Field>
                </div>
                <Field label="Template width">
                  <NumberField value={size.w} onChange={(value) => setSize((previous) => ({ ...previous, w: value }))} />
                </Field>
                <Field label="Template height">
                  <NumberField value={size.h} onChange={(value) => setSize((previous) => ({ ...previous, h: value }))} />
                </Field>
                <Field label="Preview date (database mein save nahi hota)">
                  <input
                    className="tb-field-input"
                    type="date"
                    value={meta.previewDate}
                    onChange={(event) => updateMeta("previewDate", event.target.value)}
                  />
                </Field>
                <Field label="Preview time (database mein save nahi hota)">
                  <input
                    className="tb-field-input"
                    type="time"
                    value={meta.previewTime}
                    onChange={(event) => updateMeta("previewTime", event.target.value)}
                  />
                </Field>
              </div>
            </div>
          </section>

          <section className="tb-panel" style={styles.panel}>
            <b>2. Elements</b>
            <div className="tb-element-tabs">
              {visibleKeys.map((key) => (
                <button
                  key={key}
                  type="button"
                  className={`tb-tab-button ${selected === key ? "is-active" : ""}`}
                  onClick={() => setSelected(key)}
                >
                  {LABELS[key]}
                </button>
              ))}
            </div>

            <div className="tb-show-options">
              {visibleKeys.map((key) => (
                <label key={key} className="tb-check-label">
                  <input
                    type="checkbox"
                    checked={elements[key].on}
                    onChange={(event) => toggleElement(key, event.target.checked)}
                  />
                  Show {LABELS[key]}
                </label>
              ))}
            </div>

            {/* On blur, raw typed values are pulled inside the template */}
            <div onBlur={() => fitElement(selected)}>
              {selected === "hero" ? (
                <PhotoEditor
                  element={selectedElement}
                  onChange={(patch) => updateElement("hero", patch)}
                  onReset={resetSelected}
                />
              ) : (
                <TextEditor
                  elementKey={selected}
                  element={selectedElement}
                  onChange={(patch) => updateElement(selected, patch)}
                  onReset={resetSelected}
                />
              )}
              {templateType === "video" && (
                <div style={{ ...styles.grid, marginTop: 14 }}>
                  {[
                    ["showAt", "Kis second pe dikhe (khali = shuru se)"],
                    ["hideAt", "Kis second pe chhupe (khali = end tak)"],
                  ].map(([prop, label]) => (
                    <Field key={`${selected}-${prop}`} label={label}>
                      <NumberField
                        value={selectedElement[prop]}
                        onChange={(value) => updateElement(selected, { [prop]: value })}
                      />
                    </Field>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="tb-panel" style={styles.panel}>
            <b>3. Template settings</b>
            <div className="tb-grid tb-settings-grid" style={{ ...styles.grid, marginTop: 10 }}>
              <Field label="Date format">
                <select
                  className="tb-field-input"
                  value={meta.dateFormatCase}
                  onChange={(event) => updateMeta("dateFormatCase", event.target.value)}
                >
                  <option value="">-- select format --</option>
                  {DATE_FORMATS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.value}. {f.label}
                    </option>
                  ))}
                </select>
              </Field>
              {[
                ["nameLimit", "Name character limit"],
                ["name2Limit", "Second name character limit"],
                ["addressLimit", "Address character limit"],
                ["ageLimit", "Age character limit"],
              ].map(([key, label]) => (
                <Field key={key} label={label}>
                  <input className="tb-field-input" type="text" inputMode="numeric" value={meta[key]} onChange={(event) => updateMeta(key, event.target.value)} />
                </Field>
              ))}
              {[
                ["nameCase", "Name case"],
                ["name2Case", "Second name case"],
                ["addressCase", "Address case"],
                ["monthCase", "Month case"],
                ["timeCase", "Time case"],
              ].map(([key, label]) => (
                <Field key={key} label={label}>
                  <select
                    className="tb-field-input"
                    value={meta[key]}
                    onChange={(event) => updateMeta(key, event.target.value)}
                  >
                    {isBlank(meta[key]) && <option value="">-- select --</option>}
                    {CASE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </Field>
              ))}
            </div>
            <label className="tb-check-label tb-bg-remove">
              <input type="checkbox" checked={meta.dateSplit} onChange={(event) => toggleDateSplit(event.target.checked)} />
              Month / Date / Year alag alag (3 separate elements, har ek ki apni position, size aur font)
            </label>
            {meta.dateSplit && (
              <div className="tb-message" style={{ margin: "6px 0 0" }}>
                Alag alag mode mein sab formats chalte hain. Jis format mein year nahi hota (3 aur 5), usme Year element generated code, tabs aur save data se hat jata hai. Elements section mein ab Date (day), Month{getSplitParts(meta.dateFormatCase).includes("year") ? " aur Year" : ""} ke tabs dikhenge.
              </div>
            )}
            <label className="tb-check-label tb-bg-remove">
              <input type="checkbox" checked={meta.isBgRemove} onChange={(event) => updateMeta("isBgRemove", event.target.checked)} />
              Remove user photo background
            </label>
            <div style={{ marginTop: 14, maxWidth: 360 }}>
              <Field label="Edit borderColor (sab fields ka dashed border, invite page mein bhi yahi dikhega). Photo ka border color Photo tab mein hai.">
                <ColorField value={meta.editBorderColor} onChange={(value) => updateMeta("editBorderColor", value)} />
              </Field>
            </div>
          </section>

          <section className="tb-panel" style={styles.panel}>
            <details>
              <summary className="tb-details-summary">Generated cssCode / jsCode</summary>
              <div className="tb-code-fields">
                <b>cssCode</b>
                <textarea readOnly value={cssCode} className="tb-field-input tb-field-input--code" />
                <b>jsCode</b>
                <textarea readOnly value={jsCode} className="tb-field-input tb-field-input--code" />
              </div>
            </details>
          </section>

          <div className="tb-save-row">
            <button type="button" className="tb-save-button" onClick={handleSave} disabled={saving || loadingTemplate}>
              {saving ? "Saving..." : editId ? "Update template" : "Save template"}
            </button>
            <button
              type="button"
              className="tb-action-button"
              style={styles.button}
              onClick={() => {
                navigator.clipboard.writeText(JSON.stringify(configs, null, 2));
                setMessage("Configs JSON copied");
              }}
            >
              Copy configs JSON
            </button>
            {message && <span className="tb-message">{message}</span>}
          </div>
        </div>

        <aside ref={asideRef} className="tb-preview-column">
          {previewUrl && (
            <div style={{ marginBottom: 14 }}>
              <div className="tb-preview-help" style={{ marginBottom: 6 }}>
                Reference preview image — isko dekh ke neeche live preview mein elements set karo
              </div>
              <img
                src={previewUrl}
                alt="Reference preview"
                draggable={false}
                style={{
                  display: "block",
                  width: previewWidth,
                  maxWidth: "100%",
                  height: "auto",
                  borderRadius: 5,
                  border: "1px solid #e6e8f0",
                  background: "#e4e7ec",
                }}
              />
            </div>
          )}

          {previewVideoUrl && (
            <div style={{ marginBottom: 14 }}>
              <div className="tb-preview-help" style={{ marginBottom: 6 }}>
                Reference preview video — isko dekh ke neeche live preview mein elements set karo
              </div>
              <video
                key={previewVideoUrl}
                src={previewVideoUrl}
                controls
                autoPlay
                loop
                muted
                playsInline
                onError={() => {
                  if (!previewVideoUrl.startsWith("blob:")) setLoadError(`Preview video load nahi hui: ${previewVideoUrl}`);
                }}
                style={{
                  display: "block",
                  width: previewWidth,
                  maxWidth: "100%",
                  height: "auto",
                  borderRadius: 5,
                  border: "1px solid #e6e8f0",
                  background: "#e4e7ec",
                }}
              />
            </div>
          )}

          <div className="tb-preview-help">
            Live preview — element ko drag karke move karo. Border text ke size ke hisaab se apne aap chhota/bada hota hai. Side handles se sirf max width set hoti hai (isse lamba text wrap hoga, curve wale text mein arc chauda hoga).
          </div>

          <div
            ref={stageRef}
            className="tb-preview"
            style={{
              "--s": scale,
              position: "relative",
              width: previewWidth,
              height: H * scale,
              maxWidth: "100%",
              overflow: "hidden",
              background: "#e4e7ec",
              borderRadius: 5,
              touchAction: "none",
            }}
          >
            {/* Same as the website: css only, no extra rules (empty date spans keep their gap) */}
            <style dangerouslySetInnerHTML={{ __html: previewCss.replace(/<\/style/gi, "") }} />

            {backgroundUrl && (
              <img
                src={backgroundUrl}
                alt="Template background"
                draggable={false}
                onError={() => {
                  if (backgroundUrl.startsWith("blob:")) return;
                  bgTriedRef.current.push(backgroundUrl);
                  if (bgCandidates.length) {
                    setBackgroundUrl(bgCandidates[0]);
                    setBgCandidates(bgCandidates.slice(1));
                  } else {
                    setLoadError(`Background image load nahi hui. Try kiye gaye URL: ${bgTriedRef.current.join("  |  ")}`);
                  }
                }}
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  objectFit: "fill",
                  pointerEvents: "none",
                }}
              />
            )}

            {backgroundVideoUrl && (
              <video
                key={backgroundVideoUrl}
                ref={videoRef}
                src={backgroundVideoUrl}
                autoPlay
                loop
                muted
                playsInline
                onError={() => {
                  if (backgroundVideoUrl.startsWith("blob:")) return;
                  videoTriedRef.current.push(backgroundVideoUrl);
                  if (videoCandidates.length) {
                    setBackgroundVideoUrl(videoCandidates[0]);
                    setVideoCandidates(videoCandidates.slice(1));
                  } else {
                    setLoadError(`Background video load nahi hui. Try kiye gaye URL: ${videoTriedRef.current.join("  |  ")}`);
                  }
                }}
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  objectFit: "fill",
                  pointerEvents: "none",
                }}
              />
            )}

            <div
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
              dangerouslySetInnerHTML={{ __html: previewHtml }}
            />

            {visibleKeys.map((key) => {
              const element = safeElements[key];
              if (!element.on) return null;

              const isHero = key === "hero";
              const box = boxes[key];
              const width = box?.w ?? (isHero ? numeric(element.w, 120) * scale : previewWidth * 0.5);
              const height = box?.h ?? (isHero ? numeric(element.h, 120) * scale : 30);

              // exactly on top of the rendered element (centre taken from the real DOM)
              const left = box ? box.cx - width / 2 : (previewWidth - width) / 2 + numeric(element.left, 0) * scale;
              const top = box ? box.cy - height / 2 : numeric(element.top, 0) * scale;
              const active = selected === key;

              return (
                <div
                  key={key}
                  data-overlay={key}
                  {...dragProps(key, "move")}
                  style={{
                    position: "absolute",
                    left,
                    top,
                    width,
                    height,
                    zIndex: 5,
                    boxSizing: "border-box",
                    cursor: "move",
                    touchAction: "none",
                    // curved text ka measured box pehle se rotate hua hai, dobara rotate nahi
                    transform: `rotate(${box?.curved ? 0 : numeric(element.rotate, 0)}deg)`,
                    transformOrigin: "center center",
                    outline: active
                      ? `1.5px dashed ${overlayColor}`
                      : `1px dashed color-mix(in srgb, ${overlayColor} 35%, transparent)`,
                    background: active ? `color-mix(in srgb, ${overlayColor} 6%, transparent)` : "transparent",
                  }}
                >
                  {/* Invisible edge strips: no visible handle, drag still resizes (cursor shows it) */}
                  {active &&
                    [
                      ["top", "left", "nwse"],
                      ["top", "right", "nesw"],
                      ["bottom", "left", "nesw"],
                      ["bottom", "right", "nwse"],
                    ].map(([v, h, cursor]) => (
                      <div
                        key={`${v}-${h}`}
                        title="Kheench ke chhota / bada karo"
                        {...dragProps(key, "scale")}
                        style={{
                          position: "absolute",
                          [v]: -7,
                          [h]: -7,
                          width: 13,
                          height: 13,
                          borderRadius: "50%",
                          background: "#fff",
                          border: `2px solid ${overlayColor}`,
                          boxSizing: "border-box",
                          cursor: `${cursor}-resize`,
                          touchAction: "none",
                          zIndex: 25,
                        }}
                      />
                    ))}

                  {active &&
                    ["left", "right"].map((side) => (
                      <div
                        key={side}
                        title={isHero ? `Drag ${side} edge to resize width` : "Kheench ke chhota / bada karo"}
                        {...dragProps(key, isHero ? `resize-${side}` : "scale")}
                        style={{
                          position: "absolute",
                          top: 0,
                          bottom: 0,
                          [side]: -6,
                          width: 12,
                          background: "transparent",
                          cursor: "ew-resize",
                          touchAction: "none",
                          zIndex: 20,
                        }}
                      >
                        {/* dikhne wala side handle */}
                        <span
                          style={{
                            position: "absolute",
                            left: 3,
                            top: "50%",
                            width: 6,
                            height: 16,
                            marginTop: -8,
                            borderRadius: 4,
                            background: "#fff",
                            border: `1.5px solid ${overlayColor}`,
                            boxSizing: "border-box",
                            pointerEvents: "none",
                          }}
                        />
                      </div>
                    ))}

                  {active &&
                    isHero &&
                    element.shape !== "circle" &&
                    ["top", "bottom"].map((side) => (
                      <div
                        key={side}
                        title={`Drag ${side} edge to resize height`}
                        {...dragProps(key, `resize-${side}`)}
                        style={{
                          position: "absolute",
                          left: 0,
                          right: 0,
                          [side]: -6,
                          height: 12,
                          background: "transparent",
                          cursor: "ns-resize",
                          touchAction: "none",
                          zIndex: 20,
                        }}
                      />
                    ))}
                </div>
              );
            })}

            {selected === "age" && safeElements.age.on && !getCurve("age", safeElements.age) && boxes.ageSuffix && (
              <div
                data-overlay="age"
                {...dragProps("age", "suffix-move")}
                title="Pakad ke move karo"
                style={{
                  position: "absolute",
                  left: boxes.ageSuffix.cx - boxes.ageSuffix.w / 2,
                  top: boxes.ageSuffix.cy - boxes.ageSuffix.h / 2,
                  width: boxes.ageSuffix.w,
                  height: boxes.ageSuffix.h,
                  zIndex: 30,
                  cursor: "move",
                  touchAction: "none",
                  outline: "1.5px solid #2563eb",
                  background: "rgba(37, 99, 235, .08)",
                }}
              >
                <div
                  {...dragProps("age", "suffix-size")}
                  title="Kheench ke chhota / bada karo"
                  style={{
                    position: "absolute",
                    right: -14,
                    bottom: -14,
                    width: 14,
                    height: 14,
                    borderRadius: "50%",
                    background: "#2563eb",
                    border: "2px solid #fff",
                    boxSizing: "border-box",
                    cursor: "nwse-resize",
                    touchAction: "none",
                  }}
                />
              </div>
            )}
          </div>

          {templateType === "video" && backgroundVideoUrl && (
            <div style={{ width: previewWidth, maxWidth: "100%" }}>
              <VideoTimeline
                videoRef={videoRef}
                keys={visibleKeys.filter((key) => safeElements[key].on)}
                labels={LABELS}
                elements={safeElements}
                selected={selected}
                onSelect={setSelected}
                onChange={updateElement}
              />
            </div>
          )}

          <div className="tb-preview-size">
            Current template size: {W} × {H}px
          </div>
          <div className="tb-preview-size" style={{ wordBreak: "break-all" }}>
            Background: {backgroundUrl || "none"}
          </div>
          <div className="tb-preview-size" style={{ wordBreak: "break-all" }}>
            Video: {backgroundVideoUrl || "none"}
          </div>
        </aside>
      </div>
    </div>
  );
}