export type AppLanguage = 'en' | 'fr' | 'es' | 'de' | 'it' | 'pl';

export type DeckLocale = 'en-GB' | 'fr-FR' | 'es-ES' | 'de-DE' | 'de-CH' | 'it-IT' | 'pl-PL';

export type CardCategory =
  | 'Telly & Film'
  | 'Food & Drink'
  | 'British Life'
  | 'Icons'
  | 'Slang & Idioms'
  | 'Places'
  | 'Culture'
  | 'Everyday Life';

export interface MonikersCard {
  id: string;
  name: string;
  category: CardCategory;
  points: 1 | 2 | 3;
  blurb: string;
  spicy?: boolean;
}

export type TeamId = 'A' | 'B';

export type GamePhase =
  | 'lobby'
  | 'drafting'
  | 'round_intro'
  | 'turn_ready'
  | 'turn_active'
  | 'turn_review'
  | 'round_over'
  | 'game_over';

export interface Player {
  id: string;
  name: string;
  team: TeamId;
  isHost: boolean;
  connected: boolean;
  draftHand: string[]; // card IDs dealt to this player
  draftKept: string[]; // card IDs chosen by this player
  draftDone: boolean;
}

export interface TurnResultItem {
  cardId: string;
  guessed: boolean;
}

export interface GameSettings {
  teamAName: string;
  teamBName: string;
  turnSeconds: number;
  cardsPerPlayer: number;
  useDrafting: boolean;
  quickDeckSize: number;
  allowSkip: boolean;
  dedicatedHost: boolean;
  spicyMode: boolean;
  language: AppLanguage;
  deckLocale: DeckLocale;
}

export interface GameState {
  roomCode: string;
  phase: GamePhase;
  round: 1 | 2 | 3;
  settings: GameSettings;
  players: Record<string, Player>;
  turnOrderA: string[];
  turnOrderB: string[];
  nextIndexA: number;
  nextIndexB: number;
  activeTeam: TeamId;
  activePlayerId: string | null;
  masterDeck: string[]; // all card IDs in the game
  bowl: string[]; // remaining card IDs in current round
  currentCardId: string | null;
  turnEndsAt: number | null; // epoch ms when turn ends
  turnLog: TurnResultItem[]; // cards seen during current/just-finished turn
  scores: {
    A: number;
    B: number;
  };
  roundScores: Array<{ round: 1 | 2 | 3; A: number; B: number }>;
  updatedAt: number;
}

export type ClientMessage =
  | { type: 'join'; playerId: string; name: string; preferredTeam?: TeamId }
  | { type: 'sync_request'; playerId: string }
  | { type: 'switch_team'; playerId: string; team: TeamId }
  | { type: 'submit_draft'; playerId: string; keptCardIds: string[] }
  | { type: 'start_turn'; playerId: string }
  | { type: 'card_guessed'; playerId: string; cardId: string }
  | { type: 'card_skipped'; playerId: string; cardId: string }
  | { type: 'end_turn_early'; playerId: string };

export type HostMessage =
  | { type: 'state'; state: GameState }
  | { type: 'kick'; reason: string };
