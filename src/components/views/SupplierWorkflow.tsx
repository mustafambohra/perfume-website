import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { 
  Search, Upload, Download, RefreshCw, Cloud, Database, 
  ExternalLink, Check, Copy, AlertTriangle, X, ChevronDown, 
  ChevronRight, ChevronLeft, ArrowUpDown, Filter, Sparkles, FileText, Layers, Tag,
  ShoppingBag, CheckCircle2, ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { productService } from '../../services/productService';
import { Product } from '../../types';

export interface SupplierRow {
  sup: string;
  brand: string;
  name: string;
  org: string;
  cn: string;
  old: string;
  nw: string;
  aed: number;
  url?: string;
  _b?: string;
  _w?: string[];
  _c?: string[];
  _v?: string;
  _k?: string;
  _cb?: string;
  _g?: string;
  _ga?: string;
  _t?: string;
  _mb?: string;
  _pid?: string;
  _why?: string;
  _un?: boolean;
  _k2?: string;
}

interface MasterPerfume {
  id: string;
  title: string;
  brand: string;
  toks: string[];
  bt: string[];
}

const DEFAULT_SAMPLE: SupplierRow[] = [
  { sup: "LZ3", brand: "JEAN PAUL GAULTIER", name: "LE BEAU NARCISE", org: "LZ", cn: "ADAMS DAFFODIL", old: "-", nw: "120536-1", aed: 1360 },
  { sup: "LZ2", brand: "CHRISTIAN DIOR PARIS", name: "DIOR PARADISE", org: "LZ", cn: "ALMOND CORCHARD", old: "-", nw: "350399-1", aed: 950 }
];

const STORAGE_KEY = "perfumeSupplierData_v1";
const NOISE_KEY = "perfumeNoise_v2";
const SYN_KEY = "perfumeSyn_v5";
const VAR_KEY = "perfumeVar_v1";
const MASTER_KEY = "perfumeMaster_v1";
const NF_KEY = "perfumeNF_v1";
const ALIAS_KEY = "perfumeAlias_v1";
const QC_KEY = "perfumeQC_v2";
const SYNC_CODE_KEY = "perfumeSyncCode_v1";
const FB_CFG_KEY = "perfumeFBCfg_v1";
const LAST_SYNC_KEY = "perfumeLastSync_v1";

const DEFAULT_NOISE = "TOP SUPER MEDIUM LUZI FR TR SP AL EL A GRADE PREMIUM HIGH";
const DEFAULT_SYNTXT = "MISK=MUSK MUSC=MUSK OUDH=OUD OOD=OUD COLONGE=COLOGNE COLOGN=COLOGNE WOMEN=HER WOMAN=HER LADIES=HER MAN=MEN MALE=MEN PARFUME=PARFUM";
const DEFAULT_VARS = "ABSOLU FOR HER WOMAN COLOGNE MEN ANNIVERSARY 10TH";
const DEFAULT_QC = "T=TOP, N=SUPER, A=A GRADE, B=PREMIUM";

const GENERIC_BRAND_WORDS: Record<string, number> = {
  PARIS: 1, PARFUMS: 1, PARFUM: 1, LONDON: 1, MAISON: 1, HOUSE: 1, THE: 1, AND: 1,
  NEW: 1, YORK: 1, FRAGRANCES: 1, FRAGRANCE: 1, PERFUMES: 1, PERFUME: 1, COLLECTION: 1, BEAUTY: 1
};

const TQ2: [string, RegExp][] = [
  ["TOP", /\bTOP\b|\bHIGH\b/],
  ["SUPER", /SUPER/],
  ["A GRADE", /\bA\s*GRADE\b|\bGRADE\s*A\b/],
  ["PREMIUM", /PREMIUM|\bB\s*GRADE\b|\bGRADE\s*B\b/],
  ["UNCLASSIFIED", /.*/]
];

const GENDER_LABELS = ["", "Men", "Women", "Unisex"];

// Helpers for Levenshtein distance & string similarity
function lev(a: string, b: string): number {
  const m = a.length, n = b.length;
  const p: number[] = [];
  for (let j = 0; j <= n; j++) p[j] = j;
  for (let i = 1; i <= m; i++) {
    const c = [i];
    for (let j = 1; j <= n; j++) {
      c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    for (let j = 0; j <= n; j++) p[j] = c[j];
  }
  return p[n];
}

function dl(a: string, b: string): number {
  const m = a.length, n = b.length;
  const d: number[][] = [];
  for (let i = 0; i <= m; i++) d[i] = [i];
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[m][n];
}

function tol(l: number): number {
  return l <= 4 ? 0 : l <= 8 ? 1 : l <= 14 ? 2 : 3;
}

function simS(a: string, b: string): boolean {
  const x = a.replace(/ /g, ""), y = b.replace(/ /g, "");
  if (x === y) return true;
  const l = Math.max(x.length, y.length);
  if (l < 5) return false;
  const t = tol(l);
  return Math.abs(x.length - y.length) <= t && dl(x, y) <= t;
}

function simTok(a: string, b: string): boolean {
  if (a === b) return true;
  const l = Math.max(a.length, b.length);
  if (l < 5) return false;
  const t = l >= 9 ? 2 : 1;
  return Math.abs(a.length - b.length) <= t && dl(a, b) <= t;
}

function matchToks(a: string[], b: string[]): boolean {
  const used: Record<number, boolean> = {};
  return a.every(w => {
    for (let j = 0; j < b.length; j++) {
      if (!used[j] && simTok(w, b[j])) {
        used[j] = true;
        return true;
      }
    }
    return false;
  });
}

function cd(s: string): string {
  return String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function initials(b: string): string {
  const t = b.split(" ").filter(Boolean);
  return t.length > 1 ? t.map(w => w[0]).join("") : "";
}

function sig(b: string): string[] {
  return b.split(" ").filter(w => w.length >= 4 && !GENERIC_BRAND_WORDS[w]);
}

function sameBrand(b: string, c: string): boolean {
  if (simS(b, c)) return true;
  const sb = sig(b), sc = sig(c);
  if (sb.length && sc.length) {
    const s = sb.length <= sc.length ? sb : sc;
    const l = sb.length <= sc.length ? sc : sb;
    if (s.every(w => l.some(z => simTok(w, z)))) return true;
  }
  const cb = b.replace(/ /g, ""), cc = c.replace(/ /g, "");
  if (cb.length >= 2 && cb.length <= 4 && initials(c) === cb) return true;
  if (cc.length >= 2 && cc.length <= 4 && initials(b) === cc) return true;
  return false;
}

function isPerfumeUrl(url: string): boolean {
  return /(?:fragrantica\.[a-z.]+\/perfume\/|parfumo\.[a-z.]+\/(?:Perfumes|Parfums)\/)/i.test(url);
}

function parseU(l: string): { brand: string; name: string; id: string } | null {
  const line = String(l || "").trim();
  if (!line) return null;

  // Handles "Name | URL" or "Name \t URL"
  const p = line.split(/[|\t]/);
  if (p.length >= 2 && p[1].trim()) {
    if (isPerfumeUrl(p[1])) {
      return parseU(p[1]);
    }
    return {
      brand: p[0].trim(),
      name: p[1].trim(),
      id: cleanStr(p[0] + " " + p[1], {})
    };
  }

  // Fragrantica URL:
  // - https://www.fragrantica.com/perfume/Creed/Aventus-9828.html
  // - https://www.fragrantica.com/perfume/Creed/Aventus-9828.html?something=1#reviews
  // - https://www.fragrantica.com/perfume/Creed/Aventus-9828/
  // - https://www.fragrantica.com/perfume/Creed/Aventus-9828
  // - https://fragrantica.com/perfume/Tom-Ford/Tobacco-Vanille-1825.html
  if (/fragrantica\./i.test(line) || /perfume\//i.test(line)) {
    const m = line.match(/(?:fragrantica\.[a-z.]+\/perfume\/|^https?:\/\/[^/]+\/perfume\/|perfume\/)([^/?#]+)\/([^/?#]+?)(?:-(\d+))?(?:\.html)?(?:\/)?(?:[?#]|$)/i);
    if (m) {
      let b = m[1], n = m[2], rawId = m[3] || "";
      try { b = decodeURIComponent(b); } catch (e) { /* ignore */ }
      try { n = decodeURIComponent(n); } catch (e) { /* ignore */ }

      // If m[3] didn't capture an ID, inspect whether n ends with -digits
      if (!rawId) {
        const idMatch = n.match(/-(\d+)$/);
        if (idMatch) {
          rawId = idMatch[1];
          n = n.replace(/-\d+$/, "");
        }
      }

      return {
        brand: b.replace(/[-_]+/g, " ").trim(),
        name: n.replace(/[-_]+/g, " ").trim(),
        id: rawId || cleanStr(b + " " + n, {})
      };
    }
  }

  // Parfumo URL:
  // - https://www.parfumo.com/Perfumes/Creed/Aventus
  // - https://www.parfumo.net/Perfumes/Xerjoff/Naxos
  // - https://www.parfumo.com/Perfumes/Maison_Francis_Kurkdjian/Baccarat_Rouge_540_Eau_de_Parfum
  // - https://www.parfumo.de/Parfums/Creed/Aventus
  if (/parfumo\./i.test(line) || /(?:Perfumes|Parfums)\//i.test(line)) {
    const m = line.match(/(?:parfumo\.[a-z.]+\/(?:Perfumes|Parfums)\/|^https?:\/\/[^/]+\/(?:Perfumes|Parfums)\/|(?:Perfumes|Parfums)\/)([^/?#]+)\/([^/?#]+?)(?:\/)?(?:[?#]|$)/i);
    if (m) {
      let b = m[1], n = m[2];
      try { b = decodeURIComponent(b); } catch (e) { /* ignore */ }
      try { n = decodeURIComponent(n); } catch (e) { /* ignore */ }

      return {
        brand: b.replace(/[-_]+/g, " ").trim(),
        name: n.replace(/[-_]+/g, " ").trim(),
        id: "p_" + cleanStr(b + " " + n, {}).replace(/[^A-Z0-9]+/g, "_")
      };
    }
  }

  return null;
}

function hasB(tArr: string[], w: string): boolean {
  if (tArr.indexOf(w) >= 0) return true;
  if (tArr.some(t => t.length >= 3 && t.length < w.length && w.indexOf(t) === 0)) return true;
  return w.length >= 4 && tArr.some(t => Math.abs(t.length - w.length) <= 1 && lev(t, w) <= 1);
}

function hasTok(tArr: string[], w: string): boolean {
  if (tArr.indexOf(w) >= 0) return true;
  return w.length >= 6 && tArr.some(t => Math.abs(t.length - w.length) <= 1 && lev(t, w) <= 1);
}

function cleanBaseStr(s: string): string {
  return String(s || "")
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\bEAU\s+DE\s+PARFUME?\b/g, "EDP")
    .replace(/\bEAU\s+DE\s+TOILETT?E?\b/g, "EDT")
    .replace(/\bEAU\s+DE\s+COLOGNE?\b/g, "EDC")
    .replace(/[^A-Z0-9 ]/g, " ")
    .replace(/(\d)([A-Z])/g, "$1 $2")
    .replace(/([A-Z])(\d)/g, "$1 $2")
    .replace(/([A-Z])\1+/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanStr(s: string, synMap: Record<string, string>): string {
  return cleanBaseStr(s)
    .split(" ")
    .map(w => synMap[w] || w)
    .join(" ");
}

function nameTxt(r: SupplierRow, synMap: Record<string, string>): string {
  const b = r.brand && cleanStr(r.name, synMap).indexOf(cleanStr(r.brand, synMap)) < 0 ? r.brand + " - " : "";
  return b + r.name;
}

function cleanT(rows: SupplierRow[], noise: string, synMap: Record<string, string>): string {
  const nz: Record<string, number> = {};
  const og: Record<string, number> = {};
  let best = "";
  let bl = 1e9;
  cleanStr(noise + " EDP EDT EDC", synMap).split(" ").forEach(w => { if (w) nz[w] = 1; });
  rows.forEach(r => {
    const c = cleanStr(r.org, synMap);
    if (c) og[c] = 1;
  });
  rows.forEach(r => {
    const bw: Record<string, number> = {};
    cleanStr(r.brand, synMap).split(" ").forEach(w => { bw[w] = 1; });
    const t = String(r.name)
      .replace(/[()]/g, " ")
      .split(/[\s\-\u2013/]+/)
      .filter(w => {
        const c = cleanStr(w, synMap);
        return c && !nz[c] && !bw[c] && (c.length > 1 || /^\d+$/.test(c)) && !og[c];
      });
    const s = t.join(" ");
    if (s && s.length < bl) {
      bl = s.length;
      best = s;
    }
  });
  return best || String(rows[0]?.name || "");
}

function normCol(h: string): string {
  return String(h || "").toLowerCase().replace(/[^a-z]/g, "");
}

function mapImportRows(rows: any[]): SupplierRow[] {
  const m: Record<string, string> = {
    suppcode: "sup",
    supcode: "sup",
    slno: "sup",
    sl: "sup",
    serialno: "sup",
    brand: "brand",
    name: "name",
    perfumename: "name",
    productname: "name",
    title: "name",
    org: "org",
    cn: "cn",
    codename: "cn",
    oldcode: "old",
    old: "old",
    newcode: "nw",
    new: "nw",
    nw: "nw",
    aed: "aed",
    cpaed: "aed",
    price: "aed",
    cost: "aed",
    costprice: "aed",
    url: "url",
    link: "url"
  };
  return rows.map((r: any) => {
    const o: any = { sup: "", brand: "", name: "", org: "", cn: "", old: "", nw: "", aed: 0, url: "" };
    for (const k in r) {
      const f = m[normCol(k)];
      if (f) o[f] = r[k];
    }
    o.aed = parseFloat(String(o.aed).replace(/[^0-9.]/g, "")) || 0;
    ["sup", "brand", "name", "org", "cn", "old", "nw", "url"].forEach(x => {
      o[x] = String(o[x] || "").trim();
    });
    return o as SupplierRow;
  }).filter((o: SupplierRow) => Boolean(o.name || o.brand || o.cn));
}

function extractUrlsFromSheet(ws: any): { label: string; url: string }[] {
  const json: any[] = XLSX.utils.sheet_to_json(ws, { defval: "" });
  const results: { label: string; url: string }[] = [];
  for (const row of json) {
    let foundUrl = "";
    let candidateLabel = "";
    for (const [k, v] of Object.entries(row)) {
      const valStr = String(v || "").trim();
      if (isPerfumeUrl(valStr)) {
        foundUrl = valStr;
      } else if (valStr && !candidateLabel && !/^(sl|no|id|#|code|num)/i.test(k)) {
        candidateLabel = valStr;
      }
    }
    if (foundUrl) {
      results.push({ label: candidateLabel, url: foundUrl });
    }
  }
  return results;
}

function matchUrlListToRows(urlEntries: { label: string; url: string }[], rows: SupplierRow[]) {
  const newAliases: Record<string, string> = {};
  const newMasterLines: string[] = [];
  let matchedCount = 0;

  urlEntries.forEach(entry => {
    const parsed = parseU(entry.url);
    if (!parsed) return;

    const queryStr = `${entry.label || ""} ${parsed.brand} ${parsed.name}`;
    const queryTokens = cleanStr(queryStr, {}).split(" ").filter(w => w.length >= 2);
    const parsedBrandClean = cleanStr(parsed.brand, {});

    let bestRow: SupplierRow | null = null;
    let bestScore = 0;

    for (const r of rows) {
      const rowNameClean = cleanStr(r.name, {});
      const rowBrandClean = cleanStr(r.brand, {});
      const rowFullClean = `${rowBrandClean} ${rowNameClean}`;
      const rowTokens = rowFullClean.split(" ").filter(w => w.length >= 2);

      let score = 0;
      let matchedWordCount = 0;

      for (const tok of queryTokens) {
        if (rowTokens.includes(tok)) {
          matchedWordCount++;
          score += tok.length >= 5 ? 4 : (tok.length >= 3 ? 2 : 1);
        }
      }

      // Strong bonus if brand matches
      if (rowBrandClean && parsedBrandClean && (rowBrandClean.includes(parsedBrandClean) || parsedBrandClean.includes(rowBrandClean))) {
        score += 6;
      }

      // Exact name match bonus
      if (cleanStr(parsed.name, {}) === rowNameClean) {
        score += 10;
      }

      if (score > bestScore && matchedWordCount >= 1) {
        bestScore = score;
        bestRow = r;
      }
    }

    if (bestRow && bestScore >= 4) {
      const k = cleanStr(`${bestRow.brand} ${bestRow.name}`, {});
      newAliases[k] = entry.url;
      const rowNameKey = cleanStr(bestRow.name, {});
      if (rowNameKey && rowNameKey.length >= 4) {
        newAliases[rowNameKey] = entry.url;
      }
      newMasterLines.push(`${bestRow.brand ? bestRow.brand + " - " : ""}${bestRow.name} | ${entry.url}`);
      matchedCount++;
    } else {
      newMasterLines.push(entry.url);
    }
  });

  return { newAliases, newMasterLines, matchedCount };
}

function dedupeRows(rows: SupplierRow[]): SupplierRow[] {
  const seen: Record<string, boolean> = {};
  const out: SupplierRow[] = [];
  rows.forEach(r => {
    if (String(r.name).trim().toUpperCase() === "NAME" && String(r.brand).trim().toUpperCase() === "BRAND") return;
    const k = [r.sup, r.brand, r.name, r.org, r.cn, r.old, r.nw, r.aed, r.url]
      .map(v => String(v || "").trim().toUpperCase().replace(/\s+/g, " "))
      .join("|");
    if (seen[k]) return;
    seen[k] = true;
    out.push(r);
  });
  return out;
}

export function SupplierWorkflow() {
  // Persistence states
  const [data, setData] = useState<SupplierRow[]>([]);
  const [noise, setNoise] = useState<string>(() => localStorage.getItem(NOISE_KEY) ?? DEFAULT_NOISE);
  const [synTxt, setSynTxt] = useState<string>(() => localStorage.getItem(SYN_KEY) ?? DEFAULT_SYNTXT);
  const [varsTxt, setVarsTxt] = useState<string>(() => localStorage.getItem(VAR_KEY) ?? DEFAULT_VARS);
  const [qcTxt, setQcTxt] = useState<string>(() => localStorage.getItem(QC_KEY) ?? DEFAULT_QC);
  const [masterTxt, setMasterTxt] = useState<string>(() => localStorage.getItem(MASTER_KEY) ?? "");
  const [nfMap, setNfMap] = useState<Record<string, number>>(() => {
    try { return JSON.parse(localStorage.getItem(NF_KEY) || "{}"); } catch { return {}; }
  });
  const [aliasMap, setAliasMap] = useState<Record<string, string>>(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(ALIAS_KEY) || "{}");
      // Sanitize: if a runaway bug mapped thousands of entries or empty keys, clean it up
      const keys = Object.keys(raw);
      if (keys.length > 3000) {
        console.warn("Detected corrupted/runaway alias map. Resetting alias map to prevent cross-contamination.");
        localStorage.removeItem(ALIAS_KEY);
        return {};
      }
      const sanitized: Record<string, string> = {};
      for (const [k, v] of Object.entries(raw)) {
        if (k && k.trim().length >= 2 && typeof v === 'string' && isPerfumeUrl(v)) {
          sanitized[k.trim()] = v.trim();
        }
      }
      return sanitized;
    } catch {
      return {};
    }
  });
  const [metaMap, setMetaMap] = useState<Record<string, number>>({});

  // Sync / Cloud
  const [syncCode, setSyncCode] = useState<string>(() => localStorage.getItem(SYNC_CODE_KEY) || "");
  const [fbConfig, setFbConfig] = useState<string>(() => localStorage.getItem(FB_CFG_KEY) || "");
  const [syncStatus, setSyncStatus] = useState<string>("");
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Filters & Views
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selectedSupplier, setSelectedSupplier] = useState("");
  const [selectedOrg, setSelectedOrg] = useState("");
  const [sortOption, setSortOption] = useState<"az" | "rel" | "yn" | "yo" | "lo" | "hi">("az");
  const [viewMode, setViewMode] = useState<"g" | "f">("g"); // grouped vs flat
  const [nameMode, setNameMode] = useState<"l" | "s">("l"); // link vs supplier name
  const [genderFilter, setGenderFilter] = useState("");
  const [yearFrom, setYearFrom] = useState("");
  const [yearTo, setYearTo] = useState("");
  const [unmatchedOnly, setUnmatchedOnly] = useState(false);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  // Debounce query to prevent heavy calculations on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  // Reset page when any filter/query changes
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedQuery, selectedSupplier, selectedOrg, sortOption, viewMode, genderFilter, yearFrom, yearTo, unmatchedOnly, pageSize]);

  // UI state
  const [showConfig, setShowConfig] = useState(false);
  const [pastedList, setPastedList] = useState("");
  const [aiResponseText, setAiResponseText] = useState("");
  const [copiedNotification, setCopiedNotification] = useState<string | null>(null);
  const [isPushingProducts, setIsPushingProducts] = useState(false);
  const [pushResult, setPushResult] = useState<{ count: number; message: string } | null>(null);

  // Parse dictionary configs
  const synMap = useMemo(() => {
    const res: Record<string, string> = {};
    synTxt.split(/[\s,]+/).forEach(p => {
      const a = p.split("=");
      if (a.length === 2) {
        const k = cleanBaseStr(a[0]);
        const v = cleanBaseStr(a[1]);
        if (k && v) res[k] = v;
      }
    });
    return res;
  }, [synTxt]);

  const qcMap = useMemo(() => {
    const res: Record<string, string> = {};
    qcTxt.split(",").forEach(p => {
      const a = p.split("=");
      if (a.length === 2) {
        const k = a[0].trim().toUpperCase();
        const v = a[1].trim().toUpperCase();
        if (k && v) res[k] = v;
      }
    });
    return res;
  }, [qcTxt]);

  // Load initial dataset from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setData(parsed);
          return;
        }
      }
    } catch (e) {
      console.warn("Could not load stored perfume supplier data:", e);
    }
    setData(DEFAULT_SAMPLE);
  }, []);

  // IndexedDB loading for Kaggle / Meta
  useEffect(() => {
    const loadIDB = async () => {
      try {
        const request = window.indexedDB.open("supplierSearch", 1);
        request.onupgradeneeded = () => {
          request.result.createObjectStore("kv");
        };
        request.onsuccess = () => {
          const db = request.result;
          try {
            const tx = db.transaction("kv", "readonly");
            const store = tx.objectStore("kv");
            const getReq = store.get("meta");
            getReq.onsuccess = () => {
              if (getReq.result) setMetaMap(getReq.result);
            };
          } catch (e) {
            // ignore
          }
        };
      } catch (e) {
        // ignore
      }
    };
    loadIDB();
  }, []);

  // Re-index whenever data or matching parameters change
  const indexedData = useMemo(() => {
    if (!data.length) return [];
    const nz: Record<string, number> = {};
    const vz: Record<string, number> = {};
    const bc: Record<string, number> = {};
    const canon: string[] = [];
    const cm: Record<string, string> = {};
    const bt: Record<string, number> = {};
    const btBy: Record<string, string[]> = {};
    const btm: Record<string, string> = {};

    "EDP EDT EDC".split(" ").forEach(w => { nz[w] = 1; });
    cleanStr(noise, synMap).split(" ").forEach(w => { if (w) nz[w] = 1; });
    cleanStr(varsTxt, synMap).split(" ").forEach(w => { if (w) vz[w] = 1; });

    const rows = data.map(r => ({ ...r }));

    rows.forEach(x => {
      x._b = cleanStr(x.brand, synMap);
      if (x._b) bc[x._b] = (bc[x._b] || 0) + 1;
    });

    Object.keys(bc).sort((a, b) => bc[b] - bc[a]).forEach(b => {
      let hit: string | null = null;
      for (let i = 0; i < canon.length && !hit; i++) {
        if (sameBrand(b, canon[i])) hit = canon[i];
      }
      if (!hit) {
        canon.push(b);
        hit = b;
      }
      cm[b] = hit;
    });

    canon.forEach(c => {
      c.split(" ").forEach(w => {
        if (w.length >= 4 && !bt[w]) {
          bt[w] = 1;
          btm[w] = c;
          (btBy[w[0]] || (btBy[w[0]] = [])).push(w);
        }
      });
    });

    rows.forEach(x => {
      x._w = cleanStr(x.name + " " + x.brand + " " + x.cn, synMap).split(" ");
      x._c = [cd(x.sup), cd(x.nw), cd(x.old)];
      const v: string[] = [];
      const ks: string[] = [];
      const own = x._b ? x._b.split(" ") : [];
      let inf = "";
      let nt = cleanStr(x.name, synMap).split(" ").filter(Boolean);

      if (!x._b) {
        for (let q = 0; q < nt.length; q++) {
          if (btm[nt[q]]) {
            inf = btm[nt[q]];
            break;
          }
        }
      }

      const cbr = x._b ? cm[x._b] : inf;
      const bj = cbr.replace(/ /g, "");
      if (bj.length >= 6) {
        const nt2: string[] = [];
        for (let ii = 0; ii < nt.length; ii++) {
          if (ii + 1 < nt.length && simS(nt[ii] + nt[ii + 1], bj)) {
            ii++;
            continue;
          }
          nt2.push(nt[ii]);
        }
        nt = nt2;
      }

      nt.forEach(w => {
        if (!w) return;
        if (vz[w]) { v.push(w); return; }
        if (nz[w] || w.length <= 2) return;
        if (bt[w] || own.indexOf(w) >= 0) return;
        if (w.length >= 4 && (btBy[w[0]] || []).some(b => simTok(b, w))) return;
        ks.push(w);
      });

      x._v = v.join(" ");
      x._k = ks.length ? ks.sort().join(" ") : cleanStr(x.name, synMap);
      x._cb = cbr;
    });

    const kb: Record<string, Record<string, number>> = {};
    rows.forEach(x => {
      if (x._cb && x._k) {
        const o = kb[x._k] || (kb[x._k] = {});
        o[x._cb] = (o[x._cb] || 0) + 1;
      }
    });

    rows.forEach(x => {
      if (!x._cb && x._k) {
        const o = kb[x._k];
        if (o) {
          let best = "";
          let n = 0;
          for (const b in o) {
            if (o[b] > n) {
              n = o[b];
              best = b;
            }
          }
          x._cb = best;
        }
      }
    });

    const byB: Record<string, Record<string, string>> = {};
    const groupCountByB: Record<string, Record<string, number>> = {};
    rows.forEach(x => {
      const cb = x._cb || "";
      const m = groupCountByB[cb] || (groupCountByB[cb] = {});
      const k = x._k || "";
      m[k] = (m[k] || 0) + 1;
    });

    Object.keys(groupCountByB).forEach(b => {
      const cnt = groupCountByB[b];
      const ks = Object.keys(cnt).sort((p, q) => (p.split(" ").length - q.split(" ").length) || (cnt[q] - cnt[p]));
      const mapped: Record<string, string> = {};
      const can: string[] = [];
      ks.forEach(k => {
        let hit: string | null = null;
        const kt = k.split(" ");
        for (let i = 0; i < can.length && !hit; i++) {
          const c = can[i];
          const ct = c.split(" ");
          // 1. Exact token permutation match
          if (kt.length === ct.length && matchToks(kt, ct)) hit = c;
          // 2. Canonical base is a token subset of the variant (e.g. "BLACK ORCHID" matches "BLACK ORCHID EDP")
          else if (ct.length < kt.length && ct.every(w => kt.includes(w))) hit = c;
          // 3. Substring match for single/multi word clusters
          else if (c.length >= 5 && (" " + k + " ").indexOf(" " + c + " ") >= 0) hit = c;
        }
        if (!hit) can.push(k);
        mapped[k] = hit || k;
      });
      byB[b] = mapped;
    });

    rows.forEach(x => {
      const cb = x._cb || "";
      const k = x._k || "";
      const grp = byB[cb] && byB[cb][k] ? byB[cb][k] : k;
      x._g = cb + "|" + grp;
      x._ga = x._g;
      x._t = "";
      x._mb = "";
      x._pid = "";
      x._why = "";
      x._un = false;
    });

    // Apply Master List
    const ms: MasterPerfume[] = [];
    const midx: Record<string, MasterPerfume[]> = {};
    const aliasM: Record<string, string> = {};

    masterTxt.split(/\r?\n/).forEach(l => {
      const mm = l.match(/^(.*?)[|\t]\s*(https?:\/\/\S*(?:fragrantica\.[a-z.]+\/perfume\/|parfumo\.[a-z.]+\/(?:Perfumes|Parfums)\/)\S*)\s*$/i);
      if (mm && mm[1].trim()) {
        const parsedKey = cleanStr(mm[1], synMap);
        if (parsedKey && parsedKey.length >= 2) {
          aliasM[parsedKey] = mm[2];
        }
      }
      const p = parseU(l);
      if (!p) return;
      const toks = cleanStr(p.name, synMap).split(" ").filter(w => w && w !== "FOR");
      if (!toks.length) return;
      const bw = cleanStr(p.brand, synMap).split(" ").filter(Boolean);
      const ac = bw.length > 1 ? bw.map(w => w[0]).join("") : "";
      const mObj: MasterPerfume = {
        id: p.id,
        title: p.name.toUpperCase(),
        brand: p.brand,
        toks,
        bt: bw.filter(w => w.length >= 3).concat(ac.length >= 2 ? [ac] : [])
      };
      ms.push(mObj);
      const kToken = toks.slice().sort((a, b) => b.length - a.length)[0];
      (midx[kToken] || (midx[kToken] = [])).push(mObj);
    });

    const IG: Record<string, number> = {};
    cleanStr(noise + " FOR BY MEN MAN MALE HOMME THE OF", synMap).split(" ").forEach(w => { if (w) IG[w] = 1; });

    rows.forEach(x => {
      const u = x.url ? parseU(x.url) : null;
      if (u) {
        x._g = "M|" + u.id;
        x._t = u.name.toUpperCase();
        x._mb = u.brand;
        x._pid = /^\d+$/.test(u.id) ? u.id : "";
        return;
      }
      const ak = cleanStr(x.brand + " " + x.name, synMap);
      const nameKey = cleanStr(nameTxt(x, synMap), synMap);
      const nameOnly = cleanStr(x.name, synMap);
      const al0 = (ak && (aliasMap[ak] || aliasM[ak])) || 
                  (nameKey && (aliasMap[nameKey] || aliasM[nameKey])) || 
                  (nameOnly && nameOnly.length >= 4 && (aliasMap[nameOnly] || aliasM[nameOnly]));
      if (al0) {
        const au = parseU(al0);
        if (au) {
          x._g = "M|" + au.id;
          x._t = au.name.toUpperCase();
          x._mb = au.brand;
          x._pid = /^\d+$/.test(au.id) ? au.id : "";
          return;
        }
      }
      if (!ms.length) {
        x._un = true;
        x._g = "U|" + x._ga;
        x._why = "Master list is empty";
        return;
      }

      const T = cleanStr(x.name + " " + x.brand, synMap).split(" ").filter(w => w && w !== "FOR");
      const BT = T.concat(cleanStr(x.brand, synMap).split(" ").filter(Boolean));
      const seen: Record<string, boolean> = {};
      let best: MasterPerfume | null = null;
      let bs = 0;
      let why = "";
      let ws = 0;

      T.forEach(t => {
        (midx[t] || []).forEach(mObj => {
          if (seen[mObj.id]) return;
          seen[mObj.id] = true;
          if (!mObj.toks.every(w => hasTok(T, w))) return;
          if (x._b && mObj.bt.length && !mObj.bt.some(w => hasB(BT, w)) && !x._b.split(" ").every(w => hasTok(mObj.toks, w)) && !simS(x._b, cleanStr(mObj.brand, synMap))) {
            if (mObj.toks.length * 10 > ws) {
              ws = mObj.toks.length * 10;
              why = `Brand mismatch (supplier: ${x.brand}, master: ${mObj.brand})`;
            }
            return;
          }
          const RB = cleanStr(x.brand, synMap).split(" ").filter(Boolean).concat(mObj.bt);
          const LF = T.filter(wTok => wTok.length > 2 && !IG[wTok] && !hasTok(mObj.toks, wTok) && !hasB(RB, wTok));
          if (LF.length) {
            if (mObj.toks.length * 10 + 1 > ws) {
              ws = mObj.toks.length * 10 + 1;
              why = `Extra tokens in name: ${LF.join(" ")} (closest: ${mObj.title})`;
            }
            return;
          }
          const s = mObj.toks.length * 10 + (x._b ? 1 : 0);
          if (s > bs) {
            bs = s;
            best = mObj;
          }
        });
      });

      if (best) {
        x._g = "M|" + (best as MasterPerfume).id;
        x._t = (best as MasterPerfume).title;
        x._mb = (best as MasterPerfume).brand;
        x._pid = /^\d+$/.test((best as MasterPerfume).id) ? (best as MasterPerfume).id : "";
      } else {
        x._un = true;
        x._g = "U|" + x._ga;
        x._t = "";
        x._mb = "";
        x._why = why || "No Fragrantica or Parfumo URL found in master list";
      }
    });

    return rows;
  }, [data, noise, varsTxt, synMap, masterTxt, aliasMap]);

  // Supplier tier classification (TOP, SUPER, A GRADE, PREMIUM, UNCLASSIFIED)
  // prices 1000+ is top, 600+ is super, 350+ is A, 350 below is called premium
  const getTierIndex = (row: SupplierRow): number => {
    // 1. Check price-based classification first if AED is available
    if (row.aed && row.aed > 0) {
      if (row.aed >= 1000) return 0; // TOP
      if (row.aed >= 600) return 1;  // SUPER
      if (row.aed >= 350) return 2;  // A GRADE
      return 3;                      // PREMIUM
    }

    // 2. Check explicit name keywords if no price
    const n = String(row.name || "").toUpperCase();
    if (/\bTOP\b|\bHIGH\b/.test(n)) return 0;
    if (/SUPER/.test(n)) return 1;
    if (/\bA\s*GRADE\b|\bGRADE\s*A\b/.test(n)) return 2;
    if (/PREMIUM|\bB\s*GRADE\b|\bGRADE\s*B\b/.test(n)) return 3;

    const m = n.split(/[\s\-/]+/);
    for (let j = 0; j < m.length; j++) {
      const t = qcMap[m[j]];
      if (t) {
        for (let i = 0; i < 4; i++) {
          if (TQ2[i][0] === t) return i;
        }
      }
    }
    if (/-\s*\d+\b/.test(n)) return 1;

    // 3. If no price and no tier indicators in name, do NOT classify as premium
    return 4; // UNCLASSIFIED
  };

  // Searching logic
  const searchResults = useMemo(() => {
    const raw = debouncedQuery.trim();
    if (!raw) return indexedData;

    if (/\d{4,}/.test(raw) && !/\s/.test(raw)) {
      const cq = cd(raw);
      return indexedData.filter(x => x._c?.some(c => c && c.indexOf(cq) > -1));
    }

    const toks = cleanStr(raw, synMap).split(" ").filter(Boolean);
    const searchTokens = (tokenQuery: string) => {
      const subToks = cleanStr(tokenQuery, synMap).split(" ").filter(Boolean);
      const res: { x: SupplierRow; s: number }[] = [];
      indexedData.forEach(x => {
        let tot = 0;
        for (let i = 0; i < subToks.length; i++) {
          const t = subToks[i];
          let best = 99;
          if (/^[0-9]{4,}$/.test(t)) {
            const d = cd(t);
            for (let j = 0; j < 3; j++) {
              const c = x._c ? x._c[j] : "";
              if (c && c.indexOf(d) > -1) {
                best = 0;
                break;
              }
            }
          } else {
            const L = t.length;
            const mx = L <= 4 ? 0 : L <= 8 ? 1 : 2;
            const words = x._w || [];
            for (let j = 0; j < words.length; j++) {
              const w = words[j];
              if (w === t) { best = 0; break; }
              if (w.indexOf(t) === 0) { best = Math.min(best, 0.5); continue; }
              if (L >= 4 && w.indexOf(t) > -1) { best = Math.min(best, 0.8); continue; }
              if (mx) {
                let dd = lev(w, t);
                if (L >= 5 && w.length > L) dd = Math.min(dd, lev(w.slice(0, L), t) + 0.5);
                if (dd <= mx) best = Math.min(best, dd);
              }
            }
          }
          if (best === 99) return;
          tot += best;
        }
        res.push({ x, s: tot });
      });
      res.sort((a, b) => a.s - b.s || a.x.aed - b.x.aed);
      return res;
    };

    let r = searchTokens(raw);
    toks.forEach(t => {
      const ok = new Set<SupplierRow>();
      searchTokens(t).forEach(z => {
        if (z.s < 1) ok.add(z.x);
      });
      if (ok.size) r = r.filter(z => ok.has(z.x));
    });

    return r.map(z => z.x);
  }, [indexedData, debouncedQuery, synMap]);

  // Filtered dataset
  const filteredList = useMemo(() => {
    let list = searchResults;
    if (selectedSupplier) list = list.filter(x => x.sup === selectedSupplier);
    if (selectedOrg) list = list.filter(x => x.org === selectedOrg);
    if (unmatchedOnly) list = list.filter(x => x._un);

    const y1 = parseInt(yearFrom) || 0;
    const y2 = parseInt(yearTo) || 0;

    if (genderFilter || y1 || y2) {
      list = list.filter(x => {
        const m = x._pid ? metaMap[x._pid] : null;
        if (m == null) return false;
        const y = Math.floor(m / 4);
        const g = m % 4;
        if (genderFilter && String(g) !== genderFilter) return false;
        if (y1 && (!y || y < y1)) return false;
        if (y2 && (!y || y > y2)) return false;
        return true;
      });
    }

    return list;
  }, [searchResults, selectedSupplier, selectedOrg, unmatchedOnly, genderFilter, yearFrom, yearTo, metaMap]);

  // Grouped perfumes
  interface PerfumeGroup {
    key: string;
    title: string;
    rows: SupplierRow[];
    min: number;
    max: number;
    isUnmatched: boolean;
    brandName: string;
    pid: string;
    linkedUrl?: string;
  }

  const groupedPerfumes = useMemo(() => {
    const gs: PerfumeGroup[] = [];
    const ix: Record<string, PerfumeGroup> = {};

    filteredList.forEach(x => {
      const gKey = x._g || "default";
      let g = ix[gKey];
      if (!g) {
        g = {
          key: gKey,
          title: "",
          rows: [],
          min: 0,
          max: 0,
          isUnmatched: Boolean(x._un),
          brandName: x._mb || x.brand || "",
          pid: x._pid || ""
        };
        ix[gKey] = g;
        gs.push(g);
      }
      g.rows.push(x);
    });

    gs.forEach(g => {
      g.rows.sort((a, b) => (a.aed || 1e9) - (b.aed || 1e9));
      const ps = g.rows.map(r => r.aed).filter(Boolean);
      g.min = ps.length ? Math.min(...ps) : 0;
      g.max = ps.length ? Math.max(...ps) : 0;
      g.title = (g.rows.find(r => r._t)?._t) || cleanT(g.rows, noise, synMap);
      g.brandName = g.rows.find(r => r._mb)?. _mb || g.rows.map(r => r.brand).filter(Boolean)[0] || "";
      g.pid = g.rows.find(r => r._pid)?._pid || "";
      g.isUnmatched = Boolean(g.rows[0]?._un);

      // Resolve linked URL for this group if matched
      if (!g.isUnmatched) {
        let matchedUrl = "";
        for (const r of g.rows) {
          if (r.url) { matchedUrl = r.url; break; }
          const ak = cleanStr(r.brand + " " + r.name, synMap);
          if (aliasMap[ak]) { matchedUrl = aliasMap[ak]; break; }
        }
        if (!matchedUrl && g.key.startsWith("M|")) {
          const targetId = g.key.slice(2);
          for (const l of masterTxt.split(/\r?\n/)) {
            const p = parseU(l);
            if (p && p.id === targetId) {
              const parts = l.split(/[|\t]/);
              matchedUrl = parts.length >= 2 ? parts[parts.length - 1].trim() : parts[0].trim();
              break;
            }
          }
        }
        g.linkedUrl = matchedUrl;
      }
    });

    if (sortOption === "az") {
      gs.sort((a, b) => String(a.title).localeCompare(String(b.title), undefined, { numeric: true, sensitivity: "base" }));
    } else if (sortOption === "yn" || sortOption === "yo") {
      const gy = (g: PerfumeGroup) => {
        const m = g.pid ? metaMap[g.pid] : null;
        return m == null ? 0 : Math.floor(m / 4);
      };
      gs.sort((a, b) => {
        const ya = gy(a), yb = gy(b);
        let d = yb - ya;
        if (sortOption === "yo") {
          if (!ya && yb) return 1;
          if (ya && !yb) return -1;
          d = ya - yb;
        }
        return d || String(a.title).localeCompare(String(b.title));
      });
    } else if (sortOption === "lo") {
      gs.sort((a, b) => a.min - b.min);
    } else if (sortOption === "hi") {
      gs.sort((a, b) => b.min - a.min);
    }

    if (sortOption !== "az") {
      gs.sort((a, b) => (a.rows[0]?._un ? 1 : 0) - (b.rows[0]?._un ? 1 : 0));
    }

    return gs;
  }, [filteredList, sortOption, noise, synMap, metaMap, masterTxt, aliasMap]);

  // Paginated items
  const totalItems = viewMode === "g" ? groupedPerfumes.length : filteredList.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedGrouped = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return groupedPerfumes.slice(start, start + pageSize);
  }, [groupedPerfumes, safeCurrentPage, pageSize]);

  const paginatedFlat = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return filteredList.slice(start, start + pageSize);
  }, [filteredList, safeCurrentPage, pageSize]);

  // Suppliers & ORG dropdown lists
  const supplierOptions = useMemo(() => {
    return Array.from(new Set(data.map(x => x.sup).filter(Boolean))).sort();
  }, [data]);

  const orgOptions = useMemo(() => {
    return Array.from(new Set(data.map(x => x.org).filter(Boolean))).sort();
  }, [data]);

  // Unmatched stats
  const unmatchedStats = useMemo(() => {
    const nm: Record<string, boolean> = {};
    let count = 0;
    data.forEach(x => {
      if (x._un) {
        count++;
        nm[cleanStr(x.brand + " " + x.name, synMap)] = true;
      }
    });
    return { rows: count, uniqueNames: Object.keys(nm).length };
  }, [data, synMap]);

  const allUnmatchedRows = useMemo(() => {
    const u: Record<string, boolean> = {};
    const al: SupplierRow[] = [];
    data.forEach(r => {
      if (!r._un) return;
      const k = cleanStr(r.brand + " " + r.name, synMap);
      if (!u[k]) {
        u[k] = true;
        r._k2 = k;
        al.push(r);
      }
    });
    al.sort((a, b) => String(a.name).localeCompare(String(b.name)));
    return al;
  }, [data, synMap]);

  const visibleUnmatched = useMemo(() => {
    return allUnmatchedRows.filter(r => !nfMap[r._k2 || ""]);
  }, [allUnmatchedRows, nfMap]);

  // Handlers for data updates
  const saveDataset = (rows: SupplierRow[]) => {
    setData(rows);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
    } catch (e) {
      console.warn("Could not save to localStorage:", e);
    }
  };

  const updateMasterList = (txt: string) => {
    setMasterTxt(txt);
    try {
      localStorage.setItem(MASTER_KEY, txt);
    } catch (e) {
      alert("Master list is too large for localStorage, but active in current session.");
    }
  };

  // Upload Excel / CSV file (Handles multi-sheet "Suppliers All" + "update url")
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const buffer = evt.target?.result;
        const wb = XLSX.read(buffer, { type: "array" });
        
        // 1. Identify "Suppliers All" sheet (or fallback to first sheet)
        let supplierSheetName = wb.SheetNames[0];
        const supplierMatch = wb.SheetNames.find(s => /supplier/i.test(s));
        if (supplierMatch) supplierSheetName = supplierMatch;
        const wsSupplier = wb.Sheets[supplierSheetName];
        const d0 = mapImportRows(XLSX.utils.sheet_to_json(wsSupplier, { defval: "" }));
        const d = dedupeRows(d0);
        const dup = d0.length - d.length;

        if (!d.length) {
          alert("Could not detect supplier data or headers. Expected columns: SL NO (or Supp Code), BRAND, NAME, ORG, CN, OLD CODE, NEW CODE, AED (or CP AED)");
          return;
        }

        saveDataset(d);
        setPastedList("");

        // 2. Check for "update url" sheet in the workbook
        const updateUrlSheetName = wb.SheetNames.find(s => /update\s*url|url|links?/i.test(s) && s !== supplierSheetName);
        let urlMsg = "";

        if (updateUrlSheetName) {
          const wsUrl = wb.Sheets[updateUrlSheetName];
          const extractedUrls = extractUrlsFromSheet(wsUrl);

          if (extractedUrls.length > 0) {
            const { newAliases, newMasterLines, matchedCount } = matchUrlListToRows(extractedUrls, d);

            const mergedAliases = { ...aliasMap, ...newAliases };
            setAliasMap(mergedAliases);
            try {
              localStorage.setItem(ALIAS_KEY, JSON.stringify(mergedAliases));
            } catch (err) {
              console.warn("Could not save alias map:", err);
            }

            const currentMasterLines = masterTxt.split(/\r?\n/).filter(Boolean);
            const combinedMaster = Array.from(new Set([...currentMasterLines, ...newMasterLines])).join("\n");
            updateMasterList(combinedMaster);

            urlMsg = ` • Processed second sheet "${updateUrlSheetName}": ${extractedUrls.length} URLs found, ${matchedCount} matched to perfumes via word similarity!`;
          }
        }

        alert(`Loaded ${d.length.toLocaleString()} rows successfully from sheet "${supplierSheetName}"${dup ? `, removed ${dup} duplicate rows` : ""}.${urlMsg}`);
      } catch (err) {
        console.error("File upload error:", err);
        alert("Could not parse file. Please check Excel or CSV format.");
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = "";
  };

  // Paste table
  const handlePastedListLoad = () => {
    const t = pastedList.trim();
    if (!t) return;
    try {
      const wb = XLSX.read(t, { type: "string", FS: t.indexOf("\t") > -1 ? "\t" : "," });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const d0 = mapImportRows(XLSX.utils.sheet_to_json(ws, { defval: "" }));
      const d = dedupeRows(d0);
      const dup = d0.length - d.length;
      if (!d.length) {
        alert("Pasted data could not be parsed. Check columns: Supp Code, BRAND, NAME, ORG, CN, OLD CODE, NEW CODE, AED");
        return;
      }
      saveDataset(d);
      setPastedList("");
      alert(`Loaded ${d.length.toLocaleString()} rows successfully${dup ? `, removed ${dup} duplicates` : ""}.`);
    } catch (e) {
      alert("Could not parse pasted data.");
    }
  };

  // Kaggle CSV Import for Year / Gender
  const handleKaggleCSV = async (file: File) => {
    setSyncStatus("Importing Kaggle dataset (streaming)...");
    try {
      const rd = file.stream().getReader();
      const dec = new TextDecoder("utf-8");
      const L = 12;
      let rec: string[] = [];
      let buf = "";
      let inQ = false;
      let fi = 0;
      let hdr: string[] | null = null;
      const ix: Record<string, number> = {};
      let left = "";
      const nm: Record<string, number> = {};
      let cnt = 0;

      const endField = () => {
        if (fi < L) rec[fi] = buf;
        fi++;
        buf = "";
      };

      const endRec = () => {
        if (!hdr) {
          hdr = rec.map(h => String(h || "").replace(/^\ufeff/, "").trim().toLowerCase());
          hdr.forEach((h, i) => { ix[h] = i; });
        } else if (rec.length) {
          let id = String(rec[ix.id] || "").trim();
          if (!/^\d+$/.test(id)) {
            const m = String(rec[ix.url] || "").match(/-(\d+)\.html/);
            id = m ? m[1] : "";
          }
          if (id) {
            const y = parseInt(rec[ix.year]) || 0;
            const g = String(rec[ix.gender] || "").toLowerCase();
            const gc = g.indexOf("unisex") > -1 ? 3 : (g.indexOf("female") > -1 || g.indexOf("women") > -1) ? 2 : (g.indexOf("male") > -1 || g.indexOf("men") > -1) ? 1 : 0;
            nm[id] = y * 4 + gc;
            cnt++;
          }
        }
        rec = [];
        fi = 0;
      };

      while (true) {
        const r = await rd.read();
        const s = left + (r.done ? dec.decode() : dec.decode(r.value, { stream: true }));
        left = "";
        let end = s.length;
        if (!r.done && inQ && end && s.charCodeAt(end - 1) === 34) {
          end--;
          left = '"';
        }
        for (let i = 0; i < end; i++) {
          const c = s.charCodeAt(i);
          if (inQ) {
            if (c === 34) {
              if (s.charCodeAt(i + 1) === 34 && i + 1 < end) {
                if (fi < L) buf += '"';
                i++;
              } else inQ = false;
            } else if (fi < L) buf += s[i];
          } else {
            if (c === 34) inQ = true;
            else if (c === 44) endField();
            else if (c === 10) { endField(); endRec(); }
            else if (c !== 13 && fi < L) buf += s[i];
          }
        }
        if (r.done) break;
      }
      if (fi > 0 || buf) { endField(); endRec(); }

      if (!cnt) {
        setSyncStatus("❌ CSV missing id / url / year / gender columns.");
        return;
      }

      setMetaMap(nm);
      try {
        const openReq = window.indexedDB.open("supplierSearch", 1);
        openReq.onsuccess = () => {
          const idb = openReq.result;
          const tx = idb.transaction("kv", "readwrite");
          tx.objectStore("kv").put(nm, "meta");
        };
      } catch (e) {
        // ignore
      }

      let have = 0, tot = 0;
      masterTxt.split(/\r?\n/).forEach(l => {
        const p = parseU(l);
        if (p && /^\d+$/.test(p.id)) {
          tot++;
          if (nm[p.id] != null) have++;
        }
      });
      setSyncStatus(`✅ ${cnt.toLocaleString()} perfumes loaded. ${have}/${tot} master URLs matched year/gender.`);
    } catch (err: any) {
      setSyncStatus(`❌ Error reading Kaggle CSV: ${err.message}`);
    }
  };

  // Backup & Restore
  const downloadBackup = () => {
    const o = {
      v: 1,
      list: data.map(x => ({
        sup: x.sup, brand: x.brand, name: x.name, org: x.org, cn: x.cn, old: x.old, nw: x.nw, aed: x.aed, url: x.url || ""
      })),
      mt: masterTxt,
      nf: nfMap,
      alias: aliasMap,
      noise,
      vars: varsTxt,
      syn: synTxt,
      qc: qcTxt
    };
    const blob = new Blob([JSON.stringify(o, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "perfume-supplier-backup.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleBackupRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const txt = evt.target?.result as string;
        const o = JSON.parse(txt);
        if (typeof o.mt === "string") {
          setMasterTxt(o.mt);
          localStorage.setItem(MASTER_KEY, o.mt);
        }
        if (o.nf) {
          setNfMap(o.nf);
          localStorage.setItem(NF_KEY, JSON.stringify(o.nf));
        }
        if (o.alias) {
          setAliasMap(o.alias);
          localStorage.setItem(ALIAS_KEY, JSON.stringify(o.alias));
        }
        if (typeof o.noise === "string") {
          setNoise(o.noise);
          localStorage.setItem(NOISE_KEY, o.noise);
        }
        if (typeof o.vars === "string") {
          setVarsTxt(o.vars);
          localStorage.setItem(VAR_KEY, o.vars);
        }
        if (typeof o.syn === "string") {
          setSynTxt(o.syn);
          localStorage.setItem(SYN_KEY, o.syn);
        }
        if (typeof o.qc === "string") {
          setQcTxt(o.qc);
          localStorage.setItem(QC_KEY, o.qc);
        }
        if (o.list && Array.isArray(o.list) && o.list.length) {
          saveDataset(o.list);
        }
        alert("Backup restored successfully!");
      } catch (err) {
        alert("Failed to restore backup file.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  // Export Unmatched CSV
  const exportUnmatchedCSV = () => {
    const m: Record<string, { b: string; n: string; c: number; s: Record<string, number>; p: number; w: string }> = {};
    data.forEach(x => {
      if (!x._un) return;
      const k = cleanStr(x.brand + " " + x.name, synMap);
      const e = m[k] || (m[k] = { b: x.brand, n: x.name, c: 0, s: {}, p: 0, w: x._why || "" });
      e.c++;
      e.s[x.sup] = 1;
      if (x.aed && (!e.p || x.aed < e.p)) e.p = x.aed;
    });

    const q = (v: any) => `"${String(v || "").replace(/"/g, '""')}"`;
    const rows = ["Brand,Name,Rows,Suppliers,Lowest AED,Reason,Fragrantica or Parfumo URL"];
    Object.keys(m).sort((a, b) => String(m[a].n).localeCompare(String(m[b].n))).forEach(k => {
      const e = m[k];
      rows.push([q(e.b), q(e.n), e.c, q(Object.keys(e.s).join(" ")), e.p || "", q(e.w), ""].join(","));
    });

    const blob = new Blob(["\ufeff" + rows.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "unmatched-fragrances.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  // Copy helper
  const copyToClipboard = (text: string, label = "Copied to clipboard!") => {
    navigator.clipboard.writeText(text);
    setCopiedNotification(label);
    setTimeout(() => setCopiedNotification(null), 2500);
  };

  // Single URL add from unmatched item
  const handleAddSingleUrl = (k2: string, url: string, rowItem?: SupplierRow) => {
    const trimmed = String(url || "").trim();
    if (!isPerfumeUrl(trimmed) || !parseU(trimmed)) {
      alert("Invalid perfume URL. Please provide a valid Fragrantica or Parfumo URL.");
      return;
    }
    const cleanKey = k2 ? cleanStr(k2, synMap) : "";
    const newAlias = { ...aliasMap };
    if (cleanKey && cleanKey.length >= 2) {
      newAlias[cleanKey] = trimmed;
    }
    if (rowItem) {
      const altKey = cleanStr(nameTxt(rowItem, synMap), synMap);
      if (altKey && altKey.length >= 2) newAlias[altKey] = trimmed;
      const brandNameKey = cleanStr(`${rowItem.brand} ${rowItem.name}`, synMap);
      if (brandNameKey && brandNameKey.length >= 2) newAlias[brandNameKey] = trimmed;
    }
    setAliasMap(newAlias);
    try {
      localStorage.setItem(ALIAS_KEY, JSON.stringify(newAlias));
    } catch (e) {
      console.warn("Could not save alias map:", e);
    }

    const lineToAdd = rowItem ? `${nameTxt(rowItem, synMap)} | ${trimmed}` : trimmed;
    const newMaster = (masterTxt.replace(/\s+$/, "") + "\n" + lineToAdd).trim();
    updateMasterList(newMaster);
  };

  // Single Group URL add
  const handleAddGroupUrl = (groupKey: string, url: string) => {
    const trimmed = String(url || "").trim();
    if (!isPerfumeUrl(trimmed) || !parseU(trimmed)) {
      alert("Invalid perfume URL. Please provide a valid Fragrantica or Parfumo URL.");
      return;
    }
    const nl: Record<string, boolean> = {};
    const ls2: string[] = [];
    const newAlias = { ...aliasMap };

    data.forEach(x => {
      // Must strictly match the group key and never match on empty string
      if (groupKey && (x._g === groupKey || (x._ga && `U|${x._ga}` === groupKey))) {
        const tx = nameTxt(x, synMap);
        const k = cleanStr(x.brand + " " + x.name, synMap);
        if (k && k.length >= 2) newAlias[k] = trimmed;
        const txClean = cleanStr(tx, synMap);
        if (txClean && txClean.length >= 2) newAlias[txClean] = trimmed;
        if (!nl[tx]) {
          nl[tx] = true;
          ls2.push(tx + " | " + trimmed);
        }
      }
    });

    setAliasMap(newAlias);
    try {
      localStorage.setItem(ALIAS_KEY, JSON.stringify(newAlias));
    } catch (e) {
      console.warn("Could not save alias map:", e);
    }

    if (ls2.length === 0) {
      ls2.push(trimmed);
    }
    const newMaster = (masterTxt.replace(/\s+$/, "") + "\n" + ls2.join("\n")).trim();
    updateMasterList(newMaster);
  };

  // Remove a specific URL everywhere (from Master list and from Alias map)
  const handleRemoveUrl = (urlToRemove: string) => {
    const target = String(urlToRemove || "").trim().toLowerCase();
    if (!target) return;

    // Remove matching lines from masterTxt
    const newMaster = masterTxt
      .split(/\r?\n/)
      .filter(line => {
        const trimmed = line.trim();
        if (!trimmed) return false;
        return !trimmed.toLowerCase().includes(target);
      })
      .join("\n");

    // Remove matching keys from aliasMap
    const newAliases: Record<string, string> = {};
    let removedCount = 0;
    for (const [k, v] of Object.entries(aliasMap)) {
      if (typeof v === "string" && v.trim().toLowerCase().includes(target)) {
        removedCount++;
      } else {
        newAliases[k] = v;
      }
    }

    setAliasMap(newAliases);
    try {
      localStorage.setItem(ALIAS_KEY, JSON.stringify(newAliases));
    } catch (e) {
      console.warn("Could not save alias map:", e);
    }

    updateMasterList(newMaster);
    alert(`Removed link from Master list and cleared ${removedCount} associated aliases.`);
  };

  // Clear all URLs in the Master List
  const handleClearMasterList = () => {
    if (confirm("Are you sure you want to empty the entire Fragrantica & Parfumo Master URL list?")) {
      updateMasterList("");
      alert("Master URL list has been cleared.");
    }
  };

  // Dismiss unmatched item as "Not Found"
  const handleMarkNotFound = (k2: string) => {
    const updated = { ...nfMap, [k2]: 1 };
    setNfMap(updated);
    localStorage.setItem(NF_KEY, JSON.stringify(updated));
  };

  // Push distinct supplier perfumes to front store
  const handlePushToStore = async () => {
    if (!groupedPerfumes.length) {
      alert("No perfumes available in catalog to push.");
      return;
    }

    const confirmMsg = `Push ${groupedPerfumes.length.toLocaleString()} distinct perfume products to the front-facing online store? (Only new items will be created; duplicates will be preserved)`;
    if (!window.confirm(confirmMsg)) return;

    setIsPushingProducts(true);
    setPushResult(null);

    try {
      // 1. Fetch current cloud products to prevent adding duplicate names
      const existingCloudProducts = await productService.getAllProducts();
      const existingNames = new Set(existingCloudProducts.map(p => (p.name || "").trim().toLowerCase()));

      const DEFAULT_IMAGE = 'https://ik.imagekit.io/fy8fm0juh/freepik_change-the-background-of-_2801646402.png';

      const productsToCreate: Omit<Product, 'id'>[] = [];

      for (const g of groupedPerfumes) {
        const rawName = (g.title || "").trim();
        if (!rawName) continue;
        const keyName = rawName.toLowerCase();
        if (existingNames.has(keyName)) continue;
        existingNames.add(keyName);

        const lowestCost = g.min || (g.rows[0]?.aed) || 300;
        
        // 250ml+ Wholesale pricing: cost * 1.30 * 1.05 = cost * 1.365
        const oil_250ml = Math.round(lowestCost * 1.30 * 1.05);
        const oil_500ml = Math.round(oil_250ml * 2 * 0.95);
        const oil_1000ml = Math.round(oil_250ml * 4 * 0.90);

        // Consumer spray and smaller oil sizes
        const parfum_50ml = Math.round(lowestCost >= 600 ? 350 : 250);
        const parfum_100ml = Math.round(parfum_50ml * 1.6);
        const edp_50ml = Math.round(parfum_50ml * 0.85);
        const edp_100ml = Math.round(parfum_100ml * 0.85);

        const oil_6ml = Math.round(lowestCost * 0.15) || 50;
        const oil_12ml = Math.round(oil_6ml * 1.8) || 90;

        let category = "Premium";
        if (lowestCost >= 1000) category = "Top";
        else if (lowestCost >= 600) category = "Super";
        else if (lowestCost >= 350) category = "A";

        const imageUrl = g.pid 
          ? `https://fimgs.net/mdimg/perfume/375x500.${g.pid}.jpg`
          : DEFAULT_IMAGE;

        productsToCreate.push({
          name: rawName,
          description: `${rawName} by ${g.brandName || "Maison Al Mubaraka"}. Exquisite luxury fragrance oil and artisanal formulation.`,
          image: imageUrl,
          category,
          gender: 'Unisex',
          inspiredBy: g.brandName || undefined,
          parfum_50ml,
          parfum_100ml,
          edp_50ml,
          edp_100ml,
          oil_6ml,
          oil_12ml,
          oil_250ml,
          oil_500ml,
          oil_1000ml,
          notes: { top: [], middle: [], base: [] },
          isNewArrival: true,
          isBestSeller: false
        });
      }

      if (productsToCreate.length === 0) {
        alert("All distinct perfumes are already in the store catalog (no new items to push).");
        setIsPushingProducts(false);
        return;
      }

      await productService.addProductsBatch(productsToCreate);
      setPushResult({
        count: productsToCreate.length,
        message: `Successfully pushed ${productsToCreate.length.toLocaleString()} new distinct products to the store!`
      });
      alert(`Success! ${productsToCreate.length.toLocaleString()} new distinct perfumes have been pushed to the store and are now available for purchase!`);
    } catch (err: any) {
      console.error("Push to store error:", err);
      alert(`Failed to push products to store: ${err.message || err}`);
    } finally {
      setIsPushingProducts(false);
    }
  };

  // Reset all dismissed "Not Found" items
  const handleResetNotFound = () => {
    setNfMap({});
    localStorage.setItem(NF_KEY, "{}");
  };

  // Bulk add URLs from AI response
  const handleBulkAddAiUrls = () => {
    const text = aiResponseText.trim();
    if (!text) return;

    if (/[|\t]/.test(text)) {
      const lines = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
      const add2: string[] = [];
      let ok2 = 0;
      let nf2 = 0;
      const nomap: string[] = [];
      const AM: Record<string, string> = {};
      const KT: Record<string, string> = {};

      data.forEach(x => {
        const rk = cleanStr(x.brand + " " + x.name, synMap);
        AM[rk] = rk;
        KT[rk] = nameTxt(x, synMap);
        const n1 = cleanStr(x.name, synMap);
        if (!AM[n1]) AM[n1] = rk;
      });

      const UK = data.filter(x => x._un).map(x => cleanStr(x.brand + " " + x.name, synMap));

      const newAlias = { ...aliasMap };
      const newNF = { ...nfMap };

      lines.forEach(l => {
        const i = Math.max(l.lastIndexOf("|"), l.lastIndexOf("\t"));
        if (i < 0) return;
        const nm = l.slice(0, i).trim();
        const rest = l.slice(i + 1).trim();
        let k = AM[cleanStr(nm, synMap)];

        if (!k) {
          const tk = cleanStr(nm, synMap).split(" ");
          const cc = UK.filter(rk => {
            const rt = rk.split(" ");
            return tk.every(w => rt.indexOf(w) > -1);
          });
          if (cc.length === 1) k = cc[0];
        }

        if (!k) {
          nomap.push(nm);
          return;
        }

        const p = isPerfumeUrl(rest) ? parseU(rest) : null;
        if (p) {
          newAlias[k] = rest;
          ok2++;
          const ln = (KT[k] || nm) + " | " + rest;
          if (masterTxt.indexOf(ln) < 0 && add2.indexOf(ln) < 0) add2.push(ln);
        } else if (/not\s*found/i.test(rest)) {
          newNF[k] = 1;
          nf2++;
        }
      });

      setAliasMap(newAlias);
      setNfMap(newNF);
      localStorage.setItem(ALIAS_KEY, JSON.stringify(newAlias));
      localStorage.setItem(NF_KEY, JSON.stringify(newNF));

      if (add2.length) {
        updateMasterList((masterTxt.replace(/\s+$/, "") + "\n" + add2.join("\n")).trim());
      }
      setAiResponseText("");
      alert(`${ok2} URLs added successfully, ${nf2} marked as Link Not Found${nomap.length ? `, ${nomap.length} items could not be matched` : ""}.`);
    } else {
      // Just raw list of URLs
      const lines = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
      const have: Record<string, boolean> = {};
      masterTxt.split(/\r?\n/).forEach(l => {
        const p = parseU(l);
        if (p) have[p.id] = true;
      });

      const add: string[] = [];
      let dup = 0, nfn = 0, bad = 0;
      lines.forEach(l => {
        const p = isPerfumeUrl(l) ? parseU(l) : null;
        if (p) {
          if (have[p.id]) dup++;
          else {
            have[p.id] = true;
            add.push(l);
          }
        } else if (/not\s*found/i.test(l)) nfn++;
        else bad++;
      });

      if (add.length) {
        updateMasterList((masterTxt.replace(/\s+$/, "") + "\n" + add.join("\n")).trim());
      }
      setAiResponseText("");
      alert(`${add.length} new URLs added, ${dup} existing skipped, ${nfn} Not Found${bad ? `, ${bad} lines unrecognized` : ""}.`);
    }
  };

  // Helper metadata format
  const getGroupMetaString = (g: PerfumeGroup) => {
    if (!g.pid || metaMap[g.pid] == null) return "";
    const m = metaMap[g.pid];
    const y = Math.floor(m / 4);
    const gg = m % 4;
    return `${y ? ` • ${y}` : ""}${gg ? ` • ${GENDER_LABELS[gg]}` : ""}`;
  };

  return (
    <div className="space-y-8">
      {/* Header & Main Search */}
      <div className="bg-white rounded-3xl p-6 md:p-8 border border-gray-100 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-2xl">🧴</span>
              <h2 className="text-2xl font-serif font-bold text-mahogany tracking-tight">Perfume Oil Supplier Search</h2>
            </div>
            <p className="text-xs text-gray-500 font-medium">
              Multi-supplier pricing comparison, Fragrantica matching, tier categorization & quality benchmarking.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handlePushToStore}
              disabled={isPushingProducts || !groupedPerfumes.length}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50 transition-all shadow-md"
              title="Push distinct perfume products into the customer-facing online store"
            >
              <ShoppingBag size={15} />
              <span>{isPushingProducts ? "Pushing to Store..." : `Push to Front Store (${groupedPerfumes.length})`}</span>
            </button>
            <button
              onClick={() => setShowConfig(!showConfig)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all border ${
                showConfig
                  ? 'bg-mahogany text-cream border-mahogany shadow-md'
                  : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border-gray-200'
              }`}
            >
              <Layers size={14} />
              <span>List & Config Settings</span>
            </button>
            <button
              onClick={downloadBackup}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200 transition-colors"
              title="Download full JSON backup"
            >
              <Download size={14} />
              <span>Backup</span>
            </button>
            <label className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200 transition-colors cursor-pointer">
              <Upload size={14} />
              <span>Restore</span>
              <input type="file" accept=".json" onChange={handleBackupRestore} className="hidden" />
            </label>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search size={22} className="absolute left-4 top-1/2 -translate-y-1/2 text-mahogany/50" />
          <input
            id="supplier-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type perfume name, brand, or code… (typo and phonetics tolerant)"
            className="w-full pl-12 pr-10 py-4 bg-gray-50 border-2 border-mahogany/30 rounded-2xl text-base font-semibold text-mahogany placeholder-gray-400 focus:outline-none focus:border-mahogany transition-colors shadow-inner"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-mahogany p-1"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Filter Toolbar */}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          {/* Supplier filter */}
          <select
            value={selectedSupplier}
            onChange={(e) => setSelectedSupplier(e.target.value)}
            className="bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold px-3 py-2 text-mahogany focus:outline-none focus:border-mahogany cursor-pointer"
          >
            <option value="">All Suppliers ({supplierOptions.length})</option>
            {supplierOptions.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          {/* ORG filter */}
          <select
            value={selectedOrg}
            onChange={(e) => setSelectedOrg(e.target.value)}
            className="bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold px-3 py-2 text-mahogany focus:outline-none focus:border-mahogany cursor-pointer"
          >
            <option value="">All ORG ({orgOptions.length})</option>
            {orgOptions.map(o => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>

          {/* Sort order */}
          <select
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value as any)}
            className="bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold px-3 py-2 text-mahogany focus:outline-none focus:border-mahogany cursor-pointer"
          >
            <option value="az">A → Z (Name)</option>
            <option value="rel">Best Match</option>
            <option value="yn">Year: Newest First</option>
            <option value="yo">Year: Oldest First</option>
            <option value="lo">Price: Low → High</option>
            <option value="hi">Price: High → Low</option>
          </select>

          {/* Grouped vs Flat */}
          <select
            value={viewMode}
            onChange={(e) => setViewMode(e.target.value as any)}
            className="bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold px-3 py-2 text-mahogany focus:outline-none focus:border-mahogany cursor-pointer"
          >
            <option value="g">Grouped (Perfume wise)</option>
            <option value="f">Flat List (Row wise)</option>
          </select>

          {/* Name Display */}
          <select
            value={nameMode}
            onChange={(e) => setNameMode(e.target.value as any)}
            className="bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold px-3 py-2 text-mahogany focus:outline-none focus:border-mahogany cursor-pointer"
          >
            <option value="l">Name: Master/Linked Name</option>
            <option value="s">Name: Supplier Name</option>
          </select>

          {/* Gender filter */}
          <select
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
            className="bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold px-3 py-2 text-mahogany focus:outline-none focus:border-mahogany cursor-pointer"
          >
            <option value="">Gender: All</option>
            <option value="1">Men</option>
            <option value="2">Women</option>
            <option value="3">Unisex</option>
          </select>

          {/* Year Range */}
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              placeholder="From Year"
              value={yearFrom}
              onChange={(e) => setYearFrom(e.target.value)}
              className="w-24 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold px-2.5 py-2 text-mahogany focus:outline-none focus:border-mahogany"
            />
            <span className="text-gray-400 text-xs">-</span>
            <input
              type="number"
              placeholder="To Year"
              value={yearTo}
              onChange={(e) => setYearTo(e.target.value)}
              className="w-24 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold px-2.5 py-2 text-mahogany focus:outline-none focus:border-mahogany"
            />
          </div>

          {/* Page size selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-gray-500">Show:</span>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold px-2.5 py-2 text-mahogany focus:outline-none focus:border-mahogany cursor-pointer"
            >
              <option value={25}>25 per page</option>
              <option value={50}>50 per page</option>
              <option value={100}>100 per page</option>
              <option value={200}>200 per page</option>
            </select>
          </div>

          <div className="ml-auto text-xs font-bold text-mahogany/70">
            {viewMode === "g" 
              ? `${groupedPerfumes.length.toLocaleString()} perfume • ${filteredList.length.toLocaleString()} supplier rows`
              : `${filteredList.length.toLocaleString()} rows`}
          </div>
        </div>

        {/* Copy Toast */}
        {copiedNotification && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2">
            <Check size={14} className="text-emerald-600" />
            <span>{copiedNotification}</span>
          </div>
        )}
      </div>

      {/* Unmatched Banner & Assistant Section */}
      {unmatchedStats.rows > 0 && (
        <div className="bg-amber-50/60 border border-amber-200 rounded-3xl p-6 md:p-8 space-y-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-700 flex-shrink-0">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 className="text-base font-bold text-amber-950">
                  ⚠️ {unmatchedStats.rows} rows ({unmatchedStats.uniqueNames} unique perfumes) do not have a Fragrantica / Parfumo match
                </h3>
                <p className="text-xs text-amber-800/80 mt-0.5">
                  Export names, search them via AI / Google, and paste Fragrantica or Parfumo URLs back to auto-link all variants and notes.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setUnmatchedOnly(!unmatchedOnly)}
                className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
                  unmatchedOnly
                    ? 'bg-amber-700 text-white shadow-md'
                    : 'bg-white text-amber-900 border border-amber-300 hover:bg-amber-100'
                }`}
              >
                {unmatchedOnly ? 'Show All Perfumes' : 'Show Only Unmatched'}
              </button>
              <button
                onClick={exportUnmatchedCSV}
                className="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-white text-amber-900 border border-amber-300 hover:bg-amber-100 transition-colors"
              >
                Export CSV
              </button>
              <button
                onClick={() => {
                  const txt = visibleUnmatched.map(r => nameTxt(r, synMap)).join("\n");
                  copyToClipboard(txt, `Copied ${visibleUnmatched.length} names to clipboard!`);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-white text-amber-900 border border-amber-300 hover:bg-amber-100 transition-colors"
              >
                Copy {visibleUnmatched.length} Names
              </button>
              <button
                onClick={() => {
                  const names = visibleUnmatched.map(r => nameTxt(r, synMap)).join("\n");
                  const prompt = `Find the correct Fragrantica or Parfumo URL for each of the following perfume names.\nIn your response, format EVERY LINE strictly as: Full Original Name | URL\nIf a URL cannot be found, format as: Full Original Name | Link Not Found\nKeep the original perfume names exactly as provided without changing spelling, skipping, or adding lines.\n\n${names}`;
                  copyToClipboard(prompt, "Copied AI Prompt + Names to clipboard!");
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-amber-600 text-white hover:bg-amber-700 shadow-md transition-colors flex items-center gap-1.5"
              >
                <Sparkles size={14} />
                <span>Copy AI Prompt + Names</span>
              </button>
              {Object.keys(nfMap).length > 0 && (
                <button
                  onClick={handleResetNotFound}
                  className="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-white text-amber-800 border border-amber-200 hover:bg-amber-100 transition-colors"
                >
                  Restore {Object.keys(nfMap).length} Hidden
                </button>
              )}
            </div>
          </div>

          {/* Quick interactive un-matched items list */}
          <div className="bg-white rounded-2xl p-4 border border-amber-200 divide-y divide-gray-100 max-h-96 overflow-y-auto">
            {visibleUnmatched.slice(0, 100).map((r, i) => {
              const qSearchFragrantica = encodeURIComponent(`fragrantica ${r.brand || ""} ${r.name}`);
              const qSearchParfumo = encodeURIComponent(`parfumo ${r.brand || ""} ${r.name}`);
              return (
                <div key={i} className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="min-w-[200px] flex-1">
                    <span className="font-bold text-mahogany">{r.name}</span>
                    <span className="text-gray-400 ml-2">• {r.brand || "No Brand"} • AED {r.aed.toLocaleString()}</span>
                    {r._why && <p className="text-[10px] text-red-500 font-medium mt-0.5">↳ {r._why}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={`https://www.google.com/search?q=${qSearchFragrantica}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-1 text-[11px] font-semibold text-gray-600 hover:text-mahogany bg-gray-100 hover:bg-gray-200 rounded transition-colors flex items-center gap-1"
                      title="Search Fragrantica on Google"
                    >
                      <span>Fragrantica</span>
                      <ExternalLink size={12} />
                    </a>
                    <a
                      href={`https://www.google.com/search?q=${qSearchParfumo}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-1 text-[11px] font-semibold text-amber-700 hover:text-amber-900 bg-amber-50 hover:bg-amber-100 rounded transition-colors flex items-center gap-1"
                      title="Search Parfumo on Google"
                    >
                      <span>Parfumo</span>
                      <ExternalLink size={12} />
                    </a>
                    <input
                      id={`inp-unmatched-${i}`}
                      type="text"
                      placeholder="Paste Fragrantica or Parfumo URL"
                      className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-medium w-64 focus:outline-none focus:border-mahogany"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleAddSingleUrl(r._k2 || "", (e.target as HTMLInputElement).value.trim(), r);
                          (e.target as HTMLInputElement).value = "";
                        }
                      }}
                    />
                    <button
                      onClick={() => {
                        const inp = document.getElementById(`inp-unmatched-${i}`) as HTMLInputElement;
                        if (inp) {
                          handleAddSingleUrl(r._k2 || "", inp.value.trim(), r);
                          inp.value = "";
                        }
                      }}
                      className="px-3 py-1.5 bg-mahogany text-cream font-bold rounded-lg text-[10px] uppercase hover:bg-black transition-colors"
                    >
                      Add
                    </button>
                    <button
                      onClick={() => handleMarkNotFound(r._k2 || "")}
                      title="Mark as Link Not Found"
                      className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
            {visibleUnmatched.length > 100 && (
              <div className="py-2 text-center text-xs text-gray-400 font-bold">
                Showing first 100 items. Adding URLs will reveal more items.
              </div>
            )}
          </div>

          {/* Bulk Paste from AI */}
          <div className="bg-white rounded-2xl p-5 border border-amber-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-950 uppercase tracking-wider">
                Bulk URL Paste (Paste AI response with "Perfume Name | URL" format)
              </span>
            </div>
            <textarea
              rows={3}
              value={aiResponseText}
              onChange={(e) => setAiResponseText(e.target.value)}
              placeholder="Example: Creed Aventus | https://www.fragrantica.com/perfume/Creed/Aventus-9828.html or https://www.parfumo.com/Perfumes/Creed/Aventus"
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono text-mahogany focus:outline-none focus:border-mahogany"
            />
            <div className="flex justify-end">
              <button
                onClick={handleBulkAddAiUrls}
                disabled={!aiResponseText.trim()}
                className="px-6 py-2.5 bg-mahogany text-cream rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-black disabled:opacity-40 transition-colors"
              >
                Apply URLs to Master
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Collapsible Configuration Section */}
      <AnimatePresence>
        {showConfig && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-white rounded-3xl p-6 md:p-8 border border-gray-100 shadow-sm space-y-8">
              <div>
                <h3 className="text-lg font-serif font-bold text-mahogany mb-1">Catalog Files & Synchronization</h3>
                <p className="text-xs text-gray-500">
                  Import supplier spreadsheets, customize noise word filters, Fragrantica master list, and quality codes.
                </p>
              </div>

              {/* Upload & Sample Controls */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="border-2 border-dashed border-mahogany/20 rounded-2xl p-6 flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-mahogany/5 transition-colors">
                  <Upload size={24} className="text-mahogany" />
                  <span className="text-xs font-bold text-mahogany uppercase tracking-wider">Upload Supplier Excel / CSV</span>
                  <span className="text-[10px] text-gray-400">Accepts .xlsx, .xls, .csv, .tsv</span>
                  <input type="file" accept=".xlsx,.xls,.csv,.tsv,.txt" onChange={handleFileUpload} className="hidden" />
                </label>
                <div className="border border-gray-200 rounded-2xl p-6 flex flex-col justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold text-mahogany uppercase tracking-wider block mb-1">Clear Bad / Stale URL Links</span>
                    <span className="text-[10px] text-gray-500 leading-relaxed block">
                      Clears custom linked aliases in case a link was accidentally applied across items.
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      if (confirm("Clear all custom linked URLs and aliases? Your supplier catalog data will remain intact.")) {
                        setAliasMap({});
                        localStorage.removeItem(ALIAS_KEY);
                        alert("Cleared custom linked aliases successfully.");
                      }
                    }}
                    className="self-start px-4 py-2 bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-xs rounded-xl transition-colors"
                  >
                    Clear Linked Aliases ({Object.keys(aliasMap).length})
                  </button>
                </div>
                <div className="border border-gray-200 rounded-2xl p-6 flex flex-col justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold text-mahogany uppercase tracking-wider block mb-1">Reset to Sample Catalog</span>
                    <span className="text-[10px] text-gray-500 leading-relaxed block">
                      Clears local supplier storage and reloads default dummy test entries.
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      localStorage.removeItem(STORAGE_KEY);
                      setData(DEFAULT_SAMPLE);
                      alert("Reset to default sample entries.");
                    }}
                    className="self-start px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs rounded-xl transition-colors"
                  >
                    Load Sample Catalog
                  </button>
                </div>
              </div>

              {/* Kaggle CSV for Year & Gender */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-mahogany uppercase tracking-wider">
                    Release Year + Gender Metadata (Kaggle Fragrantica CSV)
                  </label>
                  {syncStatus && <span className="text-xs font-bold text-emerald-600">{syncStatus}</span>}
                </div>
                <label className="flex items-center gap-3 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-mahogany hover:bg-gray-100 cursor-pointer w-fit">
                  <Database size={16} />
                  <span>Select Kaggle Fragrantica CSV</span>
                  <input
                    type="file"
                    accept=".csv"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleKaggleCSV(f);
                    }}
                  />
                </label>
              </div>

              {/* Master URL list */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-mahogany uppercase tracking-wider">
                    Fragrantica &amp; Parfumo Master URL List ({masterTxt.split(/\r?\n/).filter(Boolean).length} entries)
                  </label>
                  <div className="flex items-center gap-3">
                    {masterTxt.trim() && (
                      <button
                        onClick={handleClearMasterList}
                        className="text-xs text-red-600 font-bold hover:underline cursor-pointer"
                      >
                        Clear Master List
                      </button>
                    )}
                    <label className="text-xs text-mahogany font-bold hover:underline cursor-pointer">
                      Upload .txt / .csv file
                      <input
                        type="file"
                        accept=".txt,.csv"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const r = new FileReader();
                          r.onload = () => updateMasterList(r.result as string);
                          r.readAsText(f);
                        }}
                      />
                    </label>
                  </div>
                </div>
                <textarea
                  rows={4}
                  value={masterTxt}
                  onChange={(e) => updateMasterList(e.target.value)}
                  placeholder="https://www.fragrantica.com/perfume/Creed/Aventus-9828.html or https://www.parfumo.com/Perfumes/Creed/Aventus"
                  className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono text-mahogany focus:outline-none focus:border-mahogany"
                />
              </div>

              {/* Tuning Parameters Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-mahogany uppercase tracking-wider mb-1">
                    Ignore / Noise Words (Excluded when grouping)
                  </label>
                  <input
                    type="text"
                    value={noise}
                    onChange={(e) => {
                      setNoise(e.target.value);
                      localStorage.setItem(NOISE_KEY, e.target.value);
                    }}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-mahogany focus:outline-none focus:border-mahogany"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-mahogany uppercase tracking-wider mb-1">
                    Variant Words (Absolu, For Her - kept in same group)
                  </label>
                  <input
                    type="text"
                    value={varsTxt}
                    onChange={(e) => {
                      setVarsTxt(e.target.value);
                      localStorage.setItem(VAR_KEY, e.target.value);
                    }}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-mahogany focus:outline-none focus:border-mahogany"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-mahogany uppercase tracking-wider mb-1">
                    Quality Codes (T=TOP, N=SUPER, A=A GRADE, B=PREMIUM)
                  </label>
                  <input
                    type="text"
                    value={qcTxt}
                    onChange={(e) => {
                      setQcTxt(e.target.value);
                      localStorage.setItem(QC_KEY, e.target.value);
                    }}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-mahogany focus:outline-none focus:border-mahogany"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-mahogany uppercase tracking-wider mb-1">
                    Synonyms (MISK=MUSK, OUDH=OUD, PARFUME=PARFUM)
                  </label>
                  <input
                    type="text"
                    value={synTxt}
                    onChange={(e) => {
                      setSynTxt(e.target.value);
                      localStorage.setItem(SYN_KEY, e.target.value);
                    }}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-mahogany focus:outline-none focus:border-mahogany"
                  />
                </div>
              </div>

              {/* Paste Direct Table */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-mahogany uppercase tracking-wider">
                  Or Paste Excel Table directly (with headers):
                </label>
                <textarea
                  rows={3}
                  value={pastedList}
                  onChange={(e) => setPastedList(e.target.value)}
                  placeholder="Supp Code&#9;BRAND&#9;NAME&#9;ORG&#9;CN&#9;OLD CODE&#9;NEW CODE&#9;AED"
                  className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono text-mahogany focus:outline-none focus:border-mahogany"
                />
                <button
                  onClick={handlePastedListLoad}
                  disabled={!pastedList.trim()}
                  className="px-6 py-2 bg-mahogany text-cream font-bold text-xs uppercase tracking-wider rounded-xl hover:bg-black disabled:opacity-40 transition-colors"
                >
                  Load Pasted List
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pagination Controls (Top) */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm text-xs font-semibold">
          <div className="text-gray-500">
            Showing <span className="font-bold text-mahogany">{((safeCurrentPage - 1) * pageSize + 1).toLocaleString()}</span> – <span className="font-bold text-mahogany">{Math.min(safeCurrentPage * pageSize, totalItems).toLocaleString()}</span> of <span className="font-bold text-mahogany">{totalItems.toLocaleString()}</span> {viewMode === "g" ? "perfumes" : "rows"}
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage(1)}
              disabled={safeCurrentPage === 1}
              className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-mahogany hover:bg-gray-50 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              title="First Page"
            >
              «
            </button>
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={safeCurrentPage === 1}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-mahogany hover:bg-gray-50 disabled:opacity-30 disabled:pointer-events-none transition-colors"
            >
              <ChevronLeft size={14} />
              <span>Prev</span>
            </button>
            <span className="px-3 py-1 text-gray-700">
              Page <span className="font-bold text-mahogany">{safeCurrentPage}</span> of <span className="font-bold text-mahogany">{totalPages}</span>
            </span>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={safeCurrentPage >= totalPages}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-mahogany hover:bg-gray-50 disabled:opacity-30 disabled:pointer-events-none transition-colors"
            >
              <span>Next</span>
              <ChevronRight size={14} />
            </button>
            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={safeCurrentPage >= totalPages}
              className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-mahogany hover:bg-gray-50 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              title="Last Page"
            >
              »
            </button>
          </div>
        </div>
      )}

      {/* Main Results Display */}
      {viewMode === "g" ? (
        /* Grouped View */
        <div className="space-y-4">
          {totalItems === 0 ? (
            <div className="text-center py-16 bg-white rounded-3xl border border-gray-100">
              <p className="text-sm font-semibold text-gray-400">No matching perfumes found.</p>
            </div>
          ) : (
            paginatedGrouped.map((g, idx) => {
              const priceDisplay = !g.min
                ? 'Price not available'
                : g.min === g.max
                ? `${g.min.toLocaleString()} AED`
                : `${g.min.toLocaleString()} - ${g.max.toLocaleString()} AED`;

              // Bucket rows by quality tier
              const tierBuckets: SupplierRow[][] = [[], [], [], [], [], [], []];
              g.rows.forEach(r => {
                tierBuckets[getTierIndex(r)].push(r);
              });

              return (
                <details
                  key={g.key || idx}
                  className="group bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden transition-all duration-200"
                  open={totalItems <= 2 || unmatchedOnly}
                >
                  <summary className="p-5 md:p-6 flex items-center justify-between gap-4 cursor-pointer hover:bg-gray-50/50 transition-colors list-none">
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      {g.pid ? (
                        <img
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          src={`https://fimgs.net/mdimg/perfume/375x500.${g.pid}.jpg`}
                          onError={(e) => {
                            const img = e.target as HTMLImageElement;
                            if (img.src.includes('/375x500.')) {
                              // Fall back to medium thumb
                              img.src = `https://fimgs.net/mdimg/perfume/m.${g.pid}.jpg`;
                            } else if (img.src.includes('/m.')) {
                              // Try avif format if jpeg was not found
                              img.src = `https://fimgs.net/mdimg/perfume-thumbs/dark-375x500.${g.pid}.avif`;
                            } else {
                              img.style.display = 'none';
                              if (img.nextElementSibling) {
                                (img.nextElementSibling as HTMLElement).style.display = 'flex';
                              }
                            }
                          }}
                          alt={g.title}
                          className="w-12 h-16 object-contain rounded-xl bg-gray-50 p-1 flex-shrink-0 border border-gray-100"
                        />
                      ) : null}
                      <div
                        className={`w-12 h-16 rounded-xl bg-mahogany/5 items-center justify-center text-mahogany font-serif font-bold text-lg flex-shrink-0 ${
                          g.pid ? 'hidden' : 'flex'
                        }`}
                      >
                        {g.title.charAt(0) || "P"}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-serif font-bold text-base md:text-lg text-mahogany truncate">
                            {g.title}
                          </h4>
                          {g.isUnmatched && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                              Missing URL
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-400 font-medium truncate mt-0.5">
                          {g.isUnmatched ? (
                            `URL not found • ${g.rows.map(r => r.brand).filter(Boolean)[0] || "-"}`
                          ) : (
                            `${g.brandName}${getGroupMetaString(g)} • ${g.rows.length} supplier/variant${g.rows.length > 1 ? 's' : ''}`
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="text-right flex-shrink-0 flex items-center gap-4">
                      <div>
                        <span className="text-base md:text-lg font-bold text-mahogany font-serif block">
                          {priceDisplay}
                        </span>
                        <span className="text-[10px] uppercase font-bold text-gray-400">Lowest to Highest</span>
                      </div>
                      <ChevronRight size={18} className="text-gray-400 transition-transform group-open:rotate-90" />
                    </div>
                  </summary>

                  <div className="px-5 md:px-6 pb-6 pt-2 border-t border-gray-100 space-y-4">
                    {/* Linked URL banner with Unlink / Remove button */}
                    {!g.isUnmatched && g.linkedUrl && (
                      <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span className="font-bold text-emerald-900">🔗 Linked URL:</span>
                          <a
                            href={g.linkedUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-700 hover:text-emerald-950 underline truncate font-mono text-[11px]"
                            title={g.linkedUrl}
                          >
                            {g.linkedUrl}
                          </a>
                        </div>
                        <button
                          onClick={() => {
                            if (confirm(`Remove this URL link ("${g.linkedUrl}") from the Master list and unlink all matching entries?`)) {
                              handleRemoveUrl(g.linkedUrl!);
                            }
                          }}
                          className="px-3 py-1 bg-red-100 hover:bg-red-200 text-red-800 font-bold rounded-lg text-[10px] uppercase transition-colors flex items-center gap-1 flex-shrink-0"
                          title="Remove this URL and unlink"
                        >
                          <X size={12} />
                          <span>Unlink / Remove URL</span>
                        </button>
                      </div>
                    )}

                    {/* Unmatched row URL box */}
                    {g.isUnmatched && (
                      <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl flex flex-wrap items-center gap-2 text-xs">
                        <span className="text-amber-800 font-bold">⚠️ URL not linked:</span>
                        <a
                          href={`https://www.google.com/search?q=${encodeURIComponent(`fragrantica ${g.brandName} ${g.title}`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 py-1 text-[11px] font-semibold text-gray-700 hover:text-mahogany bg-white border border-amber-200 rounded flex items-center gap-1"
                        >
                          <Search size={11} />
                          <span>Fragrantica</span>
                        </a>
                        <a
                          href={`https://www.google.com/search?q=${encodeURIComponent(`parfumo ${g.brandName} ${g.title}`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 py-1 text-[11px] font-semibold text-amber-800 hover:text-amber-950 bg-amber-100/60 border border-amber-200 rounded flex items-center gap-1"
                        >
                          <Search size={11} />
                          <span>Parfumo</span>
                        </a>
                        <input
                          id={`grp-inp-${idx}`}
                          type="text"
                          placeholder="Paste Fragrantica or Parfumo URL here"
                          className="flex-1 min-w-[200px] px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              handleAddGroupUrl(g.key, (e.target as HTMLInputElement).value.trim());
                              (e.target as HTMLInputElement).value = "";
                            }
                          }}
                        />
                        <button
                          onClick={() => {
                            const inp = document.getElementById(`grp-inp-${idx}`) as HTMLInputElement;
                            if (inp) {
                              handleAddGroupUrl(g.key, inp.value.trim());
                              inp.value = "";
                            }
                          }}
                          className="px-4 py-1.5 bg-mahogany text-cream font-bold rounded-lg text-[10px] uppercase hover:bg-black transition-colors"
                        >
                          Add URL
                        </button>
                      </div>
                    )}

                    {/* Tier breakdowns */}
                    <div className="space-y-3">
                      {tierBuckets.map((bucketRows, tierIndex) => {
                        if (!bucketRows.length) return null;
                        const prices = bucketRows.map(r => r.aed).filter(Boolean);
                        const minP = prices.length ? Math.min(...prices) : 0;
                        const maxP = prices.length ? Math.max(...prices) : 0;
                        bucketRows.sort((p, q) => ((p._v || "") < (q._v || "") ? -1 : (p._v || "") > (q._v || "") ? 1 : 0) || ((p.aed || 1e9) - (q.aed || 1e9)));

                        return (
                          <div key={tierIndex} className="bg-gray-50/60 rounded-2xl p-4 border border-gray-100 space-y-2">
                            <div className="flex items-center justify-between text-xs font-bold text-mahogany uppercase tracking-wider pb-1 border-b border-gray-200/60">
                              <span>{TQ2[tierIndex][0]} ({bucketRows.length})</span>
                              <span>{minP ? (minP === maxP ? `${minP.toLocaleString()} AED` : `${minP.toLocaleString()} - ${maxP.toLocaleString()} AED`) : "Price not available"}</span>
                            </div>

                            <div className="divide-y divide-gray-100">
                              {bucketRows.map((r, rIdx) => {
                                const isLowest = bucketRows.length > 1 && minP > 0 && r.aed === minP;
                                const displayName = nameMode === "l" && r._t ? r._t : r.name;
                                return (
                                  <div key={rIdx} className="py-2 flex items-center justify-between gap-4 text-xs">
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-bold text-mahogany">{displayName}</span>
                                        {r.cn && <span className="text-gray-400">({r.cn})</span>}
                                        <span className="px-2 py-0.5 rounded-md bg-mahogany/10 text-mahogany font-bold text-[10px]">
                                          {r.sup}
                                        </span>
                                        {r.org && (
                                          <span className="px-1.5 py-0.5 rounded text-[10px] text-gray-500 bg-gray-200/70">
                                            ORG {r.org}
                                          </span>
                                        )}
                                        {r.nw && r.nw !== "-" && (
                                          <span className="text-[10px] text-gray-400 font-mono">
                                            New {r.nw}
                                          </span>
                                        )}
                                        {r.old && r.old !== "-" && (
                                          <span className="text-[10px] text-gray-400 font-mono">
                                            Old {r.old}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    <div className="text-right flex-shrink-0">
                                      <span className={`font-bold font-serif text-sm ${isLowest ? 'text-emerald-700' : 'text-mahogany'}`}>
                                        {isLowest && <span className="text-[10px] mr-1">▼ LOWEST</span>}
                                        {r.aed ? `${r.aed.toLocaleString()} AED` : <span className="text-xs font-sans font-medium text-gray-400">Price not available</span>}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </details>
              );
            })
          )}
        </div>
      ) : (
        /* Flat List View */
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-100 text-xs font-bold text-gray-400 uppercase tracking-wider flex justify-between">
            <span>Name & Supplier Data ({filteredList.length.toLocaleString()} total)</span>
            <span>Price (AED)</span>
          </div>
          <div className="divide-y divide-gray-100">
            {paginatedFlat.map((x, idx) => (
              <div key={idx} className="p-4 flex items-center justify-between gap-4 hover:bg-gray-50/50 transition-colors">
                <div className="min-w-0">
                  <div className="font-bold text-mahogany text-sm">{x.name}</div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    {x.brand} {x.cn ? `• ${x.cn}` : ""}
                  </div>
                  <div className="flex items-center gap-2 mt-2 flex-wrap text-[10px]">
                    <span className="px-2 py-0.5 rounded-full bg-mahogany/10 text-mahogany font-bold">
                      {x.sup}
                    </span>
                    {x.org && <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">ORG {x.org}</span>}
                    {x.nw && <span className="text-gray-400 font-mono">New {x.nw}</span>}
                    {x.old && x.old !== "-" && <span className="text-gray-400 font-mono">Old {x.old}</span>}
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <span className="text-base font-serif font-bold text-mahogany block">
                    {x.aed ? x.aed.toLocaleString() : <span className="text-xs font-sans font-medium text-gray-400">Price not available</span>}
                  </span>
                  {x.aed ? <span className="text-[10px] font-bold text-gray-400 uppercase">AED</span> : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pagination Controls (Bottom) */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm text-xs font-semibold">
          <div className="text-gray-500">
            Page <span className="font-bold text-mahogany">{safeCurrentPage}</span> of <span className="font-bold text-mahogany">{totalPages}</span> ({totalItems.toLocaleString()} total {viewMode === "g" ? "perfumes" : "rows"})
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => {
                setCurrentPage(1);
                window.scrollTo({ top: 300, behavior: 'smooth' });
              }}
              disabled={safeCurrentPage === 1}
              className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-mahogany hover:bg-gray-50 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              title="First Page"
            >
              «
            </button>
            <button
              onClick={() => {
                setCurrentPage(p => Math.max(1, p - 1));
                window.scrollTo({ top: 300, behavior: 'smooth' });
              }}
              disabled={safeCurrentPage === 1}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-mahogany hover:bg-gray-50 disabled:opacity-30 disabled:pointer-events-none transition-colors"
            >
              <ChevronLeft size={14} />
              <span>Prev</span>
            </button>
            <span className="px-3 py-1 text-gray-700">
              Page <span className="font-bold text-mahogany">{safeCurrentPage}</span> of <span className="font-bold text-mahogany">{totalPages}</span>
            </span>
            <button
              onClick={() => {
                setCurrentPage(p => Math.min(totalPages, p + 1));
                window.scrollTo({ top: 300, behavior: 'smooth' });
              }}
              disabled={safeCurrentPage >= totalPages}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-mahogany hover:bg-gray-50 disabled:opacity-30 disabled:pointer-events-none transition-colors"
            >
              <span>Next</span>
              <ChevronRight size={14} />
            </button>
            <button
              onClick={() => {
                setCurrentPage(totalPages);
                window.scrollTo({ top: 300, behavior: 'smooth' });
              }}
              disabled={safeCurrentPage >= totalPages}
              className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-mahogany hover:bg-gray-50 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              title="Last Page"
            >
              »
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
