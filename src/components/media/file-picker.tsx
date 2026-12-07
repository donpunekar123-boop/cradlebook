"use client";

import { upload } from "@vercel/blob/client";
import { FileText, ImageIcon, Loader2, Paperclip, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { ACCEPT, blobField, INCOMING_PREFIX, MAX_FILE_BYTES, MAX_FILES } from "@/lib/upload-rules";

/**
 * On Vercel (NEXT_PUBLIC_DIRECT_UPLOADS=1) each file goes straight to private
 * Blob storage as soon as it is chosen, so it never passes through the 4.5 MB
 * request limit. When the form submits, each finished upload is added to the
 * form data as a small JSON reference (see the "formdata" listener below).
 */
const DIRECT = process.env.NEXT_PUBLIC_DIRECT_UPLOADS === "1";

const size = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);

type Ref = { p: string; n: string };
type Item = { id: string; name: string; size: number; type: string; file?: File; ref?: Ref; failed?: boolean };

/** "Attach photo or PDF": a native multi-file input with a list you can trim. */
export function FilePicker({
  name = "files",
  error,
  label = "Attach a photo or PDF",
  autoSubmit,
  pending,
  accept = ACCEPT,
}: {
  name?: string;
  error?: string;
  label?: string;
  /** Upload as soon as files are chosen (for "add to an existing entry"). */
  autoSubmit?: boolean;
  pending?: boolean;
  /** Narrow the native picker, e.g. photos only for the gallery. */
  accept?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [local, setLocal] = useState<string | null>(null);
  const [uploading, setUploading] = useState(0);
  // Direct mode: finished uploads, read synchronously when the form submits.
  const refs = useRef(new Map<string, Ref>());

  useEffect(() => {
    const form = ref.current?.form;
    if (!DIRECT || !form) return;
    const attach = (e: FormDataEvent) => {
      for (const r of refs.current.values()) e.formData.append(blobField(name), JSON.stringify(r));
    };
    form.addEventListener("formdata", attach);
    return () => form.removeEventListener("formdata", attach);
  }, [name]);

  // ───── Local mode (development and the Docker server): files ride in the form.
  const sync = (next: File[]) => {
    const dt = new DataTransfer();
    next.forEach((f) => dt.items.add(f));
    if (ref.current) ref.current.files = dt.files;
    setItems(next.map((f, i) => ({ id: `${i}-${f.name}`, name: f.name, size: f.size, type: f.type, file: f })));
  };

  const onLocalChange = () => {
    const picked = Array.from(ref.current?.files ?? []);
    const current = items.map((i) => i.file).filter((f): f is File => Boolean(f));
    const merged = [...current, ...picked.filter((p) => !current.some((f) => f.name === p.name && f.size === p.size))];
    const tooBig = merged.find((f) => f.size > MAX_FILE_BYTES);
    if (tooBig) setLocal(`${tooBig.name} is over 10 MB`);
    else if (merged.length > MAX_FILES) setLocal(`Up to ${MAX_FILES} files at a time`);
    else setLocal(null);
    const keep = merged.filter((f) => f.size <= MAX_FILE_BYTES).slice(0, MAX_FILES);
    sync(keep);
    if (autoSubmit && keep.length) ref.current?.form?.requestSubmit();
  };

  // ───── Direct mode (Vercel): upload each file to Blob as it is chosen.
  const onDirectChange = async () => {
    const picked = Array.from(ref.current?.files ?? []);
    if (ref.current) ref.current.value = "";
    const room = MAX_FILES - items.length;
    const tooBig = picked.find((f) => f.size > MAX_FILE_BYTES);
    if (tooBig) setLocal(`${tooBig.name} is over 10 MB`);
    else if (picked.length > room) setLocal(`Up to ${MAX_FILES} files at a time`);
    else setLocal(null);
    const fresh = picked.filter((f) => f.size <= MAX_FILE_BYTES).slice(0, Math.max(0, room));
    if (!fresh.length) return;

    const added: Item[] = fresh.map((f) => ({ id: crypto.randomUUID(), name: f.name, size: f.size, type: f.type, file: f }));
    setItems((prev) => [...prev, ...added]);
    setUploading((n) => n + added.length);

    const results = await Promise.all(
      added.map(async (item): Promise<boolean> => {
        try {
          const res = await upload(`${INCOMING_PREFIX}${crypto.randomUUID()}`, item.file!, {
            access: "private",
            handleUploadUrl: "/api/uploads",
            contentType: item.type || "application/octet-stream",
          });
          refs.current.set(item.id, { p: res.pathname, n: item.name });
          setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, ref: { p: res.pathname, n: item.name }, file: undefined } : i)));
          return true;
        } catch {
          setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, failed: true, file: undefined } : i)));
          setLocal(`${item.name} couldn't be uploaded. Check your connection and try again.`);
          return false;
        } finally {
          setUploading((n) => n - 1);
        }
      }),
    );

    if (autoSubmit && results.every(Boolean)) {
      ref.current?.form?.requestSubmit();
      refs.current.clear();
      setItems([]);
    }
  };

  const remove = (id: string) => {
    if (DIRECT) {
      refs.current.delete(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
    } else {
      sync(items.filter((i) => i.id !== id).map((i) => i.file!));
    }
  };

  const busy = Boolean(pending) || (DIRECT && uploading > 0);
  const msg = local ?? error;
  const count = items.length;
  return (
    <div className="grid gap-2">
      <input
        ref={ref}
        id={`fp-${name}`}
        type="file"
        name={DIRECT ? undefined : name}
        accept={accept}
        multiple
        onChange={DIRECT ? onDirectChange : onLocalChange}
        className="sr-only"
      />
      {!autoSubmit && count > 0 && (
        <ul className="divide-y divide-hairline rounded-lg border border-input bg-surface">
          {items.map((f) => {
            const Icon = f.type === "application/pdf" ? FileText : ImageIcon;
            const waiting = DIRECT && !f.ref && !f.failed;
            return (
              <li key={f.id} className="flex items-center gap-3 py-2 pr-1 pl-3 text-sm">
                <Icon className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
                <span className="min-w-0 flex-1 truncate">{f.name}</span>
                {waiting ? (
                  <Loader2 className="size-4 animate-spin text-muted-foreground" strokeWidth={1.5} />
                ) : (
                  <span className="text-label text-muted-foreground tabular-nums">{f.failed ? "Failed" : size(f.size)}</span>
                )}
                <button
                  type="button"
                  aria-label={`Remove ${f.name}`}
                  onClick={() => remove(f.id)}
                  className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
                >
                  <X className="size-4" strokeWidth={1.5} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {busy ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" strokeWidth={1.5} />
          Uploading
        </p>
      ) : (
        (autoSubmit || count < MAX_FILES) && (
          <label htmlFor={`fp-${name}`} className="flex w-fit cursor-pointer items-center gap-2 text-sm text-link underline-offset-4 hover:underline">
            <Paperclip className="size-4" strokeWidth={1.5} />
            {!autoSubmit && count ? "Add another" : label}
          </label>
        )
      )}
      {msg && <p className="text-label text-destructive">{msg}</p>}
    </div>
  );
}
