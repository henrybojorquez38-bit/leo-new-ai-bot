import React, { useState } from 'react';
import { Header } from './components/Header';
import { LeoChatWorkspace } from './components/LeoChatWorkspace';
import { NewsHub } from './components/NewsHub';
import { PersonalizedAnalysis } from './components/PersonalizedAnalysis';
import { NewsletterPublisher } from './components/NewsletterPublisher';
import { PushAndSocial } from './components/PushAndSocial';
import { SocialNewsExtractor } from './components/SocialNewsExtractor';
import { MediaStudio } from './components/MediaStudio';
import { SyncAndOffline } from './components/SyncAndOffline';
import { ThemeCustomizerModal } from './components/ThemeCustomizerModal';
import { ReadingProgressBar } from './components/ReadingProgressBar';
import { EntryAudioPlayer } from './components/EntryAudioPlayer';
import songCoverBackground from './assets/images/song_cover_background_1795654989760.jpg';

import {
  INITIAL_NEWS_ARTICLES,
  INITIAL_NEWSLETTERS,
  INITIAL_PUSH_ALERTS,
} from './data/initialNews';
import { CustomThemeSettings, LeoVoiceId, NewsArticle } from './types';
import { getSavedLeoVoiceId, saveLeoVoiceId } from './utils/leoSpeech';

export default function App() {
  const [activeTab, setActiveTab] = useState('chat');
  const [articles, setArticles] = useState(INITIAL_NEWS_ARTICLES);
  const [newsletters, setNewsletters] = useState(INITIAL_NEWSLETTERS);
  const [pushAlerts, setPushAlerts] = useState(INITIAL_PUSH_ALERTS);

  const [isOnline, setIsOnline] = useState(true);
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);

  const [selectedVoiceId, setSelectedVoiceId] = useState<LeoVoiceId>(() =>
    getSavedLeoVoiceId()
  );

  const [customBgImageUrl, setCustomBgImageUrl] = useState<string | null>(null);
  const [customEntryAudioUrl, setCustomEntryAudioUrl] = useState<string | null>(null);
  const [customSongTitle, setCustomSongTitle] = useState<string>('Echoes of the Archive');

  const [themeSettings, setThemeSettings] = useState<CustomThemeSettings>({
    mode: 'dark_twilight',
    accent: 'cyan',
    fontSize: 'normal',
    reduceEyeStrain: false,
    highContrast: false,
    autoSwitchNight: true,
  });

  const [studioArticle, setStudioArticle] = useState<NewsArticle | null>(null);
  const [pushArticle, setPushArticle] = useState<NewsArticle | null>(null);

  const handleVoiceChange = (voiceId: LeoVoiceId) => {
    setSelectedVoiceId(voiceId);
    saveLeoVoiceId(voiceId);
  };

  const handleOpenMediaStudioWithArticle = (article: NewsArticle) => {
    setStudioArticle(article);
    setActiveTab('media_studio');
  };

  const handleOpenPushModalWithArticle = (article: NewsArticle) => {
    setPushArticle(article);
    setActiveTab('push_social');
  };

  const getThemeWrapperClass = () => {
    let base =
      'min-h-screen transition-colors duration-700 font-sans newspaper-archive-bg text-[#E0E0E0] relative ';
    if (themeSettings.reduceEyeStrain) base += 'sepia-[0.05] ';
    if (themeSettings.highContrast) base += 'contrast-110 ';
    return base;
  };

  const activeBgImage = customBgImageUrl || songCoverBackground;

  return (
    <div id="leo-app-root" className={getThemeWrapperClass()}>
      {/* Full-bleed Song Cover Background Image */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#080808]">
        <img
          src={activeBgImage}
          alt="Fondo artístico de The Daily LEO"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-40 scale-[1.02]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#080808]/80 via-[#0B0B0B]/65 to-[#080808]/90" />
      </div>

      {/* Main Content Layer */}
      <div className="relative z-10">
        <Header
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          isOnline={isOnline}
          setIsOnline={setIsOnline}
          themeSettings={themeSettings}
          onOpenThemeModal={() => setIsThemeModalOpen(true)}
          breakingNews={articles.filter((a) => a.isBreaking)}
        />

        <ReadingProgressBar />

        <main className="pb-24 max-w-[1400px] mx-auto px-4 sm:px-8 pt-8">
          {activeTab === 'chat' && (
            <LeoChatWorkspace
              selectedVoiceId={selectedVoiceId}
              onChangeVoiceId={handleVoiceChange}
              onOpenNewsHub={() => setActiveTab('news')}
            />
          )}

          {activeTab === 'news' && (
            <NewsHub
              articles={articles}
              setArticles={setArticles}
              isOnline={isOnline}
              selectedVoiceId={selectedVoiceId}
              onChangeVoiceId={handleVoiceChange}
              onOpenMediaStudioWithArticle={handleOpenMediaStudioWithArticle}
              onOpenPushModalWithArticle={handleOpenPushModalWithArticle}
              onNavigateToSocialRadar={() => setActiveTab('social_radar')}
            />
          )}

          {activeTab === 'social_radar' && (
            <SocialNewsExtractor
              articles={articles}
              setArticles={setArticles}
              onOpenPushModalWithArticle={handleOpenPushModalWithArticle}
              onOpenMediaStudioWithArticle={handleOpenMediaStudioWithArticle}
              setActiveTab={setActiveTab}
              isOnline={isOnline}
            />
          )}

          {activeTab === 'analysis' && <PersonalizedAnalysis articles={articles} />}

          {activeTab === 'newsletter' && (
            <NewsletterPublisher
              newsletters={newsletters}
              setNewsletters={setNewsletters}
              articles={articles}
            />
          )}

          {activeTab === 'push_social' && (
            <PushAndSocial
              pushAlerts={pushAlerts}
              setPushAlerts={setPushAlerts}
              articles={articles}
              initialArticleToPush={pushArticle}
              onNavigateToSocialRadar={() => setActiveTab('social_radar')}
            />
          )}

          {activeTab === 'media_studio' && (
            <MediaStudio
              articles={articles}
              selectedArticleForStudio={studioArticle}
            />
          )}

          {activeTab === 'sync_offline' && (
            <SyncAndOffline
              isOnline={isOnline}
              setIsOnline={setIsOnline}
              cachedArticlesCount={articles.length}
            />
          )}
        </main>
      </div>

      {/* Entry Entrance Song (plays once on entry) */}
      <EntryAudioPlayer
        coverImageUrl={activeBgImage}
        customAudioUrl={customEntryAudioUrl}
        songTitle={customSongTitle}
      />

      {/* Theme Settings Modal */}
      <ThemeCustomizerModal
        isOpen={isThemeModalOpen}
        onClose={() => setIsThemeModalOpen(false)}
        themeSettings={themeSettings}
        setThemeSettings={setThemeSettings}
        onCustomCoverChange={setCustomBgImageUrl}
        onCustomAudioChange={(url, title) => {
          setCustomEntryAudioUrl(url);
          if (title) setCustomSongTitle(title);
        }}
      />
    </div>
  );
}
