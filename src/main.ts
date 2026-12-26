import './style.css';
import QRCode from 'qrcode';
import {
  CARD_MAP,
  addOrReconnectPlayer,
  advanceAfterTurnReview,
  advanceToNextRound,
  beginRoundPlay,
  createInitialState,
  endTurn,
  generateRoomCode,
  markCardGuessed,
  markCardSkipped,
  removePlayer,
  resetToLobby,
  setDedicatedHostMode,
  startGameFromLobby,
  startTurn,
  submitPlayerDraft,
  switchPlayerTeam,
  toggleTurnLogGuessed,
  updateSettings,
} from './game/engine';
import { DECK_LOCALES } from './data/decks';
import { APP_LANGUAGES, getStrings, type UIStrings } from './i18n/translations';
import type { AppLanguage, ClientMessage, DeckLocale, GameState, Player, TeamId } from './types';
import { connectToRoom, type RoomConnection } from './utils/network';
import {
  isMuted,
  playBuzzer,
  playGotIt,
  playRoundFanfare,
  playSkip,
  playTick,
  setMuted,
  unlockAudio,
} from './utils/sound';

const PLAYER_ID_KEY = 'chandlers_player_id';
const PLAYER_NAME_KEY = 'chandlers_player_name';
const SHARED_INSTALL_SEEN_KEY = 'chandlers_shared_install_seen';
const openedFromSharedLink = new URLSearchParams(window.location.search).has('shared');

function getOrCreatePlayerId(): string {
  const existing = localStorage.getItem(PLAYER_ID_KEY);
  if (existing) return existing;
  const fresh = crypto.randomUUID ? crypto.randomUUID() : `p-${Math.random().toString(36).slice(2, 10)}`;
  localStorage.setItem(PLAYER_ID_KEY, fresh);
  return fresh;
}

const myPlayerId = getOrCreatePlayerId();
let myName = localStorage.getItem(PLAYER_NAME_KEY) || '';
let mode: 'home' | 'multiplayer' | 'passplay' = 'home';
let isHost = false;
let connection: RoomConnection | null = null;
let gameState: GameState | null = null;
let localDraftSelection = new Set<string>();
let qrDataUrl = '';
let qrRoomCode = '';
let statusError = '';
let timerInterval: number | null = null;
let lastTickSecond = -1;

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;

const appEl = document.getElementById('app')!;
const rulesDialog = document.getElementById('rules-dialog') as HTMLDialogElement;
const shareDialog = document.getElementById('share-dialog') as HTMLDialogElement;
const shareDialogBody = document.getElementById('share-dialog-body')!;
const installDialog = document.getElementById('install-dialog') as HTMLDialogElement;
const installDialogBody = document.getElementById('install-dialog-body')!;
const shareFab = document.getElementById('share-fab') as HTMLButtonElement;

// Safari fallback for <dialog closedby="any"> per Modern Web Guidance
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const outside = (e: PointerEvent, dialog: HTMLDialogElement): boolean => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  for (const dialog of [rulesDialog, shareDialog, installDialog]) {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = outside(e, dialog);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && outside(e, dialog)) dialog.close();
    });
  }
}

function getSharedHomeUrl(): string {
  const url = new URL('./', window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('shared', '1');
  return url.toString();
}

function isStandaloneInstalled(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    nav.standalone === true
  );
}

function detectPlatform(): 'ios' | 'android' | 'other' {
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
    return 'ios';
  }
  if (/Android/i.test(ua)) return 'android';
  return 'other';
}

function openShareDialog(): void {
  const shareUrl = getSharedHomeUrl();
  const shareText = 'Come play Chandlers — the 3-round international party game!';
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(shareText);
  const encodedCombined = encodeURIComponent(`${shareText} ${shareUrl}`);
  const canNativeShare = typeof navigator.share === 'function';

  shareDialogBody.innerHTML = `
    <p class="muted" style="margin:0;">
      Send Chandlers to your friends — when they open your link, they’ll get quick instructions to add it to their home screen!
    </p>
    <div class="share-url-preview">${escapeHtml(shareUrl)}</div>
    <div class="share-links-grid">
      <a class="btn btn-success share-link-btn" href="https://wa.me/?text=${encodedCombined}" target="_blank" rel="noopener noreferrer">WhatsApp</a>
      <a class="btn btn-secondary share-link-btn" href="sms:?&amp;body=${encodedCombined}">Messages / SMS</a>
      <a class="btn btn-accent share-link-btn" href="https://t.me/share/url?url=${encodedUrl}&amp;text=${encodedText}" target="_blank" rel="noopener noreferrer">Telegram</a>
      <a class="btn btn-ghost share-link-btn" href="https://twitter.com/intent/tweet?text=${encodedText}&amp;url=${encodedUrl}" target="_blank" rel="noopener noreferrer">X / Twitter</a>
      <a class="btn btn-ghost share-link-btn" href="mailto:?subject=${encodeURIComponent('Play Chandlers!')}&amp;body=${encodedCombined}">Email</a>
      <button type="button" class="btn btn-primary share-link-btn" data-share-action="copy">Copy Link</button>
    </div>
    ${
      canNativeShare
        ? '<button type="button" class="btn btn-primary btn-full" data-share-action="native">More Sharing Options…</button>'
        : ''
    }
  `;

  shareDialog.showModal();
}

function openSharedInstallDialog(): void {
  const platform = detectPlatform();
  const iosCard = `
    <div class="subpanel subpanel-cream">
      <strong>iPhone &amp; iPad (Safari)</strong>
      <ol class="install-steps">
        <li>Tap the <strong>Share</strong> button (square with an arrow pointing up).</li>
        <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
        <li>Tap <strong>Add</strong> in the top-right corner.</li>
      </ol>
    </div>
  `;
  const androidCard = `
    <div class="subpanel">
      <strong>Android (Chrome)</strong>
      ${
        deferredInstallPrompt
          ? '<button type="button" class="btn btn-success btn-full" data-install-action="prompt">Install Chandlers Now</button>'
          : ''
      }
      <ol class="install-steps">
        <li>Tap the <strong>⋮ menu</strong> in the top-right corner of Chrome.</li>
        <li>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
        <li>Confirm by tapping <strong>Install</strong>.</li>
      </ol>
    </div>
  `;

  installDialogBody.innerHTML = `
    <p class="muted" style="margin:0;">
      A friend shared <strong>Chandlers</strong> with you! Add it to your home screen so it opens like a full-screen app for your next game night.
    </p>
    <div class="stack" style="margin-block-start:10px;">
      ${platform === 'ios' ? iosCard : platform === 'android' ? androidCard : `${iosCard}${androidCard}`}
    </div>
  `;

  installDialog.showModal();
}

shareFab.addEventListener('click', () => {
  unlockAudio();
  openShareDialog();
});

shareDialog.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-share-action]');
  if (!btn) return;
  const action = btn.dataset.shareAction;
  const shareUrl = getSharedHomeUrl();
  if (action === 'copy') {
    void navigator.clipboard?.writeText(shareUrl);
    btn.textContent = 'Copied!';
    window.setTimeout(() => {
      btn.textContent = 'Copy Link';
    }, 1500);
  } else if (action === 'native' && typeof navigator.share === 'function') {
    void navigator
      .share({
        title: 'Chandlers — Party Game',
        text: 'Come play Chandlers — the 3-round international party game!',
        url: shareUrl,
      })
      .catch(() => {});
  }
});

installDialog.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-install-action="prompt"]');
  if (!btn || !deferredInstallPrompt) return;
  void deferredInstallPrompt.prompt().then(() => {
    deferredInstallPrompt = null;
    installDialog.close();
    render();
  });
});

function updateShareFabVisibility(): void {
  const phase = gameState?.phase;
  const isPlayingScreen =
    mode !== 'home' &&
    Boolean(gameState) &&
    (phase === 'turn_ready' || phase === 'turn_active' || phase === 'turn_review');
  shareFab.hidden = isPlayingScreen;
  shareFab.classList.toggle('is-raised', mode !== 'home' && phase === 'drafting');
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function t(): UIStrings {
  return getStrings(gameState?.settings.language ?? 'en');
}

function getRoundInfo(round: 1 | 2 | 3): { title: string; rule: string } {
  const s = t();
  if (round === 1) {
    return { title: s.round1Title, rule: s.round1Rule };
  }
  if (round === 2) {
    return { title: s.round2Title, rule: s.round2Rule };
  }
  return { title: s.round3Title, rule: s.round3Rule };
}

function updateAndBroadcast(next: GameState): void {
  gameState = next;
  if (mode === 'multiplayer' && isHost && connection) {
    connection.broadcastState({ type: 'state', state: next });
  }
  ensureTimerLoop();
  render();
}

function sendClientAction(msg: ClientMessage): void {
  if (mode === 'passplay' && gameState) {
    handleClientMessageOnHost(msg);
    return;
  }
  if (isHost && gameState) {
    handleClientMessageOnHost(msg);
    return;
  }
  connection?.sendToHost(msg);
}

function handleClientMessageOnHost(msg: ClientMessage): void {
  if (!gameState) return;
  switch (msg.type) {
    case 'join':
      updateAndBroadcast(addOrReconnectPlayer(gameState, msg.playerId, msg.name, msg.preferredTeam));
      break;
    case 'sync_request':
      if (connection && isHost) {
        connection.broadcastState({ type: 'state', state: gameState });
      }
      break;
    case 'switch_team':
      updateAndBroadcast(switchPlayerTeam(gameState, msg.playerId, msg.team));
      break;
    case 'submit_draft':
      updateAndBroadcast(submitPlayerDraft(gameState, msg.playerId, msg.keptCardIds));
      break;
    case 'start_turn':
      if (gameState.activePlayerId === msg.playerId || mode === 'passplay') {
        playRoundFanfare();
        updateAndBroadcast(startTurn(gameState));
      }
      break;
    case 'card_guessed':
      if (gameState.activePlayerId === msg.playerId || mode === 'passplay') {
        playGotIt();
        updateAndBroadcast(markCardGuessed(gameState, msg.cardId));
      }
      break;
    case 'card_skipped':
      if (gameState.activePlayerId === msg.playerId || mode === 'passplay') {
        playSkip();
        updateAndBroadcast(markCardSkipped(gameState, msg.cardId));
      }
      break;
    case 'end_turn_early':
      if (gameState.activePlayerId === msg.playerId || mode === 'passplay') {
        playBuzzer();
        updateAndBroadcast(endTurn(gameState));
      }
      break;
  }
}

function ensureTimerLoop(): void {
  if (timerInterval !== null) {
    window.clearInterval(timerInterval);
    timerInterval = null;
  }
  if (!gameState || gameState.phase !== 'turn_active' || !gameState.turnEndsAt) {
    lastTickSecond = -1;
    return;
  }

  timerInterval = window.setInterval(() => {
    if (!gameState || gameState.phase !== 'turn_active' || !gameState.turnEndsAt) {
      if (timerInterval !== null) window.clearInterval(timerInterval);
      timerInterval = null;
      return;
    }

    const msLeft = Math.max(0, gameState.turnEndsAt - Date.now());
    const secLeft = Math.ceil(msLeft / 1000);

    if (secLeft !== lastTickSecond) {
      lastTickSecond = secLeft;
      if (secLeft > 0 && secLeft <= 5 && (isHost || gameState.activePlayerId === myPlayerId)) {
        playTick();
      }
    }

    const timerEl = document.getElementById('turn-timer-num');
    const barEl = document.getElementById('turn-timer-bar');
    if (timerEl) {
      timerEl.textContent = `${secLeft}s`;
      timerEl.classList.toggle('urgent', secLeft <= 10);
    }
    if (barEl) {
      const pct = Math.max(0, Math.min(100, (msLeft / (gameState.settings.turnSeconds * 1000)) * 100));
      barEl.style.width = `${pct}%`;
    }

    if (msLeft <= 0 && (isHost || mode === 'passplay')) {
      playBuzzer();
      updateAndBroadcast(endTurn(gameState));
    }
  }, 150);
}

async function ensureQrCode(roomCode: string): Promise<void> {
  if (qrRoomCode === roomCode && qrDataUrl) return;
  qrRoomCode = roomCode;
  const joinUrl = new URL(window.location.href);
  joinUrl.searchParams.set('room', roomCode);
  try {
    qrDataUrl = await QRCode.toDataURL(joinUrl.toString(), {
      width: 240,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    });
    if (gameState?.phase === 'lobby') render();
  } catch {
    qrDataUrl = '';
  }
}

function hostRoom(playerName: string, dedicatedHost = false): void {
  unlockAudio();
  statusError = '';
  myName = playerName.trim() || 'Host';
  localStorage.setItem(PLAYER_NAME_KEY, myName);

  const code = generateRoomCode();
  mode = 'multiplayer';
  isHost = true;
  localDraftSelection.clear();
  gameState = createInitialState(code, myPlayerId, myName, dedicatedHost);

  connection?.leave();
  connection = connectToRoom(code, true, {
    onClientMessage: (msg) => {
      handleClientMessageOnHost(msg);
    },
    onPeerJoin: (peerId) => {
      if (gameState) {
        connection?.sendToPeer({ type: 'state', state: gameState }, peerId);
      }
    },
  });

  const url = new URL(window.location.href);
  url.searchParams.set('room', code);
  window.history.replaceState({}, '', url.toString());

  void ensureQrCode(code);
  render();
}

function joinRoomAsClient(roomCode: string, playerName: string): void {
  unlockAudio();
  const cleanCode = roomCode.trim().toUpperCase();
  if (cleanCode.length < 3) {
    statusError = 'Please enter a valid room code.';
    render();
    return;
  }

  statusError = '';
  myName = playerName.trim() || 'Player';
  localStorage.setItem(PLAYER_NAME_KEY, myName);

  mode = 'multiplayer';
  isHost = false;
  localDraftSelection.clear();
  gameState = null;

  connection?.leave();
  connection = connectToRoom(cleanCode, false, {
    onHostMessage: (msg) => {
      if (msg.type === 'state') {
        const prevPhase = gameState?.phase;
        gameState = msg.state;
        if (prevPhase !== gameState.phase && gameState.phase === 'drafting') {
          localDraftSelection.clear();
        }
        ensureTimerLoop();
        render();
      }
    },
    onPeerJoin: () => {
      connection?.sendToHost({ type: 'join', playerId: myPlayerId, name: myName });
    },
  });

  // Also send join after a brief delay in case peer already connected
  window.setTimeout(() => {
    connection?.sendToHost({ type: 'join', playerId: myPlayerId, name: myName });
  }, 600);

  render();
}

function startPassAndPlay(): void {
  unlockAudio();
  statusError = '';
  mode = 'passplay';
  isHost = true;
  connection?.leave();
  connection = null;

  let state = createInitialState('LOCAL', myPlayerId, 'Host', true);
  state = updateSettings(state, { useDrafting: false });
  gameState = state;
  render();
}

function addLocalPlayerFromInput(): void {
  if (!gameState || mode !== 'passplay') return;
  const input = document.getElementById('new-player-name') as HTMLInputElement | null;
  const name = input?.value.trim() || '';
  if (!name) return;
  const localId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  updateAndBroadcast(addOrReconnectPlayer(gameState, localId, name));
  window.requestAnimationFrame(() => {
    const nextInput = document.getElementById('new-player-name') as HTMLInputElement | null;
    nextInput?.focus();
  });
}

function renderPlayerChip(p: Player, canDrag: boolean, canRemove: boolean): string {
  const isMe = mode === 'multiplayer' && p.id === myPlayerId;
  const cls = `chip ${isMe ? 'is-me' : ''} ${canDrag ? 'chip-draggable' : ''}`.trim();
  const dragAttr = canDrag ? `data-drag-player-id="${escapeHtml(p.id)}"` : '';
  return `<span class="${cls}" ${dragAttr}>${
    canDrag ? '<span class="chip-grip" aria-hidden="true">⋮⋮</span>' : ''
  }${escapeHtml(p.name)}${p.isHost && mode === 'multiplayer' ? ' ★' : ''}${
    canRemove
      ? `<button type="button" class="chip-remove" data-action="remove-player" data-player-id="${escapeHtml(p.id)}" aria-label="Remove ${escapeHtml(p.name)}">×</button>`
      : ''
  }</span>`;
}

function leaveGame(): void {
  connection?.leave();
  connection = null;
  gameState = null;
  mode = 'home';
  isHost = false;
  localDraftSelection.clear();
  if (timerInterval !== null) {
    window.clearInterval(timerInterval);
    timerInterval = null;
  }
  const url = new URL(window.location.href);
  url.searchParams.delete('room');
  window.history.replaceState({}, '', url.toString());
  render();
}

// Re-sync when mobile browser wakes from sleep / tab switch
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && mode === 'multiplayer' && !isHost && connection) {
    connection.sendToHost({ type: 'sync_request', playerId: myPlayerId });
  }
});

function renderTopBar(compact = false): string {
  const s = t();
  const roomBadge = gameState ? `${s.room} ${escapeHtml(gameState.roomCode)}` : s.edition;
  if (compact && gameState) {
    return `
      <header class="topbar topbar--compact">
        <div class="brand">
          <img class="brand-logo" src="./icons/icon-192.png" alt="" width="34" height="34" style="inline-size:34px;block-size:34px;" />
          <div class="brand-text">
            <h1 class="brand-title" style="font-size:1.05rem;">Chandlers</h1>
            <p class="brand-sub">${roomBadge}</p>
          </div>
        </div>
        <button type="button" class="btn btn-exit" style="min-block-size:40px;padding:6px 12px;font-size:0.84rem;" data-action="leave-game">${s.exit}</button>
      </header>
    `;
  }

  return `
    <header class="topbar">
      <div class="brand">
        <img class="brand-logo" src="./icons/icon-192.png" alt="" width="40" height="40" />
        <div class="brand-text">
          <h1 class="brand-title">Chandlers</h1>
          <p class="brand-sub">${roomBadge}</p>
        </div>
      </div>
      <div class="topbar-actions">
        ${deferredInstallPrompt ? `<button type="button" class="btn btn-primary" data-action="install-app">${s.install}</button>` : ''}
        <button type="button" class="btn btn-ghost" data-action="toggle-mute" aria-label="Toggle sound">
          ${isMuted() ? `🔇 ${s.muted}` : `🔊 ${s.sound}`}
        </button>
        <button type="button" class="btn btn-ghost" data-action="open-rules">${s.rules}</button>
        ${gameState ? `<button type="button" class="btn btn-exit" data-action="leave-game">${s.exit}</button>` : ''}
      </div>
    </header>
  `;
}

function renderScoreboard(state: GameState): string {
  const s = t();
  const roundLabel = `${s.roundOf(state.round)}`;
  return `
    <section class="scoreboard" aria-label="Scoreboard">
      <div class="score-pill team-a ${state.activeTeam === 'A' ? 'active-turn' : ''}">
        <span class="score-team-name">${escapeHtml(state.settings.teamAName)}</span>
        <span class="score-num">${state.scores.A}</span>
      </div>
      <div class="round-badge">
        <strong>${roundLabel}</strong>
        <span>${s.cardsLeftBadge(state.bowl.length)}</span>
      </div>
      <div class="score-pill team-b ${state.activeTeam === 'B' ? 'active-turn' : ''}">
        <span class="score-team-name">${escapeHtml(state.settings.teamBName)}</span>
        <span class="score-num">${state.scores.B}</span>
      </div>
    </section>
  `;
}

function renderHome(): string {
  const urlRoom = (new URLSearchParams(window.location.search).get('room') || '').toUpperCase();
  const hasInvite = urlRoom.length >= 3;

  const joinCard = `
    <div class="subpanel ${hasInvite ? 'subpanel-cream' : ''}">
      <strong>${hasInvite ? `Join Room ${escapeHtml(urlRoom)}` : 'Join a Room'}</strong>
      <input
        id="room-code-input"
        class="input input-code"
        type="text"
        maxlength="6"
        autocapitalize="characters"
        enterkeyhint="go"
        placeholder="BREW"
        value="${escapeHtml(urlRoom)}"
      />
      <button type="button" class="btn ${hasInvite ? 'btn-primary' : 'btn-secondary'} btn-full" data-action="join-room">Join Game</button>
    </div>
  `;

  const hostCard = `
    <div class="subpanel">
      <strong>Start a New Room</strong>
      <span class="muted">Play on your own phone, or use an iPad as a dedicated tabletop scoreboard.</span>
      <button type="button" class="btn ${hasInvite ? 'btn-secondary' : 'btn-primary'} btn-full" data-action="host-room">Host &amp; Play</button>
      <button type="button" class="btn btn-accent btn-full" data-action="host-display">iPad / Display Host</button>
    </div>
  `;

  return `
    ${renderTopBar()}
    ${statusError ? `<div class="error-banner">${escapeHtml(statusError)}</div>` : ''}
    <section class="panel">
      <div class="stack" style="gap:4px;">
        <h2 class="section-heading">${hasInvite ? 'You’ve been invited to play!' : 'Play together on Android &amp; iOS'}</h2>
        <p class="muted" style="margin:0;">
          ${
            hasInvite
              ? 'Enter your name below and tap Join Game to jump straight into the room.'
              : 'Host on an iPad or phone, then let everyone scan the QR code or enter the 4-letter room code.'
          }
        </p>
      </div>
      <div class="field">
        <label for="player-name-input">Your Name</label>
        <input
          id="player-name-input"
          class="input"
          type="text"
          maxlength="20"
          autocomplete="name"
          enterkeyhint="done"
          placeholder="e.g. Jamie"
          value="${escapeHtml(myName)}"
        />
      </div>
      <div class="split">
        ${hasInvite ? `${joinCard}${hostCard}` : `${hostCard}${joinCard}`}
      </div>
    </section>

    <section class="panel">
      <div class="stack" style="gap:6px;">
        <h2 class="section-heading">Playing on one device?</h2>
        <p class="muted" style="margin:0;">Pass a single iPad or phone around the room.</p>
      </div>
      <button type="button" class="btn btn-secondary btn-full" data-action="pass-play">Pass &amp; Play</button>
    </section>
  `;
}

function renderConnecting(): string {
  const code = connection?.roomCode || '';
  return `
    ${renderTopBar()}
    <section class="panel" style="text-align:center; padding:28px 18px;" role="status" aria-live="polite">
      <div class="spinner" aria-hidden="true"></div>
      <h2 class="section-heading" style="font-size:1.3rem;">Connecting to room ${escapeHtml(code)}…</h2>
      <p class="muted" style="margin:0;">Joining as <strong>${escapeHtml(myName || 'Player')}</strong>. Make sure the host still has the room open.</p>
      <div class="split" style="margin-block-start:4px;">
        <button type="button" class="btn btn-secondary btn-full" data-action="retry-join">Retry Connection</button>
        <button type="button" class="btn btn-ghost btn-full" data-action="leave-game">Back</button>
      </div>
    </section>
  `;
}

function renderLobby(state: GameState): string {
  const s = t();
  const players = Object.values(state.players);
  const teamA = players.filter((p) => p.team === 'A');
  const teamB = players.filter((p) => p.team === 'B');
  const me = state.players[myPlayerId];
  const smallTeamWarning = teamA.length < 3 || teamB.length < 3;
  const activeLocaleObj = DECK_LOCALES.find((l) => l.locale === state.settings.deckLocale) ?? DECK_LOCALES[0];
  const activeLangObj = APP_LANGUAGES.find((l) => l.code === state.settings.language) ?? APP_LANGUAGES[0];

  if (mode === 'multiplayer' && isHost) {
    void ensureQrCode(state.roomCode);
  }

  return `
    ${renderTopBar()}
    ${
      mode === 'multiplayer'
        ? `<section class="room-hero">
            <div class="stack" style="gap:6px;">
              <span class="muted">${s.roomCodeSub}</span>
              <div class="room-code-big">${escapeHtml(state.roomCode)}</div>
              <button type="button" class="btn btn-ghost" data-action="copy-link">${s.copyLink}</button>
            </div>
            ${qrDataUrl ? `<div class="qr-box"><img src="${qrDataUrl}" alt="QR code to join room ${escapeHtml(state.roomCode)}" /></div>` : ''}
          </section>`
        : ''
    }

    <section class="panel">
      <h2 class="section-heading">${s.teams}</h2>
      ${
        mode === 'passplay'
          ? `<div class="add-player-row">
              <input id="new-player-name" class="input" type="text" maxlength="20" enterkeyhint="done" placeholder="${escapeHtml(s.addPlayerPlaceholder)}" />
              <button type="button" class="btn btn-primary" data-action="add-local-player">${s.addPlayerBtn}</button>
            </div>`
          : ''
      }
      <div class="split">
        <div class="team-card team-a" data-drop-team="A">
          <div class="row" style="justify-content:space-between;">
            <strong>${escapeHtml(state.settings.teamAName)} (${teamA.length})</strong>
            ${
              me && me.team !== 'A' && mode === 'multiplayer'
                ? `<button type="button" class="btn btn-ghost" data-action="join-team-a">${s.joinTeam}</button>`
                : ''
            }
          </div>
          <div class="player-chips">
            ${teamA.map((p) => renderPlayerChip(p, isHost, mode === 'passplay')).join('') || `<span class="muted">${s.noPlayersYet}</span>`}
          </div>
        </div>

        <div class="team-card team-b" data-drop-team="B">
          <div class="row" style="justify-content:space-between;">
            <strong>${escapeHtml(state.settings.teamBName)} (${teamB.length})</strong>
            ${
              me && me.team !== 'B' && mode === 'multiplayer'
                ? `<button type="button" class="btn btn-ghost" data-action="join-team-b">${s.joinTeam}</button>`
                : ''
            }
          </div>
          <div class="player-chips">
            ${teamB.map((p) => renderPlayerChip(p, isHost, mode === 'passplay')).join('') || `<span class="muted">${s.noPlayersYet}</span>`}
          </div>
        </div>
      </div>
      ${
        isHost && players.length > 0
          ? `<p class="muted" style="margin:0;">${s.dragTip}</p>`
          : ''
      }
      ${
        smallTeamWarning && mode === 'multiplayer'
          ? `<p class="muted" style="margin:0;">${s.teamTip}</p>`
          : ''
      }
    </section>

    <section class="panel">
      <h2 class="section-heading">${s.gameSetup}</h2>
      ${
        isHost
          ? `
            <div class="split">
              <div class="field">
                <label for="app-language">${s.appLanguage}</label>
                <select id="app-language" class="input">
                  ${APP_LANGUAGES.map(
                    (lang) => `<option value="${lang.code}" ${state.settings.language === lang.code ? 'selected' : ''}>${escapeHtml(lang.label)}</option>`,
                  ).join('')}
                </select>
              </div>
              <div class="field">
                <label for="deck-locale">${s.cardLocale}</label>
                <select id="deck-locale" class="input">
                  ${DECK_LOCALES.map(
                    (loc) => `<option value="${loc.locale}" ${state.settings.deckLocale === loc.locale ? 'selected' : ''}>${loc.flag} ${escapeHtml(loc.label)}</option>`,
                  ).join('')}
                </select>
              </div>
            </div>
            <div class="split">
              <div class="field">
                <label for="team-a-name">${s.teamAName}</label>
                <input id="team-a-name" class="input" type="text" maxlength="16" value="${escapeHtml(state.settings.teamAName)}" />
              </div>
              <div class="field">
                <label for="team-b-name">${s.teamBName}</label>
                <input id="team-b-name" class="input" type="text" maxlength="16" value="${escapeHtml(state.settings.teamBName)}" />
              </div>
            </div>
            <div class="split">
              <div class="field">
                <label for="host-mode">${s.hostDevice}</label>
                <select id="host-mode" class="input">
                  <option value="player" ${!state.settings.dedicatedHost ? 'selected' : ''}>${s.hostPlay}</option>
                  <option value="display" ${state.settings.dedicatedHost ? 'selected' : ''}>${s.hostDisplay}</option>
                </select>
              </div>
              <div class="field">
                <label for="turn-seconds">${s.turnTimer}</label>
                <select id="turn-seconds" class="input">
                  <option value="45" ${state.settings.turnSeconds === 45 ? 'selected' : ''}>45 ${s.seconds}</option>
                  <option value="60" ${state.settings.turnSeconds === 60 ? 'selected' : ''}>60 ${s.seconds}</option>
                  <option value="90" ${state.settings.turnSeconds === 90 ? 'selected' : ''}>90 ${s.seconds}</option>
                </select>
              </div>
            </div>
            <div class="split">
              <div class="field">
                <label for="deck-mode">${s.deckSetup}</label>
                <select id="deck-mode" class="input">
                  <option value="draft" ${state.settings.useDrafting ? 'selected' : ''}>${s.draftOption(state.settings.cardsPerPlayer)}</option>
                  <option value="quick30" ${!state.settings.useDrafting && state.settings.quickDeckSize === 30 ? 'selected' : ''}>${s.quickOption(30)}</option>
                  <option value="quick45" ${!state.settings.useDrafting && state.settings.quickDeckSize === 45 ? 'selected' : ''}>${s.quickOption(45)}</option>
                </select>
              </div>
              <div class="field">
                <label for="spicy-mode">${s.spicyModeLabel}</label>
                <select id="spicy-mode" class="input">
                  <option value="off" ${!state.settings.spicyMode ? 'selected' : ''}>${s.spicyOffOption}</option>
                  <option value="on" ${state.settings.spicyMode ? 'selected' : ''}>${s.spicyOnOption}</option>
                </select>
              </div>
            </div>
            <button type="button" class="btn btn-primary btn-full" data-action="start-game" ${players.length === 0 ? 'disabled' : ''}>
              ${state.settings.useDrafting ? s.dealCards : s.startRound1}
            </button>
          `
          : `
            <div class="subpanel">
              <div class="row" style="justify-content:space-between;">
                <span class="muted">${s.appLanguage}</span>
                <strong>${escapeHtml(activeLangObj.label)}</strong>
              </div>
              <div class="row" style="justify-content:space-between;">
                <span class="muted">${s.cardLocale}</span>
                <strong>${activeLocaleObj.flag} ${escapeHtml(activeLocaleObj.label)}</strong>
              </div>
              <div class="row" style="justify-content:space-between;">
                <span class="muted">${s.turnTimer}</span>
                <strong>${state.settings.turnSeconds} ${s.seconds}</strong>
              </div>
              <div class="row" style="justify-content:space-between;">
                <span class="muted">${s.deckSetup}</span>
                <strong>${state.settings.useDrafting ? s.draftOption(state.settings.cardsPerPlayer) : s.quickOption(state.settings.quickDeckSize)}</strong>
              </div>
              <div class="row" style="justify-content:space-between;">
                <span class="muted">${s.spicyModeLabel}</span>
                <strong>${state.settings.spicyMode ? s.spicyOnOption : s.spicyOffOption}</strong>
              </div>
            </div>
            <p class="muted" style="text-align:center; margin:0;">${s.waitingHostStart}</p>
          `
      }
    </section>
  `;
}

function renderDrafting(state: GameState): string {
  const s = t();
  const me = state.players[myPlayerId];
  const allPlayers = Object.values(state.players);
  const doneCount = allPlayers.filter((p) => p.draftDone).length;

  if (!me && isHost && state.settings.dedicatedHost) {
    return `
      ${renderTopBar()}
      <section class="panel" style="text-align:center;">
        <h2 class="section-heading" style="font-size:1.6rem;">${s.playersPickingTitle}</h2>
        <p class="muted" style="margin:0; font-size:1.05rem;">${s.playersReadyCount(doneCount, allPlayers.length)}</p>
        <div class="player-chips" style="justify-content:center;">
          ${allPlayers
            .map((p) => `<span class="chip ${p.draftDone ? 'chip-team-b' : ''}" style="font-size:1rem; padding:8px 14px;">${p.draftDone ? '✓' : '…'} ${escapeHtml(p.name)}</span>`)
            .join('')}
        </div>
        <div class="stack" style="gap:6px;">
          <button type="button" class="btn btn-secondary btn-full" data-action="force-start-round">${s.startReadyNow}</button>
          <span class="muted" style="font-size:0.84rem;">${s.unfinishedWarning}</span>
        </div>
      </section>
    `;
  }

  if (!me) return renderConnecting();
  const target = Math.min(state.settings.cardsPerPlayer, me.draftHand.length);

  if (me.draftDone) {
    return `
      ${renderTopBar()}
      <section class="panel" style="text-align:center;">
        <h2 class="section-heading" style="font-size:1.35rem;">${s.cardsLockedIn}</h2>
        <p class="muted" style="margin:0;">${s.waitingDraft(doneCount, allPlayers.length)}</p>
        <div class="player-chips" style="justify-content:center;">
          ${allPlayers
            .map((p) => `<span class="chip ${p.draftDone ? 'chip-team-b' : ''}">${p.draftDone ? '✓' : '…'} ${escapeHtml(p.name)}</span>`)
            .join('')}
        </div>
        ${
          isHost
            ? `
              <div class="stack" style="gap:6px;">
                <button type="button" class="btn btn-secondary btn-full" data-action="force-start-round">${s.startReadyNow}</button>
                <span class="muted" style="font-size:0.82rem;">${s.unfinishedWarning}</span>
              </div>
            `
            : ''
        }
      </section>
    `;
  }

  return `
    ${renderTopBar()}
    <section class="panel">
      <div class="stack" style="gap:4px;">
        <h2 class="section-heading">${s.pickCardsTitle(target)}</h2>
        <p class="muted" style="margin:0;">${s.pickCardsSub(target)}</p>
      </div>

      <div class="draft-grid">
        ${me.draftHand
          .map((id) => {
            const c = CARD_MAP[id];
            if (!c) return '';
            const selected = localDraftSelection.has(id);
            return `
              <button type="button" class="draft-card ${selected ? 'selected' : ''} ${c.spicy ? 'is-spicy' : ''}" data-action="toggle-draft" data-card-id="${id}">
                <div class="card-meta">
                  <span>${selected ? '✓ ' : ''}${escapeHtml(c.category)}</span>
                  <span class="row" style="gap:4px;">
                    ${c.spicy ? `<span class="spicy-pill">${s.spicyTag}</span>` : ''}
                    <span class="points-pill">${c.points} pt${c.points > 1 ? 's' : ''}</span>
                  </span>
                </div>
                <strong style="font-size:1.05rem;">${escapeHtml(c.name)}</strong>
                <span style="font-size:0.85rem; color:var(--card-muted);">${escapeHtml(c.blurb)}</span>
              </button>
            `;
          })
          .join('')}
      </div>
    </section>

    <div class="sticky-bar">
      <span class="points-pill" style="flex-shrink:0;">${localDraftSelection.size} / ${target}</span>
      <button
        type="button"
        class="btn btn-success btn-full"
        data-action="submit-draft"
        ${localDraftSelection.size !== target ? 'disabled' : ''}
      >
        ${s.putCardsInBowl(target)}
      </button>
    </div>
  `;
}

function renderRoundIntro(state: GameState): string {
  const s = t();
  const info = getRoundInfo(state.round);
  const activePlayer = state.activePlayerId ? state.players[state.activePlayerId] : null;
  const teamName = state.activeTeam === 'A' ? state.settings.teamAName : state.settings.teamBName;

  return `
    ${renderTopBar()}
    ${renderScoreboard(state)}
    <section class="panel" style="text-align:center;">
      <div class="subpanel subpanel-cream">
        <span class="muted" style="text-transform:uppercase;letter-spacing:0.08em;font-size:0.78rem;">${s.roundOf(state.round)}</span>
        <h2 style="margin:0; font-size:1.6rem;">${escapeHtml(info.title)}</h2>
        <p style="font-size:1.05rem; font-weight:700; margin:0;">${escapeHtml(info.rule)}</p>
      </div>
      <div class="row" style="justify-content:center;">
        <span class="chip">${s.cardsInBowlChip(state.bowl.length)}</span>
        <span class="chip ${state.activeTeam === 'A' ? 'chip-team-a' : 'chip-team-b'}">
          ${s.firstUp}: ${escapeHtml(activePlayer?.name || 'Team')} (${escapeHtml(teamName)})
        </span>
      </div>
      ${
        isHost
          ? `<button type="button" class="btn btn-primary btn-full" data-action="begin-round">${s.letsGo}</button>`
          : `<p class="muted" style="margin:0;">${s.waitingRoundStart}</p>`
      }
    </section>
  `;
}

function renderTurnReady(state: GameState): string {
  const s = t();
  const activePlayer = state.activePlayerId ? state.players[state.activePlayerId] : null;
  const teamName = state.activeTeam === 'A' ? state.settings.teamAName : state.settings.teamBName;
  const isMyTurn = mode === 'passplay' || state.activePlayerId === myPlayerId;
  const info = getRoundInfo(state.round);
  const teamTint = state.activeTeam === 'A' ? 'panel-team-a' : 'panel-team-b';

  return `
    ${renderTopBar()}
    ${renderScoreboard(state)}
    <section class="panel ${teamTint}" style="text-align:center;">
      <span class="muted" style="text-transform:uppercase;letter-spacing:0.06em;font-size:0.8rem;">${escapeHtml(info.title)}</span>
      <h2 style="margin:0; font-size:1.7rem;">
        ${
          mode === 'passplay'
            ? s.passToPlayer(activePlayer?.name || teamName, teamName)
            : isMyTurn
              ? s.yourTurn
              : s.playersTurn(activePlayer?.name || 'Player')
        }
      </h2>
      <div class="subpanel" style="background:var(--candy-white);">
        <strong style="font-size:0.9rem;">${escapeHtml(info.rule)}</strong>
        <span class="muted" style="font-size:0.85rem;">${escapeHtml(teamName)} · ${state.settings.turnSeconds}s · ${s.cardsLeftInDeck(state.bowl.length)}</span>
      </div>
      ${
        isMyTurn
          ? `<button type="button" class="btn btn-primary btn-full" data-action="start-turn">${s.startTurn}</button>`
          : `<p class="muted" style="margin:0;">${s.getReadyGuess(teamName)}</p>`
      }
    </section>
  `;
}

function renderTurnActive(state: GameState): string {
  const s = t();
  const activePlayer = state.activePlayerId ? state.players[state.activePlayerId] : null;
  const teamName = state.activeTeam === 'A' ? state.settings.teamAName : state.settings.teamBName;
  const isDisplayHost = isHost && state.settings.dedicatedHost && mode === 'multiplayer';
  const isMyTurn = !isDisplayHost && (mode === 'passplay' || state.activePlayerId === myPlayerId);
  const msLeft = state.turnEndsAt ? Math.max(0, state.turnEndsAt - Date.now()) : 0;
  const secLeft = Math.ceil(msLeft / 1000);
  const pct = Math.max(0, Math.min(100, (msLeft / (state.settings.turnSeconds * 1000)) * 100));
  const card = state.currentCardId ? CARD_MAP[state.currentCardId] : null;
  const guessedThisTurn = state.turnLog.filter((i) => i.guessed).length;

  return `
    ${renderTopBar(true)}
    ${renderScoreboard(state)}
    <section class="panel turn-panel">
      <div class="stack" style="gap:6px;">
        ${
          mode === 'passplay' && activePlayer
            ? `<div class="row" style="justify-content:center;">
                <span class="chip ${state.activeTeam === 'A' ? 'chip-team-a' : 'chip-team-b'}">${escapeHtml(activePlayer.name)} · ${escapeHtml(teamName)}</span>
              </div>`
            : ''
        }
        <div id="turn-timer-num" class="timer-big ${secLeft <= 10 ? 'urgent' : ''}">${secLeft}s</div>
        <div class="timer-bar-wrap">
          <div id="turn-timer-bar" class="timer-bar" style="width:${pct}%"></div>
        </div>
      </div>

      ${
        isMyTurn && card
          ? `
            <div class="moniker-card ${card.spicy ? 'is-spicy' : ''}">
              <div class="card-meta">
                <span>${escapeHtml(card.category)}</span>
                <span class="row" style="gap:6px;">
                  ${card.spicy ? `<span class="spicy-pill">${s.spicyTag}</span>` : ''}
                  <span class="points-pill">${card.points} pt${card.points > 1 ? 's' : ''}</span>
                </span>
              </div>
              <div class="card-title">${escapeHtml(card.name)}</div>
              <p class="card-blurb">${escapeHtml(card.blurb)}</p>
            </div>
            <div class="turn-actions">
              <button type="button" class="btn btn-secondary" data-action="skip-card" data-card-id="${card.id}">${s.skip}</button>
              <button type="button" class="btn btn-success" data-action="got-card" data-card-id="${card.id}">${s.gotIt}</button>
            </div>
          `
          : isDisplayHost
            ? `
              <div class="display-turn-banner ${state.activeTeam === 'A' ? 'team-a' : 'team-b'}">
                <span class="muted" style="text-transform:uppercase;letter-spacing:0.08em;font-size:0.9rem;">${s.nowGivingClues}</span>
                <h2 class="display-player-name">${escapeHtml(activePlayer?.name || 'Player')}</h2>
                <div class="display-stats-row">
                  <span class="display-stat-pill">${escapeHtml(teamName)}</span>
                  <span class="display-stat-pill">${s.guessedLabel}: ${guessedThisTurn}</span>
                  <span class="display-stat-pill">${s.cardsLeftLabel}: ${state.bowl.length}</span>
                </div>
              </div>
            `
            : `
              <div class="subpanel" style="text-align:center; padding:24px 16px; margin-block:auto;">
                <h2 style="margin:0;">${escapeHtml(s.givingClues(activePlayer?.name || 'Player'))}</h2>
                <p class="muted" style="margin:0;">${escapeHtml(s.shoutGuesses(teamName))}</p>
                <div class="row" style="justify-content:center; margin-block-start:4px;">
                  <span class="chip">${s.guessedLabel}: ${guessedThisTurn}</span>
                  <span class="chip chip-team-b">${s.cardsLeftLabel}: ${state.bowl.length}</span>
                </div>
              </div>
            `
      }
      ${
        isHost && !isMyTurn
          ? `<button type="button" class="btn btn-ghost" data-action="end-turn-early">${s.endTurnEarly}</button>`
          : ''
      }
    </section>
  `;
}

function renderTurnReview(state: GameState): string {
  const s = t();
  const activePlayer = state.activePlayerId ? state.players[state.activePlayerId] : null;
  const guessedItems = state.turnLog.filter((i) => i.guessed);
  const guessedPoints = guessedItems.reduce((sum, item) => sum + (CARD_MAP[item.cardId]?.points ?? 1), 0);
  const canEdit = isHost || mode === 'passplay';

  return `
    ${renderTopBar()}
    ${renderScoreboard(state)}
    <section class="panel">
      <div class="row" style="justify-content:space-between;">
        <div>
          <h2 class="section-heading" style="font-size:1.3rem;">${s.turnComplete}</h2>
          <p class="muted" style="margin:0;">
            ${escapeHtml(s.turnSummary(activePlayer?.name || 'Player', guessedItems.length, guessedPoints))}
          </p>
        </div>
      </div>

      ${
        state.turnLog.length > 0
          ? `<div class="review-list">
              ${state.turnLog
                .map((item, idx) => {
                  const card = CARD_MAP[item.cardId];
                  if (!card) return '';
                  return `
                    <div class="review-item">
                      <div>
                        <strong>${escapeHtml(card.name)}</strong>
                        <div class="muted" style="font-size:0.8rem;">${card.points} pt${card.points > 1 ? 's' : ''}</div>
                      </div>
                      <div class="row">
                        <span class="status-tag ${item.guessed ? 'guessed' : 'skipped'}">${item.guessed ? s.guessedTag : s.skippedTag}</span>
                        ${
                          canEdit
                            ? `<button type="button" class="btn btn-ghost" data-action="toggle-log" data-index="${idx}">${s.flip}</button>`
                            : ''
                        }
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>`
          : `<p class="muted" style="margin:0;">${s.noCardsScored}</p>`
      }

      ${
        canEdit
          ? `<button type="button" class="btn btn-primary btn-full" data-action="next-turn">${state.bowl.length === 0 ? s.finishRound : s.nextTurn}</button>`
          : `<p class="muted" style="text-align:center; margin:0;">${s.waitingHostContinue}</p>`
      }
    </section>
  `;
}

function renderRoundOver(state: GameState): string {
  const s = t();
  const nextRoundNum = (state.round + 1) as 1 | 2 | 3;
  const nextInfo = getRoundInfo(nextRoundNum);
  return `
    ${renderTopBar()}
    ${renderScoreboard(state)}
    <section class="panel" style="text-align:center;">
      <h2 style="margin:0; font-size:1.6rem;">${s.endOfRound(state.round)}</h2>
      <p class="muted" style="margin:0;">${s.allCardsGuessed(state.masterDeck.length)}</p>
      <div class="subpanel subpanel-cream">
        <strong>${s.upNext}: ${escapeHtml(nextInfo.title)}</strong>
        <span class="muted">${escapeHtml(nextInfo.rule)}</span>
      </div>
      ${
        isHost
          ? `<button type="button" class="btn btn-primary btn-full" data-action="next-round">${s.continueToRound(nextRoundNum)}</button>`
          : `<p class="muted" style="margin:0;">${s.waitingNextRound(nextRoundNum)}</p>`
      }
    </section>
  `;
}

function renderGameOver(state: GameState): string {
  const s = t();
  const { A, B } = state.scores;
  const winner =
    A === B
      ? s.drawResult
      : A > B
        ? s.teamWins(state.settings.teamAName)
        : s.teamWins(state.settings.teamBName);
  const winningTeam = A > B ? 'A' : B > A ? 'B' : null;
  const winners = winningTeam
    ? Object.values(state.players).filter((p) => p.team === winningTeam)
    : [];

  return `
    ${renderTopBar()}
    ${renderScoreboard(state)}
    <section class="panel" style="text-align:center;">
      <h2 style="margin:0; font-size:1.9rem;">🏆 ${escapeHtml(winner)}</h2>
      <p class="muted" style="margin:0;">
        ${s.finalScore}: ${escapeHtml(state.settings.teamAName)} ${A} — ${B} ${escapeHtml(state.settings.teamBName)}
      </p>
      ${
        winners.length > 0
          ? `<div class="player-chips" style="justify-content:center;">
              ${winners.map((p) => `<span class="chip ${winningTeam === 'A' ? 'chip-team-a' : 'chip-team-b'}">👑 ${escapeHtml(p.name)}</span>`).join('')}
            </div>`
          : ''
      }
      <div class="stack" style="gap:10px;">
        ${
          isHost
            ? `<button type="button" class="btn btn-primary btn-full" data-action="play-again">${s.playAgain}</button>`
            : `<p class="muted" style="margin:0;">${s.waitingNewGame}</p>`
        }
        <button type="button" class="btn btn-ghost btn-full" data-action="leave-game">${s.backToHome}</button>
      </div>
    </section>
  `;
}

function render(): void {
  document.documentElement.lang = gameState?.settings.language ?? 'en';
  const isDisplayHost = Boolean(
    gameState && isHost && gameState.settings.dedicatedHost && mode === 'multiplayer',
  );
  appEl.classList.toggle('is-display-host', isDisplayHost);

  if (mode === 'home') {
    appEl.innerHTML = renderHome();
    updateShareFabVisibility();
    return;
  }
  if (!gameState) {
    appEl.innerHTML = renderConnecting();
    updateShareFabVisibility();
    return;
  }

  switch (gameState.phase) {
    case 'lobby':
      appEl.innerHTML = renderLobby(gameState);
      break;
    case 'drafting':
      appEl.innerHTML = renderDrafting(gameState);
      break;
    case 'round_intro':
      appEl.innerHTML = renderRoundIntro(gameState);
      break;
    case 'turn_ready':
      appEl.innerHTML = renderTurnReady(gameState);
      break;
    case 'turn_active':
      appEl.innerHTML = renderTurnActive(gameState);
      break;
    case 'turn_review':
      appEl.innerHTML = renderTurnReview(gameState);
      break;
    case 'round_over':
      appEl.innerHTML = renderRoundOver(gameState);
      break;
    case 'game_over':
      appEl.innerHTML = renderGameOver(gameState);
      break;
  }
  updateShareFabVisibility();
}

// Delegated click & input handlers
appEl.addEventListener('click', (e) => {
  const target = (e.target as HTMLElement).closest<HTMLElement>('[data-action]');
  if (!target) return;
  const action = target.dataset.action;
  unlockAudio();

  switch (action) {
    case 'install-app':
      if (deferredInstallPrompt) {
        void deferredInstallPrompt.prompt().then(() => {
          deferredInstallPrompt = null;
          render();
        });
      }
      break;
    case 'open-rules':
      rulesDialog.showModal();
      break;
    case 'toggle-mute':
      setMuted(!isMuted());
      render();
      break;
    case 'leave-game':
      if (
        gameState &&
        gameState.phase !== 'lobby' &&
        gameState.phase !== 'game_over' &&
        !window.confirm('Leave the current game?')
      ) {
        break;
      }
      leaveGame();
      break;
    case 'host-room': {
      const nameInput = document.getElementById('player-name-input') as HTMLInputElement | null;
      hostRoom(nameInput?.value || 'Host', false);
      break;
    }
    case 'host-display': {
      const nameInput = document.getElementById('player-name-input') as HTMLInputElement | null;
      hostRoom(nameInput?.value || 'Host', true);
      break;
    }
    case 'join-room': {
      const nameInput = document.getElementById('player-name-input') as HTMLInputElement | null;
      const codeInput = document.getElementById('room-code-input') as HTMLInputElement | null;
      joinRoomAsClient(codeInput?.value || '', nameInput?.value || 'Player');
      break;
    }
    case 'retry-join':
      if (connection) {
        joinRoomAsClient(connection.roomCode, myName);
      }
      break;
    case 'pass-play':
      startPassAndPlay();
      break;
    case 'copy-link':
      if (gameState) {
        const url = new URL(window.location.href);
        url.searchParams.set('room', gameState.roomCode);
        void navigator.clipboard?.writeText(url.toString());
        target.textContent = 'Copied!';
        window.setTimeout(() => {
          target.textContent = 'Copy Invite Link';
        }, 1500);
      }
      break;
    case 'join-team-a':
      sendClientAction({ type: 'switch_team', playerId: myPlayerId, team: 'A' });
      break;
    case 'join-team-b':
      sendClientAction({ type: 'switch_team', playerId: myPlayerId, team: 'B' });
      break;
    case 'add-local-player':
      addLocalPlayerFromInput();
      break;
    case 'remove-player': {
      const playerId = target.dataset.playerId;
      if (playerId && gameState && mode === 'passplay') {
        updateAndBroadcast(removePlayer(gameState, playerId));
      }
      break;
    }
    case 'start-game':
      if (gameState && isHost) {
        updateAndBroadcast(startGameFromLobby(gameState));
      }
      break;
    case 'toggle-draft': {
      const cardId = target.dataset.cardId;
      if (!cardId || !gameState) return;
      const limit = gameState.settings.cardsPerPlayer;
      if (localDraftSelection.has(cardId)) {
        localDraftSelection.delete(cardId);
      } else if (localDraftSelection.size < limit) {
        localDraftSelection.add(cardId);
      }
      render();
      break;
    }
    case 'submit-draft':
      sendClientAction({
        type: 'submit_draft',
        playerId: myPlayerId,
        keptCardIds: Array.from(localDraftSelection),
      });
      break;
    case 'force-start-round':
      if (gameState && isHost) {
        const readyCards = Array.from(
          new Set(
            Object.values(gameState.players)
              .filter((p) => p.draftDone)
              .flatMap((p) => p.draftKept),
          ),
        );
        if (readyCards.length > 0) {
          const next = startGameFromLobby(
            updateSettings(gameState, { useDrafting: false, quickDeckSize: readyCards.length }),
          );
          updateAndBroadcast({ ...next, masterDeck: readyCards, bowl: [...readyCards] });
        }
      }
      break;
    case 'begin-round':
      if (gameState && isHost) {
        updateAndBroadcast(beginRoundPlay(gameState));
      }
      break;
    case 'start-turn':
      sendClientAction({ type: 'start_turn', playerId: myPlayerId });
      break;
    case 'got-card': {
      const cardId = target.dataset.cardId;
      if (cardId) sendClientAction({ type: 'card_guessed', playerId: myPlayerId, cardId });
      break;
    }
    case 'skip-card': {
      const cardId = target.dataset.cardId;
      if (cardId) sendClientAction({ type: 'card_skipped', playerId: myPlayerId, cardId });
      break;
    }
    case 'end-turn-early':
      sendClientAction({ type: 'end_turn_early', playerId: myPlayerId });
      break;
    case 'toggle-log': {
      const idx = Number(target.dataset.index);
      if (gameState && (isHost || mode === 'passplay') && !Number.isNaN(idx)) {
        updateAndBroadcast(toggleTurnLogGuessed(gameState, idx));
      }
      break;
    }
    case 'next-turn':
      if (gameState && (isHost || mode === 'passplay')) {
        updateAndBroadcast(advanceAfterTurnReview(gameState));
      }
      break;
    case 'next-round':
      if (gameState && isHost) {
        updateAndBroadcast(advanceToNextRound(gameState));
      }
      break;
    case 'play-again':
      if (gameState && isHost) {
        updateAndBroadcast(resetToLobby(gameState));
      }
      break;
  }
});

appEl.addEventListener('change', (e) => {
  if (!gameState || !isHost) return;
  const el = e.target as HTMLInputElement | HTMLSelectElement;
  if (el.id === 'app-language') {
    updateAndBroadcast(updateSettings(gameState, { language: el.value as AppLanguage }));
  } else if (el.id === 'deck-locale') {
    updateAndBroadcast(updateSettings(gameState, { deckLocale: el.value as DeckLocale }));
  } else if (el.id === 'host-mode') {
    updateAndBroadcast(
      setDedicatedHostMode(gameState, myPlayerId, myName, el.value === 'display'),
    );
  } else if (el.id === 'team-a-name') {
    updateAndBroadcast(updateSettings(gameState, { teamAName: el.value.trim() || 'Tea' }));
  } else if (el.id === 'team-b-name') {
    updateAndBroadcast(updateSettings(gameState, { teamBName: el.value.trim() || 'Biscuits' }));
  } else if (el.id === 'turn-seconds') {
    updateAndBroadcast(updateSettings(gameState, { turnSeconds: Number(el.value) || 60 }));
  } else if (el.id === 'spicy-mode') {
    updateAndBroadcast(updateSettings(gameState, { spicyMode: el.value === 'on' }));
  } else if (el.id === 'deck-mode') {
    if (el.value === 'draft') {
      updateAndBroadcast(updateSettings(gameState, { useDrafting: true }));
    } else if (el.value === 'quick30') {
      updateAndBroadcast(updateSettings(gameState, { useDrafting: false, quickDeckSize: 30 }));
    } else if (el.value === 'quick45') {
      updateAndBroadcast(updateSettings(gameState, { useDrafting: false, quickDeckSize: 45 }));
    }
  }
});

render();

// Enter key support for adding local players in pass-and-play setup
appEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.target as HTMLElement).id === 'new-player-name') {
    e.preventDefault();
    addLocalPlayerFromInput();
  }
});

// Pointer-based Drag & Drop between teams (works on mouse, iPad, iOS Safari & Android Chrome)
let dragPlayerId: string | null = null;
let dragSourceEl: HTMLElement | null = null;
let dragGhostEl: HTMLElement | null = null;
let dragStartX = 0;
let dragStartY = 0;
let dragActive = false;

function clearDragHighlights(): void {
  appEl.querySelectorAll('.team-card.is-drop-target').forEach((el) => {
    el.classList.remove('is-drop-target');
  });
}

function endDrag(): void {
  clearDragHighlights();
  dragSourceEl?.classList.remove('is-dragging');
  dragGhostEl?.remove();
  dragPlayerId = null;
  dragSourceEl = null;
  dragGhostEl = null;
  dragActive = false;
}

appEl.addEventListener('pointerdown', (e) => {
  if (!isHost || !gameState || gameState.phase !== 'lobby') return;
  const target = e.target as HTMLElement;
  if (target.closest('[data-action="remove-player"]')) return;
  const chip = target.closest<HTMLElement>('[data-drag-player-id]');
  if (!chip) return;
  dragPlayerId = chip.dataset.dragPlayerId || null;
  if (!dragPlayerId) return;
  dragSourceEl = chip;
  dragStartX = e.clientX;
  dragStartY = e.clientY;
  dragActive = false;
});

window.addEventListener('pointermove', (e) => {
  if (!dragPlayerId || !dragSourceEl) return;
  const dx = e.clientX - dragStartX;
  const dy = e.clientY - dragStartY;
  if (!dragActive && Math.hypot(dx, dy) > 6) {
    dragActive = true;
    dragSourceEl.classList.add('is-dragging');
    const ghost = dragSourceEl.cloneNode(true) as HTMLElement;
    ghost.classList.remove('is-dragging');
    ghost.classList.add('chip-drag-ghost');
    ghost.style.left = `${e.clientX}px`;
    ghost.style.top = `${e.clientY}px`;
    document.body.appendChild(ghost);
    dragGhostEl = ghost;
  }
  if (!dragActive || !dragGhostEl) return;

  dragGhostEl.style.left = `${e.clientX}px`;
  dragGhostEl.style.top = `${e.clientY}px`;
  clearDragHighlights();
  const under = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-drop-team]');
  if (under) {
    const team = under.dataset.dropTeam as TeamId | undefined;
    if (team && gameState?.players[dragPlayerId]?.team !== team) {
      under.classList.add('is-drop-target');
    }
  }
});

window.addEventListener('pointerup', (e) => {
  if (!dragPlayerId) return;
  const playerId = dragPlayerId;
  const wasDragging = dragActive;
  let dropTeam: TeamId | undefined;
  if (wasDragging) {
    const under = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-drop-team]');
    const tId = under?.dataset.dropTeam;
    if (tId === 'A' || tId === 'B') dropTeam = tId;
  }
  endDrag();
  if (wasDragging && dropTeam && gameState && gameState.players[playerId]?.team !== dropTeam) {
    updateAndBroadcast(switchPlayerTeam(gameState, playerId, dropTeam));
  }
});

window.addEventListener('pointercancel', endDrag);

// PWA service worker registration & Android Chrome install prompt
if ('serviceWorker' in navigator) {
  let reloadingForSw = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloadingForSw) return;
    reloadingForSw = true;
    window.location.reload();
  });

  window.addEventListener('load', () => {
    void navigator.serviceWorker
      .register('./sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        void reg.update();
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            void reg.update();
          }
        });
      })
      .catch(() => {});
  });
}

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredInstallPrompt = event as BeforeInstallPromptEvent;
  render();
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  render();
});

// UK Candy Splash Screen loader
(() => {
  const splash = document.getElementById('splash-screen');
  const barFill = document.getElementById('splash-bar-fill');
  const statusEl = document.getElementById('splash-status');
  const pctEl = document.getElementById('splash-pct');
  const skipBtn = document.getElementById('splash-skip');
  if (!splash || !barFill || !statusEl || !pctEl) return;

  const stages: Array<{ at: number; label: string }> = [
    { at: 0, label: 'PACKING PASSPORTS...' },
    { at: 24, label: 'SHUFFLING WORLD DECKS...' },
    { at: 52, label: 'WARMING UP CHARADES HANDS...' },
    { at: 78, label: 'CHECKING LOCAL TIMEZONES...' },
    { at: 96, label: 'READY TO PLAY!' },
  ];

  const checkpoints = [14, 29, 44, 61, 76, 88, 100];
  let stepIdx = 0;
  let dismissed = false;
  let timer: number | null = null;

  const dismiss = () => {
    if (dismissed) return;
    dismissed = true;
    if (timer !== null) window.clearTimeout(timer);
    splash.classList.add('is-done');
    window.setTimeout(() => {
      splash.remove();
      if (
        openedFromSharedLink &&
        !localStorage.getItem(SHARED_INSTALL_SEEN_KEY) &&
        !isStandaloneInstalled()
      ) {
        localStorage.setItem(SHARED_INSTALL_SEEN_KEY, '1');
        const cleaned = new URL(window.location.href);
        cleaned.searchParams.delete('shared');
        window.history.replaceState({}, '', cleaned.toString());
        openSharedInstallDialog();
      }
    }, 480);
  };

  skipBtn?.addEventListener('click', dismiss);

  const advance = () => {
    if (dismissed) return;
    const pct = checkpoints[stepIdx] ?? 100;
    barFill.style.inlineSize = `${pct}%`;
    pctEl.textContent = `${pct}%`;
    for (let i = stages.length - 1; i >= 0; i -= 1) {
      if (pct >= stages[i].at) {
        statusEl.textContent = stages[i].label;
        break;
      }
    }
    stepIdx += 1;
    if (pct >= 100) {
      timer = window.setTimeout(dismiss, 380);
      return;
    }
    const delay = pct === 88 ? 420 : 250;
    timer = window.setTimeout(advance, delay);
  };

  timer = window.setTimeout(advance, 160);
})();
