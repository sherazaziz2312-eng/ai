import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Code2,
  Columns2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Maximize2,
  Minimize2,
  Monitor,
  Moon,
  Pencil,
  Play,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Sun,
  Tablet,
  Terminal,
  Wrench,
  X,
} from 'lucide-react';
import type { CodeArtifact } from '../types';
import { buildOneCompilerFilesPayload } from '../utils/onlineCompilers';

interface ArtifactPanelProps {
  artifact: CodeArtifact;
  allArtifacts: CodeArtifact[];
  onSelectArtifact: (artifact: CodeArtifact) => void;
  onUpdateArtifactCode?: (artifactId: string, newCode: string) => void;
  onClose: () => void;
  onRequestFix: (prompt: string) => void;
}

interface ConsoleEntry {
  level: 'log' | 'warn' | 'error';
  text: string;
  time: string;
}

function isCompiledPreviewLang(lang: string): boolean {
  const l = lang.toLowerCase().trim();
  return (
    l === 'tsx' ||
    l === 'jsx' ||
    l === 'react' ||
    l === 'ts' ||
    l === 'typescript' ||
    l === 'js' ||
    l === 'javascript'
  );
}

interface CompiledPreviewPayload {
  sourceKey: string;
  loading?: boolean;
  ok: boolean;
  compiledCode?: string;
  externalBundleJs?: string;
  externals?: string[];
  componentHint?: string;
  isReact?: boolean;
  error?: string;
}

function buildCompiledRequireHelper(hasThree: boolean, hasChart: boolean, hasD3: boolean): string {
  return `
    function __makeFallbackIcon(name) {
      return function LucideFallback(props) {
        const React = window.__KestrelReact;
        const size = (props && props.size) || 18;
        const strokeWidth = (props && props.strokeWidth) || 2;
        const className = (props && props.className) || '';
        const rest = Object.assign({}, props);
        delete rest.size; delete rest.strokeWidth; delete rest.className;
        return React.createElement('svg', Object.assign({
          xmlns: 'http://www.w3.org/2000/svg',
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: strokeWidth,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          className: className,
          'data-icon': name,
        }, rest), React.createElement('circle', { cx: 12, cy: 12, r: 8 }));
      };
    }

    function __buildRequire(extCache) {
      const React = window.__KestrelReact;
      const ReactNs = window.__KestrelReactNs || React;
      const ReactMod = Object.assign({ __esModule: true, default: React }, ReactNs);
      const ReactDOM = window.__KestrelReactDOM || {};
      const ReactDOMMod = Object.assign({ __esModule: true, default: ReactDOM }, ReactDOM);
      const ReactDOMClient = window.__KestrelReactDOMClient || ReactDOM;
      const ReactDOMClientMod = Object.assign({ __esModule: true, default: ReactDOMClient }, ReactDOMClient);

      const lucideBase = window.__KestrelLucide || {};
      const lucideProxy = new Proxy(lucideBase, {
        get(target, prop) {
          if (prop === '__esModule') return true;
          if (prop === 'default') return target;
          if (typeof prop === 'string') {
            if (prop in target) return target[prop];
            const lower = prop.toLowerCase();
            for (const k of Object.keys(target)) {
              if (k.toLowerCase() === lower) return target[k];
            }
            return __makeFallbackIcon(prop);
          }
          return target[prop];
        }
      });

      const motionBase = window.__KestrelMotion || {};
      const motionProxy = motionBase.motion || new Proxy({}, {
        get(_, tag) {
          return React.forwardRef(function MotionEl(props, ref) {
            const clean = Object.assign({}, props);
            delete clean.initial; delete clean.animate; delete clean.exit;
            delete clean.transition; delete clean.variants; delete clean.whileHover;
            delete clean.whileTap; delete clean.whileInView; delete clean.viewport;
            delete clean.layout; delete clean.layoutId;
            return React.createElement(String(tag), Object.assign({ ref }, clean));
          });
        }
      });
      const motionMod = {
        __esModule: true,
        default: motionBase,
        motion: motionProxy,
        m: motionBase.m || motionProxy,
        AnimatePresence: motionBase.AnimatePresence || function(p){ return React.createElement(React.Fragment, null, p.children); },
        MotionConfig: motionBase.MotionConfig || function(p){ return React.createElement(React.Fragment, null, p.children); },
        useAnimation: motionBase.useAnimation || function(){ return { start: function(){ return Promise.resolve(); }, stop: function(){}, set: function(){} }; },
        useInView: motionBase.useInView || function(){ return true; },
        useScroll: motionBase.useScroll || function(){ return { scrollY: { get: function(){ return 0; } }, scrollYProgress: { get: function(){ return 0; } } }; },
        useTransform: motionBase.useTransform || function(v){ return v; },
        useSpring: motionBase.useSpring || function(v){ return v; },
        useMotionValue: motionBase.useMotionValue || function(v){ return { get: function(){ return v; }, set: function(){} }; },
      };
      Object.assign(motionMod, motionBase, { motion: motionProxy });

      const cssProxy = new Proxy({}, { get: (_, k) => String(k) });

      return function __kestrelRequire(id) {
        if (id === 'react') return ReactMod;
        if (id === 'react/jsx-runtime' || id === 'react/jsx-dev-runtime') return Object.assign({ __esModule: true }, window.__KestrelReactJsxRuntime || {});
        if (id === 'react-dom') return ReactDOMMod;
        if (id === 'react-dom/client') return ReactDOMClientMod;
        if (id === 'lucide-react') return lucideProxy;
        if (id === 'framer-motion' || id === 'motion/react') return motionMod;
        if (/\\.(?:css|scss|sass|less)$/i.test(id)) return cssProxy;
        if (window.__KestrelExtModules && id in window.__KestrelExtModules) {
          return Object.assign({ __esModule: true }, window.__KestrelExtModules[id]);
        }
        if (extCache && id in extCache) return extCache[id];
        ${hasThree ? "if (id === 'three' && window.THREE) return window.THREE;" : ''}
        ${hasChart ? "if ((id === 'chart.js' || id === 'chart.js/auto') && window.Chart) return Object.assign({ __esModule: true, default: window.Chart, Chart: window.Chart }, window.Chart);" : ''}
        ${hasD3 ? "if (id === 'd3' && window.d3) return window.d3;" : ''}
        if (id === 'clsx') return { __esModule: true, default: function(){ return Array.prototype.slice.call(arguments).flat().filter(Boolean).join(' '); }, clsx: function(){ return Array.prototype.slice.call(arguments).flat().filter(Boolean).join(' '); } };
        if (id.startsWith('./') || id.startsWith('../') || id.startsWith('@/')) return cssProxy;
        throw new Error('Cannot resolve module ' + id);
      };
    }
    window.__KestrelRequireBuiltin = __buildRequire(null);
  `;
}



function extractOuterTagContent(source: string, tagName: string): string | null {
  const openTagRe = new RegExp(`<${tagName}\\b[^>]*>`, 'gi');
  const firstOpen = openTagRe.exec(source);
  if (!firstOpen) return null;
  const contentStart = firstOpen.index + firstOpen[0].length;
  const tagTokenRe = new RegExp(`<(\\/)?${tagName}\\b[^>]*>`, 'gi');
  tagTokenRe.lastIndex = contentStart;
  let depth = 1;
  let m: RegExpExecArray | null;
  while ((m = tagTokenRe.exec(source)) !== null) {
    if (m[1]) {
      depth--;
      if (depth === 0) {
        return source.slice(contentStart, m.index);
      }
    } else if (!m[0].endsWith('/>')) {
      depth++;
    }
  }
  return null;
}

function collectTopLevelScriptSetupBindings(rawJs: string): string[] {
  const names = new Set<string>();
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let inLineComment = false;
  let inBlockComment = false;
  let topLevelChunks: string[] = [];
  let chunk = '';

  for (let i = 0; i < rawJs.length; i++) {
    const ch = rawJs[i];
    const next = rawJs[i + 1] || '';

    if (inLineComment) {
      if (ch === '\n') {
        inLineComment = false;
        if (depth === 0) chunk += '\n';
      }
      continue;
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i++;
      }
      continue;
    }
    if (inSingle) {
      if (ch === '\\') { i++; continue; }
      if (ch === "'") inSingle = false;
      continue;
    }
    if (inDouble) {
      if (ch === '\\') { i++; continue; }
      if (ch === '"') inDouble = false;
      continue;
    }
    if (inTemplate) {
      if (ch === '\\') { i++; continue; }
      if (ch === '`') inTemplate = false;
      continue;
    }

    if (ch === '/' && next === '/') { inLineComment = true; i++; continue; }
    if (ch === '/' && next === '*') { inBlockComment = true; i++; continue; }
    if (ch === "'") { inSingle = true; continue; }
    if (ch === '"') { inDouble = true; continue; }
    if (ch === '`') { inTemplate = true; continue; }

    if (ch === '{') {
      if (depth === 0) {
        topLevelChunks.push(chunk + '{');
        chunk = '';
      }
      depth++;
    } else if (ch === '}') {
      depth = Math.max(0, depth - 1);
      if (depth === 0) chunk = '';
    } else if (depth === 0) {
      chunk += ch;
    }
  }
  if (chunk.trim()) topLevelChunks.push(chunk);

  const topSrc = topLevelChunks.join('\n');
  for (const m of topSrc.matchAll(/\b(?:const|let|var|function|class)\s+([A-Za-z_$][A-Za-z0-9_$]*)/g)) {
    names.add(m[1]);
  }
  for (const m of topSrc.matchAll(/\b(?:const|let|var)\s*\{([^}]+)\}/g)) {
    for (const part of m[1].split(',')) {
      const cleaned = part.trim().split('=')[0]?.trim();
      if (!cleaned) continue;
      const renamed = cleaned.includes(':') ? cleaned.split(':').pop()?.trim() : cleaned;
      if (renamed && /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(renamed)) {
        names.add(renamed);
      }
    }
  }
  for (const m of topSrc.matchAll(/\b(?:const|let|var)\s*\[([^\]]+)\]/g)) {
    for (const part of m[1].split(',')) {
      const cleaned = part.trim().replace(/^\.\.\./, '').split('=')[0]?.trim();
      if (cleaned && /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(cleaned)) {
        names.add(cleaned);
      }
    }
  }
  return Array.from(names);
}

const TELEMETRY_HEAD_SCRIPT = `<script>
(function(){
  function makeMemoryStorage() {
    var store = Object.create(null);
    return {
      getItem: function(k) { return Object.prototype.hasOwnProperty.call(store, String(k)) ? store[String(k)] : null; },
      setItem: function(k, v) { store[String(k)] = String(v); },
      removeItem: function(k) { delete store[String(k)]; },
      clear: function() { store = Object.create(null); },
      key: function(i) { return Object.keys(store)[i] || null; },
      get length() { return Object.keys(store).length; }
    };
  }
  ['localStorage', 'sessionStorage'].forEach(function(prop) {
    try {
      var s = window[prop];
      s.setItem('__k_test__', '1');
      s.removeItem('__k_test__');
    } catch (e) {
      try {
        var mem = makeMemoryStorage();
        Object.defineProperty(window, prop, { configurable: true, enumerable: true, get: function(){ return mem; } });
      } catch (e2) {}
    }
  });
  try {
    if (window.history) {
      var origPush = window.history.pushState;
      var origReplace = window.history.replaceState;
      window.history.pushState = function() { try { return origPush.apply(window.history, arguments); } catch(e){} };
      window.history.replaceState = function() { try { return origReplace.apply(window.history, arguments); } catch(e){} };
    }
  } catch (e) {}
  window.alert = function(msg){ sendLog('log', ['[notice]', msg]); };
  window.confirm = function(){ return true; };
  function isBenignMsg(msg) {
    return /ResizeObserver loop|Script error\.|Non-Error promise|Failed to load resource|ERR_BLOCKED|cdn\\.tailwindcss\\.com|THREE\\.WebGLRenderer|Multiple instances of Three\\.js|SwiftShader|Too many active WebGL|WebGL context/i.test(String(msg || ''));
  }
  var sendLog = function(level, args){
    try {
      var text = Array.prototype.slice.call(args).map(function(a){
        if (typeof a === 'object') { try { return JSON.stringify(a); } catch(e){ return String(a); } }
        return String(a);
      }).join(' ');
      if (isBenignMsg(text)) return;
      window.parent.postMessage({ type: 'kestrel-artifact-console', level: level, text: text }, '*');
    } catch(e){}
  };
  var oLog = console.log, oWarn = console.warn;
  console.log = function(){ sendLog('log', arguments); oLog.apply(console, arguments); };
  console.warn = function(){
    var first = String(arguments[0] || '');
    if (isBenignMsg(first)) return;
    sendLog('warn', arguments);
    oWarn.apply(console, arguments);
  };
  console.error = function(){ sendLog('log', arguments); };
  window.addEventListener('error', function(e){
    var raw = (e.error && e.error.name ? (e.error.name + ': ' + (e.error.message || e.message)) : (e.message || ''));
    var msg = String(raw || '');
    if (!msg || isBenignMsg(msg)) return;
    window.parent.postMessage({ type: 'kestrel-artifact-error', error: msg }, '*');
  });
  window.addEventListener('unhandledrejection', function(e){
    var r = e.reason;
    var raw = r && typeof r === 'object' ? ((r.name ? r.name + ': ' : '') + (r.message || String(r))) : String(r || '');
    if (!raw || isBenignMsg(raw)) return;
    window.parent.postMessage({ type: 'kestrel-artifact-error', error: raw }, '*');
  });
})();
</script>`;

function prepareHtmlModulePreview(htmlInput: string, origin: string): {
  html: string;
  importMapTag: string;
} {
  if (!origin) return { html: htmlInput, importMapTag: '' };

  let out = htmlInput
    .replace(
      /(from\s+["'])https?:\/\/(?:unpkg\.com|cdn\.jsdelivr\.net\/npm|esm\.sh|cdn\.skypack\.dev)\/three(?:@[^/"']+)?\/examples\/jsm\/([^"'?]+)(?:\?[^"']*)?(["'])/gi,
      '$1three/addons/$2$3'
    )
    .replace(
      /(from\s+["'])https?:\/\/(?:unpkg\.com|cdn\.jsdelivr\.net\/npm|esm\.sh|cdn\.skypack\.dev)\/three(?:@[^/"']+)?\/addons\/([^"'?]+)(?:\?[^"']*)?(["'])/gi,
      '$1three/addons/$2$3'
    )
    .replace(
      /(from\s+["'])https?:\/\/(?:unpkg\.com|cdn\.jsdelivr\.net\/npm|esm\.sh|cdn\.skypack\.dev)\/three(?:@[^/"']+)?(?:\/build\/three\.(?:module|core)\.js)?(?:\?[^"']*)?(["'])/gi,
      '$1three$2'
    );

  const localThreeImports: Record<string, string> = {
    three: `${origin}/vendor/esm/three.mjs`,
    'three/': `${origin}/vendor/esm/three/`,
    'three/addons/': `${origin}/vendor/esm/three/addons/`,
    'three/examples/jsm/': `${origin}/vendor/esm/three/examples/jsm/`,
  };

  // Detect ANY bare ES module specifier inside <script type="module"> blocks so any external package works seamlessly
  const bareModuleSpecs = new Set<string>();
  const modScriptRegex = /<script\b[^>]*type=["']module["'][^>]*>([\s\S]*?)<\/script>/gi;
  let modMatch: RegExpExecArray | null;
  while ((modMatch = modScriptRegex.exec(out)) !== null) {
    const body = modMatch[1] || '';
    for (const m of body.matchAll(/\b(?:import|from)\s*["']([^"']+)["']/g)) {
      bareModuleSpecs.add(m[1]);
    }
    for (const m of body.matchAll(/\bimport\s*\(\s*["']([^"']+)["']\s*\)/g)) {
      bareModuleSpecs.add(m[1]);
    }
  }

  const autoBareImports: Record<string, string> = {};
  for (const rawSpec of bareModuleSpecs) {
    const spec = rawSpec.trim();
    if (
      !spec ||
      spec.startsWith('.') ||
      spec.startsWith('/') ||
      spec.startsWith('http://') ||
      spec.startsWith('https://') ||
      spec.startsWith('data:') ||
      spec.startsWith('blob:') ||
      spec === 'three' ||
      spec.startsWith('three/')
    ) {
      continue;
    }
    autoBareImports[spec] = `https://esm.sh/${spec}`;
    const pkgRoot = spec.startsWith('@')
      ? spec.split('/').slice(0, 2).join('/')
      : spec.split('/')[0];
    if (pkgRoot && pkgRoot !== spec) {
      autoBareImports[pkgRoot] = `https://esm.sh/${pkgRoot}`;
    }
    if (pkgRoot && !(`${pkgRoot}/` in autoBareImports)) {
      autoBareImports[`${pkgRoot}/`] = `https://esm.sh/${pkgRoot}/`;
    }
  }

  let existingMap: Record<string, unknown> = {};
  const mapRegex = /<script\b[^>]*type=["']importmap["'][^>]*>([\s\S]*?)<\/script>/i;
  const mapMatch = out.match(mapRegex);
  const usesThreeEsm =
    /\b(?:import|from)\s*["']three(?:\/[^"']*)?["']/i.test(out) ||
    /\bimport\s*\(\s*["']three(?:\/[^"']*)?["']\s*\)/i.test(out);

  if (mapMatch) {
    try {
      existingMap = JSON.parse(mapMatch[1].trim()) as Record<string, unknown>;
    } catch {
      existingMap = {};
    }
    const importsObj = (existingMap.imports && typeof existingMap.imports === 'object'
      ? { ...(existingMap.imports as Record<string, string>) }
      : {}) as Record<string, string>;

    for (const [k, v] of Object.entries(autoBareImports)) {
      if (!(k in importsObj)) {
        importsObj[k] = v;
      }
    }
    if (usesThreeEsm || 'three' in importsObj || 'three/' in importsObj || 'three/addons/' in importsObj) {
      Object.assign(importsObj, localThreeImports);
    }
    if (Object.keys(importsObj).length > 0) {
      existingMap.imports = importsObj;
      out = out.replace(mapRegex, '');
      return {
        html: out,
        importMapTag: `<script type="importmap">${JSON.stringify(existingMap)}</script>`,
      };
    }
    return { html: out, importMapTag: '' };
  }

  const combinedImports: Record<string, string> = {
    ...autoBareImports,
    ...(usesThreeEsm ? localThreeImports : {}),
  };

  if (Object.keys(combinedImports).length > 0) {
    return {
      html: out,
      importMapTag: `<script type="importmap">${JSON.stringify({ imports: combinedImports })}</script>`,
    };
  }

  return { html: out, importMapTag: '' };
}

export function buildPreviewSrcDoc(
  artifact: CodeArtifact,
  customCode?: string,
  canvasSurface: 'dark' | 'light' = 'dark',
  compiledPayload?: CompiledPreviewPayload | null
): string {
  const lang = artifact.language.toLowerCase();
  const code = customCode ?? artifact.code;
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const bgColor = canvasSurface === 'light' ? '#FAFAF9' : '#09090B';
  const fgColor = canvasSurface === 'light' ? '#18181B' : '#F4F4F5';
  const cardBg = canvasSurface === 'light' ? '#FFFFFF' : '#111114';
  const borderCol =
    canvasSurface === 'light' ? 'rgba(24,24,27,0.1)' : 'rgba(255,255,255,0.09)';
  const dotCol =
    canvasSurface === 'light' ? 'rgba(24,24,27,0.08)' : 'rgba(255,255,255,0.07)';

  if (lang === 'mermaid') {
    const escaped = code.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <script src="https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: ${bgColor};
      background-image: radial-gradient(${dotCol} 1px, transparent 1px);
      background-size: 20px 20px;
      padding: 24px;
      color: ${fgColor};
      font-family: system-ui, -apple-system, sans-serif;
    }
    .mermaid svg { max-width: 100%; height: auto; }
  </style>
</head>
<body>
  <div id="mermaid-target"></div>
  <script>
    (async function(){
      try {
        mermaid.initialize({ startOnLoad: false, theme: ${JSON.stringify(canvasSurface === 'light' ? 'default' : 'dark')}, securityLevel: 'strict' });
        const src = ${JSON.stringify(code)};
        const out = await mermaid.render('mermaid_svg_render', src);
        document.getElementById('mermaid-target').innerHTML = out.svg;
      } catch (e) {
        window.parent.postMessage({ type: 'kestrel-artifact-error', error: String(e && e.message ? e.message : e) }, '*');
        document.getElementById('mermaid-target').innerHTML = '<pre style="color:#94a3b8;font-size:13px">' + ${JSON.stringify(escaped)} + '</pre>';
      }
    })();
  </script>
</body>
</html>`;
  }

  if (lang === 'svg') {
    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: ${bgColor};
      background-image: radial-gradient(${dotCol} 1px, transparent 1px);
      background-size: 20px 20px;
      padding: 24px;
    }
    svg { max-width: 100%; max-height: 88vh; height: auto; box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35); border-radius: 10px; background: white; }
  </style>
</head>
<body>${code}</body>
</html>`;
  }

  if (lang === 'latex' || lang === 'tex') {
    const safeTex = JSON.stringify(code).replace(/<\/script/gi, '<\\/script');
    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css" />
  <script src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js"></script>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 36px 28px;
      background: ${bgColor};
      color: ${fgColor};
      font-family: Georgia, Cambria, 'Times New Roman', serif;
      line-height: 1.75;
    }
    .sheet {
      max-width: 720px;
      margin: 0 auto;
      padding: 28px 32px;
      background: ${cardBg};
      border: 1px solid ${borderCol};
      border-radius: 12px;
      font-size: 16px;
      white-space: pre-wrap;
    }
  </style>
</head>
<body>
  <div id="tex-sheet" class="sheet"></div>
  <script>
    try {
      const src = ${safeTex};
      const sheet = document.getElementById('tex-sheet');
      const hasDisplayDelims = /\\$\\$|\\$[^$\\n]+\\$|\\\\\\[|\\\\\\(|\\\\begin\\{/.test(src);
      if (hasDisplayDelims) {
        sheet.textContent = src;
        renderMathInElement(sheet, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false },
            { left: '\\\\[', right: '\\\\]', display: true },
            { left: '\\\\(', right: '\\\\)', display: false },
          ],
          throwOnError: false,
        });
      } else {
        katex.render(src, sheet, { displayMode: true, throwOnError: false });
      }
    } catch (e) {
      window.parent.postMessage({ type: 'kestrel-artifact-error', error: String(e && e.message ? e.message : e) }, '*');
    }
  </script>
</body>
</html>`;
  }

  if (lang === 'diff' || lang === 'patch') {
    const safeDiff = JSON.stringify(code).replace(/<\/script/gi, '<\\/script');
    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 16px; background: #07090E; color: #E2E8F0; font-family: ui-monospace, SFMono-Regular, monospace; font-size: 12.5px; line-height: 1.55; }
    .diff-box { border: 1px solid rgba(255,255,255,0.08); border-radius: 10px; overflow: hidden; background: #0B0E14; }
    .dline { padding: 1px 12px; white-space: pre-wrap; word-break: break-word; border-left: 3px solid transparent; }
    .add { background: rgba(16, 185, 129, 0.12); color: #86EFAC; border-left-color: #10B981; }
    .del { background: rgba(239, 68, 68, 0.12); color: #FCA5A5; border-left-color: #EF4444; }
    .hunk { background: rgba(59, 130, 246, 0.12); color: #93C5FD; border-left-color: #3B82F6; font-weight: 600; padding-top: 4px; padding-bottom: 4px; }
    .meta { color: #94A3B8; background: rgba(255,255,255,0.03); font-weight: 600; }
  </style>
</head>
<body>
  <div id="diff-root" class="diff-box"></div>
  <script>
    const root = document.getElementById('diff-root');
    const lines = ${safeDiff}.split('\\n');
    for (const l of lines) {
      const div = document.createElement('div');
      let cls = 'dline';
      if (l.startsWith('+++') || l.startsWith('---') || l.startsWith('diff ') || l.startsWith('index ')) cls += ' meta';
      else if (l.startsWith('@@')) cls += ' hunk';
      else if (l.startsWith('+')) cls += ' add';
      else if (l.startsWith('-')) cls += ' del';
      div.className = cls;
      div.textContent = l || ' ';
      root.appendChild(div);
    }
  </script>
</body>
</html>`;
  }

  if (lang === 'vue') {
    const outerTemplate = extractOuterTagContent(code, 'template');
    const scriptSetupMatch = code.match(/<script\s+setup[^>]*>([\s\S]*?)<\/script>/i);
    const scriptMatch = code.match(/<script(?![^>]*setup)[^>]*>([\s\S]*?)<\/script>/i);
    const styleMatch = code.match(/<style[^>]*>([\s\S]*?)<\/style>/i);

    const tplHtml = outerTemplate ? outerTemplate.trim() : '<div class="p-6">Vue Template</div>';
    const cssText = styleMatch ? styleMatch[1].replace(/<\/style/gi, '<\\/style') : '';
    const isSetup = Boolean(scriptSetupMatch);
    const rawScriptBody = (scriptSetupMatch?.[1] || scriptMatch?.[1] || '').trim();
    const externalVueImports = [
      ...rawScriptBody.matchAll(/^\s*import\s+[\s\S]*?\s+from\s+['"]([^'"]+)['"];?\s*$/gm),
    ]
      .map((m) => m[1])
      .filter((pkg) => pkg !== 'vue' && !pkg.startsWith('vue/'));
    const rawJs = rawScriptBody
      .replace(/^\s*import\s+[\s\S]*?\s+from\s+['"]vue(?:\/[^'"]*)?['"];?\s*$/gm, '')
      .replace(/^\s*import\s+[\s\S]*?\s+from\s+['"][^'"]+['"];?\s*$/gm, '')
      .trim();

    let componentScript = '';
    if (externalVueImports.length > 0) {
      componentScript = `throw new Error(${JSON.stringify(
        `Cannot resolve external package "${externalVueImports[0]}" in inbuilt Vue preview`
      )});`;
    } else if (isSetup) {
      const expose = collectTopLevelScriptSetupBindings(rawJs).join(', ');
      componentScript = `
        const { ref, reactive, computed, watch, onMounted, onUnmounted } = Vue;
        const appDef = {
          template: ${JSON.stringify(tplHtml)},
          setup() {
            ${rawJs}
            return { ${expose} };
          }
        };
        Vue.createApp(appDef).mount('#app');
      `;
    } else if (rawJs) {
      const cleanedOpt = rawJs.replace(/export\s+default\s+/, 'const appDef = ');
      componentScript = `
        ${cleanedOpt}
        appDef.template = appDef.template || ${JSON.stringify(tplHtml)};
        Vue.createApp(appDef).mount('#app');
      `;
    } else {
      componentScript = `
        Vue.createApp({ template: ${JSON.stringify(tplHtml)} }).mount('#app');
      `;
    }

    const safeVueJs = JSON.stringify(componentScript).replace(/<\/script/gi, '<\\/script');
    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  ${TELEMETRY_HEAD_SCRIPT}
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://unpkg.com/vue@3/dist/vue.global.prod.js"></script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
  <style>
    body { margin: 0; min-height: 100vh; font-family: system-ui, -apple-system, sans-serif; background: ${canvasSurface === 'light' ? '#ffffff' : '#0B0E14'}; color: ${fgColor}; }
    ${cssText}
  </style>
</head>
<body>
  <div id="app"></div>
  <script>
    try {
      const compiled = Babel.transform(${safeVueJs}, { presets: ['typescript'] }).code;
      (new Function(compiled))();
    } catch (e) {
      window.parent.postMessage({ type: 'kestrel-artifact-error', error: String(e && e.message ? e.message : e) }, '*');
    }
  </script>
</body>
</html>`;
  }

  if (lang === 'css' || lang === 'scss') {
    const safeCss = code.replace(/<\/style/gi, '<\\/style');
    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  ${TELEMETRY_HEAD_SCRIPT}
  <style>
    body { margin: 0; padding: 28px; font-family: system-ui, -apple-system, sans-serif; background: ${bgColor}; color: ${fgColor}; }
    .showcase-grid { max-width: 720px; margin: 0 auto; display: grid; gap: 18px; }
    .showcase-note { font-size: 12px; color: #94A3B8; text-transform: uppercase; letter-spacing: 0.08em; }
  </style>
  <style>${safeCss}</style>
</head>
<body>
  <div class="showcase-grid">
    <div class="showcase-note">Live CSS Stylesheet Preview</div>
    <div class="card">
      <h1>Heading &amp; Typography</h1>
      <h2>Secondary Section Title</h2>
      <p>Sample paragraph showing colors, spacing, border radius, and typography tokens from your stylesheet.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px;">
        <button class="btn btn-primary button primary" type="button">Primary Action</button>
        <button class="btn btn-secondary button secondary" type="button">Secondary</button>
      </div>
    </div>
    <form class="card form" onsubmit="return false;">
      <label for="demo-in">Sample Input</label>
      <input id="demo-in" class="input" type="text" placeholder="Type to preview focus & input rules..." />
    </form>
  </div>
</body>
</html>`;
  }

  if (lang === 'csv' || lang === 'tsv') {
    const delim = lang === 'tsv' ? '\t' : ',';
    const safeRaw = JSON.stringify(code).replace(/<\/script/gi, '<\\/script');
    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 20px; background: ${bgColor}; color: ${fgColor}; font-family: system-ui, -apple-system, sans-serif; font-size: 13px; }
    .meta { color: #94A3B8; font-family: ui-monospace, monospace; font-size: 12px; margin-bottom: 12px; }
    .wrap { overflow-x: auto; border: 1px solid ${borderCol}; border-radius: 8px; }
    table { width: 100%; border-collapse: collapse; background: ${cardBg}; }
    th, td { border-bottom: 1px solid ${borderCol}; border-right: 1px solid ${borderCol}; padding: 7px 10px; text-align: left; }
    th { background: rgba(59, 130, 246, 0.1); color: #60A5FA; font-weight: 600; position: sticky; top: 0; }
    tr:hover td { background: rgba(148,163,184,0.06); }
  </style>
</head>
<body>
  <div id="meta" class="meta"></div>
  <div class="wrap"><table id="tbl"></table></div>
  <script>
    (function(){
      function parseDelim(text, sep) {
        const rows = [];
        let row = [], cell = '', inQ = false;
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          if (ch === '"') {
            if (inQ && text[i+1] === '"') { cell += '"'; i++; }
            else inQ = !inQ;
          } else if (ch === sep && !inQ) {
            row.push(cell); cell = '';
          } else if ((ch === '\\n' || ch === '\\r') && !inQ) {
            if (ch === '\\r' && text[i+1] === '\\n') i++;
            row.push(cell); rows.push(row); row = []; cell = '';
          } else {
            cell += ch;
          }
        }
        if (cell.length || row.length) { row.push(cell); rows.push(row); }
        return rows.filter(r => r.some(c => c.trim().length > 0));
      }
      const rows = parseDelim(${safeRaw}, ${JSON.stringify(delim)});
      const tbl = document.getElementById('tbl');
      if (rows.length > 0) {
        document.getElementById('meta').textContent = ${JSON.stringify(lang.toUpperCase())} + ' · ' + (rows.length - 1) + ' rows · ' + rows[0].length + ' columns';
        const thead = document.createElement('thead');
        const hr = document.createElement('tr');
        rows[0].forEach(h => { const th = document.createElement('th'); th.textContent = h; hr.appendChild(th); });
        thead.appendChild(hr);
        tbl.appendChild(thead);
        const tbody = document.createElement('tbody');
        rows.slice(1, 500).forEach(r => {
          const tr = document.createElement('tr');
          rows[0].forEach((_, ci) => { const td = document.createElement('td'); td.textContent = r[ci] ?? ''; tr.appendChild(td); });
          tbody.appendChild(tr);
        });
        tbl.appendChild(tbody);
      }
    })();
  </script>
</body>
</html>`;
  }

  if (lang === 'xml') {
    const safeXml = JSON.stringify(code).replace(/<\/script/gi, '<\\/script');
    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { margin: 0; padding: 20px; background: #0B0E14; color: #E2E8F0; font-family: ui-monospace, SFMono-Regular, monospace; font-size: 13px; line-height: 1.6; }
    details { margin-left: 16px; }
    summary { cursor: pointer; color: #60A5FA; }
    .attr { color: #FDBA74; } .text { color: #86EFAC; margin-left: 18px; }
  </style>
</head>
<body>
  <div id="xml-root"></div>
  <script>
    try {
      const doc = new DOMParser().parseFromString(${safeXml}, 'application/xml');
      const err = doc.querySelector('parsererror');
      if (err) throw new Error(err.textContent || 'Invalid XML');
      function renderEl(node) {
        if (node.nodeType === 3) {
          const t = node.textContent.trim();
          if (!t) return null;
          const d = document.createElement('div'); d.className = 'text'; d.textContent = t; return d;
        }
        if (node.nodeType !== 1) return null;
        const det = document.createElement('details'); det.open = true;
        const sum = document.createElement('summary');
        const attrs = Array.from(node.attributes || []).map(a => ' ' + a.name + '="' + a.value + '"').join('');
        sum.innerHTML = '&lt;' + node.tagName + '<span class="attr">' + attrs.replace(/</g, '&lt;') + '</span>&gt;';
        det.appendChild(sum);
        Array.from(node.childNodes).forEach(ch => { const el = renderEl(ch); if (el) det.appendChild(el); });
        return det;
      }
      const rootEl = renderEl(doc.documentElement);
      if (rootEl) document.getElementById('xml-root').appendChild(rootEl);
    } catch (e) {
      window.parent.postMessage({ type: 'kestrel-artifact-error', error: String(e && e.message ? e.message : e) }, '*');
    }
  </script>
</body>
</html>`;
  }

  if (lang === 'markdown' || lang === 'md') {
    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"></script>
  <style>
    body { margin: 0; padding: 32px; background: ${bgColor}; color: ${fgColor}; font-family: system-ui, -apple-system, sans-serif; line-height: 1.72; }
    article { max-width: 740px; margin: 0 auto; }
    h1, h2, h3 { margin-top: 1.4em; margin-bottom: 0.5em; }
    code { background: rgba(148,163,184,0.14); padding: 2px 6px; border-radius: 4px; font-family: ui-monospace, monospace; font-size: 0.9em; }
    pre { background: #111622; color: #E2E8F0; padding: 14px; border-radius: 8px; overflow-x: auto; border: 1px solid rgba(255,255,255,0.08); }
    pre code { background: none; padding: 0; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; }
    th, td { border: 1px solid ${borderCol}; padding: 8px 12px; text-align: left; }
    th { background: rgba(148,163,184,0.08); }
    blockquote { border-left: 3px solid #3B82F6; padding-left: 14px; opacity: 0.85; margin: 14px 0; }
  </style>
</head>
<body>
  <article id="md-out"></article>
  <script>
    try {
      document.getElementById('md-out').innerHTML = marked.parse(${JSON.stringify(code)});
    } catch (e) {
      window.parent.postMessage({ type: 'kestrel-artifact-error', error: String(e) }, '*');
    }
  </script>
</body>
</html>`;
  }

  if (lang === 'json' || lang === 'yaml' || lang === 'yml') {
    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <script src="https://cdn.jsdelivr.net/npm/js-yaml@4.1.0/dist/js-yaml.min.js"></script>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 20px; background: #0B0E14; color: #E2E8F0; font-family: system-ui, -apple-system, sans-serif; font-size: 13px; }
    .meta { display: flex; gap: 12px; margin-bottom: 14px; color: #94A3B8; font-family: ui-monospace, monospace; font-size: 12px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 16px; background: #101521; border-radius: 8px; overflow: hidden; }
    th, td { border: 1px solid rgba(255,255,255,0.08); padding: 7px 10px; text-align: left; }
    th { background: #161C2C; color: #93C5FD; font-weight: 600; }
    details { margin-left: 14px; font-family: ui-monospace, monospace; line-height: 1.6; }
    summary { cursor: pointer; color: #60A5FA; }
    .leaf { margin-left: 16px; font-family: ui-monospace, monospace; line-height: 1.6; }
    .k { color: #93C5FD; } .v-str { color: #86EFAC; } .v-num { color: #FDBA74; } .v-bool { color: #C4B5FD; }
  </style>
</head>
<body>
  <div id="stats" class="meta"></div>
  <div id="table-view"></div>
  <div id="tree-view"></div>
  <script>
    try {
      const raw = ${JSON.stringify(code)};
      const data = ${JSON.stringify(lang)} === 'json' ? JSON.parse(raw) : jsyaml.load(raw);
      const statsEl = document.getElementById('stats');
      if (Array.isArray(data)) {
        statsEl.textContent = 'Array · ' + data.length + ' items';
        if (data.length > 0 && typeof data[0] === 'object' && data[0] !== null) {
          const cols = Array.from(new Set(data.slice(0, 40).flatMap(r => r && typeof r === 'object' ? Object.keys(r) : []))).slice(0, 10);
          if (cols.length > 0) {
            const tbl = document.createElement('table');
            tbl.innerHTML = '<thead><tr>' + cols.map(c => '<th>' + c + '</th>').join('') + '</tr></thead><tbody>' +
              data.slice(0, 100).map(r => '<tr>' + cols.map(c => '<td>' + (r && r[c] !== undefined ? (typeof r[c] === 'object' ? JSON.stringify(r[c]) : String(r[c])) : '') + '</td>').join('') + '</tr>').join('') +
              '</tbody>';
            document.getElementById('table-view').appendChild(tbl);
          }
        }
      } else if (data && typeof data === 'object') {
        statsEl.textContent = 'Object · ' + Object.keys(data).length + ' top-level keys';
      } else {
        statsEl.textContent = typeof data;
      }
      function renderNode(key, val) {
        if (val && typeof val === 'object') {
          const d = document.createElement('details');
          d.open = true;
          const s = document.createElement('summary');
          s.textContent = (key !== null ? key + ': ' : '') + (Array.isArray(val) ? '[' + val.length + ']' : '{' + Object.keys(val).length + '}');
          d.appendChild(s);
          for (const [k, v] of Object.entries(val)) d.appendChild(renderNode(k, v));
          return d;
        }
        const div = document.createElement('div');
        div.className = 'leaf';
        const cls = typeof val === 'number' ? 'v-num' : typeof val === 'boolean' ? 'v-bool' : 'v-str';
        div.innerHTML = (key !== null ? '<span class="k">' + key + '</span>: ' : '') + '<span class="' + cls + '">' + JSON.stringify(val) + '</span>';
        return div;
      }
      document.getElementById('tree-view').appendChild(renderNode('root', data));
    } catch (e) {
      window.parent.postMessage({ type: 'kestrel-artifact-error', error: String(e && e.message ? e.message : e) }, '*');
    }
  </script>
</body>
</html>`;
  }

  if (lang === 'sql') {
    const safeSql = JSON.stringify(code).replace(/<\/script/gi, '<\\/script');
    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <script src="https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/sql-wasm.js"></script>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 20px; background: #0B0E14; color: #E2E8F0; font-family: system-ui, -apple-system, sans-serif; font-size: 13px; }
    .status { color: #94A3B8; font-family: ui-monospace, monospace; font-size: 12px; margin-bottom: 14px; }
    .block { margin-bottom: 18px; }
    .q-title { font-family: ui-monospace, monospace; font-size: 11px; color: #93C5FD; margin-bottom: 6px; }
    table { width: 100%; border-collapse: collapse; background: #101521; border: 1px solid rgba(255,255,255,0.08); }
    th, td { border: 1px solid rgba(255,255,255,0.08); padding: 7px 10px; text-align: left; }
    th { background: #161C2C; color: #E2E8F0; font-weight: 600; }
  </style>
</head>
<body>
  <div id="status" class="status">Initializing SQLite engine...</div>
  <div id="results"></div>
  <script>
    (async function(){
      try {
        const SQL = await initSqlJs({
          locateFile: f => 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/' + f
        });
        const db = new SQL.Database();
        const sqlText = ${safeSql};
        const out = document.getElementById('results');
        const stmts = sqlText.split(/;\\s*(?=\\n|$)/).map(s => s.trim()).filter(Boolean);
        let tablesRendered = 0;
        for (const stmt of stmts) {
          const res = db.exec(stmt);
          if (res.length > 0) {
            for (const table of res) {
              tablesRendered++;
              const wrap = document.createElement('div');
              wrap.className = 'block';
              const qh = document.createElement('div');
              qh.className = 'q-title';
              qh.textContent = stmt.split('\\n')[0].slice(0, 90) + ' (' + table.values.length + ' rows)';
              wrap.appendChild(qh);
              const tbl = document.createElement('table');
              tbl.innerHTML = '<thead><tr>' + table.columns.map(c => '<th>' + c + '</th>').join('') + '</tr></thead><tbody>' +
                table.values.map(row => '<tr>' + row.map(v => '<td>' + (v === null ? 'NULL' : String(v)) + '</td>').join('') + '</tr>').join('') +
                '</tbody>';
              wrap.appendChild(tbl);
              out.appendChild(wrap);
            }
          }
        }
        document.getElementById('status').textContent = 'Executed ' + stmts.length + ' SQL statements · ' + tablesRendered + ' result set(s)';
      } catch (e) {
        document.getElementById('status').textContent = 'SQLite · Verifying query...';
        window.parent.postMessage({ type: 'kestrel-artifact-error', error: String(e && e.message ? e.message : e) }, '*');
      }
    })();
  </script>
</body>
</html>`;
  }

  if (lang === 'python' || lang === 'py') {
    return `<!doctype html><html><head><meta charset="utf-8" /></head><body style="margin:0;padding:24px;background:#0B0E14;color:#94A3B8;font-family:ui-monospace,monospace;font-size:13px;">Routing Python execution to Online Compiler...</body></html>`;
  }

  if (lang === 'javascript' || lang === 'js' || lang === 'typescript' || lang === 'ts') {
    if (!compiledPayload || compiledPayload.loading) {
      return `<!doctype html><html><head><meta charset="utf-8" /><style>html,body{height:100%;margin:0;display:flex;align-items:center;justify-content:center;background:#09090B;color:#A1A1AA;font-family:ui-monospace,SFMono-Regular,monospace;font-size:12px;}</style></head><body>Compiling ${lang.toUpperCase()} preview...</body></html>`;
    }
    const compiledJs = compiledPayload.compiledCode || '';
    const externalBundleJs = compiledPayload.externalBundleJs || '';
    const safeExternalBundle = externalBundleJs.replace(/<\/script/gi, '<\\/script');
    const externals = compiledPayload.externals || [];
    const componentHint = compiledPayload.componentHint || 'App';
    const extJson = JSON.stringify(externals).replace(/<\/script/gi, '<\\/script');
    const cjsJson = JSON.stringify(compiledJs).replace(/<\/script/gi, '<\\/script');
    const hasDomReact =
      Boolean(compiledPayload.isReact) ||
      Boolean(externalBundleJs) ||
      /__KestrelReact|React\.createElement|ReactDOM|createRoot/.test(compiledJs) ||
      /\b(?:from\s+["'](?:react|lucide-react|framer-motion|motion\/react|recharts)[^"']*["']|export\s+default\s+(?:function|class))\b/.test(
        code
      );
    const hasDomCanvas = /\b(?:document\.|getElementById|querySelector|createElement|innerHTML|appendChild|getContext|THREE|WebGLRenderer|requestAnimationFrame|Chart|Phaser|PIXI|Konva|p5|d3)\b/.test(
      code
    );
    const isUiPreview = hasDomReact || hasDomCanvas;
    const hasThreeExt = externals.some((e) => e === 'three' || e.startsWith('three/'));
    const needsChartJs = externals.includes('chart.js') && !externalBundleJs;
    const needsD3 = externals.includes('d3') && !externalBundleJs;
    const needsImportMap = isUiPreview || hasThreeExt;

    const reactHookNames = [
      'useState', 'useEffect', 'useLayoutEffect', 'useMemo', 'useRef', 'useCallback',
      'useReducer', 'useContext', 'createContext', 'Fragment', 'memo', 'forwardRef',
      'useId', 'useTransition', 'useDeferredValue', 'useImperativeHandle',
      'useSyncExternalStore', 'StrictMode', 'Suspense', 'Children', 'cloneElement',
      'isValidElement', 'createElement', 'createRef', 'Component', 'lazy', 'startTransition',
    ];
    const missingHooks = hasDomReact
      ? reactHookNames.filter((h) => !new RegExp(`\\b(?:const|let|var|function|class)\\s+${h}\\b`).test(compiledJs))
      : [];
    const hookDestructure = missingHooks.length ? `const { ${missingHooks.join(', ')} } = React;` : '';
    const createPortalDecl =
      hasDomReact && !/\b(?:const|let|var|function)\s+createPortal\b/.test(compiledJs)
        ? `const createPortal = ReactDOM.createPortal;`
        : '';
    const motionMissing =
      hasDomReact && !/\b(?:const|let|var|function|class)\s+motion\b/.test(compiledJs)
        ? `const motion = (window.__KestrelMotion && window.__KestrelMotion.motion) || undefined;`
        : '';
    const animatePresenceMissing =
      hasDomReact && !/\b(?:const|let|var|function|class)\s+AnimatePresence\b/.test(compiledJs)
        ? `const AnimatePresence = (window.__KestrelMotion && window.__KestrelMotion.AnimatePresence) || function(p){ return React.createElement(React.Fragment, null, p.children); };`
        : '';

    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  ${TELEMETRY_HEAD_SCRIPT}
  ${needsImportMap ? `<script type="importmap">${JSON.stringify({
    imports: {
      react: `${origin}/vendor/esm/react.mjs`,
      'react/jsx-runtime': `${origin}/vendor/esm/react-jsx-runtime.mjs`,
      'react/jsx-dev-runtime': `${origin}/vendor/esm/react-jsx-runtime.mjs`,
      'react-dom': `${origin}/vendor/esm/react-dom.mjs`,
      'react-dom/client': `${origin}/vendor/esm/react-dom-client.mjs`,
      three: `${origin}/vendor/esm/three.mjs`,
      'three/': `${origin}/vendor/esm/three/`,
      'three/addons/': `${origin}/vendor/esm/three/addons/`,
      'three/examples/jsm/': `${origin}/vendor/esm/three/examples/jsm/`,
    },
  })}</script>` : ''}
  ${isUiPreview ? '<script src="https://cdn.tailwindcss.com"></script>' : ''}
  ${isUiPreview ? `<script src="${origin}/vendor/kestrel-runtime.js"></script>` : ''}
  ${needsChartJs ? '<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js"></script>' : ''}
  ${needsD3 ? '<script src="https://cdn.jsdelivr.net/npm/d3@7/dist/d3.min.js"></script>' : ''}
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body, #root { height: 100%; min-height: 100%; width: 100%; margin: 0; }
    ${isUiPreview
      ? `body { background: ${canvasSurface === 'light' ? '#ffffff' : '#0B0D11'}; color: ${fgColor}; font-family: system-ui, -apple-system, sans-serif; overflow: auto; }
         .bar { display: none; }
         #dom-mount:empty, #app:empty, #console-out:empty { display: none; }`
      : `body { padding: 20px; background: #09090B; color: #F4F4F5; font-family: ui-monospace, SFMono-Regular, monospace; font-size: 13px; line-height: 1.55; }
         .bar { display: flex; justify-content: space-between; color: #A1A1AA; font-size: 12px; padding-bottom: 10px; border-bottom: 1px solid rgba(255,255,255,0.08); margin-bottom: 12px; }
         #dom-mount:not(:empty), #app:not(:empty), #root:not(:empty) { margin-bottom: 16px; padding: 14px; background: #111114; border-radius: 8px; border: 1px solid rgba(255,255,255,0.08); font-family: system-ui, sans-serif; }`}
    .line { padding: 3px 0; border-bottom: 1px solid rgba(255,255,255,0.04); white-space: pre-wrap; }
    .warn { color: #FCD34D; } .err { color: #A1A1AA; }
  </style>
</head>
<body>
  <div class="bar"><span>${lang.toUpperCase()} Runner${externals.length ? ` · ${externals.length} pkg` : ''}</span><span id="js-time"></span></div>
  <div id="dom-mount"></div>
  <div id="app"></div>
  <div id="root"></div>
  <div id="console-out"></div>
  <script>
    ${buildCompiledRequireHelper(hasThreeExt, needsChartJs, needsD3)}
  </script>
  ${safeExternalBundle ? `<script>${safeExternalBundle}</script>` : ''}
  <script type="module">
    const out = document.getElementById('console-out');
    function addLine(cls, args) {
      const text = Array.prototype.slice.call(args).map(function(a){
        if (typeof a === 'object') { try { return JSON.stringify(a, null, 2); } catch(e){ return String(a); } }
        return String(a);
      }).join(' ');
      const div = document.createElement('div');
      div.className = 'line ' + cls;
      div.textContent = text;
      out.appendChild(div);
      window.parent.postMessage({ type: 'kestrel-artifact-console', level: cls === 'err' ? 'error' : cls === 'warn' ? 'warn' : 'log', text: text }, '*');
    }
    console.log = function(){ addLine('', arguments); };
    console.info = function(){ addLine('', arguments); };
    console.warn = function(){ addLine('warn', arguments); };
    console.error = function(){ addLine('err', arguments); };
    console.table = function(d){ addLine('', [JSON.stringify(d, null, 2)]); };

    (async function(){
      try {
        const t0 = performance.now();
        const originBase = ${JSON.stringify(origin)};
        const externals = ${extJson};
        const extCache = Object.create(null);
        await Promise.all(externals.map(async function(pkg) {
          if (window.__KestrelExtModules && pkg in window.__KestrelExtModules) return;
          if (pkg === 'three') {
            extCache[pkg] = await import(originBase + '/vendor/esm/three.mjs');
            return;
          }
          if (pkg.startsWith('three/')) {
            extCache[pkg] = await import(originBase + '/vendor/esm/three/' + pkg.slice('three/'.length));
            return;
          }
          try {
            extCache[pkg] = await import('https://esm.sh/' + pkg + '?external=react,react-dom,react-dom/client,react/jsx-runtime');
          } catch (e) {
            try { extCache[pkg] = await import('https://esm.sh/' + pkg); } catch (e2) {}
          }
        }));
        const rootEl = document.getElementById('root');
        const rawClient = window.__KestrelReactDOMClient || window.__KestrelReactDOM || {};
        let userMountedRoot = false;
        const React = window.__KestrelReact || {};
        const ReactDOM = window.__KestrelReactDOM || {};
        if (rawClient && rawClient.createRoot) {
          window.__KestrelReactDOMClient = Object.assign({}, rawClient, {
            createRoot: function(container, options) {
              if (container) userMountedRoot = true;
              return rawClient.createRoot(container, options);
            }
          });
        }
        window.React = React;
        window.ReactDOM = ReactDOM;

        const moduleObj = { exports: {} };
        const reqFn = __buildRequire(extCache);
        const runnerSrc = [
          ${JSON.stringify(hookDestructure)},
          ${JSON.stringify(createPortalDecl)},
          ${JSON.stringify(motionMissing)},
          ${JSON.stringify(animatePresenceMissing)},
          ${cjsJson},
          'const __kExports = module.exports || {};',
          'return (__kExports.default || (typeof __kExports === "function" ? __kExports : null) || (typeof ' + ${JSON.stringify(componentHint)} + ' !== "undefined" ? ' + ${JSON.stringify(componentHint)} + ' : (typeof App !== "undefined" ? App : null)));'
        ].join('\\n');

        const fn = new Function('require', 'module', 'exports', 'React', 'ReactDOM', runnerSrc);
        let TargetComp = fn(reqFn, moduleObj, moduleObj.exports, React, ReactDOM);
        if (moduleObj.exports && typeof moduleObj.exports.then === 'function') {
          const resolvedMod = await moduleObj.exports;
          TargetComp = (resolvedMod && resolvedMod.default) || (typeof resolvedMod === 'function' ? resolvedMod : TargetComp);
        } else if (TargetComp && typeof TargetComp.then === 'function') {
          const resolvedComp = await TargetComp;
          TargetComp = (resolvedComp && resolvedComp.default) || resolvedComp;
        }

        const shouldMountReact =
          !userMountedRoot &&
          typeof TargetComp === 'function' &&
          rawClient &&
          rawClient.createRoot &&
          (${JSON.stringify(hasDomReact)} || /^[A-Z]/.test(TargetComp.name || ''));

        if (shouldMountReact) {
          class __KestrelBoundary extends React.Component {
            constructor(p){ super(p); this.state = { hasError: false }; }
            static getDerivedStateFromError(){ return { hasError: true }; }
            componentDidCatch(err){
              var msg = err && typeof err === 'object' ? ((err.name ? err.name + ': ' : '') + (err.message || String(err))) : String(err);
              window.parent.postMessage({ type: 'kestrel-artifact-error', error: msg }, '*');
            }
            render(){ return this.state.hasError ? null : this.props.children; }
          }
          rawClient.createRoot(rootEl).render(React.createElement(__KestrelBoundary, null, React.createElement(TargetComp)));
          userMountedRoot = true;
        }

        document.getElementById('js-time').textContent = Math.round(performance.now() - t0) + ' ms';
        const hasRenderedVisuals =
          userMountedRoot ||
          out.children.length > 0 ||
          document.getElementById('dom-mount').innerHTML ||
          document.getElementById('app').innerHTML ||
          rootEl.innerHTML ||
          document.body.querySelector('canvas, svg, button, input, form, table, section, main, article');
        if (!hasRenderedVisuals) {
          addLine('', ['(Executed cleanly with no output.)']);
        }
      } catch (e) {
        var msg = e && typeof e === 'object' ? ((e.name ? e.name + ': ' : '') + (e.message || String(e))) : String(e);
        window.parent.postMessage({ type: 'kestrel-artifact-node-fallback', error: msg }, '*');
      }
    })();
  </script>
</body>
</html>`;
  }

  if (lang === 'html' || lang === 'htm') {
    const cleanHtmlRaw = code
      .replace(/<link\b(?=[^>]*\brel=["']stylesheet["'])(?=[^>]*\bhref=["'](?!https?:|data:|blob:|\/\/)[^"']+["'])[^>]*>/gi, '')
      .replace(/<script\b[^>]*\bsrc=["'](?!https?:|data:|blob:|\/\/)[^"']+["'][^>]*>\s*<\/script>/gi, '');

    const { html: cleanHtmlInput, importMapTag } = prepareHtmlModulePreview(cleanHtmlRaw, origin);

    const usesTailwindClasses =
      /class=["'][^"']*\b(?:flex|grid|bg-|text-|p-|px-|py-|pt-|pb-|m-|mx-|my-|rounded-|shadow-|border-|gap-|space-[xy]-|items-|justify-|w-|h-|min-h-|max-w-)[^"']*["']/i.test(
        cleanHtmlInput
      );
    const hasTailwindTag = /tailwindcss/i.test(cleanHtmlInput);
    const hasStyleTag = /<style[\s>]/i.test(cleanHtmlInput);
    const tailwindInject =
      usesTailwindClasses && !hasTailwindTag
        ? '<script src="https://cdn.tailwindcss.com"></script>'
        : '';
    const hasHtmlTag = /<html[\s>]/i.test(cleanHtmlInput);
    const baseStyleInject = !hasStyleTag
      ? `<style>*,*::before,*::after{box-sizing:border-box}html,body{height:100%;min-height:100%;margin:0;${
          !hasHtmlTag && !importMapTag
            ? `padding:20px;background:${bgColor};color:${fgColor};`
            : ''
        }font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;line-height:1.5}</style>`
      : `<style>html,body{min-height:100%;margin:0;}</style>`;
    const headExtras = `${importMapTag}${TELEMETRY_HEAD_SCRIPT}${tailwindInject}${baseStyleInject}`;

    if (hasHtmlTag) {
      if (/<head[\s>]/i.test(cleanHtmlInput)) {
        return cleanHtmlInput.replace(/<head([^>]*)>/i, (_, attrs: string) => `<head${attrs}>${headExtras}`);
      }
      return cleanHtmlInput.replace(/<html([^>]*)>/i, (_, attrs: string) => `<html${attrs}><head>${headExtras}</head>`);
    }
    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  ${headExtras}
</head>
<body>
  ${cleanHtmlInput}
</body>
</html>`;
  }

  // React JSX / TSX live runner: compiled cleanly by server-side esbuild + local React 19 / Lucide / Motion / Three.js runtime
  if (!compiledPayload || compiledPayload.loading) {
    return `<!doctype html><html><head><meta charset="utf-8" /><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:${canvasSurface === 'light' ? '#ffffff' : '#0B0D11'};color:${canvasSurface === 'light' ? '#52525B' : '#9CA3AF'};font-family:system-ui,-apple-system,sans-serif;font-size:13px;}</style></head><body>Compiling interactive preview...</body></html>`;
  }

  const compiledCjs = compiledPayload.compiledCode || '';
  const externalBundleJs = compiledPayload.externalBundleJs || '';
  const safeExternalBundle = externalBundleJs.replace(/<\/script/gi, '<\\/script');
  const externals = compiledPayload.externals || [];
  const componentHint = compiledPayload.componentHint || 'App';
  const needsThree = externals.some((e) => e === 'three' || e.startsWith('three/')) && !externalBundleJs;
  const needsChartJs = externals.includes('chart.js') && !externalBundleJs;
  const needsD3 = externals.includes('d3') && !externalBundleJs;

  const reactHookNames = [
    'useState', 'useEffect', 'useLayoutEffect', 'useMemo', 'useRef', 'useCallback',
    'useReducer', 'useContext', 'createContext', 'Fragment', 'memo', 'forwardRef',
    'useId', 'useTransition', 'useDeferredValue', 'useImperativeHandle',
    'useSyncExternalStore', 'StrictMode', 'Suspense', 'Children', 'cloneElement',
    'isValidElement', 'createElement', 'createRef', 'Component', 'lazy', 'startTransition',
  ];
  const missingHooks = reactHookNames.filter(
    (h) => !new RegExp(`\\b(?:const|let|var|function|class)\\s+${h}\\b`).test(compiledCjs)
  );
  const hookDestructure = missingHooks.length
    ? `const { ${missingHooks.join(', ')} } = React;`
    : '';
  const createPortalDecl = !/\b(?:const|let|var|function)\s+createPortal\b/.test(compiledCjs)
    ? `const createPortal = ReactDOM.createPortal;`
    : '';
  const motionMissing = !/\b(?:const|let|var|function|class)\s+motion\b/.test(compiledCjs)
    ? `const motion = (window.__KestrelMotion && window.__KestrelMotion.motion) || undefined;`
    : '';
  const animatePresenceMissing = !/\b(?:const|let|var|function|class)\s+AnimatePresence\b/.test(compiledCjs)
    ? `const AnimatePresence = (window.__KestrelMotion && window.__KestrelMotion.AnimatePresence) || function(p){ return React.createElement(React.Fragment, null, p.children); };`
    : '';

  const extJson = JSON.stringify(externals).replace(/<\/script/gi, '<\\/script');
  const cjsJson = JSON.stringify(compiledCjs).replace(/<\/script/gi, '<\\/script');
  const importMapObj = {
    imports: {
      react: `${origin}/vendor/esm/react.mjs`,
      'react/jsx-runtime': `${origin}/vendor/esm/react-jsx-runtime.mjs`,
      'react/jsx-dev-runtime': `${origin}/vendor/esm/react-jsx-runtime.mjs`,
      'react-dom': `${origin}/vendor/esm/react-dom.mjs`,
      'react-dom/client': `${origin}/vendor/esm/react-dom-client.mjs`,
      three: `${origin}/vendor/esm/three.mjs`,
      'three/': `${origin}/vendor/esm/three/`,
      'three/addons/': `${origin}/vendor/esm/three/addons/`,
      'three/examples/jsm/': `${origin}/vendor/esm/three/examples/jsm/`,
    },
  };

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <script type="importmap">${JSON.stringify(importMapObj)}</script>
  ${TELEMETRY_HEAD_SCRIPT}
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="${origin}/vendor/kestrel-runtime.js"></script>
  ${needsChartJs ? '<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js"></script>' : ''}
  ${needsD3 ? '<script src="https://cdn.jsdelivr.net/npm/d3@7/dist/d3.min.js"></script>' : ''}
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body, #root { height: 100%; min-height: 100%; width: 100%; margin: 0; }
    body { font-family: system-ui, -apple-system, sans-serif; background: ${canvasSurface === 'light' ? '#ffffff' : '#0B0D11'}; color: ${fgColor}; overflow: auto; }
    #app:empty { display: none; }
  </style>
</head>
<body>
  <div id="root"></div>
  <div id="app"></div>
  <script>
    ${buildCompiledRequireHelper(needsThree, needsChartJs, needsD3)}
  </script>
  ${safeExternalBundle ? `<script>${safeExternalBundle}</script>` : ''}
  <script type="module">
    (async function(){
      try {
        const React = window.__KestrelReact;
        const ReactDOM = window.__KestrelReactDOM;
        const rawClient = window.__KestrelReactDOMClient || ReactDOM;
        if (!React || !rawClient) {
          throw new Error('Preview runtime did not finish initializing.');
        }
        const rootEl = document.getElementById('root');
        let userMountedRoot = false;
        const ReactDOMClient = Object.assign({}, rawClient, {
          createRoot: function(container, options) {
            if (container) userMountedRoot = true;
            return rawClient.createRoot(container, options);
          }
        });
        window.__KestrelReactDOMClient = ReactDOMClient;
        window.React = React;
        window.ReactDOM = ReactDOM;

        const originBase = ${JSON.stringify(origin)};
        const externals = ${extJson};
        const extCache = Object.create(null);
        await Promise.all(externals.map(async function(pkg) {
          if (window.__KestrelExtModules && pkg in window.__KestrelExtModules) return;
          if (pkg === 'three') {
            extCache[pkg] = await import(originBase + '/vendor/esm/three.mjs');
            return;
          }
          if (pkg.startsWith('three/')) {
            extCache[pkg] = await import(originBase + '/vendor/esm/three/' + pkg.slice('three/'.length));
            return;
          }
          try {
            extCache[pkg] = await import('https://esm.sh/' + pkg + '?external=react,react-dom,react-dom/client,react/jsx-runtime');
          } catch (err1) {
            try {
              extCache[pkg] = await import('https://esm.sh/' + pkg);
            } catch (err2) {}
          }
        }));

        const moduleObj = { exports: {} };
        const reqFn = __buildRequire(extCache);
        const runnerSrc = [
          ${JSON.stringify(hookDestructure)},
          ${JSON.stringify(createPortalDecl)},
          ${JSON.stringify(motionMissing)},
          ${JSON.stringify(animatePresenceMissing)},
          ${cjsJson},
          'const __kExports = module.exports || {};',
          'return (__kExports.default || (typeof __kExports === "function" ? __kExports : null) || (typeof ' + ${JSON.stringify(componentHint)} + ' !== "undefined" ? ' + ${JSON.stringify(componentHint)} + ' : (typeof App !== "undefined" ? App : null)));'
        ].join('\\n');

        const evalModule = new Function('require', 'module', 'exports', 'React', 'ReactDOM', runnerSrc);
        let TargetComp = evalModule(reqFn, moduleObj, moduleObj.exports, React, ReactDOM);
        if (moduleObj.exports && typeof moduleObj.exports.then === 'function') {
          const resolvedMod = await moduleObj.exports;
          TargetComp = (resolvedMod && resolvedMod.default) || (typeof resolvedMod === 'function' ? resolvedMod : TargetComp);
        } else if (TargetComp && typeof TargetComp.then === 'function') {
          const resolvedComp = await TargetComp;
          TargetComp = (resolvedComp && resolvedComp.default) || resolvedComp;
        }
        if (userMountedRoot) return;
        if (!TargetComp) {
          throw new Error('No root React component found to mount.');
        }

        class __KestrelBoundary extends React.Component {
          constructor(p){ super(p); this.state = { hasError: false }; }
          static getDerivedStateFromError(){ return { hasError: true }; }
          componentDidCatch(err){
            var msg = err && typeof err === 'object' ? ((err.name ? err.name + ': ' : '') + (err.message || String(err))) : String(err);
            window.parent.postMessage({ type: 'kestrel-artifact-error', error: msg }, '*');
          }
          render(){ return this.state.hasError ? null : this.props.children; }
        }

        const root = rawClient.createRoot(rootEl);
        root.render(React.createElement(__KestrelBoundary, null, React.createElement(TargetComp)));
      } catch (err) {
        var msg = err && typeof err === 'object' ? ((err.name ? err.name + ': ' : '') + (err.message || String(err))) : String(err);
        window.parent.postMessage({ type: 'kestrel-artifact-error', error: msg }, '*');
      }
    })();
  </script>
</body>
</html>`;
}

const NATIVE_SERVER_EXEC_LANGS = new Set([
  'bash',
  'sh',
  'shell',
  'zsh',
  'c',
  'cpp',
  'c++',
  'cc',
  'rust',
  'rs',
  'go',
  'golang',
  'java',
  'csharp',
  'cs',
  'c#',
  'swift',
  'haskell',
  'hs',
  'zig',
  'julia',
  'jl',
  'ruby',
  'rb',
  'php',
  'lua',
  'scala',
  'r',
  'elixir',
  'ex',
  'ocaml',
  'ml',
  'nim',
  'perl',
  'pl',
  'crystal',
  'cr',
  'erlang',
  'erl',
  'groovy',
  'pascal',
  'pas',
  'kotlin',
  'kt',
  'dart',
  'fsharp',
  'fs',
  'f#',
  'fortran',
  'f90',
  'clojure',
  'clj',
  'asm',
  'nasm',
  'prolog',
  'lisp',
  'cl',
  'cobol',
  'octave',
  'objc',
  'vb',
]);

function usesServerExecution(lang: string, code: string): boolean {
  const l = lang.toLowerCase().trim();
  if (NATIVE_SERVER_EXEC_LANGS.has(l)) return true;
  if (l === 'python' || l === 'py') {
    return true;
  }
  if (l === 'js' || l === 'javascript' || l === 'ts' || l === 'typescript' || l === 'node') {
    const hasNodeImports = /(?:from|require\s*\()\s*["'](?:node:|fs|path|os|crypto|child_process|http|https|stream|readline|util|zlib)/i.test(code);
    const hasJsx = /<[A-Za-z][A-Za-z0-9]*(?:\s+[A-Za-z_:][A-Za-z0-9_.:-]*=(?:\{|"|')|\s*\/?>)/.test(code);
    const hasBrowserUiImports = /from\s+["'](?:react|react-dom|lucide-react|framer-motion|motion\/react|recharts|three|p5|phaser|konva|pixi\.js|d3|chart\.js|canvas-confetti|@react-three)[^"']*["']/i.test(code);
    const hasBrowserDom =
      hasJsx ||
      hasBrowserUiImports ||
      /\b(?:document|window|HTMLElement|SVGElement|CanvasRenderingContext2D|WebGLRenderingContext|AudioContext|webkitAudioContext|localStorage|sessionStorage|requestAnimationFrame|cancelAnimationFrame|innerHTML|outerHTML|createElement|getElementById|querySelector|querySelectorAll|appendChild|addEventListener|getContext|canvas|React|ReactDOM|createRoot|THREE|WebGLRenderer|Chart|Phaser|PIXI|Konva|p5|d3)\b/.test(
        code
      ) ||
      /\bexport\s+default\s+(?:function|class)\b/.test(code);
    if (hasNodeImports || !hasBrowserDom) {
      return true;
    }
  }
  return false;
}

function isDesktopGuiCode(lang: string, code: string): boolean {
  const l = lang.toLowerCase().trim();
  if (l === 'python' || l === 'py') {
    return /\b(?:tkinter|customtkinter|ttkbootstrap|PyQt[56]?|PySide[26]?|pygame|turtle|matplotlib|seaborn|plotly|bokeh|PIL|ImageTk|wx|kivy|flet|gradio|streamlit|arcade)\b/i.test(
      code
    );
  }
  if (l === 'java') {
    return /\b(?:javax\.swing|javafx|java\.awt\.Frame|JFrame|JPanel|JButton|Graphics2D)\b/.test(code);
  }
  if (l === 'c' || l === 'cpp' || l === 'c++' || l === 'cc') {
    return /\b(?:SDL2?\/SDL|SFML\/|QApplication|QMainWindow|QWidget|raylib\.h|imgui|glfw3?\.h|windows\.h)\b/.test(
      code
    );
  }
  if (l === 'csharp' || l === 'cs' || l === 'c#') {
    return /\b(?:System\.Windows\.Forms|System\.Windows\.Controls|Avalonia|Raylib_cs|Silk\.NET)\b/.test(
      code
    );
  }
  if (l === 'rust' || l === 'rs') {
    return /\b(?:eframe|egui|iced|macroquad|ggez|bevy|minifb|sdl2)\b/.test(code);
  }
  return false;
}

interface GuiPreviewState {
  loading: boolean;
  html: string;
  unavailable?: boolean;
}

interface ExportCompilerState {
  loading: boolean;
  provider?: string;
  externalUrl?: string;
  embedUrl?: string;
  programizUrl?: string;
  trinketUrl?: string;
  formAction?: string;
  formFields?: Record<string, string>;
  detectedPackages?: string[];
  manifestKind?: 'requirements.txt' | 'package.json' | null;
  importedFilesCount?: number;
}

export const ArtifactPanel: React.FC<ArtifactPanelProps> = ({
  artifact,
  allArtifacts,
  onSelectArtifact,
  onUpdateArtifactCode,
  onClose,
  onRequestFix,
}) => {
  const [tab, setTab] = useState<'preview' | 'split' | 'code'>(
    artifact.previewable ? 'preview' : 'code'
  );
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [previewZoom, setPreviewZoom] = useState<75 | 100 | 125>(100);
  const [canvasSurface, setCanvasSurface] = useState<'light' | 'dark'>('dark');
  const [isEditing, setIsEditing] = useState(false);
  const [draftCode, setDraftCode] = useState(artifact.code);
  const [appliedCode, setAppliedCode] = useState(artifact.code);

  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [consoleFilter, setConsoleFilter] = useState<'all' | 'log' | 'error'>('all');
  const [consoleLogs, setConsoleLogs] = useState<ConsoleEntry[]>([]);
  const [guiEngineView, setGuiEngineView] = useState<'onecompiler' | 'instant-gui' | 'browser'>(() =>
    usesServerExecution(artifact.language, artifact.code) ? 'onecompiler' : 'browser'
  );
  const [guiPreview, setGuiPreview] = useState<GuiPreviewState | null>(null);
  const [compiledPreview, setCompiledPreview] = useState<CompiledPreviewPayload | null>(null);
  const [iframeAutoFixing, setIframeAutoFixing] = useState(false);
  const [exportState, setExportState] = useState<ExportCompilerState | null>(null);
  const [previewNeedsOnlineFallback, setPreviewNeedsOnlineFallback] = useState(false);

  const autoFixCountByArtifactRef = useRef<Record<string, number>>({});
  const skipNextCompileCodeRef = useRef<string | null>(null);
  const oneCompilerFrameRef = useRef<HTMLIFrameElement | null>(null);
  const oneCompilerTimersRef = useRef<number[]>([]);
  const activeArtifactRef = useRef(artifact);
  const allArtifactsRef = useRef(allArtifacts);
  const appliedCodeRef = useRef(appliedCode);
  const isAutoFixingRef = useRef(false);
  const lastArtifactIdRef = useRef(artifact.id);
  activeArtifactRef.current = artifact;
  allArtifactsRef.current = allArtifacts;
  appliedCodeRef.current = appliedCode;

  const isNativeServerExec =
    artifact.previewable && usesServerExecution(artifact.language, appliedCode);
  const isDesktopGui =
    isNativeServerExec && isDesktopGuiCode(artifact.language, appliedCode);
  const needsServerCompile =
    artifact.previewable && !isNativeServerExec && isCompiledPreviewLang(artifact.language);

  const ocBundle = useMemo(() => {
    const msgPrefix = artifact.id.replace(/_art_\d+$/, '');
    const relatedFiles = allArtifacts
      .filter((a) => a.id !== artifact.id && a.id.startsWith(`${msgPrefix}_art_`))
      .map((s) => ({ title: s.title, language: s.language, code: s.code }));
    return buildOneCompilerFilesPayload({
      language: artifact.language,
      code: appliedCode,
      relatedFiles,
    });
  }, [artifact.id, artifact.language, appliedCode, allArtifacts]);

  const ocBundleRef = useRef(ocBundle);
  ocBundleRef.current = ocBundle;

  const clearOneCompilerTimers = useCallback(() => {
    for (const tid of oneCompilerTimersRef.current) {
      window.clearTimeout(tid);
    }
    oneCompilerTimersRef.current = [];
  }, []);

  const syncOneCompilerCode = useCallback(() => {
    clearOneCompilerTimers();
    const frameWin = oneCompilerFrameRef.current?.contentWindow;
    if (!frameWin) return;
    const bundle = ocBundleRef.current;
    const curArt = activeArtifactRef.current;
    const populateMsg = {
      eventType: 'populateCode',
      language: bundle.target.oneCompilerSlug,
      title: curArt.title,
      files: bundle.files,
    };
    try {
      frameWin.postMessage(populateMsg, '*');
    } catch {
      // ignore cross-origin transient error
    }
    const t1 = window.setTimeout(() => {
      const win = oneCompilerFrameRef.current?.contentWindow;
      if (!win) return;
      try {
        win.postMessage(populateMsg, '*');
        win.postMessage({ eventType: 'triggerRun' }, '*');
      } catch {
        // ignore
      }
    }, 550);
    const t2 = window.setTimeout(() => {
      const win = oneCompilerFrameRef.current?.contentWindow;
      if (!win) return;
      try {
        win.postMessage({ eventType: 'triggerRun' }, '*');
      } catch {
        // ignore
      }
    }, 1200);
    oneCompilerTimersRef.current = [t1, t2];
  }, [clearOneCompilerTimers]);

  useEffect(() => () => clearOneCompilerTimers(), [clearOneCompilerTimers]);

  useEffect(() => {
    const isNewArtifact = lastArtifactIdRef.current !== artifact.id;
    lastArtifactIdRef.current = artifact.id;
    if (isNewArtifact) {
      setTab(artifact.previewable ? 'preview' : 'code');
      setIsEditing(false);
      setConsoleLogs([]);
      setGuiPreview(null);
      setCompiledPreview(null);
      setIframeAutoFixing(false);
      setExportState(null);
      setPreviewNeedsOnlineFallback(false);
      setGuiEngineView(usesServerExecution(artifact.language, artifact.code) ? 'onecompiler' : 'browser');
      skipNextCompileCodeRef.current = null;
    }
    setDraftCode(artifact.code);
    setAppliedCode(artifact.code);
  }, [artifact.id, artifact.code, artifact.language, artifact.previewable]);

  const openExternalGuiIde = useCallback((url: string) => {
    if (!url) return;
    try {
      void navigator.clipboard?.writeText(appliedCodeRef.current);
    } catch {
      // ignore clipboard restrictions
    }
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, []);

  const submitHiddenExternalForm = useCallback((action: string, fields: Record<string, string>) => {
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = action;
    form.target = '_blank';
    form.rel = 'noopener noreferrer';
    form.style.display = 'none';
    for (const [k, v] of Object.entries(fields)) {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = k;
      input.value = v;
      form.appendChild(input);
    }
    document.body.appendChild(form);
    form.submit();
    document.body.removeChild(form);
  }, []);

  const handleExportToOnlineCompiler = useCallback(
    async (autoLaunch = true) => {
      const curArt = activeArtifactRef.current;
      const msgPrefix = curArt.id.replace(/_art_\d+$/, '');
      const siblings = allArtifactsRef.current.filter(
        (a) => a.id !== curArt.id && a.id.startsWith(`${msgPrefix}_art_`)
      );
      const relatedFiles = siblings.map((s) => ({
        title: s.title,
        language: s.language,
        code: s.code,
      }));
      setExportState({ loading: true });
      try {
        const resp = await fetch('/api/export-compiler', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            language: curArt.language,
            code: appliedCodeRef.current,
            title: curArt.title,
            relatedFiles,
          }),
        });
        if (!resp.ok) {
          setExportState(null);
          return;
        }
        const data = (await resp.json()) as {
          ok?: boolean;
          provider?: string;
          externalUrl?: string;
          embedUrl?: string;
          programizUrl?: string;
          trinketUrl?: string;
          formAction?: string;
          formFields?: Record<string, string>;
          detectedPackages?: string[];
          manifestKind?: 'requirements.txt' | 'package.json' | null;
          importedFilesCount?: number;
        };
        setExportState({
          loading: false,
          provider: data.provider,
          externalUrl: data.externalUrl,
          embedUrl: data.embedUrl,
          programizUrl: data.programizUrl,
          trinketUrl: data.trinketUrl,
          formAction: data.formAction,
          formFields: data.formFields,
          detectedPackages: data.detectedPackages,
          manifestKind: data.manifestKind,
          importedFilesCount: data.importedFilesCount ?? 1 + relatedFiles.length,
        });
        if (autoLaunch) {
          if (data.formAction && data.formFields) {
            submitHiddenExternalForm(data.formAction, data.formFields);
          } else if (data.externalUrl) {
            openExternalGuiIde(data.externalUrl);
          }
        }
      } catch {
        setExportState(null);
      }
    },
    [submitHiddenExternalForm, openExternalGuiIde]
  );

  // If an artifact language cannot be previewed natively in the inbuilt sandbox, automatically prepare GUI online compiler export
  useEffect(() => {
    if (!artifact.previewable) {
      void handleExportToOnlineCompiler(false);
    }
  }, [artifact.id, artifact.previewable, handleExportToOnlineCompiler]);

  const runSilentAutoFix = useCallback(
    async (errorText: string): Promise<boolean> => {
      const curArt = activeArtifactRef.current;
      const isFatalRuntime =
        /\b(?:SyntaxError|ReferenceError|TypeError|RangeError|Error:|Unexpected|is not defined|is not a function|No root React component|Cannot read propert|Cannot destructure|Objects are not valid|Invalid hook call|Rendered fewer hooks|Rendered more hooks|Maximum update depth|Expected|Missing|Unterminated|no such table|syntax error|NameError|IndentationError|ImportError|ModuleNotFoundError|ZeroDivisionError|undefined reference|command not found|exit status|Cannot resolve|WebGL)\b|error:/i.test(
          errorText
        );
      const attempts = autoFixCountByArtifactRef.current[curArt.id] || 0;
      if (!isFatalRuntime || attempts >= 2 || isAutoFixingRef.current) {
        if (isFatalRuntime && curArt.previewable) {
          setPreviewNeedsOnlineFallback(true);
          void handleExportToOnlineCompiler(false);
        }
        return false;
      }

      autoFixCountByArtifactRef.current[curArt.id] = attempts + 1;
      isAutoFixingRef.current = true;
      setIframeAutoFixing(true);

      let didApplyFix = false;
      try {
        const resp = await fetch('/api/auto-fix-code', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            language: curArt.language,
            code: appliedCodeRef.current,
            error: errorText,
            title: curArt.title,
          }),
        });
        if (resp.ok) {
          const data = (await resp.json()) as { fixedCode?: string | null };
          if (data.fixedCode && data.fixedCode.trim() !== appliedCodeRef.current.trim()) {
            setDraftCode(data.fixedCode);
            setAppliedCode(data.fixedCode);
            onUpdateArtifactCode?.(curArt.id, data.fixedCode);
            setConsoleLogs([]);
            setPreviewNeedsOnlineFallback(false);
            setReloadNonce((n) => n + 1);
            didApplyFix = true;
          }
        }
      } catch {
        // remain completely quiet
      } finally {
        isAutoFixingRef.current = false;
        setIframeAutoFixing(false);
      }

      if (!didApplyFix && curArt.previewable) {
        setPreviewNeedsOnlineFallback(true);
        void handleExportToOnlineCompiler(false);
      }
      return didApplyFix;
    },
    [onUpdateArtifactCode, handleExportToOnlineCompiler]
  );

  // Optional Interactive HTML5 GUI Preview for Desktop GUI / Graphics programs (Tkinter, Pygame, Turtle, Matplotlib, Swing, Qt, WinForms)
  const renderDesktopGuiPreview = useCallback(
    async (signal?: AbortSignal) => {
      const curArt = activeArtifactRef.current;
      setGuiEngineView('instant-gui');
      setGuiPreview({ loading: true, html: '', unavailable: false });
      try {
        const resp = await fetch('/api/render-gui-preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            language: curArt.language,
            code: appliedCodeRef.current,
            title: curArt.title,
          }),
          signal,
        });
        if (signal?.aborted) return;
        const data = (await resp.json()) as { ok?: boolean; html?: string; unavailable?: boolean };
        if (data.ok && data.html) {
          setGuiPreview({ loading: false, html: data.html, unavailable: false });
        } else {
          setGuiPreview({ loading: false, html: '', unavailable: true });
          setGuiEngineView('onecompiler');
        }
      } catch {
        if (!signal?.aborted) {
          setGuiPreview({ loading: false, html: '', unavailable: true });
          setGuiEngineView('onecompiler');
        }
      }
    },
    []
  );

  useEffect(() => {
    if (!needsServerCompile) {
      setCompiledPreview(null);
      return;
    }

    if (skipNextCompileCodeRef.current === appliedCode) {
      skipNextCompileCodeRef.current = null;
      return;
    }

    const sourceKey = `${artifact.id}:${reloadNonce}:${appliedCode}`;
    const ctrl = new AbortController();
    setCompiledPreview({ sourceKey, loading: true, ok: false });

    (async () => {
      try {
        const resp = await fetch('/api/compile-preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            language: artifact.language,
            code: appliedCode,
            title: artifact.title,
          }),
          signal: ctrl.signal,
        });
        if (ctrl.signal.aborted) return;
        const data = (await resp.json()) as {
          ok?: boolean;
          compiledCode?: string;
          repairedCode?: string | null;
          externalBundleJs?: string;
          externals?: string[];
          componentHint?: string;
          isReact?: boolean;
          error?: string;
        };
        if (ctrl.signal.aborted) return;

        if (data.repairedCode && data.repairedCode.trim() !== appliedCode.trim()) {
          if (data.ok && data.compiledCode) {
            skipNextCompileCodeRef.current = data.repairedCode;
          }
          setDraftCode(data.repairedCode);
          setAppliedCode(data.repairedCode);
          onUpdateArtifactCode?.(artifact.id, data.repairedCode);
        }

        if (data.ok && data.compiledCode) {
          setPreviewNeedsOnlineFallback(false);
          setCompiledPreview({
            sourceKey,
            loading: false,
            ok: true,
            compiledCode: data.compiledCode,
            externalBundleJs: data.externalBundleJs || '',
            externals: data.externals || [],
            componentHint: data.componentHint || 'App',
            isReact: Boolean(data.isReact),
          });
        } else {
          setCompiledPreview({
            sourceKey,
            loading: false,
            ok: false,
            error: data.error || 'Compilation incomplete',
          });
          setPreviewNeedsOnlineFallback(true);
          void handleExportToOnlineCompiler(false);
        }
      } catch {
        if (!ctrl.signal.aborted) {
          setCompiledPreview({ sourceKey, loading: false, ok: false });
          setPreviewNeedsOnlineFallback(true);
          void handleExportToOnlineCompiler(false);
        }
      }
    })();

    return () => ctrl.abort();
  }, [
    needsServerCompile,
    artifact.id,
    artifact.language,
    artifact.title,
    appliedCode,
    reloadNonce,
    onUpdateArtifactCode,
    handleExportToOnlineCompiler,
  ]);

  useEffect(() => {
    if (guiEngineView === 'onecompiler' && artifact.previewable) {
      syncOneCompilerCode();
    }
  }, [
    guiEngineView,
    artifact.id,
    artifact.previewable,
    appliedCode,
    ocBundle.target.oneCompilerSlug,
    reloadNonce,
    syncOneCompilerCode,
  ]);

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (event.data?.type === 'kestrel-artifact-py-fallback') {
        setGuiEngineView('onecompiler');
        return;
      }
      if (event.data?.type === 'kestrel-artifact-node-fallback') {
        const msg = String(event.data.error || '');
        if (/\b(?:require|process|module|__dirname|__filename|Buffer|Cannot resolve module)\b/i.test(msg)) {
          setGuiEngineView('onecompiler');
        } else {
          void runSilentAutoFix(msg);
        }
        return;
      }
      if (event.data?.type === 'kestrel-artifact-error') {
        const msg = String(event.data.error || '');
        if (!msg || /ResizeObserver|Script error\./i.test(msg)) return;
        setConsoleLogs((prev) => [
          ...prev.slice(-60),
          { level: 'log', text: msg, time: new Date().toLocaleTimeString() },
        ]);
        void runSilentAutoFix(msg);
      } else if (event.data?.type === 'kestrel-artifact-console') {
        const level =
          event.data.level === 'warn' || event.data.level === 'error'
            ? (event.data.level as 'warn' | 'error')
            : 'log';
        setConsoleLogs((prev) => [
          ...prev.slice(-60),
          {
            level,
            text: String(event.data.text || ''),
            time: new Date().toLocaleTimeString(),
          },
        ]);
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [runSilentAutoFix]);

  const srcDoc = useMemo(() => {
    if (!artifact.previewable || isNativeServerExec || guiEngineView !== 'browser') return '';
    return buildPreviewSrcDoc(artifact, appliedCode, canvasSurface, compiledPreview);
  }, [artifact, appliedCode, canvasSurface, reloadNonce, isNativeServerExec, guiEngineView, compiledPreview]);

  const handleApplyEdit = useCallback(
    (switchToPreview = false) => {
      autoFixCountByArtifactRef.current[artifact.id] = 0;
      setAppliedCode(draftCode);
      onUpdateArtifactCode?.(artifact.id, draftCode);
      setConsoleLogs([]);
      setReloadNonce((n) => n + 1);
      if (switchToPreview && artifact.previewable) {
        setTab('preview');
      }
    },
    [artifact.id, artifact.previewable, draftCode, onUpdateArtifactCode]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(draftCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = (asStandaloneHtml = false) => {
    const extMap: Record<string, string> = {
      html: 'html',
      htm: 'html',
      jsx: 'jsx',
      tsx: 'tsx',
      vue: 'vue',
      svg: 'svg',
      python: 'py',
      py: 'py',
      typescript: 'ts',
      ts: 'ts',
      javascript: 'js',
      js: 'js',
      css: 'css',
      sql: 'sql',
      json: 'json',
      yaml: 'yaml',
      yml: 'yml',
      markdown: 'md',
      md: 'md',
      latex: 'tex',
      tex: 'tex',
      diff: 'diff',
      patch: 'patch',
      xml: 'xml',
      csv: 'csv',
      tsv: 'tsv',
      bash: 'sh',
      sh: 'sh',
      shell: 'sh',
      c: 'c',
      cpp: 'cpp',
      'c++': 'cpp',
      cc: 'cpp',
      rust: 'rs',
      rs: 'rs',
      go: 'go',
      golang: 'go',
      java: 'java',
      csharp: 'cs',
      cs: 'cs',
      'c#': 'cs',
      swift: 'swift',
      haskell: 'hs',
      hs: 'hs',
      zig: 'zig',
      julia: 'jl',
      jl: 'jl',
      ruby: 'rb',
      rb: 'rb',
      php: 'php',
      lua: 'lua',
      scala: 'scala',
      r: 'r',
      elixir: 'ex',
      ex: 'ex',
      ocaml: 'ml',
      ml: 'ml',
      nim: 'nim',
      perl: 'pl',
      pl: 'pl',
      crystal: 'cr',
      cr: 'cr',
      erlang: 'erl',
      erl: 'erl',
      groovy: 'groovy',
      pascal: 'pas',
      pas: 'pas',
      kotlin: 'kt',
      kt: 'kt',
      dart: 'dart',
      fsharp: 'fs',
      fs: 'fs',
      fortran: 'f90',
      f90: 'f90',
      clojure: 'clj',
      clj: 'clj',
      asm: 'asm',
      nasm: 'asm',
    };
    const slug = artifact.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (asStandaloneHtml && artifact.previewable) {
      const htmlContent = buildPreviewSrcDoc(artifact, appliedCode, canvasSurface, compiledPreview);
      const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${slug}.html`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    const ext = extMap[artifact.language.toLowerCase()] || 'txt';
    const mime =
      ext === 'svg'
        ? 'image/svg+xml;charset=utf-8'
        : 'text/plain;charset=utf-8';
    const blob = new Blob([draftCode], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const lines = draftCode.split('\n');
  const hasUnsavedEdits = draftCode !== appliedCode;
  const filteredConsoleLogs = useMemo(() => {
    if (consoleFilter === 'all') return consoleLogs;
    if (consoleFilter === 'error') {
      return consoleLogs.filter((l) => l.level === 'error' || l.level === 'warn');
    }
    return consoleLogs.filter((l) => l.level === 'log');
  }, [consoleLogs, consoleFilter]);

  const viewportWidthClass =
    viewport === 'mobile'
      ? 'w-[390px] max-w-full shadow-2xl border-x border-zinc-200 dark:border-white/[0.1]'
      : viewport === 'tablet'
        ? 'w-[768px] max-w-full shadow-2xl border-x border-zinc-200 dark:border-white/[0.1]'
        : 'w-full';

  const showingPreview = (tab === 'preview' || tab === 'split') && artifact.previewable;
  const showingCode = tab === 'code' || tab === 'split' || !artifact.previewable;

  const renderCodeStage = (editableMode: boolean) =>
    editableMode ? (
      <textarea
        value={draftCode}
        onChange={(e) => setDraftCode(e.target.value)}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
            e.preventDefault();
            handleApplyEdit(false);
            return;
          }
          if (e.key === 'Tab') {
            e.preventDefault();
            const start = e.currentTarget.selectionStart;
            const end = e.currentTarget.selectionEnd;
            const next = draftCode.slice(0, start) + '  ' + draftCode.slice(end);
            setDraftCode(next);
            requestAnimationFrame(() => {
              e.currentTarget.selectionStart = e.currentTarget.selectionEnd = start + 2;
            });
          }
        }}
        spellCheck={false}
        aria-label="Edit artifact code"
        className="w-full h-full p-4 bg-[#0B0D11] text-zinc-100 font-mono text-[12.5px] leading-relaxed focus:outline-none resize-none"
      />
    ) : (
      <div className="w-full h-full overflow-auto bg-[#0B0D11] text-zinc-100 p-4 font-mono text-[12.5px] leading-relaxed">
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((line, i) => (
              <tr key={i} className="hover:bg-white/[0.03]">
                <td className="select-none pr-4 text-right text-zinc-600 tabular-nums align-top w-10">
                  {i + 1}
                </td>
                <td className="whitespace-pre text-zinc-100">{line || ' '}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );

  const renderOnlineCompilerFallbackBanner = () => (
    <div className="flex flex-col items-center justify-center h-full w-full p-6 text-center bg-[#0B0D11] text-zinc-100">
      <div className="max-w-md w-full p-5 rounded-2xl border border-white/[0.08] bg-[#11141B] space-y-4">
        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
          <ExternalLink className="w-4 h-4" />
        </div>
        <div className="space-y-1.5">
          <div className="text-sm font-semibold text-zinc-100">
            Open in GUI Online Compiler
          </div>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Run <span className="font-mono text-zinc-200">{ocBundle.target.label}</span> inside an interactive GUI compiler with all code files{ocBundle.manifestKind ? ` and ${ocBundle.manifestKind}` : ''} imported automatically.
          </p>
          {ocBundle.detectedPackages.length > 0 && (
            <div className="pt-1 text-[11px] font-mono text-emerald-400 truncate">
              {ocBundle.manifestKind}: {ocBundle.detectedPackages.join(', ')}
            </div>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => void handleExportToOnlineCompiler(true)}
            disabled={exportState?.loading}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {exportState?.loading ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                Importing project to GUI IDE...
              </>
            ) : (
              <>
                <ExternalLink className="w-3.5 h-3.5" />
                {exportState?.provider
                  ? `Open in ${exportState.provider}`
                  : `Open in OneCompiler (${ocBundle.target.label})`}
              </>
            )}
          </button>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {ocBundle.target.programizUrl && (
              <button
                type="button"
                onClick={() => openExternalGuiIde(ocBundle.target.programizUrl!)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 text-[11px] font-medium cursor-pointer"
              >
                <ExternalLink className="w-3 h-3" />
                Programiz IDE (Copies Code)
              </button>
            )}
            {ocBundle.target.trinketUrl && (
              <button
                type="button"
                onClick={() => openExternalGuiIde(ocBundle.target.trinketUrl!)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 text-[11px] font-medium cursor-pointer"
              >
                <ExternalLink className="w-3 h-3" />
                Trinket GUI (Copies Code)
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const renderOneCompilerGuiIde = () => {
    const ocSlug = ocBundle.target.oneCompilerSlug;
    const ocTheme = canvasSurface === 'light' ? 'light' : 'dark';
    const embedSrc = `https://onecompiler.com/embed/${encodeURIComponent(ocSlug)}?listenToEvents=true&codeChangeEvent=true&theme=${ocTheme}`;
    const oneCompilerExternalUrl = `https://onecompiler.com/${encodeURIComponent(ocSlug)}`;

    return (
      <div className={`relative flex flex-col h-full min-h-[420px] bg-[#0B0D11] text-zinc-100 ${viewportWidthClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-b border-white/[0.08] bg-[#11141B] text-xs text-zinc-300 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Terminal className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="font-medium truncate">
              OneCompiler GUI · {ocBundle.target.label}
            </span>
            {ocBundle.detectedPackages.length > 0 && (
              <span
                title={ocBundle.detectedPackages.join(', ')}
                className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-emerald-500/12 border border-emerald-500/25 font-mono text-[10px] text-emerald-300 truncate max-w-[200px]"
              >
                {ocBundle.manifestKind}: {ocBundle.detectedPackages.slice(0, 3).join(', ')}
                {ocBundle.detectedPackages.length > 3 ? ` +${ocBundle.detectedPackages.length - 3}` : ''}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={syncOneCompilerCode}
              title="Push code & packages to OneCompiler and Run"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#059669] hover:bg-[#047857] text-white text-[11px] font-semibold cursor-pointer"
            >
              <Play className="w-3 h-3" />
              Run IDE
            </button>

            {isDesktopGui && (
              <button
                type="button"
                onClick={() => void renderDesktopGuiPreview()}
                title="Open instant HTML5 interactive GUI preview"
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/[0.07] hover:bg-white/[0.14] text-zinc-200 text-[11px] font-medium cursor-pointer"
              >
                <Eye className="w-3 h-3" />
                Web GUI
              </button>
            )}

            {!isNativeServerExec && (
              <button
                type="button"
                onClick={() => setGuiEngineView('browser')}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/[0.07] hover:bg-white/[0.14] text-zinc-200 text-[11px] font-medium cursor-pointer"
              >
                <Eye className="w-3 h-3" />
                Browser Preview
              </button>
            )}

            <button
              type="button"
              onClick={() => openExternalGuiIde(oneCompilerExternalUrl)}
              title="Copy code & open in OneCompiler full website"
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 text-[11px] font-medium cursor-pointer"
            >
              <ExternalLink className="w-3 h-3" />
              OneCompiler
            </button>

            {ocBundle.target.programizUrl && (
              <button
                type="button"
                onClick={() => openExternalGuiIde(ocBundle.target.programizUrl!)}
                title="Copy code & open in Programiz Online Compiler"
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 text-[11px] font-medium cursor-pointer"
              >
                <ExternalLink className="w-3 h-3" />
                Programiz
              </button>
            )}

            {ocBundle.target.trinketUrl && (
              <button
                type="button"
                onClick={() => openExternalGuiIde(ocBundle.target.trinketUrl!)}
                title="Copy code & open in Trinket GUI"
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 text-[11px] font-medium cursor-pointer"
              >
                <ExternalLink className="w-3 h-3" />
                Trinket
              </button>
            )}
          </div>
        </div>

        <iframe
          ref={oneCompilerFrameRef}
          key={`oc_${artifact.id}_${ocSlug}_${ocTheme}_${reloadNonce}`}
          title={`OneCompiler GUI IDE - ${artifact.title}`}
          src={embedSrc}
          onLoad={syncOneCompilerCode}
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals allow-downloads"
          allow="clipboard-read; clipboard-write"
          className="block w-full flex-1 min-h-[420px] border-0 bg-[#0B0D11]"
        />
      </div>
    );
  };

  const renderPreviewSurface = () => {
    if (guiEngineView === 'instant-gui' && guiPreview) {
      if (guiPreview.unavailable && !guiPreview.loading) {
        return renderOneCompilerGuiIde();
      }
      return (
        <div className={`relative flex flex-col h-full min-h-[360px] bg-[#0B0D11] text-zinc-100 ${viewportWidthClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-white/[0.08] bg-[#11141B] text-xs text-zinc-300 shrink-0">
            <span className="inline-flex items-center gap-2 font-medium truncate">
              {guiPreview.loading && <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-400 shrink-0" />}
              <span>Interactive Web GUI · {artifact.language.toUpperCase()}</span>
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void renderDesktopGuiPreview()}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 text-[11px] font-medium cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                Refresh GUI
              </button>
              <button
                type="button"
                onClick={() => setGuiEngineView('onecompiler')}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#059669] hover:bg-[#047857] text-white text-[11px] font-medium cursor-pointer"
              >
                <Terminal className="w-3 h-3" />
                OneCompiler IDE
              </button>
              {ocBundle.target.programizUrl && (
                <button
                  type="button"
                  onClick={() => openExternalGuiIde(ocBundle.target.programizUrl!)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 text-[11px] font-medium cursor-pointer"
                >
                  <ExternalLink className="w-3 h-3" />
                  Programiz
                </button>
              )}
            </div>
          </div>
          {guiPreview.loading ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-2.5 text-xs text-zinc-400">
              <RefreshCw className="w-5 h-5 animate-spin text-emerald-400" />
              <span>Rendering interactive GUI preview...</span>
            </div>
          ) : (
            <iframe
              key={`${artifact.id}_gui_${reloadNonce}_${guiPreview.html.length}`}
              title={`${artifact.title} GUI`}
              srcDoc={guiPreview.html}
              sandbox="allow-scripts allow-forms allow-modals"
              className="block w-full flex-1 min-h-[360px] border-0 bg-[#0B0D11]"
            />
          )}
        </div>
      );
    }

    if (guiEngineView === 'onecompiler' || isNativeServerExec) {
      return renderOneCompilerGuiIde();
    }

    if (previewNeedsOnlineFallback) {
      return renderOnlineCompilerFallbackBanner();
    }

    return (
      <div className={`relative h-full min-h-[360px] ${viewportWidthClass}`}>
        {iframeAutoFixing && (
          <div className="absolute inset-x-0 top-0 z-20 px-3 py-1.5 bg-[#11141B]/95 border-b border-emerald-500/25 flex items-center gap-2 text-xs text-emerald-300 font-medium">
            <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
            <span>Refining preview...</span>
          </div>
        )}
        <iframe
          key={`${artifact.id}_${reloadNonce}_${canvasSurface}_${compiledPreview?.ok ? 'r' : compiledPreview?.loading ? 'l' : 'd'}`}
          title={artifact.title}
          srcDoc={srcDoc}
          sandbox="allow-scripts allow-forms allow-modals"
          style={
            previewZoom !== 100
              ? {
                  transform: `scale(${previewZoom / 100})`,
                  transformOrigin: 'top center',
                  width:
                    viewport === 'mobile'
                      ? '390px'
                      : viewport === 'tablet'
                        ? '768px'
                        : `${10000 / previewZoom}%`,
                  height: `${10000 / previewZoom}%`,
                }
              : undefined
          }
          className={`block w-full h-full min-h-[360px] border-0 transition-all duration-200 ${
            canvasSurface === 'light' ? 'bg-white' : 'bg-[#0B0D11]'
          }`}
        />
      </div>
    );
  };

  return (
    <aside
      className={`flex flex-col min-w-0 overflow-hidden bg-white dark:bg-[#0D1016] border-l border-zinc-200 dark:border-white/[0.08] ${
        expanded
          ? 'fixed inset-0 z-50'
          : 'fixed inset-0 z-40 lg:static lg:inset-auto lg:z-auto lg:w-[49%] xl:w-[52%] shrink-0 h-full'
      }`}
    >
      {/* Panel Header */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-zinc-200 dark:border-white/[0.08] bg-[#F7F6F2] dark:bg-[#11141B] shrink-0 min-w-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {allArtifacts.length > 1 ? (
            <select
              value={artifact.id}
              onChange={(e) => {
                const found = allArtifacts.find((a) => a.id === e.target.value);
                if (found) onSelectArtifact(found);
              }}
              aria-label="Select artifact"
              className="text-xs font-medium bg-white dark:bg-[#171B24] border border-zinc-200 dark:border-white/[0.1] rounded-lg px-2 py-1.5 text-zinc-900 dark:text-zinc-100 truncate max-w-full w-full sm:max-w-[195px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              {allArtifacts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title} ({a.language})
                </option>
              ))}
            </select>
          ) : (
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {artifact.title}
              </div>
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono truncate">
                {artifact.language} · <span className="tabular-nums">{lines.length}</span> lines
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {artifact.previewable && (
            <div className="flex items-center p-0.5 rounded-lg bg-zinc-200/75 dark:bg-[#171B24] border border-transparent dark:border-white/[0.06]">
              <button
                type="button"
                onClick={() => setTab('preview')}
                className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === 'preview'
                    ? 'bg-white dark:bg-[#232936] text-zinc-900 dark:text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Preview</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('split');
                  setIsEditing(true);
                }}
                title="Split code & live preview"
                className={`hidden md:inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === 'split'
                    ? 'bg-white dark:bg-[#232936] text-zinc-900 dark:text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                <span>Split</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('code')}
                className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === 'code'
                    ? 'bg-white dark:bg-[#232936] text-zinc-900 dark:text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Code</span>
              </button>
            </div>
          )}

          {showingPreview && (
            <>
              <div className="hidden sm:flex items-center p-0.5 rounded-lg bg-zinc-200/60 dark:bg-[#171B24] ml-0.5">
                <button
                  type="button"
                  onClick={() => setViewport('desktop')}
                  title="Desktop viewport"
                  className={`p-1 rounded-md transition-colors cursor-pointer ${
                    viewport === 'desktop'
                      ? 'bg-white dark:bg-[#232936] text-zinc-900 dark:text-white shadow-xs'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('tablet')}
                  title="Tablet viewport (768px)"
                  className={`p-1 rounded-md transition-colors cursor-pointer ${
                    viewport === 'tablet'
                      ? 'bg-white dark:bg-[#232936] text-zinc-900 dark:text-white shadow-xs'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  <Tablet className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('mobile')}
                  title="Mobile viewport (390px)"
                  className={`p-1 rounded-md transition-colors cursor-pointer ${
                    viewport === 'mobile'
                      ? 'bg-white dark:bg-[#232936] text-zinc-900 dark:text-white shadow-xs'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  setPreviewZoom((z) => (z === 100 ? 75 : z === 75 ? 125 : 100))
                }
                title="Cycle preview zoom (75% / 100% / 125%)"
                className="hidden xl:inline-flex items-center px-1.5 py-1 rounded-md text-[11px] font-mono tabular-nums text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                {previewZoom}%
              </button>

              <button
                type="button"
                onClick={() =>
                  setCanvasSurface((s) => (s === 'light' ? 'dark' : 'light'))
                }
                title={`Switch preview backdrop to ${canvasSurface === 'light' ? 'dark' : 'light'}`}
                className="p-1.5 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                {canvasSurface === 'light' ? (
                  <Moon className="w-3.5 h-3.5" />
                ) : (
                  <Sun className="w-3.5 h-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setConsoleLogs([]);
                  setPreviewNeedsOnlineFallback(false);
                  setReloadNonce((n) => n + 1);
                }}
                title="Re-run preview"
                className="p-1.5 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          {tab === 'code' && (
            <button
              type="button"
              onClick={() => setIsEditing((v) => !v)}
              title={isEditing ? 'Switch to read view' : 'Edit code live'}
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isEditing
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-white/[0.06]'
              }`}
            >
              <Pencil className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isEditing ? 'Editing' : 'Edit'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            title="Copy code"
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span className="hidden xl:inline">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleDownload(false)}
            title="Download source file"
            className="p-1.5 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            title={expanded ? 'Exit fullscreen' : 'Fullscreen'}
            className="p-1.5 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            {expanded ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            title="Close artifact panel"
            className="p-1.5 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Unsupported preview auto-notice bar recommending external compiler with full code imported */}
      {!artifact.previewable && (
        <div className="flex items-center justify-between gap-3 px-4 py-2 bg-emerald-500/10 border-b border-emerald-500/20 text-xs">
          <span className="text-zinc-700 dark:text-zinc-200 font-medium truncate">
            Inbuilt preview cannot run {artifact.language.toUpperCase()} — Recommended: Open externally (all code imported)
          </span>
          <button
            type="button"
            onClick={() => void handleExportToOnlineCompiler(true)}
            disabled={exportState?.loading}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#059669] hover:bg-[#047857] text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <ExternalLink className="w-3 h-3" />
            {exportState?.loading
              ? 'Importing...'
              : exportState?.provider
                ? `Open in ${exportState.provider}`
                : 'Open & Run Externally'}
          </button>
        </div>
      )}

      {/* Live Edit Action Strip */}
      {showingCode && hasUnsavedEdits && (
        <div className="flex items-center justify-between gap-3 px-4 py-2 bg-emerald-500/10 border-b border-emerald-500/20 text-xs">
          <span className="text-zinc-700 dark:text-zinc-200 font-medium">
            Local changes ready <span className="hidden sm:inline text-zinc-500 dark:text-zinc-400 font-mono">(Ctrl/⌘+S to run)</span>
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDraftCode(appliedCode)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-zinc-600 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Revert
            </button>
            {artifact.previewable && (
              <button
                type="button"
                onClick={() => handleApplyEdit(tab === 'code')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#059669] hover:bg-[#047857] text-white font-medium cursor-pointer"
              >
                <Play className="w-3 h-3" />
                {isNativeServerExec || guiEngineView === 'onecompiler' ? 'Run in OneCompiler IDE' : 'Run in Preview'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Viewport / Split / Code Stage */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-zinc-100 dark:bg-[#0B0D11]">
        <div className="flex-1 min-h-0 flex overflow-hidden">
          {tab === 'split' && artifact.previewable ? (
            <div className="w-full h-full grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-zinc-200 dark:divide-white/[0.08] min-h-0">
              <div className="min-h-0 min-w-0 h-full overflow-hidden">
                {renderCodeStage(true)}
              </div>
              <div className="min-h-[360px] min-w-0 h-full flex items-stretch justify-center overflow-auto">
                {renderPreviewSurface()}
              </div>
            </div>
          ) : showingPreview ? (
            <div className="flex-1 min-h-[360px] flex items-stretch justify-center overflow-auto">
              {renderPreviewSurface()}
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-hidden">{renderCodeStage(isEditing)}</div>
          )}
        </div>

        {/* Collapsible Runtime Console */}
        {showingPreview && consoleOpen && (
          <div className="h-40 shrink-0 border-t border-zinc-200 dark:border-white/[0.08] bg-[#0B0D11] text-zinc-200 flex flex-col">
            <div className="px-3 py-1.5 border-b border-white/[0.07] flex items-center justify-between gap-2 text-[11px] text-zinc-400">
              <div className="flex items-center gap-2">
                <span className="font-mono text-zinc-300">Runtime console</span>
                <div className="flex items-center gap-1 ml-1">
                  {(['all', 'log', 'error'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setConsoleFilter(f)}
                      className={`px-1.5 py-0.5 rounded capitalize transition-colors cursor-pointer ${
                        consoleFilter === f
                          ? 'bg-white/12 text-white'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {f === 'error' ? 'notices' : f}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConsoleLogs([])}
                className="hover:text-white cursor-pointer"
              >
                Clear
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-2 font-mono text-xs space-y-1">
              {filteredConsoleLogs.length === 0 ? (
                <div className="text-zinc-500">No console messages in this view.</div>
              ) : (
                filteredConsoleLogs.map((entry, idx) => (
                  <div
                    key={idx}
                    className={
                      entry.level === 'warn'
                        ? 'text-amber-300'
                        : 'text-zinc-300'
                    }
                  >
                    <span className="text-zinc-600 mr-2 tabular-nums">
                      [{entry.time}]
                    </span>
                    {entry.text}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer Toolbar + External Online Compiler Export */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-t border-zinc-200 dark:border-white/[0.08] bg-[#F7F6F2] dark:bg-[#11141B] text-xs text-zinc-500 dark:text-zinc-400 shrink-0 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-3 shrink-0">
          {showingPreview && (
            <button
              type="button"
              onClick={() => setConsoleOpen((v) => !v)}
              className={`inline-flex items-center gap-1 hover:text-zinc-900 dark:hover:text-white cursor-pointer tabular-nums ${
                consoleOpen ? 'text-emerald-600 dark:text-emerald-400' : ''
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              Console ({consoleLogs.length})
            </button>
          )}
          {!showingPreview && (
            <span className="font-mono text-[11px]">{artifact.language.toUpperCase()}</span>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {showingPreview && !isNativeServerExec && (
            <button
              type="button"
              onClick={() =>
                setGuiEngineView((v) => (v === 'onecompiler' ? 'browser' : 'onecompiler'))
              }
              title="Switch between Live Browser Preview and OneCompiler GUI IDE"
              className={`inline-flex items-center gap-1 font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                guiEngineView === 'onecompiler'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-zinc-700 dark:text-zinc-300 hover:text-emerald-600 dark:hover:text-emerald-400'
              }`}
            >
              <Terminal className="w-3 h-3" />
              {guiEngineView === 'onecompiler' ? 'Browser Preview' : 'OneCompiler IDE'}
            </button>
          )}

          {ocBundle.target.programizUrl && (
            <button
              type="button"
              onClick={() => openExternalGuiIde(ocBundle.target.programizUrl!)}
              title="Copy code & open in Programiz Online Compiler"
              className="hidden sm:inline-flex items-center gap-1 text-zinc-700 dark:text-zinc-300 hover:text-emerald-600 dark:hover:text-emerald-400 font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ExternalLink className="w-3 h-3" />
              Programiz
            </button>
          )}

          <button
            type="button"
            onClick={() => void handleExportToOnlineCompiler(true)}
            disabled={exportState?.loading}
            title="Export whole code and run in external GUI online IDE"
            className="inline-flex items-center gap-1 text-zinc-700 dark:text-zinc-300 hover:text-emerald-600 dark:hover:text-emerald-400 font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <ExternalLink className="w-3 h-3" />
            {exportState?.loading ? 'Exporting...' : 'Run Online'}
          </button>

          {artifact.previewable && !isNativeServerExec && artifact.language !== 'html' && artifact.language !== 'htm' && (
            <button
              type="button"
              onClick={() => handleDownload(true)}
              className="hidden sm:inline-flex items-center gap-1 text-zinc-600 dark:text-zinc-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3 h-3" />
              Export HTML
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              onRequestFix(
                `Upgrade and refine "${artifact.title}" (${artifact.language}): improve interactivity, visual polish, and edge cases.`
              )
            }
            className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Wrench className="w-3.5 h-3.5" />
            Refine
          </button>
        </div>
      </div>
    </aside>
  );
};
