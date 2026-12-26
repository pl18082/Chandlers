import type { AppLanguage } from '../types';

export interface LanguageOption {
  code: AppLanguage;
  label: string;
}

export const APP_LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
  { code: 'es', label: 'Español' },
  { code: 'de', label: 'Deutsch' },
  { code: 'it', label: 'Italiano' },
  { code: 'pl', label: 'Polski' },
];

export interface UIStrings {
  sound: string;
  muted: string;
  rules: string;
  exit: string;
  install: string;
  room: string;
  edition: string;
  teams: string;
  joinTeam: string;
  noPlayersYet: string;
  teamTip: string;
  gameSetup: string;
  appLanguage: string;
  cardLocale: string;
  hostDevice: string;
  hostPlay: string;
  hostDisplay: string;
  teamAName: string;
  teamBName: string;
  turnTimer: string;
  seconds: string;
  deckSetup: string;
  draftOption: (n: number) => string;
  quickOption: (n: number) => string;
  dealCards: string;
  startRound1: string;
  waitingHostStart: string;
  copyLink: string;
  copied: string;
  roomCodeSub: string;
  pickCardsTitle: (n: number) => string;
  pickCardsSub: (n: number) => string;
  putCardsInBowl: (n: number) => string;
  cardsLockedIn: string;
  waitingDraft: (done: number, total: number) => string;
  playersPickingTitle: string;
  playersReadyCount: (done: number, total: number) => string;
  startReadyNow: string;
  unfinishedWarning: string;
  roundOf: (r: number) => string;
  cardsLeftBadge: (n: number) => string;
  cardsInBowlChip: (n: number) => string;
  firstUp: string;
  letsGo: string;
  waitingRoundStart: string;
  yourTurn: string;
  passToTeam: (team: string) => string;
  playersTurn: (name: string) => string;
  startTurn: string;
  getReadyGuess: (team: string) => string;
  cardsLeftInDeck: (n: number) => string;
  skip: string;
  gotIt: string;
  nowGivingClues: string;
  givingClues: (name: string) => string;
  shoutGuesses: (team: string) => string;
  guessedLabel: string;
  cardsLeftLabel: string;
  endTurnEarly: string;
  turnComplete: string;
  turnSummary: (name: string, count: number, pts: number) => string;
  guessedTag: string;
  skippedTag: string;
  flip: string;
  noCardsScored: string;
  nextTurn: string;
  finishRound: string;
  waitingHostContinue: string;
  endOfRound: (r: number) => string;
  allCardsGuessed: (total: number) => string;
  upNext: string;
  continueToRound: (r: number) => string;
  waitingNextRound: (r: number) => string;
  drawResult: string;
  teamWins: (team: string) => string;
  finalScore: string;
  playAgain: string;
  waitingNewGame: string;
  backToHome: string;
  leaveConfirm: string;
  round1Title: string;
  round1Rule: string;
  round2Title: string;
  round2Rule: string;
  round3Title: string;
  round3Rule: string;
  rulesHeading: string;
  rulesGotIt: string;
  spicyModeLabel: string;
  spicyOffOption: string;
  spicyOnOption: string;
  spicyTag: string;
  addPlayerPlaceholder: string;
  addPlayerBtn: string;
  dragTip: string;
  passToPlayer: (name: string, team: string) => string;
}

const EN: UIStrings = {
  sound: 'Sound',
  muted: 'Muted',
  rules: 'Rules',
  exit: 'Exit',
  install: 'Install',
  room: 'Room',
  edition: 'Party Edition',
  teams: 'Teams',
  joinTeam: 'Join Team',
  noPlayersYet: 'No players yet',
  teamTip: 'Tip: Have at least three players on each team before starting.',
  gameSetup: 'Game Setup',
  appLanguage: 'App Language',
  cardLocale: 'Card Deck (Locale)',
  hostDevice: 'Host Device',
  hostPlay: 'Host & Play (in a team)',
  hostDisplay: 'Dedicated Display (iPad / TV)',
  teamAName: 'Team A Name',
  teamBName: 'Team B Name',
  turnTimer: 'Turn Timer',
  seconds: 'seconds',
  deckSetup: 'Deck Setup',
  draftOption: (n) => `Draft ${n} cards per player`,
  quickOption: (n) => `Quick Start (${n} random cards)`,
  dealCards: 'Deal Cards to Players',
  startRound1: 'Start Round 1',
  waitingHostStart: 'Waiting for the host to start the game…',
  copyLink: 'Copy Invite Link',
  copied: 'Copied!',
  roomCodeSub: 'Room Code — scan or share to join',
  pickCardsTitle: (n) => `Pick ${n} Cards`,
  pickCardsSub: (n) => `Tap your favourite ${n} cards to put into the shared bowl.`,
  putCardsInBowl: (n) => `Put ${n} Cards in Bowl`,
  cardsLockedIn: 'Cards Locked In!',
  waitingDraft: (d, t) => `Waiting for everyone else to finish picking (${d}/${t} ready)…`,
  playersPickingTitle: 'Players Are Picking Cards!',
  playersReadyCount: (d, t) => `${d} of ${t} players ready`,
  startReadyNow: 'Start Now With Ready Cards',
  unfinishedWarning: "Unfinished players' cards won't be included in the bowl.",
  roundOf: (r) => `Round ${r} of 3`,
  cardsLeftBadge: (n) => `${n} card${n === 1 ? '' : 's'} left`,
  cardsInBowlChip: (n) => `${n} cards in bowl`,
  firstUp: 'First up',
  letsGo: "Let's Go",
  waitingRoundStart: 'Waiting for host to begin the round…',
  yourTurn: "It's Your Turn!",
  passToTeam: (team) => `Pass to ${team}!`,
  playersTurn: (name) => `${name}'s Turn`,
  startTurn: 'Start Turn',
  getReadyGuess: (team) => `Get ready to guess if you're on ${team}!`,
  cardsLeftInDeck: (n) => `${n} card${n === 1 ? '' : 's'} left in deck`,
  skip: 'Skip',
  gotIt: 'Got It!',
  nowGivingClues: 'Now Giving Clues',
  givingClues: (name) => `${name} is giving clues!`,
  shoutGuesses: (team) => `Team ${team} — shout out your guesses!`,
  guessedLabel: 'Guessed',
  cardsLeftLabel: 'Cards left',
  endTurnEarly: 'End Turn Early',
  turnComplete: 'Turn Complete!',
  turnSummary: (name, count, pts) =>
    `${name} got ${count} card${count === 1 ? '' : 's'} (+${pts} pt${pts === 1 ? '' : 's'}).`,
  guessedTag: 'Guessed',
  skippedTag: 'Skipped',
  flip: 'Flip',
  noCardsScored: 'No cards were scored this turn.',
  nextTurn: 'Next Turn',
  finishRound: 'Finish Round',
  waitingHostContinue: 'Waiting for host to continue…',
  endOfRound: (r) => `End of Round ${r}!`,
  allCardsGuessed: (total) => `All ${total} cards were guessed. Same pile, reshuffled!`,
  upNext: 'Up next',
  continueToRound: (r) => `Continue to Round ${r}`,
  waitingNextRound: (r) => `Waiting for host to start Round ${r}…`,
  drawResult: "It's a Draw!",
  teamWins: (team) => `${team} Win!`,
  finalScore: 'Final Score',
  playAgain: 'Play Again (New Cards)',
  waitingNewGame: 'Waiting for host to start a new game…',
  backToHome: 'Back to Home',
  leaveConfirm: 'Leave the current game?',
  round1Title: 'Round 1: Anything Goes',
  round1Rule: 'Say anything except the name on the card (or "rhymes with").',
  round2Title: 'Round 2: One Word',
  round2Rule: 'Say only ONE word per card. No extra words, no actions, no sounds.',
  round3Title: 'Round 3: Charades',
  round3Rule: 'Actions only! No speaking, mouthing words, or sound effects.',
  rulesHeading: 'How to Play Chandlers',
  rulesGotIt: "Got it, let's play",
  spicyModeLabel: '🌶️ Spicy Mode',
  spicyOffOption: 'Family-friendly',
  spicyOnOption: '🌶️ Spicy (Cheeky / Adults)',
  spicyTag: '🌶️ Spicy',
  addPlayerPlaceholder: 'Add player name…',
  addPlayerBtn: 'Add',
  dragTip: 'Drag and drop players between teams.',
  passToPlayer: (name, team) => `Pass to ${name} (${team})!`,
};

const FR: UIStrings = {
  sound: 'Son',
  muted: 'Muet',
  rules: 'Règles',
  exit: 'Quitter',
  install: 'Installer',
  room: 'Salon',
  edition: 'Jeu d’ambiance',
  teams: 'Équipes',
  joinTeam: 'Rejoindre',
  noPlayersYet: 'Aucun joueur',
  teamTip: 'Conseil : Ayez au moins trois joueurs par équipe avant de commencer.',
  gameSetup: 'Configuration',
  appLanguage: 'Langue de l’application',
  cardLocale: 'Paquet de cartes (Région)',
  hostDevice: 'Appareil hôte',
  hostPlay: 'Hôte & Joueur (dans une équipe)',
  hostDisplay: 'Écran dédié (iPad / TV)',
  teamAName: 'Nom Équipe A',
  teamBName: 'Nom Équipe B',
  turnTimer: 'Durée du tour',
  seconds: 'secondes',
  deckSetup: 'Cartes',
  draftOption: (n) => `Choisir ${n} cartes par joueur`,
  quickOption: (n) => `Partie rapide (${n} cartes aléatoires)`,
  dealCards: 'Distribuer les cartes',
  startRound1: 'Lancer la manche 1',
  waitingHostStart: 'En attente de l’hôte pour lancer la partie…',
  copyLink: 'Copier le lien',
  copied: 'Copié !',
  roomCodeSub: 'Code du salon — scannez ou partagez',
  pickCardsTitle: (n) => `Choisis ${n} cartes`,
  pickCardsSub: (n) => `Sélectionne tes ${n} cartes préférées pour le saladier commun.`,
  putCardsInBowl: (n) => `Mettre ${n} cartes dans le jeu`,
  cardsLockedIn: 'Cartes validées !',
  waitingDraft: (d, t) => `En attente des autres joueurs (${d}/${t} prêts)…`,
  playersPickingTitle: 'Les joueurs choisissent leurs cartes !',
  playersReadyCount: (d, t) => `${d} sur ${t} joueurs prêts`,
  startReadyNow: 'Commencer avec les cartes prêtes',
  unfinishedWarning: 'Les cartes des joueurs non prêts ne seront pas incluses.',
  roundOf: (r) => `Manche ${r} sur 3`,
  cardsLeftBadge: (n) => `${n} carte${n === 1 ? '' : 's'}`,
  cardsInBowlChip: (n) => `${n} cartes en jeu`,
  firstUp: 'Premier joueur',
  letsGo: 'C’est parti !',
  waitingRoundStart: 'En attente de l’hôte pour démarrer la manche…',
  yourTurn: 'À toi de jouer !',
  passToTeam: (team) => `Passez à ${team} !`,
  playersTurn: (name) => `Tour de ${name}`,
  startTurn: 'Démarrer le tour',
  getReadyGuess: (team) => `Préparez-vous à deviner dans l’équipe ${team} !`,
  cardsLeftInDeck: (n) => `${n} carte${n === 1 ? '' : 's'} restante${n === 1 ? '' : 's'}`,
  skip: 'Passer',
  gotIt: 'Trouvé !',
  nowGivingClues: 'Fait deviner',
  givingClues: (name) => `${name} fait deviner !`,
  shoutGuesses: (team) => `Équipe ${team} — criez vos réponses !`,
  guessedLabel: 'Trouvées',
  cardsLeftLabel: 'Restantes',
  endTurnEarly: 'Terminer le tour',
  turnComplete: 'Tour terminé !',
  turnSummary: (name, count, pts) =>
    `${name} a trouvé ${count} carte${count === 1 ? '' : 's'} (+${pts} pt${pts === 1 ? '' : 's'}).`,
  guessedTag: 'Trouvée',
  skippedTag: 'Passée',
  flip: 'Inverser',
  noCardsScored: 'Aucune carte marquée sur ce tour.',
  nextTurn: 'Tour suivant',
  finishRound: 'Finir la manche',
  waitingHostContinue: 'En attente de l’hôte pour continuer…',
  endOfRound: (r) => `Fin de la manche ${r} !`,
  allCardsGuessed: (total) => `Toutes les ${total} cartes ont été trouvées. On remélange !`,
  upNext: 'À suivre',
  continueToRound: (r) => `Passer à la manche ${r}`,
  waitingNextRound: (r) => `En attente de la manche ${r}…`,
  drawResult: 'Égalité !',
  teamWins: (team) => `${team} gagne !`,
  finalScore: 'Score final',
  playAgain: 'Rejouer (nouvelles cartes)',
  waitingNewGame: 'En attente d’une nouvelle partie…',
  backToHome: 'Accueil',
  leaveConfirm: 'Quitter la partie en cours ?',
  round1Title: 'Manche 1 : Parlez librement',
  round1Rule: 'Décrivez la carte comme vous voulez, sans dire le mot ni « ça rime avec… ».',
  round2Title: 'Manche 2 : Un seul mot',
  round2Rule: 'Dites UN SEUL mot par carte. Aucun geste, aucun autre mot.',
  round3Title: 'Manche 3 : Mimes',
  round3Rule: 'Gestes uniquement ! Interdiction de parler ou de faire des bruits.',
  rulesHeading: 'Comment jouer à Chandlers',
  rulesGotIt: 'Compris, on joue !',
  spicyModeLabel: '🌶️ Mode Épicé',
  spicyOffOption: 'Tout public',
  spicyOnOption: '🌶️ Épicé (Coquin / Adultes)',
  spicyTag: '🌶️ Épicé',
  addPlayerPlaceholder: 'Ajouter un joueur…',
  addPlayerBtn: 'Ajouter',
  dragTip: 'Glissez-déposez les joueurs entre les équipes.',
  passToPlayer: (name, team) => `Passez à ${name} (${team}) !`,
};

const ES: UIStrings = {
  ...EN,
  sound: 'Sonido',
  muted: 'Silencio',
  rules: 'Reglas',
  exit: 'Salir',
  install: 'Instalar',
  room: 'Sala',
  teams: 'Equipos',
  joinTeam: 'Unirse',
  noPlayersYet: 'Sin jugadores aún',
  teamTip: 'Consejo: Al menos tres jugadores por equipo antes de empezar.',
  gameSetup: 'Configuración',
  appLanguage: 'Idioma de la app',
  cardLocale: 'Mazo de cartas (Región)',
  hostDevice: 'Dispositivo anfitrión',
  hostPlay: 'Anfitrión y Jugador',
  hostDisplay: 'Pantalla dedicada (iPad / TV)',
  teamAName: 'Nombre Equipo A',
  teamBName: 'Nombre Equipo B',
  turnTimer: 'Tiempo por turno',
  seconds: 'segundos',
  deckSetup: 'Cartas',
  draftOption: (n) => `Elegir ${n} cartas por jugador`,
  quickOption: (n) => `Inicio rápido (${n} cartas)`,
  dealCards: 'Repartir cartas',
  startRound1: 'Empezar Ronda 1',
  waitingHostStart: 'Esperando a que el anfitrión empiece…',
  copyLink: 'Copiar enlace',
  copied: '¡Copiado!',
  pickCardsTitle: (n) => `Elige ${n} cartas`,
  pickCardsSub: (n) => `Toca tus ${n} cartas favoritas para meterlas en el mazo.`,
  putCardsInBowl: (n) => `Meter ${n} cartas`,
  cardsLockedIn: '¡Cartas listas!',
  roundOf: (r) => `Ronda ${r} de 3`,
  cardsLeftBadge: (n) => `${n} restantes`,
  letsGo: '¡Vamos!',
  yourTurn: '¡Es tu turno!',
  startTurn: 'Empezar turno',
  skip: 'Pasar',
  gotIt: '¡Acertada!',
  turnComplete: '¡Turno terminado!',
  nextTurn: 'Siguiente turno',
  finishRound: 'Terminar ronda',
  endOfRound: (r) => `¡Fin de la Ronda ${r}!`,
  continueToRound: (r) => `Ir a la Ronda ${r}`,
  playAgain: 'Jugar otra vez',
  backToHome: 'Volver al inicio',
  round1Title: 'Ronda 1: Todo vale',
  round1Rule: 'Describe la carta sin decir el nombre ni rimas.',
  round2Title: 'Ronda 2: Una palabra',
  round2Rule: 'Solo UNA palabra por carta. Sin gestos ni sonidos.',
  round3Title: 'Ronda 3: Mímica',
  round3Rule: '¡Solo gestos! Nada de hablar ni hacer ruidos.',
  spicyModeLabel: '🌶️ Modo Picante',
  spicyOffOption: 'Apto para todos',
  spicyOnOption: '🌶️ Picante (Adultos)',
  spicyTag: '🌶️ Picante',
  addPlayerPlaceholder: 'Añadir jugador…',
  addPlayerBtn: 'Añadir',
  dragTip: 'Arrastra y suelta jugadores entre equipos.',
  passToPlayer: (name, team) => `¡Pasa a ${name} (${team})!`,
};

const DE: UIStrings = {
  ...EN,
  sound: 'Ton',
  muted: 'Stumm',
  rules: 'Regeln',
  exit: 'Beenden',
  install: 'Installieren',
  room: 'Raum',
  teams: 'Teams',
  joinTeam: 'Beitreten',
  noPlayersYet: 'Noch keine Spieler',
  teamTip: 'Tipp: Mindestens drei Spieler pro Team vor dem Start.',
  gameSetup: 'Spieleinstellungen',
  appLanguage: 'App-Sprache',
  cardLocale: 'Kartendeck (Region)',
  hostDevice: 'Host-Gerät',
  hostPlay: 'Host & Mitspielen',
  hostDisplay: 'Nur Anzeige (iPad / TV)',
  teamAName: 'Team A Name',
  teamBName: 'Team B Name',
  turnTimer: 'Zugzeit',
  seconds: 'Sekunden',
  deckSetup: 'Karten',
  draftOption: (n) => `${n} Karten pro Spieler wählen`,
  quickOption: (n) => `Schnellstart (${n} Karten)`,
  dealCards: 'Karten austeilen',
  startRound1: 'Runde 1 starten',
  waitingHostStart: 'Warte auf den Host…',
  copyLink: 'Link kopieren',
  copied: 'Kopiert!',
  pickCardsTitle: (n) => `Wähle ${n} Karten`,
  putCardsInBowl: (n) => `${n} Karten einwerfen`,
  roundOf: (r) => `Runde ${r} von 3`,
  cardsLeftBadge: (n) => `${n} übrig`,
  letsGo: 'Los geht’s!',
  yourTurn: 'Du bist dran!',
  startTurn: 'Zug starten',
  skip: 'Überspringen',
  gotIt: 'Erraten!',
  turnComplete: 'Zug beendet!',
  nextTurn: 'Nächster Zug',
  finishRound: 'Runde beenden',
  endOfRound: (r) => `Ende von Runde ${r}!`,
  continueToRound: (r) => `Weiter zu Runde ${r}`,
  playAgain: 'Nochmal spielen',
  backToHome: 'Zur Startseite',
  round1Title: 'Runde 1: Alles erlaubt',
  round1Rule: 'Erkläre den Begriff frei, ohne den Namen zu sagen.',
  round2Title: 'Runde 2: Ein Wort',
  round2Rule: 'Nur EIN Wort pro Karte. Keine Gesten, keine Geräusche.',
  round3Title: 'Runde 3: Pantomime',
  round3Rule: 'Nur Gesten! Kein Sprechen und keine Laute.',
  spicyModeLabel: '🌶️ Spicy-Modus',
  spicyOffOption: 'Familienfreundlich',
  spicyOnOption: '🌶️ Spicy (Frech / ab 16)',
  spicyTag: '🌶️ Spicy',
  addPlayerPlaceholder: 'Spieler hinzufügen…',
  addPlayerBtn: 'Hinzufügen',
  dragTip: 'Spieler per Drag & Drop zwischen den Teams verschieben.',
  passToPlayer: (name, team) => `Weitergeben an ${name} (${team})!`,
};

const IT: UIStrings = {
  ...EN,
  sound: 'Audio',
  muted: 'Muto',
  rules: 'Regole',
  exit: 'Esci',
  install: 'Installa',
  room: 'Stanza',
  teams: 'Squadre',
  joinTeam: 'Unisciti',
  noPlayersYet: 'Nessun giocatore',
  teamTip: 'Consiglio: Almeno tre giocatori per squadra prima di iniziare.',
  gameSetup: 'Impostazioni',
  appLanguage: 'Lingua dell’app',
  cardLocale: 'Mazzo di carte (Regione)',
  hostDevice: 'Dispositivo host',
  hostPlay: 'Host e Giocatore',
  hostDisplay: 'Schermo dedicato (iPad / TV)',
  teamAName: 'Nome Squadra A',
  teamBName: 'Nome Squadra B',
  turnTimer: 'Durata turno',
  seconds: 'secondi',
  deckSetup: 'Carte',
  draftOption: (n) => `Scegli ${n} carte a testa`,
  quickOption: (n) => `Partita veloce (${n} carte)`,
  dealCards: 'Distribuisci carte',
  startRound1: 'Inizia Round 1',
  waitingHostStart: 'In attesa che l’host inizi…',
  copyLink: 'Copia link',
  copied: 'Copiato!',
  pickCardsTitle: (n) => `Scegli ${n} carte`,
  putCardsInBowl: (n) => `Metti ${n} carte nel mazzo`,
  roundOf: (r) => `Round ${r} di 3`,
  cardsLeftBadge: (n) => `${n} rimaste`,
  letsGo: 'Andiamo!',
  yourTurn: 'Tocca a te!',
  startTurn: 'Inizia turno',
  skip: 'Salta',
  gotIt: 'Presa!',
  turnComplete: 'Turno finito!',
  nextTurn: 'Prossimo turno',
  finishRound: 'Finisci round',
  endOfRound: (r) => `Fine del Round ${r}!`,
  continueToRound: (r) => `Vai al Round ${r}`,
  playAgain: 'Gioca ancora',
  backToHome: 'Torna alla home',
  round1Title: 'Round 1: Tutto permesso',
  round1Rule: 'Descrivi la carta liberamente senza dire il nome.',
  round2Title: 'Round 2: Una parola',
  round2Rule: 'Solo UNA parola per carta. Niente gesti o suoni.',
  round3Title: 'Round 3: Mimo',
  round3Rule: 'Solo gesti! Vietato parlare o fare versi.',
  spicyModeLabel: '🌶️ Modalità Piccante',
  spicyOffOption: 'Per tutta la famiglia',
  spicyOnOption: '🌶️ Piccante (Adulti)',
  spicyTag: '🌶️ Piccante',
  addPlayerPlaceholder: 'Aggiungi giocatore…',
  addPlayerBtn: 'Aggiungi',
  dragTip: 'Trascina i giocatori tra le squadre.',
  passToPlayer: (name, team) => `Passa a ${name} (${team})!`,
};

const PL: UIStrings = {
  ...EN,
  sound: 'Dźwięk',
  muted: 'Wyciszone',
  rules: 'Zasady',
  exit: 'Wyjdź',
  install: 'Zainstaluj',
  room: 'Pokój',
  teams: 'Drużyny',
  joinTeam: 'Dołącz',
  noPlayersYet: 'Brak graczy',
  teamTip: 'Wskazówka: Przed startem miej co najmniej trzech graczy w każdej drużynie.',
  gameSetup: 'Ustawienia gry',
  appLanguage: 'Język aplikacji',
  cardLocale: 'Talia kart (Region)',
  hostDevice: 'Urządzenie hosta',
  hostPlay: 'Host i Gracz',
  hostDisplay: 'Ekran główny (iPad / TV)',
  teamAName: 'Nazwa Drużyny A',
  teamBName: 'Nazwa Drużyny B',
  turnTimer: 'Czas tury',
  seconds: 'sekund',
  deckSetup: 'Talia',
  draftOption: (n) => `Wybierz ${n} kart na gracza`,
  quickOption: (n) => `Szybki start (${n} kart)`,
  dealCards: 'Rozdaj karty',
  startRound1: 'Rozpocznij Rundę 1',
  waitingHostStart: 'Czekanie na start gry przez hosta…',
  copyLink: 'Kopiuj link',
  copied: 'Skopiowano!',
  pickCardsTitle: (n) => `Wybierz ${n} kart`,
  putCardsInBowl: (n) => `Wrzuć ${n} kart do puli`,
  cardsLockedIn: 'Karty wybrane!',
  roundOf: (r) => `Runda ${r} z 3`,
  cardsLeftBadge: (n) => `Zostało: ${n}`,
  letsGo: 'Zaczynamy!',
  yourTurn: 'Twoja tura!',
  startTurn: 'Start tury',
  skip: 'Pomiń',
  gotIt: 'Odgadnięte!',
  turnComplete: 'Koniec tury!',
  nextTurn: 'Następna tura',
  finishRound: 'Zakończ rundę',
  endOfRound: (r) => `Koniec Rundy ${r}!`,
  continueToRound: (r) => `Przejdź do Rundy ${r}`,
  playAgain: 'Zagraj ponownie',
  backToHome: 'Strona główna',
  round1Title: 'Runda 1: Bez ograniczeń',
  round1Rule: 'Opisuj hasło dowolnie, bez używania nazwy z karty.',
  round2Title: 'Runda 2: Jedno słowo',
  round2Rule: 'Powiedz tylko JEDNO słowo na kartę. Bez gestów i dźwięków.',
  round3Title: 'Runda 3: Kalambury',
  round3Rule: 'Tylko gesty! Zakaz mówienia i wydawania dźwięków.',
  spicyModeLabel: '🌶️ Tryb Pikantny',
  spicyOffOption: 'Dla całej rodziny',
  spicyOnOption: '🌶️ Pikantny (Dorośli)',
  spicyTag: '🌶️ Pikantny',
  addPlayerPlaceholder: 'Dodaj gracza…',
  addPlayerBtn: 'Dodaj',
  dragTip: 'Przeciągnij i upuść graczy między drużynami.',
  passToPlayer: (name, team) => `Podaj do: ${name} (${team})!`,
};

const DICTIONARIES: Record<AppLanguage, UIStrings> = {
  en: EN,
  fr: FR,
  es: ES,
  de: DE,
  it: IT,
  pl: PL,
};

export function getStrings(lang: AppLanguage = 'en'): UIStrings {
  return DICTIONARIES[lang] ?? EN;
}
