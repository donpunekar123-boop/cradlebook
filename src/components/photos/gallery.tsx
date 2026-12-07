"use client";

import { ChevronLeft, ChevronRight, Download, Frame, Heart, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "@/lib/toast";

import { deletePhoto, saveCaption, setPortrait, toggleFavorite, uploadPhotos, type UploadState } from "@/app/(app)/photos/actions";
import { FilePicker } from "@/components/media/file-picker";
import { keepValues } from "@/lib/keep-values";
import { spring } from "@/lib/motion";
import { ACCEPT_PHOTOS } from "@/lib/upload-rules";
import { cn } from "@/lib/utils";
import { useSubmitTransition } from "@/lib/use-submit-guard";

export type PhotoView = {
  id: string;
  blur: string | null;
  width: number | null;
  height: number | null;
  month: string; // "July 2025", the group heading
  date: string; // "16 Jul 2025"
  age: string; // "at 3 months"
  caption: string | null;
  favorite: boolean;
  portrait: boolean;
  by: string | null; // "Mom" / "Dad"
};

const thumb = (id: string) => `/api/media/${id}?thumb=1`;
const full = (id: string) => `/api/media/${id}`;
const view = (id: string) => `/api/media/${id}?view=1`;

/** Photos from this device, uploaded as soon as they are chosen. */
export function UploadPhotos() {
  const [key, setKey] = useState(0);
  const [state, action, pending] = useActionState<UploadState, FormData>(async (prev, fd) => {
    const r = await uploadPhotos(prev, fd);
    if (r.message) toast(r.message);
    if (r.ok) setKey((k) => k + 1);
    return r;
  }, {});
  return (
    <form key={key} onSubmit={keepValues(action, pending)}>
      <FilePicker label="Add from this device" accept={ACCEPT_PHOTOS} error={state.error} autoSubmit pending={pending} />
    </form>
  );
}

export function Gallery({ photos }: { photos: PhotoView[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const index = open ? photos.findIndex((p) => p.id === open) : -1;

  const groups: { month: string; items: PhotoView[] }[] = [];
  for (const p of photos) {
    const last = groups.at(-1);
    if (last?.month === p.month) last.items.push(p);
    else groups.push({ month: p.month, items: [p] });
  }

  return (
    <>
      <div className="grid gap-10">
        {groups.map((g) => (
          <section key={g.month} aria-label={g.month}>
            <h2 className="mb-3 flex items-baseline justify-between text-title">
              {g.month}
              <span className="font-sans text-label text-muted-foreground">{g.items.length}</span>
            </h2>
            <ul className="-mx-5 grid grid-cols-3 gap-0.5 sm:mx-0 sm:grid-cols-4 sm:gap-2 lg:grid-cols-5">
              {g.items.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => setOpen(p.id)}
                    aria-label={`Photo from ${p.date}${p.caption ? `: ${p.caption}` : ""}`}
                    className="group relative block aspect-square w-full overflow-hidden bg-surface-sunken bg-cover bg-center outline-none focus-visible:ring-2 focus-visible:ring-ring sm:rounded-xl"
                    style={p.blur ? { backgroundImage: `url(${p.blur})` } : undefined}
                  >
                    {/* Private media is streamed by an authenticated route; next/image would cache it. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumb(p.id)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="size-full object-cover transition-opacity duration-300 group-hover:opacity-90"
                    />
                    {p.favorite && (
                      <Heart
                        aria-label="Favourite"
                        className="absolute right-1.5 bottom-1.5 size-4 fill-white text-white drop-shadow-[0_1px_2px_rgb(0_0_0/0.5)]"
                        strokeWidth={1.5}
                      />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <Lightbox
        photos={photos}
        index={index}
        onIndex={(i) => setOpen(photos[i]?.id ?? null)}
        onOpen={setOpen}
        onClose={() => setOpen(null)}
      />
    </>
  );
}

function Lightbox({
  photos,
  index,
  onIndex,
  onOpen,
  onClose,
}: {
  photos: PhotoView[];
  index: number;
  onIndex: (i: number) => void;
  onOpen: (id: string | null) => void;
  onClose: () => void;
}) {
  const p = index >= 0 ? photos[index] : undefined;
  const has = { prev: index > 0, next: index >= 0 && index < photos.length - 1 };
  const go = (d: -1 | 1) => (d < 0 ? has.prev : has.next) && onIndex(index + d);
  const touch = useRef<number | null>(null);

  useEffect(() => {
    if (!p) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("textarea")) return;
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <DialogPrimitive.Root open={Boolean(p)} onOpenChange={(o) => !o && onClose()}>
      <DialogPrimitive.Portal>
        {/* The viewer follows the chosen theme: a light canvas in Morning Mist, night in Midnight Lullaby. */}
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-background data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-50 flex flex-col text-foreground outline-none"
          onTouchStart={(e) => (touch.current = e.touches[0]?.clientX ?? null)}
          onTouchEnd={(e) => {
            const start = touch.current;
            touch.current = null;
            const end = e.changedTouches[0]?.clientX;
            if (start == null || end == null || (e.target as HTMLElement).closest("textarea, button")) return;
            if (end - start > 60) go(-1);
            if (start - end > 60) go(1);
          }}
        >
          {p && (
            <>
              <header className="flex items-center justify-between px-4 pt-[max(env(safe-area-inset-top),1rem)] pb-2">
                <DialogPrimitive.Title className="font-sans text-sm">
                  {p.date} <span className="text-muted-foreground">{p.age}</span>
                </DialogPrimitive.Title>
                <div className="flex items-center gap-3">
                  <span className="text-label text-muted-foreground">
                    {index + 1} of {photos.length}
                  </span>
                  <DialogPrimitive.Close className="grid size-10 place-items-center rounded-full hover:bg-muted" aria-label="Close">
                    <X className="size-5" strokeWidth={1.5} />
                  </DialogPrimitive.Close>
                </div>
              </header>

              <div className="relative min-h-0 flex-1">
                <AnimatePresence initial={false} mode="popLayout">
                  <motion.div
                    key={p.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={spring.gentle}
                    className="absolute inset-0"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={view(p.id)} alt={p.caption ?? `Photo from ${p.date}`} className="size-full object-contain" />
                  </motion.div>
                </AnimatePresence>
                {has.prev && (
                  <button
                    type="button"
                    onClick={() => go(-1)}
                    aria-label="Previous photo"
                    className="absolute top-1/2 left-3 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-background/60 backdrop-blur hover:bg-background/80 sm:grid"
                  >
                    <ChevronLeft className="size-5" strokeWidth={1.5} />
                  </button>
                )}
                {has.next && (
                  <button
                    type="button"
                    onClick={() => go(1)}
                    aria-label="Next photo"
                    className="absolute top-1/2 right-3 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-background/60 backdrop-blur hover:bg-background/80 sm:grid"
                  >
                    <ChevronRight className="size-5" strokeWidth={1.5} />
                  </button>
                )}
              </div>

              <PhotoDetails key={p.id} photo={p} next={photos[index + 1]?.id ?? photos[index - 1]?.id ?? null} onDeleted={onOpen} />
            </>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function PhotoDetails({ photo: p, next, onDeleted }: { photo: PhotoView; next: string | null; onDeleted: (next: string | null) => void }) {
  const [pending, start] = useSubmitTransition();
  // Separate, so saving a caption on blur never disables the button being tapped.
  const [, startCaption] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const [caption, setCaption] = useState(p.caption ?? "");
  const saved = useRef(p.caption ?? "");

  const commit = () => {
    if (caption.trim() === saved.current.trim()) return;
    saved.current = caption;
    startCaption(async () => {
      const r = await saveCaption(p.id, caption);
      if (r.error) toast.error(r.error);
    });
  };

  const action = "flex h-10 items-center gap-2 rounded-full px-3 text-sm transition-colors hover:bg-muted disabled:opacity-50";
  return (
    <footer className="mx-auto grid w-full max-w-2xl gap-3 px-4 pt-3 pb-[max(env(safe-area-inset-bottom),1rem)]">
      <label className="sr-only" htmlFor="photo-caption">
        Caption
      </label>
      <textarea
        id="photo-caption"
        rows={1}
        maxLength={500}
        value={caption}
        placeholder="Add a caption"
        onChange={(e) => setCaption(e.target.value)}
        onBlur={commit}
        className="field-sizing-content max-h-28 w-full resize-none bg-transparent font-serif text-lg leading-snug outline-none placeholder:text-muted-foreground"
      />
      <div className="-mx-3 flex flex-wrap items-center gap-1">
        <button
          type="button"
          disabled={pending}
          aria-pressed={p.favorite}
          onClick={() => start(async () => void (await toggleFavorite(p.id)))}
          className={action}
        >
          <Heart className={cn("size-[18px]", p.favorite && "fill-current")} strokeWidth={1.5} />
          Favourite
        </button>
        <button
          type="button"
          disabled={pending}
          aria-pressed={p.portrait}
          onClick={() =>
            start(async () => {
              await setPortrait(p.portrait ? null : p.id);
              toast(p.portrait ? "Portrait cleared" : "Now on the home page");
            })
          }
          className={action}
        >
          <Frame className="size-[18px]" strokeWidth={1.5} />
          {p.portrait ? "On home" : "Use on home"}
        </button>
        <a href={`${full(p.id)}?download=1`} className={action} aria-label="Download">
          <Download className="size-[18px]" strokeWidth={1.5} />
        </a>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (!confirm) return setConfirm(true);
            start(async () => {
              const r = await deletePhoto(p.id);
              if (r.error) return void toast.error(r.error);
              toast("Photo deleted");
              onDeleted(next);
            });
          }}
          onBlur={() => setConfirm(false)}
          className={cn(action, "ml-auto", confirm && "text-destructive")}
          aria-label={confirm ? "Tap again to delete" : "Delete photo"}
        >
          <Trash2 className="size-[18px]" strokeWidth={1.5} />
          {confirm && "Tap again to delete"}
        </button>
      </div>
      {p.by && <p className="text-label text-muted-foreground">Added by {p.by}</p>}
    </footer>
  );
}
