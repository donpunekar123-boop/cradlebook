"use client";

import { FileText, ImageIcon, Loader2, Paperclip, X } from "lucide-react";
import { useRef, useState } from "react";

import { ACCEPT, MAX_FILE_BYTES, MAX_FILES } from "@/lib/upload-rules";

const size = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);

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
  const [files, setFiles] = useState<File[]>([]);
  const [local, setLocal] = useState<string | null>(null);

  const sync = (next: File[]) => {
    const dt = new DataTransfer();
    next.forEach((f) => dt.items.add(f));
    if (ref.current) ref.current.files = dt.files;
    setFiles(next);
  };
  const onChange = () => {
    const picked = Array.from(ref.current?.files ?? []);
    const merged = [...files, ...picked.filter((p) => !files.some((f) => f.name === p.name && f.size === p.size))];
    const tooBig = merged.find((f) => f.size > MAX_FILE_BYTES);
    if (tooBig) setLocal(`${tooBig.name} is over 10 MB`);
    else if (merged.length > MAX_FILES) setLocal(`Up to ${MAX_FILES} files at a time`);
    else setLocal(null);
    const keep = merged.filter((f) => f.size <= MAX_FILE_BYTES).slice(0, MAX_FILES);
    sync(keep);
    if (autoSubmit && keep.length) ref.current?.form?.requestSubmit();
  };

  const msg = local ?? error;
  return (
    <div className="grid gap-2">
      <input ref={ref} id={`fp-${name}`} type="file" name={name} accept={accept} multiple onChange={onChange} className="sr-only" />
      {!autoSubmit && files.length > 0 && (
        <ul className="divide-y divide-hairline rounded-lg border border-input bg-surface">
          {files.map((f, i) => {
            const Icon = f.type === "application/pdf" ? FileText : ImageIcon;
            return (
              <li key={`${f.name}-${i}`} className="flex items-center gap-3 py-2 pr-1 pl-3 text-sm">
                <Icon className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
                <span className="min-w-0 flex-1 truncate">{f.name}</span>
                <span className="text-label text-muted-foreground tabular-nums">{size(f.size)}</span>
                <button
                  type="button"
                  aria-label={`Remove ${f.name}`}
                  onClick={() => sync(files.filter((_, j) => j !== i))}
                  className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
                >
                  <X className="size-4" strokeWidth={1.5} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {pending ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" strokeWidth={1.5} />
          Uploading
        </p>
      ) : (
        (autoSubmit || files.length < MAX_FILES) && (
          <label htmlFor={`fp-${name}`} className="flex w-fit cursor-pointer items-center gap-2 text-sm text-link underline-offset-4 hover:underline">
            <Paperclip className="size-4" strokeWidth={1.5} />
            {!autoSubmit && files.length ? "Add another" : label}
          </label>
        )
      )}
      {msg && <p className="text-label text-destructive">{msg}</p>}
    </div>
  );
}
