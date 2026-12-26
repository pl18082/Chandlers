import type { DeckLocale, MonikersCard } from '../../types';
import { UK_CARDS } from '../cards';
import { DE_CH_CARDS } from './de-CH';
import { DE_CH_EXTRA_CARDS } from './de-CH-extra';
import { DE_CARDS } from './de-DE';
import { DE_DE_EXTRA_CARDS } from './de-DE-extra';
import { UK_EXTRA_CARDS } from './en-GB-extra';
import { ES_CARDS } from './es-ES';
import { ES_EXTRA_CARDS } from './es-ES-extra';
import { FR_CARDS } from './fr-FR';
import { FR_EXTRA_CARDS } from './fr-FR-extra';
import { IT_CARDS } from './it-IT';
import { IT_EXTRA_CARDS } from './it-IT-extra';
import { PL_CARDS } from './pl-PL';
import { PL_EXTRA_CARDS } from './pl-PL-extra';
import { ALL_SPICY_CARDS, getSpicyDeckForLocale } from './spicy';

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

const EN_GB_FULL = [...UK_CARDS, ...UK_EXTRA_CARDS];
const FR_FR_FULL = [...FR_CARDS, ...FR_EXTRA_CARDS];
const ES_ES_FULL = [...ES_CARDS, ...ES_EXTRA_CARDS];
const DE_DE_FULL = [...DE_CARDS, ...DE_DE_EXTRA_CARDS];
const DE_CH_FULL = [...DE_CH_CARDS, ...DE_CH_EXTRA_CARDS];
const IT_IT_FULL = [...IT_CARDS, ...IT_EXTRA_CARDS];
const PL_PL_FULL = [...PL_CARDS, ...PL_EXTRA_CARDS];

export const DECKS_BY_LOCALE: Record<DeckLocale, MonikersCard[]> = {
  'en-GB': EN_GB_FULL,
  'fr-FR': FR_FR_FULL,
  'es-ES': ES_ES_FULL,
  'de-DE': DE_DE_FULL,
  'de-CH': DE_CH_FULL,
  'it-IT': IT_IT_FULL,
  'pl-PL': PL_PL_FULL,
};

export const ALL_CARDS: MonikersCard[] = [
  ...EN_GB_FULL,
  ...FR_FR_FULL,
  ...ES_ES_FULL,
  ...DE_DE_FULL,
  ...DE_CH_FULL,
  ...IT_IT_FULL,
  ...PL_PL_FULL,
  ...ALL_SPICY_CARDS,
];

export function getDeckForLocale(locale: DeckLocale, includeSpicy = false): MonikersCard[] {
  const base = DECKS_BY_LOCALE[locale] ?? EN_GB_FULL;
  return includeSpicy ? [...base, ...getSpicyDeckForLocale(locale)] : base;
}
