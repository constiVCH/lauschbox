/**
 * Sicht der App auf die Box (box-daemon über WLAN, auch mit --fake).
 * Die Bildschirme kennen nur BoxView und BoxApi.
 */

export type LedMode = 'off' | 'idle' | 'playing' | 'paused' | 'volume' | 'learn' | 'unknown' | 'denied' | 'locked' | 'unlocked' | 'error' | 'charging';

export type Medium = {
  uri: string;
  title: string;
  kind: string;
  kindLabel: string;
  /** Künstler, Autor oder Besitzer der Playlist */
  subtitle?: string;
  coverUrl?: string | null;
  trackCount?: number;
  /** Nur eigene Dateien: Gesamtlänge und Größe auf der Box */
  durationS?: number;
  sizeBytes?: number;
};

export type LocalFile = { name: string; sizeBytes: number; durationS: number };

export type TokenProgress = {
  trackNumber?: number | null;
  trackName?: string | null;
  positionS: number;
  finished: boolean;
  /** 0..1, nur wenn die Gesamtlänge bekannt ist */
  fraction?: number;
};

/** hoerspiel: alle Titel als ein Ganzes · titel: der Reihe nach, Fortschritt pro Titel · zufall: gemischt */
export type PlayMode = 'hoerspiel' | 'titel' | 'zufall';

export const PLAY_MODES: { value: PlayMode; label: string; hint: string }[] = [
  {
    value: 'hoerspiel',
    label: 'Hörspiel',
    hint: 'Alle Kapitel sind ein Ganzes: Der Ring zeigt den Fortschritt im ganzen Hörspiel, es geht beim nächsten Auflegen an derselben Stelle weiter.',
  },
  {
    value: 'titel',
    label: 'Einzelne Titel',
    hint: 'Der Reihe nach, aber jeder Titel zählt für sich: Der Ring zeigt den Fortschritt im aktuellen Titel.',
  },
  { value: 'zufall', label: 'Zufällig', hint: 'Jedes Auflegen startet gemischt bei einem zufälligen Titel. Gut für Musik.' },
];

/** Vorschlag je nach Inhalt: Hörspiele kommen bei Spotify als Album oder Hörbuch, Musik eher als Playlist. */
export const defaultMode = (kind: string): PlayMode => (kind === 'album' || kind === 'audiobook' ? 'hoerspiel' : 'titel');

export type Token = {
  uid: string;
  name: string;
  color: string;
  medium: Medium;
  progress: TokenProgress;
  mode: PlayMode;
};

export type NowPlaying = {
  trackTitle: string;
  trackNumber?: number | null;
  trackCount?: number;
  positionS: number;
  durationS: number;
  playing: boolean;
  coverUrl?: string | null;
  /** Fortschritt im ganzen Inhalt, falls die Titelliste bekannt ist */
  contextPositionS?: number;
  contextDurationS?: number;
};

export type Notice = { id: number; text: string; tone: 'info' | 'warning' | 'success' };

export type SleepView = { kind: 'off' } | { kind: 'minutes'; remainingS: number; totalS: number } | { kind: 'episode' };

export type KidView = {
  enabled: boolean;
  maxVolume: number;
  noAutoplay: boolean;
  bedtimeEnabled: boolean;
  bedtimeFrom: string;
  bedtimeTo: string;
  bedtimeMaxVolume: number;
  knownTokensOnly: boolean;
  /** Aus: Einstellungen und Kindermodus ohne Eltern-PIN */
  pinRequired: boolean;
};

export type BoxView = {
  name: string;
  connection: 'online' | 'connecting' | 'offline';
  connectionError?: string | null;
  tokens: Token[];
  placed: string | null;
  /** Token, dessen Inhalt gerade im Player liegt */
  loadedUid: string | null;
  now: NowPlaying | null;
  playerAvailable: boolean;
  playerError?: string | null;
  volume: number;
  volumeCap: number;
  locked: boolean;
  bedtimeActive: boolean;
  sleep: SleepView;
  learning: boolean;
  learnedUid: string | null;
  kid: KidView;
  led: { mode: LedMode; color: string; fill: number; brightness?: number };
  notice: Notice | null;
  /** Token per App auflegen (box-daemon mit --fake) */
  sim: { tray: string[] } | null;
  /** Allgemeine Einstellungen der Box */
  settings: BoxSettings;
  /** Token wurde abgenommen, die Box spielt aber noch die Nachfrist lang weiter */
  removalPending: boolean;
  /** Zustand der Bauteile (nur echte Box): nfc, buttons, leds */
  hardware: Record<string, { ok: boolean; detail: string }>;
  /** Akku (PiSugar), null ohne Akku oder solange pisugar-server nicht antwortet */
  battery: Battery | null;
};

export type Battery = { level: number; charging: boolean; plugged: boolean; low: boolean };

export type BoxButton = 'minus' | 'play' | 'plus';

export type BoxSettings = {
  /** So lange spielt die Box weiter, wenn ein Token kurz abgenommen wird (0 = sofort pausieren) */
  removeGraceS: number;
  /** Beim Start so lange von leise auf die eingestellte Lautstärke einblenden (0 = aus) */
  fadeInS: number;
  /** Helligkeit des LED-Rings 0..1 (gilt für alle Anzeigen, auch die Lautstärke); nachts der zweite Wert */
  ledBrightness: number;
  nightBrightness: number;
  /** Minuten ohne Wiedergabe und Bedienung bis zum Ruhemodus (LED-Ring aus), 0 = nie */
  standbyMin: number;
};

export type SystemAction = 'restart-spotify' | 'restart-box' | 'reboot' | 'poweroff' | 'spotify-logout' | 'update';

export type SystemInfo = {
  /** Laufen go-librespot und die Box-Software als Dienste (install.sh ausgeführt)? */
  managed: boolean;
  host: string;
  version: string;
  commit: string | null;
  librespot: string | null;
  uptimeS: number | null;
  simulated: boolean;
};

/** Spotify-Anmeldung der Box */
export type SpotifyAccount = {
  available: boolean;
  username: string | null;
  displayName: string | null;
  /** Code für spotify.com/pair, solange niemand angemeldet ist */
  pair: { url: string; code: string } | null;
  /** app = eigene Spotify-App eingerichtet, box = nur Anmeldung der Box (wird oft gedrosselt) */
  search: 'app' | 'box' | 'simulated';
  clientId: string | null;
};

export interface BoxApi {
  togglePlay(): void;
  /** Aufgelegten Token von vorn starten (wie Play lang drücken) */
  restart(): void;
  skip(dir: 1 | -1): void;
  seek(positionS: number): void;
  setVolume(volume: number): void;
  boxButton(button: BoxButton): void;
  setLock(locked: boolean): void;
  setSleep(sleep: { kind: 'off' } | { kind: 'minutes'; minutes: number } | { kind: 'episode' }): void;
  startLearn(): void;
  cancelLearn(): void;
  saveToken(token: { uid: string; name: string; color: string; medium: Medium; mode: PlayMode }): Promise<void>;
  deleteToken(uid: string): Promise<void>;
  dismissNotice(id: number): void;
  verifyPin(pin: string): Promise<boolean>;
  setSettings(patch: Partial<BoxSettings>): Promise<void>;
  /** pin im patch: neue Eltern-PIN (4 Ziffern) */
  setKid(patch: Partial<KidView> & { pin?: string }, pin: string): Promise<void>;
  /** Nur mit sim: Token auflegen/abnehmen */
  place?(uid: string): void;
  remove?(): void;
  /** Echte Box: Spotify-Link → Inhalt */
  resolveLink?(text: string): Promise<Medium>;
  /** Echte Box: Spotify durchsuchen (Alben, Playlists, Hörbücher, Podcasts) */
  search?(query: string): Promise<Medium[]>;
  /** Echte Box: eigene Playlists und gespeicherte Alben */
  library?(): Promise<Medium[]>;
  /** Eigene Dateien auf der SD-Karte der Box: Alben (uri local:…) und freier Platz */
  localMedia?(): Promise<{ albums: Medium[]; freeBytes: number }>;
  /** Neues leeres Album anlegen, gibt dessen URI zurück */
  createLocalAlbum?(title: string): Promise<string>;
  /** Eine Datei vom Handy in ein Album hochladen */
  uploadLocalFile?(albumUri: string, file: { uri: string; name: string; mimeType?: string }): Promise<void>;
  deleteLocalAlbum?(albumUri: string): Promise<void>;
  localAlbum?(albumUri: string): Promise<{ title: string; files: LocalFile[] }>;
  deleteLocalFile?(albumUri: string, name: string): Promise<void>;
  /** Echte Box: angemeldetes Spotify-Konto */
  spotifyAccount?(): Promise<SpotifyAccount>;
  /** Echte Box: eigene Spotify-App für die Suche hinterlegen (null = entfernen) */
  setSpotifyApp?(app: { clientId: string; clientSecret: string } | null): Promise<void>;
  /** Box verwalten (statt Terminal) */
  systemInfo(): Promise<SystemInfo>;
  systemAction(action: SystemAction, pin: string): Promise<string | null>;
  systemLog(pin: string): Promise<string>;
}

export const KIND_LABELS: Record<string, string> = {
  album: 'Album',
  playlist: 'Playlist',
  show: 'Podcast',
  episode: 'Folge',
  track: 'Titel',
  artist: 'Künstler',
  audiobook: 'Hörbuch',
};
