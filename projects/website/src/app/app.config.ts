import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withEnabledBlockingInitialNavigation, withInMemoryScrolling } from '@angular/router';
import { provideTngI18n } from 'tesserang';
import { provideTesseraIcons } from 'tesserang-icons';
import { routes } from './app.routes';
import { AiLinks } from './shared/ai-links';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // the optional icon pack (a separate package, tesserang-icons) so the docs can show it
    provideTesseraIcons({ baseUrl: '/icons' }),
    // the first navigation (including the lazy page chunk) finishes before the app replaces the prerendered HTML, so the page does not flash empty
    // every navigation starts at the top of the page; Back and Forward restore the old position
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }), withEnabledBlockingInitialNavigation()),
    // keeps <link rel="alternate" type="text/markdown"> in the head pointing at the current page's Markdown file
    provideAppInitializer(() => {
      inject(AiLinks);
    }),
    // language files are fetched from /i18n/<key>.json the first time a language is chosen
    provideTngI18n({
      languages: [
        { key: 'en', label: 'English' },
        { key: 'zh', label: '中文(简体)' },
        { key: 'hi', label: 'हिन्दी' },
        { key: 'es', label: 'Español' },
        { key: 'fr', label: 'Français' },
        { key: 'ar', label: 'العربية' },
        { key: 'bn', label: 'বাংলা' },
        { key: 'pt', label: 'Português' },
        { key: 'ru', label: 'Русский' },
        { key: 'ur', label: 'اردو' },
        { key: 'id', label: 'Bahasa Indonesia' },
        { key: 'de', label: 'Deutsch' },
        { key: 'ja', label: '日本語' },
        { key: 'tr', label: 'Türkçe' },
        { key: 'ko', label: '한국어' },
      ],
      defaultLanguage: 'en',
      url: (lang) => `/i18n/${lang}.json`,
    }),
  ],
};
