"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Gamepad2, Heart, Plus, X } from "lucide-react";
import { CircuitBackdrop } from "@/components/edukids/circuit-backdrop";
import {
  arcadeDisplayVotes,
  localArcadeCatalog,
  readArcadeVotes,
  sortArcadeGames,
  toggleArcadeVote,
} from "@/lib/edukids/arcade/catalog";
import { ArcadeInputError, arcadeErrorMessage, isArcadeInputError } from "@/lib/edukids/arcade/errors";
import { MOCK_ARCADE_GAMES } from "@/lib/edukids/arcade/mock-games";
import { makeCodeRunPageUrl, makeCodeRunSrc } from "@/lib/edukids/arcade/parse-share-id";
import type { ArcadeGame, ArcadeSort, ArcadeVoteMark } from "@/lib/edukids/arcade/types";

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-cyan";

const fieldClass =
  "w-full rounded-2xl border border-brand-darkblue/15 bg-white px-3 py-2.5 text-sm text-brand-darkblue outline-none placeholder:text-brand-darkblue/40 focus-visible:border-brand-cyan dark:border-white/15 dark:bg-white/5 dark:text-white dark:placeholder:text-white/40";

const SORTS: { id: ArcadeSort; label: string }[] = [
  { id: "recientes", label: "Recientes" },
  { id: "votados", label: "Más votados" },
];

const TITLE_MAX = 80;
const AUTHOR_MAX = 60;
const DESCRIPTION_MAX = 180;
const THUMB_MAX_BYTES = 400 * 1024;

function GameThumb({ src, title }: { src: string | null; title: string }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-brand-darkblue">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(circle at 18% 20%, rgba(0,188,235,0.45), transparent 42%), radial-gradient(circle at 82% 84%, rgba(255,200,0,0.3), transparent 40%)",
          }}
        />
        <Gamepad2 className="relative h-12 w-12 text-brand-cyan" aria-hidden="true" />
        <span className="sr-only">Sin miniatura para {title}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`Miniatura de ${title}`}
      className="aspect-[4/3] w-full object-cover"
      onError={() => setFailed(true)}
    />
  );
}

function readImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new ArcadeInputError("La miniatura tiene que ser una imagen."));
      return;
    }
    if (file.size > THUMB_MAX_BYTES) {
      reject(new ArcadeInputError("La miniatura pesa demasiado. Usa una imagen de menos de 400 KB o pega una URL."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new ArcadeInputError("No se pudo leer la miniatura."));
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new ArcadeInputError("No se pudo leer la miniatura."));
    };
    reader.readAsDataURL(file);
  });
}

export function ArcadeBoard() {
  const [games, setGames] = useState<ArcadeGame[]>(MOCK_ARCADE_GAMES);
  const [votes, setVotes] = useState<Record<string, ArcadeVoteMark>>({});
  const [sort, setSort] = useState<ArcadeSort>("recientes");
  const [adding, setAdding] = useState(false);
  const [playing, setPlaying] = useState<ArcadeGame | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void localArcadeCatalog.list().then((next) => {
      if (!active) return;
      setGames(next);
      setVotes(readArcadeVotes());
    });
    return () => {
      active = false;
    };
  }, []);

  const visible = useMemo(() => sortArcadeGames(games, sort, votes), [games, sort, votes]);
  const playSrc = playing ? makeCodeRunSrc(playing.shareId) : null;
  const playPageUrl = playing ? makeCodeRunPageUrl(playing.shareId) : null;

  useEffect(() => {
    if (!adding && !playing) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setAdding(false);
      setPlaying(null);
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [adding, playing]);

  async function onVote(game: ArcadeGame) {
    try {
      setVotes(toggleArcadeVote(game.id));
      setNotice(null);
    } catch (error) {
      setNotice(arcadeErrorMessage(error, "No se pudo registrar el voto."));
    }
  }

  async function onRemove(game: ArcadeGame) {
    try {
      await localArcadeCatalog.remove(game.id);
      setGames(await localArcadeCatalog.list());
      setVotes(readArcadeVotes());
      setNotice(null);
    } catch (error) {
      setNotice(arcadeErrorMessage(error, "No se pudo quitar el juego."));
    }
  }

  return (
    <>
      <section className="relative isolate overflow-hidden bg-brand-darkblue text-white">
        <CircuitBackdrop />
        <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-yellow">MakeCode Arcade</p>
          <h1 className="mt-3 max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl">Arcade</h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
            Juegos hechos en el aula. Pega el enlace de Share, ponle título y ábrelo aquí mismo.
          </p>
          <button
            type="button"
            onClick={() => {
              setNotice(null);
              setAdding(true);
            }}
            className={`ek-btn mt-8 inline-flex items-center gap-2 rounded-full bg-brand-cyan px-5 py-3 text-sm font-bold text-brand-darkblue ${focusRing}`}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Agregar juego
          </button>
        </div>
      </section>

      <section className="bg-brand-light text-brand-darkblue dark:bg-[#070d1c] dark:text-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2" role="toolbar" aria-label="Ordenar juegos">
              {SORTS.map((item) => {
                const selected = sort === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSort(item.id)}
                    className={`ek-btn rounded-full px-4 py-2 text-sm font-bold ${focusRing} ${
                      selected
                        ? "bg-brand-darkblue text-white dark:bg-brand-cyan dark:text-brand-darkblue"
                        : "bg-white text-brand-darkblue ring-1 ring-brand-darkblue/10 dark:bg-white/10 dark:text-white dark:ring-white/10"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <p className="text-sm text-brand-darkblue/60 dark:text-white/60">
              {visible.length} {visible.length === 1 ? "juego" : "juegos"}
            </p>
          </div>

          {notice && (
            <p className="mt-4 rounded-2xl bg-brand-coral/10 px-4 py-3 text-sm font-medium text-brand-coral" role="status">
              {notice}
            </p>
          )}

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((game) => {
              const voted = Boolean(votes[game.id]);
              const voteCount = arcadeDisplayVotes(game, votes);
              return (
                <article
                  key={game.id}
                  className="flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-brand-darkblue/10 dark:bg-white/[0.06] dark:ring-white/10"
                >
                  <GameThumb src={game.thumbnailUrl} title={game.title} />
                  <div className="flex flex-1 flex-col p-5">
                    <h2 className="text-lg font-bold">{game.title}</h2>
                    <p className="mt-1 text-sm font-semibold text-brand-coral">{game.author}</p>
                    {game.description && (
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-brand-darkblue/70 dark:text-white/70">
                        {game.description}
                      </p>
                    )}
                    <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                      <button
                        type="button"
                        aria-pressed={voted}
                        aria-label={voted ? `Quitar voto de ${game.title}` : `Votar por ${game.title}`}
                        onClick={() => void onVote(game)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold ${focusRing} ${
                          voted ? "bg-brand-coral/15 text-brand-coral" : "text-brand-darkblue/70 dark:text-white/70"
                        }`}
                      >
                        <Heart className={`h-4 w-4 text-brand-coral ${voted ? "fill-brand-coral" : ""}`} aria-hidden="true" />
                        {voteCount}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPlaying(game)}
                        className={`ek-btn rounded-full bg-brand-yellow px-4 py-2 text-sm font-bold text-brand-darkblue ${focusRing}`}
                      >
                        Jugar
                      </button>
                    </div>
                    {game.origin === "local" && (
                      <button
                        type="button"
                        onClick={() => void onRemove(game)}
                        className={`mt-3 self-start text-xs font-semibold text-brand-darkblue/50 underline-offset-2 hover:underline dark:text-white/50 ${focusRing}`}
                      >
                        Quitar de este navegador
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {visible.length === 0 && (
            <p className="mt-6 rounded-3xl border border-brand-darkblue/10 px-6 py-10 text-sm text-brand-darkblue/70 dark:border-white/10 dark:text-white/70">
              Todavía no hay juegos. Agrega el primero con su enlace de Share.
            </p>
          )}
        </div>
      </section>

      {adding && (
        <AddGameDialog
          onClose={() => setAdding(false)}
          onSaved={async () => {
            setGames(await localArcadeCatalog.list());
            setAdding(false);
            setNotice("Juego agregado en este navegador.");
          }}
        />
      )}

      {playing && (
        <div
          className="fixed inset-0 z-[80] flex items-stretch justify-center bg-brand-darkblue/90 p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="arcade-play-title"
          onClick={() => setPlaying(null)}
        >
          <div
            className="flex h-[100dvh] w-full max-w-[min(100%,52rem)] flex-col overflow-hidden bg-[#0b1224] shadow-2xl sm:h-[min(96dvh,52rem)] sm:rounded-3xl sm:ring-1 sm:ring-white/10"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-brand-darkblue px-3 py-2.5 text-white sm:px-4 sm:py-3">
              <div className="min-w-0">
                <h2 id="arcade-play-title" className="truncate text-sm font-bold sm:text-base">
                  {playing.title}
                </h2>
                <p className="truncate text-xs text-white/70">{playing.author}</p>
              </div>
              <button
                type="button"
                onClick={() => setPlaying(null)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-sm font-bold ${focusRing}`}
              >
                <X className="h-4 w-4" aria-hidden="true" />
                Cerrar
              </button>
            </div>
            {playSrc ? (
              <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden px-2 py-2 sm:px-4 sm:py-3">
                <div className="relative aspect-[4/3] h-full max-h-full w-auto max-w-full overflow-hidden rounded-xl bg-[#2a2a2a] shadow-lg ring-1 ring-white/10 sm:rounded-2xl">
                  <iframe
                    key={playing.shareId}
                    title={`Jugar ${playing.title}`}
                    src={playSrc}
                    className="absolute inset-0 h-full w-full border-0 bg-[#2a2a2a]"
                    allow="fullscreen; gamepad *"
                    allowFullScreen
                    loading="eager"
                    sandbox="allow-popups allow-popups-to-escape-sandbox allow-forms allow-scripts allow-same-origin allow-pointer-lock"
                  />
                </div>
              </div>
            ) : (
              <p className="grid flex-1 place-items-center px-6 py-12 text-sm text-white/80">
                Este juego no tiene un enlace válido.
              </p>
            )}
            <p className="shrink-0 border-t border-white/5 px-3 py-2 text-center text-[10px] leading-snug text-white/40 sm:px-4 sm:py-2.5 sm:text-[11px]">
              Cerrar arriba · clic fuera en escritorio
              {playPageUrl && (
                <>
                  {" · "}
                  <a
                    href={playPageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-brand-cyan underline underline-offset-2"
                  >
                    Abrir en MakeCode
                  </a>
                </>
              )}
            </p>
          </div>
        </div>
      )}
    </>
  );
}

function AddGameDialog({ onClose, onSaved }: { onClose: () => void; onSaved: () => Promise<void> }) {
  const [shareUrl, setShareUrl] = useState("");
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [description, setDescription] = useState("");
  const [thumbUrl, setThumbUrl] = useState("");
  const [thumbFile, setThumbFile] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onThumbFile(file: File | undefined) {
    if (!file) {
      setThumbFile(null);
      return;
    }
    try {
      setThumbFile(await readImageFile(file));
      setError(null);
    } catch (caught) {
      setThumbFile(null);
      setError(arcadeErrorMessage(caught, "No se pudo leer la miniatura."));
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setHint(null);
    try {
      await localArcadeCatalog.add({
        shareUrl,
        title,
        author,
        description,
        thumbnailUrl: thumbFile || thumbUrl || null,
      });
      await onSaved();
      setSaving(false);
    } catch (caught) {
      if (isArcadeInputError(caught) && caught.code === "duplicate-catalog") {
        setHint(caught.message);
        setError(null);
      } else {
        setError(arcadeErrorMessage(caught, "No se pudo guardar el juego."));
        setHint(null);
      }
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-brand-darkblue/80 p-3 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="arcade-add-title"
      onClick={onClose}
    >
      <form
        onSubmit={(event) => void onSubmit(event)}
        onClick={(event) => event.stopPropagation()}
        className="ek-rise max-h-[92dvh] w-full max-w-lg overflow-auto rounded-3xl bg-white p-5 text-brand-darkblue shadow-2xl sm:p-6 dark:bg-[#121c33] dark:text-white"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-cyan">MakeCode</p>
            <h2 id="arcade-add-title" className="mt-1 text-2xl font-extrabold">
              Agregar juego
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand-light text-brand-darkblue dark:bg-white/10 dark:text-white ${focusRing}`}
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 rounded-2xl bg-brand-light px-3 py-2.5 text-xs leading-relaxed text-brand-darkblue/80 dark:bg-white/10 dark:text-white/85">
          Los juegos que agregas tú se guardan <strong className="font-semibold">solo en este navegador</strong>. No hace falta
          cuenta ni base de datos.
        </p>

        <label className="mt-5 block text-sm font-bold" htmlFor="arcade-share">
          Enlace de Share o código
        </label>
        <input
          id="arcade-share"
          value={shareUrl}
          onChange={(event) => setShareUrl(event.target.value)}
          placeholder="https://makecode.com/_3d5htdL8oLEy o 09729-97011-49128-49398"
          className={`mt-2 ${fieldClass}`}
          autoComplete="off"
          required
        />

        <label className="mt-4 block text-sm font-bold" htmlFor="arcade-title">
          Título
        </label>
        <input
          id="arcade-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={TITLE_MAX}
          placeholder="Mi juego"
          className={`mt-2 ${fieldClass}`}
          required
        />

        <label className="mt-4 block text-sm font-bold" htmlFor="arcade-author">
          Autor
        </label>
        <input
          id="arcade-author"
          value={author}
          onChange={(event) => setAuthor(event.target.value)}
          maxLength={AUTHOR_MAX}
          placeholder="Mateo G."
          className={`mt-2 ${fieldClass}`}
          required
        />

        <label className="mt-4 block text-sm font-bold" htmlFor="arcade-description">
          Descripción corta
        </label>
        <textarea
          id="arcade-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={DESCRIPTION_MAX}
          rows={3}
          placeholder="De qué trata el juego, en una frase."
          className={`mt-2 resize-none ${fieldClass}`}
        />
        <p className="mt-1 text-right text-xs text-brand-darkblue/50 dark:text-white/50">
          {description.length}/{DESCRIPTION_MAX}
        </p>

        <label className="mt-2 block text-sm font-bold" htmlFor="arcade-thumb-url">
          Miniatura <span className="font-medium text-brand-darkblue/50 dark:text-white/50">(opcional)</span>
        </label>
        <input
          id="arcade-thumb-url"
          value={thumbUrl}
          onChange={(event) => setThumbUrl(event.target.value)}
          placeholder="https://…/portada.png"
          className={`mt-2 ${fieldClass}`}
          disabled={Boolean(thumbFile)}
        />
        <label className="mt-3 block text-sm font-medium text-brand-darkblue/70 dark:text-white/70" htmlFor="arcade-thumb-file">
          O sube una imagen
        </label>
        <input
          id="arcade-thumb-file"
          type="file"
          accept="image/*"
          className={`mt-2 block w-full text-sm ${focusRing}`}
          onChange={(event) => void onThumbFile(event.target.files?.[0])}
        />
        {thumbFile && (
          <img src={thumbFile} alt="Vista previa de la miniatura" className="mt-3 h-24 w-full rounded-2xl object-cover" />
        )}

        {hint && (
          <div
            className="mt-4 rounded-2xl border border-brand-cyan/40 bg-brand-cyan/10 px-3 py-3 text-sm text-brand-darkblue dark:text-white"
            role="status"
          >
            <p className="font-medium">{hint}</p>
            <button
              type="button"
              onClick={onClose}
              className={`ek-btn mt-3 inline-flex w-full items-center justify-center rounded-full bg-brand-cyan px-4 py-2.5 text-sm font-bold text-brand-darkblue ${focusRing}`}
            >
              Cerrar y ver la galería
            </button>
          </div>
        )}

        {error && (
          <p className="mt-4 rounded-2xl bg-brand-coral/10 px-3 py-2 text-sm font-medium text-brand-coral" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className={`ek-btn mt-4 inline-flex w-full items-center justify-center rounded-full bg-brand-cyan px-5 py-3 text-sm font-bold text-brand-darkblue disabled:opacity-60 ${focusRing}`}
        >
          {saving ? "Guardando…" : "Guardar juego"}
        </button>
      </form>
    </div>
  );
}
