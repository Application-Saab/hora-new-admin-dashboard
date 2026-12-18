"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { BASE_URL, TEMPLATE_ASSESTS_URL_BASE } from "@/utils/apiconstant";

const LIST_URL = `${BASE_URL}/api/photo/templates`;
const TOKEN_KEY = "token";

const getToken = () => {
  try {
    return typeof window === "undefined" ? "" : window.localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
};

// Accepts [..] or { templates: [..] } or { data: [..] } or { data: { templates: [..] } }
const toList = (json) => {
  if (Array.isArray(json)) return json;
  const candidate = json?.templates || json?.data?.templates || json?.data || [];
  return Array.isArray(candidate) ? candidate : [];
};

const getId = (t) => t?._id || t?.id || t?.templateId || "";

const getCategory = (t) =>
  typeof t?.category === "string"
    ? t.category
    : t?.category?.name || t?.categoryName || "Other";

const resolveImage = (value) => {
  if (!value || typeof value !== "string") return "";
  return /^(https?:|data:|blob:)/.test(value) ? value : `${TEMPLATE_ASSESTS_URL_BASE}/${value}`;
};

const getImage = (t) =>
  resolveImage(
    t?.webpUrl ||
      t?.previewImageUrl ||
      t?.previewUrl ||
      t?.previewImage ||
      t?.preview ||
      t?.backgroundUrl ||
      t?.configs?.bgImageName
  );

// bg file names are saved as "<timestamp>-name.png": hide the timestamp part
const getName = (t) => {
  const raw =
    t?.templateName ||
    t?.name ||
    t?.fileName ||
    t?.configs?.templateName ||
    t?.configs?.bgImageName ||
    "";

  const clean = String(raw).replace(/^\d{10,}-/, "");

  return clean || `Template ${String(getId(t)).slice(-6)}`;
};

const isVideoUrl = (url) => /\.(mp4|webm|mov)(\?|$)/i.test(url);

const styles = {
  page: {
    padding: "24px clamp(12px, 2.2vw, 32px)",
    maxWidth: 1400,
    margin: "0 auto",
    fontFamily: "Inter, Arial, sans-serif",
    color: "#20243a",
    background: "#f5f6fb",
    minHeight: "100vh",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
    marginBottom: 18,
  },
  title: { margin: 0, fontSize: 26, fontWeight: 800 },
  sub: { margin: "4px 0 0", color: "#626982", fontSize: 14 },
  toolbar: { display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 18 },
  input: {
    padding: "10px 14px",
    border: "1px solid #e0e3ed",
    borderRadius: 10,
    fontSize: 14,
    minWidth: 220,
    background: "#fff",
  },
  chip: (active) => ({
    padding: "8px 14px",
    borderRadius: 999,
    border: `1px solid ${active ? "#2563eb" : "#e0e3ed"}`,
    background: active ? "#2563eb" : "#fff",
    color: active ? "#fff" : "#454b63",
    fontSize: 13,
    fontWeight: 700,
    cursor: "pointer",
  }),
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
    gap: 18,
  },
  card: {
    background: "#fff",
    border: "1px solid #e6e8f0",
    borderRadius: 16,
    overflow: "hidden",
    boxShadow: "0 8px 24px rgba(31, 41, 72, .045)",
    display: "flex",
    flexDirection: "column",
  },
  thumb: {
    width: "100%",
    aspectRatio: "377 / 416",
    objectFit: "cover",
    display: "block",
    background: "#e4e7ec",
  },
  body: { padding: 14, display: "grid", gap: 10 },
  name: {
    fontSize: 14,
    fontWeight: 700,
    margin: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  badge: {
    display: "inline-block",
    padding: "3px 10px",
    borderRadius: 999,
    background: "#eef2ff",
    color: "#3730a3",
    fontSize: 12,
    fontWeight: 700,
    justifySelf: "start",
  },
  primary: {
    padding: "10px 16px",
    border: "none",
    borderRadius: 10,
    background: "#2563eb",
    color: "#fff",
    fontSize: 14,
    fontWeight: 700,
    cursor: "pointer",
  },
  secondary: {
    padding: "10px 16px",
    border: "1px solid #e0e3ed",
    borderRadius: 10,
    background: "#fff",
    color: "#454b63",
    fontSize: 14,
    fontWeight: 700,
    cursor: "pointer",
  },
  state: { padding: 40, textAlign: "center", color: "#626982" },
};

export default function TemplateList() {
  const router = useRouter();
  const pathname = usePathname() || "";
  const builderRoute = `${pathname.replace(/\/+$/, "")}/template-builder`;
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(LIST_URL, { headers: { Authorization: getToken() } });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || `Server error (${res.status})`);
      setTemplates(toList(json));
    } catch (err) {
      setError(err.message || "Templates load nahi hue");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const categories = useMemo(
    () => ["All", ...new Set(templates.map(getCategory))],
    [templates]
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return templates.filter((t) => {
      if (category !== "All" && getCategory(t) !== category) return false;
      if (!q) return true;
      return `${getName(t)} ${getCategory(t)}`.toLowerCase().includes(q);
    });
  }, [templates, category, query]);

  const openEditor = (id) => router.push(`${builderRoute}?edit=${encodeURIComponent(id)}`);

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h2 style={styles.title}>Templates</h2>
          <p style={styles.sub}>
            {loading ? "Loading..." : `${visible.length} of ${templates.length} templates`}
          </p>
        </div>
        <button type="button" style={styles.primary} onClick={() => router.push(builderRoute)}>
          + New template
        </button>
      </div>

      <div style={styles.toolbar}>
        <input
          style={styles.input}
          placeholder="Search template..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {categories.map((name) => (
          <button
            key={name}
            type="button"
            style={styles.chip(category === name)}
            onClick={() => setCategory(name)}
          >
            {name}
          </button>
        ))}
      </div>

      {loading && <div style={styles.state}>Templates load ho rahe hain...</div>}

      {!loading && error && (
        <div style={styles.state}>
          <p>{error}</p>
          <button type="button" style={styles.secondary} onClick={load}>
            Retry
          </button>
        </div>
      )}

      {!loading && !error && visible.length === 0 && (
        <div style={styles.state}>Koi template nahi mila.</div>
      )}

      {!loading && !error && visible.length > 0 && (
        <div style={styles.grid}>
          {visible.map((template) => {
            const id = getId(template);
            const image = getImage(template);
            return (
              <div key={id || getName(template)} style={styles.card}>
                {image && isVideoUrl(image) ? (
                  <video src={image} style={styles.thumb} muted loop playsInline preload="metadata" />
                ) : image ? (
                  <img src={image} alt={getName(template)} style={styles.thumb} loading="lazy" />
                ) : (
                  <div style={styles.thumb} />
                )}
                <div style={styles.body}>
                  <p style={styles.name} title={getName(template)}>
                    {getName(template)}
                  </p>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <span style={styles.badge}>{getCategory(template)}</span>
                    {template.isDisabled && (
                      <span style={{ ...styles.badge, background: "#fee2e2", color: "#991b1b" }}>Disabled</span>
                    )}
                  </div>
                  <button
                    type="button"
                    style={styles.primary}
                    disabled={!id}
                    onClick={() => openEditor(id)}
                  >
                    Edit
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}