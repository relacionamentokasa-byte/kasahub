import React, { useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileText,
  Images,
  LayoutGrid,
  MessageSquare,
  PenLine,
  Play,
  Send,
  ThumbsUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";

export interface UnifiedPortalProps {
  slug: string;
  client: {
    id: string;
    name: string;
    company?: string | null;
    logo_url?: string | null;
    brand_primary?: string | null;
    brand_secondary?: string | null;
    portal_cover_url?: string | null;
    portal_primary_color?: string | null;
    portal_cover_color?: string | null;
    portal_slug?: string | null;
  };
  jobs?: any[];
  approvalItems?: any[];
  events?: any[];
}

type Filter = "all" | "pending" | "approved" | "rejected";

const FILTERS: Array<{ key: Filter; label: string; icon: React.ElementType }> = [
  { key: "all", label: "Todas", icon: LayoutGrid },
  { key: "pending", label: "Aguardando", icon: Clock3 },
  { key: "approved", label: "Aprovadas", icon: CheckCircle2 },
  { key: "rejected", label: "Ajustes", icon: PenLine },
];

function statusLabel(status: string) {
  if (status === "approved") return "Aprovada";
  if (status === "rejected") return "Ajuste solicitado";
  return "Aguardando você";
}

function thumbnailOf(item: any): string | null {
  const slides = Array.isArray(item?.slides) ? item.slides : [];
  return (
    item?.thumbnail_url ||
    item?.content_url ||
    slides[0]?.thumbnail_url ||
    slides[0]?.url ||
    null
  );
}

function isVideo(item: any): boolean {
  if (item?.content_type === "video") return true;
  const slides = Array.isArray(item?.slides) ? item.slides : [];
  return slides.some((s: any) => s?.kind === "video");
}

export function ClientUnifiedPortal({
  slug,
  client,
  jobs = [],
  approvalItems = [],
  events = [],
}: UnifiedPortalProps) {
  const displayName = client.company || client.name || "Cliente";

  const primaryColor =
    client.portal_primary_color?.trim() ||
    client.brand_primary?.trim() ||
    "#FFBC45";

  const coverColor =
    client.portal_cover_color?.trim() ||
    client.brand_secondary?.trim() ||
    "#0C1618";

  const [items, setItems] = useState<any[]>(approvalItems);
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedPost, setSelectedPost] = useState<any | null>(null);
  const [selectedSlideIndex, setSelectedSlideIndex] = useState(0);
  const [feedbackText, setFeedbackText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const counts = useMemo(
    () => ({
      all: items.length,
      pending: items.filter((it) => it.status === "pending").length,
      approved: items.filter((it) => it.status === "approved").length,
      rejected: items.filter((it) => it.status === "rejected").length,
    }),
    [items],
  );

  const visibleItems = useMemo(
    () => (filter === "all" ? items : items.filter((it) => it.status === filter)),
    [items, filter],
  );

  const handleApprove = async (itemId: string) => {
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/public/portal-approval-action/${slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item_id: itemId, action: "approve" }),
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json?.message || "Não foi possível registrar a aprovação.");
      }

      setItems((prev) =>
        prev.map((it) => (it.id === itemId ? { ...it, status: "approved" } : it)),
      );
      setSelectedPost(null);
      toast.success("Peça aprovada. Obrigado!");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Não foi possível registrar a aprovação.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRequestAdjustment = async () => {
    if (!selectedPost) return;
    const message = feedbackText.trim();
    if (!message) {
      toast.error("Descreva o que precisa ser alterado.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/public/portal-approval-action/${slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          item_id: selectedPost.id,
          action: "reject",
          feedback: message,
        }),
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json?.message || "Não foi possível enviar o pedido de ajuste.");
      }

      setItems((prev) =>
        prev.map((it) =>
          it.id === selectedPost.id
            ? { ...it, status: "rejected", feedback: message }
            : it,
        ),
      );
      setSelectedPost(null);
      setFeedbackText("");
      toast.success("Pedido de ajuste enviado para a equipe.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Não foi possível enviar o pedido de ajuste.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const openItem = (item: any) => {
    setFeedbackText(item.feedback || "");
    setSelectedSlideIndex(0);
    setSelectedPost(item);
  };

  const firstName = displayName.split(" ")[0];
  const selectedThumb = selectedPost ? thumbnailOf(selectedPost) : null;
  const selectedSlides: any[] =
    selectedPost && Array.isArray(selectedPost.slides) ? selectedPost.slides : [];

  return (
    <div
      style={
        {
          "--portal-primary": primaryColor,
          "--portal-cover": coverColor,
        } as React.CSSProperties
      }
      className="min-h-screen bg-[#e9edef] font-sans text-[#0C1618]"
    >
      <div className="mx-auto min-h-screen w-full max-w-[440px] bg-white pb-10 shadow-[0_20px_60px_-20px_rgba(12,22,24,0.35)] md:my-6 md:min-h-[calc(100vh-3rem)] md:overflow-hidden md:rounded-[2.25rem] md:border md:border-black/5">
        {/* Barra de marca */}
        <header
          style={{ backgroundColor: coverColor }}
          className="sticky top-0 z-40 flex h-12 items-center justify-between px-4 text-white"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            {client.logo_url ? (
              <img
                src={client.logo_url}
                alt={displayName}
                className="h-6 max-w-[110px] object-contain"
              />
            ) : (
              <span
                style={{ color: primaryColor }}
                className="font-display text-lg font-black tracking-tight"
              >
                kasa
              </span>
            )}
          </div>
          <span className="text-[11px] font-medium text-white/70">Área de aprovação</span>
        </header>

        {/* Capa */}
        <div
          className="relative w-full"
          style={{
            background: `linear-gradient(135deg, ${coverColor} 0%, ${coverColor} 45%, ${primaryColor} 160%)`,
          }}
        >
          {client.portal_cover_url ? (
            <img src={client.portal_cover_url} alt="" className="block h-auto w-full" />
          ) : <div className="h-24" />}
        </div>

        {/* Cabeçalho do perfil */}
        <section className="px-4">
          <div className="relative pt-4 flex items-end justify-between">
            <div
              className="size-[86px] shrink-0 rounded-full p-[3px] shadow-sm"
              style={{ backgroundColor: "#FFFFFF" }}
            >
              <div
                className="size-full overflow-hidden rounded-full border border-black/5 bg-slate-100"
                style={{ boxShadow: `0 0 0 2px ${primaryColor}22` }}
              >
                {client.logo_url ? (
                  <img
                    src={client.logo_url}
                    alt={displayName}
                    className="size-full object-cover"
                  />
                ) : (
                  <div className="flex size-full items-center justify-center text-xl font-black text-slate-600">
                    {displayName.slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>
            </div>

            <div className="mb-1 flex flex-1 items-end justify-end gap-4 pl-4 sm:gap-5">
              <Stat value={counts.all} label="peças" />
              <Stat value={counts.approved} label="aprovadas" />
              <Stat
                value={counts.pending}
                label="aguardando"
                highlight={counts.pending > 0}
                color={primaryColor}
              />
            </div>
          </div>

          <div className="mt-3">
            <h1 className="text-[15px] font-bold leading-tight tracking-[-0.01em] text-[#0C1618]">
              {displayName}
            </h1>
            <p className="text-[12px] text-slate-400">
              @{client.portal_slug || slug}
            </p>
          </div>

          <p className="mt-2 text-[12px] leading-relaxed text-slate-600">
            Peças criadas pela Kasa para você. Abra uma peça para aprovar ou pedir um ajuste —
            sua resposta volta direto para a equipe.
          </p>

          {counts.pending > 0 && (
            <button
              type="button"
              onClick={() => setFilter("pending")}
              className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-lg text-[13px] font-semibold text-white transition-opacity hover:opacity-90 active:opacity-80"
              style={{ backgroundColor: coverColor }}
            >
              <Clock3 className="size-4" />
              Revisar {counts.pending} {counts.pending === 1 ? "peça" : "peças"}
            </button>
          )}
        </section>

        {/* Destaques */}
        <section className="mt-4 border-b border-slate-100 px-4 pb-4">
          <div className="flex items-start justify-between gap-3">
            {FILTERS.map(({ key, label, icon: Icon }) => {
              const active = filter === key;
              const disabled = key !== "all" && counts[key] === 0;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={disabled}
                  onClick={() => setFilter(key)}
                  aria-pressed={active}
                  className={`group flex w-[72px] shrink-0 flex-col items-center gap-1.5 text-center transition-opacity disabled:opacity-35 ${
                    active ? "" : "opacity-90"
                  }`}
                >
                  <span
                    className="flex size-[62px] items-center justify-center rounded-full transition-colors"
                    style={{
                      boxShadow: active
                        ? `inset 0 0 0 2px ${coverColor}`
                        : `inset 0 0 0 1px rgba(12,22,24,0.12)`,
                      backgroundColor: active ? `${coverColor}0F` : "transparent",
                    }}
                  >
                    <span
                      className="flex size-[54px] items-center justify-center rounded-full"
                      style={{
                        backgroundColor:
                          key === "pending" && counts.pending > 0
                            ? primaryColor
                            : "#F3F5F6",
                        color:
                          key === "pending" && counts.pending > 0
                            ? "#0C1618"
                            : "#5B6B6F",
                      }}
                    >
                      <Icon className="size-5" strokeWidth={1.8} />
                    </span>
                  </span>
                  <span
                    className={`text-[11px] leading-tight ${
                      active ? "font-semibold text-[#0C1618]" : "text-slate-500"
                    }`}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Aba de peças */}
        <div className="flex items-center justify-center gap-2 border-b border-slate-200 pt-3">
          <span className="flex items-center gap-1.5 border-b-2 border-[#0C1618] pb-2.5 text-[11px] font-semibold tracking-[0.02em] text-[#0C1618]">
            <LayoutGrid className="size-3.5" />
            Peças
          </span>
        </div>

        {/* Grade */}
        {visibleItems.length === 0 ? (
          <div className="px-8 py-16 text-center">
            <CheckCircle2 className="mx-auto mb-3 size-9 text-emerald-500" strokeWidth={1.6} />
            <h2 className="text-sm font-bold text-slate-800">
              {items.length === 0 ? "Nada para revisar ainda" : "Nada nesta aba"}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {items.length === 0
                ? "Quando a Kasa enviar uma peça, ela aparece aqui para sua aprovação."
                : "Troque o destaque acima para ver as outras peças."}
            </p>
            {items.length > 0 && (
              <button
                type="button"
                onClick={() => setFilter("all")}
                className="mt-3 text-xs font-semibold text-slate-700 underline underline-offset-4"
              >
                Ver todas as peças
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-[3px] p-[3px]">
            {visibleItems.map((item) => {
              const thumb = thumbnailOf(item);
              const approved = item.status === "approved";
              const rejected = item.status === "rejected";
              const slidesCount = Array.isArray(item.slides) ? item.slides.length : 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openItem(item)}
                  aria-label={`${item.title} — ${statusLabel(item.status)}`}
                  className="group relative aspect-[4/5] overflow-hidden bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0C1618]"
                >
                  {thumb && /\.(mp4|webm|mov)(\?|$)/i.test(thumb) ? (
                    <video src={thumb} muted playsInline preload="metadata" className="size-full object-cover" />
                  ) : thumb ? (
                    <img
                      src={thumb}
                      alt={item.title}
                      loading="lazy"
                      className="size-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                    />
                  ) : (
                    <span className="flex size-full items-center justify-center text-slate-400">
                      <FileText className="size-7" strokeWidth={1.5} />
                    </span>
                  )}

                  {/* Tipo de mídia */}
                  {isVideo(item) && (
                    <span className="absolute left-1.5 top-1.5 text-white drop-shadow">
                      <Play className="size-4 fill-current" />
                    </span>
                  )}
                  {slidesCount > 1 && (
                    <span className="absolute right-1.5 top-1.5 text-white drop-shadow">
                      <Images className="size-4" />
                    </span>
                  )}

                  {/* Situação */}
                  {(approved || rejected) && (
                    <span className="absolute inset-x-0 bottom-0 flex items-center gap-1 px-2 py-1.5 text-[10px] font-semibold text-white">
                      <span
                        className="absolute inset-0"
                        style={{
                          background: approved
                            ? "linear-gradient(to top, rgba(6,78,59,0.85), rgba(6,78,59,0))"
                            : "linear-gradient(to top, rgba(120,53,15,0.85), rgba(120,53,15,0))",
                        }}
                      />
                      <span className="relative flex items-center gap-1">
                        {approved ? <Check className="size-3" /> : <PenLine className="size-3" />}
                        {approved ? "Aprovada" : "Ajuste"}
                      </span>
                    </span>
                  )}

                  {!approved && !rejected && counts.pending > 0 && (
                    <span
                      className="absolute right-1.5 bottom-1.5 size-2 rounded-full ring-2 ring-white"
                      style={{ backgroundColor: primaryColor }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}

        <footer className="px-6 pt-8 text-center">
          <p className="text-[10px] leading-relaxed text-slate-400">
            Link privado de {firstName}. Conteúdo produzido e enviado por Kasa Marketing.
          </p>
        </footer>
      </div>

      {/* Detalhe da peça */}
      <Dialog
        open={!!selectedPost}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedPost(null);
            setFeedbackText("");
          }
        }}
      >
        <DialogContent className="max-h-[92vh] w-[calc(100vw-1rem)] max-w-5xl gap-0 overflow-y-auto overflow-x-hidden p-0 sm:w-[calc(100vw-2rem)] [&>button]:hidden">
          {selectedPost && (
            <>
              <div
                className="flex items-center justify-between px-4 py-3"
                style={{ backgroundColor: coverColor }}
              >
                <DialogHeader className="min-w-0 space-y-0 pr-8 text-left">
                  <DialogTitle className="truncate text-[13px] font-bold leading-snug text-white">
                    {selectedPost.title}
                  </DialogTitle>
                </DialogHeader>
              </div>

              <div className="grid min-h-0 min-w-0 lg:grid-cols-[minmax(0,1.15fr)_minmax(18rem,0.85fr)]">
                <div className="flex min-w-0 items-center justify-center bg-white p-0 sm:p-2">
                  {/* Mídia: sempre contida em uma moldura 4:5 */}
                  {selectedPost.content_type === "video" && selectedPost.content_url ? (
                    <div className="relative aspect-[4/5] max-h-[68vh] w-full max-w-[min(58vw,540px)] overflow-hidden bg-white">
                      <video
                        src={selectedPost.content_url}
                        controls
                        className="h-full w-full object-contain"
                      />
                    </div>
                  ) : selectedSlides.length > 0 ? (
                    <div className="relative aspect-[4/5] max-h-[68vh] w-full max-w-[min(58vw,540px)] overflow-hidden bg-white">
                      <div
                        className="flex h-full w-full touch-pan-y transition-transform duration-200 ease-out"
                        style={{ transform: `translateX(-${selectedSlideIndex * 100}%)` }}
                        onPointerDown={(event) => {
                          (event.currentTarget as HTMLElement).dataset.dragStartX = String(event.clientX);
                        }}
                        onPointerUp={(event) => {
                          const startX = Number((event.currentTarget as HTMLElement).dataset.dragStartX);
                          const delta = event.clientX - startX;
                          if (Math.abs(delta) < 40) return;
                          setSelectedSlideIndex((current) =>
                            Math.max(
                              0,
                              Math.min(
                                selectedSlides.length - 1,
                                current + (delta < 0 ? 1 : -1),
                              ),
                            ),
                          );
                        }}
                      >
                        {selectedSlides.map((slide: any, index: number) => (
                          <div
                            key={slide.id || index}
                            className="relative flex h-full min-w-full shrink-0 grow-0 basis-full items-center justify-center"
                          >
                            {slide.kind === "video" ? (
                              <video src={slide.url} controls className="h-full w-full object-contain" />
                            ) : (
                              <img
                                src={slide.thumbnail_url || slide.url}
                                alt={`Slide ${index + 1}`}
                                className="h-full w-full object-contain"
                              />
                            )}
                            <span className="pointer-events-none absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white">
                              {index + 1}/{selectedSlides.length}
                            </span>
                          </div>
                        ))}
                      </div>
                      {selectedSlideIndex > 0 && (
                        <button
                          type="button"
                          aria-label="Slide anterior"
                          onClick={() => setSelectedSlideIndex((current) => current - 1)}
                          className="absolute left-2 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80"
                        >
                          <ChevronLeft className="size-5" />
                        </button>
                      )}
                      {selectedSlideIndex < selectedSlides.length - 1 && (
                        <button
                          type="button"
                          aria-label="Próximo slide"
                          onClick={() => setSelectedSlideIndex((current) => current + 1)}
                          className="absolute right-2 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80"
                        >
                          <ChevronRight className="size-5" />
                        </button>
                      )}
                    </div>
                  ) : selectedThumb ? (
                    <div className="relative aspect-[4/5] max-h-[68vh] w-full max-w-[min(58vw,540px)] overflow-hidden bg-white">
                      <img src={selectedThumb} alt={selectedPost.title} className="h-full w-full object-contain" />
                    </div>
                  ) : selectedPost.content_text ? (
                    <div className="flex min-h-[420px] max-h-[68vh] w-full max-w-[540px] items-center justify-center overflow-y-auto whitespace-pre-line px-8 py-8 text-[13px] leading-relaxed text-white/80">
                      {selectedPost.content_text}
                    </div>
                  ) : (
                    <div className="flex min-h-[420px] items-center justify-center text-slate-400">
                      <FileText className="size-10" strokeWidth={1.5} />
                    </div>
                  )}
                </div>

                <div className="min-w-0 border-t border-slate-100 bg-white lg:border-l lg:border-t-0">
                  <div className="space-y-4 px-4 pb-5 pt-4">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold ${
                      selectedPost.status === "approved"
                        ? "bg-emerald-50 text-emerald-700"
                        : selectedPost.status === "rejected"
                          ? "bg-amber-50 text-amber-800"
                          : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {selectedPost.status === "approved" ? (
                      <CheckCircle2 className="size-3" />
                    ) : selectedPost.status === "rejected" ? (
                      <PenLine className="size-3" />
                    ) : (
                      <Clock3 className="size-3" />
                    )}
                    {statusLabel(selectedPost.status)}
                  </span>
                  {selectedSlides.length > 1 && (
                    <span className="text-[10px] text-slate-400">
                      {selectedSlides.length} slides — arraste para ver
                    </span>
                  )}
                </div>

                {(selectedPost.description || selectedPost.caption) && (
                  <p className="whitespace-pre-line text-[12px] leading-relaxed text-slate-600">
                    {selectedPost.description || selectedPost.caption}
                  </p>
                )}

                {selectedPost.status === "approved" ? (
                  <div className="rounded-xl bg-emerald-50 px-4 py-3 text-[12px] leading-relaxed text-emerald-900">
                    Esta peça foi aprovada por você. Se algo ainda precisa mudar, escreva abaixo e
                    envie o ajuste.
                  </div>
                ) : null}

                <div className="space-y-2">
                  <label className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-800">
                    <MessageSquare className="size-3.5 text-slate-500" />
                    Precisa de alguma alteração?
                  </label>
                  <Textarea
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    placeholder="Ex.: trocar a logo, ajustar o texto do primeiro slide, usar outra foto..."
                    className="min-h-[80px] resize-none text-[12px]"
                  />
                </div>

                <div className="flex gap-2">
                  <Button
                    disabled={isSubmitting || !feedbackText.trim()}
                    onClick={handleRequestAdjustment}
                    variant="outline"
                    className="h-10 flex-1 text-[12px] font-semibold"
                  >
                    <Send className="mr-1.5 size-3.5" />
                    Pedir ajuste
                  </Button>
                  <Button
                    disabled={isSubmitting}
                    onClick={() => handleApprove(selectedPost.id)}
                    className="h-10 flex-1 text-[12px] font-semibold text-white hover:opacity-90"
                    style={{ backgroundColor: "#0C1618" }}
                  >
                    <ThumbsUp className="mr-1.5 size-3.5" />
                    {selectedPost.status === "approved" ? "Reaprovar" : "Aprovar"}
                  </Button>
                </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Stat({
  value,
  label,
  highlight,
  color,
}: {
  value: number;
  label: string;
  highlight?: boolean;
  color?: string;
}) {
  return (
    <div className="text-center">
      <div className="text-[16px] font-bold leading-none tabular-nums text-[#0C1618]">
        {value}
      </div>
      <div className="mt-1 flex items-center justify-center gap-1 text-[10px] leading-none text-slate-500">
        {highlight && (
          <span
            className="size-1.5 rounded-full"
            style={{ backgroundColor: color, boxShadow: `0 0 0 2px ${color}33` }}
          />
        )}
        {label}
      </div>
    </div>
  );
}

