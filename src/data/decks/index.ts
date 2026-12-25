import type { DeckLocale, MonikersCard } from '../../types';
import { UK_CARDS } from '../cards';
import { DE_CH_CARDS } from './de-CH';
import { DE_CARDS } from './de-DE';
import { ES_CARDS } from './es-ES';
import { FR_CARDS } from './fr-FR';
import { IT_CARDS } from './it-IT';
import { PL_CARDS } from './pl-PL';

export interface LocaleOption {
  locale: DeckLocale;
  label: string;
  flag: string;
}

export const DECK_LOCALES: LocaleOption[] = [
  { locale: 'en-GB', label: 'United Kingdom (en-GB)', flag: '🇬🇧' },
  { locale: 'fr-FR', label: 'France (fr-FR)', flag: '🇫🇷' },
  { locale: 'es-ES', label: 'España (es-ES)', flag: '🇪🇸' },
  { locale: 'de-DE', label: 'Deutschland (de-DE)', flag: '🇩🇪' },
  { locale: 'de-CH', label: 'Schweiz (de-CH)', flag: '🇨🇭' },
  { locale: 'it-IT', label: 'Italia (it-IT)', flag: '🇮🇹' },
  { locale: 'pl-PL', label: 'Polska (pl-PL)', flag: '🇵🇱' },
];

export const DECKS_BY_LOCALE: Record<DeckLocale, MonikersCard[]> = {
  'en-GB': UK_CARDS,
  'fr-FR': FR_CARDS,
  'es-ES': ES_CARDS,
  'de-DE': DE_CARDS,
  'de-CH': DE_CH_CARDS,
  'it-IT': IT_CARDS,
  'pl-PL': PL_CARDS,
};

export const ALL_CARDS: MonikersCard[] = [
  ...UK_CARDS,
  ...FR_CARDS,
  ...ES_CARDS,
  ...DE_CARDS,
  ...DE_CH_CARDS,
  ...IT_CARDS,
  ...PL_CARDS,
];

export function getDeckForLocale(locale: DeckLocale): MonikersCard[] {
  return DECKS_BY_LOCALE[locale] ?? UK_CARDS;
}
