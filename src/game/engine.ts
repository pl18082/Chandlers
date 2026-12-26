import { ALL_CARDS, getDeckForLocale } from '../data/decks';
import type { GameSettings, GameState, MonikersCard, Player, TeamId } from '../types';

export const CARD_MAP: Record<string, MonikersCard> = Object.fromEntries(
  ALL_CARDS.map((card) => [card.id, card]),
);

export const DEFAULT_SETTINGS: GameSettings = {
  teamAName: 'Tea',
  teamBName: 'Biscuits',
  turnSeconds: 60,
  cardsPerPlayer: 5,
  useDrafting: true,
  quickDeckSize: 36,
  allowSkip: true,
  dedicatedHost: false,
  spicyMode: false,
  language: 'en',
  deckLocale: 'en-GB',
};

export function shuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generateRoomCode(): string {
  const words = [
    'BREW', 'PINT', 'SCONE', 'CHIPS', 'CUPPA', 'CAKE', 'QUIZ', 'MIST',
    'RAIN', 'PUBS', 'TUBE', 'KEGS', 'JAM', 'TOAST', 'CRISP', 'FIVER',
  ];
  const pick = words[Math.floor(Math.random() * words.length)];
  if (pick.length === 4) return pick;
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let out = '';
  for (let i = 0; i < 4; i += 1) {
    out += letters[Math.floor(Math.random() * letters.length)];
  }
  return out;
}

export function createInitialState(
  roomCode: string,
  hostId: string,
  hostName: string,
  dedicatedHost = false,
): GameState {
  const hostPlayer: Player = {
    id: hostId,
    name: hostName.trim() || 'Host',
    team: 'A',
    isHost: true,
    connected: true,
    draftHand: [],
    draftKept: [],
    draftDone: false,
  };

  return {
    roomCode: roomCode.toUpperCase(),
    phase: 'lobby',
    round: 1,
    settings: { ...DEFAULT_SETTINGS, dedicatedHost },
    players: dedicatedHost ? {} : { [hostId]: hostPlayer },
    turnOrderA: dedicatedHost ? [] : [hostId],
    turnOrderB: [],
    nextIndexA: 0,
    nextIndexB: 0,
    activeTeam: 'A',
    activePlayerId: dedicatedHost ? null : hostId,
    masterDeck: [],
    bowl: [],
    currentCardId: null,
    turnEndsAt: null,
    turnLog: [],
    scores: { A: 0, B: 0 },
    roundScores: [],
    updatedAt: Date.now(),
  };
}

export function setDedicatedHostMode(
  state: GameState,
  hostId: string,
  hostName: string,
  dedicatedHost: boolean,
): GameState {
  if (state.phase !== 'lobby') return state;
  const nextPlayers = { ...state.players };
  if (dedicatedHost) {
    delete nextPlayers[hostId];
  } else if (!nextPlayers[hostId]) {
    const countA = Object.values(nextPlayers).filter((p) => p.team === 'A').length;
    const countB = Object.values(nextPlayers).filter((p) => p.team === 'B').length;
    nextPlayers[hostId] = {
      id: hostId,
      name: hostName.trim() || 'Host',
      team: countA <= countB ? 'A' : 'B',
      isHost: true,
      connected: true,
      draftHand: [],
      draftKept: [],
      draftDone: false,
    };
  }
  return rebuildTurnOrders({
    ...state,
    settings: { ...state.settings, dedicatedHost },
    players: nextPlayers,
    updatedAt: Date.now(),
  });
}

function rebuildTurnOrders(state: GameState): GameState {
  const all = Object.values(state.players);
  const existingA = state.turnOrderA.filter((id) => state.players[id]?.team === 'A');
  const existingB = state.turnOrderB.filter((id) => state.players[id]?.team === 'B');

  for (const p of all) {
    if (p.team === 'A' && !existingA.includes(p.id)) existingA.push(p.id);
    if (p.team === 'B' && !existingB.includes(p.id)) existingB.push(p.id);
  }

  return {
    ...state,
    turnOrderA: existingA,
    turnOrderB: existingB,
  };
}

export function addOrReconnectPlayer(
  state: GameState,
  playerId: string,
  name: string,
  preferredTeam?: TeamId,
): GameState {
  const existing = state.players[playerId];
  if (existing) {
    return {
      ...state,
      players: {
        ...state.players,
        [playerId]: {
          ...existing,
          name: name.trim() || existing.name,
          connected: true,
        },
      },
      updatedAt: Date.now(),
    };
  }

  if (state.phase !== 'lobby') {
    // Allow late joiners only in lobby to keep deck/drafting fair,
    // or if they join mid-game, put them on the smaller team.
    const countA = Object.values(state.players).filter((p) => p.team === 'A').length;
    const countB = Object.values(state.players).filter((p) => p.team === 'B').length;
    const team: TeamId = preferredTeam ?? (countA <= countB ? 'A' : 'B');
    const newPlayer: Player = {
      id: playerId,
      name: name.trim() || 'Player',
      team,
      isHost: false,
      connected: true,
      draftHand: [],
      draftKept: [],
      draftDone: true,
    };
    return rebuildTurnOrders({
      ...state,
      players: { ...state.players, [playerId]: newPlayer },
      updatedAt: Date.now(),
    });
  }

  const countA = Object.values(state.players).filter((p) => p.team === 'A').length;
  const countB = Object.values(state.players).filter((p) => p.team === 'B').length;
  const team: TeamId = preferredTeam ?? (countA <= countB ? 'A' : 'B');

  const newPlayer: Player = {
    id: playerId,
    name: name.trim() || 'Player',
    team,
    isHost: false,
    connected: true,
    draftHand: [],
    draftKept: [],
    draftDone: false,
  };

  return rebuildTurnOrders({
    ...state,
    players: { ...state.players, [playerId]: newPlayer },
    updatedAt: Date.now(),
  });
}

export function switchPlayerTeam(state: GameState, playerId: string, team: TeamId): GameState {
  const player = state.players[playerId];
  if (!player) return state;
  return rebuildTurnOrders({
    ...state,
    players: {
      ...state.players,
      [playerId]: { ...player, team },
    },
    updatedAt: Date.now(),
  });
}

export function removePlayer(state: GameState, playerId: string): GameState {
  if (!state.players[playerId]) return state;
  const nextPlayers = { ...state.players };
  delete nextPlayers[playerId];
  return rebuildTurnOrders({
    ...state,
    players: nextPlayers,
    updatedAt: Date.now(),
  });
}

export function updateSettings(state: GameState, partial: Partial<GameSettings>): GameState {
  return {
    ...state,
    settings: { ...state.settings, ...partial },
    updatedAt: Date.now(),
  };
}

export function startGameFromLobby(state: GameState): GameState {
  const playersList = Object.values(state.players);
  if (playersList.length === 0) return state;

  const localeDeck = getDeckForLocale(state.settings.deckLocale, state.settings.spicyMode);

  // When Spicy Mode is on, interleave ~1/3 spicy cards so games actually feel cheeky
  let orderedPool: string[];
  if (state.settings.spicyMode) {
    const cleanIds = shuffle(localeDeck.filter((c) => !c.spicy).map((c) => c.id));
    const spicyIds = shuffle(localeDeck.filter((c) => c.spicy).map((c) => c.id));
    const mixed: string[] = [];
    let ci = 0;
    let si = 0;
    while (ci < cleanIds.length || si < spicyIds.length) {
      if (ci < cleanIds.length) mixed.push(cleanIds[ci++]);
      if (ci < cleanIds.length) mixed.push(cleanIds[ci++]);
      if (si < spicyIds.length) mixed.push(spicyIds[si++]);
    }
    orderedPool = mixed;
  } else {
    orderedPool = shuffle(localeDeck.map((c) => c.id));
  }

  if (!state.settings.useDrafting) {
    const deckSize = Math.min(state.settings.quickDeckSize, orderedPool.length);
    const masterDeck = shuffle(orderedPool.slice(0, deckSize));
    return prepareRound({
      ...state,
      masterDeck,
      round: 1,
      scores: { A: 0, B: 0 },
      roundScores: [],
    });
  }

  // Deal 8 cards (or cardsPerPlayer + 3) to each player
  const handSize = Math.min(state.settings.cardsPerPlayer + 3, 10);
  const updatedPlayers: Record<string, Player> = {};
  let cursor = 0;

  for (const p of playersList) {
    // Wrap if deck runs out for very large groups
    const hand: string[] = [];
    for (let i = 0; i < handSize; i += 1) {
      hand.push(orderedPool[cursor % orderedPool.length]);
      cursor += 1;
    }
    updatedPlayers[p.id] = {
      ...p,
      draftHand: shuffle(hand),
      draftKept: [],
      draftDone: false,
    };
  }

  return {
    ...state,
    phase: 'drafting',
    round: 1,
    players: updatedPlayers,
    scores: { A: 0, B: 0 },
    roundScores: [],
    updatedAt: Date.now(),
  };
}

export function submitPlayerDraft(
  state: GameState,
  playerId: string,
  keptCardIds: string[],
): GameState {
  if (state.phase !== 'drafting') return state;
  const player = state.players[playerId];
  if (!player) return state;

  const validKept = keptCardIds
    .filter((id) => player.draftHand.includes(id))
    .slice(0, state.settings.cardsPerPlayer);

  if (validKept.length < Math.min(state.settings.cardsPerPlayer, player.draftHand.length)) {
    return state;
  }

  const nextPlayers: Record<string, Player> = {
    ...state.players,
    [playerId]: {
      ...player,
      draftKept: validKept,
      draftDone: true,
    },
  };

  const allDone = Object.values(nextPlayers).every((p) => p.draftDone);
  const nextState: GameState = {
    ...state,
    players: nextPlayers,
    updatedAt: Date.now(),
  };

  if (!allDone) return nextState;

  const combined = Array.from(
    new Set(Object.values(nextPlayers).flatMap((p) => p.draftKept)),
  );
  return prepareRound({
    ...nextState,
    masterDeck: shuffle(combined),
  });
}

export function prepareRound(state: GameState): GameState {
  const rebuilt = rebuildTurnOrders(state);
  const team = rebuilt.activeTeam;
  const activePlayerId = pickNextPlayerId(rebuilt, team);

  return {
    ...rebuilt,
    phase: 'round_intro',
    bowl: shuffle(rebuilt.masterDeck),
    currentCardId: null,
    turnEndsAt: null,
    turnLog: [],
    activePlayerId,
    updatedAt: Date.now(),
  };
}

function pickNextPlayerId(state: GameState, team: TeamId): string | null {
  const order = team === 'A' ? state.turnOrderA : state.turnOrderB;
  if (order.length > 0) {
    const idx = (team === 'A' ? state.nextIndexA : state.nextIndexB) % order.length;
    return order[idx];
  }
  const fallback = team === 'A' ? state.turnOrderB : state.turnOrderA;
  return fallback[0] ?? Object.keys(state.players)[0] ?? null;
}

export function beginRoundPlay(state: GameState): GameState {
  if (state.phase !== 'round_intro') return state;
  const activePlayerId = state.activePlayerId ?? pickNextPlayerId(state, state.activeTeam);
  return {
    ...state,
    phase: 'turn_ready',
    activePlayerId,
    updatedAt: Date.now(),
  };
}

export function startTurn(state: GameState): GameState {
  if (state.phase !== 'turn_ready' && state.phase !== 'round_intro') return state;
  if (state.bowl.length === 0) {
    return finishRound(state);
  }

  const [firstCard, ...rest] = state.bowl;
  return {
    ...state,
    phase: 'turn_active',
    bowl: rest,
    currentCardId: firstCard,
    turnEndsAt: Date.now() + state.settings.turnSeconds * 1000,
    turnLog: [],
    updatedAt: Date.now(),
  };
}

export function markCardGuessed(state: GameState, cardId: string): GameState {
  if (state.phase !== 'turn_active' || state.currentCardId !== cardId) return state;

  const card = CARD_MAP[cardId];
  const pts = card ? card.points : 1;
  const nextScores = {
    ...state.scores,
    [state.activeTeam]: state.scores[state.activeTeam] + pts,
  };
  const nextLog = [...state.turnLog, { cardId, guessed: true }];

  if (state.bowl.length === 0) {
    return {
      ...state,
      phase: 'turn_review',
      currentCardId: null,
      turnEndsAt: null,
      turnLog: nextLog,
      scores: nextScores,
      updatedAt: Date.now(),
    };
  }

  const [nextCard, ...rest] = state.bowl;
  return {
    ...state,
    bowl: rest,
    currentCardId: nextCard,
    turnLog: nextLog,
    scores: nextScores,
    updatedAt: Date.now(),
  };
}

export function markCardSkipped(state: GameState, cardId: string): GameState {
  if (state.phase !== 'turn_active' || state.currentCardId !== cardId) return state;
  if (!state.settings.allowSkip) return state;

  const nextBowl = [...state.bowl, cardId];
  const [nextCard, ...rest] = nextBowl;
  return {
    ...state,
    bowl: rest,
    currentCardId: nextCard ?? null,
    turnLog: [...state.turnLog, { cardId, guessed: false }],
    updatedAt: Date.now(),
  };
}

export function endTurn(state: GameState): GameState {
  if (state.phase !== 'turn_active') return state;

  // Return unguessed current card to the bowl (shuffled or at bottom)
  const nextBowl = state.currentCardId
    ? shuffle([...state.bowl, state.currentCardId])
    : state.bowl;

  return {
    ...state,
    phase: 'turn_review',
    bowl: nextBowl,
    currentCardId: null,
    turnEndsAt: null,
    updatedAt: Date.now(),
  };
}

export function toggleTurnLogGuessed(state: GameState, index: number): GameState {
  if (state.phase !== 'turn_review') return state;
  const item = state.turnLog[index];
  if (!item) return state;

  const card = CARD_MAP[item.cardId];
  const pts = card ? card.points : 1;
  const nextGuessed = !item.guessed;
  const delta = nextGuessed ? pts : -pts;

  const nextLog = state.turnLog.map((entry, idx) =>
    idx === index ? { ...entry, guessed: nextGuessed } : entry,
  );

  // If toggled from guessed -> unguessed, put card back in bowl; if unguessed -> guessed, remove from bowl
  let nextBowl = [...state.bowl];
  if (nextGuessed) {
    const pos = nextBowl.indexOf(item.cardId);
    if (pos !== -1) nextBowl.splice(pos, 1);
  } else if (!nextBowl.includes(item.cardId)) {
    nextBowl = shuffle([...nextBowl, item.cardId]);
  }

  return {
    ...state,
    bowl: nextBowl,
    turnLog: nextLog,
    scores: {
      ...state.scores,
      [state.activeTeam]: Math.max(0, state.scores[state.activeTeam] + delta),
    },
    updatedAt: Date.now(),
  };
}

export function advanceAfterTurnReview(state: GameState): GameState {
  if (state.phase !== 'turn_review') return state;

  // Advance turn index for the team that just went
  const nextIndexA =
    state.activeTeam === 'A' ? state.nextIndexA + 1 : state.nextIndexA;
  const nextIndexB =
    state.activeTeam === 'B' ? state.nextIndexB + 1 : state.nextIndexB;

  const otherTeam: TeamId = state.activeTeam === 'A' ? 'B' : 'A';
  const otherHasPlayers =
    (otherTeam === 'A' ? state.turnOrderA : state.turnOrderB).length > 0;
  const nextTeam: TeamId = otherHasPlayers ? otherTeam : state.activeTeam;

  const updated: GameState = {
    ...state,
    nextIndexA,
    nextIndexB,
    activeTeam: nextTeam,
    turnLog: [],
  };

  if (updated.bowl.length === 0) {
    return finishRound(updated);
  }

  return {
    ...updated,
    phase: 'turn_ready',
    activePlayerId: pickNextPlayerId(updated, nextTeam),
    updatedAt: Date.now(),
  };
}

function finishRound(state: GameState): GameState {
  const roundScores = [
    ...state.roundScores,
    { round: state.round, A: state.scores.A, B: state.scores.B },
  ];

  if (state.round >= 3) {
    return {
      ...state,
      phase: 'game_over',
      roundScores,
      currentCardId: null,
      turnEndsAt: null,
      updatedAt: Date.now(),
    };
  }

  return {
    ...state,
    phase: 'round_over',
    roundScores,
    currentCardId: null,
    turnEndsAt: null,
    updatedAt: Date.now(),
  };
}

export function advanceToNextRound(state: GameState): GameState {
  if (state.phase !== 'round_over') return state;
  const nextRound = (state.round + 1) as 1 | 2 | 3;
  return prepareRound({
    ...state,
    round: nextRound,
  });
}

export function resetToLobby(state: GameState): GameState {
  const resetPlayers: Record<string, Player> = {};
  for (const [id, p] of Object.entries(state.players)) {
    resetPlayers[id] = {
      ...p,
      draftHand: [],
      draftKept: [],
      draftDone: false,
    };
  }

  return {
    ...state,
    phase: 'lobby',
    round: 1,
    players: resetPlayers,
    nextIndexA: 0,
    nextIndexB: 0,
    activeTeam: 'A',
    masterDeck: [],
    bowl: [],
    currentCardId: null,
    turnEndsAt: null,
    turnLog: [],
    scores: { A: 0, B: 0 },
    roundScores: [],
    updatedAt: Date.now(),
  };
}
