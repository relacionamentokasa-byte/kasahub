import { useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

interface SharedSlide { id: string; url: string | null; kind?: "image" | "video"; }
interface SharedPost {
  id: string; title: string; content_url: string | null; thumbnail_url: string | null;
  content_type: string; mockupCaption: string; slides?: SharedSlide[];
}
export interface SharedMockupProfile {
  posts: SharedPost[];
  client: { company?: string | null; name?: string | null; logo_url?: string | null } | null;
}

export function InstagramMockupPublicView({ profile }: { profile: SharedMockupProfile }) {
  const [open, setOpen] = useState<SharedPost | null>(null);
  const [index, setIndex] = useState(0);
  const client = profile.client ?? {};
  const label = client.company || client.name || "Cliente";
  const slide = open?.slides?.[index];
  const video = slide ? slide.kind === "video" : open?.content_type === "video";
  const source = slide?.url || open?.content_url || "";
  return <main className="min-h-screen bg-background p-4 sm:p-8">
    <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl bg-card text-card-foreground shadow-xl">
      <header className="flex items-center gap-4 border-b p-5">
        {client.logo_url ? <img src={client.logo_url} alt="" width={64} height={64} className="size-16 rounded-full object-cover" /> : <div className="grid size-16 place-items-center rounded-full bg-muted text-xl font-bold">{label[0]}</div>}
        <div><h1 className="text-lg font-bold">{label}</h1><p className="text-sm text-muted-foreground">Mockup para aprovação</p></div>
      </header>
      <div className="grid grid-cols-3 gap-1 p-1">
        {profile.posts.map(post => <button key={post.id} aria-label={`Abrir ${post.title}`} onClick={() => { setOpen(post); setIndex(0); }} className="aspect-[4/5] overflow-hidden bg-muted">
          {post.content_type === "video" ? <video src={post.content_url || ""} muted playsInline preload="metadata" className="size-full object-contain" /> : <img src={post.content_url || post.thumbnail_url || ""} alt={post.title} width={1080} height={1350} className="size-full object-contain" />}
        </button>)}
      </div>
    </div>
    {open && <div role="dialog" aria-modal="true" aria-label={open.title} className="fixed inset-0 z-50 grid place-items-center bg-background/90 p-4" onClick={() => setOpen(null)} onKeyDown={event => { if (event.key === "Escape") setOpen(null); }}>
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-card text-card-foreground" onClick={event => event.stopPropagation()}>
        <div className="relative aspect-[4/5] bg-muted">
          {video ? <video src={source} aria-label={open.title} controls playsInline preload="metadata" className="size-full object-contain" /> : <img src={source} alt={open.title} width={1080} height={1350} className="size-full object-contain" />}
          <button aria-label="Fechar publicação" onClick={() => setOpen(null)} className="absolute right-2 top-2 rounded-full bg-card p-2"><X /></button>
          {(open.slides?.length ?? 0) > 1 && <>
            <button aria-label="Slide anterior" disabled={index === 0} className="absolute left-2 top-1/2 rounded-full bg-card p-2 disabled:opacity-40" onClick={() => setIndex(current => Math.max(0, current - 1))}><ChevronLeft /></button>
            <button aria-label="Próximo slide" disabled={index === (open.slides?.length ?? 1) - 1} className="absolute right-2 top-1/2 rounded-full bg-card p-2 disabled:opacity-40" onClick={() => setIndex(current => Math.min((open.slides?.length ?? 1) - 1, current + 1))}><ChevronRight /></button>
          </>}
        </div>
        <p className="whitespace-pre-wrap p-4 text-sm">{open.mockupCaption || "Sem legenda."}</p>
      </div>
    </div>}
  </main>;
}
