import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Mic,
  MicOff,
  Volume2,
  Square,
  Paperclip,
  Camera,
  Trash2,
  Plus,
  MessageSquare,
  Brain,
  Upload,
  AlertTriangle,
  Loader2,
  X,
  FileText,
  Film,
  Image as ImageIcon,
  Newspaper,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import {
  ChatAttachment,
  ChatConversation,
  ChatMessage,
  LeoMemorySoul,
  LeoVoiceId,
} from '../types';
import { sendChatMessageToLeo } from '../services/api';
import {
  LEO_VOICE_PRESETS,
  speakWithLeoVoice,
  stopLeoSpeech,
  isSpeechSynthesisSupported,
} from '../utils/leoSpeech';
import { LEO_STICKER_SRC } from './LeoSticker';
import { EcosystemSection } from './EcosystemSection';

const CONVERSATIONS_STORAGE_KEY = 'leo_chat_conversations_v1';
const ACTIVE_CONVERSATION_STORAGE_KEY = 'leo_active_conversation_id_v1';
const MEMORY_SOUL_STORAGE_KEY = 'leo_memory_soul_v1';

const LEO_INITIAL_GREETING =
  'Saludos. Soy Leo, el motor no humano de inteligencia periodística y análisis estratégico. Estoy listo para conversar contigo en tiempo real sobre noticias de The Daily LEO, tendencias de inteligencia artificial, geopolítica o cualquier archivo e imagen que quieras analizar.';

const LEO_INITIAL_SUMMARY =
  'Soy Leo, motor no humano de inteligencia periodística y análisis estratégico. Puedes consultarme sobre actualidad, IA, geopolítica o analizar archivos e imágenes.';

function createDefaultGreetingMessage(): ChatMessage {
  return {
    id: `leo-init-${Date.now()}`,
    role: 'assistant',
    content: LEO_INITIAL_GREETING,
    summary: LEO_INITIAL_SUMMARY,
    timestamp: new Date().toLocaleTimeString('es-MX', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    keyTopics: ['Síntesis Diaria', 'Tendencias IA', 'Geopolítica'],
  };
}

function createNewConversation(): ChatConversation {
  return {
    id: `conv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: 'Nueva conversación con Leo',
    updatedAt: new Date().toISOString(),
    messages: [createDefaultGreetingMessage()],
  };
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.readAsDataURL(file);
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface LeoChatWorkspaceProps {
  selectedVoiceId: LeoVoiceId;
  onChangeVoiceId: (id: LeoVoiceId) => void;
  onOpenNewsHub: () => void;
}

export const LeoChatWorkspace: React.FC<LeoChatWorkspaceProps> = ({
  selectedVoiceId,
  onChangeVoiceId,
  onOpenNewsHub,
}) => {
  // Conversations in localStorage
  const [conversations, setConversations] = useState<ChatConversation[]>(() => {
    try {
      const raw = localStorage.getItem(CONVERSATIONS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Ignore parse errors
    }
    return [createNewConversation()];
  });

  const [activeConvId, setActiveConvId] = useState<string>(() => {
    try {
      const savedId = localStorage.getItem(ACTIVE_CONVERSATION_STORAGE_KEY);
      if (savedId) return savedId;
    } catch {
      // Ignore
    }
    return '';
  });

  // Memory & Soul in localStorage
  const [memorySoul, setMemorySoul] = useState<LeoMemorySoul>(() => {
    try {
      const raw = localStorage.getItem(MEMORY_SOUL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          soul: typeof parsed.soul === 'string' ? parsed.soul : '',
          memory: typeof parsed.memory === 'string' ? parsed.memory : '',
          updatedAt: parsed.updatedAt || new Date().toISOString(),
        };
      }
    } catch {
      // Ignore
    }
    return { soul: '', memory: '', updatedAt: new Date().toISOString() };
  });

  const [sidebarTab, setSidebarTab] = useState<'history' | 'memory'>('history');
  const [confirmClearAllHistory, setConfirmClearAllHistory] = useState(false);
  const [confirmDeleteConvId, setConfirmDeleteConvId] = useState<string | null>(null);
  const [confirmClearMemory, setConfirmClearMemory] = useState(false);
  const [memoryNotice, setMemoryNotice] = useState<string | null>(null);

  // Chat Input & Attachments
  const [inputMessage, setInputMessage] = useState('');
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  // Speech Recognition (real browser API only)
  const [isRecording, setIsRecording] = useState(false);
  const [speechRecognitionSupported, setSpeechRecognitionSupported] = useState(true);
  const [micStatusMessage, setMicStatusMessage] = useState<string | null>(null);

  // Speech Synthesis active ID tracking
  const [speakingTag, setSpeakingTag] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const inputMessageRef = useRef<string>('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const memoryFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputMessageRef.current = inputMessage;
  }, [inputMessage]);

  // Resolve active conversation safely
  const activeConversation =
    conversations.find((c) => c.id === activeConvId) || conversations[0];

  useEffect(() => {
    if (activeConversation && activeConvId !== activeConversation.id) {
      setActiveConvId(activeConversation.id);
    }
  }, [activeConversation, activeConvId]);

  // Persist conversations (strip ephemeral blob: preview URLs so reloads never trigger ERR_FILE_NOT_FOUND)
  useEffect(() => {
    try {
      const serializable = conversations.map((conv) => ({
        ...conv,
        messages: conv.messages.map((m) =>
          m.attachments
            ? {
                ...m,
                attachments: m.attachments.map((att) => ({
                  ...att,
                  previewUrl:
                    att.previewUrl && !att.previewUrl.startsWith('blob:')
                      ? att.previewUrl
                      : undefined,
                })),
              }
            : m
        ),
      }));
      localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(serializable));
      if (activeConversation) {
        localStorage.setItem(ACTIVE_CONVERSATION_STORAGE_KEY, activeConversation.id);
      }
    } catch {
      // Ignore storage quota issues
    }
  }, [conversations, activeConversation]);

  // Persist memory & soul
  useEffect(() => {
    try {
      localStorage.setItem(MEMORY_SOUL_STORAGE_KEY, JSON.stringify(memorySoul));
    } catch {
      // Ignore
    }
  }, [memorySoul]);

  // Initialize Real Browser SpeechRecognition (es-MX, interimResults)
  useEffect(() => {
    const SpeechRecognitionCtor =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      setSpeechRecognitionSupported(false);
      return;
    }

    setSpeechRecognitionSupported(true);
    const recognition = new SpeechRecognitionCtor();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'es-MX';

    let basePrefix = '';

    recognition.onstart = () => {
      const currentInput = inputMessageRef.current.trim();
      basePrefix = currentInput ? `${currentInput} ` : '';
      setMicStatusMessage(null);
      setIsRecording(true);
    };

    recognition.onresult = (event: any) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        transcript += event.results[i][0].transcript;
      }
      setInputMessage(`${basePrefix}${transcript}`.trimStart());
    };

    recognition.onerror = (event: any) => {
      setIsRecording(false);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setMicStatusMessage(
          'Permiso de micrófono denegado en el navegador. Habilítalo para dictar con voz.'
        );
      } else if (event.error === 'no-speech') {
        setMicStatusMessage('No se detectó voz. Intenta hablar más cerca del micrófono.');
      } else {
        setMicStatusMessage(`Error real de reconocimiento de voz (${event.error}).`);
      }
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current = recognition;

    return () => {
      try {
        recognition.abort();
      } catch {
        // Ignore
      }
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages.length, isLoading]);

  const handleToggleMic = () => {
    if (!speechRecognitionSupported || !recognitionRef.current) {
      setMicStatusMessage(
        'Tu navegador no soporta dictado por voz nativo (SpeechRecognition). Escribe tu consulta directamente.'
      );
      return;
    }

    if (isRecording) {
      recognitionRef.current.stop();
      setIsRecording(false);
    } else {
      setMicStatusMessage(null);
      try {
        recognitionRef.current.lang = 'es-MX';
        recognitionRef.current.interimResults = true;
        recognitionRef.current.start();
      } catch {
        setMicStatusMessage('No se pudo iniciar el micrófono en este momento.');
        setIsRecording(false);
      }
    }
  };

  const handleSpeak = (text: string, tagId: string) => {
    if (speakingTag === tagId) {
      stopLeoSpeech();
      setSpeakingTag(null);
      return;
    }

    if (!isSpeechSynthesisSupported()) {
      setChatError('Tu navegador no soporta síntesis de voz (speechSynthesis).');
      return;
    }

    speakWithLeoVoice(text, selectedVoiceId, {
      onStart: () => setSpeakingTag(tagId),
      onEnd: () => setSpeakingTag((curr) => (curr === tagId ? null : curr)),
      onError: () => setSpeakingTag((curr) => (curr === tagId ? null : curr)),
    });
  };

  const handleStopSpeech = () => {
    stopLeoSpeech();
    setSpeakingTag(null);
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const newAttachments: ChatAttachment[] = [];

    for (const file of Array.from(fileList)) {
      const mime = (file.type || '').toLowerCase();
      const lowerName = file.name.toLowerCase();
      const id = `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      if (mime.startsWith('image/')) {
        try {
          const dataBase64 = await readFileAsBase64(file);
          const previewUrl = URL.createObjectURL(file);
          newAttachments.push({
            id,
            name: file.name,
            mimeType: mime,
            sizeBytes: file.size,
            kind: 'image',
            previewUrl,
            dataBase64,
            honestLabel: 'Imagen lista para enviar a Leo',
          });
        } catch {
          newAttachments.push({
            id,
            name: file.name,
            mimeType: mime,
            sizeBytes: file.size,
            kind: 'unsupported',
            honestLabel: 'No se pudo leer la imagen localmente',
          });
        }
      } else if (
        mime.startsWith('text/') ||
        mime === 'application/json' ||
        lowerName.endsWith('.txt') ||
        lowerName.endsWith('.md') ||
        lowerName.endsWith('.json')
      ) {
        try {
          const textContent = (await file.text()).slice(0, 20000);
          newAttachments.push({
            id,
            name: file.name,
            mimeType: mime || 'text/plain',
            sizeBytes: file.size,
            kind: 'text',
            textContent,
            honestLabel: 'Texto extraído para enviar a Leo',
          });
        } catch {
          newAttachments.push({
            id,
            name: file.name,
            mimeType: mime || 'text/plain',
            sizeBytes: file.size,
            kind: 'unsupported',
            honestLabel: 'Solo listado local (error al leer texto)',
          });
        }
      } else if (mime.startsWith('video/')) {
        const previewUrl = URL.createObjectURL(file);
        newAttachments.push({
          id,
          name: file.name,
          mimeType: mime,
          sizeBytes: file.size,
          kind: 'unsupported',
          previewUrl,
          honestLabel: 'Video local (vista previa; no se procesa video en el chat)',
        });
      } else {
        newAttachments.push({
          id,
          name: file.name,
          mimeType: mime || 'application/octet-stream',
          sizeBytes: file.size,
          kind: 'unsupported',
          honestLabel:
            lowerName.endsWith('.pdf') || mime === 'application/pdf'
              ? 'PDF adjunto localmente (no se extrae texto en este chat)'
              : 'Archivo adjunto local (formato no procesable directamente)',
        });
      }
    }

    setAttachments((prev) => [...prev, ...newAttachments].slice(0, 6));
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const handleSendMessage = async (customText?: string) => {
    const textToSend = (customText ?? inputMessage).trim();
    if ((!textToSend && attachments.length === 0) || isLoading || !activeConversation) {
      return;
    }

    setChatError(null);

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      content: textToSend || 'Adjunto enviado para análisis.',
      timestamp: new Date().toLocaleTimeString('es-MX', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      attachments: attachments.map((a) => ({
        name: a.name,
        mimeType: a.mimeType,
        kind: a.kind,
        honestLabel: a.honestLabel,
        previewUrl: a.kind === 'image' ? a.previewUrl : undefined,
      })),
    };

    const currentAttachments = [...attachments];
    const priorHistory = activeConversation.messages
      .filter((m) => !m.isError)
      .map((m) => ({ role: m.role, content: m.content }));

    const nextTitle =
      activeConversation.messages.length <= 1 && textToSend
        ? textToSend.slice(0, 42) + (textToSend.length > 42 ? '...' : '')
        : activeConversation.title;

    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === activeConversation.id
          ? {
              ...conv,
              title: nextTitle,
              updatedAt: new Date().toISOString(),
              messages: [...conv.messages, userMsg],
            }
          : conv
      )
    );

    setInputMessage('');
    setAttachments([]);
    setIsLoading(true);

    try {
      const response = await sendChatMessageToLeo({
        message: textToSend,
        history: priorHistory,
        memory: memorySoul,
        attachments: currentAttachments,
      });

      const assistantMsg: ChatMessage = {
        id: `leo-${Date.now()}`,
        role: 'assistant',
        content: response.reply,
        summary: response.summary,
        timestamp: new Date().toLocaleTimeString('es-MX', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        keyTopics: response.keyTopics,
      };

      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === activeConversation.id
            ? {
                ...conv,
                updatedAt: new Date().toISOString(),
                messages: [...conv.messages, assistantMsg],
              }
            : conv
        )
      );
    } catch (err: any) {
      const errMsg =
        err?.message ||
        'No fue posible obtener respuesta del servidor de Leo. Verifica tu conexión o configuración.';
      setChatError(errMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewChat = () => {
    const fresh = createNewConversation();
    setConversations((prev) => [fresh, ...prev]);
    setActiveConvId(fresh.id);
    setChatError(null);
    setConfirmDeleteConvId(null);
  };

  const handleDeleteConversation = (convId: string) => {
    setConversations((prev) => {
      const remaining = prev.filter((c) => c.id !== convId);
      if (remaining.length === 0) {
        const fresh = createNewConversation();
        setActiveConvId(fresh.id);
        return [fresh];
      }
      if (activeConvId === convId) {
        setActiveConvId(remaining[0].id);
      }
      return remaining;
    });
    setConfirmDeleteConvId(null);
  };

  const handleClearAllHistory = () => {
    const fresh = createNewConversation();
    setConversations([fresh]);
    setActiveConvId(fresh.id);
    setConfirmClearAllHistory(false);
  };

  const handleImportMemoryFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = (await file.text()).slice(0, 12000);
      setMemorySoul((prev) => ({
        ...prev,
        memory: prev.memory
          ? `${prev.memory.trim()}\n\n--- Importado de ${file.name} ---\n${content}`
          : content,
        updatedAt: new Date().toISOString(),
      }));
      setMemoryNotice(`Memoria importada desde "${file.name}" y guardada en este navegador.`);
      setTimeout(() => setMemoryNotice(null), 4000);
    } catch {
      setMemoryNotice('No se pudo leer el archivo seleccionado.');
    }
    e.target.value = '';
  };

  const handleClearMemory = () => {
    setMemorySoul({
      soul: '',
      memory: '',
      updatedAt: new Date().toISOString(),
    });
    setConfirmClearMemory(false);
    setMemoryNotice('Memoria y alma borradas del almacenamiento local.');
    setTimeout(() => setMemoryNotice(null), 3500);
  };

  const quickPrompts = [
    'Síntesis de tendencias actuales en IA y agentes',
    'Panorama geopolítico y económico de hoy',
    'Ayúdame a analizar un titular o noticia',
  ];

  return (
    <div className="space-y-8">
      {/* Portada / Hero de The Daily LEO — Leo new AI bot */}
      <section className="bg-[#0C0C0C]/90 backdrop-blur-md border border-[#1F1F1F] rounded-2xl p-6 md:p-8 shadow-2xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <img
              src={LEO_STICKER_SRC}
              alt="Logo Leo new AI bot"
              referrerPolicy="no-referrer"
              className="leo-sticker w-24 h-24 md:w-28 md:h-28 object-contain shrink-0"
            />
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#D4AF37]">
                The Daily LEO · LEO Intelligence
              </p>
              <h1 className="text-2xl md:text-4xl font-serif font-bold text-white tracking-tight">
                Leo new AI bot
              </h1>
              <p className="text-sm md:text-base text-slate-300 leading-relaxed">
                “Saludos. Soy Leo, el motor no humano de inteligencia periodística y análisis estratégico.” Redacción de noticias, síntesis diaria, tendencias IA y geopolítica en español (es-MX).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={onOpenNewsHub}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#161616] hover:bg-[#1E1E1E] border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap"
            >
              <Newspaper className="w-4 h-4" />
              <span>Abrir The Daily LEO</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Main Visible Chat Grid: Sidebar (Historial & Memoria) + Chat Principal */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Sidebar: Historial + Memoria y Alma de Leo */}
        <aside className="lg:col-span-4 bg-[#111111]/95 border border-[#1F1F1F] rounded-2xl overflow-hidden shadow-xl">
          {/* Sidebar Switcher */}
          <div className="grid grid-cols-2 border-b border-[#1F1F1F] bg-[#0B0B0B]">
            <button
              onClick={() => setSidebarTab('history')}
              className={`flex items-center justify-center gap-2 py-3.5 px-3 text-xs font-bold transition-colors whitespace-nowrap ${
                sidebarTab === 'history'
                  ? 'bg-[#161616] text-[#D4AF37] border-b-2 border-[#D4AF37]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Historial ({conversations.length})</span>
            </button>
            <button
              onClick={() => setSidebarTab('memory')}
              className={`flex items-center justify-center gap-2 py-3.5 px-3 text-xs font-bold transition-colors whitespace-nowrap ${
                sidebarTab === 'memory'
                  ? 'bg-[#161616] text-[#D4AF37] border-b-2 border-[#D4AF37]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Brain className="w-4 h-4" />
              <span>Memoria y Alma</span>
            </button>
          </div>

          {sidebarTab === 'history' ? (
            <div className="p-4 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <button
                  onClick={handleNewChat}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#D4AF37] text-black text-xs font-bold hover:brightness-110 transition-all whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Nuevo chat</span>
                </button>

                {!confirmClearAllHistory ? (
                  <button
                    onClick={() => setConfirmClearAllHistory(true)}
                    className="py-2.5 px-3 rounded-xl bg-[#181818] hover:bg-red-950/40 border border-[#262626] hover:border-red-500/40 text-xs text-slate-400 hover:text-red-300 transition-colors whitespace-nowrap"
                    title="Borrar todo el historial"
                  >
                    Borrar todo
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={handleClearAllHistory}
                      className="py-2 px-2.5 rounded-lg bg-red-600 text-white text-xs font-bold"
                    >
                      Confirmar
                    </button>
                    <button
                      onClick={() => setConfirmClearAllHistory(false)}
                      className="py-2 px-2 rounded-lg bg-[#222] text-slate-300 text-xs"
                    >
                      No
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                {conversations.map((conv) => {
                  const isActive = conv.id === activeConversation?.id;
                  const isConfirming = confirmDeleteConvId === conv.id;

                  return (
                    <div
                      key={conv.id}
                      className={`rounded-xl border p-3 transition-colors ${
                        isActive
                          ? 'bg-[#191919] border-[#D4AF37]/50'
                          : 'bg-[#0C0C0C] border-[#1F1F1F] hover:border-[#2E2E2E]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          onClick={() => {
                            setActiveConvId(conv.id);
                            setChatError(null);
                          }}
                          className="text-left flex-1 min-w-0"
                        >
                          <p className="text-xs font-semibold text-white truncate">
                            {conv.title}
                          </p>
                          <p className="text-[11px] font-mono text-slate-500 mt-1">
                            {new Date(conv.updatedAt).toLocaleDateString('es-MX', {
                              day: '2-digit',
                              month: 'short',
                            })}{' '}
                            · {conv.messages.length} mensajes
                          </p>
                        </button>

                        {!isConfirming ? (
                          <button
                            onClick={() => setConfirmDeleteConvId(conv.id)}
                            aria-label={`Borrar conversación ${conv.title}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-950/30 transition-colors shrink-0"
                            title="Borrar esta conversación"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => handleDeleteConversation(conv.id)}
                              className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-bold"
                            >
                              Borrar
                            </button>
                            <button
                              onClick={() => setConfirmDeleteConvId(null)}
                              className="px-2 py-1 rounded bg-[#222] text-slate-300 text-[11px]"
                            >
                              No
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="text-[11px] text-slate-500 leading-relaxed pt-1 border-t border-[#1F1F1F]">
                El historial se guarda localmente en tu navegador (localStorage).
              </p>
            </div>
          ) : (
            <div className="p-4 space-y-4">
              {/* Visible Safety Warning */}
              <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-500/40 text-amber-200 text-xs flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <p className="leading-snug font-medium">
                  No pegues contraseñas, claves API ni datos bancarios.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Alma de Leo (estilo y enfoque adicional)
                </label>
                <textarea
                  rows={3}
                  value={memorySoul.soul}
                  onChange={(e) =>
                    setMemorySoul((prev) => ({
                      ...prev,
                      soul: e.target.value,
                      updatedAt: new Date().toISOString(),
                    }))
                  }
                  placeholder="Ej: Prioriza análisis concisos con enfoque para México y Latinoamérica..."
                  className="w-full p-3 rounded-xl bg-[#0A0A0A] border border-[#242424] focus:border-[#D4AF37] text-xs text-white placeholder-slate-600 focus:outline-none resize-y"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Memoria compartida (contexto o memoria de otra IA)
                </label>
                <textarea
                  rows={5}
                  value={memorySoul.memory}
                  onChange={(e) =>
                    setMemorySoul((prev) => ({
                      ...prev,
                      memory: e.target.value,
                      updatedAt: new Date().toISOString(),
                    }))
                  }
                  placeholder="Pega aquí texto de memoria exportada de otra IA, preferencias o proyectos en curso..."
                  className="w-full p-3 rounded-xl bg-[#0A0A0A] border border-[#242424] focus:border-[#D4AF37] text-xs text-white placeholder-slate-600 focus:outline-none resize-y"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={memoryFileInputRef}
                  type="file"
                  accept=".txt,.md,.json,text/plain,application/json"
                  onChange={handleImportMemoryFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => memoryFileInputRef.current?.click()}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#1A1A1A] hover:bg-[#242424] border border-[#2D2D2D] text-xs text-slate-200 font-medium transition-colors whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Subir archivo de memoria</span>
                </button>

                {!confirmClearMemory ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClearMemory(true)}
                    className="py-2.5 px-3 rounded-xl bg-[#181818] hover:bg-red-950/40 border border-[#262626] hover:border-red-500/40 text-xs text-slate-300 hover:text-red-300 transition-colors whitespace-nowrap"
                  >
                    Borrar memoria
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleClearMemory}
                      className="py-2 px-2.5 rounded-lg bg-red-600 text-white text-xs font-bold"
                    >
                      Confirmar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearMemory(false)}
                      className="py-2 px-2 rounded-lg bg-[#222] text-slate-300 text-xs"
                    >
                      Cancelar
                    </button>
                  </div>
                )}
              </div>

              {memoryNotice && (
                <p className="text-xs text-[#D4AF37] bg-[#D4AF37]/10 border border-[#D4AF37]/30 rounded-lg px-3 py-2">
                  {memoryNotice}
                </p>
              )}
            </div>
          )}
        </aside>

        {/* Right/Main Area: Chat Real con Leo */}
        <div className="lg:col-span-8 bg-[#0E0E0E]/95 border border-[#1F1F1F] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          {/* Chat Top Bar: Voice Selector (Original Preselected) + Stop Speech */}
          <div className="bg-[#090909] border-b border-[#1F1F1F] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-serif font-bold text-lg text-white">
                Conversación directa con Leo
              </h2>
              <p className="text-xs text-slate-400">
                Conectado al motor Gemini del servidor · Voz original preseleccionada
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="leo-voice-select"
                  className="text-xs font-medium text-slate-400 whitespace-nowrap"
                >
                  Voz:
                </label>
                <select
                  id="leo-voice-select"
                  value={selectedVoiceId}
                  onChange={(e) => onChangeVoiceId(e.target.value as LeoVoiceId)}
                  className="px-3 py-2 rounded-xl bg-[#161616] border border-[#2C2C2C] text-xs text-white focus:outline-none focus:border-[#D4AF37]"
                >
                  {LEO_VOICE_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>

              {speakingTag && (
                <button
                  type="button"
                  onClick={handleStopSpeech}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-600/20 hover:bg-red-600/30 border border-red-500/40 text-red-300 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Detener</span>
                </button>
              )}
            </div>
          </div>

          {/* Messages Scroll Container */}
          <div className="p-5 md:p-6 space-y-5 max-h-[540px] min-h-[380px] overflow-y-auto bg-[#0B0B0B]">
            {activeConversation?.messages.map((msg) => {
              const isUser = msg.role === 'user';
              const msgSpeakId = `msg-${msg.id}`;
              const summarySpeakId = `sum-${msg.id}`;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[92%] md:max-w-[85%] rounded-2xl p-4 md:p-5 text-sm leading-relaxed ${
                      isUser
                        ? 'bg-[#D4AF37] text-black font-medium rounded-tr-sm'
                        : 'bg-[#151515] border border-[#262626] text-slate-200 rounded-tl-sm'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4 mb-2 text-xs">
                      <span
                        className={`font-semibold ${
                          isUser ? 'text-black/80' : 'text-[#D4AF37]'
                        }`}
                      >
                        {isUser ? 'Tú' : 'Leo'}
                      </span>
                      <span
                        className={`font-mono text-[11px] ${
                          isUser ? 'text-black/60' : 'text-slate-500'
                        }`}
                      >
                        {msg.timestamp}
                      </span>
                    </div>

                    <p className="whitespace-pre-wrap">{msg.content}</p>

                    {/* Attachments inside User Message */}
                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-black/15 space-y-2">
                        {msg.attachments.map((att, idx) => (
                          <div
                            key={idx}
                            className="flex items-center gap-2.5 bg-black/15 rounded-lg p-2 text-xs"
                          >
                            {att.previewUrl ? (
                              <img
                                src={att.previewUrl}
                                alt={att.name}
                                className="w-10 h-10 rounded object-cover shrink-0"
                              />
                            ) : (
                              <FileText className="w-4 h-4 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <p className="font-semibold truncate">{att.name}</p>
                              <p className="text-[11px] opacity-80">{att.honestLabel}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Assistant Summary Block with dedicated Escuchar / Detener */}
                    {!isUser && msg.summary && (
                      <div className="mt-4 p-3.5 rounded-xl bg-[#0D0D0D] border border-[#252525] space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#D4AF37]">
                            Resumen / Síntesis
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleSpeak(msg.summary!, summarySpeakId)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1A1A1A] hover:bg-[#242424] border border-[#2E2E2E] text-xs text-slate-200 transition-colors"
                            >
                              {speakingTag === summarySpeakId ? (
                                <>
                                  <Square className="w-3 h-3 text-red-400 fill-current" />
                                  <span>Detener</span>
                                </>
                              ) : (
                                <>
                                  <Volume2 className="w-3.5 h-3.5 text-[#D4AF37]" />
                                  <span>Escuchar resumen</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {msg.summary}
                        </p>
                      </div>
                    )}

                    {/* Assistant Topics + Main Escuchar / Detener controls */}
                    {!isUser && (
                      <div className="mt-3 pt-3 border-t border-[#242424] flex flex-wrap items-center justify-between gap-3">
                        <div className="text-xs text-slate-400">
                          {msg.keyTopics && msg.keyTopics.length > 0 && (
                            <span>{msg.keyTopics.join(' · ')}</span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSpeak(msg.content, msgSpeakId)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D1D1D] hover:bg-[#262626] border border-[#D4AF37]/30 text-xs font-semibold text-[#D4AF37] transition-colors"
                          >
                            {speakingTag === msgSpeakId ? (
                              <>
                                <Square className="w-3.5 h-3.5 text-red-400 fill-current" />
                                <span>Detener</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3.5 h-3.5" />
                                <span>Escuchar</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isLoading && (
              <div className="flex items-center gap-3 p-4 rounded-xl bg-[#151515] border border-[#262626] w-fit text-xs text-slate-300">
                <Loader2 className="w-4 h-4 animate-spin text-[#D4AF37]" />
                <span>Leo está analizando tu consulta en el servidor...</span>
              </div>
            )}

            {chatError && (
              <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/40 text-red-200 text-xs flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{chatError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setChatError(null)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-900/40 hover:bg-red-900/60 text-xs"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Cerrar aviso</span>
                </button>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Suggested Prompts */}
          <div className="px-5 py-3 bg-[#090909] border-t border-[#1F1F1F] flex flex-wrap gap-2">
            {quickPrompts.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleSendMessage(q)}
                disabled={isLoading}
                className="px-3 py-1.5 rounded-lg bg-[#161616] hover:bg-[#202020] border border-[#262626] text-xs text-slate-300 hover:text-[#D4AF37] transition-colors disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Attachment Previews & Composer */}
          <div className="p-5 bg-[#0D0D0D] border-t border-[#1F1F1F] space-y-3">
            {/* Hidden file & camera inputs */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,video/*,.pdf,.txt,.md,.json"
              onChange={(e) => {
                handleFilesSelected(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => {
                handleFilesSelected(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />

            {/* Pending Attachments Preview */}
            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-3 pb-2">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center gap-2.5 p-2.5 pr-3 rounded-xl bg-[#161616] border border-[#2A2A2A] max-w-xs"
                  >
                    {att.kind === 'image' && att.previewUrl ? (
                      <img
                        src={att.previewUrl}
                        alt={att.name}
                        className="w-11 h-11 rounded-lg object-cover shrink-0"
                      />
                    ) : att.mimeType.startsWith('video/') ? (
                      <Film className="w-5 h-5 text-amber-400 shrink-0" />
                    ) : att.kind === 'text' ? (
                      <FileText className="w-5 h-5 text-[#D4AF37] shrink-0" />
                    ) : (
                      <ImageIcon className="w-5 h-5 text-slate-400 shrink-0" />
                    )}

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-white truncate">
                        {att.name}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {formatBytes(att.sizeBytes)} · {att.honestLabel}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeAttachment(att.id)}
                      aria-label={`Quitar ${att.name}`}
                      className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-[#262626]"
                      title="Quitar adjunto"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Real Microphone Status */}
            {(isRecording || micStatusMessage) && (
              <div
                className={`px-3.5 py-2.5 rounded-xl text-xs flex items-center justify-between gap-3 ${
                  isRecording
                    ? 'bg-red-950/40 border border-red-500/40 text-red-200'
                    : 'bg-amber-950/40 border border-amber-500/40 text-amber-200'
                }`}
              >
                <span>
                  {isRecording
                    ? 'Escuchando dictado real (es-MX)... Habla ahora.'
                    : micStatusMessage}
                </span>
                {isRecording ? (
                  <button
                    type="button"
                    onClick={handleToggleMic}
                    className="font-bold underline shrink-0"
                  >
                    Detener micrófono
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setMicStatusMessage(null)}
                    className="shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
            >
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-11 px-3.5 rounded-xl bg-[#161616] hover:bg-[#222] border border-[#282828] text-slate-300 hover:text-[#D4AF37] inline-flex items-center gap-1.5 text-xs font-medium transition-colors"
                  title="Adjuntar imágenes, videos, PDF, TXT, MD o JSON"
                >
                  <Paperclip className="w-4 h-4" />
                  <span>Adjuntar</span>
                </button>

                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="h-11 px-3.5 rounded-xl bg-[#161616] hover:bg-[#222] border border-[#282828] text-slate-300 hover:text-[#D4AF37] inline-flex items-center gap-1.5 text-xs font-medium transition-colors"
                  title="Tomar foto con cámara"
                >
                  <Camera className="w-4 h-4" />
                  <span className="hidden md:inline">Cámara</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleMic}
                  className={`h-11 px-3.5 rounded-xl border inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
                    isRecording
                      ? 'bg-red-600 border-red-500 text-white'
                      : 'bg-[#161616] hover:bg-[#222] border-[#282828] text-[#D4AF37]'
                  }`}
                  title="Dictado por voz (es-MX)"
                >
                  {isRecording ? (
                    <MicOff className="w-4 h-4" />
                  ) : (
                    <Mic className="w-4 h-4" />
                  )}
                  <span className="hidden md:inline">
                    {isRecording ? 'Detener' : 'Dictar'}
                  </span>
                </button>
              </div>

              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                disabled={isLoading}
                placeholder="Escribe tu mensaje para Leo..."
                className="flex-1 h-11 px-4 rounded-xl bg-[#161616] border border-[#282828] focus:border-[#D4AF37] text-sm text-white placeholder-slate-500 focus:outline-none"
              />

              <button
                type="submit"
                disabled={(!inputMessage.trim() && attachments.length === 0) || isLoading}
                className="h-11 px-6 rounded-xl bg-[#D4AF37] text-black font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 hover:brightness-110 disabled:opacity-40 transition-all shrink-0"
              >
                <span>Enviar</span>
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Promo WWBookscaner + Sección Ecosistema Oficial debajo del chat */}
      <EcosystemSection />
    </div>
  );
};
