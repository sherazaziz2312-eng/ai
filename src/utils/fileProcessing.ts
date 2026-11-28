import type { Attachment, CodeArtifact } from '../types';

const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp']);
const TEXT_EXTENSIONS = new Set([
  'txt',
  'md',
  'markdown',
  'csv',
  'tsv',
  'json',
  'js',
  'jsx',
  'ts',
  'tsx',
  'py',
  'html',
  'htm',
  'css',
  'scss',
  'sql',
  'yaml',
  'yml',
  'xml',
  'svg',
  'sh',
  'bash',
  'env',
  'log',
  'ini',
  'toml',
  'rs',
  'go',
  'java',
  'c',
  'cpp',
  'h',
  'hpp',
  'cs',
  'swift',
  'rb',
  'php',
  'lua',
  'hs',
  'zig',
  'jl',
  'scala',
  'ex',
  'ml',
  'nim',
  'r',
]);

function getExtension(name: string): string {
  const parts = name.toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] : '';
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

async function compressImageIfNeeded(
  file: File
): Promise<{
  base64: string;
  mimeType: string;
  previewUrl: string;
  dimensions: { width: number; height: number };
}> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode image'));
      el.src = objectUrl;
    });

    const width = img.naturalWidth || 512;
    const height = img.naturalHeight || 512;

    if (file.size <= 3 * 1024 * 1024 && file.type !== 'image/bmp') {
      const buf = await file.arrayBuffer();
      const base64 = arrayBufferToBase64(buf);
      const mime = file.type || 'image/png';
      return {
        base64,
        mimeType: mime,
        previewUrl: `data:${mime};base64,${base64}`,
        dimensions: { width, height },
      };
    }

    const maxDim = 2048;
    const scale = Math.min(1, maxDim / Math.max(width, height));
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    const base64 = dataUrl.split(',')[1] || '';
    return {
      base64,
      mimeType: 'image/jpeg',
      previewUrl: dataUrl,
      dimensions: { width: targetW, height: targetH },
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function processUploadedFile(file: File): Promise<Attachment> {
  const id = `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const ext = getExtension(file.name);
  const mime = file.type || 'application/octet-stream';

  if ((mime.startsWith('image/') && ext !== 'svg') || IMAGE_EXTENSIONS.has(ext)) {
    const processed = await compressImageIfNeeded(file);
    return {
      id,
      name: file.name,
      mimeType: processed.mimeType,
      size: file.size,
      kind: 'image',
      base64: processed.base64,
      previewUrl: processed.previewUrl,
      dimensions: processed.dimensions,
    };
  }

  if (ext === 'pdf' || mime === 'application/pdf') {
    const buf = await file.arrayBuffer();
    const base64 = arrayBufferToBase64(buf);
    let extractedText = '';
    try {
      const resp = await fetch('/api/parse-file', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: file.name,
          mimeType: 'application/pdf',
          base64,
        }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as { extractedText?: string };
        extractedText = data.extractedText || '';
      }
    } catch {
      extractedText = '[PDF binary ready for inspection]';
    }
    return {
      id,
      name: file.name,
      mimeType: 'application/pdf',
      size: file.size,
      kind: 'pdf',
      base64,
      extractedText,
    };
  }

  if (
    ext === 'docx' ||
    mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    const buf = await file.arrayBuffer();
    const base64 = arrayBufferToBase64(buf);
    let extractedText = '';
    const resp = await fetch('/api/parse-file', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: file.name,
        mimeType: mime,
        base64,
      }),
    });
    if (resp.ok) {
      const data = (await resp.json()) as { extractedText?: string };
      extractedText = data.extractedText || '';
    } else {
      throw new Error(`Unable to parse DOCX file "${file.name}".`);
    }
    return {
      id,
      name: file.name,
      mimeType: mime,
      size: file.size,
      kind: 'docx',
      extractedText,
    };
  }

  if (
    TEXT_EXTENSIONS.has(ext) ||
    mime.startsWith('text/') ||
    mime.includes('json') ||
    mime.includes('xml')
  ) {
    const text = await file.text();
    const trimmed = text.slice(0, 120000);
    return {
      id,
      name: file.name,
      mimeType: mime || 'text/plain',
      size: file.size,
      kind: 'text',
      extractedText: trimmed,
    };
  }

  const fallbackText = await file.text();
  return {
    id,
    name: file.name,
    mimeType: mime,
    size: file.size,
    kind: 'text',
    extractedText: fallbackText.slice(0, 60000),
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const PREVIEWABLE_LANGS = new Set([
  'html',
  'htm',
  'jsx',
  'tsx',
  'react',
  'vue',
  'svg',
  'mermaid',
  'javascript',
  'js',
  'typescript',
  'ts',
  'css',
  'scss',
  'python',
  'py',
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
  'sql',
  'json',
  'yaml',
  'yml',
  'markdown',
  'md',
  'latex',
  'tex',
  'diff',
  'patch',
  'xml',
  'csv',
  'tsv',
]);

export function isPreviewableLanguage(lang: string): boolean {
  return PREVIEWABLE_LANGS.has(lang.toLowerCase());
}

export function extractArtifactsFromMarkdown(
  markdown: string,
  messageId: string
): CodeArtifact[] {
  const regex = /```([a-zA-Z0-9_+#-]*)[ \t]*(?:\r?\n|(?=<!--|\/\*|\/\/))([\s\S]*?)```/g;
  const artifacts: CodeArtifact[] = [];
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = regex.exec(markdown)) !== null) {
    const rawLang = (match[1] || 'text').toLowerCase();
    let code = match[2].replace(/\r\n/g, '\n').trimEnd();
    if (!code.trim() || code.trim().length < 24) continue;

    if (['tsx', 'jsx', 'react', 'ts', 'typescript', 'js', 'javascript'].includes(rawLang)) {
      code = code.replace(/^\s*<!--([\s\S]*?)-->\s*/, (_m, inner: string) => `// ${inner.trim()}\n`);
    }

    const firstLine = code.split('\n')[0]?.trim() || '';
    let title = `${rawLang.toUpperCase()} Snippet ${idx + 1}`;
    const commentMatch = firstLine.match(/^(?:\/\/|#|<!--|\/\*|%%|--)\s*(.+?)(?:-->|\*\/)?$/);
    if (commentMatch && commentMatch[1].length >= 3 && commentMatch[1].length <= 48) {
      title = commentMatch[1].trim();
    } else if (rawLang === 'html' || rawLang === 'htm') {
      const titleTag = code.match(/<title>([\s\S]*?)<\/title>/i);
      title = titleTag?.[1]?.trim() || `Web App Artifact ${idx + 1}`;
    } else if (rawLang === 'jsx' || rawLang === 'tsx' || rawLang === 'react') {
      const fnMatch = code.match(/(?:export\s+default\s+)?function\s+([A-Z][A-Za-z0-9_]*)/);
      title = fnMatch?.[1] ? `${fnMatch[1]} Component` : `React Component ${idx + 1}`;
    } else if (rawLang === 'vue') {
      title = `Vue Component ${idx + 1}`;
    } else if (rawLang === 'svg') {
      title = `Vector Graphic ${idx + 1}`;
    } else if (rawLang === 'mermaid') {
      title = `Diagram ${idx + 1}`;
    } else if (rawLang === 'latex' || rawLang === 'tex') {
      title = `LaTeX Document ${idx + 1}`;
    } else if (rawLang === 'diff' || langIsPatch(rawLang)) {
      title = `Patch Diff ${idx + 1}`;
    } else if (rawLang === 'python' || rawLang === 'py') {
      title = `Python Script ${idx + 1}`;
    }

    artifacts.push({
      id: `${messageId}_art_${idx}`,
      title,
      language: rawLang,
      code,
      previewable: isPreviewableLanguage(rawLang),
    });
    idx++;
  }

  // Bundle sibling CSS/JS blocks automatically into HTML artifact so styling & interactivity are never lost
  const htmlIdx = artifacts.findIndex((a) => a.language === 'html' || a.language === 'htm');
  if (htmlIdx >= 0) {
    const cssParts = artifacts
      .filter((a) => a.language === 'css' || a.language === 'scss')
      .map((a) => a.code);
    const jsParts = artifacts
      .filter((a) => a.language === 'javascript' || a.language === 'js')
      .map((a) => a.code);

    if (cssParts.length > 0 || jsParts.length > 0) {
      let bundled = artifacts[htmlIdx].code;
      if (cssParts.length > 0) {
        bundled = bundled.replace(
          /<link\b(?=[^>]*\brel=["']stylesheet["'])(?=[^>]*\bhref=["'](?!https?:|data:|blob:|\/\/)[^"']+["'])[^>]*>/gi,
          ''
        );
        const styleBlock = `<style>\n${cssParts.join('\n\n')}\n</style>`;
        if (/<\/head>/i.test(bundled)) {
          bundled = bundled.replace(/<\/head>/i, `${styleBlock}\n</head>`);
        } else {
          bundled = `${styleBlock}\n${bundled}`;
        }
      }
      if (jsParts.length > 0) {
        bundled = bundled.replace(
          /<script\b[^>]*\bsrc=["'](?!https?:|data:|blob:|\/\/)[^"']+["'][^>]*>\s*<\/script>/gi,
          ''
        );
        const scriptBlock = `<script>\n${jsParts.join('\n\n')}\n</script>`;
        if (/<\/body>/i.test(bundled)) {
          bundled = bundled.replace(/<\/body>/i, `${scriptBlock}\n</body>`);
        } else {
          bundled = `${bundled}\n${scriptBlock}`;
        }
      }
      artifacts[htmlIdx] = {
        ...artifacts[htmlIdx],
        code: bundled,
      };
    }
  }

  return artifacts;
}

function langIsPatch(lang: string): boolean {
  return lang === 'diff' || lang === 'patch';
}
