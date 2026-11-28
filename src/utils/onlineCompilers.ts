export interface GuiCompilerTarget {
  label: string;
  oneCompilerSlug: string;
  entryFileName: string;
  programizUrl?: string;
  trinketUrl?: string;
}

export const GUI_ONLINE_COMPILER_MAP: Record<string, GuiCompilerTarget> = {
  python: {
    label: 'Python 3',
    oneCompilerSlug: 'python',
    entryFileName: 'main.py',
    programizUrl: 'https://www.programiz.com/python-programming/online-compiler/',
    trinketUrl: 'https://trinket.io/python3',
  },
  py: {
    label: 'Python 3',
    oneCompilerSlug: 'python',
    entryFileName: 'main.py',
    programizUrl: 'https://www.programiz.com/python-programming/online-compiler/',
    trinketUrl: 'https://trinket.io/python3',
  },
  c: {
    label: 'C (GCC)',
    oneCompilerSlug: 'c',
    entryFileName: 'main.c',
    programizUrl: 'https://www.programiz.com/c-programming/online-compiler/',
  },
  cpp: {
    label: 'C++ (GCC)',
    oneCompilerSlug: 'cpp',
    entryFileName: 'main.cpp',
    programizUrl: 'https://www.programiz.com/cpp-programming/online-compiler/',
  },
  'c++': {
    label: 'C++ (GCC)',
    oneCompilerSlug: 'cpp',
    entryFileName: 'main.cpp',
    programizUrl: 'https://www.programiz.com/cpp-programming/online-compiler/',
  },
  cc: {
    label: 'C++ (GCC)',
    oneCompilerSlug: 'cpp',
    entryFileName: 'main.cpp',
    programizUrl: 'https://www.programiz.com/cpp-programming/online-compiler/',
  },
  java: {
    label: 'Java OpenJDK',
    oneCompilerSlug: 'java',
    entryFileName: 'Main.java',
    programizUrl: 'https://www.programiz.com/java-programming/online-compiler/',
  },
  csharp: {
    label: 'C#',
    oneCompilerSlug: 'csharp',
    entryFileName: 'Program.cs',
    programizUrl: 'https://www.programiz.com/csharp-programming/online-compiler/',
  },
  cs: {
    label: 'C#',
    oneCompilerSlug: 'csharp',
    entryFileName: 'Program.cs',
    programizUrl: 'https://www.programiz.com/csharp-programming/online-compiler/',
  },
  'c#': {
    label: 'C#',
    oneCompilerSlug: 'csharp',
    entryFileName: 'Program.cs',
    programizUrl: 'https://www.programiz.com/csharp-programming/online-compiler/',
  },
  go: {
    label: 'Go',
    oneCompilerSlug: 'go',
    entryFileName: 'main.go',
    programizUrl: 'https://www.programiz.com/golang/online-compiler/',
  },
  golang: {
    label: 'Go',
    oneCompilerSlug: 'go',
    entryFileName: 'main.go',
    programizUrl: 'https://www.programiz.com/golang/online-compiler/',
  },
  rust: {
    label: 'Rust',
    oneCompilerSlug: 'rust',
    entryFileName: 'main.rs',
    programizUrl: 'https://www.programiz.com/rust/online-compiler/',
  },
  rs: {
    label: 'Rust',
    oneCompilerSlug: 'rust',
    entryFileName: 'main.rs',
    programizUrl: 'https://www.programiz.com/rust/online-compiler/',
  },
  javascript: {
    label: 'Node.js / JS',
    oneCompilerSlug: 'nodejs',
    entryFileName: 'index.js',
    programizUrl: 'https://www.programiz.com/javascript/online-compiler/',
  },
  js: {
    label: 'Node.js / JS',
    oneCompilerSlug: 'nodejs',
    entryFileName: 'index.js',
    programizUrl: 'https://www.programiz.com/javascript/online-compiler/',
  },
  node: {
    label: 'Node.js',
    oneCompilerSlug: 'nodejs',
    entryFileName: 'index.js',
    programizUrl: 'https://www.programiz.com/javascript/online-compiler/',
  },
  typescript: {
    label: 'TypeScript',
    oneCompilerSlug: 'typescript',
    entryFileName: 'index.ts',
    programizUrl: 'https://www.programiz.com/typescript/online-compiler/',
  },
  ts: {
    label: 'TypeScript',
    oneCompilerSlug: 'typescript',
    entryFileName: 'index.ts',
    programizUrl: 'https://www.programiz.com/typescript/online-compiler/',
  },
  tsx: {
    label: 'React TSX',
    oneCompilerSlug: 'react',
    entryFileName: 'App.jsx',
  },
  jsx: {
    label: 'React JSX',
    oneCompilerSlug: 'react',
    entryFileName: 'App.jsx',
  },
  react: {
    label: 'React',
    oneCompilerSlug: 'react',
    entryFileName: 'App.jsx',
  },
  vue: {
    label: 'Vue 3',
    oneCompilerSlug: 'vue',
    entryFileName: 'App.vue',
  },
  html: {
    label: 'HTML / CSS / JS',
    oneCompilerSlug: 'html',
    entryFileName: 'index.html',
    programizUrl: 'https://www.programiz.com/html/online-compiler/',
    trinketUrl: 'https://trinket.io/html',
  },
  htm: {
    label: 'HTML / CSS / JS',
    oneCompilerSlug: 'html',
    entryFileName: 'index.html',
    programizUrl: 'https://www.programiz.com/html/online-compiler/',
    trinketUrl: 'https://trinket.io/html',
  },
  css: {
    label: 'HTML / CSS',
    oneCompilerSlug: 'html',
    entryFileName: 'styles.css',
    programizUrl: 'https://www.programiz.com/html/online-compiler/',
  },
  scss: {
    label: 'HTML / CSS',
    oneCompilerSlug: 'html',
    entryFileName: 'styles.css',
    programizUrl: 'https://www.programiz.com/html/online-compiler/',
  },
  kotlin: {
    label: 'Kotlin',
    oneCompilerSlug: 'kotlin',
    entryFileName: 'Main.kt',
    programizUrl: 'https://www.programiz.com/kotlin-programming/online-compiler/',
  },
  kt: {
    label: 'Kotlin',
    oneCompilerSlug: 'kotlin',
    entryFileName: 'Main.kt',
    programizUrl: 'https://www.programiz.com/kotlin-programming/online-compiler/',
  },
  swift: {
    label: 'Swift',
    oneCompilerSlug: 'swift',
    entryFileName: 'main.swift',
    programizUrl: 'https://www.programiz.com/swift/online-compiler/',
  },
  ruby: {
    label: 'Ruby',
    oneCompilerSlug: 'ruby',
    entryFileName: 'main.rb',
    programizUrl: 'https://www.programiz.com/ruby/online-compiler/',
  },
  rb: {
    label: 'Ruby',
    oneCompilerSlug: 'ruby',
    entryFileName: 'main.rb',
    programizUrl: 'https://www.programiz.com/ruby/online-compiler/',
  },
  php: {
    label: 'PHP 8',
    oneCompilerSlug: 'php',
    entryFileName: 'index.php',
    programizUrl: 'https://www.programiz.com/php/online-compiler/',
  },
  lua: {
    label: 'Lua',
    oneCompilerSlug: 'lua',
    entryFileName: 'main.lua',
  },
  scala: {
    label: 'Scala',
    oneCompilerSlug: 'scala',
    entryFileName: 'Main.scala',
  },
  r: {
    label: 'R',
    oneCompilerSlug: 'r',
    entryFileName: 'main.r',
  },
  dart: {
    label: 'Dart',
    oneCompilerSlug: 'dart',
    entryFileName: 'main.dart',
  },
  haskell: {
    label: 'Haskell',
    oneCompilerSlug: 'haskell',
    entryFileName: 'main.hs',
  },
  hs: {
    label: 'Haskell',
    oneCompilerSlug: 'haskell',
    entryFileName: 'main.hs',
  },
  zig: {
    label: 'Zig',
    oneCompilerSlug: 'zig',
    entryFileName: 'main.zig',
  },
  julia: {
    label: 'Julia',
    oneCompilerSlug: 'julia',
    entryFileName: 'main.jl',
  },
  jl: {
    label: 'Julia',
    oneCompilerSlug: 'julia',
    entryFileName: 'main.jl',
  },
  perl: {
    label: 'Perl',
    oneCompilerSlug: 'perl',
    entryFileName: 'main.pl',
  },
  pl: {
    label: 'Perl',
    oneCompilerSlug: 'perl',
    entryFileName: 'main.pl',
  },
  elixir: {
    label: 'Elixir',
    oneCompilerSlug: 'elixir',
    entryFileName: 'main.ex',
  },
  ex: {
    label: 'Elixir',
    oneCompilerSlug: 'elixir',
    entryFileName: 'main.ex',
  },
  bash: {
    label: 'Bash Shell',
    oneCompilerSlug: 'bash',
    entryFileName: 'main.sh',
  },
  sh: {
    label: 'Bash Shell',
    oneCompilerSlug: 'bash',
    entryFileName: 'main.sh',
  },
  shell: {
    label: 'Bash Shell',
    oneCompilerSlug: 'bash',
    entryFileName: 'main.sh',
  },
  zsh: {
    label: 'Bash Shell',
    oneCompilerSlug: 'bash',
    entryFileName: 'main.sh',
  },
  sql: {
    label: 'SQLite / SQL',
    oneCompilerSlug: 'sqlite',
    entryFileName: 'queries.sql',
    programizUrl: 'https://www.programiz.com/sql/online-compiler/',
  },
  fsharp: {
    label: 'F#',
    oneCompilerSlug: 'fsharp',
    entryFileName: 'Program.fs',
  },
  fs: {
    label: 'F#',
    oneCompilerSlug: 'fsharp',
    entryFileName: 'Program.fs',
  },
  'f#': {
    label: 'F#',
    oneCompilerSlug: 'fsharp',
    entryFileName: 'Program.fs',
  },
  groovy: {
    label: 'Groovy',
    oneCompilerSlug: 'groovy',
    entryFileName: 'Main.groovy',
  },
  pascal: {
    label: 'Pascal',
    oneCompilerSlug: 'pascal',
    entryFileName: 'main.pas',
  },
  pas: {
    label: 'Pascal',
    oneCompilerSlug: 'pascal',
    entryFileName: 'main.pas',
  },
  fortran: {
    label: 'Fortran',
    oneCompilerSlug: 'fortran',
    entryFileName: 'main.f90',
  },
  f90: {
    label: 'Fortran',
    oneCompilerSlug: 'fortran',
    entryFileName: 'main.f90',
  },
  clojure: {
    label: 'Clojure',
    oneCompilerSlug: 'clojure',
    entryFileName: 'main.clj',
  },
  clj: {
    label: 'Clojure',
    oneCompilerSlug: 'clojure',
    entryFileName: 'main.clj',
  },
  asm: {
    label: 'Assembly',
    oneCompilerSlug: 'assembly',
    entryFileName: 'main.asm',
  },
  nasm: {
    label: 'Assembly',
    oneCompilerSlug: 'assembly',
    entryFileName: 'main.asm',
  },
  prolog: {
    label: 'Prolog',
    oneCompilerSlug: 'prolog',
    entryFileName: 'main.pl',
  },
  lisp: {
    label: 'Common Lisp',
    oneCompilerSlug: 'commonlisp',
    entryFileName: 'main.lisp',
  },
  cl: {
    label: 'Common Lisp',
    oneCompilerSlug: 'commonlisp',
    entryFileName: 'main.lisp',
  },
  cobol: {
    label: 'COBOL',
    oneCompilerSlug: 'cobol',
    entryFileName: 'main.cbl',
  },
  octave: {
    label: 'Octave',
    oneCompilerSlug: 'octave',
    entryFileName: 'main.m',
  },
  objc: {
    label: 'Objective-C',
    oneCompilerSlug: 'objectivec',
    entryFileName: 'main.m',
  },
  vb: {
    label: 'Visual Basic .NET',
    oneCompilerSlug: 'vb',
    entryFileName: 'Program.vb',
  },
  ocaml: {
    label: 'OCaml',
    oneCompilerSlug: 'ocaml',
    entryFileName: 'main.ml',
  },
  ml: {
    label: 'OCaml',
    oneCompilerSlug: 'ocaml',
    entryFileName: 'main.ml',
  },
};

const PYTHON_STDLIB_OR_BUILTIN = new Set([
  '__future__', 'abc', 'aifc', 'argparse', 'array', 'ast', 'asynchat', 'asyncio', 'asyncore',
  'atexit', 'audioop', 'base64', 'bdb', 'binascii', 'binhex', 'bisect', 'builtins', 'bz2',
  'calendar', 'cgi', 'cgitb', 'chunk', 'cmath', 'cmd', 'code', 'codecs', 'codeop',
  'collections', 'colorsys', 'compileall', 'concurrent', 'configparser', 'contextlib',
  'contextvars', 'copy', 'copyreg', 'cProfile', 'crypt', 'csv', 'ctypes', 'curses',
  'dataclasses', 'datetime', 'dbm', 'decimal', 'difflib', 'dis', 'distutils', 'doctest',
  'email', 'encodings', 'ensurepip', 'enum', 'errno', 'faulthandler', 'fcntl', 'filecmp',
  'fileinput', 'fnmatch', 'fractions', 'ftplib', 'functools', 'gc', 'getopt', 'getpass',
  'gettext', 'glob', 'graphlib', 'grp', 'gzip', 'hashlib', 'heapq', 'hmac', 'html', 'http',
  'idlelib', 'imaplib', 'imghdr', 'imp', 'importlib', 'inspect', 'io', 'ipaddress',
  'itertools', 'json', 'keyword', 'lib2to3', 'linecache', 'locale', 'logging', 'lzma',
  'mailbox', 'mailcap', 'marshal', 'math', 'mimetypes', 'mmap', 'modulefinder', 'msilib',
  'msvcrt', 'multiprocessing', 'netrc', 'nis', 'nntplib', 'numbers', 'operator', 'optparse',
  'os', 'ossaudiodev', 'parser', 'pathlib', 'pdb', 'pickle', 'pickletools', 'pipes',
  'pkgutil', 'platform', 'plistlib', 'poplib', 'posix', 'posixpath', 'pprint', 'profile',
  'pstats', 'pty', 'pwd', 'py_compile', 'pyclbr', 'pydoc', 'queue', 'quopri', 'random',
  're', 'readline', 'reprlib', 'resource', 'rlcompleter', 'rmt', 'runpy', 'sched', 'secrets',
  'select', 'selectors', 'shelve', 'shlex', 'shutil', 'signal', 'site', 'smtpd', 'smtplib',
  'sndhdr', 'socket', 'socketserver', 'spwd', 'sqlite3', 'ssl', 'stat', 'statistics',
  'string', 'stringprep', 'struct', 'subprocess', 'sunau', 'symtable', 'sys', 'sysconfig',
  'syslog', 'tabnanny', 'tarfile', 'telnetlib', 'tempfile', 'termios', 'test', 'textwrap',
  'threading', 'time', 'timeit', 'tkinter', 'ttk', 'token', 'tokenize', 'tomllib', 'trace',
  'traceback', 'tracemalloc', 'tty', 'turtle', 'turtledemo', 'types', 'typing',
  'unicodedata', 'unittest', 'urllib', 'uu', 'uuid', 'venv', 'warnings', 'wave',
  'weakref', 'webbrowser', 'winreg', 'winsound', 'wsgiref', 'xdrlib', 'xml', 'xmlrpc',
  'zipapp', 'zipfile', 'zipimport', 'zlib', 'zoneinfo',
]);

const PYTHON_IMPORT_TO_PYPI: Record<string, string> = {
  PIL: 'Pillow',
  cv2: 'opencv-python',
  sklearn: 'scikit-learn',
  bs4: 'beautifulsoup4',
  yaml: 'PyYAML',
  dotenv: 'python-dotenv',
  Crypto: 'pycryptodome',
  Cryptodome: 'pycryptodomex',
  jwt: 'PyJWT',
  fitz: 'PyMuPDF',
  wx: 'wxPython',
  pygame_gui: 'pygame-gui',
  dateutil: 'python-dateutil',
  serial: 'pyserial',
  magic: 'python-magic',
  usb: 'pyusb',
  git: 'GitPython',
  docx: 'python-docx',
  pptx: 'python-pptx',
  skimage: 'scikit-image',
  cairo: 'pycairo',
  gi: 'PyGObject',
  dbus: 'dbus-python',
  OpenGL: 'PyOpenGL',
  google: 'google-genai',
  Bio: 'biopython',
};

export function extractPythonThirdPartyPackages(
  sources: string[],
  localModuleStems: Set<string> = new Set()
): string[] {
  const found = new Set<string>();
  const combined = sources.join('\n');

  for (const line of combined.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const fromMatch = trimmed.match(/^from\s+([A-Za-z_][A-Za-z0-9_]*)(?:\.[A-Za-z0-9_]+)*\s+import\b/);
    if (fromMatch) {
      const root = fromMatch[1];
      if (!PYTHON_STDLIB_OR_BUILTIN.has(root) && !localModuleStems.has(root)) {
        found.add(PYTHON_IMPORT_TO_PYPI[root] || root);
      }
      continue;
    }

    const importMatch = trimmed.match(/^import\s+(.+)$/);
    if (importMatch) {
      const clause = importMatch[1].split('#')[0] || '';
      for (const part of clause.split(',')) {
        const modName = part
          .trim()
          .split(/\s+as\s+/i)[0]
          ?.trim()
          .split('.')[0]
          ?.trim();
        if (
          modName &&
          /^[A-Za-z_][A-Za-z0-9_]*$/.test(modName) &&
          !PYTHON_STDLIB_OR_BUILTIN.has(modName) &&
          !localModuleStems.has(modName)
        ) {
          found.add(PYTHON_IMPORT_TO_PYPI[modName] || modName);
        }
      }
    }
  }

  return Array.from(found);
}

export function extractJsThirdPartyPackages(sources: string[]): Record<string, string> {
  const deps: Record<string, string> = {};
  const nodeBuiltins = new Set([
    'assert', 'buffer', 'child_process', 'cluster', 'crypto', 'dgram', 'dns', 'events',
    'fs', 'http', 'http2', 'https', 'module', 'net', 'os', 'path', 'perf_hooks', 'process',
    'querystring', 'readline', 'stream', 'string_decoder', 'timers', 'tls', 'tty', 'url',
    'util', 'v8', 'vm', 'worker_threads', 'zlib',
  ]);

  const addSpec = (rawSpec: string) => {
    const spec = rawSpec.trim();
    if (!spec || spec.startsWith('.') || spec.startsWith('/') || spec.startsWith('@/')) return;
    if (spec.startsWith('http://') || spec.startsWith('https://') || spec.startsWith('node:')) return;
    const root = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0];
    if (!root || nodeBuiltins.has(root)) return;
    if (!(root in deps)) {
      deps[root] = 'latest';
    }
  };

  for (const src of sources) {
    for (const m of src.matchAll(/\bfrom\s+["']([^"']+)["']/g)) addSpec(m[1]);
    for (const m of src.matchAll(/\brequire\s*\(\s*["']([^"']+)["']\s*\)/g)) addSpec(m[1]);
    for (const m of src.matchAll(/\bimport\s*\(\s*["']([^"']+)["']\s*\)/g)) addSpec(m[1]);
    for (const m of src.matchAll(/^\s*import\s+["']([^"']+)["']/gm)) addSpec(m[1]);
  }
  return deps;
}

export function resolveGuiCompilerTarget(language: string, code: string): GuiCompilerTarget {
  const l = (language || '').toLowerCase().trim();
  const base = GUI_ONLINE_COMPILER_MAP[l] || {
    label: (language || 'Code').toUpperCase(),
    oneCompilerSlug: l || 'python',
    entryFileName: `main.${l || 'txt'}`,
  };

  if (l === 'python' || l === 'py') {
    if (/\b(?:tkinter|customtkinter|ttkbootstrap)\b/i.test(code)) {
      return {
        ...base,
        label: 'Python Tkinter GUI',
        oneCompilerSlug: 'tkinter',
        entryFileName: 'main.py',
        trinketUrl: 'https://trinket.io/python3',
      };
    }
    if (/\bpygame\b/i.test(code)) {
      return {
        ...base,
        label: 'Python Pygame GUI',
        oneCompilerSlug: 'pygame',
        entryFileName: 'main.py',
        trinketUrl: 'https://trinket.io/features/pygame',
      };
    }
    if (/\b(?:matplotlib|seaborn)\b/i.test(code)) {
      return {
        ...base,
        label: 'Python Matplotlib Plotter',
        oneCompilerSlug: 'matplotlib',
        entryFileName: 'main.py',
      };
    }
    if (/\bturtle\b/i.test(code)) {
      return {
        ...base,
        label: 'Python Turtle Graphics',
        oneCompilerSlug: 'turtle',
        entryFileName: 'main.py',
        trinketUrl: 'https://trinket.io/python3',
      };
    }
  }

  if (l === 'sql') {
    if (/\b(?:AUTO_INCREMENT|SHOW\s+TABLES|ENGINE\s*=\s*InnoDB|DESCRIBE)\b/i.test(code)) {
      return { ...base, label: 'MySQL', oneCompilerSlug: 'mysql' };
    }
    if (/\b(?:SERIAL|JSONB|ILIKE|::\w+|RETURNING)\b/i.test(code)) {
      return { ...base, label: 'PostgreSQL', oneCompilerSlug: 'postgresql' };
    }
  }

  return base;
}

export function sanitizeCompanionFilename(
  rawTitle: string | undefined,
  idx: number,
  lang: string
): string {
  const extMap: Record<string, string> = {
    python: 'py', py: 'py', javascript: 'js', js: 'js', typescript: 'ts', ts: 'ts',
    jsx: 'jsx', tsx: 'tsx', react: 'jsx', vue: 'vue', html: 'html', htm: 'html',
    css: 'css', scss: 'scss', c: 'c', cpp: 'cpp', 'c++': 'cpp', cc: 'cpp',
    java: 'java', rust: 'rs', rs: 'rs', go: 'go', golang: 'go', csharp: 'cs',
    cs: 'cs', 'c#': 'cs', sql: 'sql', bash: 'sh', sh: 'sh', json: 'json',
  };
  const ext = extMap[lang.toLowerCase().trim()] || lang.toLowerCase().trim() || 'txt';
  const cleaned = (rawTitle || `module_${idx + 1}`)
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const stem = cleaned.replace(/\.[a-z0-9]+$/i, '') || `module_${idx + 1}`;
  return `${stem}.${ext}`;
}

export function buildOneCompilerFilesPayload(params: {
  language: string;
  code: string;
  relatedFiles?: Array<{ title?: string; language?: string; code?: string }>;
}): {
  target: GuiCompilerTarget;
  files: Array<{ name: string; content: string }>;
  detectedPackages: string[];
  manifestKind: 'requirements.txt' | 'package.json' | null;
} {
  const lang = (params.language || 'python').toLowerCase().trim();
  const related = Array.isArray(params.relatedFiles) ? params.relatedFiles : [];
  const target = resolveGuiCompilerTarget(lang, params.code);

  const files: Array<{ name: string; content: string }> = [
    { name: target.entryFileName, content: params.code },
  ];
  const seenNames = new Set([target.entryFileName.toLowerCase()]);
  const localStems = new Set<string>();

  related.forEach((rf, idx) => {
    const content = rf.code?.trim();
    if (!content || content === params.code.trim()) return;
    const fl = (rf.language || lang).toLowerCase().trim();
    let fname = sanitizeCompanionFilename(rf.title, idx, fl);
    if (seenNames.has(fname.toLowerCase())) {
      fname = `extra_${idx + 1}_${fname}`;
    }
    seenNames.add(fname.toLowerCase());
    localStems.add(fname.replace(/\.[a-z0-9]+$/i, ''));
    files.push({ name: fname, content });
  });

  const allSources = [params.code, ...related.map((r) => r.code || '')];
  let detectedPackages: string[] = [];
  let manifestKind: 'requirements.txt' | 'package.json' | null = null;

  if (lang === 'python' || lang === 'py') {
    detectedPackages = extractPythonThirdPartyPackages(allSources, localStems);
    if (detectedPackages.length > 0 && !seenNames.has('requirements.txt')) {
      manifestKind = 'requirements.txt';
      files.push({
        name: 'requirements.txt',
        content: `${detectedPackages.join('\n')}\n`,
      });
    }
  } else if (['js', 'javascript', 'ts', 'typescript', 'node', 'tsx', 'jsx', 'react', 'vue', 'html', 'htm'].includes(lang)) {
    const deps = extractJsThirdPartyPackages(allSources);
    detectedPackages = Object.keys(deps);
    if (detectedPackages.length > 0 && !seenNames.has('package.json')) {
      manifestKind = 'package.json';
      files.push({
        name: 'package.json',
        content: JSON.stringify(
          {
            name: 'kestrel-project',
            version: '1.0.0',
            dependencies: deps,
          },
          null,
          2
        ),
      });
    }
  }

  return {
    target,
    files,
    detectedPackages,
    manifestKind,
  };
}
