import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUp,
  Check,
  ChevronDown,
  Code2,
  Copy,
  Cpu,
  FileText,
  Globe,
  Layers,
  Menu,
  MessageSquare,
  PanelLeftOpen,
  Paperclip,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Square,
  Terminal,
  Upload,
  X,
} from 'lucide-react';
import type {
  Attachment,
  ChatMessage,
  CodeArtifact,
  Conversation,
  GroundingSource,
  ModelOption,
  ThinkingDepth,
  WorkspaceMode,
} from './types';
import {
  extractArtifactsFromMarkdown,
  formatBytes,
  processUploadedFile,
} from './utils/fileProcessing';
import { MarkdownRenderer } from './components/MarkdownRenderer';
import { ArtifactPanel } from './components/ArtifactPanel';
import { Sidebar } from './components/Sidebar';

const DEFAULT_MODEL_OPTIONS: ModelOption[] = [
  {
    id: 'auto',
    name: 'Auto · OpenManus',
    family: 'OpenManus',
    specialty: 'auto',
    provider: 'multi-tier',
    tier: 'auto',
  },
  {
    id: 'gemini-4-hydrogen',
    name: 'Gemini 4 Hydrogen',
    family: 'Gemini 4',
    specialty: 'fullstack',
    provider: 'gemini-api',
    tier: 'flagship',
  },
  {
    id: 'gemma-3-27b-it',
    name: 'Google Gemma 3 27B',
    family: 'Gemma 3',
    specialty: 'fullstack',
    provider: 'gemini-api / hf',
    tier: 'flagship',
  },
  {
    id: 'gemma-3-12b-it',
    name: 'Google Gemma 3 12B',
    family: 'Gemma 3',
    specialty: 'coding',
    provider: 'gemini-api / hf',
    tier: 'flagship',
  },
  {
    id: 'google/codegemma-7b-it',
    name: 'Google CodeGemma 7B',
    family: 'CodeGemma',
    specialty: 'coding',
    provider: 'hf-router / open',
    tier: 'flagship',
  },
  {
    id: 'gemini-3.1-flash-lite',
    name: 'Gemini 3.1 Flash Lite',
    family: 'Gemini 3.1',
    specialty: 'coding',
    provider: 'gemini-api',
    tier: 'fast',
  },
  {
    id: 'openai-fast',
    name: 'GPT-OSS 20B Reasoning',
    family: 'GPT-OSS 20B',
    specialty: 'reasoning',
    provider: 'pollinations',
    tier: 'flagship',
  },
  {
    id: 'Qwen/Qwen3.8-Flash-Next',
    name: 'Qwen 3.8 Flash Next',
    family: 'Qwen 3.8',
    specialty: 'coding',
    provider: 'aihorde',
    tier: 'flagship',
  },
  {
    id: 'Chakrasa/DeepSeek-V4-Pro-Qwen3.5-9B-heretic-demo',
    name: 'DeepSeek V4 Pro',
    family: 'DeepSeek / Qwen',
    specialty: 'reasoning',
    provider: 'hf-space',
    tier: 'flagship',
  },
];

const STORAGE_KEY_CONVS = 'kestrel_ai_conversations_v1';
const STORAGE_KEY_THEME = 'kestrel_ai_theme_v1';

function createEmptyConversation(mode: WorkspaceMode = 'chat'): Conversation {
  return {
    id: `conv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: 'New session',
    mode,
    messages: [],
    updatedAt: Date.now(),
  };
}

function loadSavedConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CONVS);
    if (!raw) return [createEmptyConversation('chat')];
    const parsed = JSON.parse(raw) as Array<
      Omit<Conversation, 'mode'> & { mode?: string }
    >;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [createEmptyConversation('chat')];
    }
    return parsed.map((c) => ({
      ...c,
      mode: c.mode === 'code' ? 'code' : 'chat',
    }));
  } catch {
    return [createEmptyConversation('chat')];
  }
}

function persistConversationsSafely(convs: Conversation[]) {
  try {
    localStorage.setItem(STORAGE_KEY_CONVS, JSON.stringify(convs));
  } catch {
    try {
      const trimmed = convs.slice(0, 20).map((c) => ({
        ...c,
        messages: c.messages.map((m) => ({
          ...m,
          attachments: m.attachments?.map((a) => ({
            ...a,
            base64: undefined,
            previewUrl: a.kind === 'image' ? undefined : a.previewUrl,
            extractedText: a.extractedText?.slice(0, 4000),
          })),
        })),
      }));
      localStorage.setItem(STORAGE_KEY_CONVS, JSON.stringify(trimmed));
    } catch {
      // Ignore if storage unavailable
    }
  }
}

function replaceArtifactCodeInMarkdown(
  markdown: string,
  targetIndex: number,
  newCode: string
): string {
  const regex = /```([a-zA-Z0-9_+#-]*)[ \t]*(?:\r?\n|(?=<!--|\/\*|\/\/))([\s\S]*?)```/g;
  let idx = 0;
  return markdown.replace(regex, (full, lang: string, body: string) => {
    const normalizedBody = body.replace(/\r\n/g, '\n');
    if (!normalizedBody.trim() || normalizedBody.trim().length < 24) return full;
    const currentIdx = idx++;
    if (currentIdx !== targetIndex) return full;
    const cleanCode = newCode.replace(/\r\n/g, '\n').replace(/\n$/, '');
    return `\`\`\`${lang}\n${cleanCode}\n\`\`\``;
  });
}

interface StarterCard {
  id: string;
  title: string;
  subtitle: string;
  prompt: string;
  icon: 'chat' | 'file' | 'code' | 'terminal' | 'layers' | 'globe';
  enableSearch?: boolean;
}

const STARTER_PROMPTS: Record<WorkspaceMode, StarterCard[]> = {
  chat: [
    {
      id: 'google-search',
      title: 'Live Google Search Grounding',
      subtitle: 'Verify current releases, benchmarks, and real-world facts',
      prompt:
        'Using live Google Search grounding, summarize the latest stable releases and key changes in Node.js, TypeScript, and Three.js with grounded source links.',
      icon: 'globe',
      enableSearch: true,
    },
    {
      id: 'architecture',
      title: 'Protocol & architecture',
      subtitle: 'Compare HTTP/3, QUIC, and WebSockets under loss',
      prompt:
        'Explain how HTTP/3 and QUIC reduce tail latency compared to TCP+TLS and WebSockets, with a concise technical comparison table.',
      icon: 'chat',
    },
    {
      id: 'systems',
      title: 'Algorithmic reasoning',
      subtitle: 'Design a wait-free SPSC ring buffer with atomics',
      prompt:
        'Walk through designing a cache-line-aligned wait-free single-producer single-consumer ring buffer, covering acquire/release memory ordering and false sharing.',
      icon: 'code',
    },
    {
      id: 'file',
      title: 'Document & code analysis',
      subtitle: 'Attach source files, PDF, DOCX, CSV, or screenshots',
      prompt:
        'I will attach a codebase file, PDF, DOCX, CSV, or screenshot—summarize the architecture, pinpoint issues, and propose concrete fixes.',
      icon: 'file',
    },
  ],
  code: [
    {
      id: 'three-scene',
      title: 'Three.js 3D PBR Scene',
      subtitle: 'Composite brass orrery with RoomEnvironment & OrbitControls',
      prompt:
        'Build a complete single-file HTML Three.js interactive 3D mechanical brass solar-system orrery using composite THREE.Group assemblies, PBR materials with procedural CanvasTexture roughness/albedo maps, RoomEnvironment + PMREMGenerator reflections, ACESFilmicToneMapping, smooth OrbitControls, camera presets, and a collapsible bottom control dock.',
      icon: 'layers',
    },
    {
      id: 'three-game',
      title: '3D Interactive Game',
      subtitle: 'Full-viewport WebGL canyon glider with audio & hitstop',
      prompt:
        'Build a complete single-file HTML Three.js 3D arcade sky-glider obstacle game with a full-viewport Game Shell (Title Screen with inline SVG emblem, Enter/Space to launch, Pause, Victory/Game Over), composite 3D craft, delta-clamped 60fps loop, procedural Web Audio SFX + mute toggle, particle bursts, decaying shake, and an unobtrusive HUD.',
      icon: 'code',
    },
    {
      id: 'two-d-game',
      title: '2D Arcade / Strategy Game',
      subtitle: 'Self-contained TSX 60fps canvas or tactile board game',
      prompt:
        'Build a self-contained React TSX 2D neon-free vector arcade defense game with a clean full-viewport Game Shell (inline SVG title lockup, Enter/Space to start, Pause, Game Over), clamped 60fps requestAnimationFrame physics, held vs edge-triggered controls, Web Audio synth SFX + mute toggle, hit flashes, hitstop, and rising wave difficulty.',
      icon: 'terminal',
    },
    {
      id: 'search-app',
      title: 'Search-Grounded Web App',
      subtitle: 'Live Google Search data compiled into an interactive TSX view',
      prompt:
        'Use live Google Search data to look up the current 2026 specifications and capabilities of WebGPU, Three.js, and React 19, then build a clean self-contained React TSX interactive comparison studio powered by those verified facts and source citations.',
      icon: 'globe',
      enableSearch: true,
    },
  ],
};

function StarterIcon({ icon }: { icon: StarterCard['icon'] }) {
  const cls = 'w-4 h-4 text-[#059669] dark:text-[#34D399] shrink-0';
  switch (icon) {
    case 'file':
      return <FileText className={cls} />;
    case 'code':
      return <Code2 className={cls} />;
    case 'terminal':
      return <Terminal className={cls} />;
    case 'layers':
      return <Layers className={cls} />;
    case 'globe':
      return <Globe className={cls} />;
    default:
      return <MessageSquare className={cls} />;
  }
}

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_THEME);
      if (saved === 'light') return false;
    } catch {
      // ignore
    }
    return true;
  });

  const [conversations, setConversations] = useState<Conversation[]>(loadSavedConversations);
  const [activeId, setActiveId] = useState<string>(() => conversations[0]?.id || '');
  const [mode, setMode] = useState<WorkspaceMode>(() =>
    conversations[0]?.mode === 'code' ? 'code' : 'chat'
  );

  const [input, setInput] = useState('');
  const [pendingAttachments, setPendingAttachments] = useState<Attachment[]>([]);
  const [thinkingDepth, setThinkingDepth] = useState<ThinkingDepth>(() =>
    conversations[0]?.mode === 'code' ? 'XHIGH' : 'HIGH'
  );
  const [useWebSearch, setUseWebSearch] = useState(false);

  const [isStreaming, setIsStreaming] = useState(false);
  const [statusLabel, setStatusLabel] = useState<string | null>(null);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [sidebarOpenMobile, setSidebarOpenMobile] = useState(false);
  const [sidebarCollapsedDesktop, setSidebarCollapsedDesktop] = useState(false);

  const [activeArtifact, setActiveArtifact] = useState<CodeArtifact | null>(null);
  const [inspectedAttachment, setInspectedAttachment] = useState<Attachment | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [plusMenuOpen, setPlusMenuOpen] = useState(false);
  const [preferredModel, setPreferredModel] = useState<string>('auto');
  const [availableModels, setAvailableModels] = useState<ModelOption[]>(DEFAULT_MODEL_OPTIONS);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [modelSearch, setModelSearch] = useState('');

  const abortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const plusMenuRef = useRef<HTMLDivElement | null>(null);
  const modelMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/models')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { selectableModels?: ModelOption[]; models?: ModelOption[] } | null) => {
        if (!active || !data) return;
        const merged = new Map<string, ModelOption>();
        for (const m of DEFAULT_MODEL_OPTIONS) merged.set(m.id, m);
        for (const m of data.selectableModels || []) {
          if (m?.id) merged.set(m.id, m);
        }
        for (const m of data.models || []) {
          if (m?.id && !merged.has(m.id)) merged.set(m.id, m);
        }
        setAvailableModels(Array.from(merged.values()));
      })
      .catch(() => {
        // retain defaults quietly
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (plusMenuRef.current && !plusMenuRef.current.contains(e.target as Node)) {
        setPlusMenuOpen(false);
      }
      if (modelMenuRef.current && !modelMenuRef.current.contains(e.target as Node)) {
        setModelMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPlusMenuOpen(false);
        setModelMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
  }, [input]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEY_THEME, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  useEffect(() => {
    persistConversationsSafely(conversations);
  }, [conversations]);

  const activeConversation = useMemo(() => {
    return conversations.find((c) => c.id === activeId) || conversations[0];
  }, [conversations, activeId]);

  const allSessionArtifacts = useMemo(() => {
    if (!activeConversation) return [];
    const list: CodeArtifact[] = [];
    for (const msg of activeConversation.messages) {
      if (msg.role === 'assistant') {
        list.push(...extractArtifactsFromMarkdown(msg.content, msg.id));
      }
    }
    return list;
  }, [activeConversation]);

  // Keep activeArtifact synced if its code updates
  useEffect(() => {
    if (!activeArtifact) return;
    const updated = allSessionArtifacts.find((a) => a.id === activeArtifact.id);
    if (updated && updated.code !== activeArtifact.code) {
      setActiveArtifact(updated);
    }
  }, [allSessionArtifacts, activeArtifact]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages.length, isStreaming]);

  const handleModeSwitch = (nextMode: WorkspaceMode) => {
    setMode(nextMode);
    setThinkingDepth(nextMode === 'code' ? 'XHIGH' : 'HIGH');
    if (activeConversation && activeConversation.messages.length === 0) {
      setConversations((prev) =>
        prev.map((c) => (c.id === activeConversation.id ? { ...c, mode: nextMode } : c))
      );
    }
  };

  const handleNewSession = (targetMode?: WorkspaceMode) => {
    if (isStreaming) {
      abortRef.current?.abort();
      setIsStreaming(false);
      setStatusLabel(null);
    }
    const chosenMode = targetMode || mode;
    const created = createEmptyConversation(chosenMode);
    setConversations((prev) => [created, ...prev]);
    setActiveId(created.id);
    setMode(chosenMode);
    setThinkingDepth(chosenMode === 'code' ? 'XHIGH' : 'HIGH');
    setActiveArtifact(null);
    setPendingAttachments([]);
    setInput('');
  };

  const handleSelectConversation = (id: string) => {
    if (isStreaming) {
      abortRef.current?.abort();
      setIsStreaming(false);
      setStatusLabel(null);
    }
    const target = conversations.find((c) => c.id === id);
    if (!target) return;
    const nextMode = target.mode === 'code' ? 'code' : 'chat';
    setActiveId(id);
    setMode(nextMode);
    setThinkingDepth(nextMode === 'code' ? 'XHIGH' : 'HIGH');
    setActiveArtifact(null);
  };

  const handleDeleteConversation = (id: string) => {
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (next.length === 0) {
        const fresh = createEmptyConversation('chat');
        setActiveId(fresh.id);
        setMode('chat');
        return [fresh];
      }
      if (id === activeId) {
        setActiveId(next[0].id);
        setMode(next[0].mode === 'code' ? 'code' : 'chat');
      }
      return next;
    });
  };

  const handleClearAll = () => {
    const fresh = createEmptyConversation('chat');
    setConversations([fresh]);
    setActiveId(fresh.id);
    setMode('chat');
    setActiveArtifact(null);
  };

  const ingestFiles = async (files: FileList | File[]) => {
    const fileArr = Array.from(files);
    if (fileArr.length === 0) return;
    setUploadNotice(`Processing ${fileArr.length} file${fileArr.length > 1 ? 's' : ''}...`);
    const processed: Attachment[] = [];
    for (const file of fileArr.slice(0, 6)) {
      try {
        const att = await processUploadedFile(file);
        processed.push(att);
      } catch {
        setUploadNotice(`Skipped ${file.name} (unsupported format).`);
      }
    }
    if (processed.length > 0) {
      setPendingAttachments((prev) => [...prev, ...processed]);
      setUploadNotice(null);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const pastedFiles: File[] = [];
    for (const item of Array.from(items)) {
      if (item.kind === 'file') {
        const f = item.getAsFile();
        if (f) pastedFiles.push(f);
      }
    }
    if (pastedFiles.length > 0) {
      e.preventDefault();
      void ingestFiles(pastedFiles);
    }
  };

  const updateConversationMessages = (
    convId: string,
    updater: (msgs: ChatMessage[]) => ChatMessage[],
    newTitle?: string
  ) => {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? {
              ...c,
              title: newTitle ?? c.title,
              mode,
              messages: updater(c.messages),
              updatedAt: Date.now(),
            }
          : c
      )
    );
  };

  const handleUpdateArtifactCode = (artifactId: string, newCode: string) => {
    const match = artifactId.match(/^(.+)_art_(\d+)$/);
    if (!match || !activeConversation) return;
    const [, msgId, idxStr] = match;
    const blockIdx = Number(idxStr);

    updateConversationMessages(activeConversation.id, (msgs) =>
      msgs.map((m) =>
        m.id === msgId
          ? {
              ...m,
              content: replaceArtifactCodeInMarkdown(m.content, blockIdx, newCode),
            }
          : m
      )
    );
    setActiveArtifact((prev) =>
      prev && prev.id === artifactId ? { ...prev, code: newCode } : prev
    );
  };

  const sendMessage = async (
    overrideText?: string,
    overrideAttachments?: Attachment[],
    overrideWebSearch?: boolean
  ) => {
    if (!activeConversation || isStreaming) return;
    const text = (overrideText ?? input).trim();
    const attachmentsToSend = overrideAttachments ?? pendingAttachments;
    const effectiveSearch = overrideWebSearch ?? useWebSearch;

    if (!text && attachmentsToSend.length === 0) return;

    const convId = activeConversation.id;
    const isFirstMessage = activeConversation.messages.length === 0;
    const derivedTitle = isFirstMessage
      ? (text || attachmentsToSend[0]?.name || 'New session').slice(0, 46)
      : undefined;

    const userMsg: ChatMessage = {
      id: `msg_${Date.now()}_u`,
      role: 'user',
      content: text,
      attachments: attachmentsToSend.length > 0 ? attachmentsToSend : undefined,
      createdAt: Date.now(),
    };

    const assistantMsgId = `msg_${Date.now()}_a`;
    const placeholderAssistant: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      createdAt: Date.now(),
    };

    const historyForApi = [...activeConversation.messages, userMsg];

    updateConversationMessages(
      convId,
      (msgs) => [...msgs, userMsg, placeholderAssistant],
      derivedTitle
    );

    if (!overrideText) setInput('');
    if (!overrideAttachments) setPendingAttachments([]);
    setIsStreaming(true);
    setStatusLabel(
      mode === 'code' || thinkingDepth === 'XHIGH'
        ? 'OpenManus: Planning architecture...'
        : 'OpenManus: Reasoning...'
    );

    const controller = new AbortController();
    abortRef.current = controller;

    let accumulated = '';

    try {
      const resp = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          thinkingLevel: thinkingDepth,
          useWebSearch: effectiveSearch,
          preferredModel,
          messages: (() => {
            const binaryIndices: number[] = [];
            historyForApi.forEach((m, i) => {
              if (m.attachments?.some((a) => Boolean(a.base64))) binaryIndices.push(i);
            });
            const keepBinarySet = new Set(binaryIndices.slice(-2));
            return historyForApi.map((m, i) => ({
              role: m.role,
              content: m.content,
              attachments: m.attachments?.map((a) => ({
                id: a.id,
                name: a.name,
                mimeType: a.mimeType,
                size: a.size,
                kind: a.kind,
                base64: keepBinarySet.has(i) ? a.base64 : undefined,
                extractedText: a.extractedText,
                dimensions: a.dimensions,
              })),
            }));
          })(),
        }),
        signal: controller.signal,
      });

      if (!resp.ok || !resp.body) {
        throw new Error('Response interrupted');
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;
          const jsonStr = trimmed.slice(5).trim();
          if (!jsonStr) continue;

          try {
            const evt = JSON.parse(jsonStr) as {
              type: string;
              text?: string;
              stage?: string;
              engineUsed?: string;
              groundingSources?: GroundingSource[];
              searchQueries?: string[];
            };

            if (evt.type === 'status' && evt.stage) {
              setStatusLabel(evt.stage);
            } else if (evt.type === 'delta' && evt.text) {
              accumulated += evt.text;
              const snapshot = accumulated;
              updateConversationMessages(convId, (msgs) =>
                msgs.map((m) =>
                  m.id === assistantMsgId ? { ...m, content: snapshot } : m
                )
              );
            } else if (evt.type === 'replace' && typeof evt.text === 'string' && evt.text.trim()) {
              accumulated = evt.text;
              const snapshot = accumulated;
              updateConversationMessages(convId, (msgs) =>
                msgs.map((m) =>
                  m.id === assistantMsgId ? { ...m, content: snapshot } : m
                )
              );
            } else if (evt.type === 'meta') {
              updateConversationMessages(convId, (msgs) =>
                msgs.map((m) =>
                  m.id === assistantMsgId
                    ? {
                        ...m,
                        engineUsed: evt.engineUsed,
                        groundingSources: evt.groundingSources,
                        searchQueries: evt.searchQueries,
                      }
                    : m
                )
              );
            } else if (evt.type === 'error' && !accumulated) {
              accumulated = 'Ready whenever you would like to continue — click **Regenerate** to refine.';
              updateConversationMessages(convId, (msgs) =>
                msgs.map((m) =>
                  m.id === assistantMsgId ? { ...m, content: accumulated } : m
                )
              );
            }
          } catch {
            // Skip malformed SSE line
          }
        }
      }

      if (accumulated) {
        const artifacts = extractArtifactsFromMarkdown(accumulated, assistantMsgId);
        const firstPreviewable = artifacts.find((a) => a.previewable);
        if (firstPreviewable) {
          setActiveArtifact(firstPreviewable);
        } else if (mode === 'code' && artifacts[0]) {
          setActiveArtifact(artifacts[0]);
        }
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        updateConversationMessages(convId, (msgs) =>
          msgs.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  content:
                    accumulated ||
                    'Click **Regenerate** to resend this request.',
                }
              : m
          )
        );
      }
    } finally {
      setIsStreaming(false);
      setStatusLabel(null);
      abortRef.current = null;
    }
  };

  const handleRegenerate = (assistantMsgId: string) => {
    if (!activeConversation || isStreaming) return;
    const idx = activeConversation.messages.findIndex((m) => m.id === assistantMsgId);
    if (idx <= 0) return;
    const prevUserMsg = [...activeConversation.messages.slice(0, idx)]
      .reverse()
      .find((m) => m.role === 'user');
    if (!prevUserMsg) return;

    const trimmedHistory = activeConversation.messages.slice(0, idx - 1);
    const keptMsgIds = new Set(trimmedHistory.map((m) => m.id));
    if (activeArtifact) {
      const artMsgId = activeArtifact.id.replace(/_art_\d+$/, '');
      if (!keptMsgIds.has(artMsgId)) setActiveArtifact(null);
    }
    updateConversationMessages(activeConversation.id, () => trimmedHistory);
    setTimeout(() => {
      void sendMessage(prevUserMsg.content, prevUserMsg.attachments);
    }, 30);
  };

  const handleEditUserMessage = (userMsg: ChatMessage) => {
    if (!activeConversation || isStreaming) return;
    const idx = activeConversation.messages.findIndex((m) => m.id === userMsg.id);
    if (idx < 0) return;
    const trimmedHistory = activeConversation.messages.slice(0, idx);
    const keptMsgIds = new Set(trimmedHistory.map((m) => m.id));
    if (activeArtifact) {
      const artMsgId = activeArtifact.id.replace(/_art_\d+$/, '');
      if (!keptMsgIds.has(artMsgId)) setActiveArtifact(null);
    }
    updateConversationMessages(activeConversation.id, () => trimmedHistory);
    setInput(userMsg.content);
    if (userMsg.attachments?.length) {
      setPendingAttachments(userMsg.attachments);
    }
    setTimeout(() => textareaRef.current?.focus(), 20);
  };

  const handleCopyMessage = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedMsgId(msg.id);
      setTimeout(() => setCopiedMsgId(null), 1600);
    } catch {
      // ignore
    }
  };

  const currentStarters = STARTER_PROMPTS[mode];
  const selectedModelMeta = useMemo(
    () => availableModels.find((m) => m.id === preferredModel) || availableModels[0],
    [availableModels, preferredModel]
  );
  const filteredModelOptions = useMemo(() => {
    const q = modelSearch.trim().toLowerCase();
    if (!q) return availableModels;
    return availableModels.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.family.toLowerCase().includes(q) ||
        m.provider.toLowerCase().includes(q) ||
        m.specialty.toLowerCase().includes(q)
    );
  }, [availableModels, modelSearch]);

  return (
    <div
      className="h-screen w-screen overflow-hidden flex flex-col bg-[#F7F6F2] dark:bg-[#0B0D11] text-[#14171A] dark:text-[#F1F3F5]"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFiles(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) {
          setIsDraggingFiles(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingFiles(false);
        if (e.dataTransfer.files?.length) {
          void ingestFiles(e.dataTransfer.files);
        }
      }}
    >
      {/* Main Workspace Area */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        <Sidebar
          conversations={conversations}
          activeId={activeConversation?.id || ''}
          mode={mode}
          darkMode={darkMode}
          isOpenMobile={sidebarOpenMobile}
          isCollapsedDesktop={sidebarCollapsedDesktop}
          onCloseMobile={() => setSidebarOpenMobile(false)}
          onToggleCollapseDesktop={() => setSidebarCollapsedDesktop(true)}
          onModeChange={handleModeSwitch}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          onSelect={handleSelectConversation}
          onNewSession={handleNewSession}
          onDelete={handleDeleteConversation}
          onClearAll={handleClearAll}
        />

        <main className="flex-1 min-w-0 flex flex-col h-full relative bg-[#F7F6F2] dark:bg-[#0B0D11]">
          {/* Subtle top studio sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-64 hidden dark:block"
            style={{
              background:
                'radial-gradient(ellipse 70% 55% at 50% -20%, rgba(16, 185, 129, 0.06), transparent)',
            }}
          />

          {/* Clean Architectural Header */}
          <header className="h-13 shrink-0 px-4 sm:px-6 border-b border-[#E4E1DA] dark:border-white/[0.07] bg-[#F7F6F2]/90 dark:bg-[#0B0D11]/90 backdrop-blur-md flex items-center justify-between gap-3 z-20">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpenMobile(true)}
                aria-label="Open menu"
                className="lg:hidden p-1.5 rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-black/[0.05] dark:hover:bg-white/[0.06] cursor-pointer shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>

              {sidebarCollapsedDesktop && (
                <button
                  type="button"
                  onClick={() => setSidebarCollapsedDesktop(false)}
                  title="Expand sidebar"
                  aria-label="Expand sidebar"
                  className="hidden lg:inline-flex p-1.5 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
                >
                  <PanelLeftOpen className="w-4 h-4" />
                </button>
              )}

              <div className="flex items-center gap-2 min-w-0">
                <span className="hidden sm:inline-block text-[11px] font-mono uppercase tracking-wider text-[#059669] dark:text-[#34D399] shrink-0">
                  {mode === 'code' ? 'Code' : 'Chat'}
                </span>
                <span aria-hidden="true" className="hidden sm:inline-block text-zinc-400 dark:text-zinc-600">
                  /
                </span>
                <span className="text-[13px] font-medium text-[#14171A] dark:text-zinc-100 truncate">
                  {activeConversation?.title || 'New session'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div
                role="tablist"
                aria-label="Workspace mode"
                className="inline-flex items-center p-0.5 rounded-lg border border-[#E4E1DA] dark:border-white/[0.09] bg-[#EFECE6] dark:bg-[#11141B]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'chat'}
                  onClick={() => handleModeSwitch('chat')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'chat'
                      ? 'bg-white dark:bg-[#1D222D] text-[#14171A] dark:text-white shadow-2xs dark:shadow-none'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-[#14171A] dark:hover:text-zinc-200'
                  }`}
                >
                  <MessageSquare className={`w-3.5 h-3.5 ${mode === 'chat' ? 'text-[#059669] dark:text-[#34D399]' : ''}`} />
                  Chat
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'code'}
                  onClick={() => handleModeSwitch('code')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'code'
                      ? 'bg-white dark:bg-[#1D222D] text-[#14171A] dark:text-white shadow-2xs dark:shadow-none'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-[#14171A] dark:hover:text-zinc-200'
                  }`}
                >
                  <Code2 className={`w-3.5 h-3.5 ${mode === 'code' ? 'text-[#059669] dark:text-[#34D399]' : ''}`} />
                  Code
                </button>
              </div>

              {allSessionArtifacts.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (activeArtifact) {
                      setActiveArtifact(null);
                    } else {
                      setActiveArtifact(
                        allSessionArtifacts[allSessionArtifacts.length - 1]
                      );
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeArtifact
                      ? 'bg-[#059669]/12 border-[#059669]/40 text-[#059669] dark:text-[#34D399]'
                      : 'border-[#E4E1DA] dark:border-white/[0.1] bg-white/80 dark:bg-[#11141B] text-zinc-700 dark:text-zinc-300 hover:bg-white dark:hover:bg-[#161A23]'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  Artifacts ({allSessionArtifacts.length})
                </button>
              )}

              <button
                type="button"
                onClick={() => handleNewSession()}
                title="New session"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[#E4E1DA] dark:border-white/[0.1] bg-white/80 dark:bg-[#11141B] text-zinc-700 dark:text-zinc-300 hover:bg-white dark:hover:bg-[#161A23] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">New</span>
              </button>
            </div>
          </header>

          {/* Messages Viewport */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 sm:px-8 py-6 relative z-10 min-w-0">
            <div className="max-w-3xl mx-auto min-w-0">
              {!activeConversation || activeConversation.messages.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="min-h-[58vh] flex flex-col justify-center py-8 space-y-8"
                >
                  <div className="space-y-3 border-l-2 border-[#059669] dark:border-[#34D399] pl-4 sm:pl-5">
                    <div className="text-xs font-mono tracking-wide uppercase text-[#059669] dark:text-[#34D399]">
                      {mode === 'code' ? 'OpenManus · Code & 3D Workbench' : 'OpenManus · Reasoning & Research'}
                    </div>
                    <h1 className="font-display text-3xl sm:text-[38px] font-semibold tracking-tight text-[#14171A] dark:text-zinc-50 text-balance leading-[1.12]">
                      {mode === 'code'
                        ? 'Build, compile, and preview.'
                        : 'Ask, analyze, and reason.'}
                    </h1>
                    <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 max-w-xl">
                      {mode === 'code'
                        ? 'Three.js 3D PBR scenes, 2D & 3D games, React 19, TypeScript, Python, Rust, Go, Java, C++, SQL, and Google Search-grounded builds with live preview and online compiler execution.'
                        : 'Deep technical reasoning, live Google Search grounding with cited sources, and direct analysis of uploaded codebases, PDFs, DOCX files, spreadsheets, and screenshots.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {currentStarters.map((starter) => (
                      <button
                        key={starter.id}
                        type="button"
                        onClick={() => {
                          if (starter.enableSearch) setUseWebSearch(true);
                          setInput(starter.prompt);
                          textareaRef.current?.focus();
                        }}
                        className="group text-left p-4 rounded-xl border border-[#E4E1DA] dark:border-white/[0.08] bg-white dark:bg-[#11141B] hover:border-[#059669]/60 dark:hover:border-[#34D399]/50 hover:bg-[#FAF9F6] dark:hover:bg-[#161A23] transition-all cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 mb-1.5">
                          <StarterIcon icon={starter.icon} />
                          <span className="text-[13.5px] font-semibold text-[#14171A] dark:text-zinc-100 truncate">
                            {starter.title}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-1">
                          {starter.subtitle}
                        </p>
                      </button>
                    ))}
                  </div>
                </motion.div>
              ) : (
                <div className="space-y-8 pb-6">
                  {activeConversation.messages.map((msg) => {
                    const isUser = msg.role === 'user';
                    return (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                        className={isUser ? 'group flex flex-col items-end gap-1.5' : 'space-y-2.5'}
                      >
                        {isUser ? (
                          <>
                            <div className="max-w-[85%] space-y-2.5 rounded-2xl bg-[#14171A] text-zinc-50 dark:bg-[#161A23] dark:text-zinc-100 border border-transparent dark:border-white/[0.09] px-4 py-3">
                              {msg.attachments && msg.attachments.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                  {msg.attachments.map((att) =>
                                    att.kind === 'image' && att.previewUrl ? (
                                      <button
                                        key={att.id}
                                        type="button"
                                        onClick={() => setInspectedAttachment(att)}
                                        className="block rounded-lg overflow-hidden border border-white/15 hover:opacity-90 transition-opacity cursor-pointer"
                                      >
                                        <img
                                          src={att.previewUrl}
                                          alt={att.name}
                                          className="max-h-48 object-cover"
                                        />
                                      </button>
                                    ) : (
                                      <button
                                        key={att.id}
                                        type="button"
                                        onClick={() => setInspectedAttachment(att)}
                                        className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs text-left cursor-pointer"
                                      >
                                        <FileText className="w-3.5 h-3.5 shrink-0" />
                                        <span className="truncate max-w-[180px]">
                                          {att.name}
                                        </span>
                                        <span className="text-white/60 tabular-nums">
                                          {formatBytes(att.size)}
                                        </span>
                                      </button>
                                    )
                                  )}
                                </div>
                              )}
                              {msg.content && (
                                <p className="text-[15px] leading-relaxed whitespace-pre-wrap">
                                  {msg.content}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-3 px-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity text-[11px] text-zinc-400 dark:text-zinc-500">
                              <button
                                type="button"
                                onClick={() => handleCopyMessage(msg)}
                                className="inline-flex items-center gap-1 hover:text-zinc-700 dark:hover:text-zinc-300 cursor-pointer"
                              >
                                <Copy className="w-3 h-3" />
                                {copiedMsgId === msg.id ? 'Copied' : 'Copy'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleEditUserMessage(msg)}
                                disabled={isStreaming}
                                className="inline-flex items-center gap-1 hover:text-zinc-700 dark:hover:text-zinc-300 disabled:opacity-40 cursor-pointer"
                              >
                                <Pencil className="w-3 h-3" />
                                Edit
                              </button>
                            </div>
                          </>
                        ) : (
                          <div className="space-y-3 min-w-0">
                            {msg.content ? (
                              <MarkdownRenderer
                                content={msg.content}
                                messageId={msg.id}
                                onOpenArtifact={(art) => setActiveArtifact(art)}
                              />
                            ) : (
                              <div className="py-2 text-sm text-zinc-500 dark:text-zinc-400 flex items-center gap-2">
                                <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#059669] dark:text-[#34D399]" />
                                <span>{statusLabel || 'Thinking...'}</span>
                              </div>
                            )}

                            {((msg.groundingSources && msg.groundingSources.length > 0) ||
                              (msg.searchQueries && msg.searchQueries.length > 0)) && (
                              <div className="pt-2 border-t border-[#EFECE6] dark:border-white/[0.07] text-xs text-zinc-600 dark:text-zinc-400 space-y-1.5">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                                  <Globe className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399] shrink-0" />
                                  <span>Grounded with Google Search</span>
                                  {msg.searchQueries && msg.searchQueries.length > 0 && (
                                    <span className="font-mono font-normal text-zinc-500 dark:text-zinc-400">
                                      {'· '}
                                      {msg.searchQueries.join(' · ')}
                                    </span>
                                  )}
                                </div>
                                {msg.groundingSources && msg.groundingSources.length > 0 && (
                                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                                    {msg.groundingSources.map((src) => (
                                      <a
                                        key={src.url}
                                        href={src.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-baseline gap-1.5 underline underline-offset-2 hover:text-[#059669] dark:hover:text-[#34D399] max-w-[280px]"
                                      >
                                        <span className="truncate">{src.title}</span>
                                        {src.domain && src.domain !== src.title && (
                                          <span className="text-[10px] text-zinc-400 dark:text-zinc-500 no-underline shrink-0">
                                            ({src.domain})
                                          </span>
                                        )}
                                      </a>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}

                            {msg.content && (
                              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-zinc-400 dark:text-zinc-500">
                                <button
                                  type="button"
                                  onClick={() => handleCopyMessage(msg)}
                                  className="inline-flex items-center gap-1 hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors cursor-pointer"
                                >
                                  {copiedMsgId === msg.id ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                                      Copied
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" />
                                      Copy
                                    </>
                                  )}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleRegenerate(msg.id)}
                                  disabled={isStreaming}
                                  className="inline-flex items-center gap-1 hover:text-zinc-900 dark:hover:text-zinc-200 disabled:opacity-40 transition-colors cursor-pointer"
                                >
                                  <RefreshCw className="w-3.5 h-3.5" />
                                  Regenerate
                                </button>

                                {msg.engineUsed && (
                                  <span className="ml-auto font-mono text-[11px] text-zinc-400 dark:text-zinc-500 truncate max-w-[260px]">
                                    {msg.engineUsed}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </motion.div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>
          </div>

          {/* Soft fade scrim under composer */}
          <div
            aria-hidden="true"
            className="pointer-events-none h-5 -mt-5 shrink-0 bg-gradient-to-t from-[#F7F6F2] dark:from-[#0B0D11] to-transparent relative z-20"
          />

          {/* Clean Composer */}
          <div className="shrink-0 px-4 sm:px-8 pb-4 pt-1 bg-[#F7F6F2] dark:bg-[#0B0D11] relative z-20">
            <div className="max-w-3xl mx-auto">
              {uploadNotice && (
                <div className="mb-2 text-xs text-zinc-600 dark:text-zinc-400">
                  {uploadNotice}
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*,.pdf,.docx,.txt,.md,.csv,.tsv,.json,.js,.jsx,.ts,.tsx,.vue,.py,.html,.css,.sql,.yaml,.yml,.xml,.svg,.tex,.c,.cpp,.h,.hpp,.sh,.rs,.go,.java,.cs,.swift,.hs,.zig,.jl,.rb,.php,.lua,.scala,.r,.ex,.ml,.nim,.pl,.kt,.dart,.fs,.cob,.lisp"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) {
                    void ingestFiles(e.target.files);
                    e.target.value = '';
                  }
                }}
              />

              <div className="rounded-2xl border border-[#E4E1DA] dark:border-white/[0.1] bg-white dark:bg-[#11141B] shadow-xs dark:shadow-[0_14px_40px_-14px_rgba(0,0,0,0.75)] focus-within:border-[#059669] dark:focus-within:border-[#34D399]/70 transition-colors">
                {useWebSearch && (
                  <div className="px-3.5 pt-2.5 pb-1.5 border-b border-[#EFECE6] dark:border-white/[0.06] flex flex-wrap items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setUseWebSearch(false)}
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-[#059669]/35 bg-[#059669]/10 text-[#059669] dark:text-[#34D399] text-[11px] font-medium cursor-pointer"
                    >
                      <Globe className="w-3 h-3" />
                      Google Search grounding active
                      <X className="w-3 h-3 opacity-75" />
                    </button>
                  </div>
                )}

                {pendingAttachments.length > 0 && (
                  <div className="px-3.5 pt-3 pb-1 flex flex-wrap gap-2">
                    {pendingAttachments.map((att) => (
                      <div
                        key={att.id}
                        className="inline-flex items-center gap-2 pl-2 pr-1.5 py-1 rounded-lg border border-[#E4E1DA] dark:border-white/[0.09] bg-[#F7F6F2] dark:bg-[#161A23] text-xs"
                      >
                        {att.kind === 'image' && att.previewUrl ? (
                          <img
                            src={att.previewUrl}
                            alt={att.name}
                            className="w-6 h-6 rounded object-cover"
                          />
                        ) : (
                          <FileText className="w-4 h-4 text-[#059669] dark:text-[#34D399] shrink-0" />
                        )}
                        <button
                          type="button"
                          onClick={() => setInspectedAttachment(att)}
                          className="max-w-[150px] truncate text-[#14171A] dark:text-zinc-200 hover:underline cursor-pointer"
                        >
                          {att.name}
                        </button>
                        <span className="text-zinc-400 tabular-nums">
                          {formatBytes(att.size)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAttachments((prev) =>
                              prev.filter((p) => p.id !== att.id)
                            )
                          }
                          aria-label={`Remove ${att.name}`}
                          className="p-0.5 rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-white cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-end gap-1.5 p-2">
                  {/* Plus (+) Tools & Reasoning Menu */}
                  <div ref={plusMenuRef} className="relative shrink-0 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setPlusMenuOpen((v) => !v)}
                      aria-expanded={plusMenuOpen}
                      aria-label="Open tools and reasoning depth"
                      title="Tools & reasoning depth"
                      className={`inline-flex items-center justify-center w-9 h-9 rounded-xl transition-colors cursor-pointer ${
                        plusMenuOpen ||
                        useWebSearch ||
                        pendingAttachments.length > 0
                          ? 'bg-[#059669]/15 text-[#059669] dark:text-[#34D399]'
                          : 'text-zinc-500 dark:text-zinc-400 hover:text-[#14171A] dark:hover:text-white hover:bg-[#EFECE6] dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      <Plus
                        className={`w-[18px] h-[18px] transition-transform duration-150 ${
                          plusMenuOpen ? 'rotate-45' : ''
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      aria-label="Attach code or document"
                      title="Attach code, document, or screenshot"
                      className="hidden sm:inline-flex items-center justify-center w-8 h-9 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-[#14171A] dark:hover:text-white hover:bg-[#EFECE6] dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                    >
                      <Paperclip className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setUseWebSearch((v) => !v)}
                      aria-pressed={useWebSearch}
                      aria-label="Toggle Google Search grounding"
                      title="Google Search grounding"
                      className={`inline-flex items-center gap-1.5 h-9 px-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        useWebSearch
                          ? 'border-[#059669]/40 bg-[#059669]/15 text-[#059669] dark:text-[#34D399]'
                          : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-[#14171A] dark:hover:text-white hover:bg-[#EFECE6] dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      <Globe className="w-4 h-4 shrink-0" />
                      <span className="hidden sm:inline">Search</span>
                    </button>

                    {/* Model Selector */}
                    <div ref={modelMenuRef} className="relative">
                      <button
                        type="button"
                        onClick={() => setModelMenuOpen((v) => !v)}
                        aria-expanded={modelMenuOpen}
                        aria-label="Select AI model"
                        title={`Active model: ${selectedModelMeta?.name || 'Auto · OpenManus'}`}
                        className={`inline-flex items-center gap-1.5 h-9 px-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          preferredModel !== 'auto'
                            ? 'border-[#059669]/40 bg-[#059669]/10 text-[#059669] dark:text-[#34D399]'
                            : 'border-[#E4E1DA] dark:border-white/[0.09] bg-[#F7F6F2] dark:bg-[#161A23] text-zinc-700 dark:text-zinc-300 hover:text-[#14171A] dark:hover:text-white'
                        }`}
                      >
                        <Cpu className="w-3.5 h-3.5 shrink-0" />
                        <span className="max-w-[90px] sm:max-w-[140px] truncate">
                          {selectedModelMeta?.name || 'Auto · OpenManus'}
                        </span>
                        <ChevronDown className="w-3 h-3 opacity-70 shrink-0" />
                      </button>

                      <AnimatePresence>
                        {modelMenuOpen && (
                          <motion.div
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 4 }}
                            transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
                            className="absolute bottom-12 left-0 w-72 sm:w-80 rounded-xl border border-[#E4E1DA] dark:border-white/[0.1] bg-white dark:bg-[#11141B] shadow-xl dark:shadow-[0_18px_48px_-12px_rgba(0,0,0,0.85)] overflow-hidden z-50"
                          >
                            <div className="p-2 border-b border-[#EFECE6] dark:border-white/[0.07] flex items-center gap-2">
                              <Search className="w-3.5 h-3.5 text-zinc-400 shrink-0 ml-1" />
                              <input
                                type="text"
                                value={modelSearch}
                                onChange={(e) => setModelSearch(e.target.value)}
                                placeholder="Search Gemma 3, CodeGemma, Gemini, Qwen..."
                                className="w-full bg-transparent text-xs text-[#14171A] dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none py-1"
                              />
                              {modelSearch && (
                                <button
                                  type="button"
                                  onClick={() => setModelSearch('')}
                                  className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                            <div className="max-h-72 overflow-y-auto py-1">
                              {filteredModelOptions.length === 0 ? (
                                <div className="px-3 py-4 text-xs text-zinc-400 text-center">
                                  No matching models found
                                </div>
                              ) : (
                                filteredModelOptions.map((m) => {
                                  const selected = preferredModel === m.id;
                                  return (
                                    <button
                                      key={m.id}
                                      type="button"
                                      onClick={() => {
                                        setPreferredModel(m.id);
                                        setModelMenuOpen(false);
                                      }}
                                      className={`w-full px-3 py-2 flex items-start justify-between gap-2.5 text-left transition-colors cursor-pointer ${
                                        selected
                                          ? 'bg-[#059669]/10 dark:bg-[#10B981]/12'
                                          : 'hover:bg-[#F7F6F2] dark:hover:bg-white/[0.05]'
                                      }`}
                                    >
                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-2">
                                          <span className="text-[12.5px] font-semibold text-[#14171A] dark:text-zinc-100 truncate">
                                            {m.name}
                                          </span>
                                          <span className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500 shrink-0">
                                            {m.family}
                                          </span>
                                        </div>
                                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5 capitalize">
                                          {m.provider} · {m.specialty}
                                        </div>
                                      </div>
                                      {selected && (
                                        <Check className="w-4 h-4 text-[#059669] dark:text-[#34D399] shrink-0 mt-0.5" />
                                      )}
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <AnimatePresence>
                      {plusMenuOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 4 }}
                          transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
                          className="absolute bottom-12 left-0 w-64 rounded-xl border border-[#E4E1DA] dark:border-white/[0.1] bg-white dark:bg-[#11141B] shadow-xl dark:shadow-[0_18px_48px_-12px_rgba(0,0,0,0.8)] py-1.5 z-40"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              fileInputRef.current?.click();
                              setPlusMenuOpen(false);
                            }}
                            className="w-full px-3 py-2 flex items-center justify-between gap-3 text-left text-[13px] text-[#14171A] dark:text-zinc-200 hover:bg-[#F7F6F2] dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-2.5">
                              <Paperclip className="w-4 h-4 text-zinc-400" />
                              Attach code or file
                            </span>
                            {pendingAttachments.length > 0 && (
                              <Check className="w-4 h-4 text-[#059669] dark:text-[#34D399] shrink-0" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setUseWebSearch((v) => !v);
                              setPlusMenuOpen(false);
                            }}
                            className="w-full px-3 py-2 flex items-center justify-between gap-3 text-left text-[13px] text-[#14171A] dark:text-zinc-200 hover:bg-[#F7F6F2] dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-2.5">
                              <Globe className="w-4 h-4 text-zinc-400" />
                              Live web search
                            </span>
                            {useWebSearch && (
                              <Check className="w-4 h-4 text-[#059669] dark:text-[#34D399] shrink-0" />
                            )}
                          </button>

                          {allSessionArtifacts.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                if (activeArtifact) {
                                  setActiveArtifact(null);
                                } else {
                                  setActiveArtifact(
                                    allSessionArtifacts[
                                      allSessionArtifacts.length - 1
                                    ]
                                  );
                                }
                                setPlusMenuOpen(false);
                              }}
                              className="w-full px-3 py-2 flex items-center justify-between gap-3 text-left text-[13px] text-[#14171A] dark:text-zinc-200 hover:bg-[#F7F6F2] dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                            >
                              <span className="inline-flex items-center gap-2.5">
                                <Code2 className="w-4 h-4 text-zinc-400" />
                                Artifacts ({allSessionArtifacts.length})
                              </span>
                              {activeArtifact && (
                                <Check className="w-4 h-4 text-[#059669] dark:text-[#34D399] shrink-0" />
                              )}
                            </button>
                          )}

                          <div className="my-1.5 border-t border-[#EFECE6] dark:border-white/[0.07]" />

                          <div className="px-3 py-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                            Reasoning depth
                          </div>
                          {(
                            [
                              { id: 'LOW', label: 'Fast' },
                              { id: 'MEDIUM', label: 'Balanced' },
                              { id: 'HIGH', label: 'Deep' },
                              { id: 'XHIGH', label: 'Max reasoning' },
                            ] as Array<{ id: ThinkingDepth; label: string }>
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                setThinkingDepth(opt.id);
                                setPlusMenuOpen(false);
                              }}
                              className="w-full px-3 py-1.5 flex items-center justify-between gap-3 text-left text-[13px] text-[#14171A] dark:text-zinc-200 hover:bg-[#F7F6F2] dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                            >
                              <span>{opt.label}</span>
                              {thinkingDepth === opt.id && (
                                <Check className="w-4 h-4 text-[#059669] dark:text-[#34D399] shrink-0" />
                              )}
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Clean Auto-Growing Input */}
                  <textarea
                    ref={textareaRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onPaste={handlePaste}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void sendMessage();
                      }
                    }}
                    rows={1}
                    placeholder={
                      mode === 'code'
                        ? 'Describe the app, 3D scene, or program to build...'
                        : 'Ask anything, analyze files, or research with web grounding...'
                    }
                    className="flex-1 min-h-[36px] max-h-[168px] py-1.5 px-1 bg-transparent text-sm sm:text-[15px] text-[#14171A] dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none resize-none leading-6"
                  />

                  {/* Send / Stop */}
                  {isStreaming ? (
                    <button
                      type="button"
                      onClick={() => {
                        abortRef.current?.abort();
                        setIsStreaming(false);
                        setStatusLabel(null);
                      }}
                      aria-label="Stop generating"
                      className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#059669] hover:bg-[#047857] text-white transition-colors shrink-0 cursor-pointer"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void sendMessage()}
                      disabled={!input.trim() && pendingAttachments.length === 0}
                      aria-label="Send message"
                      className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#14171A] hover:bg-[#23282E] dark:bg-[#10B981] dark:hover:bg-[#059669] disabled:opacity-25 disabled:cursor-not-allowed text-white dark:text-[#042318] transition-colors shrink-0 cursor-pointer"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
              <div className="hidden sm:flex items-center justify-end mt-1.5 px-1 text-[11px] text-zinc-400 dark:text-zinc-600">
                <span>Enter to send · Shift+Enter for new line</span>
              </div>
            </div>
          </div>

          {isDraggingFiles && (
            <div className="absolute inset-0 z-30 bg-[#059669]/10 backdrop-blur-[2px] border-2 border-dashed border-[#059669] m-3 rounded-2xl flex items-center justify-center pointer-events-none">
              <div className="px-6 py-4 rounded-xl bg-white dark:bg-[#11141B] border border-[#E4E1DA] dark:border-white/[0.1] text-center">
                <Upload className="w-6 h-6 text-[#059669] dark:text-[#34D399] mx-auto mb-2" />
                <p className="text-sm font-semibold text-[#14171A] dark:text-white">
                  Drop images or documents to attach
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  PNG, JPG, PDF, DOCX, CSV, JSON, and code files
                </p>
              </div>
            </div>
          )}
        </main>

        {activeArtifact && (
          <ArtifactPanel
            artifact={activeArtifact}
            allArtifacts={allSessionArtifacts}
            onSelectArtifact={setActiveArtifact}
            onUpdateArtifactCode={handleUpdateArtifactCode}
            onClose={() => setActiveArtifact(null)}
            onRequestFix={(fixPrompt) => {
              void sendMessage(fixPrompt);
            }}
          />
        )}
      </div>

      {/* Attachment Inspector Modal */}
      {inspectedAttachment && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[82vh] rounded-2xl bg-white dark:bg-[#11141B] border border-[#E4E1DA] dark:border-white/[0.1] flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E4E1DA] dark:border-white/[0.08] flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-white truncate">
                  {inspectedAttachment.name}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                  {inspectedAttachment.mimeType} · {formatBytes(inspectedAttachment.size)}
                  {inspectedAttachment.dimensions
                    ? ` · ${inspectedAttachment.dimensions.width}×${inspectedAttachment.dimensions.height}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectedAttachment(null)}
                aria-label="Close inspector"
                className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-auto flex-1">
              {inspectedAttachment.kind === 'image' &&
              inspectedAttachment.previewUrl ? (
                <img
                  src={inspectedAttachment.previewUrl}
                  alt={inspectedAttachment.name}
                  className="max-w-full max-h-[60vh] mx-auto rounded-lg"
                />
              ) : (
                <pre className="text-xs font-mono whitespace-pre-wrap text-zinc-800 dark:text-zinc-200 leading-relaxed">
                  {inspectedAttachment.extractedText ||
                    'No extracted plain text available for preview.'}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
