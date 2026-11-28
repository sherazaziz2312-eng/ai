import fs from "fs";
import os from "os";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";
import * as esbuild from "esbuild";
import { Type, type FunctionDeclaration } from "@google/genai";

const execFileAsync = promisify(execFile);

export const OPENMANUS_METADATA = {
  name: "OpenManus",
  architecture: "FoundationAgents/OpenManus · PlanningFlow + ToolCallAgent (Think-Act-Observe)",
  upstreamRepo: "https://github.com/FoundationAgents/OpenManus",
  priority: "primary-first",
  tools: ["python_execute", "verify_web_code", "verify_compiled_code", "web_fetch_url"],
};

const OPENMANUS_PLANNER_PROMPT_CODE = `
[OpenManus Agent Core — PlanningFlow + ToolCallAgent]
You are operating inside the OpenManus autonomous software engineering loop (modeled on FoundationAgents/OpenManus).
Follow the Think -> Plan -> Implement -> Verify discipline on every engineering task:
1. UNRESTRICTED ENGINEERING, MODULES & PACKAGES ACROSS EVERY LANGUAGE:
   - Code freely in ANY language, paradigm, or framework needed. Every language has full access to all standard & third-party modules/packages without restrictions:
     - **Web / React / Node (\`tsx\`, \`jsx\`, \`html\`, \`js\`, \`ts\`)**: Import ANY npm package (\`three\`, \`lucide-react\`, \`framer-motion\`, \`recharts\`, \`chart.js\`, \`d3\`, \`gsap\`, \`canvas-confetti\`, \`zustand\`, \`mathjs\`, etc.) or CDN ES module — Kestrel auto-installs packages and injects importmaps cleanly.
     - **Python (\`python\`)**: Import ANY standard library or PyPI package (\`numpy\`, \`pandas\`, \`scipy\`, \`sympy\`, \`matplotlib\`, \`seaborn\`, \`plotly\`, \`pillow\`, \`pygame\`, \`tkinter\`, \`turtle\`, \`requests\`, \`beautifulsoup4\`, \`scikit-learn\`, etc.) — Kestrel automatically bundles \`requirements.txt\` and launches in OneCompiler GUI / Programiz / Trinket!
     - **C / C++ / Java / Rust / Go / C# / Kotlin / Swift / R / Julia / Ruby / PHP / SQL**: Use all standard headers, collections, GUI frameworks, and external packages freely; non-web programs run inside live GUI online compilers (OneCompiler IDE, Programiz IDE).
   - Decompose complex builds into clean modules/components with full state management, edge cases, rich styling, and complete runtime logic.
2. THREE.JS 3D SCENES & SPATIAL ENGINEERING:
   - Assemble hero subjects, vehicles, characters, trees, and structures as composite \`THREE.Group\` assemblies of 3–12 distinct parts (primary silhouette, secondary details, accent details via beveled \`ExtrudeGeometry\`, \`LatheGeometry\`, or \`TubeGeometry\`), vary \`roughness\`/\`metalness\` across adjacent parts, pivot at bottom-center flush with ground, and place soft radial contact shadows.
   - Configure \`SRGBColorSpace\`, \`ACESFilmicToneMapping\`, \`RoomEnvironment\` via \`PMREMGenerator\`, warm directional key light + cool \`HemisphereLight\`, horizon-matched \`Fog\`/\`FogExp2\`, procedural \`CanvasTexture\` surface maps (zero external 404 URLs), \`InstancedMesh\` for >20 repeated items, pre-allocated scratch math helpers, exponential damping (\`1 - Math.exp(-k * dt)\`), and a collapsible bottom control dock (\`<= 15%\` viewport, no \`backdrop-filter\` over WebGL, no pulsating dots).
   - Detect software WebGL via \`WEBGL_debug_renderer_info\` (\`/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i\`) to pace pixelRatio/shadows/multi-pass effects cleanly without altering scene content.
3. INTERACTIVE 2D & 3D GAME CRAFT:
   - Build games with a full-viewport Game Shell (\`TITLE_MENU -> PLAYING -> PAUSED / VICTORY / GAME_OVER\`), bespoke inline \`<svg>\` title lockup, \`Enter\`/\`Space\` or click to start, and a single flat control-hint line.
   - Keep \`>= 85%\` of the playfield unobstructed (\`pointer-events: none\` HUD wrappers, \`tabular-nums\`, no website navbars/footers).
   - Mount simulation canvases outside React re-renders, clamp \`dt = Math.min(rawDt, 0.05)\`, separate \`held\` vs \`justPressed\` inputs (clear on blur), add Web Audio API synth FX with a mute toggle, hit flashes, 30–80ms hitstop, decaying camera shake, particle bursts, and difficulty ramp (or \`>= 44px\` tactile board tiles + bot turns + multi-tier hints for board/card/puzzle games).
4. TOOL-FIRST VERIFICATION & COMPLETE OUTPUT:
   - Use \`python_execute\` whenever numerical verification, algorithm checking, data simulation, or Python testing improves accuracy.
   - Use \`verify_web_code\` when building complex TSX/React/HTML/Three.js artifacts to verify syntax & imports before finalizing.
   - Write complete, functional code (no \`TODO\` stubs or truncated snippets), expose a root React component (\`export default function App()\`), and include full \`<style>\` CSS styling and interactive \`<script>\` logic in HTML apps.
5. UI & GUI DEFAULT FORMAT:
   - Whenever the user asks for any **UI, GUI, dashboard, app, calculator, form, chart, visualizer, or interactive tool** (and does NOT explicitly name a desktop toolkit like Tkinter, PyQt, Pygame, Swing, JavaFX, Qt, or WinForms), ALWAYS implement it as an interactive **\`tsx\`** (React 19 + Tailwind CSS + \`lucide-react\`) or **\`html\`** (single-file HTML5 + CSS3 + JS) artifact so the live GUI renders immediately in the preview.`;


const OPENMANUS_PLANNER_PROMPT_CHAT = `
[OpenManus Agent Core — Think-Act-Observe]
You are operating inside the OpenManus general reasoning & engineering agent (modeled on FoundationAgents/OpenManus).
- Write unrestricted, production-grade code in any language and import any modules, packages, crates, or frameworks needed.
- For quantitative, algorithmic, parsing, or computational questions, proactively use \`python_execute\` when available to compute and verify exact numbers instead of guessing.
- When inspecting public web URLs provided by the user, use \`web_fetch_url\` when helpful.
- Deliver clear, high-signal, verified answers with structured Markdown.`;

export function buildOpenManusInstruction(mode: string, baseInstruction: string): string {
  const addon = mode === "code" ? OPENMANUS_PLANNER_PROMPT_CODE : OPENMANUS_PLANNER_PROMPT_CHAT;
  return `${baseInstruction}\n${addon}`;
}

export const OPENMANUS_FUNCTION_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: "python_execute",
    description:
      "Execute Python 3 code in an isolated OpenManus sandbox to compute exact results, test algorithms, verify data logic, or validate Python programs before answering.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        code: {
          type: Type.STRING,
          description: "Complete Python 3 source code to run.",
        },
      },
      required: ["code"],
    },
  },
  {
    name: "verify_web_code",
    description:
      "Compile-check React/TSX/JSX/TS/JS code with esbuild or audit HTML/Three.js code to catch syntax errors, missing hook imports, or structural issues.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        language: {
          type: Type.STRING,
          description: "Language tag: tsx, jsx, ts, js, or html.",
        },
        code: {
          type: Type.STRING,
          description: "Complete source code to validate.",
        },
      },
      required: ["language", "code"],
    },
  },
  {
    name: "web_fetch_url",
    description:
      "Fetch readable text from a public https:// URL provided in the conversation to inspect documentation or source files.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        url: {
          type: Type.STRING,
          description: "Public https:// URL to fetch.",
        },
      },
      required: ["url"],
    },
  },
];

function isPublicHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "0.0.0.0" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      /^169\.254\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function runPythonExecuteTool(code: string): Promise<{
  ok: boolean;
  exitCode: number;
  stdout: string;
  stderr: string;
}> {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "openmanus_py_"));
  const filePath = path.join(tmpDir, "manus_task.py");
  try {
    fs.writeFileSync(filePath, code, "utf8");
    const { stdout, stderr } = await execFileAsync("python3", [filePath], {
      cwd: tmpDir,
      timeout: 8000,
      maxBuffer: 512 * 1024,
      env: { PATH: process.env.PATH || "/usr/local/bin:/usr/bin:/bin" },
    });
    return {
      ok: true,
      exitCode: 0,
      stdout: stdout.slice(0, 8000),
      stderr: stderr.slice(0, 2000),
    };
  } catch (err) {
    const e = err as { code?: number; stdout?: string; stderr?: string; message?: string };
    return {
      ok: false,
      exitCode: typeof e.code === "number" ? e.code : 1,
      stdout: (e.stdout || "").slice(0, 4000),
      stderr: (e.stderr || e.message || "Python execution failed").slice(0, 4000),
    };
  } finally {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {
      // ignore cleanup error
    }
  }
}

export function sanitizeWebCodeBlock(lang: string, source: string): string {
  let cleaned = source.replace(/\r\n/g, "\n").trim();
  cleaned = cleaned.replace(/^```[a-zA-Z0-9_+#-]*\s*\n?/, "").replace(/\n?```\s*$/, "").trim();
  if (["tsx", "jsx", "react", "ts", "typescript", "js", "javascript"].includes(lang)) {
    cleaned = cleaned.replace(/^\s*<!--([\s\S]*?)-->\s*/g, (_m, inner: string) => `// ${inner.trim()}\n`);
  }
  return cleaned;
}

function autoFixMissingReactHookImports(source: string): string {
  const reactHooks = ["useState", "useEffect", "useRef", "useMemo", "useCallback", "useReducer", "useContext"];
  const usedHooks = reactHooks.filter((h) => new RegExp(`\\b${h}\\b`).test(source));
  if (usedHooks.length === 0) return source;

  const missingHooks = usedHooks.filter(
    (h) =>
      !new RegExp(`import\\s+[^;]*\\b${h}\\b[^;]*from\\s+['"]react['"]`).test(source) &&
      !new RegExp(`React\\.${h}\\b`).test(source)
  );
  if (missingHooks.length === 0) return source;

  const existingNamedImport = source.match(/import\s+(?:React\s*,\s*)?\{([^}]*)\}\s+from\s+['"]react['"]\s*;?/);
  if (existingNamedImport) {
    const existingList = existingNamedImport[1]
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const merged = Array.from(new Set([...existingList, ...missingHooks])).join(", ");
    const hasDefaultReact = /import\s+React\s*,/.test(existingNamedImport[0]);
    const replacement = hasDefaultReact
      ? `import React, { ${merged} } from 'react';`
      : `import { ${merged} } from 'react';`;
    return source.replace(existingNamedImport[0], replacement);
  }

  const defaultOnlyImport = source.match(/import\s+React\s+from\s+['"]react['"]\s*;?/);
  if (defaultOnlyImport) {
    return source.replace(
      defaultOnlyImport[0],
      `import React, { ${missingHooks.join(", ")} } from 'react';`
    );
  }

  return `import React, { ${missingHooks.join(", ")} } from 'react';\n${source}`;
}

export async function verifyWebCodeTool(
  rawLang: string,
  rawCode: string
): Promise<{
  ok: boolean;
  sanitizedCode: string;
  issues: string[];
}> {
  const lang = rawLang.toLowerCase().trim();
  let code = sanitizeWebCodeBlock(lang, rawCode);
  const issues: string[] = [];

  if (["tsx", "jsx", "react", "ts", "typescript", "js", "javascript"].includes(lang)) {
    const isReact = lang === "tsx" || lang === "jsx" || lang === "react";
    if (isReact) {
      code = autoFixMissingReactHookImports(code);
    }
    const hasJsx =
      isReact ||
      /<[A-Za-z][A-Za-z0-9]*(?:\s+[A-Za-z_:][A-Za-z0-9_.:-]*=(?:\{|"|')|\s*\/?>)/.test(code);
    try {
      await esbuild.transform(code, {
        loader: hasJsx ? "tsx" : "ts",
        format: "cjs",
        jsx: "transform",
        jsxFactory: "React.createElement",
        jsxFragment: "React.Fragment",
        target: "es2020",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!/top-level await/i.test(msg)) {
        issues.push(msg);
      }
    }

    if (isReact) {
      const hasEntry =
        /\bexport\s+default\b/.test(code) ||
        /(?:function|const|let|class)\s+[A-Z][A-Za-z0-9_]*\b/.test(code) ||
        /\bcreateRoot\s*\(/.test(code);
      if (!hasEntry) {
        issues.push("No root React component exported or defined (missing export default function App()).");
      }
    }

    return { ok: issues.length === 0, sanitizedCode: code, issues };
  }

  if (lang === "html" || lang === "htm") {
    const hasHtmlShell = /<(?:html|body|div|canvas|main|section|style|script)\b/i.test(code);
    if (!hasHtmlShell) {
      issues.push("HTML artifact appears incomplete or missing body/markup.");
    }
    const isFullDocument = /<!doctype\s+html|<html\b/i.test(code);
    if (isFullDocument && !/<style\b/i.test(code) && !/cdn\.tailwindcss\.com/i.test(code)) {
      issues.push("HTML document is missing inline <style> CSS styling.");
    }
    const openScripts = (code.match(/<script\b/gi) || []).length;
    const closeScripts = (code.match(/<\/script>/gi) || []).length;
    if (openScripts > closeScripts) {
      issues.push("HTML document has an unclosed <script> tag (output likely truncated).");
    }
    return { ok: issues.length === 0, sanitizedCode: code, issues };
  }

  return { ok: true, sanitizedCode: code, issues: [] };
}

export async function verifyCompiledCodeTool(
  rawLang: string,
  rawCode: string
): Promise<{ ok: boolean; issues: string[] }> {
  const lang = rawLang.toLowerCase().trim();
  const code = rawCode.replace(/\r\n/g, "\n").trim();
  if (!code) return { ok: true, issues: [] };

  if (lang === "python" || lang === "py") {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "openmanus_pychk_"));
    const fp = path.join(tmpDir, "check.py");
    try {
      fs.writeFileSync(fp, code, "utf8");
      await execFileAsync("python3", ["-m", "py_compile", fp], {
        cwd: tmpDir,
        timeout: 4500,
        maxBuffer: 128 * 1024,
      });
      return { ok: true, issues: [] };
    } catch (err) {
      const e = err as { stderr?: string; message?: string };
      return { ok: false, issues: [(e.stderr || e.message || "Python syntax error").slice(0, 1200)] };
    } finally {
      try {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      } catch {}
    }
  }

  if (lang === "c" || lang === "cpp" || lang === "c++" || lang === "cc") {
    const compiler = lang === "c" ? "gcc" : "g++";
    const ext = lang === "c" ? "c" : "cpp";
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "openmanus_cppchk_"));
    const fp = path.join(tmpDir, `check.${ext}`);
    try {
      fs.writeFileSync(fp, code, "utf8");
      await execFileAsync(
        compiler,
        [...(lang === "c" ? [] : ["-std=c++17"]), "-fsyntax-only", fp],
        { cwd: tmpDir, timeout: 5500, maxBuffer: 256 * 1024 }
      );
      return { ok: true, issues: [] };
    } catch (err) {
      const e = err as { code?: string | number; stderr?: string; message?: string };
      if (e.code === "ENOENT") {
        return { ok: true, issues: [] };
      }
      return { ok: false, issues: [(e.stderr || e.message || "C/C++ compiler error").slice(0, 1400)] };
    } finally {
      try {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      } catch {}
    }
  }

  return { ok: true, issues: [] };
}

export async function executeOpenManusTool(
  name: string,
  args: Record<string, unknown>
): Promise<Record<string, unknown>> {
  if (name === "python_execute") {
    const code = typeof args.code === "string" ? args.code : "";
    if (!code.trim()) return { ok: false, error: "Empty Python code." };
    return runPythonExecuteTool(code);
  }
  if (name === "verify_web_code") {
    const language = typeof args.language === "string" ? args.language : "tsx";
    const code = typeof args.code === "string" ? args.code : "";
    const out = await verifyWebCodeTool(language, code);
    return { ok: out.ok, issues: out.issues };
  }
  if (name === "web_fetch_url") {
    const url = typeof args.url === "string" ? args.url.trim() : "";
    if (!isPublicHttpUrl(url)) {
      return { ok: false, error: "Only public HTTP/HTTPS URLs are permitted." };
    }
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "OpenManus-Agent/1.0" },
        signal: AbortSignal.timeout(7000),
      });
      const text = await res.text();
      const cleaned = text
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 10000);
      return { ok: res.ok, status: res.status, text: cleaned };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "Fetch failed" };
    }
  }
  return { ok: false, error: `Unknown OpenManus tool: ${name}` };
}

export type OpenManusRepairFn = (
  language: string,
  brokenCode: string,
  errorMessage: string,
  title: string
) => Promise<{ fixedCode: string } | null>;

export async function verifyAndHealMarkdownArtifacts(
  markdown: string,
  repairFn: OpenManusRepairFn,
  onStatus?: (stage: string) => void
): Promise<{
  markdown: string;
  changed: boolean;
  checkedCount: number;
  repairedCount: number;
}> {
  const regex = /```([a-zA-Z0-9_+#-]*)[ \t]*(?:\r?\n|(?=<!--|\/\*|\/\/))([\s\S]*?)```/g;
  const matches: Array<{ full: string; lang: string; body: string; index: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = regex.exec(markdown)) !== null) {
    const body = m[2].replace(/\r\n/g, "\n");
    if (body.trim().length >= 24) {
      matches.push({
        full: m[0],
        lang: (m[1] || "text").toLowerCase(),
        body,
        index: m.index,
      });
    }
  }

  if (matches.length === 0) {
    return { markdown, changed: false, checkedCount: 0, repairedCount: 0 };
  }

  let updated = markdown;
  let changed = false;
  let repairedCount = 0;

  // Inspect up to first 2 primary artifacts to stay fast
  for (const block of matches.slice(0, 2)) {
    const webLangs = new Set(["tsx", "jsx", "react", "ts", "typescript", "js", "javascript", "html", "htm"]);
    const compLangs = new Set(["python", "py", "c", "cpp", "c++", "cc"]);

    if (webLangs.has(block.lang)) {
      const check = await verifyWebCodeTool(block.lang, block.body);
      let finalCode = check.sanitizedCode;
      let blockChanged = finalCode !== block.body.trim();
      if (!check.ok && check.issues.length > 0) {
        onStatus?.("OpenManus: Verifying & refining code...");
        const repaired = await repairFn(
          block.lang,
          finalCode,
          `OpenManus sandbox check caught: ${check.issues.join(" | ")}`,
          `OpenManus ${block.lang.toUpperCase()} Artifact`
        );
        if (repaired?.fixedCode) {
          const recheck = await verifyWebCodeTool(block.lang, repaired.fixedCode);
          if (recheck.ok || recheck.issues.length < check.issues.length) {
            finalCode = recheck.sanitizedCode;
            blockChanged = true;
            repairedCount++;
          }
        }
      }
      if (blockChanged && finalCode) {
        changed = true;
        const replacement = `\`\`\`${block.lang}\n${finalCode}\n\`\`\``;
        updated = updated.replace(block.full, replacement);
      }
    } else if (compLangs.has(block.lang)) {
      const check = await verifyCompiledCodeTool(block.lang, block.body);
      if (!check.ok && check.issues.length > 0) {
        onStatus?.("OpenManus: Verifying & refining code...");
        const repaired = await repairFn(
          block.lang,
          block.body,
          `OpenManus compiler check caught: ${check.issues.join(" | ")}`,
          `OpenManus ${block.lang.toUpperCase()} Program`
        );
        if (repaired?.fixedCode) {
          const cleanFixed = sanitizeWebCodeBlock(block.lang, repaired.fixedCode);
          const recheck = await verifyCompiledCodeTool(block.lang, cleanFixed);
          if (recheck.ok) {
            const replacement = `\`\`\`${block.lang}\n${cleanFixed}\n\`\`\``;
            updated = updated.replace(block.full, replacement);
            changed = true;
            repairedCount++;
          }
        }
      }
    }
  }

  return {
    markdown: updated,
    changed,
    checkedCount: Math.min(matches.length, 2),
    repairedCount,
  };
}

export async function tryExternalOpenManusServer(
  prompt: string,
  mode: string
): Promise<{ text: string; model: string } | null> {
  const remoteUrl = process.env.OPENMANUS_API_URL?.trim();
  if (!remoteUrl) return null;
  try {
    const endpoint = remoteUrl.replace(/\/$/, "");
    const res = await fetch(`${endpoint}/run`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, mode }),
      signal: AbortSignal.timeout(25000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { result?: string; output?: string; text?: string };
    const text = (json.result || json.output || json.text || "").trim();
    if (!text) return null;
    return { text, model: "OpenManus (External Agent)" };
  } catch {
    return null;
  }
}
