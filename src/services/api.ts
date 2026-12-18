import {
  NewsArticle,
  PersonalizedAnalysisReport,
  NewsletterIssue,
  SocialPostExtracted,
  ChatAttachment,
  LeoMemorySoul,
} from '../types';

export interface LeoChatResponse {
  reply: string;
  summary: string;
  keyTopics?: string[];
}

export async function sendChatMessageToLeo(params: {
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  memory?: LeoMemorySoul;
  attachments?: ChatAttachment[];
}): Promise<LeoChatResponse> {
  const payload = {
    message: params.message,
    history: params.history,
    memory: params.memory
      ? { soul: params.memory.soul, memory: params.memory.memory }
      : undefined,
    attachments: (params.attachments || []).map((att) => ({
      name: att.name,
      mimeType: att.mimeType,
      kind: att.kind,
      dataBase64: att.dataBase64,
      textContent: att.textContent,
    })),
  };

  let res: Response;
  try {
    res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(
      'No se pudo conectar con el servidor de Leo. Verifica tu conexión a internet e intenta nuevamente.'
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      data?.error || `El servidor de Leo respondió con un error (${res.status}).`
    );
  }

  if (!data?.reply) {
    throw new Error('El servidor no devolvió texto de respuesta.');
  }

  return data as LeoChatResponse;
}

export async function fetchGeneratedNews(
  category?: string,
  queryPrompt?: string
): Promise<NewsArticle[]> {
  let res: Response;
  try {
    res = await fetch('/api/news/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category, queryPrompt }),
    });
  } catch {
    throw new Error('No fue posible conectar con el servidor para generar noticias.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Error en el servidor (${res.status}).`);
  }

  return data.articles || [];
}

export async function fetchPersonalizedAnalysis(
  userInterests: string[],
  userRole: string,
  region: string
): Promise<PersonalizedAnalysisReport> {
  let res: Response;
  try {
    res = await fetch('/api/news/personalized-analysis', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userInterests, userRole, region }),
    });
  } catch {
    throw new Error('No fue posible conectar con el servidor para generar el análisis.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Error en el servidor (${res.status}).`);
  }

  return data as PersonalizedAnalysisReport;
}

export async function fetchNewsletterHtml(
  newsletter: NewsletterIssue,
  articles: NewsArticle[]
): Promise<string> {
  let res: Response;
  try {
    res = await fetch('/api/newsletter/generate-html', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ newsletter, articles }),
    });
  } catch {
    throw new Error('No fue posible conectar con el servidor para generar el boletín HTML.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || 'No se pudo generar el HTML del boletín en el servidor.');
  }

  return data.html || '';
}

export async function extractNewsFromSocial(params: {
  query?: string;
  platform?: string;
  isUrl?: boolean;
}): Promise<SocialPostExtracted[]> {
  let res: Response;
  try {
    res = await fetch('/api/social/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
  } catch {
    throw new Error('No fue posible conectar con el servidor para analizar redes sociales.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Error en el servidor (${res.status}).`);
  }

  return data.posts || [];
}

export function buildLocalNewsletterHtml(
  newsletter: NewsletterIssue,
  articles: NewsArticle[]
): string {
  const selectedArticles = articles.filter((a) => newsletter.articleIds.includes(a.id));

  const escapeHtml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  return `<!DOCTYPE html>
<html lang="es-MX">
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background-color: #0d0d0d; color: #f4f4f5; margin: 0; padding: 20px; }
    .container { max-width: 600px; margin: 0 auto; background: #161616; border-radius: 12px; padding: 28px; border: 1px solid #27272a; }
    .header { text-align: center; border-bottom: 1px solid #D4AF37; padding-bottom: 18px; margin-bottom: 22px; }
    .logo { font-size: 22px; font-weight: 700; color: #D4AF37; }
    .article { margin-bottom: 20px; padding-bottom: 16px; border-bottom: 1px solid #27272a; }
    .title { color: #ffffff; font-size: 17px; font-weight: 700; margin: 6px 0; display: block; }
    .summary { color: #a1a1aa; font-size: 14px; line-height: 1.6; }
    .footer { text-align: center; font-size: 12px; color: #71717a; margin-top: 24px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">The Daily LEO · Leo new AI bot</div>
      <p style="color:#a1a1aa; font-size:13px;">Vista previa local de boletín (DEMO)</p>
      <span style="color:#D4AF37; font-size:12px;">${new Date().toLocaleDateString('es-MX', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
    </div>
    ${
      newsletter.customMessage
        ? `<div style="background:#0d0d0d; padding:14px; border-radius:8px; margin-bottom:18px; border:1px solid #27272a; font-size:14px; color:#d4d4d8;">${escapeHtml(newsletter.customMessage)}</div>`
        : ''
    }
    ${selectedArticles
      .map(
        (art) => `
      <div class="article">
        <span style="color:#D4AF37; font-size:11px; font-weight:bold; text-transform:uppercase;">${escapeHtml(art.category)} · ${escapeHtml(art.location)}</span>
        <span class="title">${escapeHtml(art.title)}</span>
        <p class="summary">${escapeHtml(art.summary)}</p>
      </div>
    `
      )
      .join('')}
    <div class="footer">
      <p>Generado localmente en The Daily LEO · Leo new AI bot</p>
    </div>
  </div>
</body>
</html>`;
}
