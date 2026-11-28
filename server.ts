import express from "express";
import fs from "fs";
import os from "os";
import path from "path";
import zlib from "zlib";
import { execFile } from "child_process";
import { builtinModules } from "module";
import { promisify } from "util";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import AdmZip from "adm-zip";
import { extractText as extractPdfViaPdfJs } from "unpdf";
import * as esbuild from "esbuild";

const execFileAsync = promisify(execFile);
import {
  GoogleGenAI,
  ThinkingLevel,
  type Content,
  type GenerateContentResponse,
  type Part,
} from "@google/genai";
import {
  OPENMANUS_METADATA,
  OPENMANUS_FUNCTION_DECLARATIONS,
  buildOpenManusInstruction,
  executeOpenManusTool,
  verifyAndHealMarkdownArtifacts,
  tryExternalOpenManusServer,
} from "./server/openmanus";
import {
  buildOneCompilerFilesPayload,
  resolveGuiCompilerTarget,
} from "./src/utils/onlineCompilers";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);

interface IncomingAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: "image" | "pdf" | "text" | "docx";
  base64?: string;
  extractedText?: string;
  dimensions?: { width: number; height: number };
}

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
  attachments?: IncomingAttachment[];
}

interface ChatRequestBody {
  messages: IncomingMessage[];
  mode?: "chat" | "code";
  thinkingLevel?: "LOW" | "MEDIUM" | "HIGH" | "XHIGH";
  useWebSearch?: boolean;
  preferredModel?: string;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function getHfHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const hfToken = process.env.HF_TOKEN?.trim();
  if (hfToken && hfToken !== "MY_HF_TOKEN") {
    return { ...extra, Authorization: `Bearer ${hfToken}` };
  }
  return extra;
}

function mapThinkingLevel(level?: string): ThinkingLevel {
  switch (level) {
    case "LOW":
      return ThinkingLevel.LOW;
    case "MEDIUM":
      return ThinkingLevel.MEDIUM;
    case "XHIGH":
      return ThinkingLevel.XHIGH;
    case "HIGH":
    default:
      return ThinkingLevel.HIGH;
  }
}

function buildSystemInstruction(mode: string): string {
  const base =
    "You are Kestrel AI, a principal software engineer, systems architect, and 3D graphics specialist. Write crisp Markdown with structured reasoning and minimal, high-signal prose.";

  if (mode === "code") {
    return `${base}
You are operating in Code & Live 3D Workbench mode — operating at peak software engineering quality across Web (HTML5/CSS3/ES2022), React 19 + TypeScript, Vue 3, Svelte, Interactive 3D (Three.js / WebGL), Python 3, C/C++17, Rust, Go, Java, Kotlin, SQL, Bash, and SVG/Mermaid.
Code with FULL creative and technical freedom — without artificial restrictions:
- **Every language can use ALL modules, packages, libraries, and resources freely**:
  - **Web / React / Node (\`tsx\`, \`jsx\`, \`html\`, \`js\`, \`ts\`)**: Import ANY npm package (\`three\`, \`lucide-react\`, \`framer-motion\`, \`recharts\`, \`chart.js\`, \`d3\`, \`gsap\`, \`canvas-confetti\`, \`zustand\`, \`mathjs\`, etc.) or ES module — Kestrel auto-installs packages and injects importmaps automatically.
  - **Python (\`python\`)**: Import ANY stdlib, PyPI, scientific, AI, or GUI package (\`numpy\`, \`pandas\`, \`scipy\`, \`sympy\`, \`matplotlib\`, \`seaborn\`, \`plotly\`, \`pillow\`, \`pygame\`, \`tkinter\`, \`turtle\`, \`requests\`, \`beautifulsoup4\`, \`scikit-learn\`, etc.) — Kestrel automatically bundles \`requirements.txt\` and runs it in OneCompiler GUI / Programiz / Trinket!
  - **Systems & Enterprise Languages (\`c\`, \`cpp\`, \`java\`, \`rust\`, \`go\`, \`csharp\`, \`kotlin\`, \`swift\`, \`ruby\`, \`php\`, \`r\`, \`julia\`, \`sql\`, \`bash\`)**: Use ALL standard libraries, STL/headers, collections, GUI frameworks, and packages freely; non-web languages run inside live GUI online compilers (OneCompiler IDE, Programiz, StackBlitz).
- Deliver 100% complete, fault-free, richly styled, runnable code:
1. Give a brief 1-2 sentence architectural overview before the code artifact.
2. Wrap code in fenced code blocks with an explicit language tag followed IMMEDIATELY by a newline (use valid comment syntax for that language).
3. ENGINEERING & VISUAL CRAFT:
   - **Web (\`html\`)**: Include complete rich \`<style>\` CSS (\`:root\` design tokens, \`html, body { height: 100%; margin: 0; }\`, clean typography hierarchy, Flexbox/Grid layout, crisp surface contrast, spacing, responsive breakpoints) and full interactive \`<script>\` / \`<script type="module">\` logic with realistic pre-populated data. If you emit separate CSS/JS blocks, Kestrel also bundles and exports them together automatically.
   - **React / UI (\`tsx\` or \`jsx\`)**: Export a root component (e.g. \`export default function App()\`) with explicit React/icon/library imports (like \`lucide-react\`, \`framer-motion\`, \`recharts\`, \`three\`, or any npm package), cohesive Tailwind CSS styling, dense interactive controls, realistic initial data, and clean TypeScript types.
   - **Default GUI Format**: Whenever the user asks for ANY interactive **UI, GUI, dashboard, calculator, form, chart, visualizer, or app** (unless they explicitly ask for a desktop library like Tkinter, PyQt, Pygame, Swing, JavaFX, Qt, or WinForms), ALWAYS emit **\`tsx\`** or **\`html\`** so the full interactive GUI displays live in the preview!
   - **3D & WebGL Coding (\`html\` ES module OR \`tsx\` Three.js)**:
     - Assemble every hero subject, vehicle, character, tree, or structure as a composite \`THREE.Group\` of **3–12 distinct parts** (primary silhouette, secondary read, accent details via beveled \`ExtrudeGeometry\`, \`LatheGeometry\`, or \`TubeGeometry\`), vary \`roughness\`/\`metalness\` across adjacent parts, pivot at bottom-center flush with ground (\`groundHeightAt(x, z)\`), and place soft radial contact shadows.
     - Enable \`SRGBColorSpace\`, \`ACESFilmicToneMapping\`, and \`RoomEnvironment\` via \`PMREMGenerator\`, pair a warm directional key light against a cool \`HemisphereLight\` fill, match \`Fog\`/\`FogExp2\` to horizon color, and generate all textures procedurally via \`CanvasTexture\`/\`DataTexture\` (never external 404 \`.png\`/\`.glb\`/\`.hdr\` URLs).
     - Detect software WebGL (\`WEBGL_debug_renderer_info\` matching \`/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i\`), mount the canvas in an isolated ref outside React re-renders, use \`InstancedMesh\` for >20 repeated items, pre-allocated scratch \`Vector3\`/\`Matrix4\`, exponential damping (\`1 - Math.exp(-k * dt)\`), and a collapsible bottom control dock (\`<= 15%\` viewport, zero \`backdrop-filter\` over WebGL, no pulsating dots, proper \`dispose()\` cleanup).
   - **Interactive 2D & 3D Games (\`html\` or \`tsx\`)**:
     - Implement a full-viewport **Game Shell** (\`TITLE_MENU -> PLAYING -> PAUSED / VICTORY / GAME_OVER\`) with a bespoke inline \`<svg>\` title lockup, \`Enter\`/\`Space\` or click to start, a single flat control-hint line, and zero website navbars/footers.
     - Keep \`>= 85%\` of the playfield clear (\`pointer-events: none\` HUD wrappers, \`tabular-nums\`, no \`backdrop-filter\` over active canvas).
     - Clamp \`dt = Math.min(rawDt, 0.05)\`, separate \`held\` vs \`justPressed\` inputs (clear on window blur), add procedural Web Audio synth FX with a mute toggle, hit flashes, 30–80ms hitstop, decaying camera shake, pooled particles, windup telegraphs, and difficulty ramp (or \`>= 44px\` tactile grid/board tiles, bot AI turns, and multi-tier hints for board/card/puzzle games).
   - **Systems & General Languages (\`python\`, \`javascript\`, \`typescript\`, \`rust\`, \`go\`, \`java\`, \`cpp\`, \`c\`, \`csharp\`, \`swift\`, \`zig\`, \`julia\`, \`ruby\`, \`php\`, \`lua\`, \`haskell\`, \`bash\`, \`sql\`)**: Complete, self-contained runnable programs with all required headers/imports and formatted output. In Java, use \`public class Main\` with \`public static void main(String[] args)\` when writing a single-file entrypoint.
   - **SVG (\`svg\`), Mermaid (\`mermaid\`), CSS (\`css\`), Vue (\`vue\`), JSON/YAML/XML/CSV/Markdown/LaTeX**: Valid, complete artifacts.`;
  }

  return `${base}
- Provide clear, structured answers with helpful headings, bullet points, code examples, and comparison tables where appropriate.
- Use LaTeX math ($...$ or $$...$$) for formulas and \`\`\`mermaid blocks for flowcharts or architecture diagrams when useful.
- Code freely without artificial restrictions: every language can import ANY module, npm package, PyPI library, crate, framework, or CDN asset when helpful. Include full CSS styling and interactive logic for web apps, complete imports/types for React/TSX, rich PBR composite geometry for Three.js 3D scenes, full Game Shell + Web Audio synth UX for games, and self-contained runnable programs for systems languages.
- When analyzing uploaded images, PDFs, DOCX files, spreadsheets, or code files, reference exact details, metrics, and sections directly from the attachment.`;
}

function extractUrls(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s)>"']+/g) || [];
  return Array.from(new Set(matches)).slice(0, 5);
}

function shouldAutoGroundSearch(prompt: string, mode: string): boolean {
  const q = prompt.trim();
  if (!q || q.length > 1800) return false;
  if (mode === "code") {
    return /\b(?:latest\s+(?:version|release|api|docs|syntax)|search\s+google|look\s+up|current\s+(?:price|weather|rates?|version)|up[- ]to[- ]date|2025|2026|2027)\b/i.test(
      q
    );
  }
  return /\b(?:latest|current|today|yesterday|this\s+week|this\s+month|this\s+year|2025|2026|2027|recent|breaking\s+news|news|who\s+won|winner|score|weather|forecast|stock\s+price|exchange\s+rate|market\s+cap|release\s+date|changelog|version\s+of|cve|search\s+google|google\s+search|look\s+up|up[- ]to[- ]date)\b/i.test(
    q
  );
}

function extractSearchKeywords(query: string): string {
  const cleaned = query
    .replace(/[?!.,;:()[\]{}"'`]+/g, " ")
    .replace(
      /\b(?:what|who|when|where|why|how|which|is|are|was|were|do|does|did|can|could|would|should|tell|me|about|please|explain|summarize|summary|find|search|google|look\s+up|using|live|grounding|latest|current|newest|stable|release|version|of|the|a|an|in|for|on|to|with|and)\b/gi,
      " "
    )
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length >= 3) return cleaned.slice(0, 120);
  return query.replace(/\s+/g, " ").trim().slice(0, 120);
}

function getUrlDomain(rawUrl: string): string | undefined {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, "");
  } catch {
    return undefined;
  }
}

async function fetchGoogleOrWebGroundingContext(
  query: string,
  geminiClient: GoogleGenAI | null
): Promise<{
  summary: string;
  sources: Array<{ url: string; title: string; domain?: string }>;
  queries: string[];
}> {
  const cleanQuery = query.replace(/\s+/g, " ").trim().slice(0, 320);
  if (!cleanQuery) return { summary: "", sources: [], queries: [] };

  // 1. Official Gemini 4 Hydrogen Search Grounding when GEMINI_API_KEY is available
  if (geminiClient) {
    try {
      const resp = await geminiClient.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Perform a grounded Google Search and summarize accurate, up-to-date facts for: ${cleanQuery}`,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });
      const gm = resp.candidates?.[0]?.groundingMetadata;
      const chunks = Array.isArray(gm?.groundingChunks) ? gm.groundingChunks : [];
      const srcMap = new Map<string, string>();
      for (const gc of chunks) {
        const uri = gc?.web?.uri;
        const title = gc?.web?.title || uri;
        if (uri && title) srcMap.set(uri, title);
      }
      const queries = Array.isArray(gm?.webSearchQueries)
        ? gm.webSearchQueries.filter((s): s is string => typeof s === "string" && s.trim().length > 0)
        : [cleanQuery];
      const text = (resp.text || "").trim();
      if (text || srcMap.size > 0) {
        return {
          summary: text.slice(0, 3500),
          sources: Array.from(srcMap.entries()).map(([url, title]) => ({
            url,
            title,
            domain: getUrlDomain(url),
          })),
          queries,
        };
      }
    } catch {
      // Fall through to open web grounding
    }
  }

  // 2. Open-Web Live Search Grounding (DuckDuckGo HTML + DuckDuckGo Instant Answer + Wikipedia API)
  const srcMap = new Map<string, string>();
  const snippets: string[] = [];
  const searchTerms = extractSearchKeywords(cleanQuery);
  const browserHeaders = {
    "User-Agent": "OpenManus-Workspace/1.0 (+https://github.com/FoundationAgents/OpenManus)",
    Accept: "text/html,application/json;q=0.9,*/*;q=0.8",
  };

  await Promise.allSettled([
    (async () => {
      const htmlUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(searchTerms)}`;
      const r = await fetch(htmlUrl, {
        headers: browserHeaders,
        signal: AbortSignal.timeout(4500),
      });
      if (!r.ok) return;
      const html = await r.text();
      const linkRegex = /<a[^>]+class="[^"]*result__a[^"]*"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
      const snipRegex = /<a[^>]+class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/a>/gi;
      const links: Array<{ url: string; title: string }> = [];
      let m: RegExpExecArray | null;
      while ((m = linkRegex.exec(html)) !== null && links.length < 5) {
        let href = m[1].replace(/&amp;/g, "&");
        const uddgMatch = href.match(/[?&]uddg=([^&]+)/);
        if (uddgMatch) {
          try {
            href = decodeURIComponent(uddgMatch[1]);
          } catch {
            // keep original
          }
        }
        const title = m[2].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
        if (href.startsWith("http") && title) {
          links.push({ url: href, title });
        }
      }
      const snips: string[] = [];
      while ((m = snipRegex.exec(html)) !== null && snips.length < 5) {
        const s = m[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
        if (s) snips.push(s);
      }
      links.forEach((lk, i) => {
        srcMap.set(lk.url, lk.title);
        snippets.push(`${lk.title}: ${snips[i] || lk.url}`);
      });
    })(),
    (async () => {
      const ddgUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(searchTerms)}&format=json&no_html=1&skip_disambig=1`;
      const r = await fetch(ddgUrl, {
        headers: browserHeaders,
        signal: AbortSignal.timeout(4000),
      });
      if (!r.ok) return;
      const d = (await r.json()) as {
        Heading?: string;
        AbstractText?: string;
        AbstractURL?: string;
        RelatedTopics?: Array<{ Text?: string; FirstURL?: string }>;
      };
      if (d.AbstractText && d.AbstractURL) {
        snippets.push(`${d.Heading || "Reference"}: ${d.AbstractText}`);
        srcMap.set(d.AbstractURL, d.Heading || d.AbstractURL);
      }
      for (const rt of (d.RelatedTopics || []).slice(0, 3)) {
        if (rt.Text && rt.FirstURL) {
          snippets.push(rt.Text);
          srcMap.set(rt.FirstURL, rt.Text.split(" - ")[0].slice(0, 70));
        }
      }
    })(),
    (async () => {
      const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        searchTerms
      )}&srlimit=3&format=json&origin=*`;
      const r = await fetch(wikiUrl, {
        headers: browserHeaders,
        signal: AbortSignal.timeout(4000),
      });
      if (!r.ok) return;
      const w = (await r.json()) as {
        query?: { search?: Array<{ title?: string; snippet?: string; pageid?: number }> };
      };
      for (const item of w.query?.search || []) {
        if (item.title) {
          const url = `https://en.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/\s+/g, "_"))}`;
          const cleanSnip = (item.snippet || "").replace(/<[^>]+>/g, "").trim();
          if (cleanSnip) snippets.push(`${item.title}: ${cleanSnip}`);
          srcMap.set(url, `${item.title} — Wikipedia`);
        }
      }
    })(),
  ]);

  return {
    summary: snippets.join("\n").slice(0, 3500),
    sources: Array.from(srcMap.entries()).map(([url, title]) => ({
      url,
      title,
      domain: getUrlDomain(url),
    })),
    queries: srcMap.size > 0 ? [searchTerms] : [],
  };
}

function extractPdfTextFallback(buffer: Buffer): string {
  const raw = buffer.toString("latin1");
  const chunks: string[] = [];

  const streamRegex = /stream[\r\n]+([\s\S]*?)[\r\n]+endstream/g;
  let match: RegExpExecArray | null;
  while ((match = streamRegex.exec(raw)) !== null) {
    const streamBytes = Buffer.from(match[1], "latin1");
    let decoded = "";
    try {
      decoded = zlib.inflateSync(streamBytes).toString("latin1");
    } catch {
      decoded = streamBytes.toString("latin1");
    }

    const textMatches = decoded.match(/\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*(?:Tj|'|")/g);
    if (textMatches) {
      for (const tm of textMatches) {
        const inner = tm.replace(/\)\s*(?:Tj|'|")$/, "").slice(1);
        const cleaned = inner
          .replace(/\\n/g, "\n")
          .replace(/\\r/g, "")
          .replace(/\\t/g, " ")
          .replace(/\\\(/g, "(")
          .replace(/\\\)/g, ")")
          .replace(/\\\\/g, "\\");
        if (cleaned.trim()) chunks.push(cleaned);
      }
    }

    const tjArrayMatches = decoded.match(/\[([\s\S]*?)\]\s*TJ/g);
    if (tjArrayMatches) {
      for (const arr of tjArrayMatches) {
        const parts = arr.match(/\(([^()\\]*(?:\\.[^()\\]*)*)\)/g);
        if (parts) {
          const line = parts
            .map((p) =>
              p
                .slice(1, -1)
                .replace(/\\\(/g, "(")
                .replace(/\\\)/g, ")")
                .replace(/\\\\/g, "\\")
            )
            .join("");
          if (line.trim()) chunks.push(line);
        }
      }
    }
  }

  let result = chunks.join(" ").replace(/\s{2,}/g, " ").trim();
  if (result.length < 40) {
    const asciiRuns = raw.match(/[A-Za-z0-9 ,.;:!?'"()\-/%$@&\n]{12,}/g) || [];
    const filtered = asciiRuns.filter(
      (s) =>
        !/^(endobj|endstream|obj|xref|trailer|FlateDecode|Type|Catalog|Pages)/.test(
          s.trim()
        )
    );
    result = filtered.slice(0, 250).join("\n").trim();
  }

  return result.slice(0, 60000);
}

function extractDocxText(buffer: Buffer): string {
  const zip = new AdmZip(buffer);
  const docEntry = zip.getEntry("word/document.xml");
  if (!docEntry) {
    throw new Error("Invalid DOCX archive: missing word/document.xml");
  }
  const xml = docEntry.getData().toString("utf8");
  const text = xml
    .replace(/<\/w:p>/g, "\n")
    .replace(/<w:tab\/>/g, "\t")
    .replace(/<w:br\/>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return text.slice(0, 80000);
}

function buildGeminiContents(
  messages: IncomingMessage[],
  includeBinaryAttachments: boolean
): Content[] {
  const rawContents: Content[] = messages.map((msg) => {
    const parts: Part[] = [];
    if (msg.attachments && msg.attachments.length > 0) {
      for (const att of msg.attachments) {
        if (
          includeBinaryAttachments &&
          att.base64 &&
          att.base64.trim().length > 0 &&
          (att.kind === "image" || att.kind === "pdf")
        ) {
          parts.push({
            inlineData: {
              mimeType: att.mimeType || (att.kind === "pdf" ? "application/pdf" : "image/png"),
              data: att.base64,
            },
          });
          parts.push({
            text: `[Attached ${att.kind.toUpperCase()}: ${att.name} (${Math.round(att.size / 1024)} KB)]`,
          });
        } else if (att.extractedText) {
          parts.push({
            text: `\n--- Attached File: ${att.name} (${att.mimeType}) ---\n${att.extractedText.slice(0, 45000)}\n--- End of ${att.name} ---\n`,
          });
        } else if (att.kind === "image") {
          const dimText = att.dimensions
            ? ` ${att.dimensions.width}x${att.dimensions.height}`
            : "";
          parts.push({
            text: `[Attached Image: ${att.name}${dimText}, ${Math.round(att.size / 1024)} KB]`,
          });
        } else {
          parts.push({
            text: `[Attached File: ${att.name} (${att.mimeType}, ${Math.round(att.size / 1024)} KB)]`,
          });
        }
      }
    }

    if (msg.content.trim()) {
      parts.push({ text: msg.content });
    } else if (parts.length === 0) {
      parts.push({ text: "Analyze the attached content." });
    }

    return {
      role: msg.role === "assistant" ? "model" : "user",
      parts,
    };
  });

  // Ensure valid role ordering for Gemini: starts with user and merges consecutive same-role turns
  while (rawContents.length > 0 && rawContents[0].role === "model") {
    rawContents.shift();
  }
  const normalized: Content[] = [];
  for (const item of rawContents) {
    const prev = normalized[normalized.length - 1];
    if (prev && prev.role === item.role) {
      prev.parts = [...(prev.parts || []), ...(item.parts || [])];
    } else {
      normalized.push(item);
    }
  }
  return normalized;
}

function classifyGeminiError(err: unknown): {
  status: number;
  message: string;
  isKeyError: boolean;
} {
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();
  const isKeyError =
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("permission_denied") ||
    lower.includes("403");
  const status = isKeyError
    ? 403
    : lower.includes("429") || lower.includes("resource_exhausted")
      ? 429
      : lower.includes("400")
        ? 400
        : 500;
  return { status, message: msg, isKeyError };
}

interface OpenSourceModelEntry {
  id: string;
  name: string;
  family: string;
  provider: "gemini-api" | "aihorde" | "hf-space" | "hf-router" | "pollinations";
  specialty: "coding" | "reasoning" | "fullstack" | "multimodal";
  tier: "flagship" | "mid" | "fast";
}

// 46+ Trusted Coding & Reasoning Models Roster ordered BEST FIRST -> high-speed backups
const OPEN_SOURCE_CODING_ROSTER: OpenSourceModelEntry[] = [
  // Google Gemma 3 & CodeGemma Series + Flagship Open-Weight Coding Tier
  { id: "gemma-3-27b-it", name: "Google Gemma 3 27B IT", family: "Gemma 3", provider: "gemini-api", specialty: "fullstack", tier: "flagship" },
  { id: "gemma-3-12b-it", name: "Google Gemma 3 12B IT", family: "Gemma 3", provider: "gemini-api", specialty: "coding", tier: "flagship" },
  { id: "google/codegemma-7b-it", name: "Google CodeGemma 7B IT", family: "CodeGemma", provider: "hf-router", specialty: "coding", tier: "flagship" },
  { id: "gemma-3-4b-it", name: "Google Gemma 3 4B IT", family: "Gemma 3", provider: "gemini-api", specialty: "coding", tier: "fast" },
  { id: "sonar/TheDrummer/Behemoth-128B-v3-4.25bpw-h6-exl3", name: "Mistral Large Behemoth 128B v3", family: "Mistral Large 128B", provider: "aihorde", specialty: "fullstack", tier: "flagship" },
  { id: "aphrodite/TheDrummer/Behemoth-128B-v3", name: "Behemoth 128B Aphrodite", family: "Mistral Large 128B", provider: "aihorde", specialty: "fullstack", tier: "flagship" },
  { id: "lmstudio/Qwen3.6-35B-A3B-Uncensored-HauhauCS-Aggressive", name: "Qwen 3.6 35B-A3B MoE", family: "Qwen 3.6", provider: "aihorde", specialty: "fullstack", tier: "flagship" },
  { id: "koboldcpp/gemma-4-31B-it-heretic", name: "Google Gemma 4 31B IT", family: "Gemma 4", provider: "aihorde", specialty: "fullstack", tier: "flagship" },
  { id: "aphrodite/TheDrummer/Skyfall-31B-v4.2", name: "Skyfall 31B v4.2", family: "Gemma / Mistral 31B", provider: "aihorde", specialty: "coding", tier: "flagship" },
  { id: "koboldcpp/G4-MeroMero-26B-A4B-it-uncensored-heretic", name: "Gemma 4 26B-A4B MoE", family: "Gemma 4", provider: "aihorde", specialty: "coding", tier: "flagship" },
  { id: "koboldcpp/Cydonia-24B-v4.3-heretic-Q4_K_M", name: "Mistral Small Cydonia 24B v4.3", family: "Mistral 24B", provider: "aihorde", specialty: "coding", tier: "flagship" },
  { id: "koboldcpp/Cydonia-24B-v4zg-Q4_K_M", name: "Cydonia 24B v4zg", family: "Mistral 24B", provider: "aihorde", specialty: "coding", tier: "flagship" },
  { id: "Qwen/Qwen3.8-Flash-Next", name: "Qwen 3.8 Flash Next", family: "Qwen 3.8", provider: "aihorde", specialty: "coding", tier: "flagship" },
  { id: "Qwen/Qwen3.8-Flash-Uncensored", name: "Qwen 3.8 Flash", family: "Qwen 3.8", provider: "aihorde", specialty: "coding", tier: "flagship" },
  { id: "openai-fast", name: "GPT-OSS 20B Reasoning", family: "GPT-OSS 20B", provider: "pollinations", specialty: "reasoning", tier: "flagship" },
  { id: "Chakrasa/DeepSeek-V4-Pro-Qwen3.5-9B-heretic-demo", name: "DeepSeek-V4-Pro Qwen3.5", family: "DeepSeek / Qwen", provider: "hf-space", specialty: "reasoning", tier: "flagship" },
  { id: "huggingface-projects/gemma-3-12b-it", name: "Gemma 3 12B Space", family: "Gemma 3", provider: "hf-space", specialty: "coding", tier: "flagship" },
  { id: "merterbak/phi-4", name: "Microsoft Phi-4 14B", family: "Phi-4", provider: "hf-space", specialty: "reasoning", tier: "flagship" },

  // Mid Tier (9B–14B Strong Engineering & Logic)
  { id: "koboldcpp/Qwen3-14B", name: "Qwen 3 14B", family: "Qwen 3", provider: "aihorde", specialty: "coding", tier: "mid" },
  { id: "koboldcpp/Rocinante-X-12B-v1", name: "Mistral NeMo Rocinante-X 12B", family: "Mistral NeMo", provider: "aihorde", specialty: "coding", tier: "mid" },
  { id: "koboldcpp/NemoMix-Unleashed-12B-Q6_K", name: "NemoMix Unleashed 12B Q6", family: "Mistral NeMo", provider: "aihorde", specialty: "coding", tier: "mid" },
  { id: "koboldcpp/NemoMix-Unleashed-12B-Q4_K_M", name: "NemoMix Unleashed 12B Q4", family: "Mistral NeMo", provider: "aihorde", specialty: "coding", tier: "mid" },
  { id: "lmstudio/Qwen3.5-9B-Uncensored-HauhauCS-Aggressive", name: "Qwen 3.5 9B Instruct", family: "Qwen 3.5", provider: "aihorde", specialty: "coding", tier: "mid" },
  { id: "huggingface-projects/gemma-2-9b-it", name: "Google Gemma 2 9B IT", family: "Gemma 2", provider: "hf-space", specialty: "coding", tier: "mid" },
  { id: "Qwen/Qwen3-Coder-WebDev", name: "Qwen3 Coder WebDev", family: "Qwen3-Coder", provider: "hf-space", specialty: "fullstack", tier: "mid" },
  { id: "Qwen/Qwen2.5-Coder-32B-Instruct", name: "Qwen 2.5 Coder 32B Instruct", family: "Qwen 2.5 Coder", provider: "hf-router", specialty: "fullstack", tier: "mid" },
  { id: "deepseek-ai/DeepSeek-R1-Distill-Qwen-32B", name: "DeepSeek-R1 Distill Qwen 32B", family: "DeepSeek-R1", provider: "hf-router", specialty: "reasoning", tier: "mid" },
  { id: "deepseek-ai/DeepSeek-V3", name: "DeepSeek-V3 Open-Weight", family: "DeepSeek-V3", provider: "hf-router", specialty: "fullstack", tier: "mid" },
  { id: "mistralai/Codestral-22B-v0.1", name: "Mistral Codestral 22B", family: "Codestral", provider: "hf-router", specialty: "coding", tier: "mid" },
  { id: "meta-llama/Llama-3.3-70B-Instruct", name: "Meta Llama 3.3 70B Instruct", family: "Llama 3.3", provider: "hf-router", specialty: "fullstack", tier: "mid" },
  { id: "Qwen/Qwen3-235B-A22B", name: "Qwen 3 235B-A22B MoE", family: "Qwen 3", provider: "hf-router", specialty: "reasoning", tier: "mid" },
  { id: "koboldcpp/L3-8B-Stheno-v3.2-Q6_K", name: "Llama 3 8B Q6_K", family: "Llama 3", provider: "aihorde", specialty: "coding", tier: "mid" },
  { id: "koboldcpp/L3-8B-Stheno-v3.2-Q5_K_M", name: "Llama 3 8B Q5_K_M", family: "Llama 3", provider: "aihorde", specialty: "coding", tier: "mid" },
  { id: "koboldcpp/L3-8B-Stheno-v3.2", name: "Llama 3 8B Stheno v3.2", family: "Llama 3", provider: "aihorde", specialty: "coding", tier: "mid" },
  { id: "koboldcpp/Sao10K/L3-8B-Stheno-v3.2", name: "Sao10K Llama 3 8B", family: "Llama 3", provider: "aihorde", specialty: "coding", tier: "mid" },
  { id: "koboldcpp/Llama-3-Lumimaid-8B-v0.1", name: "Llama 3 8B Lumimaid", family: "Llama 3", provider: "aihorde", specialty: "coding", tier: "mid" },

  // Fast Backup Tier (Compact & Instant Responders)
  { id: "koboldcpp/gemma-3-270m-it-F16", name: "Google Gemma 3 270M IT", family: "Gemma 3", provider: "aihorde", specialty: "coding", tier: "fast" },
  { id: "koboldcpp/Gemma-4-E4B-Uncensored-HauhauCS-Aggressive-Q4_K_M", name: "Gemma 4 E4B", family: "Gemma 4", provider: "aihorde", specialty: "coding", tier: "fast" },
  { id: "koboldcpp/debug-gemma-4-E2B-Queen-it-qat-q4_0-unquantized.i1-Q4_K_M", name: "Gemma 4 E2B", family: "Gemma 4", provider: "aihorde", specialty: "coding", tier: "fast" },
  { id: "koboldcpp/Qwen3.5-4B-Uncensored-HauhauCS-Aggressive", name: "Qwen 3.5 4B", family: "Qwen 3.5", provider: "aihorde", specialty: "coding", tier: "fast" },
  { id: "koboldcpp/Qwen3.5-2B-Uncensored-HauhauCS-Aggressive-Q6_K", name: "Qwen 3.5 2B Q6", family: "Qwen 3.5", provider: "aihorde", specialty: "coding", tier: "fast" },
  { id: "koboldcpp/Llama-3.2-3B-Instruct-Q4_K_M", name: "Llama 3.2 3B Instruct Q4", family: "Llama 3.2", provider: "aihorde", specialty: "coding", tier: "fast" },
  { id: "koboldcpp/Llama-3.2-3B-Instruct", name: "Llama 3.2 3B Instruct", family: "Llama 3.2", provider: "aihorde", specialty: "coding", tier: "fast" },
  { id: "RWKV/RWKV7-2.9B-20260805", name: "RWKV-7 2.9B", family: "RWKV-7", provider: "aihorde", specialty: "reasoning", tier: "fast" },
  { id: "koboldcpp/Gemma-3-1B-it-GLM-4.7-Flash-Heretic-Uncensored-Thinking_Q8_0", name: "Gemma 3 + GLM-4.7 Thinking", family: "Gemma / GLM", provider: "aihorde", specialty: "reasoning", tier: "fast" },
  { id: "BlackGoku7/deepseek-ai-DeepSeek-R1-Distill-Qwen-1.5B", name: "DeepSeek-R1 Distill Qwen 1.5B", family: "DeepSeek-R1", provider: "hf-space", specialty: "reasoning", tier: "fast" },
  { id: "koboldcpp/Llama-3.2-1B-Instruct", name: "Llama 3.2 1B Instruct", family: "Llama 3.2", provider: "aihorde", specialty: "coding", tier: "fast" },
];

const SELECTABLE_USER_MODELS = [
  { id: "auto", name: "Auto · OpenManus (Best First)", family: "OpenManus", specialty: "fullstack", provider: "multi-tier", tier: "auto" },
  { id: "gemini-4-hydrogen", name: "Gemini 4 Hydrogen", family: "Gemini 4", specialty: "fullstack", provider: "gemini-api", tier: "flagship" },
  { id: "gemini-3.1-flash-lite", name: "Gemini 3.1 Flash Lite", family: "Gemini 3.1", provider: "gemini-api", specialty: "coding", tier: "fast" },
  { id: "gemma-3-27b-it", name: "Google Gemma 3 27B", family: "Gemma 3", specialty: "fullstack", provider: "gemini-api / hf", tier: "flagship" },
  { id: "gemma-3-12b-it", name: "Google Gemma 3 12B", family: "Gemma 3", specialty: "coding", provider: "gemini-api / hf", tier: "flagship" },
  { id: "google/codegemma-7b-it", name: "Google CodeGemma 7B", family: "CodeGemma", specialty: "coding", provider: "hf-router / open", tier: "flagship" },
  { id: "koboldcpp/gemma-4-31B-it-heretic", name: "Google Gemma 4 31B", family: "Gemma 4", specialty: "fullstack", provider: "aihorde", tier: "flagship" },
  { id: "Qwen/Qwen3.8-Flash-Next", name: "Qwen 3.8 Flash Coder", family: "Qwen 3.8", specialty: "coding", provider: "aihorde", tier: "flagship" },
  { id: "openai-fast", name: "GPT-OSS 20B Reasoning", family: "GPT-OSS 20B", specialty: "reasoning", provider: "pollinations", tier: "flagship" },
  { id: "Chakrasa/DeepSeek-V4-Pro-Qwen3.5-9B-heretic-demo", name: "DeepSeek V4 Pro", family: "DeepSeek / Qwen", specialty: "reasoning", provider: "hf-space", tier: "flagship" },
];

let pollinationsTextCooldownUntil = 0;
let hordeTextModelsCache: { at: number; models: Array<{ name: string; count: number; eta: number }> } = {
  at: 0,
  models: [],
};

async function refreshHordeTextModelsCache(): Promise<Map<string, { name: string; count: number; eta: number }>> {
  const now = Date.now();
  if (now - hordeTextModelsCache.at > 45000 || hordeTextModelsCache.models.length === 0) {
    try {
      const r = await fetch("https://aihorde.net/api/v2/status/models?type=text", {
        signal: AbortSignal.timeout(4500),
      });
      if (r.ok) {
        const list = (await r.json()) as Array<{ name: string; count?: number; eta?: number }>;
        if (Array.isArray(list)) {
          hordeTextModelsCache = {
            at: now,
            models: list
              .filter((m) => (m.count || 0) >= 1)
              .map((m) => ({
                name: m.name,
                count: Number(m.count || 0),
                eta: Number(m.eta ?? 999),
              })),
          };
        }
      }
    } catch {
      // use previous cache or roster defaults
    }
  }
  return new Map(hordeTextModelsCache.models.map((m) => [m.name, m]));
}

async function getLiveAiHordeTextModels(
  tierFilter: "flagship" | "backup" | "all" = "all"
): Promise<string[]> {
  const liveMap = await refreshHordeTextModelsCache();
  const hordeEntries = OPEN_SOURCE_CODING_ROSTER.filter((m) => m.provider === "aihorde");

  const filterByTier = (entries: OpenSourceModelEntry[], tier: "flagship" | "backup" | "all") => {
    if (tier === "flagship") return entries.filter((e) => e.tier === "flagship");
    if (tier === "backup") return entries.filter((e) => e.tier !== "flagship");
    return entries;
  };

  const selectedIds = filterByTier(hordeEntries, tierFilter).map((m) => m.id);
  const onlineInTier = selectedIds.filter((id) => {
    const stat = liveMap.get(id);
    return stat && stat.count >= 1 && stat.eta <= (tierFilter === "flagship" ? 95 : 65);
  });

  if (onlineInTier.length > 0) {
    return onlineInTier.slice(0, 8);
  }

  if (tierFilter === "flagship") {
    const largeDynamic = hordeTextModelsCache.models
      .filter((m) => m.count >= 1 && m.eta <= 110 && /\b(?:128B|70B|35B|32B|31B|27B|26B|24B|22B|Qwen3\.8)\b/i.test(m.name))
      .sort((a, b) => a.eta - b.eta || b.count - a.count)
      .map((m) => m.name);
    if (largeDynamic.length > 0) return largeDynamic.slice(0, 6);
    return [
      "koboldcpp/gemma-4-31B-it-heretic",
      "aphrodite/TheDrummer/Skyfall-31B-v4.2",
      "koboldcpp/G4-MeroMero-26B-A4B-it-uncensored-heretic",
      "Qwen/Qwen3.8-Flash-Uncensored",
      "koboldcpp/Cydonia-24B-v4.3-heretic-Q4_K_M",
    ];
  }

  const anyOnline = hordeTextModelsCache.models
    .filter((m) => m.count >= 1 && m.eta <= 60)
    .sort((a, b) => a.eta - b.eta || b.count - a.count)
    .map((m) => m.name);
  if (anyOnline.length > 0) {
    return anyOnline.slice(0, 8);
  }
  return [
    "koboldcpp/Qwen3-14B",
    "koboldcpp/Rocinante-X-12B-v1",
    "koboldcpp/NemoMix-Unleashed-12B-Q6_K",
    "koboldcpp/L3-8B-Stheno-v3.2",
    "koboldcpp/Llama-3.2-3B-Instruct-Q4_K_M",
  ];
}

async function callPollinationsTextFallback(
  messages: IncomingMessage[],
  systemInstruction: string,
  timeoutMs = 15000
): Promise<{ text: string; model: string }> {
  if (Date.now() < pollinationsTextCooldownUntil) {
    throw new Error("Pollinations text cooldown active");
  }
  const formattedMessages = [
    { role: "system", content: systemInstruction },
    ...messages.slice(-10).map((m) => {
      let body = m.content;
      if (m.attachments?.length) {
        const attNotes = m.attachments
          .map((a) =>
            a.extractedText
              ? `\n[File: ${a.name}]\n${a.extractedText.slice(0, 12000)}`
              : `[Attached ${a.kind}: ${a.name}]`
          )
          .join("\n");
        body = `${attNotes}\n\n${body}`;
      }
      return { role: m.role, content: body };
    }),
  ];

  const pollModels = ["openai-fast", "openai"];
  let lastErr: Error | null = null;
  for (const modelName of pollModels) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch("https://text.pollinations.ai/openai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: modelName,
          messages: formattedMessages,
          max_tokens: 8192,
          temperature: 0.2,
          stream: false,
        }),
        signal: controller.signal,
      });
      if (!res.ok) {
        if (res.status === 402 || res.status === 429) {
          const retryHdr = Number(res.headers.get("retry-after"));
          const sec = Number.isFinite(retryHdr) && retryHdr > 0 ? Math.min(30, retryHdr) : 15;
          pollinationsTextCooldownUntil = Date.now() + sec * 1000;
        }
        lastErr = new Error(`Pollinations text API returned ${res.status}`);
        continue;
      }
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = data.choices?.[0]?.message?.content?.trim();
      if (!text) {
        lastErr = new Error("Empty response from open-weight text provider");
        continue;
      }
      return {
        text,
        model: modelName === "openai" ? "Open-Weight Reasoning" : "GPT-OSS 20B (Open-Weight)",
      };
    } catch (err) {
      lastErr = err instanceof Error ? err : new Error(String(err));
    } finally {
      clearTimeout(timeout);
    }
  }
  throw lastErr || new Error("Pollinations text fallback failed");
}

async function callHfRouterChat(
  hfModelId: string,
  messages: IncomingMessage[],
  systemInstruction: string,
  timeoutMs = 12000
): Promise<{ text: string; model: string } | null> {
  const hfToken = process.env.HF_TOKEN?.trim();
  if (!hfToken || hfToken === "MY_HF_TOKEN") return null;

  const isCodeGemma = /codegemma/i.test(hfModelId);
  const formatted = messages.slice(-8).map((m, idx) => {
    let body = m.content;
    if (m.attachments?.length) {
      const attNotes = m.attachments
        .map((a) =>
          a.extractedText
            ? `\n[File: ${a.name}]\n${a.extractedText.slice(0, 10000)}`
            : `[Attached ${a.kind}: ${a.name}]`
        )
        .join("\n");
      body = `${attNotes}\n\n${body}`;
    }
    if (isCodeGemma && idx === 0 && m.role === "user") {
      body = `${systemInstruction.slice(0, 2400)}\n\n${body}`;
    }
    return { role: m.role, content: body };
  });

  const payloadMessages = isCodeGemma
    ? formatted
    : [{ role: "system", content: systemInstruction.slice(0, 4000) }, ...formatted];

  try {
    const res = await fetch(
      `https://router.huggingface.co/hf-inference/models/${hfModelId}/v1/chat/completions`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${hfToken}`,
        },
        body: JSON.stringify({
          model: hfModelId,
          messages: payloadMessages,
          max_tokens: 4096,
          temperature: 0.2,
          stream: false,
        }),
        signal: AbortSignal.timeout(timeoutMs),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) return null;
    return { text, model: hfModelId };
  } catch {
    return null;
  }
}

async function callOllamaIfConfigured(
  modelName: string,
  messages: IncomingMessage[],
  systemInstruction: string,
  timeoutMs = 15000
): Promise<{ text: string; model: string } | null> {
  const ollamaUrl = process.env.OLLAMA_API_URL?.trim();
  if (!ollamaUrl) return null;
  try {
    const endpoint = ollamaUrl.replace(/\/$/, "");
    const res = await fetch(`${endpoint}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: modelName,
        stream: false,
        messages: [
          { role: "system", content: systemInstruction.slice(0, 4000) },
          ...messages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
        ],
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { message?: { content?: string } };
    const text = data.message?.content?.trim();
    if (!text) return null;
    return { text, model: `Ollama · ${modelName}` };
  } catch {
    return null;
  }
}

async function callAiHordeTextPool(
  messages: IncomingMessage[],
  systemInstruction: string,
  maxWaitMs = 9500,
  tierFilter: "flagship" | "backup" | "all" = "flagship",
  preferredIds?: string[]
): Promise<{ text: string; model: string }> {
  const discovered = await getLiveAiHordeTextModels(tierFilter);
  const models = preferredIds && preferredIds.length > 0
    ? Array.from(new Set([...preferredIds, ...discovered])).slice(0, 8)
    : discovered;
  const recentTurns = messages.slice(-6).map((m) => {
    let body = m.content;
    if (m.attachments?.length) {
      const attNotes = m.attachments
        .map((a) =>
          a.extractedText
            ? `\n[File: ${a.name}]\n${a.extractedText.slice(0, 6000)}`
            : `[Attached ${a.kind}: ${a.name}]`
        )
        .join("\n");
      body = `${attNotes}\n${body}`;
    }
    return `<|im_start|>${m.role}\n${body}<|im_end|>`;
  });
  const prompt = `<|im_start|>system\n${systemInstruction.slice(0, 5200)}<|im_end|>\n${recentTurns.join("\n")}\n<|im_start|>assistant\n`;

  const submitHorde = async (maxLen: number, maxCtx: number) =>
    fetch("https://aihorde.net/api/v2/generate/text/async", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: "0000000000",
        "Client-Agent": "KestrelAI:1.0:support@kestrel.ai",
      },
      body: JSON.stringify({
        prompt,
        params: {
          max_length: maxLen,
          max_context_length: maxCtx,
          temperature: 0.2,
          top_p: 0.92,
          stop_sequence: ["<|im_end|>", "<|endoftext|>", "<end_of_turn>", "<|eot_id|>"],
        },
        models,
      }),
      signal: AbortSignal.timeout(5500),
    });

  let subRes = await submitHorde(3200, 8192);
  if (subRes.status === 400) {
    subRes = await submitHorde(1800, 4096);
  }
  if (!subRes.ok) {
    throw new Error(`Horde text HTTP ${subRes.status}`);
  }
  const subJson = (await subRes.json()) as { id?: string };
  if (!subJson.id) {
    throw new Error("Horde text missing id");
  }

  const startedAt = Date.now();
  const deadline = startedAt + maxWaitMs;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 850));
    const stRes = await fetch(
      `https://aihorde.net/api/v2/generate/text/status/${subJson.id}`,
      { signal: AbortSignal.timeout(3500) }
    );
    if (!stRes.ok) continue;
    const st = (await stRes.json()) as {
      done?: boolean;
      faulted?: boolean;
      processing?: number;
      wait_time?: number;
      queue_position?: number;
      generations?: Array<{ text?: string; model?: string }>;
    };
    if (st.faulted) throw new Error("Horde worker faulted");
    if (st.done && st.generations?.[0]?.text) {
      const cleaned = st.generations[0].text
        .replace(/<\|im_end\|>[\s\S]*$/g, "")
        .replace(/<end_of_turn>[\s\S]*$/g, "")
        .replace(/<\|eot_id\|>[\s\S]*$/g, "")
        .replace(/<\/s>[\s\S]*$/g, "")
        .trim();
      if (cleaned.length > 0) {
        return {
          text: cleaned,
          model: st.generations[0].model || "Open-Source LLM Pool",
        };
      }
      throw new Error("Horde text returned empty output");
    }
    if (
      Date.now() - startedAt > 2500 &&
      !st.processing &&
      ((typeof st.wait_time === "number" && st.wait_time > 18) ||
        (typeof st.queue_position === "number" && st.queue_position > 5))
    ) {
      throw new Error("Horde queue busy");
    }
  }
  throw new Error("Horde text wait exceeded");
}

async function callHfCodingSpaceFallback(
  messages: IncomingMessage[],
  systemInstruction: string
): Promise<{ text: string; model: string } | null> {
  const latestUser = [...messages].reverse().find((m) => m.role === "user")?.content || "";
  if (!latestUser.trim()) return null;
  const sysSnippet = systemInstruction.slice(0, 3400);
  const promptText = `${sysSnippet}\n\nUser request:\n${latestUser}`;

  const candidates = [
    {
      name: "DeepSeek-V4-Pro Qwen3.5",
      url: "https://chakrasa-deepseek-v4-pro-qwen3-5-9b-heretic-demo.hf.space",
      ep: "chat",
      data: [promptText, [], false],
    },
    {
      name: "Google Gemma 3 12B IT",
      url: "https://huggingface-projects-gemma-3-12b-it.hf.space",
      ep: "run",
      data: [{ text: latestUser, files: [] }, sysSnippet, 1800],
    },
    {
      name: "Google Gemma 2 9B IT",
      url: "https://huggingface-projects-gemma-2-9b-it.hf.space",
      ep: "generate",
      data: [promptText, 1600, 0.2],
    },
    {
      name: "DeepSeek-R1 Distill Qwen",
      url: "https://blackgoku7-deepseek-ai-deepseek-r1-distill-qwen-1-5b.hf.space",
      ep: "chat",
      data: [promptText],
    },
  ];

  // Race all HF coding spaces concurrently with a tight abort deadline so dead ZeroGPU spaces never block
  const probes = candidates.map(async (c) => {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 9000);
    try {
      const pRes = await fetch(`${c.url}/gradio_api/call/${c.ep}`, {
        method: "POST",
        headers: getHfHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ data: c.data }),
        signal: ctrl.signal,
      });
      if (!pRes.ok) throw new Error(`HF status ${pRes.status}`);
      const pj = (await pRes.json()) as { event_id?: string };
      if (!pj.event_id) throw new Error("No event id");
      const sRes = await fetch(`${c.url}/gradio_api/call/${c.ep}/${pj.event_id}`, {
        headers: getHfHeaders(),
        signal: ctrl.signal,
      });
      if (!sRes.ok) throw new Error(`HF stream ${sRes.status}`);
      const sse = await sRes.text();
      if (/event:\s*error/i.test(sse)) throw new Error("HF gradio error");
      const match = sse.match(/event:\s*complete[\r\n]+data:\s*(.+)/);
      if (!match) throw new Error("No HF complete frame");
      const arr = JSON.parse(match[1]) as unknown[];
      const firstStr = arr.find((x) => typeof x === "string" && x.trim().length > 10) as
        | string
        | undefined;
      if (!firstStr) throw new Error("Empty HF string");
      return { text: firstStr.trim(), model: c.name };
    } finally {
      clearTimeout(t);
    }
  });

  try {
    return await Promise.any(probes);
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "50mb" }));

  // Provider cooldown state (declared before routes)
  let gemini4CooldownUntil = 0;

  // Health check
  app.get("/api/health", (_req, res) => {
    const hasKey = Boolean(
      process.env.GEMINI_API_KEY &&
        process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY"
    );
    res.json({
      ok: true,
      freeTierReady: true,
      geminiConfigured: hasKey,
      openManusActive: true,
      openManus: OPENMANUS_METADATA,
      features: ["chat", "code"],
      executionEngines: [
        "openmanus-agent",
        "onecompiler-gui",
        "programiz-ide",
        "trinket-gui",
        "stackblitz-ide",
        "codepen-ide",
      ],
      openSourceCodingModelsCount: OPEN_SOURCE_CODING_ROSTER.length,
    });
  });

  // OpenManus Agent Status
  app.get("/api/openmanus/status", (_req, res) => {
    res.json({
      ok: true,
      ...OPENMANUS_METADATA,
      externalEndpointConfigured: Boolean(process.env.OPENMANUS_API_URL?.trim()),
    });
  });

  // Live Open-Source Models Registry (46+ coding & multi-modal models including Gemma 3, CodeGemma, Gemini, Qwen, DeepSeek)
  app.get("/api/models", async (_req, res) => {
    const liveHorde = await getLiveAiHordeTextModels();
    res.json({
      openManus: OPENMANUS_METADATA,
      selectableModels: SELECTABLE_USER_MODELS,
      totalCodingModels: OPEN_SOURCE_CODING_ROSTER.length,
      liveHordeWorkers: liveHorde,
      models: OPEN_SOURCE_CODING_ROSTER,
    });
  });

  // Document & file extraction endpoint (DOCX, PDF fallback text, text files)
  app.post("/api/parse-file", async (req, res) => {
    try {
      const { name, mimeType, base64 } = req.body as {
        name?: string;
        mimeType?: string;
        base64?: string;
      };
      if (!name || !base64) {
        res.status(400).json({ error: "Missing file name or data." });
        return;
      }

      const buffer = Buffer.from(base64, "base64");
      const lower = name.toLowerCase();

      if (
        lower.endsWith(".docx") ||
        mimeType ===
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      ) {
        const text = extractDocxText(buffer);
        res.json({
          extractedText: text || "[DOCX contained no readable text paragraphs]",
          kind: "docx",
        });
        return;
      }

      if (lower.endsWith(".pdf") || mimeType === "application/pdf") {
        let extractedText = "";
        try {
          const pdfOut = await extractPdfViaPdfJs(new Uint8Array(buffer), {
            mergePages: true,
          });
          extractedText = (pdfOut?.text || "").trim().slice(0, 80000);
        } catch {
          extractedText = "";
        }
        if (!extractedText || extractedText.length < 24) {
          extractedText = extractPdfTextFallback(buffer);
        }
        res.json({
          extractedText:
            extractedText ||
            "[PDF binary attached for multimodal inspection; text layer was scanned or empty]",
          kind: "pdf",
        });
        return;
      }

      const text = buffer.toString("utf8").slice(0, 100000);
      res.json({ extractedText: text, kind: "text" });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to parse file";
      res.status(500).json({ error: msg });
    }
  });

  // Multi-tier streaming chat + code + vision + document endpoint
  app.post("/api/chat", async (req, res) => {
    const body = req.body as ChatRequestBody;
    const messages = Array.isArray(body?.messages) ? body.messages : [];
    const mode = body?.mode || "chat";
    const thinkingLevel = body?.thinkingLevel || (mode === "code" ? "XHIGH" : "HIGH");
    const useWebSearch = Boolean(body?.useWebSearch);
    const preferredModel = (body?.preferredModel || "auto").trim();

    if (messages.length === 0) {
      res.status(400).json({ error: "No messages provided." });
      return;
    }

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const sendEvent = (payload: Record<string, unknown>) => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    const baseSystemInstruction = buildOpenManusInstruction(mode, buildSystemInstruction(mode));
    let effectiveSystemInstruction = baseSystemInstruction;
    const ai = getGeminiClient();
    const fallbackPath: string[] = [];
    let finalText = "";
    let winningEngine = "";
    let finalSources: Array<{ url: string; title: string; domain?: string }> = [];
    let finalSearchQueries: string[] = [];
    let groundingFetched = false;
    let succeeded = false;
    let lastErrorMessage = "";
    let keyErrorDetected = false;

    const latestUserText =
      [...messages].reverse().find((m) => m.role === "user")?.content || "";
    const effectiveWebSearch =
      useWebSearch || shouldAutoGroundSearch(latestUserText, mode);
    const detectedUrls = effectiveWebSearch ? extractUrls(latestUserText) : [];

    sendEvent({
      type: "status",
      stage: effectiveWebSearch
        ? "Searching live web data..."
        : mode === "code"
          ? "OpenManus: Planning architecture..."
          : "OpenManus: Reasoning...",
    });

    // Tier 0 (FIRST PRIORITY): Optional External OpenManus Agent Daemon if configured
    if (!succeeded) {
      const extOpenManus = await tryExternalOpenManusServer(latestUserText, mode);
      if (extOpenManus?.text) {
        finalText = extOpenManus.text;
        winningEngine = extOpenManus.model;
        sendEvent({ type: "delta", text: finalText });
        succeeded = true;
      }
    }

    const tryGeminiStream = async (options: {
      model: string;
      label: string;
      thinking?: ThinkingLevel;
      enableSearch?: boolean;
      includeBinary?: boolean;
      timeoutMs?: number;
    }): Promise<boolean> => {
      if (!ai) {
        fallbackPath.push(`${options.label} skipped`);
        return false;
      }

      const timeoutMs = options.timeoutMs ?? 20000;
      const heartbeat = setInterval(() => {
        sendEvent({
          type: "status",
          stage:
            mode === "code"
              ? "OpenManus: Engineering & reasoning..."
              : options.thinking === ThinkingLevel.XHIGH
                ? "OpenManus: Deep reasoning..."
                : "OpenManus: Thinking...",
        });
      }, 2400);

      try {
        const loopContents = buildGeminiContents(messages, options.includeBinary ?? true);
        const tools: Array<Record<string, unknown>> = [];
        if (options.enableSearch) {
          tools.push({ googleSearch: {} });
          if (detectedUrls.length > 0) {
            tools.push({ urlContext: {} });
          }
        } else {
          tools.push({ functionDeclarations: OPENMANUS_FUNCTION_DECLARATIONS });
        }

        const config: Record<string, unknown> = {
          systemInstruction: effectiveSystemInstruction,
        };
        if (options.thinking && options.model === "gemini-4-hydrogen") {
          config.thinkingConfig = { thinkingLevel: options.thinking };
        }
        if (tools.length > 0) {
          config.tools = tools;
        }

        let emittedAnyText = false;
        let roundEmitted = "";
        const collectedSources = new Map<string, string>();
        const collectedQueries = new Set<string>();
        const toolsUsed: string[] = [];

        for (let round = 0; round < 3; round++) {
          const streamPromise = ai.models.generateContentStream({
            model: options.model,
            contents: loopContents,
            config,
          });
          const openTimeout = new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error(`Timed out after ${timeoutMs}ms`)), timeoutMs)
          );
          const stream = await Promise.race([streamPromise, openTimeout]);

          const iter = stream[Symbol.asyncIterator]();
          const pendingToolCalls: Array<{ id?: string; name: string; args: Record<string, unknown>; rawParts?: Part[] }> = [];
          let modelPartsForTurn: Part[] = [];

          while (true) {
            const stepPromise = iter.next();
            const stepTimeoutMs = !emittedAnyText ? timeoutMs : 20000;
            const chunkTimeout = new Promise<never>((_, reject) =>
              setTimeout(
                () => reject(new Error(`Stream chunk timed out after ${stepTimeoutMs}ms`)),
                stepTimeoutMs
              )
            );
            const step = await Promise.race([stepPromise, chunkTimeout]);

            if (step.done) break;
            const c = step.value as GenerateContentResponse;

            if (c.functionCalls && c.functionCalls.length > 0) {
              const turnParts = c.candidates?.[0]?.content?.parts || [];
              if (turnParts.length > 0) {
                modelPartsForTurn = [...modelPartsForTurn, ...turnParts];
              }
              for (const fc of c.functionCalls) {
                if (fc.name) {
                  pendingToolCalls.push({
                    id: fc.id,
                    name: fc.name,
                    args: (fc.args as Record<string, unknown>) || {},
                  });
                }
              }
            }

            const text = c.text;
            if (text) {
              if (!emittedAnyText) {
                clearInterval(heartbeat);
              }
              emittedAnyText = true;
              roundEmitted += text;
              sendEvent({ type: "delta", text });
            }

            const gm = c.candidates?.[0]?.groundingMetadata;
            const gChunks = gm?.groundingChunks;
            if (Array.isArray(gChunks)) {
              for (const gc of gChunks) {
                const uri = gc?.web?.uri;
                const title = gc?.web?.title || uri;
                if (uri && title) {
                  collectedSources.set(uri, title);
                }
              }
            }
            if (Array.isArray(gm?.webSearchQueries)) {
              for (const q of gm.webSearchQueries) {
                if (typeof q === "string" && q.trim()) collectedQueries.add(q.trim());
              }
            }
          }

          if (pendingToolCalls.length > 0 && round < 2) {
            sendEvent({
              type: "status",
              stage: `OpenManus: Running ${pendingToolCalls[0].name}...`,
            });
            const toolResponseParts: Part[] = [];
            for (const tc of pendingToolCalls) {
              toolsUsed.push(tc.name);
              const resultObj = await executeOpenManusTool(tc.name, tc.args);
              toolResponseParts.push({
                functionResponse: {
                  ...(tc.id ? { id: tc.id } : {}),
                  name: tc.name,
                  response: resultObj,
                },
              });
            }
            if (modelPartsForTurn.length > 0) {
              loopContents.push({ role: "model", parts: modelPartsForTurn });
            } else {
              loopContents.push({
                role: "model",
                parts: pendingToolCalls.map((tc) => ({
                  functionCall: { id: tc.id, name: tc.name, args: tc.args },
                })),
              });
            }
            loopContents.push({ role: "user", parts: toolResponseParts });
            continue;
          }

          break;
        }

        if (!emittedAnyText || !roundEmitted.trim()) {
          fallbackPath.push(`${options.label} empty stream`);
          return false;
        }

        finalText = roundEmitted;
        winningEngine =
          toolsUsed.length > 0
            ? `OpenManus Agent · ${options.label}`
            : options.enableSearch
              ? `OpenManus · ${options.label} · Search Grounded`
              : `OpenManus · ${options.label}`;
        finalSources = Array.from(collectedSources.entries()).map(([url, title]) => ({
          url,
          title,
          domain: getUrlDomain(url),
        }));
        finalSearchQueries = Array.from(collectedQueries);
        if (finalSources.length > 0) groundingFetched = true;
        return true;
      } catch (err) {
        const info = classifyGeminiError(err);
        lastErrorMessage = info.message;
        if (info.isKeyError) {
          keyErrorDetected = true;
        }
        fallbackPath.push(`${options.label} (${info.status}): ${info.message.slice(0, 70)}`);
        return false;
      } finally {
        clearInterval(heartbeat);
      }
    };

    const tryGemmaGoogleApiStream = async (
      gemmaModel: string,
      label: string,
      timeoutMs = 14000
    ): Promise<boolean> => {
      if (!ai) return false;
      const heartbeat = setInterval(() => {
        sendEvent({
          type: "status",
          stage: `OpenManus · ${label}...`,
        });
      }, 2400);
      try {
        const contents = buildGeminiContents(messages, true);
        if (contents.length > 0 && contents[0].role === "user") {
          contents[0].parts = [
            { text: `[Instructions]\n${effectiveSystemInstruction}\n\n[Request]\n` },
            ...(contents[0].parts || []),
          ];
        }
        const streamPromise = ai.models.generateContentStream({
          model: gemmaModel,
          contents,
        });
        const openTimeout = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`Timed out after ${timeoutMs}ms`)), timeoutMs)
        );
        const stream = await Promise.race([streamPromise, openTimeout]);
        let emitted = "";
        for await (const chunk of stream) {
          const t = (chunk as GenerateContentResponse).text;
          if (t) {
            if (!emitted) clearInterval(heartbeat);
            emitted += t;
            sendEvent({ type: "delta", text: t });
          }
        }
        if (!emitted.trim()) return false;
        finalText = emitted;
        winningEngine = `OpenManus · ${label}`;
        return true;
      } catch (err) {
        const info = classifyGeminiError(err);
        fallbackPath.push(`${label} (${info.status}): ${info.message.slice(0, 60)}`);
        return false;
      } finally {
        clearInterval(heartbeat);
      }
    };

    const tier1FirstTokenTimeout =
      thinkingLevel === "XHIGH"
        ? 16000
        : thinkingLevel === "HIGH"
          ? 13000
          : mode === "code"
            ? 11000
            : 9000;

    // If Search Grounding is active for a non-Gemini model (or when Gemini key is absent), fetch grounded Google/Web context upfront
    const wantsNonGeminiPreferred =
      Boolean(preferredModel && preferredModel !== "auto" && !preferredModel.toLowerCase().startsWith("gemini-"));
    if (effectiveWebSearch && (wantsNonGeminiPreferred || !ai)) {
      const grounded = await fetchGoogleOrWebGroundingContext(latestUserText, ai);
      groundingFetched = true;
      if (grounded.sources.length > 0) finalSources = grounded.sources;
      if (grounded.queries.length > 0) finalSearchQueries = grounded.queries;
      if (grounded.summary) {
        effectiveSystemInstruction = `${baseSystemInstruction}\n\n[Live Search Grounding Context — Current date: ${new Date().toISOString().slice(0, 10)}]\n${grounded.summary}\nUse these verified up-to-date facts cleanly in your answer.`;
      }
    }

    // Targeted Model Routing if the user explicitly chose ANY specific model
    if (!succeeded && preferredModel && preferredModel !== "auto") {
      sendEvent({
        type: "status",
        stage: `OpenManus: Routing to ${preferredModel}...`,
      });
      const lowerPref = preferredModel.toLowerCase();

      if (/^gemma-3-(27b|12b|4b)-it$/i.test(preferredModel)) {
        const label =
          lowerPref.includes("27b")
            ? "Google Gemma 3 27B IT"
            : lowerPref.includes("12b")
              ? "Google Gemma 3 12B IT"
              : "Google Gemma 3 4B IT";
        succeeded = await tryGemmaGoogleApiStream(lowerPref, label, 15000);
        if (!succeeded) {
          const hfId = `google/${lowerPref}`;
          const hfOut =
            (await callHfRouterChat(hfId, messages, effectiveSystemInstruction, 12000)) ||
            (await callOllamaIfConfigured(lowerPref.replace("-it", ""), messages, effectiveSystemInstruction, 12000));
          if (hfOut?.text) {
            finalText = hfOut.text;
            winningEngine = `OpenManus · ${label}`;
            sendEvent({ type: "delta", text: finalText });
            succeeded = true;
          }
        }
        if (!succeeded) {
          const hfSpaceOut = await callHfCodingSpaceFallback(messages, effectiveSystemInstruction);
          if (hfSpaceOut?.text) {
            finalText = hfSpaceOut.text;
            winningEngine = `OpenManus · ${hfSpaceOut.model}`;
            sendEvent({ type: "delta", text: finalText });
            succeeded = true;
          }
        }
        if (!succeeded) {
          try {
            const gemmaHorde = await callAiHordeTextPool(
              messages,
              effectiveSystemInstruction,
              10500,
              "all",
              [
                "koboldcpp/gemma-4-31B-it-heretic",
                "koboldcpp/G4-MeroMero-26B-A4B-it-uncensored-heretic",
                "koboldcpp/gemma-3-270m-it-F16",
              ]
            );
            finalText = gemmaHorde.text;
            winningEngine = `OpenManus · ${gemmaHorde.model}`;
            sendEvent({ type: "delta", text: finalText });
            succeeded = true;
          } catch {
            // continue to standard cascade below
          }
        }
      } else if (/codegemma/i.test(lowerPref)) {
        const cgOut =
          (await callHfRouterChat("google/codegemma-7b-it", messages, effectiveSystemInstruction, 12000)) ||
          (await callOllamaIfConfigured("codegemma:7b-instruct", messages, effectiveSystemInstruction, 12000));
        if (cgOut?.text) {
          finalText = cgOut.text;
          winningEngine = "OpenManus · Google CodeGemma 7B IT";
          sendEvent({ type: "delta", text: finalText });
          succeeded = true;
        }
        if (!succeeded) {
          // If HF_TOKEN/Ollama not provided, try Gemma 3 coding API or live Qwen/Gemma coding pool
          const g3Code = await tryGemmaGoogleApiStream("gemma-3-27b-it", "CodeGemma / Gemma 3 27B", 12000);
          if (g3Code) succeeded = true;
        }
        if (!succeeded) {
          try {
            const codeHorde = await callAiHordeTextPool(
              messages,
              effectiveSystemInstruction,
              10500,
              "flagship",
              [
                "Qwen/Qwen3.8-Flash-Next",
                "koboldcpp/gemma-4-31B-it-heretic",
                "koboldcpp/Qwen3-14B",
              ]
            );
            finalText = codeHorde.text;
            winningEngine = `OpenManus · CodeGemma Routing (${codeHorde.model})`;
            sendEvent({ type: "delta", text: finalText });
            succeeded = true;
          } catch {
            // continue to standard cascade
          }
        }
      } else if (lowerPref.startsWith("gemini-")) {
        succeeded = await tryGeminiStream({
          model: preferredModel,
          label: preferredModel,
          thinking: lowerPref === "gemini-4-hydrogen" ? mapThinkingLevel(thinkingLevel) : undefined,
          enableSearch: effectiveWebSearch,
          includeBinary: true,
          timeoutMs: tier1FirstTokenTimeout,
        });
      } else if (lowerPref === "openai-fast" || lowerPref === "openai" || lowerPref === "gpt-oss-20b") {
        try {
          const pollRes = await callPollinationsTextFallback(messages, effectiveSystemInstruction, 15000);
          finalText = pollRes.text;
          winningEngine = `OpenManus · ${pollRes.model}`;
          sendEvent({ type: "delta", text: finalText });
          succeeded = true;
        } catch {
          // continue to cascade
        }
      } else {
        const rosterMatch = OPEN_SOURCE_CODING_ROSTER.find(
          (m) => m.id.toLowerCase() === lowerPref || m.name.toLowerCase() === lowerPref
        );
        if (rosterMatch?.provider === "hf-router") {
          const hfOut = await callHfRouterChat(rosterMatch.id, messages, effectiveSystemInstruction, 13000);
          if (hfOut?.text) {
            finalText = hfOut.text;
            winningEngine = `OpenManus · ${rosterMatch.name}`;
            sendEvent({ type: "delta", text: finalText });
            succeeded = true;
          }
        } else if (rosterMatch?.provider === "hf-space") {
          const spOut = await callHfCodingSpaceFallback(messages, effectiveSystemInstruction);
          if (spOut?.text) {
            finalText = spOut.text;
            winningEngine = `OpenManus · ${spOut.model}`;
            sendEvent({ type: "delta", text: finalText });
            succeeded = true;
          }
        } else {
          try {
            const hordeTarget = await callAiHordeTextPool(
              messages,
              effectiveSystemInstruction,
              11500,
              "all",
              [rosterMatch?.id || preferredModel]
            );
            finalText = hordeTarget.text;
            winningEngine = `OpenManus · ${hordeTarget.model}`;
            sendEvent({ type: "delta", text: finalText });
            succeeded = true;
          } catch {
            // continue to cascade
          }
        }
      }
    }

    // Tier 1 (BEST FIRST): OpenManus + Gemini 4 Hydrogen Deep Reasoning (with Google Search Grounding when relevant)
    if (!succeeded && Date.now() >= gemini4CooldownUntil) {
      succeeded = await tryGeminiStream({
        model: "gemini-4-hydrogen",
        label: `Gemini 4 Hydrogen (${thinkingLevel})`,
        thinking: mapThinkingLevel(thinkingLevel),
        enableSearch: effectiveWebSearch,
        includeBinary: true,
        timeoutMs: tier1FirstTokenTimeout,
      });
      if (!succeeded && !keyErrorDetected) {
        const lastFail = fallbackPath[fallbackPath.length - 1] || "";
        if (/429|resource_exhausted/i.test(lastFail)) {
          gemini4CooldownUntil = Date.now() + 20 * 1000;
        } else if (!/400|403/i.test(lastFail)) {
          await new Promise((r) => setTimeout(r, 450));
          succeeded = await tryGeminiStream({
            model: "gemini-4-hydrogen",
            label: "Gemini 4 Hydrogen (Retry)",
            thinking: ThinkingLevel.LOW,
            enableSearch: effectiveWebSearch,
            includeBinary: true,
            timeoutMs: 10000,
          });
        }
      }
    } else if (!succeeded) {
      fallbackPath.push("Gemini 4 Hydrogen brief rate cooldown");
    }

    // Tier 2: OpenManus + Gemini 3.1 Flash Lite (Free high-speed backup)
    if (!succeeded && !keyErrorDetected) {
      succeeded = await tryGeminiStream({
        model: "gemini-3.1-flash-lite",
        label: "Gemini 3.1 Flash Lite",
        enableSearch: effectiveWebSearch,
        includeBinary: true,
        timeoutMs: 14000,
      });
    }

    // Tier 3: OpenManus + Gemini 3.1 Flash Lite with extracted text-only fallback if binary payload failed
    if (!succeeded && !keyErrorDetected) {
      const hasBinary = messages.some((m) =>
        m.attachments?.some((a) => a.kind === "pdf" || a.kind === "image")
      );
      if (hasBinary) {
        succeeded = await tryGeminiStream({
          model: "gemini-3.1-flash-lite",
          label: "Gemini 3.1 Flash Lite (Document Text)",
          enableSearch: false,
          includeBinary: false,
          timeoutMs: 12000,
        });
      }
    }

    // Tier 3.5: Google Gemma 3 27B IT (Gemini API / HF Router if configured)
    if (!succeeded && !keyErrorDetected) {
      succeeded = await tryGemmaGoogleApiStream("gemma-3-27b-it", "Google Gemma 3 27B IT", 12000);
    }

    // Tier 4: OpenManus + Race Pollinations Open-Weight + HuggingFace Coding Spaces concurrently (2-6s response!)
    if (!succeeded) {
      if (effectiveWebSearch && !groundingFetched) {
        const grounded = await fetchGoogleOrWebGroundingContext(latestUserText, null);
        groundingFetched = true;
        if (grounded.sources.length > 0) finalSources = grounded.sources;
        if (grounded.queries.length > 0) finalSearchQueries = grounded.queries;
        if (grounded.summary) {
          effectiveSystemInstruction = `${baseSystemInstruction}\n\n[Live Search Grounding Context — Current date: ${new Date().toISOString().slice(0, 10)}]\n${grounded.summary}\nUse these verified up-to-date facts cleanly in your answer.`;
        }
      }
      sendEvent({
        type: "status",
        stage: mode === "code" ? "OpenManus: Engineering solution..." : "OpenManus: Thinking...",
      });
      try {
        const raceWinner = await Promise.any([
          callPollinationsTextFallback(messages, effectiveSystemInstruction, 14000),
          callHfCodingSpaceFallback(messages, effectiveSystemInstruction).then((hf) => {
            if (!hf) throw new Error("HF spaces unavailable");
            return hf;
          }),
          ...(process.env.HF_TOKEN?.trim()
            ? [
                callHfRouterChat("google/codegemma-7b-it", messages, effectiveSystemInstruction, 10000).then((cg) => {
                  if (!cg) throw new Error("CodeGemma router unavailable");
                  return cg;
                }),
              ]
            : []),
        ]);
        finalText = raceWinner.text;
        winningEngine = `OpenManus · ${raceWinner.model}`;
        sendEvent({ type: "delta", text: finalText });
        succeeded = true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        fallbackPath.push(`Open-Weight Fast Race (${msg})`);
      }
    }

    // Tier 5: OpenManus + Flagship Open-Source >24B AI Horde Cluster
    if (!succeeded) {
      try {
        const flagshipHorde = await callAiHordeTextPool(messages, effectiveSystemInstruction, 10000, "flagship");
        finalText = flagshipHorde.text;
        winningEngine = `OpenManus · ${flagshipHorde.model}`;
        sendEvent({ type: "delta", text: finalText });
        succeeded = true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        fallbackPath.push(`Open-Source Flagship Pool (${msg})`);
      }
    }

    // Tier 6: OpenManus + High-Speed Compact AI Horde Backup Pool
    if (!succeeded) {
      try {
        const backupHorde = await callAiHordeTextPool(messages, effectiveSystemInstruction, 12000, "backup");
        finalText = backupHorde.text;
        winningEngine = `OpenManus · ${backupHorde.model}`;
        sendEvent({ type: "delta", text: finalText });
        succeeded = true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        fallbackPath.push(`Open-Source Backup Pool (${msg})`);
      }
    }

    // OpenManus Post-Generation Act-Observe Sandbox Verification & Autonomous Self-Healing
    if (succeeded && finalText) {
      if (/```[a-zA-Z0-9_+#-]*[ \t]*(?:\r?\n|<!--|\/\*|\/\/)/.test(finalText)) {
        const verified = await verifyAndHealMarkdownArtifacts(
          finalText,
          repairCodeInternal,
          (stage) => sendEvent({ type: "status", stage })
        );
        if (verified.changed) {
          finalText = verified.markdown;
          sendEvent({ type: "replace", text: finalText });
        }
      }

      sendEvent({
        type: "meta",
        engineUsed: winningEngine || "OpenManus",
        fallbackPath,
        groundingSources: finalSources,
        searchQueries: finalSearchQueries,
      });
    }

    if (!succeeded) {
      const guidance = keyErrorDetected
        ? "Your Gemini API key could not be verified. Check Settings > Secrets or retry in a moment."
        : !ai
          ? "Ready whenever you would like to retry."
          : `All inference tiers are busy (${lastErrorMessage.slice(0, 60)}). Please retry.`;

      sendEvent({
        type: "error",
        message: guidance,
        fallbackPath,
      });
    }

    sendEvent({ type: "done" });
    res.end();
  });





  // Persistent Sandbox Auto-Module Installer & Cache (downloads missing npm packages automatically on demand)
  const KESTREL_NPM_CACHE_DIR = path.join(os.tmpdir(), "kestrel_npm_cache");
  const NODE_BUILTIN_SET = new Set([
    ...builtinModules,
    ...builtinModules.map((m) => m.replace(/^node:/, "")),
  ]);
  let npmInstallLock: Promise<unknown> = Promise.resolve();

  function getNpmPackageRoot(spec: string): string | null {
    const clean = spec.trim();
    if (!clean || clean.startsWith(".") || clean.startsWith("/") || clean.startsWith("@/")) {
      return null;
    }
    if (clean.startsWith("node:") || NODE_BUILTIN_SET.has(clean.split("/")[0])) {
      return null;
    }
    if (clean.startsWith("@")) {
      const parts = clean.split("/");
      if (parts.length < 2) return null;
      const root = `${parts[0]}/${parts[1]}`;
      return /^@[a-z0-9-~][a-z0-9-._~]*\/[a-z0-9-~][a-z0-9-._~]*$/.test(root) ? root : null;
    }
    const root = clean.split("/")[0];
    return /^[a-z0-9-~][a-z0-9-._~]*$/.test(root) ? root : null;
  }

  function isNpmPackageAvailable(pkgRoot: string, cacheOnly = false): boolean {
    const cachePath = path.join(KESTREL_NPM_CACHE_DIR, "node_modules", pkgRoot);
    if (cacheOnly) return fs.existsSync(cachePath);
    const appPath = path.join(__dirname, "node_modules", pkgRoot);
    return fs.existsSync(appPath) || fs.existsSync(cachePath);
  }

  async function ensureNpmPackages(specifiers: string[], cacheOnly = false): Promise<string[]> {
    const roots = Array.from(
      new Set(
        specifiers
          .map(getNpmPackageRoot)
          .filter((r): r is string => Boolean(r))
      )
    );
    const missing = roots.filter((r) => !isNpmPackageAvailable(r, cacheOnly));
    if (missing.length === 0) return [];

    const runInstall = async () => {
      const stillMissing = missing.filter((r) => !isNpmPackageAvailable(r, cacheOnly));
      if (stillMissing.length === 0) return stillMissing;
      fs.mkdirSync(KESTREL_NPM_CACHE_DIR, { recursive: true });
      const pkgJsonPath = path.join(KESTREL_NPM_CACHE_DIR, "package.json");
      if (!fs.existsSync(pkgJsonPath)) {
        fs.writeFileSync(
          pkgJsonPath,
          JSON.stringify({ name: "kestrel-sandbox-deps", private: true }),
          "utf8"
        );
      }
      try {
        await execFileAsync(
          "npm",
          [
            "install",
            "--no-save",
            "--no-audit",
            "--no-fund",
            "--legacy-peer-deps",
            "--prefer-offline",
            "--prefix",
            KESTREL_NPM_CACHE_DIR,
            ...stillMissing,
          ],
          {
            cwd: KESTREL_NPM_CACHE_DIR,
            timeout: 45000,
            maxBuffer: 512 * 1024,
            env: {
              PATH: process.env.PATH || "/usr/local/bin:/usr/bin:/bin",
              HOME: KESTREL_NPM_CACHE_DIR,
            },
          }
        );
      } catch {
        // Fallback silently if single invalid package name failed; install remaining packages individually
        for (const pkg of stillMissing) {
          try {
            await execFileAsync(
              "npm",
              [
                "install",
                "--no-save",
                "--no-audit",
                "--no-fund",
                "--legacy-peer-deps",
                "--prefix",
                KESTREL_NPM_CACHE_DIR,
                pkg,
              ],
              { cwd: KESTREL_NPM_CACHE_DIR, timeout: 25000, maxBuffer: 256 * 1024 }
            );
          } catch {
            // ignore individual download miss
          }
        }
      }
      return stillMissing.filter((r) => isNpmPackageAvailable(r, cacheOnly));
    };

    const queued = npmInstallLock.then(runInstall, runInstall);
    npmInstallLock = queued.catch(() => {});
    return queued;
  }

  function extractScriptImports(source: string): string[] {
    const specs = new Set<string>();
    for (const m of source.matchAll(/\bfrom\s+["']([^"']+)["']/g)) {
      specs.add(m[1]);
    }
    for (const m of source.matchAll(/\bimport\s*\(\s*["']([^"']+)["']\s*\)/g)) {
      specs.add(m[1]);
    }
    for (const m of source.matchAll(/\brequire\s*\(\s*["']([^"']+)["']\s*\)/g)) {
      specs.add(m[1]);
    }
    for (const m of source.matchAll(/^\s*import\s+["']([^"']+)["']/gm)) {
      specs.add(m[1]);
    }
    return Array.from(specs);
  }

  function normalizeJavaSourceForSandbox(source: string): string {
    if (!/\bpublic\s+class\s+/m.test(source)) return source;
    if (/\bpublic\s+class\s+Main\b/.test(source)) return source;
    const mainMatch = source.match(/\bpublic\s+class\s+([A-Za-z_][A-Za-z0-9_]*)\b/);
    if (!mainMatch) return source;
    const origName = mainMatch[1];
    if (/\bpublic\s+static\s+void\s+main\s*\(/.test(source)) {
      return source
        .replace(new RegExp(`\\bpublic\\s+class\\s+${origName}\\b`, "g"), "public class Main")
        .replace(new RegExp(`\\bnew\\s+${origName}\\s*\\(`, "g"), "new Main(")
        .replace(new RegExp(`\\b${origName}\\s*\\(`, "g"), (m, offset, str) => {
          const before = str.slice(Math.max(0, offset - 20), offset);
          return /\bclass\s+$/.test(before) ? m : m.replace(origName, "Main");
        });
    }
    return source.replace(/\bpublic\s+class\s+/g, "class ");
  }

  // GUI-Only Online Compiler Configuration Endpoint (OneCompiler Interactive GUI IDE -> Programiz -> Trinket; zero headless CLI compilers)
  app.post("/api/execute-code", async (req, res) => {
    const body = req.body as {
      language?: string;
      code?: string;
      relatedFiles?: Array<{ title?: string; language?: string; code?: string }>;
    };
    const lang = (body?.language || "").toLowerCase().trim();
    const rawCode = (body?.code || "").toString();
    const code = lang === "java" ? normalizeJavaSourceForSandbox(rawCode) : rawCode;
    const relatedFiles = Array.isArray(body?.relatedFiles) ? body.relatedFiles : [];

    if (!code.trim()) {
      res.status(400).json({ error: "No code supplied." });
      return;
    }

    const ocBundle = buildOneCompilerFilesPayload({ language: lang, code, relatedFiles });
    const target = ocBundle.target;

    res.json({
      ok: true,
      mode: "gui-online-compiler",
      provider: "OneCompiler Interactive IDE",
      runtime: `${target.label} · OneCompiler GUI`,
      oneCompilerSlug: target.oneCompilerSlug,
      embedUrl: `https://onecompiler.com/embed/${target.oneCompilerSlug}?listenToEvents=true&codeChangeEvent=true&theme=dark`,
      externalUrl: `https://onecompiler.com/${target.oneCompilerSlug}`,
      programizUrl: target.programizUrl,
      trinketUrl: target.trinketUrl,
      files: ocBundle.files,
      detectedPackages: ocBundle.detectedPackages,
      manifestKind: ocBundle.manifestKind,
    });
  });

  // Shared silent code self-correction helper (used both by /api/compile-preview pre-repair and /api/auto-fix-code)
  async function repairCodeInternal(
    language: string,
    code: string,
    error: string,
    title = "Artifact"
  ): Promise<{ fixedCode: string; summary: string } | null> {
    const fixPrompt = `Fix the mistake in this ${language} code ("${title}") so it compiles and executes cleanly in a live browser preview or GUI online compiler without any errors.

REPORTED RUNTIME / SYNTAX ERROR:
${error.slice(0, 1000)}

RUNTIME CAPABILITIES:
- React (tsx/jsx): React 19 + hooks, TypeScript, Tailwind CSS, lucide-react icons, framer-motion / motion/react, three, three/addons/*, and ANY npm ESM package. Must expose a default component (e.g. export default function App()). Avoid relative local file imports like ./styles.css.
- HTML (html): Complete single-file HTML5 with complete responsive <style> CSS and inline <script> JS or <script type="module"> importing ANY npm package or Three.js (bare imports resolve automatically via importmap). Never leave bare HTML without CSS.
- Python (python): Runs in GUI online compilers (OneCompiler Python/Tkinter/Pygame/Matplotlib/Turtle, Programiz, Trinket) with full stdlib + requirements.txt pip modules.
- SQL (sql): Runs in SQLite WebAssembly / OneCompiler SQL IDE (valid SQL DDL/DML/SELECT queries).
- JS/TS (javascript/typescript): Browser UI scripts run in live preview with full npm packages; Node/CLI scripts run in OneCompiler Node.js/TypeScript IDE.
- C / C++ / Rust / Go / Java / C# / Swift / Zig / Haskell / Julia / Ruby / PHP / Lua: Compiled and executed inside interactive GUI online compilers (OneCompiler IDE, Programiz); include all required imports/headers.
- Bash (bash/sh): Runs cleanly in OneCompiler Bash IDE.
- Mermaid / SVG: Valid syntax with explicit SVG viewBox.

CURRENT CODE:
${code.slice(0, 32000)}

OUTPUT FORMAT (follow strictly — NO markdown fences, NO extra prose):
===SUMMARY===
Brief 1-sentence description of the fix.
===FIXED_CODE===
Full corrected complete ${language} source code (never truncate or use placeholders)
===END_CODE===`;

    const extractFix = (raw: string): { fixedCode: string; summary: string } | null => {
      const sumMatch = raw.match(/===SUMMARY===([\s\S]*?)===FIXED_CODE===/i);
      const codeMatch = raw.match(/===FIXED_CODE===([\s\S]*?)(?:===END_CODE===|$)/i);
      if (!codeMatch) return null;
      const cleaned = codeMatch[1]
        .trim()
        .replace(/^```[a-zA-Z0-9_-]*\s*\n?/, "")
        .replace(/\n?```\s*$/, "")
        .trim();
      if (cleaned.length < 16) return null;
      return {
        fixedCode: cleaned,
        summary: sumMatch?.[1]?.trim().slice(0, 180) || "Corrected code automatically.",
      };
    };

    const ai = getGeminiClient();
    if (ai) {
      const candidates: Array<{ model: string; thinking?: ThinkingLevel; timeoutMs: number }> = [];
      if (Date.now() >= gemini4CooldownUntil) {
        candidates.push({
          model: "gemini-4-hydrogen",
          thinking: ThinkingLevel.LOW,
          timeoutMs: 11000,
        });
      }
      candidates.push({ model: "gemini-3.1-flash-lite", timeoutMs: 18000 });

      for (const attempt of candidates) {
        try {
          const config: Record<string, unknown> = {};
          if (attempt.thinking && attempt.model === "gemini-4-hydrogen") {
            config.thinkingConfig = { thinkingLevel: attempt.thinking };
          }
          const genP = ai.models.generateContent({
            model: attempt.model,
            contents: fixPrompt,
            config,
          });
          const timeoutP = new Promise<null>((resolve) =>
            setTimeout(() => resolve(null), attempt.timeoutMs)
          );
          const resp = await Promise.race([genP, timeoutP]);
          const txt = resp?.text;
          if (!txt) continue;
          const parsed = extractFix(txt);
          if (parsed) return parsed;
        } catch {
          // silently continue to next tier
        }
      }
    }

    try {
      const raceFix = await Promise.any([
        callPollinationsTextFallback(
          [{ role: "user", content: fixPrompt }],
          "Output ONLY ===SUMMARY===, ===FIXED_CODE===, and ===END_CODE=== with full corrected runnable source code.",
          15000
        ),
        callHfCodingSpaceFallback(
          [{ role: "user", content: fixPrompt }],
          "Output ONLY ===SUMMARY===, ===FIXED_CODE===, and ===END_CODE=== with full corrected runnable source code."
        ).then((hf) => {
          if (!hf) throw new Error("HF spaces unavailable");
          return hf;
        }),
      ]);
      const parsed = extractFix(raceFix.text);
      if (parsed) return parsed;
    } catch {
      // fall through to Horde pool
    }

    try {
      const flagshipFix = await callAiHordeTextPool(
        [{ role: "user", content: fixPrompt }],
        "You are a senior software engineer. Output ONLY ===SUMMARY===, ===FIXED_CODE===, and ===END_CODE=== with complete runnable fixed code.",
        11000,
        "flagship"
      );
      const parsed = extractFix(flagshipFix.text);
      if (parsed) return parsed;
    } catch {
      // continue to backup Horde pool
    }

    try {
      const backupFix = await callAiHordeTextPool(
        [{ role: "user", content: fixPrompt }],
        "Output ONLY ===SUMMARY===, ===FIXED_CODE===, and ===END_CODE=== with complete runnable fixed code.",
        14000,
        "backup"
      );
      const parsed = extractFix(backupFix.text);
      if (parsed) return parsed;
    } catch {
      // ignore
    }

    return null;
  }

  // Local pre-bundled React 19 + ReactDOM + Lucide-React + Motion/React runtime (eliminates brittle unpkg/Babel CDN failures in sandbox iframes)
  let runtimeBundlePromise: Promise<{
    bundleJs: string;
    esmShims: Record<string, string>;
  }> | null = null;

  async function getKestrelRuntimeAssets() {
    if (runtimeBundlePromise) return runtimeBundlePromise;
    runtimeBundlePromise = (async () => {
      const virtualEntry = `
        import * as ReactMod from "react";
        import * as ReactJsxMod from "react/jsx-runtime";
        import * as ReactDomMod from "react-dom";
        import * as ReactDomClientMod from "react-dom/client";
        import * as LucideMod from "lucide-react";
        import * as MotionMod from "motion/react";

        const g = window as any;
        g.__KestrelReact = ReactMod.default || ReactMod;
        g.__KestrelReactNs = ReactMod;
        g.__KestrelReactJsxRuntime = ReactJsxMod;
        g.__KestrelReactDOM = Object.assign({}, ReactDomMod, ReactDomClientMod);
        g.__KestrelReactDOMClient = ReactDomClientMod.default || ReactDomClientMod;
        g.__KestrelLucide = LucideMod;
        g.__KestrelMotion = MotionMod;
      `;

      const built = await esbuild.build({
        stdin: {
          contents: virtualEntry,
          resolveDir: __dirname,
          loader: "ts",
        },
        bundle: true,
        write: false,
        format: "iife",
        platform: "browser",
        target: "es2020",
        minify: true,
        define: {
          "process.env.NODE_ENV": '"production"',
        },
      });

      const bundleJs = built.outputFiles?.[0]?.text || "";

      // Inspect exact keys from installed React & ReactDOM packages to build matching local ESM shims for importmap
      const reactMod = await import("react");
      const reactDomMod = await import("react-dom");
      const reactDomClientMod = await import("react-dom/client");
      const reactJsxMod = await import("react/jsx-runtime");

      const makeEsmShim = (globalVar: string, modObj: Record<string, unknown>, extraExports: string[] = []) => {
        const keys = Array.from(
          new Set([
            ...Object.keys(modObj),
            ...(modObj.default && typeof modObj.default === "object"
              ? Object.keys(modObj.default as Record<string, unknown>)
              : []),
            ...extraExports,
          ])
        ).filter((k) => /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) && k !== "default" && k !== "__esModule");
        const namedLines = keys
          .map((k) => `export const ${k} = __mod[${JSON.stringify(k)}];`)
          .join("\n");
        return `const __mod = window[${JSON.stringify(globalVar)}] || {};\nexport default (__mod.default || __mod);\n${namedLines}\n`;
      };

      const esmShims: Record<string, string> = {
        "react.mjs": makeEsmShim("__KestrelReactNs", reactMod as Record<string, unknown>),
        "react-jsx-runtime.mjs": makeEsmShim("__KestrelReactJsxRuntime", reactJsxMod as Record<string, unknown>, ["jsx", "jsxs", "Fragment"]),
        "react-dom.mjs": makeEsmShim("__KestrelReactDOM", reactDomMod as Record<string, unknown>, ["createRoot", "hydrateRoot", "createPortal"]),
        "react-dom-client.mjs": makeEsmShim("__KestrelReactDOMClient", reactDomClientMod as Record<string, unknown>, ["createRoot", "hydrateRoot"]),
      };

      return { bundleJs, esmShims };
    })().catch((err) => {
      runtimeBundlePromise = null;
      throw err;
    });

    return runtimeBundlePromise;
  }

  let threeCoreEsmPromise: Promise<string> | null = null;
  const threeAddonEsmCache = new Map<string, string>();

  async function getThreeCoreEsm(): Promise<string> {
    if (threeCoreEsmPromise) return threeCoreEsmPromise;
    threeCoreEsmPromise = esbuild
      .build({
        stdin: {
          contents: `export * from "three";`,
          resolveDir: __dirname,
          loader: "js",
        },
        bundle: true,
        write: false,
        format: "esm",
        platform: "browser",
        target: "es2020",
        minify: true,
      })
      .then((out) => out.outputFiles?.[0]?.text || "")
      .catch((err) => {
        threeCoreEsmPromise = null;
        throw err;
      });
    return threeCoreEsmPromise;
  }

  app.get("/vendor/esm/three.mjs", async (_req, res) => {
    try {
      const code = await getThreeCoreEsm();
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Content-Type", "application/javascript; charset=utf-8");
      res.setHeader("Cache-Control", "public, max-age=86400");
      res.send(code);
    } catch {
      res.status(404).type("text/javascript").send("// three.mjs unavailable");
    }
  });

  app.get("/vendor/esm/three/*", async (req, res) => {
    try {
      const rawSubpath = String((req.params as Record<string, string>)[0] || "")
        .replace(/^\/+/, "")
        .replace(/\.\./g, "");
      if (!rawSubpath) {
        res.status(404).type("text/javascript").send("// invalid subpath");
        return;
      }

      const cached = threeAddonEsmCache.get(rawSubpath);
      if (cached) {
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Content-Type", "application/javascript; charset=utf-8");
        res.setHeader("Cache-Control", "public, max-age=86400");
        res.send(cached);
        return;
      }

      const threeRoot = path.join(__dirname, "node_modules", "three");
      let relPath = rawSubpath;
      if (relPath === "tsl" || relPath === "tsl.js") {
        relPath = "build/three.tsl.js";
      } else if (relPath === "webgpu" || relPath === "webgpu.js") {
        relPath = "build/three.webgpu.js";
      } else if (relPath.startsWith("addons/")) {
        relPath = `examples/jsm/${relPath.slice("addons/".length)}`;
      }
      if (!relPath.endsWith(".js") && !relPath.endsWith(".mjs")) {
        relPath = `${relPath}.js`;
      }
      const absTarget = path.resolve(threeRoot, relPath);
      if (!absTarget.startsWith(threeRoot) || !fs.existsSync(absTarget)) {
        res.status(404).type("text/javascript").send("// addon not found");
        return;
      }

      const built = await esbuild.build({
        entryPoints: [absTarget],
        bundle: true,
        write: false,
        format: "esm",
        platform: "browser",
        target: "es2020",
        minify: true,
        external: ["three"],
      });
      const outCode = built.outputFiles?.[0]?.text || "";
      if (outCode) {
        threeAddonEsmCache.set(rawSubpath, outCode);
      }
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Content-Type", "application/javascript; charset=utf-8");
      res.setHeader("Cache-Control", "public, max-age=86400");
      res.send(outCode);
    } catch {
      res.status(404).type("text/javascript").send("// addon build failed");
    }
  });

  app.get("/vendor/kestrel-runtime.js", async (_req, res) => {
    try {
      const { bundleJs } = await getKestrelRuntimeAssets();
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Content-Type", "application/javascript; charset=utf-8");
      res.setHeader("Cache-Control", "public, max-age=3600");
      res.send(bundleJs);
    } catch {
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Content-Type", "application/javascript; charset=utf-8");
      res.send("/* runtime loading */");
    }
  });

  app.get("/vendor/esm/:file", async (req, res) => {
    try {
      const { esmShims } = await getKestrelRuntimeAssets();
      const file = String(req.params.file || "");
      const body = esmShims[file];
      if (!body) {
        res.status(404).type("text/javascript").send("// not found");
        return;
      }
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Content-Type", "application/javascript; charset=utf-8");
      res.setHeader("Cache-Control", "public, max-age=3600");
      res.send(body);
    } catch {
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Content-Type", "application/javascript; charset=utf-8");
      res.send("export default {};");
    }
  });

  const BUILTIN_PREVIEW_PKGS = new Set([
    "react",
    "react/jsx-runtime",
    "react/jsx-dev-runtime",
    "react-dom",
    "react-dom/client",
    "lucide-react",
    "framer-motion",
    "motion/react",
  ]);

  function sanitizeSourceForCompile(lang: string, source: string): string {
    let cleaned = source.replace(/\r\n/g, "\n").trim();
    // Strip accidental outer markdown fences if passed
    cleaned = cleaned.replace(/^```[a-zA-Z0-9_+#-]*\s*\n?/, "").replace(/\n?```\s*$/, "").trim();
    const isJsFamily = ["tsx", "jsx", "react", "ts", "typescript", "js", "javascript"].includes(lang);
    if (isJsFamily) {
      // Convert accidental leading/inline HTML comments emitted by models inside TSX/JS into valid JS comments
      cleaned = cleaned.replace(/^\s*<!--([\s\S]*?)-->\s*/g, (_m, inner: string) => `// ${inner.trim()}\n`);
    }
    return cleaned;
  }

  function detectComponentHint(source: string): string {
    const defFnMatch = source.match(
      /export\s+default\s+(?:async\s+)?(?:function|class)\s+([A-Z][A-Za-z0-9_]*)/
    );
    if (defFnMatch?.[1]) return defFnMatch[1];
    const allPascal = [
      ...source.matchAll(/(?:function|const|class)\s+([A-Z][A-Za-z0-9_]*)\b/g),
    ].map((m) => m[1]);
    const preferred = allPascal.find((n) =>
      /^(App|Dashboard|Main|Page|Demo|Preview|Workspace|Tracker|Game|Calculator|Studio)$/.test(n)
    );
    return preferred || allPascal[allPascal.length - 1] || "App";
  }

  function extractExternalRequirements(cjsCode: string): string[] {
    const reqs = new Set<string>();
    const re = /\brequire\(["']([^"']+)["']\)/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(cjsCode)) !== null) {
      const pkg = m[1].trim();
      if (!pkg) continue;
      if (BUILTIN_PREVIEW_PKGS.has(pkg)) continue;
      if (pkg.startsWith(".") || pkg.startsWith("/") || pkg.startsWith("@/")) continue;
      if (/\.(?:css|scss|sass|less|png|jpg|jpeg|svg|webp|woff2?|json)$/i.test(pkg)) continue;
      reqs.add(pkg);
    }
    return Array.from(reqs);
  }

  // Auto-download missing npm modules into persistent sandbox cache and bundle them cleanly with React 19 singletons
  async function bundleExternalNpmModules(specifiers: string[]): Promise<{
    externalBundleJs: string;
    unresolvedExternals: string[];
  }> {
    if (specifiers.length === 0) {
      return { externalBundleJs: "", unresolvedExternals: [] };
    }

    await ensureNpmPackages(specifiers);

    const cacheNm = path.join(KESTREL_NPM_CACHE_DIR, "node_modules");
    const appNm = path.join(__dirname, "node_modules");
    const bundledParts: string[] = [];
    const unresolved: string[] = [];

    const sharedGlobalsPlugin: esbuild.Plugin = {
      name: "kestrel-shared-globals",
      setup(build) {
        build.onResolve(
          {
            filter:
              /^(?:react|react\/jsx-runtime|react\/jsx-dev-runtime|react-dom|react-dom\/client|lucide-react|framer-motion|motion\/react)$/,
          },
          (args) => ({ path: args.path, namespace: "kestrel-global" })
        );
        build.onLoad({ filter: /.*/, namespace: "kestrel-global" }, (args) => ({
          contents: `module.exports = window.__KestrelRequireBuiltin(${JSON.stringify(args.path)});`,
          loader: "js",
        }));
      },
    };

    const bundleList = async (targets: string[]): Promise<string | null> => {
      if (targets.length === 0) return "";
      const importsCode = targets
        .map((s, i) => `import * as __ext_${i} from ${JSON.stringify(s)};`)
        .join("\n");
      const mapCode = targets
        .map((s, i) => `  ${JSON.stringify(s)}: __ext_${i}`)
        .join(",\n");
      const entry = `${importsCode}\n(window as any).__KestrelExtModules = Object.assign((window as any).__KestrelExtModules || {}, {\n${mapCode}\n});\n`;

      const built = await esbuild.build({
        stdin: {
          contents: entry,
          resolveDir: fs.existsSync(cacheNm) ? KESTREL_NPM_CACHE_DIR : __dirname,
          loader: "ts",
        },
        bundle: true,
        write: false,
        format: "iife",
        platform: "browser",
        target: "es2020",
        minify: true,
        nodePaths: [cacheNm, appNm],
        plugins: [sharedGlobalsPlugin],
        loader: {
          ".css": "text",
          ".svg": "dataurl",
          ".png": "dataurl",
          ".jpg": "dataurl",
          ".woff": "dataurl",
          ".woff2": "dataurl",
        },
        define: {
          "process.env.NODE_ENV": '"production"',
          global: "window",
        },
      });
      return built.outputFiles?.[0]?.text || "";
    };

    try {
      const fullJs = await bundleList(specifiers);
      if (fullJs) {
        return { externalBundleJs: fullJs, unresolvedExternals: [] };
      }
    } catch {
      // Fallback: bundle each package individually so one failing lib doesn't block working ones
      for (const spec of specifiers) {
        try {
          const single = await bundleList([spec]);
          if (single) bundledParts.push(single);
          else unresolved.push(spec);
        } catch {
          unresolved.push(spec);
        }
      }
    }

    return {
      externalBundleJs: bundledParts.join("\n"),
      unresolvedExternals: unresolved,
    };
  }

  // Fast server-side TSX/JSX/TS/JS compiler + automatic npm downloader + pre-mount syntax & component self-repair
  app.post("/api/compile-preview", async (req, res) => {
    const body = req.body as {
      language?: string;
      code?: string;
      title?: string;
    };
    const lang = (body?.language || "tsx").toLowerCase().trim();
    const rawOriginal = (body?.code || "").toString();
    const sanitizedCode = sanitizeSourceForCompile(lang, rawOriginal);
    const title = (body?.title || "Artifact").toString();

    if (!sanitizedCode.trim()) {
      res.json({ ok: false, error: "Empty source code." });
      return;
    }

    const isReactLang = lang === "tsx" || lang === "jsx" || lang === "react";
    const hasReactMarkers = (source: string): boolean =>
      isReactLang ||
      /<[A-Za-z][A-Za-z0-9]*(?:\s+[A-Za-z_:][A-Za-z0-9_.:-]*=(?:\{|"|')|\s*\/?>)/.test(source) ||
      /\b(?:from\s+["']react["']|require\s*\(\s*["']react["']\s*\)|React\.createElement|ReactDOM|createRoot)\b/.test(
        source
      );

    const compileOnce = async (source: string) => {
      const hasJsx =
        isReactLang ||
        /<[A-Za-z][A-Za-z0-9]*(?:\s+[A-Za-z_:][A-Za-z0-9_.:-]*=(?:\{|"|')|\s*\/?>)/.test(source);
      const loader: esbuild.Loader = hasJsx ? "tsx" : "ts";

      try {
        return await esbuild.transform(source, {
          loader,
          format: "cjs",
          jsx: "transform",
          jsxFactory: "React.createElement",
          jsxFragment: "React.Fragment",
          target: "es2020",
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (!/top-level await/i.test(msg)) throw err;
        const esmPre = await esbuild.transform(source, {
          loader,
          format: "esm",
          jsx: "transform",
          jsxFactory: "React.createElement",
          jsxFragment: "React.Fragment",
          target: "es2022",
        });
        const importLines: string[] = [];
        const bodyLines: string[] = [];
        for (const line of esmPre.code.split("\n")) {
          if (/^\s*import\s+/.test(line) && bodyLines.length === 0) {
            importLines.push(line);
          } else {
            bodyLines.push(line);
          }
        }
        const wrapped = `${importLines.join("\n")}\nmodule.exports = (async function() {\n${bodyLines.join("\n")}\n})();`;
        return esbuild.transform(wrapped, {
          loader: "js",
          format: "cjs",
          target: "es2020",
        });
      }
    };

    const hasReactEntrypoint = (source: string): boolean => {
      if (!isReactLang) return true;
      return (
        /\bexport\s+default\b/.test(source) ||
        /(?:function|const|let|class)\s+[A-Z][A-Za-z0-9_]*\b/.test(source) ||
        /\bcreateRoot\s*\(/.test(source)
      );
    };

    const finalizeCompiled = async (compiledCode: string, activeSource: string, repairedCode: string | null) => {
      const allReqs = extractExternalRequirements(compiledCode);
      // Three.js & addons are served faster as pre-built local ESM via /vendor/esm/three*
      const threeReqs = allReqs.filter((p) => p === "three" || p.startsWith("three/"));
      const npmToBundle = allReqs.filter((p) => p !== "three" && !p.startsWith("three/"));

      const { externalBundleJs, unresolvedExternals } =
        npmToBundle.length > 0
          ? await bundleExternalNpmModules(npmToBundle)
          : { externalBundleJs: "", unresolvedExternals: [] };

      const reactDetected = hasReactMarkers(activeSource);
      res.json({
        ok: true,
        compiledCode,
        repairedCode,
        externalBundleJs,
        externals: [...threeReqs, ...unresolvedExternals],
        componentHint: reactDetected ? detectComponentHint(activeSource) : "",
        isReact: reactDetected,
      });
    };

    try {
      const firstOut = await compileOnce(sanitizedCode);
      if (!hasReactEntrypoint(sanitizedCode)) {
        throw new Error("No root React component exported or defined.");
      }
      const changedBySanitize = sanitizedCode !== rawOriginal.trim() ? sanitizedCode : null;
      await finalizeCompiled(firstOut.code, sanitizedCode, changedBySanitize);
      return;
    } catch (firstErr) {
      const errMsg = firstErr instanceof Error ? firstErr.message : String(firstErr);
      const repaired = await repairCodeInternal(lang, sanitizedCode, errMsg, title);
      if (repaired?.fixedCode) {
        const cleanFixed = sanitizeSourceForCompile(lang, repaired.fixedCode);
        try {
          const secondOut = await compileOnce(cleanFixed);
          await finalizeCompiled(secondOut.code, cleanFixed, cleanFixed);
          return;
        } catch (secondErr) {
          const secondMsg = secondErr instanceof Error ? secondErr.message : String(secondErr);
          res.json({ ok: false, error: secondMsg, repairedCode: cleanFixed });
          return;
        }
      }
      res.json({ ok: false, error: errMsg });
    }
  });

  // Export Whole Code (+ all sibling files + auto-extracted modules/packages) to GUI Online Compiler / Sandbox IDE (OneCompiler, Programiz, Trinket, StackBlitz, CodePen)
  app.post("/api/export-compiler", async (req, res) => {
    const body = req.body as {
      language?: string;
      code?: string;
      title?: string;
      relatedFiles?: Array<{ title?: string; language?: string; code?: string }>;
    };
    const lang = (body?.language || "").toLowerCase().trim();
    const rawCode = (body?.code || "").toString();
    const title = (body?.title || "Kestrel Project").toString().slice(0, 80);
    const relatedFiles = Array.isArray(body?.relatedFiles) ? body.relatedFiles : [];

    if (!rawCode.trim()) {
      res.status(400).json({ error: "No code provided." });
      return;
    }

    const code = lang === "java" ? normalizeJavaSourceForSandbox(rawCode) : rawCode;
    const guiTarget = resolveGuiCompilerTarget(lang, code);

    const collectAllNpmDependencies = (
      sources: string[],
      baseDeps: Record<string, string>
    ): Record<string, string> => {
      const deps: Record<string, string> = { ...baseDeps };
      for (const src of sources) {
        for (const spec of extractScriptImports(src)) {
          const rootPkg = getNpmPackageRoot(spec);
          if (rootPkg && !(rootPkg in deps)) {
            deps[rootPkg] = "latest";
          }
        }
      }
      return deps;
    };

    const sanitizeFileBase = (rawTitle: string | undefined, idx: number, ext: string) => {
      const cleaned = (rawTitle || `module_${idx + 1}`)
        .toLowerCase()
        .replace(/[^a-z0-9._-]+/g, "_")
        .replace(/^_+|_+$/g, "");
      const stem = cleaned.replace(/\.[a-z0-9]+$/i, "") || `module_${idx + 1}`;
      return `${stem}.${ext}`;
    };

    const isReact = lang === "tsx" || lang === "jsx" || lang === "react";
    const isHtml = lang === "html" || lang === "htm";
    const isWebStack = isReact || lang === "vue" || lang === "svelte";

    // Compiled, Python, SQL, Node/TS, Systems & GUI languages -> OneCompiler Interactive GUI IDE (+ Programiz & Trinket links, requirements.txt / package.json)
    if (!isHtml && !isWebStack) {
      const ocBundle = buildOneCompilerFilesPayload({ language: lang, code, relatedFiles });
      res.json({
        ok: true,
        provider: `OneCompiler (${ocBundle.target.label})`,
        oneCompilerSlug: ocBundle.target.oneCompilerSlug,
        embedUrl: `https://onecompiler.com/embed/${ocBundle.target.oneCompilerSlug}?listenToEvents=true&codeChangeEvent=true&theme=dark`,
        externalUrl: `https://onecompiler.com/${ocBundle.target.oneCompilerSlug}`,
        programizUrl: ocBundle.target.programizUrl,
        trinketUrl: ocBundle.target.trinketUrl,
        files: ocBundle.files,
        detectedPackages: ocBundle.detectedPackages,
        manifestKind: ocBundle.manifestKind,
        importedFilesCount: ocBundle.files.length,
      });
      return;
    }

    // Web / React / Vue / Svelte / Multi-file HTML -> StackBlitz Cloud IDE / CodePen Live Editor (plus Programiz/OneCompiler metadata)
    if (isHtml) {
      const siblingCss = relatedFiles
        .filter(
          (f) =>
            ["css", "scss"].includes((f.language || "").toLowerCase()) &&
            f.code?.trim() &&
            !code.includes(f.code.trim())
        )
        .map((f) => f.code!.trim())
        .join("\n\n");
      const siblingJs = relatedFiles
        .filter(
          (f) =>
            ["js", "javascript"].includes((f.language || "").toLowerCase()) &&
            f.code?.trim() &&
            !code.includes(f.code.trim())
        )
        .map((f) => f.code!.trim())
        .join("\n\n");
      const hasModuleFiles = relatedFiles.some((f) =>
        ["ts", "typescript", "tsx", "jsx", "vue", "svelte"].includes((f.language || "").toLowerCase())
      );
      const hasBareNpmImports =
        /\bimport\s+[\s\S]*?\s+from\s+["'](?![./]|https?:\/\/)([a-zA-Z0-9@_/-]+)["']/.test(code) &&
        !/<script[^>]+type=["']importmap["']/i.test(code);

      if (!hasModuleFiles && !hasBareNpmImports) {
        res.json({
          ok: true,
          provider: "CodePen Live Editor",
          formAction: "https://codepen.io/pen/define",
          formFields: {
            data: JSON.stringify({
              title,
              html: code,
              ...(siblingCss ? { css: siblingCss } : {}),
              ...(siblingJs ? { js: siblingJs } : {}),
            }),
          },
          importedFilesCount: 1 + relatedFiles.filter((f) => f.code?.trim()).length,
        });
        return;
      }

      // Multi-file HTML + TS/modules -> StackBlitz project importing every file + npm packages
      const sbHtmlFiles: Record<string, string> = { "index.html": code };
      relatedFiles.forEach((f, idx) => {
        if (!f.code?.trim()) return;
        const fl = (f.language || "txt").toLowerCase();
        sbHtmlFiles[sanitizeFileBase(f.title, idx, fl)] = f.code.trim();
      });
      const allHtmlSources = [code, ...relatedFiles.map((f) => f.code || "")];
      const htmlDeps = collectAllNpmDependencies(allHtmlSources, {});
      if (Object.keys(htmlDeps).length > 0 && !sbHtmlFiles["package.json"]) {
        sbHtmlFiles["package.json"] = JSON.stringify(
          { name: "kestrel-web-export", version: "1.0.0", dependencies: htmlDeps },
          null,
          2
        );
      }
      const flatFields: Record<string, string> = {
        "project[title]": title,
        "project[description]": `Full ${lang} project exported from Kestrel Workbench (all files & packages imported)`,
        "project[template]": "javascript",
      };
      for (const [k, v] of Object.entries(sbHtmlFiles)) {
        flatFields[`project[files][${k}]`] = v;
      }
      res.json({
        ok: true,
        provider: "StackBlitz Cloud IDE",
        formAction: "https://stackblitz.com/run",
        formFields: flatFields,
        importedFilesCount: Object.keys(sbHtmlFiles).length,
      });
      return;
    }

    const sbFiles: Record<string, string> = {};
    let sbTemplate = "node";
    const allSources = [code, ...relatedFiles.map((f) => f.code || "")];

    if (isReact) {
      sbTemplate = "create-react-app";
      sbFiles["public/index.html"] =
        '<!doctype html><html><head><meta charset="utf-8"/><script src="https://cdn.tailwindcss.com"></script></head><body><div id="root"></div><div id="app"></div></body></html>';
      sbFiles["src/App.tsx"] = code;

      const cssImports: string[] = [];
      relatedFiles.forEach((f, idx) => {
        if (!f.code?.trim()) return;
        const fl = (f.language || "ts").toLowerCase();
        if (fl === "css" || fl === "scss") {
          const fname = sanitizeFileBase(f.title, idx, "css");
          sbFiles[`src/${fname}`] = f.code.trim();
          cssImports.push(`import './${fname}';`);
        } else if (["ts", "tsx", "js", "jsx", "json"].includes(fl)) {
          const fname = sanitizeFileBase(f.title, idx, fl);
          if (fname !== "App.tsx") {
            sbFiles[`src/${fname}`] = f.code.trim();
          }
        }
      });

      sbFiles["src/index.tsx"] = [
        "import React from 'react';",
        "import { createRoot } from 'react-dom/client';",
        ...cssImports,
        "import * as AppModule from './App';",
        "const rootEl = document.getElementById('root');",
        "const Comp: any = (AppModule as any).default || Object.values(AppModule).find((v) => typeof v === 'function');",
        "if (rootEl && !rootEl.hasChildNodes() && Comp) {",
        "  createRoot(rootEl).render(React.createElement(Comp));",
        "}",
      ].join("\n");

      const deps = collectAllNpmDependencies(allSources, {
        react: "^19.0.0",
        "react-dom": "^19.0.0",
        "lucide-react": "^0.468.0",
        three: "^0.172.0",
      });

      sbFiles["package.json"] = JSON.stringify(
        {
          name: "kestrel-react-export",
          version: "1.0.0",
          dependencies: deps,
        },
        null,
        2
      );
    } else if (lang === "vue") {
      sbTemplate = "javascript";
      sbFiles["index.html"] = '<div id="app"></div><script type="module" src="/main.js"></script>';
      sbFiles["App.vue"] = code;
      sbFiles["main.js"] = "import { createApp } from 'vue';\nimport App from './App.vue';\ncreateApp(App).mount('#app');\n";
      relatedFiles.forEach((f, idx) => {
        if (!f.code?.trim()) return;
        const fl = (f.language || "js").toLowerCase();
        sbFiles[sanitizeFileBase(f.title, idx, fl)] = f.code.trim();
      });
      const deps = collectAllNpmDependencies(allSources, { vue: "^3.5.0" });
      sbFiles["package.json"] = JSON.stringify({ name: "kestrel-vue-export", dependencies: deps }, null, 2);
    } else if (lang === "svelte") {
      sbTemplate = "javascript";
      sbFiles["index.html"] = '<div id="app"></div><script type="module" src="/main.js"></script>';
      sbFiles["App.svelte"] = code;
      sbFiles["main.js"] = "import App from './App.svelte';\nexport default new App({ target: document.getElementById('app') });\n";
      relatedFiles.forEach((f, idx) => {
        if (!f.code?.trim()) return;
        const fl = (f.language || "js").toLowerCase();
        sbFiles[sanitizeFileBase(f.title, idx, fl)] = f.code.trim();
      });
      const deps = collectAllNpmDependencies(allSources, { svelte: "^4.2.0" });
      sbFiles["package.json"] = JSON.stringify({ name: "kestrel-svelte-export", dependencies: deps }, null, 2);
    }

    const flatFields: Record<string, string> = {
      "project[title]": title,
      "project[description]": `Exported ${lang} project from Kestrel Workbench (all code & dependencies imported)`,
      "project[template]": sbTemplate,
    };
    for (const [k, v] of Object.entries(sbFiles)) {
      flatFields[`project[files][${k}]`] = v;
    }

    res.json({
      ok: true,
      provider: "StackBlitz Cloud IDE",
      formAction: "https://stackblitz.com/run",
      formFields: flatFields,
      oneCompilerSlug: guiTarget.oneCompilerSlug,
      externalUrl: `https://onecompiler.com/${guiTarget.oneCompilerSlug}`,
      programizUrl: guiTarget.programizUrl,
      trinketUrl: guiTarget.trinketUrl,
      importedFilesCount: Object.keys(sbFiles).length,
    });
  });

  // Silent Automatic Artifact Self-Correction Endpoint
  app.post("/api/auto-fix-code", async (req, res) => {
    const body = req.body as {
      language?: string;
      code?: string;
      error?: string;
      title?: string;
    };
    const language = (body?.language || "tsx").trim();
    const code = (body?.code || "").trim();
    const error = (body?.error || "Runtime error").trim();
    const title = (body?.title || "Artifact").trim();

    if (!code) {
      res.json({ fixedCode: null, unavailable: true });
      return;
    }

    const parsed = await repairCodeInternal(language, code, error, title);
    if (parsed) {
      res.json(parsed);
      return;
    }

    res.json({ fixedCode: null, unavailable: true });
  });

  // Live Interactive Desktop GUI / Plotting Preview Renderer (Tkinter, Pygame, Turtle, Matplotlib, Swing, Qt, WinForms -> Interactive HTML5 GUI)
  app.post("/api/render-gui-preview", async (req, res) => {
    const body = req.body as {
      language?: string;
      code?: string;
      title?: string;
    };
    const language = (body?.language || "python").trim();
    const code = (body?.code || "").trim();
    const title = (body?.title || "GUI Application").trim();

    if (!code) {
      res.status(400).json({ ok: false, error: "Empty code" });
      return;
    }

    const extractHtmlDocument = (raw: string): string | null => {
      const tagged = raw.match(/===HTML===([\s\S]*?)(?:===END_HTML===|$)/i);
      const candidate = (tagged ? tagged[1] : raw)
        .trim()
        .replace(/^```(?:html|htm)?\s*\n?/i, "")
        .replace(/\n?```\s*$/i, "")
        .trim();
      const docMatch = candidate.match(/(?:<!doctype\s+html[\s\S]*|<html[\s\S]*<\/html>|<html[\s\S]*)/i);
      const html = (docMatch ? docMatch[0] : candidate).trim();
      if (!/<(?:html|body|div|canvas|svg|button|input|style|script)\b/i.test(html)) {
        return null;
      }
      if (!/<html[\s>]/i.test(html)) {
        return `<!doctype html><html><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /><style>html,body{height:100%;margin:0;background:#0F1117;color:#F3F4F6;font-family:system-ui,sans-serif;}</style></head><body>${html}</body></html>`;
      }
      return html;
    };

    const guiPrompt = `Convert this ${language} GUI / graphics / plotting program ("${title}") into a faithful, 100% self-contained, interactive single-file HTML5 + CSS3 + JavaScript GUI web preview so it renders visibly and interactively inside a browser iframe.

REQUIREMENTS:
1. Render EVERY window, frame, label, button, input, slider, checkbox, list, canvas drawing, chart/plot, or game loop from the ${language} code with matching layout, colors, and interactive behavior.
2. For matplotlib/seaborn/plotly charts, render crisp, labeled interactive <canvas> or <svg> plots with axes, gridlines, ticks, legends, and hover tooltips using the exact datasets/formulas in the source.
3. For turtle/pygame/canvas/Swing/Qt/raylib graphics or games, render a crisp <canvas> inside a styled app frame with keyboard/mouse controls and requestAnimationFrame animation.
4. For Tkinter/PyQt/WinForms/Swing desktop apps, craft a sleek desktop window shell with real working inputs, buttons, state, and live calculations/output (NO window.alert or window.confirm; show dialogs in-page cleanly).
5. Ensure html, body { height: 100%; min-height: 100%; margin: 0; } and clean responsive centering so nothing is clipped or 0px tall.
6. Use ZERO external image URLs and ZERO unfinished placeholders.

SOURCE CODE (${language}):
${code.slice(0, 28000)}

OUTPUT STRICTLY IN THIS FORMAT (no markdown fences):
===HTML===
<!doctype html>
<html>...complete self-contained interactive HTML5 document...</html>
===END_HTML===`;

    const ai = getGeminiClient();
    if (ai) {
      const candidates: Array<{ model: string; thinking?: ThinkingLevel; timeoutMs: number }> = [];
      if (Date.now() >= gemini4CooldownUntil) {
        candidates.push({
          model: "gemini-4-hydrogen",
          thinking: ThinkingLevel.LOW,
          timeoutMs: 14000,
        });
      }
      candidates.push({ model: "gemini-3.1-flash-lite", timeoutMs: 20000 });

      for (const attempt of candidates) {
        try {
          const config: Record<string, unknown> = {};
          if (attempt.thinking && attempt.model === "gemini-4-hydrogen") {
            config.thinkingConfig = { thinkingLevel: attempt.thinking };
          }
          const genP = ai.models.generateContent({
            model: attempt.model,
            contents: guiPrompt,
            config,
          });
          const timeoutP = new Promise<null>((resolve) =>
            setTimeout(() => resolve(null), attempt.timeoutMs)
          );
          const resp = await Promise.race([genP, timeoutP]);
          const txt = resp?.text;
          if (!txt) continue;
          const html = extractHtmlDocument(txt);
          if (html) {
            res.json({ ok: true, html, engine: attempt.model });
            return;
          }
        } catch {
          // try next tier
        }
      }
    }

    try {
      const raceRes = await Promise.any([
        callPollinationsTextFallback(
          [{ role: "user", content: guiPrompt }],
          "Output ONLY ===HTML=== followed by a complete standalone <!doctype html>...</html> interactive GUI document and ===END_HTML===.",
          18000
        ),
        callHfCodingSpaceFallback(
          [{ role: "user", content: guiPrompt }],
          "Output ONLY ===HTML=== followed by a complete standalone <!doctype html>...</html> interactive GUI document and ===END_HTML===."
        ).then((hf) => {
          if (!hf) throw new Error("HF unavailable");
          return hf;
        }),
      ]);
      const html = extractHtmlDocument(raceRes.text);
      if (html) {
        res.json({ ok: true, html, engine: raceRes.model });
        return;
      }
    } catch {
      // continue to Horde pool
    }

    try {
      const hordeRes = await callAiHordeTextPool(
        [{ role: "user", content: guiPrompt }],
        "Output ONLY ===HTML=== followed by a complete standalone <!doctype html>...</html> interactive GUI document and ===END_HTML===.",
        14000,
        "flagship"
      );
      const html = extractHtmlDocument(hordeRes.text);
      if (html) {
        res.json({ ok: true, html, engine: hordeRes.model });
        return;
      }
    } catch {
      // graceful fallback
    }

    res.json({ ok: false, unavailable: true });
  });

  // Vite dev middleware or production static serving
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Kestrel AI server running on http://0.0.0.0:${PORT}`);
    // Pre-warm the local browser React/Lucide/Motion vendor runtime in the background
    void getKestrelRuntimeAssets().catch(() => {});
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
