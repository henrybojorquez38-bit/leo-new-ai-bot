import express from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const LEO_GEMINI_MODEL = 'gemini-3.5-flash-lite';

const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);

function parseGeminiJson<T>(rawText: string, fallback: T): T {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned) return fallback;
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

function getAiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return null;
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getFriendlyGeminiError(err: any): string {
  const msg = String(err?.message || err || '');
  const status = err?.status || err?.code;
  if (!process.env.GEMINI_API_KEY?.trim()) {
    return 'El servidor no tiene configurada la clave GEMINI_API_KEY en Settings > Secrets.';
  }
  if (status === 403 || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return 'La clave de Gemini en el servidor es inválida o no tiene permisos. Revisa Settings > Secrets.';
  }
  if (status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
    return 'Se alcanzó temporalmente el límite de cuota del servidor Gemini. Intenta de nuevo en unos momentos.';
  }
  return 'No se pudo obtener respuesta del servidor de Leo en este momento. Intenta nuevamente.';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '20mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      engine: 'Leo new AI bot',
      model: LEO_GEMINI_MODEL,
      hasApiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  // Main Chat endpoint using @google/genai Interactions API server-side
  app.post('/api/chat', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'El servidor de Leo no tiene configurada GEMINI_API_KEY en Settings > Secrets.',
      });
    }

    try {
      const { message, history, memory, attachments } = req.body || {};

      const cleanMessage = typeof message === 'string' ? message.trim().slice(0, 8000) : '';
      const rawAttachments = Array.isArray(attachments) ? attachments.slice(0, 6) : [];

      if (!cleanMessage && rawAttachments.length === 0) {
        return res.status(400).json({
          error: 'Escribe un mensaje o adjunta un archivo para conversar con Leo.',
        });
      }

      const safeHistory = Array.isArray(history)
        ? history
            .slice(-10)
            .filter((h: any) => h && typeof h.content === 'string' && (h.role === 'user' || h.role === 'assistant'))
            .map((h: any) => `${h.role === 'user' ? 'Usuario' : 'Leo'}: ${h.content.slice(0, 1500)}`)
            .join('\n')
        : '';

      const soulText = typeof memory?.soul === 'string' ? memory.soul.trim().slice(0, 4000) : '';
      const factsText = typeof memory?.memory === 'string' ? memory.memory.trim().slice(0, 8000) : '';

      const systemInstruction = [
        'Eres Leo, el motor no humano de inteligencia periodística y análisis estratégico de The Daily LEO / LEO Intelligence.',
        'Identidad base: "Saludos. Soy Leo, el motor no humano de inteligencia periodística y análisis estratégico".',
        'Responde siempre en español natural (variante es-MX cuando sea apropiado), con rigor analítico, veracidad, claridad y sobriedad periodística.',
        'Cuando analices noticias, tendencias de IA, geopolítica o preguntas del usuario, entrega síntesis estructurada, directa y útil.',
        'No inventes datos en vivo ni afirmes tener acceso a sistemas privados que no se hayan compartido en el mensaje.',
        soulText ? `\n[Alma y estilo personalizado configurado por el usuario]:\n${soulText}` : '',
        factsText ? `\n[Memoria compartida por el usuario]:\n${factsText}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const inputBlocks: Array<
        | { type: 'image'; mime_type: string; data: string }
        | { type: 'text'; text: string }
      > = [];

      const textAttachmentNotes: string[] = [];
      const unsupportedNotes: string[] = [];

      for (const att of rawAttachments) {
        if (!att || typeof att !== 'object') continue;
        const name = typeof att.name === 'string' ? att.name.slice(0, 120) : 'archivo';
        const mimeType = typeof att.mimeType === 'string' ? att.mimeType.toLowerCase() : '';

        if (att.kind === 'image' && typeof att.dataBase64 === 'string' && ALLOWED_IMAGE_MIMES.has(mimeType)) {
          // Strip data URL prefix if present and cap base64 payload (~6MB)
          const cleanB64 = att.dataBase64.replace(/^data:[^;]+;base64,/, '');
          if (cleanB64.length > 0 && cleanB64.length <= 8_000_000) {
            inputBlocks.push({
              type: 'image',
              mime_type: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
              data: cleanB64,
            });
            textAttachmentNotes.push(`[Imagen adjunta enviada para análisis: ${name}]`);
          }
        } else if (att.kind === 'text' && typeof att.textContent === 'string') {
          const snippet = att.textContent.slice(0, 20000);
          textAttachmentNotes.push(`[Contenido del archivo de texto "${name}"]:\n${snippet}`);
        } else {
          unsupportedNotes.push(`[Archivo adjunto local no procesable directamente por texto/imagen: ${name} (${mimeType || 'tipo desconocido'})]`);
        }
      }

      const combinedPromptParts: string[] = [];
      if (safeHistory) {
        combinedPromptParts.push(`Historial reciente de la conversación:\n${safeHistory}`);
      }
      if (textAttachmentNotes.length > 0) {
        combinedPromptParts.push(`Adjuntos compartidos:\n${textAttachmentNotes.join('\n\n')}`);
      }
      if (unsupportedNotes.length > 0) {
        combinedPromptParts.push(
          `Nota sobre archivos locales adjuntos que el navegador no extrajo como texto o imagen:\n${unsupportedNotes.join('\n')}`
        );
      }
      combinedPromptParts.push(
        `Mensaje actual del usuario:\n${cleanMessage || 'Analiza los archivos adjuntos compartidos.'}`
      );

      inputBlocks.push({
        type: 'text',
        text: combinedPromptParts.join('\n\n---\n\n'),
      });

      const interaction = await ai.interactions.create({
        model: LEO_GEMINI_MODEL,
        system_instruction: systemInstruction,
        input: inputBlocks,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reply: {
                type: 'string',
                description: 'Respuesta completa y directa de Leo en español.',
              },
              summary: {
                type: 'string',
                description: 'Resumen breve en 1 o 2 oraciones claras para lectura en voz alta.',
              },
              keyTopics: {
                type: 'array',
                items: { type: 'string' },
                description: 'Hasta 3 temas clave relevantes de la respuesta.',
              },
            },
            required: ['reply', 'summary', 'keyTopics'],
          },
        },
      });

      const rawText = interaction.output_text?.trim() || '';
      if (!rawText) {
        return res.status(502).json({
          error: 'El servidor de Gemini devolvió una respuesta vacía. Intenta reformular tu consulta.',
        });
      }

      const parsed = parseGeminiJson<{ reply?: string; summary?: string; keyTopics?: string[] }>(
        rawText,
        { reply: rawText, summary: rawText.slice(0, 220), keyTopics: [] }
      );

      return res.json({
        reply: parsed.reply || rawText,
        summary: parsed.summary || (parsed.reply || rawText).slice(0, 220),
        keyTopics: Array.isArray(parsed.keyTopics) ? parsed.keyTopics.slice(0, 4) : [],
      });
    } catch (err: any) {
      console.error('Error en /api/chat:', err);
      return res.status(500).json({
        error: getFriendlyGeminiError(err),
      });
    }
  });

  // Generate World News Digest using Gemini Interactions API
  app.post('/api/news/generate', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'El servidor no tiene configurada GEMINI_API_KEY en Settings > Secrets.',
      });
    }

    try {
      const { category, queryPrompt } = req.body || {};
      const cleanCategory = typeof category === 'string' ? category.slice(0, 60) : 'Todas';
      const cleanPrompt = typeof queryPrompt === 'string' ? queryPrompt.slice(0, 500) : '';

      const prompt = `Actúa como Leo, el motor no humano de inteligencia periodística y análisis estratégico de The Daily LEO.
Redacta de 3 a 4 despachos periodísticos de análisis en español (es-MX) sobre la actualidad o escenarios prospectivos.
${cleanCategory && cleanCategory !== 'Todas' ? `Categoría prioritaria: ${cleanCategory}.` : ''}
${cleanPrompt ? `Tema o instrucción del usuario: "${cleanPrompt}".` : ''}
Nota: No incluyas URLs de imágenes externas inventadas; deja "imageUrl" vacío ("").`;

      const interaction = await ai.interactions.create({
        model: LEO_GEMINI_MODEL,
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              articles: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    title: { type: 'string' },
                    summary: { type: 'string' },
                    fullContent: { type: 'string' },
                    category: { type: 'string' },
                    publishDate: { type: 'string' },
                    isBreaking: { type: 'boolean' },
                    readTimeMinutes: { type: 'number' },
                    location: { type: 'string' },
                    source: { type: 'string' },
                    sourceReliability: { type: 'number' },
                    keyTakeaways: { type: 'array', items: { type: 'string' } },
                    tags: { type: 'array', items: { type: 'string' } },
                    audioScript: { type: 'string' },
                    author: { type: 'string' },
                    sentiment: { type: 'string' },
                  },
                  required: ['id', 'title', 'summary', 'fullContent', 'category', 'isBreaking', 'keyTakeaways'],
                },
              },
            },
            required: ['articles'],
          },
        },
      });

      const parsed = parseGeminiJson<{ articles?: any[] }>(interaction.output_text || '', {
        articles: [],
      });
      const articles = (parsed.articles || []).map((art: any, idx: number) => ({
        ...art,
        id: art.id || `leo-art-${Date.now()}-${idx}`,
        imageUrl: '',
        publishDate: art.publishDate || new Date().toISOString(),
        readTimeMinutes: art.readTimeMinutes || 3,
        location: art.location || 'Redacción Global',
        source: art.source || 'The Daily LEO · Gemini',
        sourceReliability: art.sourceReliability || 90,
        tags: Array.isArray(art.tags) ? art.tags : ['Análisis Leo'],
        author: art.author || 'Leo (Motor No Humano)',
        sentiment: art.sentiment || 'neutral',
      }));

      res.json({ articles });
    } catch (err: any) {
      console.error('Error en /api/news/generate:', err);
      res.status(500).json({ error: getFriendlyGeminiError(err) });
    }
  });

  // Personalized Reader Analysis Report
  app.post('/api/news/personalized-analysis', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'El servidor no tiene configurada GEMINI_API_KEY en Settings > Secrets.',
      });
    }

    try {
      const { userInterests, userRole, region } = req.body || {};
      const interests = Array.isArray(userInterests) ? userInterests.slice(0, 10) : ['Tecnología', 'Economía'];
      const role = typeof userRole === 'string' ? userRole.slice(0, 120) : 'Estratega';
      const targetRegion = typeof region === 'string' ? region.slice(0, 120) : 'Latinoamérica y Global';

      const prompt = `Como Leo, motor no humano de inteligencia periodística y análisis estratégico, genera un informe personalizado en español (es-MX) para:
- Intereses: ${JSON.stringify(interests)}
- Rol / Perfil: ${role}
- Región de interés: ${targetRegion}`;

      const interaction = await ai.interactions.create({
        model: LEO_GEMINI_MODEL,
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              executiveSummary: { type: 'string' },
              macroTrends: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    impact: { type: 'string' },
                    description: { type: 'string' },
                  },
                  required: ['title', 'impact', 'description'],
                },
              },
              strategicOpportunities: {
                type: 'array',
                items: { type: 'string' },
              },
              riskRadar: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    category: { type: 'string' },
                    level: { type: 'number' },
                    mitigation: { type: 'string' },
                  },
                  required: ['category', 'level', 'mitigation'],
                },
              },
            },
            required: ['executiveSummary', 'macroTrends', 'strategicOpportunities', 'riskRadar'],
          },
        },
      });

      const data = parseGeminiJson<Record<string, any>>(interaction.output_text || '', {});
      res.json({
        id: `analysis-${Date.now()}`,
        userInterests: interests,
        userRole: role,
        targetRegion,
        generatedAt: new Date().toLocaleDateString('es-MX', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }),
        ...data,
        recommendedArticleIds: ['news-1', 'news-2', 'news-3'],
      });
    } catch (err: any) {
      console.error('Error en /api/news/personalized-analysis:', err);
      res.status(500).json({ error: getFriendlyGeminiError(err) });
    }
  });

  // Build HTML Email Newsletter Template
  app.post('/api/newsletter/generate-html', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'El servidor no tiene configurada GEMINI_API_KEY en Settings > Secrets.',
      });
    }

    try {
      const { newsletter, articles } = req.body || {};
      const title = typeof newsletter?.title === 'string' ? newsletter.title.slice(0, 140) : 'Boletín The Daily LEO';
      const customMessage = typeof newsletter?.customMessage === 'string' ? newsletter.customMessage.slice(0, 800) : '';
      const safeArticles = Array.isArray(articles)
        ? articles.slice(0, 6).map((a: any) => ({
            title: String(a?.title || '').slice(0, 180),
            summary: String(a?.summary || '').slice(0, 400),
            category: String(a?.category || '').slice(0, 60),
          }))
        : [];

      const prompt = `Construye un boletín editorial HTML limpio y responsivo en español (es-MX) para "${title}".
Mensaje introductorio: "${customMessage}".
Artículos: ${JSON.stringify(safeArticles)}.
No incluyas scripts ni enlaces externos a imágenes no verificadas.`;

      const interaction = await ai.interactions.create({
        model: LEO_GEMINI_MODEL,
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              html: { type: 'string' },
            },
            required: ['html'],
          },
        },
      });

      const data = parseGeminiJson<{ html?: string }>(interaction.output_text || '', {});
      res.json({ html: data.html || '' });
    } catch (err: any) {
      console.error('Error en /api/newsletter/generate-html:', err);
      res.status(500).json({ error: getFriendlyGeminiError(err) });
    }
  });

  // Social News Synthesizer (DEMO/Editorial synthesis via Gemini)
  app.post('/api/social/extract', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'El servidor no tiene configurada GEMINI_API_KEY en Settings > Secrets.',
      });
    }

    try {
      const { query, platform = 'all', isUrl = false } = req.body || {};
      const cleanQuery = typeof query === 'string' ? query.trim().slice(0, 500) : '';

      const prompt = `Como Leo, redacta 3 borradores de síntesis periodística en español (es-MX) inspirados en debates públicos sobre: "${cleanQuery || 'Tecnología, IA y Geopolítica'}" (plataforma de referencia: ${platform}${isUrl ? ', enlace proporcionado' : ''}).
Aclara que las métricas numéricas son estimaciones ilustrativas para el módulo DEMO. No inventes URLs de imágenes externas (deja imageUrl vacío "").`;

      const interaction = await ai.interactions.create({
        model: LEO_GEMINI_MODEL,
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              posts: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    platform: { type: 'string' },
                    authorHandle: { type: 'string' },
                    authorName: { type: 'string' },
                    isVerified: { type: 'boolean' },
                    rawContent: { type: 'string' },
                    publishedAt: { type: 'string' },
                    postUrl: { type: 'string' },
                    metrics: {
                      type: 'object',
                      properties: {
                        likesOrUpvotes: { type: 'number' },
                        repostsOrShares: { type: 'number' },
                        commentsCount: { type: 'number' },
                        viralityScore: { type: 'number' },
                      },
                      required: ['likesOrUpvotes', 'repostsOrShares', 'commentsCount', 'viralityScore'],
                    },
                    hashtags: { type: 'array', items: { type: 'string' } },
                    sentiment: { type: 'string' },
                    factCheckRating: { type: 'string' },
                    credibilityScore: { type: 'number' },
                    synthesizedArticle: {
                      type: 'object',
                      properties: {
                        title: { type: 'string' },
                        summary: { type: 'string' },
                        fullContent: { type: 'string' },
                        category: { type: 'string' },
                        keyTakeaways: { type: 'array', items: { type: 'string' } },
                        suggestedTags: { type: 'array', items: { type: 'string' } },
                        readTimeMinutes: { type: 'number' },
                        location: { type: 'string' },
                        sourceReliability: { type: 'number' },
                      },
                      required: ['title', 'summary', 'fullContent', 'category', 'keyTakeaways'],
                    },
                  },
                  required: ['id', 'platform', 'authorHandle', 'authorName', 'rawContent', 'metrics', 'synthesizedArticle'],
                },
              },
            },
            required: ['posts'],
          },
        },
      });

      const parsed = parseGeminiJson<{ posts?: any[] }>(interaction.output_text || '', {
        posts: [],
      });
      res.json(parsed);
    } catch (err: any) {
      console.error('Error en /api/social/extract:', err);
      res.status(500).json({ error: getFriendlyGeminiError(err) });
    }
  });

  // Vite Integration (dev) or Static Dist (production)
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const candidateFromCwd = path.join(process.cwd(), 'dist');
    const candidateFromDirname =
      typeof __dirname === 'string' && __dirname.length > 0 ? path.resolve(__dirname) : '';
    const distPath =
      candidateFromDirname && fs.existsSync(path.join(candidateFromDirname, 'index.html'))
        ? candidateFromDirname
        : candidateFromCwd;

    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        return res.status(404).json({ error: 'Ruta de API no encontrada.' });
      }
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        return res.sendFile(indexFile);
      }
      return res.status(404).send('Build estático no encontrado.');
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Leo new AI bot server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Error fatal al iniciar el servidor:', err);
  process.exit(1);
});
