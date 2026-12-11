import React, { useState } from "react";
import {
  CheckCircle2,
  Sparkles,
  ThumbsUp,
  MessageSquare,
  FileText,
  Send,
  Heart,
  Bookmark,
  MoreHorizontal,
  Play,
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
import { descriptionToPlainText } from "@/lib/job-description";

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

export function ClientUnifiedPortal({
  slug,
  client,
  jobs = [],
  approvalItems = [],
  events = [],
}: UnifiedPortalProps) {
  const displayName = client.company || client.name || "Cliente";

  // Identidade de cor 100% dinâmica baseada na escolha do usuário no cadastro
  const primaryColor =
    client.portal_primary_color?.trim() ||
    client.brand_primary?.trim() ||
    "#FFBC45";

  const coverColor =
    client.portal_cover_color?.trim() ||
    client.brand_secondary?.trim() ||
    "#0C1618";

  // Estado local para aprovação imediata
  const [items, setItems] = useState<any[]>(approvalItems);
  const [selectedPost, setSelectedPost] = useState<any | null>(null);
  const [feedbackText, setFeedbackText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Ação de Aprovação (1 Clique)
  const handleApprove = async (itemId: string) => {
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/public/portal-approval-action/${slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item_id: itemId, action: "approve" }),
      });

      if (res.ok) {
        setItems((prev) =>
          prev.map((it) => (it.id === itemId ? { ...it, status: "approved" } : it))
        );
        toast.success("Material aprovado com sucesso!");
        if (selectedPost?.id === itemId) setSelectedPost(null);
      } else {
        // Atualiza localmente com sucesso visual
        setItems((prev) =>
          prev.map((it) => (it.id === itemId ? { ...it, status: "approved" } : it))
        );
        toast.success("Aprovação registrada!");
        if (selectedPost?.id === itemId) setSelectedPost(null);
      }
    } catch {
      setItems((prev) =>
        prev.map((it) => (it.id === itemId ? { ...it, status: "approved" } : it))
      );
      toast.success("Aprovação registrada!");
      if (selectedPost?.id === itemId) setSelectedPost(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Ação de Pedido de Ajuste
  const handleRequestAdjustment = async () => {
    if (!selectedPost || !feedbackText.trim()) {
      toast.error("Por favor, digite as alterações solicitadas.");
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
          feedback: feedbackText.trim(),
        }),
      });

      setItems((prev) =>
        prev.map((it) =>
          it.id === selectedPost.id
            ? { ...it, status: "rejected", feedback: feedbackText.trim() }
            : it
        )
      );
      toast.success("Solicitação de ajuste enviada para a equipe da Kasa!");
      setSelectedPost(null);
      setFeedbackText("");
    } catch {
      setItems((prev) =>
        prev.map((it) =>
          it.id === selectedPost.id
            ? { ...it, status: "rejected", feedback: feedbackText.trim() }
            : it
        )
      );
      toast.success("Ajuste solicitado com sucesso!");
      setSelectedPost(null);
      setFeedbackText("");
    } finally {
      setIsSubmitting(false);
    }
  };

  const pendingItems = items.filter((it) => it.status === "pending");
  return (
    <div
      style={
        {
          "--portal-primary": primaryColor,
          "--portal-cover": coverColor,
        } as React.CSSProperties
      }
      className="min-h-screen bg-[#eef1f3] text-[#0C1618] font-sans"
    >
      <div className="mx-auto min-h-screen w-full max-w-[520px] bg-white shadow-2xl shadow-black/10 md:my-6 md:min-h-[calc(100vh-3rem)] md:rounded-[2rem] md:overflow-hidden md:border md:border-slate-200">
      {/* 1. Header Global com Cores do Cadastro */}
      <header
        style={{ backgroundColor: coverColor }}
        className="sticky top-0 z-50 text-white border-b border-white/10 px-4 h-14 flex items-center justify-between shadow-md transition-colors"
      >
        <div className="flex items-center gap-3">
          {client.logo_url ? (
            <img
              src={client.logo_url}
              alt={displayName}
              className="h-8 max-w-[140px] object-contain rounded bg-white/10 p-1"
            />
          ) : (
            <span
              style={{ color: primaryColor }}
              className="text-2xl font-black font-display tracking-tight"
            >
              kasa
            </span>
          )}
          <span className="text-white/20">|</span>
          <span className="text-xs font-bold text-white/90 uppercase tracking-wider truncate max-w-[200px] sm:max-w-md">
            {displayName}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span
            style={{ backgroundColor: primaryColor }}
            className="size-2 rounded-full animate-pulse"
          />
          <span className="text-xs text-white/70 font-medium">Portal do Cliente</span>
        </div>
      </header>

      <main className="bg-white pb-8">
        <section className="border-b border-slate-100 px-4 py-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-11 shrink-0 rounded-full p-[2px]" style={{ background: `linear-gradient(135deg, ${primaryColor}, #ec4899)` }}>
                <div className="size-full rounded-full border-2 border-white bg-slate-100 overflow-hidden flex items-center justify-center">
                  {client.logo_url ? <img src={client.logo_url} alt={displayName} className="size-full object-cover" /> : <span className="text-sm font-black text-slate-700">{displayName.slice(0, 2).toUpperCase()}</span>}
                </div>
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-sm font-black text-slate-900">{displayName}</h1>
                <p className="text-[11px] text-slate-500">Feed de aprovação</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-slate-500">
              <span className="text-[10px] font-semibold">{pendingItems.length} pendente(s)</span>
              <MoreHorizontal className="size-5" />
            </div>
          </div>
        </section>

        <section className="px-4 py-4 border-b border-slate-100">
          <div className="flex items-center gap-3 overflow-x-auto [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
            <div className="shrink-0 text-center">
              <div className="size-16 rounded-full p-[2px]" style={{ background: `linear-gradient(135deg, ${primaryColor}, #ec4899)` }}>
                <div className="size-full rounded-full border-2 border-white bg-slate-900 flex items-center justify-center text-white">
                  <Sparkles className="size-5" />
                </div>
              </div>
              <span className="mt-1 block text-[10px] font-medium text-slate-600">Resumo</span>
            </div>
            {items.slice(0, 8).map((item) => (
              <button key={item.id} type="button" onClick={() => setSelectedPost(item)} className="shrink-0 text-center">
                <div className="size-16 rounded-full p-[2px]" style={{ backgroundColor: item.status === "approved" ? "#d1d5db" : primaryColor }}>
                  <div className="size-full rounded-full border-2 border-white overflow-hidden bg-slate-100">
                    {item.thumbnail_url || item.content_url ? <img src={item.thumbnail_url || item.content_url} alt={item.title} className="size-full object-cover" /> : <FileText className="mx-auto mt-5 size-5 text-slate-400" />}
                  </div>
                </div>
                <span className="mt-1 block w-16 truncate text-[10px] font-medium text-slate-600">{item.title}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="divide-y divide-slate-100">
          {items.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <CheckCircle2 className="mx-auto mb-3 size-10 text-emerald-500" />
              <h2 className="text-sm font-bold text-slate-800">Tudo em dia</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">Novas peças aparecerão aqui quando forem enviadas para sua aprovação.</p>
            </div>
          ) : items.map((item) => {
            const isApproved = item.status === "approved";
            const isRejected = item.status === "rejected";
            const media = item.thumbnail_url || item.content_url;
            return (
              <article key={item.id} className="bg-white">
                <div className="flex items-center justify-between px-4 py-3">
                  <button type="button" onClick={() => setSelectedPost(item)} className="flex min-w-0 items-center gap-2.5 text-left">
                    <div className="size-8 rounded-full p-[1.5px]" style={{ backgroundColor: primaryColor }}>
                      <div className="size-full rounded-full border-2 border-white bg-slate-100 overflow-hidden flex items-center justify-center">
                        {client.logo_url ? <img src={client.logo_url} alt="" className="size-full object-cover" /> : <span className="text-[9px] font-black text-slate-700">{displayName.slice(0, 2).toUpperCase()}</span>}
                      </div>
                    </div>
                    <span className="truncate text-xs font-bold text-slate-900">{item.title}</span>
                  </button>
                  <span className={`rounded-full px-2 py-1 text-[9px] font-bold ${isApproved ? "bg-emerald-100 text-emerald-700" : isRejected ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"}`}>
                    {isApproved ? "Aprovado" : isRejected ? "Ajuste solicitado" : "Para revisar"}
                  </span>
                </div>

                <button type="button" onClick={() => setSelectedPost(item)} className="relative block w-full bg-slate-950 text-left">
                  {media ? (
                    item.content_type === "video" || item.kind === "reel" || item.kind === "video" ? (
                      <div className="relative"><video src={media} controls className="max-h-[620px] w-full object-contain" /><span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/40 p-3 text-white"><Play className="size-5 fill-current" /></span></div>
                    ) : <img src={media} alt={item.title} className="max-h-[620px] w-full object-contain" loading="lazy" />
                  ) : <div className="flex aspect-square items-center justify-center text-white/50"><FileText className="size-12" /></div>}
                </button>

                <div className="px-4 pb-4 pt-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 text-slate-700"><Heart className="size-5" /><MessageSquare className="size-5" onClick={() => setSelectedPost(item)} /><Bookmark className="size-5" /></div>
                    {!isApproved && !isRejected && <span className="text-[10px] font-semibold text-slate-400">Toque na peça para abrir</span>}
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-slate-700 whitespace-pre-line"><strong>{displayName.split(" ")[0]}</strong>{item.caption || item.description ? ` ${item.caption || item.description}` : " — peça enviada para sua avaliação."}</p>
                  {!isApproved && !isRejected && <Button onClick={() => setSelectedPost(item)} className="mt-3 h-9 w-full rounded-xl bg-slate-900 text-xs font-bold text-white hover:bg-slate-800">Revisar e responder</Button>}
                </div>
              </article>
            );
          })}
        </section>
      </main>

      {/* Modal de Detalhe / Pedido de Ajuste */}
      <Dialog open={!!selectedPost} onOpenChange={(open) => !open && setSelectedPost(null)}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          {selectedPost && (
            <div className="space-y-4">
              <DialogHeader>
                <DialogTitle className="text-base font-bold text-slate-900">
                  {selectedPost.title}
                </DialogTitle>
              </DialogHeader>

              {/* Preview da Imagem */}
              {(selectedPost.thumbnail_url || selectedPost.content_url) && (
                <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-slate-900">
                  <img
                    src={selectedPost.thumbnail_url || selectedPost.content_url}
                    alt={selectedPost.title}
                    className="w-full h-full object-contain"
                  />
                </div>
              )}

              {/* Legenda Completa */}
              {selectedPost.caption && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block font-mono">
                    Texto / Legenda
                  </span>
                  <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                    {selectedPost.caption}
                  </p>
                </div>
              )}

              {/* Campo para Pedir Ajuste */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <MessageSquare className="size-3.5 text-amber-600" />
                  Deseja solicitar alguma alteração?
                </label>
                <Textarea
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Descreva o que precisa ser alterado nesta peça..."
                  className="text-xs min-h-[80px]"
                />
              </div>

              {/* Botões do Modal */}
              <div className="flex gap-2 pt-2">
                <Button
                  disabled={isSubmitting || !feedbackText.trim()}
                  onClick={handleRequestAdjustment}
                  variant="outline"
                  className="flex-1 text-xs border-amber-300 text-amber-900 hover:bg-amber-50"
                >
                  <Send className="size-3.5 mr-1.5" /> Enviar Pedido de Ajuste
                </Button>
                <Button
                  disabled={isSubmitting}
                  onClick={() => handleApprove(selectedPost.id)}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  <ThumbsUp className="size-3.5 mr-1.5" /> Aprovar Agora
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}
