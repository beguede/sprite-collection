'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { createSupabaseClient } from '@/lib/supabase';
import { SPRITE_IMAGE_BUCKET } from '@/lib/sprite-images';
import { normalizeSearchText } from '@/lib/search';
import { getDefaultSpriteName } from '@/lib/catalog';

type Sprite = {
  id: string;
  code: string;
  name: string;
  family_id: string | null;
  rarity_id: string | null;
  direct_from_vault: boolean;
  has_battle_royale_win: boolean;
  has_match_capture: boolean;
  has_level_5: boolean;
  image_path: string | null;
  exit_date: string | null;
};
type Rarity = { id: string; name: string; sort_order: number };
type Family = { id: string; name: string };

function AdminImagePreview({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (failed) return null;
  return <Image className="admin-sprite-image" src={src} alt={alt} width={72} height={72} unoptimized onError={() => setFailed(true)} />;
}

export default function AdminPage() {
  const supabase = useMemo(() => createSupabaseClient(), []);
  const [user, setUser] = useState<User | null>(null);
  const [sprites, setSprites] = useState<Sprite[]>([]);
  const [rarities, setRarities] = useState<Rarity[]>([]);
  const [families, setFamilies] = useState<Family[]>([]);
  const [query, setQuery] = useState('');
  const [groupByCode, setGroupByCode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setUser(data.session?.user ?? null);
        setLoading(false);
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [supabase]);

  const isAdmin = user?.app_metadata?.is_admin === true;

  useEffect(() => {
    if (!supabase || !isAdmin) return;
    let active = true;
    setLoading(true);
    Promise.all([
      supabase.from('sprites').select('id, code, name, family_id, rarity_id, direct_from_vault, has_battle_royale_win, has_match_capture, has_level_5, image_path, exit_date').order('code').order('name'),
      supabase.from('rarities').select('id, name, sort_order').order('sort_order').order('name'),
      supabase.from('sprite_families').select('id, name').order('name'),
    ]).then(([spriteResult, rarityResult, familyResult]) => {
        if (!active) return;
        if (spriteResult.error) setLoadError(spriteResult.error.message);
        else setSprites((spriteResult.data ?? []) as Sprite[]);
        if (rarityResult.error) setLoadError(rarityResult.error.message);
        else setRarities((rarityResult.data ?? []) as Rarity[]);
        if (familyResult.error) setLoadError(familyResult.error.message);
        else setFamilies((familyResult.data ?? []) as Family[]);
        setLoading(false);
      });
    return () => { active = false; };
  }, [supabase, isAdmin]);

  const visibleSprites = sprites.filter((sprite) =>
    normalizeSearchText(`${sprite.code} ${sprite.name}`).includes(normalizeSearchText(query.trim())),
  );
  const spriteGroups = useMemo(() => {
    if (!groupByCode) return [];
    const groups = new Map<string, Sprite[]>();
    for (const sprite of visibleSprites) groups.set(sprite.code, [...(groups.get(sprite.code) ?? []), sprite]);
    return [...groups.entries()];
  }, [visibleSprites, groupByCode]);

  function edit(id: string, patch: Partial<Sprite>) {
    setSprites((previous) => previous.map((sprite) => sprite.id === id ? { ...sprite, ...patch } : sprite));
    setSavedId((previous) => previous === id ? null : previous);
    setSaveError('');
  }

  async function save(sprite: Sprite) {
    if (!supabase) return;
    setSavingId(sprite.id);
    setSavedId(null);
    setSaveError('');
    const { error } = await supabase.from('sprites').update({
      name: sprite.name.trim(),
      family_id: sprite.family_id || null,
      rarity_id: sprite.rarity_id || null,
      direct_from_vault: sprite.direct_from_vault,
      has_battle_royale_win: sprite.has_battle_royale_win,
      has_match_capture: sprite.has_match_capture,
      has_level_5: sprite.has_level_5,
      image_path: sprite.image_path?.trim() || null,
      exit_date: sprite.exit_date || null,
    }).eq('id', sprite.id);
    if (error) setSaveError(`${sprite.name}: ${error.message}`);
    else setSavedId(sprite.id);
    setSavingId(null);
  }

  return <main className="shell admin-shell">
    <header className="topbar">
      <div className="brand"><div className="brandmark">✦</div><div><strong>SPRITE COLLECTION</strong><span>ADMINISTRAÇÃO DO CATÁLOGO</span></div></div>
      <Link className="account-toggle" href="/">Voltar à coleção</Link>
    </header>

    <section className="admin-heading">
      <p className="eyebrow">CATÁLOGO</p>
    <h1>Sprites e características</h1>
      <p className="muted">Corrija nomes, atualize características, imagens e a data de saída de cada sprite.</p>
    </section>

    {!supabase ? <section className="admin-notice"><strong>Supabase não configurado</strong><p>Defina as variáveis de ambiente e publique novamente.</p></section>
      : loading ? <section className="admin-notice">Carregando catálogo…</section>
        : !user ? <section className="admin-notice"><strong>Entre com uma conta administradora</strong><p><Link href="/">Acesse a coleção</Link> e entre na conta autorizada para editar o catálogo.</p></section>
          : !isAdmin ? <section className="admin-notice"><strong>Acesso restrito</strong><p>Esta conta ainda não tem permissão para administrar o catálogo.</p></section>
            : <>
              <div className="admin-toolbar"><input aria-label="Buscar sprite" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por código ou nome…"/><label className="group-toggle"><input type="checkbox" checked={groupByCode} onChange={(event) => setGroupByCode(event.target.checked)} />Agrupar por código</label><span>{visibleSprites.length} sprites</span></div>
              {loadError && <p className="admin-error">Não foi possível carregar o catálogo: {loadError}</p>}
              {saveError && <p className="admin-error">Não foi possível salvar: {saveError}</p>}
              <section className={`admin-list ${groupByCode ? 'is-grouped' : ''}`}>{groupByCode ? spriteGroups.map(([code, group]) => <div className="admin-code-group" key={code}><h2><span>{code}</span><strong>{getDefaultSpriteName(code) ?? group[0]?.name}</strong><small>{group.length} {group.length === 1 ? 'variante' : 'variantes'}</small></h2><div className="admin-group-items">{group.map((sprite) => renderAdminCard(sprite))}</div></div>) : visibleSprites.map((sprite) => renderAdminCard(sprite))}</section>
            </>}
  </main>;

  function renderAdminCard(sprite: Sprite) {
    function applyAchievementTemplate(template: string) {
      edit(sprite.id, template === 'direct-from-vault'
        ? { has_battle_royale_win: true, has_match_capture: false, has_level_5: true }
        : { has_battle_royale_win: true, has_match_capture: true, has_level_5: true });
    }
    return <article className="admin-card" key={sprite.id}>
                <div className="admin-sprite-title">
                  {sprite.image_path && supabase && <AdminImagePreview src={supabase.storage.from(SPRITE_IMAGE_BUCKET).getPublicUrl(sprite.image_path).data.publicUrl} alt={sprite.name} />}
                  <div><span>{sprite.code}</span><strong>{sprite.name}</strong></div>
                </div>
                <label className="admin-name-field">Nome do sprite<input value={sprite.name} onChange={(event) => edit(sprite.id, { name: event.target.value })} /></label>
                <label className="admin-family-field">Família<select value={sprite.family_id ?? ''} onChange={(event) => edit(sprite.id, { family_id: event.target.value || null })}><option value="">Sem família</option>{families.map((family) => <option key={family.id} value={family.id}>{family.name}</option>)}</select></label>
                <label className="admin-rarity-field">Raridade<select value={sprite.rarity_id ?? ''} onChange={(event) => edit(sprite.id, { rarity_id: event.target.value || null })}><option value="">Sem raridade</option>{rarities.map((rarity) => <option key={rarity.id} value={rarity.id}>{rarity.name}</option>)}</select></label>
                <label className="admin-exit-date-field">Data de Saída<input type="date" value={sprite.exit_date ?? ''} onChange={(event) => edit(sprite.id, { exit_date: event.target.value || null })} /></label>
                <label className="vault-checkbox"><input type="checkbox" checked={sprite.direct_from_vault} onChange={(event) => edit(sprite.id, { direct_from_vault: event.target.checked })} />Direto do Cofre</label>
                <label className="admin-image-path-field">Caminho da imagem<input value={sprite.image_path ?? ''} onChange={(event) => edit(sprite.id, { image_path: event.target.value || null })} placeholder={`sprites/${sprite.code}/nome-do-sprite.webp`} /></label>
                <div className="admin-achievement-config">
                  <div className="admin-achievement-heading"><strong>Conquistas aplicáveis</strong><select aria-label={`Aplicar modelo de conquistas para ${sprite.name}`} value="" onChange={(event) => { if (event.target.value) applyAchievementTemplate(event.target.value); }}><option value="">Aplicar modelo…</option><option value="normal">Normal · todas as conquistas</option><option value="direct-from-vault">Direto do Cofre · sem Conquista na Partida</option></select></div>
                  <div className="admin-achievement-options">
                    <label><input type="checkbox" checked={sprite.has_battle_royale_win} onChange={(event) => edit(sprite.id, { has_battle_royale_win: event.target.checked })} />Vitória Royale</label>
                    <label><input type="checkbox" checked={sprite.has_match_capture} onChange={(event) => edit(sprite.id, { has_match_capture: event.target.checked })} />Conquista na Partida</label>
                    <label><input type="checkbox" checked={sprite.has_level_5} onChange={(event) => edit(sprite.id, { has_level_5: event.target.checked })} />Nível 5</label>
                  </div>
                </div>
                <div className="admin-save-row"><button className="auth-button" disabled={savingId === sprite.id} onClick={() => save(sprite)}>{savingId === sprite.id ? 'Salvando…' : 'Salvar alterações'}</button>{savedId === sprite.id && <span className="auth-message">Salvo</span>}</div>
              </article>;
  }
}
