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
import "./TemplateBuilder.css";

const UPLOAD_URL = `${BASE_URL}${UPLOAD_TEMPLATE_ENDPOINT}`;
const TOKEN_KEY = "token";

const BG_BASE_URL = "";

const TEMPLATE_URL = `${BASE_URL}${GET_TEMPLATES_BY_ID}`; 
const UPDATE_URL = `${BASE_URL}${UPDATE_TEMPLATE_ENDPOINT}`;

const useIsoLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

const getToken = () => {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(TOKEN_KEY) || "";
};

const appendNestedFormData = (formData, key, value) => {
  if (value === undefined || value === null) return;

  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      appendNestedFormData(formData, `${key}[${index}]`, item);
    });
    return;
  }

  if (typeof value === "object") {
    Object.entries(value).forEach(([childKey, childValue]) => {
      appendNestedFormData(formData, `${key}[${childKey}]`, childValue);
    });
    return;
  }

  formData.append(key, String(value));
};

const clamp = (value, min, max) =>
  Math.max(min, Math.min(max, Number.isFinite(Number(value)) ? Number(value) : min));

const round1 = (value) => Math.round(Number(value) * 10) / 10;
const numeric = (value, fallback = 0) =>
  value === "" || value === null || value === undefined || !Number.isFinite(Number(value))
    ? fallback
    : Number(value);

/*
  Keeps an element inside the template (W x H).
  - hero: fixed w/h box, rotation included.
  - text: no fixed height. `width` is only the MAX width in %.
*/
const isBlank = (v) => v === "" || v === null || v === undefined;

const constrainEl = (key, el, W, H) => {
  const out = { ...el };

  // Blank fields stay blank (edit mode must show only what was really saved).
  // The math below uses fallbacks only to compute limits, never to fill blank fields.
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
    return out;
  }

  if (!isBlank(el.width)) out.width = clamp(numeric(el.width, 80), 10, 100); // MAX width %
  const maxLeft = W / 2;
  if (!isBlank(el.left)) out.left = round1(clamp(numeric(el.left, 0), -maxLeft, maxLeft));
  if (!isBlank(el.top)) out.top = round1(clamp(numeric(el.top, 0), 0, Math.max(0, H - 10)));
  return out;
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
  shadow: false,
  strokeWidth: 0,
  strokeColor: "#ffffff",
  rotate: 0,
};

const makeEls = () => ({
  name: { ...DEFAULT_TEXT, top: 117, left: 0, size: 35, width: 80, sample: "Aarav" },
  name2: { ...DEFAULT_TEXT, top: 155, left: 0, size: 25, width: 80, sample: "Sharma" },
  hero: {
    on: true,
    top: 102,
    left: 0,
    w: 120,
    h: 120,
    shape: "circle",
    borderColor: "#567AAE",
    borderWidth: 0,
    opacity: 1,
    rotate: 0,
  },
  date: { ...DEFAULT_TEXT, top: 255, left: 0, size: 20, width: 80 },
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
  shadow: false,
  strokeWidth: "",
  strokeColor: "",
  rotate: "",
  top: "",
  left: "",
  size: "",
  width: "",
  sample: "",
  prefix: "",
};

const makeBlankEls = () => ({
  name: { ...BLANK_TEXT },
  name2: { ...BLANK_TEXT },
  hero: {
    on: false,
    top: "",
    left: "",
    w: "",
    h: "",
    shape: "",
    borderColor: "",
    borderWidth: "",
    opacity: "",
    rotate: "",
  },
  date: { ...BLANK_TEXT },
  time: { ...BLANK_TEXT },
  address: { ...BLANK_TEXT },
});

const LABELS = {
  name: "Name",
  name2: "Second name",
  hero: "Photo",
  date: "Date",
  time: "Time",
  address: "Address",
};

const POSITION_FIELDS = {
  name: "templateNamePosition",
  name2: "templateName2Position",
  date: "templateDateTimePosition",
  time: "templatedayposition",
  address: "templateAddressPosition",
  hero: "templateCirclePosition",
};

const SIZE_FIELDS = {
  name: "templateNameSize",
  name2: "templateName2Size",
  date: "templateDateTimeSize",
  time: "templatedayfontSize",
  address: "templateAddressSize",
};

const LEFT_FIELDS = {
  name: "templateNameLeft",
  name2: "templateName2Left",
  date: "templateDateTimeLeft",
  time: "templatedayLeft",
  address: "templateAddressLeft",
  hero: "templateCircleLeft",
};

const ROTATE_FIELDS = {
  name: "templateNameRotate",
  name2: "templateName2Rotate",
  date: "templateDateTimeRotate",
  time: "templatedayRotate",
  address: "templateAddressRotate",
  hero: "templateCircleRotate",
};

// Selector used to measure the real rendered size of each text element in the preview
const CLASS_MAP = {
  name: ".name",
  name2: ".name2",
  date: ".date-row",
  time: ".time",
  address: ".address",
};

const FONT_URLS = (els) => {
  const fonts = new Map();

  ["name", "name2", "date", "time", "address"].forEach((key) => {
    const element = els[key];
    if (!element.on || !element.font?.trim()) return;
    const font = element.font.trim();
    if (!fonts.has(font)) fonts.set(font, new Set());
    fonts.get(font).add(numeric(element.weight, 400));
  });

  return [...fonts.entries()].map(([font, weights]) => {
    const family = encodeURIComponent(font).replace(/%20/g, "+");
    const sorted = [...new Set([400, ...weights])].sort((a, b) => a - b);
    const spec = sorted.length === 1 ? family : `${family}:wght@${sorted.join(";")}`;
    return `https://fonts.googleapis.com/css2?family=${spec}&display=swap`;
  });
};

// If the weighted URL fails, try the plain URL (default weight only)
const plainFontUrl = (url) => url.replace(/:wght@[^&]*/, "");

/*
  Smooth rounded stroke using stacked text-shadows (no blur) in a ring.
  -webkit-text-stroke makes sharp spiky corners on script fonts, this does not.
  Also works in html2canvas (download image).
*/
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
        parts.push(
          `calc(${x}px * var(--s, 1)) calc(${y}px * var(--s, 1)) 0 ${color}`
        );
      }
    });
  }

  if (element.shadow) parts.push("0 1px 4px rgba(0,0,0,.35)");
  return parts.join(", ");
};

const buildCss = (els) => {
  // --s = scale (renderer / preview sets it). All px values scale with it.
  const sc = (n) => `(${n}px * var(--s, 1))`;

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

  // Auto-fit box: box hugs the text. `width` = MAX width (%) before wrapping.
  // Element is centered on the template (50%) and shifted by `left`.
  const textCss = (className, element) => {
    const maxWidth = clamp(numeric(element.width, 80), 10, 100);
    const rules = [
      "position: absolute;",
      `left: calc(50% + ${sc(numeric(element.left, 0))}) !important;`,
      "right: auto !important;",
      "width: max-content !important;",
      `max-width: ${maxWidth}% !important;`,
      "height: auto !important;",
      "margin: 0;",
      "padding: 0 calc(4px * var(--s, 1));",
      "box-sizing: border-box;",
      "text-align: center !important;",
      ...(element.font ? [`font-family: '${element.font}', cursive;`] : []),
      `font-weight: ${numeric(element.weight, 400)};`,
      ...(element.color ? [`color: ${element.color};`] : []),
      `line-height: ${numeric(element.lineHeight, 1.2)};`,
      `opacity: ${numeric(element.opacity, 1)};`,
      "white-space: normal;",
      "overflow-wrap: break-word;",
    ];
    if (element.italic) rules.push("font-style: italic;");
    if (numeric(element.letterSpacing, 0)) {
      rules.push(`letter-spacing: ${numeric(element.letterSpacing, 0)}em;`);
    }
    const textShadow = buildTextShadow(element);
    if (textShadow) rules.push(`text-shadow: ${textShadow};`);
    rules.push(`transform: translateX(-50%) rotate(${numeric(element.rotate, 0)}deg);`);
    rules.push("transform-origin: center center;");
    return `.${className} {\n${rules.map((rule) => `  ${rule}`).join("\n")}\n}`;
  };

  if (els.name.on) css.push(textCss("name", els.name));
  if (els.name2.on) css.push(textCss("name2", els.name2));

  if (els.hero.on) {
    const radius =
      els.hero.shape === "circle" ? "50%" : els.hero.shape === "rounded" ? "16px" : "0";

    // Centered with plain `left` math (no translateX), so nothing else that sets
    // `transform` on the photo box (drag / zoom) can push it off position.
    const heroRotate = numeric(els.hero.rotate, 0);
    css.push(`.template-image-wrapper {
  position: absolute;
  left: calc(50% + ${sc(numeric(els.hero.left, 0))} - ${sc(numeric(els.hero.w, 120) / 2)});
  right: auto;
  margin: 0;${heroRotate ? `\n  transform: rotate(${heroRotate}deg);` : ""}
  transform-origin: center center;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: ${radius};
  border: ${numeric(els.hero.borderWidth, 0)}px solid ${els.hero.borderColor};
  opacity: ${numeric(els.hero.opacity, 1)};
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
    css.push(`.date-row {
  position: absolute;
  left: calc(50% + ${sc(numeric(els.date.left, 0))});
  right: auto;
  width: max-content;
  max-width: ${clamp(numeric(els.date.width, 80), 10, 100)}%;
  height: auto;
  margin: 0;
  padding: 0 calc(4px * var(--s, 1));
  box-sizing: border-box;
  transform: translateX(-50%) rotate(${numeric(els.date.rotate, 0)}deg);
  transform-origin: center center;
  display: flex;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
  gap: calc(8px * var(--s, 1));
  text-align: center;
  line-height: ${numeric(els.date.lineHeight, 1.2)};
  opacity: ${numeric(els.date.opacity, 1)};
}`);
    css.push(`.month, .day {
  ${els.date.font ? `font-family: '${els.date.font}', cursive;\n  ` : ""}font-weight: ${numeric(els.date.weight, 400)};${els.date.color ? `\n  color: ${els.date.color};` : ""}${els.date.italic ? "\n  font-style: italic;" : ""}${
    numeric(els.date.letterSpacing, 0) ? `\n  letter-spacing: ${numeric(els.date.letterSpacing, 0)}em;` : ""
  }${buildTextShadow(els.date) ? `\n  text-shadow: ${buildTextShadow(els.date)};` : ""}
}`);
  }

  if (els.time.on) css.push(textCss("time", els.time));
  if (els.address.on) css.push(textCss("address", els.address));

  return css.join("\n");
};

const buildJs = (els) => {
  const rows = [];

  if (els.name.on) {
    rows.push(`<div class="name editable editborder" data-field="name" style="font-size:{{nameFontSize}}px;top:{{namePosition}}px;">{{name}}</div>`);
  }
  if (els.name2.on) {
    rows.push(`<div class="name2 editable editborder" data-field="name2" style="font-size:{{name2FontSize}}px;top:{{name2Position}}px;">{{name2}}</div>`);
  }
  if (els.hero.on) {
    rows.push(`<div class="template-image-wrapper" id="heroImage" style="top:{{imgCirclePosition}}px;width:{{imgCircleWidth}}px;height:{{imgCircleHeight}}px;">
{{#if image}}<img src="{{image}}" alt="host image" class="template-image" />{{/if}}
</div>`);
  }
  if (els.date.on) {
    rows.push(`<div class="date-row editable editborder" data-field="date" style="top:{{dateTimePosition}}px;font-size:{{dateTimeFontSize}}px;">
<span class="month">{{month}}</span>
<span class="day">{{day}}</span>
<span class="month">{{year}}</span>
</div>`);
  }
  if (els.time.on) {
    rows.push(`<div class="time editable editborder" data-field="time" style="top:{{dayPosition}}px;font-size:{{dayFontSize}}px;">${els.time.prefix || ""}{{time}}</div>`);
  }
  if (els.address.on) {
    rows.push(`<div class="address editable editborder" data-field="address" style="top:{{addressPosition}}px;font-size:{{addressFontSize}}px;">{{address}}</div>`);
  }

  return `<div class="invite-wrapper">
<div class="invite-card" style="height:{{imgHeight}}px;position:relative;">
${rows.join("\n")}
</div>
</div>`;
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
    .replace(/{{#if (.*?)}}([\s\S]*?){{\/if}}/g, (_match, key, content) =>
      data[key.trim()] ? content : ""
    )
    .replace(/{{(.*?)}}/g, (_match, key) => data[key.trim()] ?? "");

const scopeCss = (css, scope) =>
  css.replace(/(^|\})\s*([^{}@][^{}]*)\{/g, (_match, close, selector) =>
    `${close}\n${selector
      .split(",")
      .map((part) => `${scope} ${part.trim()}`)
      .join(", ")} {`
  );

const styles = {
  page: {
    padding: "24px clamp(12px, 2.2vw, 32px)",
    maxWidth: 1600,
    margin: "0 auto",
    fontFamily: "Inter, Arial, sans-serif",
    color: "#20243a",
    background: "#f5f6fb",
    minHeight: "100vh",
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

function ColorField({ value, onChange }) {
  return (
    <input
      className="tb-field-input"
      type="color"
      value={value || "#000000"}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

function TextEditor({ elementKey, element, onChange, onReset }) {
  const isSample = elementKey === "name" || elementKey === "name2" || elementKey === "address";

  return (
    <div style={{ display: "grid", gap: 10 }}>
      {isSample && (
        <Field label="Preview text (database mein save nahi hota)">
          <input
            className="tb-field-input"
            value={element.sample ?? ""}
            onChange={(event) => onChange({ sample: event.target.value })}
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

      <div className="tb-editor-section-title">Position &amp; max width (border text ke size ke hisaab se auto hoga)</div>
      <div style={styles.grid}>
        <Field label={`${POSITION_FIELDS[elementKey]} (top px)`}>
          <NumberField value={element.top} onChange={(value) => onChange({ top: value })} />
        </Field>
        <Field label={`${LEFT_FIELDS[elementKey]} (left/right px)`}>
          <NumberField value={element.left} onChange={(value) => onChange({ left: value })} />
        </Field>
        <Field label="Max width (%) - isse lamba ho to wrap hoga">
          <NumberField value={element.width} onChange={(value) => onChange({ width: value })} />
        </Field>
      </div>

      <div className="tb-editor-section-title">Font</div>
      <div style={styles.grid}>
        <Field label={`${SIZE_FIELDS[elementKey]} (px)`}>
          <NumberField value={element.size} onChange={(value) => onChange({ size: value })} />
        </Field>
        <Field label="Font family (Google Font ka naam, jaise Bangers)">
          <input
            className="tb-field-input"
            value={element.font ?? ""}
            onChange={(event) => onChange({ font: event.target.value })}
          />
        </Field>
        <Field label="Font weight (300–900)">
          <NumberField value={element.weight} onChange={(value) => onChange({ weight: value })} />
        </Field>
        <Field label="Text color">
          <ColorField value={element.color} onChange={(value) => onChange({ color: value })} />
        </Field>
        <Field label="Line height">
          <NumberField value={element.lineHeight} onChange={(value) => onChange({ lineHeight: value })} />
        </Field>
        <Field label="Letter spacing (em)">
          <NumberField value={element.letterSpacing} onChange={(value) => onChange({ letterSpacing: value })} />
        </Field>
        <Field label="Opacity (0-1)">
          <NumberField value={element.opacity} onChange={(value) => onChange({ opacity: value })} />
        </Field>
      </div>

      <div className="tb-editor-section-title">Stroke (text outline)</div>
      <div style={styles.grid}>
        <Field label="Stroke width (px, 0 = off)">
          <NumberField value={element.strokeWidth} onChange={(value) => onChange({ strokeWidth: value })} />
        </Field>
        <Field label="Stroke color">
          <ColorField value={element.strokeColor} onChange={(value) => onChange({ strokeColor: value })} />
        </Field>
      </div>

      <Field label={`${ROTATE_FIELDS[elementKey]} (degrees)`}>
        <NumberField value={element.rotate} onChange={(value) => onChange({ rotate: value })} />
      </Field>

      <div style={{ display: "flex", gap: 16 }}>
        <label className="tb-check-label">
          <input type="checkbox" checked={!!element.italic} onChange={(event) => onChange({ italic: event.target.checked })} /> Italic
        </label>
        <label className="tb-check-label">
          <input type="checkbox" checked={!!element.shadow} onChange={(event) => onChange({ shadow: event.target.checked })} /> Shadow
        </label>
      </div>

      <button type="button" className="tb-action-button" style={styles.button} onClick={onReset}>
        Reset {LABELS[elementKey]}
      </button>
    </div>
  );
}

function PhotoEditor({ element, onChange, onReset }) {
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div className="tb-editor-section-title">Photo position &amp; dimensions</div>
      <div style={styles.grid}>
        <Field label="templateCirclePosition (top px)">
          <NumberField value={element.top} onChange={(value) => onChange({ top: value })} />
        </Field>
        <Field label="templateCircleLeft (left/right px)">
          <NumberField value={element.left} onChange={(value) => onChange({ left: value })} />
        </Field>
        <Field label="templateCircleWidth (px)">
          <NumberField
            value={element.w}
            onChange={(value) => onChange({ w: value, ...(element.shape === "circle" ? { h: value } : {}) })}
          />
        </Field>
        <Field label="templateCircleHeight (px)">
          <NumberField
            value={element.h}
            onChange={(value) => onChange({ h: value, ...(element.shape === "circle" ? { w: value } : {}) })}
          />
        </Field>
        <Field label="Shape (circle / rounded / square)">
          <input
            className="tb-field-input"
            type="text"
            value={element.shape ?? ""}
            placeholder="circle, rounded, square"
            onChange={(event) => {
              const shape = event.target.value.trim().toLowerCase();
              onChange({ shape, ...(shape === "circle" ? { h: element.w } : {}) });
            }}
          />
        </Field>
        <Field label="Border width (px)">
          <NumberField value={element.borderWidth} onChange={(value) => onChange({ borderWidth: value })} />
        </Field>
        <Field label="Border color">
          <ColorField value={element.borderColor} onChange={(value) => onChange({ borderColor: value })} />
        </Field>
        <Field label="Opacity (0-1)">
          <NumberField value={element.opacity} onChange={(value) => onChange({ opacity: value })} />
        </Field>
      </div>

      <Field label="templateCircleRotate (degrees)">
        <NumberField value={element.rotate} onChange={(value) => onChange({ rotate: value })} />
      </Field>

      <button type="button" className="tb-action-button" style={styles.button} onClick={onReset}>
        Reset photo
      </button>
    </div>
  );
}

const makeMeta = () => ({
  category: "Baptism",
  templateName: "",
  dateFormatCase: "6",
  nameCase: "upper",
  addressCase: "title",
  monthCase: "upper",
  nameLimit: "21",
  name2Limit: "21",
  addressLimit: "70",
  name2Case: "upper",
  isBgRemove: false,
});

const DEFAULT_SIZE = { w: 377, h: 416 };

/* ------------------------------------------------------------------
   EDIT MODE: rebuild builder state from a saved template.
   Numbers come from configs.templateinfo; font / color / stroke / etc.
   are read back out of the saved cssCode.
------------------------------------------------------------------- */
const WIDTH_FIELDS = {
  name: "templateNameWidth",
  name2: "templateName2Width",
  date: "templateDateTimeWidth",
  time: "templatedayWidth",
  address: "templateAddressWidth",
};

const getRuleBlock = (css, selectorRegex) => {
  const match = css.match(new RegExp(`${selectorRegex}\\s*\\{([^}]*)\\}`));
  return match ? match[1] : "";
};

const getProp = (block, prop) => {
  const match = block.match(new RegExp(`(?:^|[;\\s])${prop}\\s*:\\s*([^;]+);`));
  return match ? match[1].replace(/\s*!important/, "").trim() : "";
};

const parseTextStyle = (block) => {
  const out = {};
  if (!block) return out;

  const family = getProp(block, "font-family").match(/^['"]?([^'",]+)['"]?/);
  if (family) out.font = family[1].trim();

  const weight = parseFloat(getProp(block, "font-weight"));
  if (Number.isFinite(weight)) out.weight = weight;

  const color = getProp(block, "color");
  if (color) out.color = color;

  const lineHeight = parseFloat(getProp(block, "line-height"));
  if (Number.isFinite(lineHeight)) out.lineHeight = lineHeight;

  const opacity = parseFloat(getProp(block, "opacity"));
  if (Number.isFinite(opacity)) out.opacity = opacity;

  const spacing = parseFloat(getProp(block, "letter-spacing"));
  if (Number.isFinite(spacing)) out.letterSpacing = spacing;

  out.italic = /font-style:\s*italic/.test(block);

  const shadowValue = getProp(block, "text-shadow");
  out.shadow = shadowValue.includes("rgba(0,0,0,.35)");

  const ring =
    /calc\((-?[\d.]+)px \* var\(--s, 1\)\)\s+calc\((-?[\d.]+)px \* var\(--s, 1\)\)\s+0\s+(#[0-9a-fA-F]{3,8}|[a-zA-Z]+)/g;
  let maxRadius = 0;
  let strokeColor = "";
  let hit;
  while ((hit = ring.exec(shadowValue)) !== null) {
    maxRadius = Math.max(maxRadius, Math.hypot(Number(hit[1]), Number(hit[2])));
    if (!strokeColor) strokeColor = hit[3];
  }
  if (maxRadius > 0) out.strokeWidth = Math.round(maxRadius * 100) / 100;
  if (strokeColor) out.strokeColor = strokeColor;

  return out;
};

const configsToBuilderState = (template) => {
  const cfg = template?.configs || {};
  const info = cfg.templateinfo || {};
  const css = cfg.cssCode || "";
  const js = cfg.jsCode || "";
  const num = (value, fallback) => (Number.isFinite(Number(value)) && value !== "" && value !== null && value !== undefined ? Number(value) : fallback);

  const elements = makeBlankEls();

  const textSelectors = {
    name: "\\.name",
    name2: "\\.name2",
    time: "\\.time",
    address: "\\.address",
  };
  const classChecks = {
    name: 'class="name ',
    name2: 'class="name2 ',
    date: 'class="date-row',
    time: 'class="time ',
    address: 'class="address ',
    hero: "template-image-wrapper",
  };

  Object.keys(elements).forEach((key) => {
    elements[key].on = Boolean(js) && js.includes(classChecks[key]);
  });

  ["name", "name2", "date", "time", "address"].forEach((key) => {
    const base = elements[key];
    const patch = {
      top: num(info[POSITION_FIELDS[key]], base.top),
      left: num(info[LEFT_FIELDS[key]], base.left),
      width: num(info[WIDTH_FIELDS[key]], base.width),
      size: num(info[SIZE_FIELDS[key]], base.size),
      rotate: num(info[ROTATE_FIELDS[key]], base.rotate),
    };

    if (key === "date") {
      Object.assign(patch, parseTextStyle(getRuleBlock(css, "\\.month,\\s*\\.day")));
      const rowBlock = getRuleBlock(css, "\\.date-row");
      const rowLineHeight = parseFloat(getProp(rowBlock, "line-height"));
      const rowOpacity = parseFloat(getProp(rowBlock, "opacity"));
      if (Number.isFinite(rowLineHeight)) patch.lineHeight = rowLineHeight;
      if (Number.isFinite(rowOpacity)) patch.opacity = rowOpacity;
    } else {
      Object.assign(patch, parseTextStyle(getRuleBlock(css, textSelectors[key])));
    }

    if (key === "time") {
      const prefix = js.match(/data-field="time"[^>]*>([^{<]*)\{\{time\}\}/);
      if (prefix) patch.prefix = prefix[1];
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
  const border = getProp(heroBlock, "border").match(/([\d.]+)px\s+solid\s+(\S+)/);
  if (border) {
    heroPatch.borderWidth = Number(border[1]);
    heroPatch.borderColor = border[2];
  } else if (cfg.borderColor) {
    heroPatch.borderColor = cfg.borderColor;
  }
  const heroOpacity = parseFloat(getProp(heroBlock, "opacity"));
  if (Number.isFinite(heroOpacity)) heroPatch.opacity = heroOpacity;
  elements.hero = { ...elements.hero, ...heroPatch };

  const categoryName =
    typeof template.category === "string"
      ? template.category
      : template.category?.name || template.categoryName || "";

  const str = (v) => (v === undefined || v === null ? "" : String(v));
  const meta = {
    category: categoryName,
    templateName: "",
    dateFormatCase: str(cfg.dateFormatCase),
    nameCase: str(cfg.nameCase),
    name2Case: str(cfg.name2Case),
    addressCase: str(cfg.addressCase),
    monthCase: str(cfg.monthCase),
    nameLimit: str(cfg.charLimits?.name),
    name2Limit: str(cfg.charLimits?.name2),
    addressLimit: str(cfg.charLimits?.address),
    isBgRemove: cfg.isBgRemove === true || cfg.isBgRemove === "true",
  };

  const bgImageName = cfg.bgImageName || template.bgImageName || "";

  // 1) EXACT same URL the renderer uses: `${TEMPLATE_ASSESTS_URL_BASE}/${bgImageName}`
  // 2) backend sent backgroundUrl (renderer also uses it for the css url())
  // 3) a few fallbacks. The preview <img> moves to the next one on error.
  const backgroundCandidates = [];
  if (bgImageName) {
    backgroundCandidates.push(
      `${TEMPLATE_ASSESTS_URL_BASE}/${bgImageName}`,
      `${IMAGE_BASE_URL}/templates/${bgImageName}`
    );
  }
  if (typeof template.backgroundUrl === "string" && template.backgroundUrl) {
    backgroundCandidates.push(template.backgroundUrl);
  }
  if (bgImageName) {
    if (BG_BASE_URL) {
      backgroundCandidates.push(`${BG_BASE_URL.replace(/\/+$/, "")}/${bgImageName}`);
    }
    // The template's preview (webpUrl) is on S3, the background is most likely beside it
    if (typeof template.webpUrl === "string" && /^https?:\/\//.test(template.webpUrl)) {
      try {
        const u = new URL(template.webpUrl);
        const dir = template.webpUrl.slice(0, template.webpUrl.lastIndexOf("/"));
        backgroundCandidates.push(
          `${u.origin}/templates/${bgImageName}`,
          `${dir}/${bgImageName}`,
          `${u.origin}/${bgImageName}`
        );
      } catch {
        /* ignore bad url */
      }
    }
    backgroundCandidates.push(
      `${BASE_URL}/uploads/templates/${bgImageName}`,
      `${BASE_URL}/templates/${bgImageName}`,
      `${BASE_URL}/uploads/${bgImageName}`
    );
  }
  console.log("[edit] TEMPLATE_ASSESTS_URL_BASE =", TEMPLATE_ASSESTS_URL_BASE);
  console.log("[edit] bgImageName:", bgImageName, "| candidates:", backgroundCandidates);

  return {
    meta,
    elements,
    size: {
      w: num(info.templateWidth, ""),
      h: num(info.templateHeight, ""),
    },
    bgImageName,
    backgroundCandidates: [...new Set(backgroundCandidates)],
  };
};

export default function TemplateBuilder() {
  const [meta, setMeta] = useState(makeMeta);

  const [size, setSize] = useState(DEFAULT_SIZE);
  const [elements, setElements] = useState(makeEls);
  const [selected, setSelected] = useState("name");
  const [backgroundFile, setBackgroundFile] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const [backgroundUrl, setBackgroundUrl] = useState("");
  const [previewWidth, setPreviewWidth] = useState(400);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [boxes, setBoxes] = useState({}); // real rendered size of text elements
  const [fileKey, setFileKey] = useState(0); // changing this clears the file input
  const router = useRouter();
  const pathname = usePathname() || "";
  const listRoute = pathname.replace(/\/+$/, "").replace(/\/template-builder$/, "") || "/";
  const [editId, setEditId] = useState(""); // set when opened as ?edit=<templateId>
  const [loadingTemplate, setLoadingTemplate] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [existingBgName, setExistingBgName] = useState("");
  const [bgCandidates, setBgCandidates] = useState([]); // fallback bg URLs (edit mode)
  const bgTriedRef = useRef([]); // bg URLs that already failed
  const stageRef = useRef(null);
  const dragRef = useRef(null);

  useEffect(() => {
    const updateWidth = () => setPreviewWidth(Math.min(480, window.innerWidth - 32));
    updateWidth();
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  useEffect(() => {
    return () => {
      if (backgroundUrl && backgroundUrl.startsWith("blob:")) URL.revokeObjectURL(backgroundUrl);
    };
  }, [backgroundUrl]);

  // Edit mode: /template-builder?edit=<templateId> loads that template into the builder
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const id = new URLSearchParams(window.location.search).get("edit");
    if (!id) return undefined;

    let active = true;
    setEditId(id);
    setLoadingTemplate(true);

    (async () => {
      try {
        const url = `${TEMPLATE_URL}/${id}`;
        const res = await fetch(url);
        const json = await res.json().catch(() => ({}));
        console.log("[edit] GET", url, res.status, json);
        if (!active) return;

        const template =
          json.template || json.data?.template || json.data || (json.configs ? json : null);
        if (!res.ok || !template || !template.configs) {
          throw new Error(json.message || `Template nahi mila (status ${res.status})`);
        }

        const state = configsToBuilderState(template);
        console.log("[edit] parsed state", state);
        setLoadError("");
        setMeta(state.meta);
        setSize(state.size);
        setElements(state.elements);
        setExistingBgName(state.bgImageName);
        bgTriedRef.current = [];
        setBackgroundUrl(state.backgroundCandidates[0] || "");
        setBgCandidates(state.backgroundCandidates.slice(1));
        setSelected("name");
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

  // Always-valid copy of elements (kept inside the template)
  const safeElements = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(elements).map(([key, el]) => [key, constrainEl(key, el, W, H)])
      ),
    [elements, W, H]
  );

  const fitElement = useCallback(
    (key) =>
      setElements((prev) => ({ ...prev, [key]: constrainEl(key, prev[key], W, H) })),
    [W, H]
  );

  const updateElementSafe = useCallback(
    (key, patch) =>
      setElements((prev) => ({
        ...prev,
        [key]: constrainEl(key, { ...prev[key], ...patch }, W, H),
      })),
    [W, H]
  );

  // Template size change: pull everything back inside
  useEffect(() => {
    setElements((prev) =>
      Object.fromEntries(
        Object.entries(prev).map(([key, el]) => [key, constrainEl(key, el, W, H)])
      )
    );
  }, [W, H]);

  const scale = previewWidth / Math.max(1, W);
  const fontUrls = useMemo(() => FONT_URLS(safeElements), [safeElements]);
  const cssCode = useMemo(() => buildCss(safeElements), [safeElements]);
  const jsCode = useMemo(() => buildJs(safeElements), [safeElements]);

  // --s is set on the preview container, so no manual scaling is needed here
  const previewCss = useMemo(
    () => scopeCss(buildCss(safeElements), ".tb-preview"),
    [safeElements]
  );

  const updateMeta = (key, value) =>
    setMeta((previous) => ({ ...previous, [key]: value }));

  const updateElement = useCallback((key, patch) => {
    setElements((previous) => ({
      ...previous,
      [key]: { ...previous[key], ...patch },
    }));
  }, []);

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

  const previewHtml = useMemo(() => {
    const data = {
      imgHeight: scale * H,
      nameFontSize: scale * numeric(safeElements.name.size, 35),
      namePosition: scale * numeric(safeElements.name.top, 0),
      name2FontSize: scale * numeric(safeElements.name2.size, 25),
      name2Position: scale * numeric(safeElements.name2.top, 0),
      dateTimeFontSize: scale * numeric(safeElements.date.size, 20),
      dateTimePosition: scale * numeric(safeElements.date.top, 0),
      dayFontSize: scale * numeric(safeElements.time.size, 30),
      dayPosition: scale * numeric(safeElements.time.top, 0),
      addressFontSize: scale * numeric(safeElements.address.size, 12),
      addressPosition: scale * numeric(safeElements.address.top, 0),
      imgCirclePosition: scale * numeric(safeElements.hero.top, 0),
      imgCircleWidth: scale * numeric(safeElements.hero.w, 0),
      imgCircleHeight: scale * numeric(safeElements.hero.h, 0),
      name: applyCase(safeElements.name.sample || "Name", meta.nameCase).slice(0, Number(meta.nameLimit) || 99),
      name2: applyCase(safeElements.name2.sample || "Name 2", meta.name2Case).slice(0, Number(meta.name2Limit) || 99),
      address: applyCase(safeElements.address.sample || "Address", meta.addressCase).slice(0, Number(meta.addressLimit) || 99),
      time: "07:30 PM",
      day: "12",
      month: applyCase("June", meta.monthCase),
      year: "2026",
      image: PLACEHOLDER_IMG,
    };

    return fillTemplate(jsCode, data);
  }, [jsCode, scale, H, safeElements, meta]);

  /*
    Measure the REAL rendered size of each text element in the preview,
    so the blue selection box always matches the text (auto-fit border).
  */
  const measureBoxes = useCallback(() => {
    const root = stageRef.current;
    if (!root) return;

    const next = {};
    Object.entries(CLASS_MAP).forEach(([key, selector]) => {
      const node = root.querySelector(selector);
      if (node) next[key] = { w: node.offsetWidth, h: node.offsetHeight };
    });

    setBoxes((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  }, []);

  useIsoLayoutEffect(() => {
    measureBoxes();
    document.fonts?.ready?.then(measureBoxes).catch(() => {});
  }, [previewHtml, previewCss, previewWidth, measureBoxes]);

  /*
    Load Google Fonts into <head> for the preview.
    - 500ms debounce: no request on every letter while typing a font name.
    - If the weighted URL fails, the plain URL is tried (e.g. Bangers + 700).
  */
  useEffect(() => {
    if (typeof document === "undefined") return undefined;

    const cleanups = [];

    const timer = setTimeout(() => {
      const remeasure = () => {
        measureBoxes();
        document.fonts?.ready?.then(measureBoxes).catch(() => {});
      };

      fontUrls.forEach((url) => {
        let link = document.head.querySelector(`link[data-tb-font="${url}"]`);

        if (!link) {
          link = document.createElement("link");
          link.rel = "stylesheet";
          link.href = url;
          link.setAttribute("data-tb-font", url);

          const onError = () => {
            const fallback = plainFontUrl(url);
            if (fallback === url) return;
            if (document.head.querySelector(`link[data-tb-font="${fallback}"]`)) return;
            const fallbackLink = document.createElement("link");
            fallbackLink.rel = "stylesheet";
            fallbackLink.href = fallback;
            fallbackLink.setAttribute("data-tb-font", fallback);
            fallbackLink.addEventListener("load", remeasure);
            document.head.appendChild(fallbackLink);
          };

          link.addEventListener("error", onError);
          document.head.appendChild(link);
        }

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

  const startDrag = (event, key, mode = "move") => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setSelected(key);

    const el = safeElements[key];
    dragRef.current = {
      key,
      mode,
      startX: event.clientX,
      startY: event.clientY,
      startLeft: numeric(el.left, 0),
      startTop: numeric(el.top, 0),
      startWidth: numeric(el.width, 80),
      startW: numeric(el.w, 0),
      startH: numeric(el.h, 0),
    };
  };

  const moveDrag = (event) => {
    const drag = dragRef.current;
    if (!drag) return;
    const deltaX = (event.clientX - drag.startX) / scale;
    const deltaY = (event.clientY - drag.startY) / scale;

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

    // Top / bottom edge resize (photo only)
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

  const stopDrag = () => {
    dragRef.current = null;
  };

  // Edit mode: a blank field is NOT sent, so nothing invented overwrites the saved data.
  const ti = (key, prop, fallback) =>
    editId && isBlank(elements[key]?.[prop])
      ? undefined
      : numeric(safeElements[key][prop], fallback);
  const lim = (value, fallback) =>
    editId && isBlank(value) ? undefined : Number(value) || fallback;

  const configs = useMemo(
    () => ({
      fontUrls: [JSON.stringify(fontUrls)],
      cssCode,
      jsCode,
      bgImageName: backgroundFile?.name || existingBgName || "",
      charLimits: {
        name: lim(meta.nameLimit, 21),
        name2: lim(meta.name2Limit, 21),
        address: lim(meta.addressLimit, 70),
      },
      dateFormatCase: lim(meta.dateFormatCase, 1),
      templateinfo: {
        templateWidth: W,
        templateHeight: H,

        templateNameSize: ti("name", "size", 35),
        templateNameWidth: ti("name", "width", 80),
        templateNamePosition: ti("name", "top", 0),
        templateNameLeft: ti("name", "left", 0),
        templateNameRotate: ti("name", "rotate", 0),

        templateName2Size: ti("name2", "size", 25),
        templateName2Width: ti("name2", "width", 80),
        templateName2Position: ti("name2", "top", 0),
        templateName2Left: ti("name2", "left", 0),
        templateName2Rotate: ti("name2", "rotate", 0),

        templateDateTimeSize: ti("date", "size", 20),
        templateDateTimeWidth: ti("date", "width", 80),
        templateDateTimePosition: ti("date", "top", 0),
        templateDateTimeLeft: ti("date", "left", 0),
        templateDateTimeRotate: ti("date", "rotate", 0),

        templateAddressSize: ti("address", "size", 12),
        templateAddressWidth: ti("address", "width", 80),
        templateAddressPosition: ti("address", "top", 0),
        templateAddressLeft: ti("address", "left", 0),
        templateAddressRotate: ti("address", "rotate", 0),

        templatedayfontSize: ti("time", "size", 30),
        templatedayWidth: ti("time", "width", 70),
        templatedayposition: ti("time", "top", 0),
        templatedayLeft: ti("time", "left", 0),
        templatedayRotate: ti("time", "rotate", 0),

        templateCircleHeight: ti("hero", "h", 120),
        templateCirclePosition: ti("hero", "top", 0),
        templateCircleWidth: ti("hero", "w", 120),
        templateCircleLeft: ti("hero", "left", 0),
        templateCircleRotate: ti("hero", "rotate", 0),
      },
      addressCase: meta.addressCase,
      monthCase: meta.monthCase,
      nameCase: meta.nameCase,
      name2Case: meta.name2Case,
      borderColor: safeElements.hero.borderColor,
      heroImageConfig: {
        // renderer reads cropShape === "round" for circle, otherwise treats it as rect
        cropShape: safeElements.hero.shape === "circle" ? "round" : "rect",
        // ratio always follows the real photo box, so the user photo is never stretched
        cropRatio:
          safeElements.hero.shape === "circle"
            ? { width: 1, height: 1 }
            : {
                width: Math.max(1, Math.round(numeric(safeElements.hero.w, 120))),
                height: Math.max(1, Math.round(numeric(safeElements.hero.h, 120))),
              },
        cropSize: {
          height: numeric(safeElements.hero.h, 120),
          width: numeric(safeElements.hero.w, 120),
        },
      },
      templateId: editId || "",
      newConfigs: "{}",
      // Backend update only $sets keys that are sent. In edit mode an empty string is
      // sent when the box is unchecked, otherwise the old "true" would stay forever.
      ...(meta.isBgRemove ? { isBgRemove: "true" } : editId ? { isBgRemove: "" } : {}),
    }),
    [fontUrls, cssCode, jsCode, backgroundFile, existingBgName, editId, meta, W, H, safeElements, elements]
  );

  // Clear every input / selection back to defaults (used after a successful save)
  const resetAll = useCallback(() => {
    setMeta(makeMeta());
    setSize(DEFAULT_SIZE);
    setElements(makeEls());
    setSelected("name");
    setBackgroundFile(null);
    setPreviewFile(null);
    setBackgroundUrl("");
    setBgCandidates([]);
    setExistingBgName("");
    setBoxes({});
    setFileKey((key) => key + 1);
  }, []);

  const handleSave = async () => {
    if (!meta.category.trim()) {
      setMessage("Category zaroori hai.");
      return;
    }
    if (!backgroundFile && !editId) {
      setMessage("Background image upload karo.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const formData = new FormData();
      formData.append("category", meta.category.trim());

      // Keep nested multipart fields exactly as expected by the existing backend.
      Object.entries(configs).forEach(([key, value]) => {
        appendNestedFormData(formData, key, value);
      });

      // In edit mode both images are optional: not sent = old ones stay.
      const imageToPreview = previewFile || backgroundFile;
      if (imageToPreview) {
        const safeName =
          meta.templateName.trim().replace(/[^\w-]/g, "") ||
          `${meta.category.trim().toLowerCase().replace(/\s+/g, "-")}-${Date.now()}`;
        const extension = imageToPreview.name.match(/\.[a-z0-9]+$/i)?.[0] || ".webp";
        formData.append("previewImage", imageToPreview, `${safeName}${extension}`);
      }
      if (backgroundFile) {
        formData.append("bgImage", backgroundFile, backgroundFile.name);
      }

      const response = await fetch(editId ? `${UPDATE_URL}/${editId}` : UPLOAD_URL, {
        method: editId ? "PUT" : "POST",
        headers: { Authorization: getToken() },
        body: formData,
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || `Server error (${response.status})`);

      console.log("Saved template response:", result);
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
          {loadError && (
            <span style={{ color: "#b42318", fontWeight: 700, fontSize: 13 }}>{loadError}</span>
          )}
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
        <div>
          <section className="tb-panel" style={styles.panel}>
            <b>1. Template files and details</b>
            <div className="tb-form-stack">
              <Field label={editId ? "Background image (naya choose na karo to purani hi rahegi)" : "Background image (SVG / PNG / JPG)"}>
                <input key={`bg-${fileKey}`} className="tb-field-input" type="file" accept="image/*" onChange={handleBackground} />
              </Field>
              <Field label="Preview image (optional)">
                <input
                  key={`preview-${fileKey}`}
                  className="tb-field-input"
                  type="file"
                  accept="image/*"
                  onChange={(event) => setPreviewFile(event.target.files?.[0] || null)}
                />
              </Field>
              <div className="tb-grid" style={styles.grid}>
                <Field label="Category">
                  <input className="tb-field-input" value={meta.category} onChange={(event) => updateMeta("category", event.target.value)} />
                </Field>
                <Field label="Template name (optional)">
                  <input className="tb-field-input" value={meta.templateName} onChange={(event) => updateMeta("templateName", event.target.value)} placeholder="baptism6" />
                </Field>
                <Field label="Template width">
                  <NumberField value={size.w} onChange={(value) => setSize((previous) => ({ ...previous, w: value }))} />
                </Field>
                <Field label="Template height">
                  <NumberField value={size.h} onChange={(value) => setSize((previous) => ({ ...previous, h: value }))} />
                </Field>
              </div>
            </div>
          </section>

          <section className="tb-panel" style={styles.panel}>
            <b>2. Elements</b>
            <div className="tb-element-tabs">
              {Object.entries(LABELS).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`tb-tab-button ${selected === key ? "is-active" : ""}`}
                  onClick={() => setSelected(key)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="tb-show-options">
              {Object.entries(LABELS).map(([key, label]) => (
                <label key={key} className="tb-check-label">
                  <input
                    type="checkbox"
                    checked={elements[key].on}
                    onChange={(event) => updateElement(key, { on: event.target.checked })}
                  />
                  Show {label}
                </label>
              ))}
            </div>

            {/* On blur, raw typed values are pulled inside the template */}
            <div onBlur={() => fitElement(selected)}>
              {selected === "hero" ? (
                <PhotoEditor
                  element={selectedElement}
                  onChange={(patch) => updateElement("hero", patch)}
                  onReset={() =>
                    updateElement(
                      "hero",
                      editId ? { ...makeBlankEls().hero, on: elements.hero.on } : makeEls().hero
                    )
                  }
                />
              ) : (
                <TextEditor
                  elementKey={selected}
                  element={selectedElement}
                  onChange={(patch) => updateElement(selected, patch)}
                  onReset={() =>
                    updateElement(
                      selected,
                      editId
                        ? { ...makeBlankEls()[selected], on: elements[selected].on }
                        : makeEls()[selected]
                    )
                  }
                />
              )}
            </div>
          </section>

          <section className="tb-panel" style={styles.panel}>
            <b>3. Template settings</b>
            <div className="tb-grid tb-settings-grid" style={{ ...styles.grid, marginTop: 10 }}>
              <Field label="Date format case">
                <input className="tb-field-input" type="text" inputMode="numeric" value={meta.dateFormatCase} onChange={(event) => updateMeta("dateFormatCase", event.target.value)} />
              </Field>
              <Field label="Name character limit">
                <input className="tb-field-input" type="text" inputMode="numeric" value={meta.nameLimit} onChange={(event) => updateMeta("nameLimit", event.target.value)} />
              </Field>
              <Field label="Second name character limit">
                <input className="tb-field-input" type="text" inputMode="numeric" value={meta.name2Limit} onChange={(event) => updateMeta("name2Limit", event.target.value)} />
              </Field>
              <Field label="Address character limit">
                <input className="tb-field-input" type="text" inputMode="numeric" value={meta.addressLimit} onChange={(event) => updateMeta("addressLimit", event.target.value)} />
              </Field>
              {[
                ["nameCase", "Name case"],
                ["name2Case", "Second name case"],
                ["addressCase", "Address case"],
                ["monthCase", "Month case"],
              ].map(([key, label]) => (
                <Field key={key} label={`${label} (default / upper / lower / title)`}>
                  <input
                    className="tb-field-input"
                    type="text"
                    value={meta[key]}
                    placeholder="default, upper, lower, title"
                    onChange={(event) => updateMeta(key, event.target.value.trim().toLowerCase())}
                  />
                </Field>
              ))}
            </div>
            <label className="tb-check-label tb-bg-remove">
              <input type="checkbox" checked={meta.isBgRemove} onChange={(event) => updateMeta("isBgRemove", event.target.checked)} />
              Remove user photo background
            </label>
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

        <aside className="tb-preview-column">
          <div className="tb-preview-help">
            Live preview — element ko drag karke move karo. Border text ke size ke hisaab se apne aap chhota/bada hota hai. Side handles se sirf max width set hoti hai (isse lamba text wrap hoga).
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
            <style>{previewCss}</style>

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
                    setLoadError(
                      `Background image load nahi hui. Try kiye gaye URL: ${bgTriedRef.current.join("  |  ")}`
                    );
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

            {Object.keys(LABELS).map((key) => {
              const element = safeElements[key];
              if (!element.on) return null;

              let width;
              let height;
              if (key === "hero") {
                width = numeric(element.w, 120) * scale;
                height = numeric(element.h, 120) * scale;
              } else {
                // real rendered size of the text (auto-fit)
                width = boxes[key]?.w ?? previewWidth * 0.5;
                height = boxes[key]?.h ?? 30;
              }

              // element is centered on the template, then shifted by `left`
              const left = (previewWidth - width) / 2 + numeric(element.left, 0) * scale;
              const top = numeric(element.top, 0) * scale;
              const active = selected === key;
              const isHero = key === "hero";
              const showVertical = isHero && element.shape !== "circle";

              const realW = isHero
                ? numeric(element.w, 0)
                : round1(width / scale);
              const realH = isHero
                ? numeric(element.h, 0)
                : round1(height / scale);

              return (
                <div
                  key={key}
                  onPointerDown={(event) => startDrag(event, key, "move")}
                  onPointerMove={moveDrag}
                  onPointerUp={stopDrag}
                  onPointerCancel={stopDrag}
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
                    transform: `rotate(${numeric(element.rotate, 0)}deg)`,
                    transformOrigin: "center center",
                    outline: active ? "1.5px dashed #2e90fa" : "1px dashed rgba(46,144,250,.25)",
                    background: active ? "rgba(46,144,250,.04)" : "transparent",
                  }}
                >
                  {active && (
                    <span
                      style={{
                        position: "absolute",
                        top: -20,
                        left: 0,
                        padding: "2px 5px",
                        fontSize: 10,
                        color: "#fff",
                        background: "#2e90fa",
                        borderRadius: 3,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {LABELS[key]} · Top: {numeric(element.top, 0)} · Left: {numeric(element.left, 0)} ·{" "}
                      {realW}×{realH}px · {numeric(element.rotate, 0)}°
                    </span>
                  )}

                  {active &&
                    ["left", "right"].map((side) => (
                      <div
                        key={side}
                        title={
                          isHero
                            ? `Drag ${side} edge to resize width`
                            : `Drag ${side} edge to set max width`
                        }
                        onPointerDown={(event) => startDrag(event, key, `resize-${side}`)}
                        onPointerMove={moveDrag}
                        onPointerUp={stopDrag}
                        onPointerCancel={stopDrag}
                        style={{
                          position: "absolute",
                          top: "50%",
                          [side]: -6,
                          transform: "translateY(-50%)",
                          width: 12,
                          height: 34,
                          borderRadius: 5,
                          border: "2px solid #fff",
                          background: "#2563eb",
                          boxShadow: "0 0 0 1px #2563eb",
                          cursor: "ew-resize",
                          touchAction: "none",
                          zIndex: 20,
                        }}
                      />
                    ))}

                  {active &&
                    showVertical &&
                    ["top", "bottom"].map((side) => (
                      <div
                        key={side}
                        title={`Drag ${side} edge to resize height`}
                        onPointerDown={(event) => startDrag(event, key, `resize-${side}`)}
                        onPointerMove={moveDrag}
                        onPointerUp={stopDrag}
                        onPointerCancel={stopDrag}
                        style={{
                          position: "absolute",
                          left: "50%",
                          [side]: -6,
                          transform: "translateX(-50%)",
                          width: 34,
                          height: 12,
                          borderRadius: 5,
                          border: "2px solid #fff",
                          background: "#2563eb",
                          boxShadow: "0 0 0 1px #2563eb",
                          cursor: "ns-resize",
                          touchAction: "none",
                          zIndex: 20,
                        }}
                      />
                    ))}
                </div>
              );
            })}
          </div>

          <div className="tb-preview-size">
            Current template size: {W} × {H}px
          </div>
          <div className="tb-preview-size" style={{ wordBreak: "break-all" }}>
            Background: {backgroundUrl || "none"}
          </div>
        </aside>
      </div>
    </div>
  );
}