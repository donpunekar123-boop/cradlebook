import Link from "next/link";
import { SegmentedLinks } from "@/components/feeding/shared";
import { Suspense } from "react";

import { Gallery, UploadPhotos, type PhotoView } from "@/components/photos/gallery";
import { ImportButton } from "@/components/photos/import-button";
import { Empty } from "@/components/shell/empty";
import { ListSkeleton } from "@/components/shell/list-skeleton";
import { PageHeader } from "@/components/shell/page-header";
import { parentLabelFor } from "@/lib/allowlist";
import { db } from "@/lib/db";
import { ageAt, formatDay } from "@/lib/format";
import { getChild, requireViewer } from "@/lib/session";
import { pronounsFor } from "@/lib/pronouns";

export const metadata = { title: "Photos" };

const PAGE = 240;

const FILTERS = [
  { key: "all", label: "All" },
  { key: "favourites", label: "Favourites" },
] as const;

async function Photos({ searchParams }: { searchParams: PageProps<"/photos">["searchParams"] }) {
  const [, child] = await Promise.all([requireViewer(), getChild()]);
  if (!child) return <Empty>Add your child’s profile first</Empty>;
  const pro = pronounsFor(child.pronouns);
  const sp = await searchParams;
  const favourites = sp.show === "favourites";
  const take = Math.min(Math.max(Number(sp.take) || PAGE, PAGE), 5000);

  // The gallery: photos only, not the files attached to health entries or doses.
  const where = {
    childId: child.id,
    kind: "PHOTO" as const,
    healthLogs: { none: {} },
    vaccineDoses: { none: {} },
    ...(favourites ? { isFavorite: true } : {}),
  };
  const [rows, total] = await Promise.all([
    db.mediaItem.findMany({
      where,
      orderBy: [{ takenAt: "desc" }, { createdAt: "desc" }],
      take,
      select: {
        id: true,
        blurDataUrl: true,
        width: true,
        height: true,
        takenAt: true,
        createdAt: true,
        caption: true,
        isFavorite: true,
        author: { select: { email: true } },
      },
    }),
    db.mediaItem.count({ where }),
  ]);

  const photos: PhotoView[] = rows.map((r) => {
    const at = r.takenAt ?? r.createdAt;
    const before = at < child.dateOfBirth;
    return {
      id: r.id,
      blur: r.blurDataUrl,
      width: r.width,
      height: r.height,
      month: formatDay(at, { month: "long", year: "numeric" }),
      date: formatDay(at),
      age: before ? `before ${pro.they} ${pro.was} born` : `at ${ageAt(child.dateOfBirth, at)}`,
      caption: r.caption,
      favorite: r.isFavorite,
      portrait: child.avatarMediaId === r.id,
      by: parentLabelFor(r.author?.email),
    };
  });

  return (
    <>
      <div className="mb-8 flex items-center justify-between gap-4">
        <SegmentedLinks
          label="Filter"
          options={FILTERS.map((f) => ({
            href: f.key === "all" ? "/photos" : "/photos?show=favourites",
            label: f.label,
            active: (favourites ? "favourites" : "all") === f.key,
          }))}
        />
        <span className="shrink-0 text-label text-muted-foreground">{total === 1 ? "1 photo" : `${total} photos`}</span>
      </div>

      {photos.length === 0 ? (
        <Empty>{favourites ? "No favourites yet" : "No photos yet"}</Empty>
      ) : (
        <Gallery photos={photos} />
      )}

      {total > photos.length && (
        <div className="mt-10 border-t border-hairline pt-6 text-center">
          <Link
            href={`/photos?${new URLSearchParams({ ...(favourites ? { show: "favourites" } : {}), take: String(take + PAGE) })}`}
            scroll={false}
            className="text-sm text-link underline-offset-4 hover:underline"
          >
            Show earlier photos
          </Link>
        </div>
      )}
    </>
  );
}

export default function PhotosPage({ searchParams }: PageProps<"/photos">) {
  return (
    <>
      <PageHeader title="Photos" className="flex-wrap">
        <ImportButton />
      </PageHeader>
      <div className="-mt-4 mb-8">
        <UploadPhotos />
      </div>
      <Suspense fallback={<ListSkeleton rows={3} />}>
        <Photos searchParams={searchParams} />
      </Suspense>
    </>
  );
}
