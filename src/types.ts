export type NewsCategory =
  | 'Geopolítica'
  | 'Tecnología & IA'
  | 'Economía'
  | 'Medio Ambiente'
  | 'Ciencia'
  | 'Cultura & Sociedad'
  | 'Deportes'
  | 'Última Hora';

export interface MediaAsset {
  type: 'image' | 'video';
  url: string;
  caption: string;
  promptUsed?: string;
}

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  fullContent: string;
  category: NewsCategory;
  publishDate: string;
  isBreaking: boolean;
  imageUrl: string;
  readTimeMinutes: number;
  location: string;
  source: string;
  sourceReliability: number;
  personalizedMatchScore?: number;
  keyTakeaways: string[];
  tags: string[];
  audioScript?: string;
  mediaAssets?: MediaAsset[];
  author: string;
  sentiment: 'positive' | 'neutral' | 'negative' | 'critical';
  isDemo?: boolean;
}

export interface Subscriber {
  id: string;
  email: string;
  name: string;
  categories: NewsCategory[];
  frequency: 'daily' | 'weekly' | 'instant_breaking';
  status: 'Active' | 'Paused' | 'Unsubscribed';
  joinedAt: string;
  lastOpenedAt?: string;
  deviceType: 'Mobile' | 'Desktop' | 'Tablet';
}

export interface PersonalizedAnalysisReport {
  id: string;
  userInterests: string[];
  userRole: string;
  targetRegion: string;
  generatedAt: string;
  executiveSummary: string;
  macroTrends: {
    title: string;
    impact: 'Alto' | 'Medio' | 'Bajo';
    description: string;
  }[];
  strategicOpportunities: string[];
  riskRadar: {
    category: string;
    level: number;
    mitigation: string;
  }[];
  recommendedArticleIds: string[];
}

export interface NewsletterIssue {
  id: string;
  title: string;
  subjectLine: string;
  previewText: string;
  scheduledDate: string;
  status: 'Borrador' | 'Programado' | 'Enviado';
  recipientsCount: number;
  openRatePercent?: number;
  clickRatePercent?: number;
  articleIds: string[];
  customMessage?: string;
  templateStyle: 'Modern' | 'Minimal' | 'Editorial' | 'Executive';
}

export interface PushAlert {
  id: string;
  title: string;
  body: string;
  category: NewsCategory;
  articleId?: string;
  timestamp: string;
  urgency: 'alta' | 'media' | 'baja';
  deliveredCount: number;
  clickCount: number;
  soundEnabled: boolean;
}

export type ThemeMode = 'dark_oled' | 'dark_twilight' | 'light_editorial' | 'sepia_reading';
export type AccentColor = 'emerald' | 'cyan' | 'amber' | 'violet' | 'rose' | 'indigo';

export interface CustomThemeSettings {
  mode: ThemeMode;
  accent: AccentColor;
  fontSize: 'small' | 'normal' | 'large';
  reduceEyeStrain: boolean;
  highContrast: boolean;
  autoSwitchNight: boolean;
}

export interface VideoScene {
  id: string;
  sceneNumber: number;
  durationSeconds: number;
  visualPrompt: string;
  captionText: string;
  voiceoverScript: string;
  transitionType: 'fade' | 'zoom' | 'slide' | 'glitch';
}

export interface DeviceSyncStatus {
  deviceId: string;
  deviceName: string;
  deviceType: 'MacBook Pro' | 'iPhone 15 Pro' | 'iPad Air' | 'Linux Station';
  lastActive: string;
  isCurrentDevice: boolean;
  syncState: 'synced' | 'syncing' | 'offline';
  pendingChanges: number;
}

export type SocialPlatform = 'x_twitter' | 'reddit' | 'linkedin' | 'bluesky' | 'youtube' | 'instagram';

export interface SocialPostExtracted {
  id: string;
  platform: SocialPlatform;
  authorHandle: string;
  authorName: string;
  authorAvatar?: string;
  isVerified: boolean;
  rawContent: string;
  publishedAt: string;
  postUrl: string;
  metrics: {
    likesOrUpvotes: number;
    repostsOrShares: number;
    commentsCount: number;
    viralityScore: number;
  };
  hashtags: string[];
  sentiment: 'positive' | 'neutral' | 'negative' | 'critical';
  factCheckRating: 'Verificado' | 'En Desarrollo' | 'Controversial' | 'Alerta Desinformación';
  credibilityScore: number;
  synthesizedArticle: {
    title: string;
    summary: string;
    fullContent: string;
    category: NewsCategory;
    keyTakeaways: string[];
    suggestedTags: string[];
    readTimeMinutes: number;
    location: string;
    sourceReliability: number;
    imageUrl?: string;
  };
}

export type LeoVoiceId = 'leo-original' | 'leo-pausado' | 'leo-energico';

export interface ChatAttachment {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  kind: 'image' | 'text' | 'unsupported';
  previewUrl?: string;
  dataBase64?: string;
  textContent?: string;
  honestLabel: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  summary?: string;
  timestamp: string;
  keyTopics?: string[];
  attachments?: Array<{
    name: string;
    mimeType: string;
    kind: 'image' | 'text' | 'unsupported';
    honestLabel: string;
    previewUrl?: string;
  }>;
  isError?: boolean;
}

export interface ChatConversation {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface LeoMemorySoul {
  soul: string;
  memory: string;
  updatedAt: string;
}
