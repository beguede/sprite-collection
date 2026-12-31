'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import { catalog, getDefaultSpriteName } from '@/lib/catalog';
import { createSupabaseClient } from '@/lib/supabase';
import { getSpriteImagePath, SPRITE_IMAGE_BUCKET } from '@/lib/sprite-images';
import { normalizeSearchText } from '@/lib/search';

type Progress = { owned: boolean; matchCapture: boolean; battleRoyaleWin: boolean; level5: boolean };
type AchievementId = 'level5' | 'matchCapture' | 'battleRoyaleWin';
type AchievementAvailability = Record<AchievementId, boolean>;
type CollectionFilter = 'owned' | 'level5' | 'battleRoyaleWin' | 'matchCapture' | 'directFromVault' | 'hasExitDate';
type CollectionFilters = { all: boolean } & Record<CollectionFilter, boolean>;
type PendingFilter = 'none' | 'notOwned' | 'missingBattleRoyaleWin' | 'missingMatchCapture' | 'missingLevel5';
type Store = Record<string, Progress>;
type CatalogEntry = { spriteId: string; code: string; name: string; initiallyOwned: boolean };
type SpriteCharacteristics = { rarity: string | null; family: string | null; directFromVault: boolean; imagePath: string | null; exitDate: string | null; achievements: AchievementAvailability };
type AuthMode = 'login' | 'signup' | 'reset-request' | 'password-update';
type SyncState = 'local' | 'loading' | 'cloud' | 'error' | 'import';
type ReportScope = 'complete' | 'missing';
type ShareReportItem = {
  code: string;
  name: string;
  family: string | null;
  rarity: string | null;
  directFromVault: boolean;
  exitDate: string | null;
  owned: boolean;
  imageUrl: string | null;
  achievements: Array<{ label: string; available: boolean; completed: boolean }>;
};

const STORAGE_KEY = 'sprite-collection-v1';
const id = (code: string, name: string) => `${code}-${name}`;
const familyByCode: Record<string, string> = {
  '001': 'Elemental da Água',
  '011': 'Elemental do Ponto Zero',
  '014': 'Elemental do Aura',
  '017': 'Elemental de Ar',
  '018': 'Elemental dos Sete',
};
const fallbackCatalog: CatalogEntry[] = catalog.map((sprite) => ({
  ...sprite,
  spriteId: id(sprite.code, sprite.name),
}));
const initial: Store = Object.fromEntries(fallbackCatalog.map((sprite) => [
  sprite.spriteId,
  { owned: sprite.initiallyOwned, matchCapture: false, battleRoyaleWin: false, level5: false },
]));
const achievements = [
  { id: 'level5', label: '👑 Nv. 5' },
  { id: 'matchCapture', label: '1️⃣ Partida' },
  { id: 'battleRoyaleWin', label: 'Vitória Royale' },
] as const;
const allAchievements: AchievementAvailability = { level5: true, matchCapture: true, battleRoyaleWin: true };
function getTodayIsoDate() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
}
function formatDateOnly(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat('pt-BR').format(new Date(year, month - 1, day));
}
function getReportFilename(scope: ReportScope) {
  return `sprite-collection-${scope === 'missing' ? 'faltantes' : 'completa'}-${getTodayIsoDate()}`;
}
const initialCharacteristics: Record<string, SpriteCharacteristics> = Object.fromEntries(fallbackCatalog.map((sprite) => [
  sprite.spriteId, {
    rarity: null,
    family: familyByCode[sprite.code] ?? null,
    directFromVault: false,
    imagePath: getSpriteImagePath(sprite.code, sprite.name),
    exitDate: null,
    achievements: allAchievements,
  },
]));
function createInitialProgress(sprites: CatalogEntry[]): Store {
  return Object.fromEntries(sprites.map((sprite) => [sprite.spriteId, {
    owned: sprite.initiallyOwned,
    matchCapture: false,
    battleRoyaleWin: false,
    level5: false,
  }]));
}

function normalizeProgress(value: unknown, defaults: Store = initial): Store {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return defaults;
  const saved = value as Record<string, Partial<Progress> & { crown?: boolean; phase?: boolean; battle?: boolean }>;
  const normalized: Store = { ...defaults };
  for (const [spriteId, current] of Object.entries(saved)) {
    const fallback = defaults[spriteId] ?? { owned: false, matchCapture: false, battleRoyaleWin: false, level5: false };
    normalized[spriteId] = current ? {
      owned: Boolean(current.owned),
      matchCapture: Boolean(current.matchCapture ?? current.phase),
      battleRoyaleWin: Boolean(current.battleRoyaleWin ?? current.battle),
      level5: Boolean(current.level5 ?? current.crown),
    } : fallback;
  }
  return normalized;
}

function readLocalProgress(defaults: Store = initial): Store | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? normalizeProgress(JSON.parse(saved), defaults) : null;
  } catch {
    return null;
  }
}

function toRows(userId: string, progress: Store, sprites: CatalogEntry[]) {
  return sprites.map((sprite) => {
    const values = progress[sprite.spriteId] ?? createInitialProgress([sprite])[sprite.spriteId];
    return {
      user_id: userId,
      sprite_id: sprite.spriteId,
      owned: values.owned,
      match_capture: values.matchCapture,
      battle_royale_win: values.battleRoyaleWin,
      level_5: values.level5,
    };
  });
}

function fromRows(rows: Array<{ sprite_id: string; owned: boolean; match_capture: boolean; battle_royale_win: boolean; level_5: boolean }>, sprites: CatalogEntry[]): Store {
  const result = createInitialProgress(sprites);
  for (const row of rows) {
    if (row.sprite_id in result) {
      result[row.sprite_id] = {
        owned: row.owned,
        matchCapture: row.match_capture,
        battleRoyaleWin: row.battle_royale_win,
        level5: row.level_5,
      };
    }
  }
  return result;
}

function SpriteThumbnail({ src, alt }: { src: string | null; alt: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);

  if (!src || failed) return <div className="sprite-thumbnail-placeholder" aria-hidden="true">✦</div>;
  return <Image
    className="sprite-thumbnail"
    src={src}
    alt={alt}
    width={64}
    height={64}
    sizes="64px"
    unoptimized
    onError={() => setFailed(true)}
  />;
}

function OwnedMetricMeter({ achieved, total, label }: { achieved: number; total: number; label: string }) {
  const percentage = total > 0 ? Math.round((achieved / total) * 100) : 0;
  return <div className="owned-metric">
    <div className="owned-metric-copy"><span>{label}</span><b>{achieved} / {total}</b></div>
    <div className="owned-metric-track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={achieved}>
      <span className="owned-metric-fill" style={{ width: `${percentage}%` }} />
    </div>
  </div>;
}

function wrapCanvasText(context: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (current && context.measureText(candidate).width > maxWidth) {
      lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    } else current = candidate;
  }
  if (lines.length < maxLines && current) lines.push(current);
  if (lines.length === maxLines && words.join(' ') !== lines.join(' ')) {
    let last = lines[maxLines - 1];
    while (last && context.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
    lines[maxLines - 1] = `${last.trimEnd()}…`;
  }
  return lines;
}

async function createReportPng(items: ShareReportItem[], stats: { total: number; owned: number; missing: number; achievements: number; availableAchievements: number }, scope: ReportScope) {
  const width = 1200;
  const pixelRatio = 2;
  const padding = 36;
  const gap = 16;
  const columns = 3;
  const cardHeight = 150;
  const cardWidth = (width - padding * 2 - gap * (columns - 1)) / columns;
  const rows = Math.ceil(items.length / columns);
  const headerHeight = 230;
  const height = Math.max(520, headerHeight + rows * (cardHeight + gap) + padding + 44);
  const canvas = document.createElement('canvas');
  canvas.width = width * pixelRatio;
  canvas.height = height * pixelRatio;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Este navegador não conseguiu preparar a imagem do relatório.');
  context.scale(pixelRatio, pixelRatio);

  const loadedImages = await Promise.all(items.map((item) => new Promise<HTMLImageElement | null>((resolve) => {
    if (!item.imageUrl) return resolve(null);
    const image = new window.Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = item.imageUrl;
  })));

  context.fillStyle = '#090b12';
  context.fillRect(0, 0, width, height);
  const gradient = context.createLinearGradient(width * 0.62, 0, width, 270);
  gradient.addColorStop(0, '#171d2e');
  gradient.addColorStop(1, '#101420');
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, headerHeight);
  context.fillStyle = '#c6ff5e';
  context.font = '700 14px Arial, sans-serif';
  context.fillText('SPRITE COLLECTION', padding, 42);
  context.fillStyle = '#f3f5fb';
  context.font = '700 34px Arial, sans-serif';
  context.fillText(scope === 'missing' ? 'Sprites que faltam' : 'Relatório da coleção', padding, 92);
  context.fillStyle = '#aab2c5';
  context.font = '16px Arial, sans-serif';
  context.fillText(`Gerado em ${new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(new Date())}`, padding, 120);

  const summary = [
    ['NO CATÁLOGO', String(stats.total)],
    ['JÁ POSSUO', String(stats.owned)],
    ['FALTAM', String(stats.missing)],
    ['CONQUISTAS', `${stats.achievements}/${stats.availableAchievements}`],
  ];
  const summaryGap = 12;
  const summaryWidth = (width - padding * 2 - summaryGap * 3) / 4;
  summary.forEach(([label, value], index) => {
    const x = padding + index * (summaryWidth + summaryGap);
    context.fillStyle = '#111522';
    context.beginPath();
    context.roundRect(x, 146, summaryWidth, 62, 10);
    context.fill();
    context.fillStyle = '#8992a8';
    context.font = '700 10px Arial, sans-serif';
    context.fillText(label, x + 12, 166);
    context.fillStyle = '#f3f5fb';
    context.font = '700 22px Arial, sans-serif';
    context.fillText(value, x + 12, 195);
  });

  items.forEach((item, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = padding + column * (cardWidth + gap);
    const y = headerHeight + row * (cardHeight + gap);
    context.fillStyle = '#111522';
    context.strokeStyle = '#293149';
    context.lineWidth = 1;
    context.beginPath();
    context.roundRect(x, y, cardWidth, cardHeight, 12);
    context.fill();
    context.stroke();

    const imageX = x + 12;
    const imageY = y + 12;
    context.fillStyle = '#1a2133';
    context.beginPath();
    context.roundRect(imageX, imageY, 72, 72, 10);
    context.fill();
    const image = loadedImages[index];
    if (image) {
      context.save();
      context.beginPath();
      context.roundRect(imageX + 3, imageY + 3, 66, 66, 8);
      context.clip();
      const scale = Math.min(66 / image.naturalWidth, 66 / image.naturalHeight);
      const imageWidth = image.naturalWidth * scale;
      const imageHeight = image.naturalHeight * scale;
      context.drawImage(image, imageX + 3 + (66 - imageWidth) / 2, imageY + 3 + (66 - imageHeight) / 2, imageWidth, imageHeight);
      context.restore();
    } else {
      context.fillStyle = '#c6ff5e';
      context.font = '700 30px Arial, sans-serif';
      context.fillText('✦', imageX + 24, imageY + 46);
    }

    const textX = x + 94;
    const textWidth = cardWidth - 106;
    context.fillStyle = '#c6ff5e';
    context.font = '700 13px Arial, sans-serif';
    context.fillText(item.code, textX, y + 25);
    context.fillStyle = '#f3f5fb';
    context.font = '700 14px Arial, sans-serif';
    const nameLines = wrapCanvasText(context, item.name, textWidth, 2);
    nameLines.forEach((line, lineIndex) => context.fillText(line, textX, y + 46 + lineIndex * 17));
    context.fillStyle = '#b8c0d2';
    context.font = '11px Arial, sans-serif';
    const meta = [item.family, item.rarity, item.directFromVault ? 'Direto do Cofre' : null].filter(Boolean).join(' · ') || 'Características não informadas';
    context.fillText(wrapCanvasText(context, meta, textWidth, 1)[0], textX, y + 82);
    context.fillStyle = item.owned ? '#c6ff5e' : '#ff9ba2';
    context.font = '700 11px Arial, sans-serif';
    context.fillText(item.owned ? '✓ TENHO' : '○ FALTANTE', textX, y + 101);
    if (item.exitDate) {
      context.fillStyle = '#f4cd79';
      context.font = '10px Arial, sans-serif';
      const exited = item.exitDate < getTodayIsoDate();
      context.fillText(`${exited ? 'Saiu em' : 'Sai em'} ${formatDateOnly(item.exitDate)}`, x + cardWidth - 112, y + 101);
    }

    const achievements = item.achievements.filter((achievement) => achievement.available);
    const chipGap = 6;
    const chipWidth = (cardWidth - 24 - chipGap * Math.max(0, achievements.length - 1)) / Math.max(1, achievements.length);
    achievements.forEach((achievement, achievementIndex) => {
      const chipX = x + 12 + achievementIndex * (chipWidth + chipGap);
      const chipY = y + 116;
      const achieved = item.owned && achievement.completed;
      context.fillStyle = achieved ? '#263522' : '#1a2133';
      context.beginPath();
      context.roundRect(chipX, chipY, chipWidth, 23, 6);
      context.fill();
      context.fillStyle = achieved ? '#d7ff9a' : '#b8c0d2';
      context.font = '700 10px Arial, sans-serif';
      const prefix = scope === 'missing' ? 'Falta' : achieved ? '✓' : '○';
      const label = `${prefix} ${achievement.label}`;
      context.fillText(wrapCanvasText(context, label, chipWidth - 12, 1)[0], chipX + 6, chipY + 15);
    });
  });

  context.fillStyle = '#8992a8';
  context.font = '11px Arial, sans-serif';
  context.fillText('Sprite Collection · Relatório pessoal', padding, height - 18);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error('Não foi possível gerar o PNG.')), 'image/png'));
  return URL.createObjectURL(blob);
}

export default function Home() {
  const supabase = useMemo(() => createSupabaseClient(), []);
  const [progress, setProgress] = useState<Store>(initial);
  const [characteristics, setCharacteristics] = useState(initialCharacteristics);
  const [catalogEntries, setCatalogEntries] = useState<CatalogEntry[]>(fallbackCatalog);
  const [catalogLoaded, setCatalogLoaded] = useState(!supabase);
  const [ready, setReady] = useState(false);
  const [hasSavedLocalProgress, setHasSavedLocalProgress] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [syncState, setSyncState] = useState<SyncState>('local');
  const [cloudReady, setCloudReady] = useState(false);
  const [syncAttempt, setSyncAttempt] = useState(0);
  const [pendingImport, setPendingImport] = useState<Store | null>(null);
  const [query, setQuery] = useState('');
  const [collectionFilters, setCollectionFilters] = useState<CollectionFilters>({
    all: true,
    owned: false,
    level5: false,
    battleRoyaleWin: false,
    matchCapture: false,
    directFromVault: false,
    hasExitDate: false,
  });
  const [pendingFilter, setPendingFilter] = useState<PendingFilter>('none');
  const [groupByCode, setGroupByCode] = useState(true);
  const [editingProgress, setEditingProgress] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMessage, setAuthMessage] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportScope, setReportScope] = useState<ReportScope>('complete');
  const [reportBusy, setReportBusy] = useState(false);
  const [reportError, setReportError] = useState('');

  useEffect(() => {
    const saved = readLocalProgress();
    setHasSavedLocalProgress(saved !== null);
    setProgress(saved ?? initial);
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  }, [progress, ready]);

  useEffect(() => {
    if (!supabase) {
      setCatalogLoaded(true);
      return;
    }
    let active = true;
    supabase.from('sprites')
      .select('id, code, name, rarity:rarities(name), family:sprite_families(name), direct_from_vault, image_path, exit_date, has_battle_royale_win, has_match_capture, has_level_5')
      .order('code').order('name')
      .then(({ data, error }) => {
        if (!active) return;
        if (error || !data || data.length === 0) {
          setCatalogLoaded(true);
          return;
        }

        const originalProgress = new Map(fallbackCatalog.map((sprite) => [sprite.spriteId, sprite.initiallyOwned]));
        const nextCatalog: CatalogEntry[] = data.map((sprite) => ({
          spriteId: sprite.id,
          code: sprite.code,
          name: sprite.name,
          initiallyOwned: originalProgress.get(sprite.id) ?? false,
        }));
        const nextCharacteristics: Record<string, SpriteCharacteristics> = {};
        for (const sprite of data) {
          const rarityRelation = sprite.rarity as unknown as { name: string } | { name: string }[] | null;
          const rarityName = Array.isArray(rarityRelation) ? rarityRelation[0]?.name : rarityRelation?.name;
          const familyRelation = sprite.family as unknown as { name: string } | { name: string }[] | null;
          const familyName = Array.isArray(familyRelation) ? familyRelation[0]?.name : familyRelation?.name;
          nextCharacteristics[sprite.id] = {
            rarity: rarityName ?? null,
            family: familyName ?? familyByCode[sprite.code] ?? null,
            directFromVault: sprite.direct_from_vault,
            imagePath: sprite.image_path ?? getSpriteImagePath(sprite.code, sprite.name),
            exitDate: sprite.exit_date,
            achievements: {
              battleRoyaleWin: sprite.has_battle_royale_win,
              matchCapture: sprite.has_match_capture,
              level5: sprite.has_level_5,
            },
          };
        }

        setCatalogEntries(nextCatalog);
        setCharacteristics(nextCharacteristics);
        setProgress((previous) => {
          const defaults = createInitialProgress(nextCatalog);
          return Object.fromEntries(nextCatalog.map((sprite) => [sprite.spriteId, previous[sprite.spriteId] ?? defaults[sprite.spriteId]]));
        });
        setCatalogLoaded(true);
      })
      .then(undefined, () => {
        if (active) setCatalogLoaded(true);
      });
    return () => { active = false; };
  }, [supabase]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setUser(data.session?.user ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      setUser(session?.user ?? null);
      if (event === 'PASSWORD_RECOVERY') {
        setAuthMode('password-update');
        setAccountOpen(true);
        setAuthMessage('Defina uma nova senha para sua conta.');
      }
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [supabase]);

  useEffect(() => {
    if (!supabase || !user) {
      setCloudReady(false);
      setPendingImport(null);
      setSyncState('local');
      return;
    }
    if (!catalogLoaded) return;

    let active = true;
    setCloudReady(false);
    setSyncState('loading');
    supabase.from('player_progress')
      .select('sprite_id, owned, match_capture, battle_royale_win, level_5')
      .eq('user_id', user.id)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setSyncState('error');
          setAuthError(`Não foi possível carregar o progresso: ${error.message}`);
          return;
        }
        if (data && data.length > 0) {
          setProgress(fromRows(data, catalogEntries));
          setCloudReady(true);
          setSyncState('cloud');
          return;
        }

        const local = hasSavedLocalProgress ? readLocalProgress(createInitialProgress(catalogEntries)) : null;
        if (local) {
          setPendingImport(local);
          setSyncState('import');
          return;
        }

        setProgress(createInitialProgress(catalogEntries));
        setCloudReady(true);
        setSyncState('cloud');
      });

    return () => { active = false; };
  }, [supabase, user, hasSavedLocalProgress, syncAttempt, catalogLoaded, catalogEntries]);

  useEffect(() => {
    if (!supabase || !user || !cloudReady) return;
    const timer = window.setTimeout(async () => {
      const { error } = await supabase.from('player_progress').upsert(toRows(user.id, progress, catalogEntries));
      setSyncState(error ? 'error' : 'cloud');
      setAuthError(error ? `Não foi possível salvar o progresso: ${error.message}` : '');
    }, 250);
    return () => window.clearTimeout(timer);
  }, [supabase, user, cloudReady, progress, catalogEntries]);

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setAuthBusy(true);
    setAuthError('');
    setAuthMessage('');
    try {
      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        setAuthMessage(data.session
          ? 'Conta criada. Seu progresso será sincronizado.'
          : 'Conta criada. Confira seu e-mail para confirmar o cadastro.');
      } else if (authMode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setAuthMessage('Login realizado. Carregando seu progresso…');
      } else if (authMode === 'reset-request') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin,
        });
        if (error) throw error;
        setAuthMessage('Se houver uma conta para esse e-mail, você receberá o link de recuperação.');
      } else {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setAuthMode('login');
        setPassword('');
        setAuthMessage('Senha atualizada.');
      }
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Não foi possível concluir a operação.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function chooseImport(importExisting: boolean) {
    if (!supabase || !user || !pendingImport) return;
    setSyncState('loading');
    const selected = importExisting ? pendingImport : createInitialProgress(catalogEntries);
    const { error } = await supabase.from('player_progress').upsert(toRows(user.id, selected, catalogEntries));
    if (error) {
      setSyncState('error');
      setAuthError(`Não foi possível iniciar a sincronização: ${error.message}`);
      return;
    }
    setProgress(selected);
    setPendingImport(null);
    setCloudReady(true);
    setSyncState('cloud');
  }

  async function logout() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) setAuthError(error.message);
    else {
      setAccountOpen(false);
      setAuthMessage('Você saiu da sua conta. O progresso local continua salvo neste navegador.');
    }
  }

  function retrySync() {
    setAuthError('');
    setCloudReady(false);
    setSyncAttempt((attempt) => attempt + 1);
  }

  const catalogView = catalogEntries;
  const catalogDefaults = useMemo(() => createInitialProgress(catalogEntries), [catalogEntries]);
  const items = useMemo(() => catalogView.filter((sprite) => {
    const values = progress[sprite.spriteId] ?? catalogDefaults[sprite.spriteId];
    const spriteData = characteristics[sprite.spriteId];
    const match = normalizeSearchText(`${sprite.code} ${sprite.name}`).includes(normalizeSearchText(query.trim()));
    const hasAchievementFilter = collectionFilters.level5 || collectionFilters.battleRoyaleWin || collectionFilters.matchCapture;
    const matchesAchievementCombination = !hasAchievementFilter
      || ((spriteData?.achievements.level5 === false || values.level5 === collectionFilters.level5)
        && (spriteData?.achievements.battleRoyaleWin === false || values.battleRoyaleWin === collectionFilters.battleRoyaleWin)
        && (spriteData?.achievements.matchCapture === false || values.matchCapture === collectionFilters.matchCapture));
    const matchesFlagFilters = collectionFilters.all || (
      (!collectionFilters.owned || values.owned)
      && matchesAchievementCombination
      && (!collectionFilters.directFromVault || (spriteData?.directFromVault ?? false))
      && (!collectionFilters.hasExitDate || Boolean(spriteData?.exitDate))
    );
    const matchesPendingFilter = pendingFilter === 'none'
      || (pendingFilter === 'notOwned' && !values.owned)
      || (pendingFilter === 'missingBattleRoyaleWin' && values.owned && (spriteData?.achievements.battleRoyaleWin ?? true) && !values.battleRoyaleWin)
      || (pendingFilter === 'missingMatchCapture' && values.owned && (spriteData?.achievements.matchCapture ?? true) && !values.matchCapture)
      || (pendingFilter === 'missingLevel5' && values.owned && (spriteData?.achievements.level5 ?? true) && !values.level5);
    return match && matchesFlagFilters && matchesPendingFilter;
  }), [catalogView, query, collectionFilters, pendingFilter, progress, catalogDefaults, characteristics]);
  const owned = catalogView.filter((sprite) => (progress[sprite.spriteId] ?? catalogDefaults[sprite.spriteId]).owned).length;
  const completed = catalogView.filter((sprite) => {
    const values = progress[sprite.spriteId] ?? catalogDefaults[sprite.spriteId];
    const applicable = achievements.filter((achievement) => characteristics[sprite.spriteId]?.achievements[achievement.id] ?? true);
    return applicable.length > 0 && applicable.every((achievement) => values[achievement.id]);
  }).length;
  const availableAchievementCount = catalogView.reduce((total, sprite) => total + achievements.filter((achievement) => characteristics[sprite.spriteId]?.achievements[achievement.id] ?? true).length, 0);
  const count = catalogView.reduce((total, sprite) => {
    const values = progress[sprite.spriteId] ?? catalogDefaults[sprite.spriteId];
    return total + achievements.reduce((spriteTotal, achievement) => spriteTotal
      + Number((characteristics[sprite.spriteId]?.achievements[achievement.id] ?? true) && values[achievement.id]), 0);
  }, 0);
  const achievementMetric = (achievementId: AchievementId) => {
    const eligible = catalogView.filter((sprite) => characteristics[sprite.spriteId]?.achievements[achievementId] ?? true);
    const achieved = eligible.filter((sprite) => (progress[sprite.spriteId] ?? catalogDefaults[sprite.spriteId])[achievementId]).length;
    const ownedEligible = eligible.filter((sprite) => (progress[sprite.spriteId] ?? catalogDefaults[sprite.spriteId]).owned);
    const ownedAchieved = ownedEligible.filter((sprite) => (progress[sprite.spriteId] ?? catalogDefaults[sprite.spriteId])[achievementId]).length;
    return { achieved, total: eligible.length, ownedAchieved, ownedTotal: ownedEligible.length };
  };
  const mastered = achievementMetric('level5');
  const royaleWins = achievementMetric('battleRoyaleWin');
  const matchExtractions = achievementMetric('matchCapture');
  const reportItems = useMemo<ShareReportItem[]>(() => catalogView.map((sprite) => {
    const values = progress[sprite.spriteId] ?? catalogDefaults[sprite.spriteId];
    const data = characteristics[sprite.spriteId];
    return {
      code: sprite.code,
      name: sprite.name,
      family: data?.family ?? null,
      rarity: data?.rarity ?? null,
      directFromVault: data?.directFromVault ?? false,
      exitDate: data?.exitDate ?? null,
      owned: values.owned,
      imageUrl: data?.imagePath && supabase ? supabase.storage.from(SPRITE_IMAGE_BUCKET).getPublicUrl(data.imagePath).data.publicUrl : null,
      achievements: achievements.map((achievement) => ({
        label: achievement.id === 'level5' ? 'Nv. 5' : achievement.id === 'matchCapture' ? 'Partida' : 'Royale',
        available: data?.achievements[achievement.id] ?? true,
        completed: values[achievement.id],
      })),
    };
  }), [catalogView, progress, catalogDefaults, characteristics, supabase]);
  const selectedReportItems = reportScope === 'missing' ? reportItems.filter((item) => !item.owned) : reportItems;
  const itemGroups = useMemo(() => {
    if (!groupByCode) return [];
    const groups = new Map<string, CatalogEntry[]>();
    for (const sprite of items) groups.set(sprite.code, [...(groups.get(sprite.code) ?? []), sprite]);
    return [...groups.entries()];
  }, [items, groupByCode]);

  function update(spriteId: string, field: keyof Progress, value: boolean) {
    setHasSavedLocalProgress(true);
    setProgress((previous) => ({
      ...previous,
      [spriteId]: { ...(previous[spriteId] ?? { owned: false, matchCapture: false, battleRoyaleWin: false, level5: false }), [field]: value },
    }));
  }

  function toggleCollectionFilter(filterId: 'all' | CollectionFilter) {
    setCollectionFilters((previous) => {
      if (filterId === 'all') return { all: !previous.all, owned: false, level5: false, battleRoyaleWin: false, matchCapture: false, directFromVault: false, hasExitDate: false };
      const next = { ...previous, all: false, [filterId]: !previous[filterId] };
      const anySelected = Object.entries(next).some(([key, selected]) => key !== 'all' && selected);
      if (!anySelected) return { all: true, owned: false, level5: false, battleRoyaleWin: false, matchCapture: false, directFromVault: false, hasExitDate: false };
      return next;
    });
  }

  function reset() {
    if (confirm('Apagar todo o progresso salvo neste navegador?')) {
      setHasSavedLocalProgress(true);
      setProgress(createInitialProgress(catalogEntries));
    }
  }

  function toggleProgressEditing() {
    if (editingProgress) {
      setEditingProgress(false);
      return;
    }
    if (confirm('Ativar a edição do progresso? As marcações dos sprites ficarão habilitadas.')) {
      setEditingProgress(true);
    }
  }

  async function downloadReportPng() {
    setReportBusy(true);
    setReportError('');
    try {
      const url = await createReportPng(selectedReportItems, {
        total: reportItems.length,
        owned,
        missing: reportItems.length - owned,
        achievements: count,
        availableAchievements: availableAchievementCount,
      }, reportScope);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${getReportFilename(reportScope)}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setReportError(error instanceof Error ? error.message : 'Não foi possível gerar o PNG.');
    } finally {
      setReportBusy(false);
    }
  }

  function printReportAsPdf() {
    const previousTitle = document.title;
    const reportName = getReportFilename(reportScope);
    const restoreTitle = () => {
      document.title = previousTitle;
      window.removeEventListener('afterprint', restoreTitle);
    };
    document.title = reportName;
    window.addEventListener('afterprint', restoreTitle, { once: true });
    window.print();
  }

  const syncLabel = syncState === 'loading' ? '● SINCRONIZANDO'
    : syncState === 'cloud' ? '● SINCRONIZADO NA NUVEM'
      : syncState === 'error' ? '● ERRO DE SINCRONIZAÇÃO'
        : syncState === 'import' ? '● MIGRAÇÃO PENDENTE'
          : '● SALVO NESTE DISPOSITIVO';

  return <main className="shell">
    <header className="topbar">
      <div className="brand"><div className="brandmark">✦</div><div><strong>SPRITE COLLECTION</strong><span>FORTNITE INFINITO · TEMPORADA 1</span></div></div>
      <div className="topbar-actions"><span className={`local ${syncState === 'error' ? 'sync-error' : ''}`}>{syncLabel}</span>
        {user?.app_metadata?.is_admin === true && <Link className="account-toggle admin-link" href="/admin" aria-label="Administração" title="Administração">
          <svg className="header-action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 8V4H5v7h4"/><path d="M8 8h12v12H8z"/><path d="M12 12h4M12 16h4"/></svg>
          <span className="header-action-label">Admin</span>
        </Link>}
        <button className="account-toggle" onClick={() => setAccountOpen((open) => !open)} aria-label={user ? `Conta de ${user.email}` : 'Entrar ou criar conta'} title={user ? user.email : 'Entrar ou criar conta'}>
          <svg className="header-action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.2 3.2-5 7-5s6.2 1.8 7 5"/></svg>
          <span className="header-action-label">{user ? user.email : 'Entrar / Criar conta'}</span>
        </button>
      </div>
    </header>

    {accountOpen && <section className="account-panel">
      {!supabase ? <><strong>Conexão Supabase não configurada</strong><p>Preencha as variáveis de ambiente e reinicie o servidor.</p></>
        : user && authMode !== 'password-update' ? <>
          <strong>Conta conectada</strong><p>{user.email}</p>
          {syncState === 'error' && <><p className="auth-error">{authError || 'Falha ao sincronizar.'}</p><button className="auth-button secondary" onClick={retrySync}>Tentar sincronizar novamente</button></>}
          <button className="auth-button secondary" onClick={logout}>Sair da conta</button>
        </> : <>
          <strong>{authMode === 'signup' ? 'Criar conta' : authMode === 'reset-request' ? 'Recuperar senha' : authMode === 'password-update' ? 'Definir nova senha' : 'Entrar na sua conta'}</strong>
          <form className="auth-form" onSubmit={handleAuth}>
            {authMode !== 'password-update' && <label>E-mail<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>}
            {authMode !== 'reset-request' && <label>{authMode === 'password-update' ? 'Nova senha' : 'Senha'}<input type="password" autoComplete={authMode === 'login' ? 'current-password' : 'new-password'} minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} /></label>}
            <button className="auth-button" disabled={authBusy}>{authBusy ? 'Aguarde…' : authMode === 'signup' ? 'Criar conta' : authMode === 'reset-request' ? 'Enviar link de recuperação' : authMode === 'password-update' ? 'Salvar nova senha' : 'Entrar'}</button>
          </form>
          {authMode === 'login' && <div className="auth-links"><button onClick={() => { setAuthMode('signup'); setAuthError(''); setAuthMessage(''); }}>Criar conta</button><button onClick={() => { setAuthMode('reset-request'); setAuthError(''); setAuthMessage(''); }}>Esqueci a senha</button></div>}
          {(authMode === 'signup' || authMode === 'reset-request') && <button className="text-button" onClick={() => { setAuthMode('login'); setAuthError(''); setAuthMessage(''); }}>Voltar para entrar</button>}
          {authError && <p className="auth-error">{authError}</p>}{authMessage && <p className="auth-message">{authMessage}</p>}
        </>}
    </section>}

    {syncState === 'import' && pendingImport && <section className="migration-panel">
      <div><strong>Encontramos progresso salvo neste navegador.</strong><p>Sua conta ainda não tem progresso na nuvem. Deseja importar esses dados para {user?.email}?</p></div>
      <div className="migration-actions"><button className="auth-button" onClick={() => chooseImport(true)}>Importar progresso</button><button className="auth-button secondary" onClick={() => chooseImport(false)}>Começar do zero</button></div>
    </section>}

    <section className="hero"><div><p className="eyebrow">SUA COLEÇÃO. SUA EVOLUÇÃO.</p><h1>Domine sua<br/><em>coleção.</em></h1><p className="intro">Registre suas variantes, acompanhe as três conquistas e veja seu progresso crescer.</p></div><div className="hero-symbol">✧</div></section>
    <section className="stats"><article><span>VARIANTES NO CATÁLOGO</span><b>{catalogView.length}</b><small>{new Set(catalogView.map((sprite) => sprite.code)).size} códigos de Elementais</small></article><article><span>VARIANTES POSSUÍDAS</span><b>{owned}<i> / {catalogView.length}</i></b><small>{Math.round(owned / catalogView.length * 100)}% da coleção</small></article><article><span>CONQUISTAS REGISTRADAS</span><b>{count}<i> / {availableAchievementCount}</i></b><small>{completed} sprites com conquistas completas</small></article></section>
    <section className="stats stats-secondary">
      <article><span>ELEMENTAIS DOMINADOS</span><b>{mastered.achieved}<i> / {mastered.total}</i></b><small>Com Nível 5 alcançado</small><OwnedMetricMeter achieved={mastered.ownedAchieved} total={mastered.ownedTotal} label="Dos que tenho" /></article>
      <article><span>VITÓRIAS ROYALE</span><b>{royaleWins.achieved}<i> / {royaleWins.total}</i></b><small>Entre os elementais elegíveis</small><OwnedMetricMeter achieved={royaleWins.ownedAchieved} total={royaleWins.ownedTotal} label="Dos que tenho" /></article>
      <article><span>EXTRAÍDOS NA PARTIDA</span><b>{matchExtractions.achieved}<i> / {matchExtractions.total}</i></b><small>Capturados como únicos na partida</small></article>
    </section>
    <section className="collection-head"><div><p className="eyebrow">CATÁLOGO</p><h2>Minha coleção</h2><p className="muted">{editingProgress ? 'Modo de edição ativo. Atualize suas marcações e conclua quando terminar.' : 'Visualize sua coleção. Para alterar as marcações, use o botão de edição.'}</p></div><div className="progress-actions"><button className="report-open-button" onClick={() => { setReportError(''); setReportOpen(true); }}>Gerar relatório</button><button className="reset" onClick={reset}>Zerar progresso</button></div></section>
    <div className="toolbar"><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por código ou nome..."/><label className="group-toggle"><input type="checkbox" checked={groupByCode} onChange={(event) => setGroupByCode(event.target.checked)} />Agrupar por código</label></div>
    <div className="selector-filter-row"><label className="selector-filter">Filtrar pendências<select value={pendingFilter} onChange={(event) => setPendingFilter(event.target.value as PendingFilter)}><option value="none">Sem filtro adicional</option><option value="notOwned">Elementais não obtidos</option><option value="missingBattleRoyaleWin">Tenho, falta Vitória Royale</option><option value="missingMatchCapture">Tenho, falta retirada única na partida</option><option value="missingLevel5">Tenho, falta dominação (Nv. 5)</option></select></label></div>
    <fieldset className="collection-filters">
      <legend>Filtrar por</legend>
      <label className={collectionFilters.all ? 'is-selected' : ''}><input type="checkbox" checked={collectionFilters.all} onChange={() => toggleCollectionFilter('all')} />Todos</label>
      <label className={collectionFilters.all ? 'is-disabled' : ''}><input type="checkbox" checked={collectionFilters.owned} disabled={collectionFilters.all} onChange={() => toggleCollectionFilter('owned')} />Tenho</label>
      <label className={collectionFilters.all ? 'is-disabled' : ''}><input type="checkbox" checked={collectionFilters.directFromVault} disabled={collectionFilters.all} onChange={() => toggleCollectionFilter('directFromVault')} />Direto do Cofre</label>
      <label className={collectionFilters.all ? 'is-disabled' : ''}><input type="checkbox" checked={collectionFilters.level5} disabled={collectionFilters.all} onChange={() => toggleCollectionFilter('level5')} />👑 Nv. 5</label>
      <label className={collectionFilters.all ? 'is-disabled' : ''}><input type="checkbox" checked={collectionFilters.matchCapture} disabled={collectionFilters.all} onChange={() => toggleCollectionFilter('matchCapture')} />1️⃣ Partida</label>
      <label className={collectionFilters.all ? 'is-disabled' : ''}><input type="checkbox" checked={collectionFilters.battleRoyaleWin} disabled={collectionFilters.all} onChange={() => toggleCollectionFilter('battleRoyaleWin')} />Royale</label>
      <label className={collectionFilters.all ? 'is-disabled' : ''}><input type="checkbox" checked={collectionFilters.hasExitDate} disabled={collectionFilters.all} onChange={() => toggleCollectionFilter('hasExitDate')} />Saída marcada</label>
      <small className="collection-filter-hint">As flags e o seletor são combinados. Conquistas marcadas formam uma combinação exata; “Saída marcada” inclui datas futuras e elementais que já saíram.</small>
    </fieldset>
    <section className={`list ${editingProgress ? 'is-editing-progress' : ''} ${groupByCode ? 'is-grouped' : ''}`}>
      {groupByCode ? itemGroups.map(([code, group]) => <div className="sprite-code-group" key={code}><h3><span>{code}</span><strong>{getDefaultSpriteName(code) ?? characteristics[group[0]?.spriteId]?.family ?? group[0]?.name}</strong><small>{group.length} {group.length === 1 ? 'variante' : 'variantes'}</small></h3><div className="sprite-group-items">{group.map((sprite) => renderSprite(sprite))}</div></div>) : items.map((sprite) => renderSprite(sprite))}
      {items.length === 0 && <div className="empty">Nenhuma variante encontrada.</div>}
    </section>
    {reportOpen && <div className="share-report-dialog-backdrop" onClick={(event) => { if (event.target === event.currentTarget) setReportOpen(false); }}>
      <section className="share-report-dialog" role="dialog" aria-modal="true" aria-labelledby="share-report-title">
        <button className="share-report-close" aria-label="Fechar" onClick={() => setReportOpen(false)}>×</button>
        <p className="eyebrow">COMPARTILHE SUA EVOLUÇÃO</p>
        <h2 id="share-report-title">Gerar relatório</h2>
        <p className="share-report-intro">Escolha o conteúdo e baixe uma imagem ou abra a impressão para salvar em PDF.</p>
        <div className="share-report-options" role="group" aria-label="Conteúdo do relatório">
          <button className={reportScope === 'complete' ? 'is-selected' : ''} onClick={() => { setReportScope('complete'); setReportError(''); }}><strong>Coleção completa</strong><span>{reportItems.length} sprites · conquistas marcadas e faltantes</span></button>
          <button className={reportScope === 'missing' ? 'is-selected' : ''} onClick={() => { setReportScope('missing'); setReportError(''); }}><strong>Somente faltantes</strong><span>{reportItems.length - owned} sprites ainda não obtidos</span></button>
        </div>
        <div className="share-report-summary"><span><b>{selectedReportItems.length}</b> {selectedReportItems.length === 1 ? 'sprite no arquivo' : 'sprites no arquivo'}</span><span>{owned} obtidos · {reportItems.length - owned} faltantes</span></div>
        {reportError && <p className="share-report-error" role="alert">{reportError}</p>}
        {selectedReportItems.length === 0 && <p className="share-report-empty">Você já possui todos os sprites do catálogo. Não há itens faltantes para exportar.</p>}
        <div className="share-report-actions"><button className="edit-progress" disabled={reportBusy || selectedReportItems.length === 0} onClick={printReportAsPdf}>Salvar como PDF</button><button className="share-report-png" disabled={reportBusy || selectedReportItems.length === 0} onClick={downloadReportPng}>{reportBusy ? 'Gerando PNG…' : 'Baixar PNG em alta resolução · 2×'}</button></div>
        <small className="share-report-hint">No diálogo de impressão, escolha “Salvar como PDF”. O relatório considera o catálogo completo, sem aplicar os filtros da tela.</small>
      </section>
    </div>}
    <section className="share-report-print" aria-hidden={!reportOpen}>
      <header className="share-report-print-header"><div><span>SPRITE COLLECTION · RELATÓRIO PESSOAL</span><h1>{reportScope === 'missing' ? 'Sprites que faltam' : 'Minha coleção'}</h1><p>Gerado em {new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(new Date())}</p></div><div className="share-report-print-stats"><div><b>{reportItems.length}</b><span>No catálogo</span></div><div><b>{owned}</b><span>Tenho</span></div><div><b>{reportItems.length - owned}</b><span>Faltam</span></div><div><b>{count}/{availableAchievementCount}</b><span>Conquistas</span></div></div></header>
      <div className="share-report-print-grid">{selectedReportItems.map((item) => <article className="share-report-print-card" key={`${item.code}-${item.name}`}>
        {item.imageUrl ? <img src={item.imageUrl} alt="" /> : <div className="share-report-print-placeholder">✦</div>}
        <div className="share-report-print-copy"><div className="share-report-print-name"><b>{item.code}</b><strong>{item.name}</strong></div><p>{[item.family, item.rarity, item.directFromVault ? 'Direto do Cofre' : null].filter(Boolean).join(' · ') || 'Características não informadas'}</p>{item.exitDate && <small>{item.exitDate < getTodayIsoDate() ? 'Saiu em' : 'Sai em'} {formatDateOnly(item.exitDate)}</small>}<div className={`share-report-print-status ${item.owned ? 'is-owned' : 'is-missing'}`}>{item.owned ? '✓ Tenho' : '○ Faltante'}</div></div>
        <div className="share-report-print-achievements">{item.achievements.filter((achievement) => achievement.available).map((achievement) => <span className={item.owned && achievement.completed ? 'is-complete' : ''} key={achievement.label}>{reportScope === 'missing' ? 'Falta' : item.owned && achievement.completed ? '✓' : '○'} {achievement.label}</span>)}</div>
      </article>)}</div>
      {selectedReportItems.length === 0 && <p className="share-report-print-empty">Não há sprites faltantes nesta coleção.</p>}
    </section>
    <footer><div><strong>SPRITE COLLECTION</strong><p>Projeto comunitário independente, feito por fãs.</p></div><span>{user ? 'Seu progresso é sincronizado com sua conta.' : 'Seu progresso fica salvo neste navegador.'}</span></footer>
    <button className={`floating-edit-progress ${editingProgress ? 'is-editing' : ''}`} onClick={toggleProgressEditing} aria-label={editingProgress ? 'Concluir edição do progresso' : 'Editar progresso'} aria-pressed={editingProgress} title={editingProgress ? 'Concluir edição' : 'Editar progresso'}>
      {editingProgress
        ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>
        : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg>}
    </button>
  </main>;

  function renderSprite(sprite: CatalogEntry) {
      const values = progress[sprite.spriteId] ?? catalogDefaults[sprite.spriteId];
      const spriteId = sprite.spriteId;
      const spriteData = characteristics[spriteId];
      const hasExited = Boolean(spriteData?.exitDate && spriteData.exitDate < getTodayIsoDate());
      const applicableAchievements = achievements.filter((achievement) => spriteData?.achievements[achievement.id] ?? true);
      const isComplete = applicableAchievements.length > 0 && applicableAchievements.every((achievement) => values[achievement.id]);
      const spriteStatus = !values.owned
        ? 'status-not-owned'
        : isComplete
          ? 'status-complete'
          : (spriteData?.achievements.battleRoyaleWin ?? true) && !values.battleRoyaleWin
            ? 'status-missing-victory'
            : 'status-owned-incomplete';
      const imageUrl = spriteData?.imagePath && supabase
        ? supabase.storage.from(SPRITE_IMAGE_BUCKET).getPublicUrl(spriteData.imagePath).data.publicUrl
        : null;
      return <article className={`sprite ${spriteStatus} ${values.owned ? 'is-owned' : ''}`} key={spriteId}>
        <SpriteThumbnail src={imageUrl} alt={sprite.name} />
        <div className="sprite-id">{sprite.code}</div><div className="sprite-name"><strong>{sprite.name}</strong><span>{values.owned ? 'VARIANTE POSSUÍDA' : 'AINDA NÃO POSSUÍDA'}</span><div className="characteristics">{spriteData?.family && <span className="family-tag">{spriteData.family}</span>}{spriteData?.rarity && <span className="rarity-tag">{spriteData.rarity}</span>}{spriteData?.directFromVault && <span className="vault-tag">Direto do Cofre</span>}{spriteData?.exitDate && <span className={`exit-date-tag ${hasExited ? 'is-expired' : 'is-upcoming'}`}>{hasExited ? 'Saiu em' : 'Sai em'} {formatDateOnly(spriteData.exitDate)}</span>}</div></div>
        <label className="own"><input type="checkbox" disabled={!editingProgress} checked={values.owned} onChange={(event) => update(spriteId, 'owned', event.target.checked)}/><span>Tenho</span></label>
        <div className="achievements">{applicableAchievements.map((achievement) => <label key={achievement.id} title={achievement.id === 'matchCapture' ? 'Capturado do sprite gerado durante a própria partida' : undefined} className={values[achievement.id] ? 'ach active' : 'ach'}><input type="checkbox" disabled={!editingProgress} checked={values[achievement.id]} onChange={(event) => update(spriteId, achievement.id, event.target.checked)}/>{achievement.label}</label>)}</div>
        {isComplete && <span className="complete">✓ COMPLETO</span>}
      </article>;
  }
}
