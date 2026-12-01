 "use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./TemplateBuilder.css";

/*
  TemplateBuilder.jsx

  - Supports horizontal and vertical positioning plus rotation for every element.
  - Position, size and rotation values are saved to configs.templateinfo.
  - Numeric editor inputs retain raw strings while typing, so they can be
    completely cleared and replaced without React restoring a default value.
  - Numeric conversion happens only when building preview CSS / saving configs.
  - Existing nested multipart FormData backend structure is preserved.
*/

const BASE_URL = "http://localhost:5000";
const UPLOAD_URL = `${BASE_URL}/api/photo/upload-template`;
const TOKEN_KEY = "token";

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
  rotate: 0,
};

const makeEls = () => ({
  name: { ...DEFAULT_TEXT, top: 117, left: 0, size: 35, width: 100, sample: "Aarav" },
  name2: { ...DEFAULT_TEXT, top: 155, left: 0, size: 25, width: 100, sample: "Sharma" },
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
  date: { ...DEFAULT_TEXT, top: 255, left: 0, size: 20, width: 100 },
  time: { ...DEFAULT_TEXT, top: 348, left: 0, size: 30, width: 100, prefix: "AT " },
  address: {
    ...DEFAULT_TEXT,
    top: 335,
    left: 0,
    size: 12,
    width: 100,
    sample: "12 Park Street, Bhopal, Madhya Pradesh",
  },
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

const buildCss = (els) => {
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

  const textCss = (className, element) => {
    const width = clamp(numeric(element.width, 100), 10, 100);
    const rules = [
      "position: absolute;",
      `left: calc(50% - ${width / 2}% + ${numeric(element.left, 0)}px) !important;`,
      "right: auto !important;",
      `width: ${width}% !important;`,
      "margin: 0;",
      "box-sizing: border-box;",
      "text-align: center !important;",
      `font-family: '${element.font}', cursive;`,
      `font-weight: ${numeric(element.weight, 400)};`,
      `color: ${element.color};`,
      `line-height: ${numeric(element.lineHeight, 1.2)};`,
      `opacity: ${numeric(element.opacity, 1)};`,
      "white-space: normal;",
      "overflow-wrap: break-word;",
    ];
    if (element.italic) rules.push("font-style: italic;");
    if (numeric(element.letterSpacing, 0)) {
      rules.push(`letter-spacing: ${numeric(element.letterSpacing, 0)}em;`);
    }
    if (element.shadow) rules.push("text-shadow: 0 1px 4px rgba(0,0,0,.35);");
    rules.push(`transform: rotate(${numeric(element.rotate, 0)}deg);`);
    rules.push("transform-origin: center center;");
    return `.${className} {\n${rules.map((rule) => `  ${rule}`).join("\n")}\n}`;
  };

  if (els.name.on) css.push(textCss("name", els.name));
  if (els.name2.on) css.push(textCss("name2", els.name2));

  if (els.hero.on) {
    const radius =
      els.hero.shape === "circle" ? "50%" : els.hero.shape === "rounded" ? "16px" : "0";

    css.push(`.template-image-wrapper {
  position: absolute;
  left: calc(50% + ${numeric(els.hero.left, 0)}px);
  right: auto;
  margin: 0;
  transform: translateX(-50%) rotate(${numeric(els.hero.rotate, 0)}deg);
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
    const width = clamp(numeric(els.date.width, 100), 10, 100);
    css.push(`.date-row {
  position: absolute;
  left: calc(50% - ${width / 2}% + ${numeric(els.date.left, 0)}px);
  right: auto;
  width: ${width}%;
  margin: 0;
  transform: rotate(${numeric(els.date.rotate, 0)}deg);
  transform-origin: center center;
  display: flex;
  justify-content: center !important;
  align-items: center;
  flex-wrap: wrap;
  gap: clamp(8px, 2.5vw, 10px);
  text-align: center;
}`);
    css.push(`.month, .day {
  font-family: '${els.date.font}', cursive;
  font-weight: ${numeric(els.date.weight, 400)};
  color: ${els.date.color};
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

      <div className="tb-editor-section-title">Position &amp; size</div>
      <div style={styles.grid}>
        <Field label={`${POSITION_FIELDS[elementKey]} (top px)`}>
          <NumberField value={element.top} onChange={(value) => onChange({ top: value })} />
        </Field>
        <Field label={`${LEFT_FIELDS[elementKey]} (left/right px)`}>
          <NumberField value={element.left} onChange={(value) => onChange({ left: value })} />
        </Field>
        <Field label={`${SIZE_FIELDS[elementKey]} (px)`}>
          <NumberField value={element.size} onChange={(value) => onChange({ size: value })} />
        </Field>
        <Field label="Text box width (%)">
          <NumberField value={element.width} onChange={(value) => onChange({ width: value })} />
        </Field>
        <Field label="Font family">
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

export default function TemplateBuilder() {
  const [meta, setMeta] = useState({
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
    cropWidth: "4",
    cropHeight: "3",
    isBgRemove: false,
  });

  const [size, setSize] = useState({ w: 377, h: 416 });
  const [elements, setElements] = useState(makeEls);
  const [selected, setSelected] = useState("name");
  const [backgroundFile, setBackgroundFile] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const [backgroundUrl, setBackgroundUrl] = useState("");
  const [previewWidth, setPreviewWidth] = useState(400);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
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
      if (backgroundUrl) URL.revokeObjectURL(backgroundUrl);
    };
  }, [backgroundUrl]);

  const scale = previewWidth / Math.max(1, numeric(size.w, 377));
  const fontUrls = useMemo(() => FONT_URLS(elements), [elements]);
  const cssCode = useMemo(() => buildCss(elements), [elements]);
  const jsCode = useMemo(() => buildJs(elements), [elements]);
  const previewCss = useMemo(() => {
    const previewElements = Object.fromEntries(
      Object.entries(elements).map(([key, element]) => [
        key,
        { ...element, left: numeric(element.left, 0) * scale },
      ])
    );
    return scopeCss(buildCss(previewElements), ".tb-preview");
  }, [elements, scale]);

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
    const objectUrl = URL.createObjectURL(file);
    setBackgroundUrl(objectUrl);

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
      imgHeight: scale * size.h,
      nameFontSize: scale * numeric(elements.name.size, 35),
      namePosition: scale * numeric(elements.name.top, 0),
      name2FontSize: scale * numeric(elements.name2.size, 25),
      name2Position: scale * numeric(elements.name2.top, 0),
      dateTimeFontSize: scale * numeric(elements.date.size, 20),
      dateTimePosition: scale * numeric(elements.date.top, 0),
      dayFontSize: scale * numeric(elements.time.size, 30),
      dayPosition: scale * numeric(elements.time.top, 0),
      addressFontSize: scale * numeric(elements.address.size, 12),
      addressPosition: scale * numeric(elements.address.top, 0),
      imgCirclePosition: scale * numeric(elements.hero.top, 0),
      imgCircleWidth: scale * numeric(elements.hero.w, 0),
      imgCircleHeight: scale * numeric(elements.hero.h, 0),
      name: applyCase(elements.name.sample, meta.nameCase).slice(0, Number(meta.nameLimit) || 99),
      name2: applyCase(elements.name2.sample, meta.name2Case).slice(0, Number(meta.name2Limit) || 99),
      address: applyCase(elements.address.sample, meta.addressCase).slice(0, Number(meta.addressLimit) || 99),
      time: "07:30 PM",
      day: "12",
      month: applyCase("June", meta.monthCase),
      year: "2026",
      image: PLACEHOLDER_IMG,
    };

    return fillTemplate(jsCode, data);
  }, [jsCode, scale, size, elements, meta]);

  const startDrag = (event, key, mode = "move") => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setSelected(key);

    dragRef.current = {
      key,
      mode,
      startX: event.clientX,
      startY: event.clientY,
      startLeft: numeric(elements[key].left, 0),
      startTop: numeric(elements[key].top, 0),
      startWidth: numeric(elements[key].width, 100),
      startW: numeric(elements[key].w, 0),
      startH: numeric(elements[key].h, 0),
    };
  };

  const moveDrag = (event) => {
    const drag = dragRef.current;
    if (!drag) return;
    const deltaX = (event.clientX - drag.startX) / scale;
    const deltaY = (event.clientY - drag.startY) / scale;

    if (drag.mode === "resize-left" || drag.mode === "resize-right") {
      const direction = drag.mode === "resize-right" ? 1 : -1;
      const horizontalDelta = deltaX * direction;

      if (drag.key === "hero") {
        const nextW = Math.max(10, drag.startW + horizontalDelta);
        const widthChange = nextW - drag.startW;
        updateElement("hero", {
          w: Math.round(nextW),
          h: elements.hero.shape === "circle" ? Math.round(nextW) : drag.startH,
          left: round1(drag.startLeft + (direction * widthChange) / 2),
        });
      } else {
        const nextWidth = clamp(
          drag.startWidth + (horizontalDelta / Math.max(1, size.w)) * 100,
          10,
          100
        );
        const actualWidthChangePx = ((nextWidth - drag.startWidth) / 100) * size.w;
        updateElement(drag.key, {
          width: round1(nextWidth),
          left: round1(drag.startLeft + (direction * actualWidthChangePx) / 2),
        });
      }
      return;
    }

    updateElement(drag.key, {
      left: Math.round(drag.startLeft + deltaX),
      top: Math.max(0, Math.round(drag.startTop + deltaY)),
    });
  };

  const stopDrag = () => {
    dragRef.current = null;
  };

  const configs = useMemo(
    () => ({
      fontUrls: [JSON.stringify(fontUrls)],
      cssCode,
      jsCode,
      bgImageName: backgroundFile?.name || "",
      charLimits: {
        name: Number(meta.nameLimit) || 21,
        name2: Number(meta.name2Limit) || 21,
        address: Number(meta.addressLimit) || 70,
      },
      dateFormatCase: Number(meta.dateFormatCase) || 1,
      templateinfo: {
        templateWidth: numeric(size.w, 377),
        templateHeight: numeric(size.h, 416),

        templateNameSize: numeric(elements.name.size, 35),
        templateNameWidth: numeric(elements.name.width, 100),
        templateNamePosition: numeric(elements.name.top, 0),
        templateNameLeft: numeric(elements.name.left, 0),
        templateNameRotate: numeric(elements.name.rotate, 0),

        templateName2Size: numeric(elements.name2.size, 25),
        templateName2Width: numeric(elements.name2.width, 100),
        templateName2Position: numeric(elements.name2.top, 0),
        templateName2Left: numeric(elements.name2.left, 0),
        templateName2Rotate: numeric(elements.name2.rotate, 0),

        templateDateTimeSize: numeric(elements.date.size, 20),
        templateDateTimeWidth: numeric(elements.date.width, 100),
        templateDateTimePosition: numeric(elements.date.top, 0),
        templateDateTimeLeft: numeric(elements.date.left, 0),
        templateDateTimeRotate: numeric(elements.date.rotate, 0),

        templateAddressSize: numeric(elements.address.size, 12),
        templateAddressWidth: numeric(elements.address.width, 100),
        templateAddressPosition: numeric(elements.address.top, 0),
        templateAddressLeft: numeric(elements.address.left, 0),
        templateAddressRotate: numeric(elements.address.rotate, 0),

        templatedayfontSize: numeric(elements.time.size, 30),
        templatedayWidth: numeric(elements.time.width, 100),
        templatedayposition: numeric(elements.time.top, 0),
        templatedayLeft: numeric(elements.time.left, 0),
        templatedayRotate: numeric(elements.time.rotate, 0),

        templateCircleHeight: numeric(elements.hero.h, 120),
        templateCirclePosition: numeric(elements.hero.top, 0),
        templateCircleWidth: numeric(elements.hero.w, 120),
        templateCircleLeft: numeric(elements.hero.left, 0),
        templateCircleRotate: numeric(elements.hero.rotate, 0),
      },
      addressCase: meta.addressCase,
      monthCase: meta.monthCase,
      nameCase: meta.nameCase,
      name2Case: meta.name2Case,
      borderColor: elements.hero.borderColor,
      heroImageConfig: {
        cropRatio: {
          width: Number(meta.cropWidth) || 4,
          height: Number(meta.cropHeight) || 3,
        },
        cropSize: {
          height: numeric(elements.hero.h, 120),
          width: numeric(elements.hero.w, 120),
        },
      },
      templateId: "",
      newConfigs: "{}",
      ...(meta.isBgRemove ? { isBgRemove: "true" } : {}),
    }),
    [fontUrls, cssCode, jsCode, backgroundFile, meta, size, elements]
  );

  const handleSave = async () => {
    if (!meta.category.trim()) {
      setMessage("Category zaroori hai.");
      return;
    }
    if (!backgroundFile) {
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

      const imageToPreview = previewFile || backgroundFile;
      const safeName =
        meta.templateName.trim().replace(/[^\w-]/g, "") ||
        `${meta.category.trim().toLowerCase().replace(/\s+/g, "-")}-${Date.now()}`;
      const extension = imageToPreview.name.match(/\.[a-z0-9]+$/i)?.[0] || ".webp";

      formData.append("previewImage", imageToPreview, `${safeName}${extension}`);
      formData.append("bgImage", backgroundFile, backgroundFile.name);

      const response = await fetch(UPLOAD_URL, {
        method: "POST",
        headers: { Authorization: getToken() },
        body: formData,
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || `Server error (${response.status})`);

      setMessage("Template save ho gaya ✅");
      console.log("Saved template response:", result);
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
      </div>

      <div className="tb-layout" style={styles.layout}>
        <div>
          <section className="tb-panel" style={styles.panel}>
            <b>1. Template files and details</b>
            <div className="tb-form-stack">
              <Field label="Background image (SVG / PNG / JPG)">
                <input className="tb-field-input" type="file" accept="image/*" onChange={handleBackground} />
              </Field>
              <Field label="Preview image (optional)">
                <input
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

            {selected === "hero" ? (
              <PhotoEditor
                element={selectedElement}
                onChange={(patch) => updateElement("hero", patch)}
                onReset={() => updateElement("hero", makeEls().hero)}
              />
            ) : (
              <TextEditor
                elementKey={selected}
                element={selectedElement}
                onChange={(patch) => updateElement(selected, patch)}
                onReset={() => updateElement(selected, makeEls()[selected])}
              />
            )}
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
              <Field label="Photo crop ratio width">
                <input className="tb-field-input" type="text" inputMode="numeric" value={meta.cropWidth} onChange={(event) => updateMeta("cropWidth", event.target.value)} />
              </Field>
              <Field label="Photo crop ratio height">
                <input className="tb-field-input" type="text" inputMode="numeric" value={meta.cropHeight} onChange={(event) => updateMeta("cropHeight", event.target.value)} />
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
            <button type="button" className="tb-save-button" onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : "Save template"}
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
            Live preview — kisi element ko up/down aur left/right drag karo. Rotation aur exact left/right values editor se set karo.
          </div>

          <div
            ref={stageRef}
            className="tb-preview"
            style={{
              position: "relative",
              width: previewWidth,
              height: numeric(size.h, 416) * scale,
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
              const element = elements[key];
              if (!element.on) return null;

              let width;
              let height;
              if (key === "hero") {
                width = numeric(element.w, 120) * scale;
                height = numeric(element.h, 120) * scale;
              } else {
                width = previewWidth * (numeric(element.width, 100) / 100);
                height = Math.max(24, numeric(element.size, 12) * numeric(element.lineHeight, 1.2) * scale + 8);
              }

              const baseLeft = (previewWidth - width) / 2;
              const left = baseLeft + numeric(element.left, 0) * scale;
              const top = numeric(element.top, 0) * scale;
              const active = selected === key;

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
                      {LABELS[key]} · Top: {numeric(element.top, 0)}px · Left: {numeric(element.left, 0)}px · Rotate: {numeric(element.rotate, 0)}°
                    </span>
                  )}
                  {active && ["left", "right"].map((side) => (
                    <div
                      key={side}
                      title={`Drag ${side} edge to resize`}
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
                </div>
              );
            })}
          </div>

          <div className="tb-preview-size">
            Current template size: {numeric(size.w, 0)} × {numeric(size.h, 0)}px
          </div>
        </aside>
      </div>
    </div>
  );
}
