import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ImagePlus, Camera, GripVertical, Send, Plus, Check, Grid3x3, PlaySquare, Bookmark, X, MapPin, Settings, ChevronLeft, ChevronRight, Heart, MessageCircle, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { listApprovalItems, type ApprovalItem } from "@/lib/approval-items-api";
import { StorageImage } from "@/components/ui/storage-image";

type MockupPost = ApprovalItem & { mockupCaption: string };

function toHandle(raw: string | undefined | null) {
  if (!raw) return "cliente";
  return raw
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, "")
    .slice(0, 30) || "cliente";
}

export function InstagramMockupWorkspace() {
  const [clientId, setClientId] = useState("");
  const [posts, setPosts] = useState<MockupPost[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  const [openPostId, setOpenPostId] = useState<string | null>(null);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [carouselDragStart, setCarouselDragStart] = useState<number | null>(null);

  const finishCarouselDrag = (clientX: number) => {
    if (carouselDragStart === null || openSlides.length < 2) return;
    const delta = clientX - carouselDragStart;
    if (Math.abs(delta) > 35) {
      setCarouselIndex((index) => delta < 0 ? Math.min(openSlides.length - 1, index + 1) : Math.max(0, index - 1));
    }
    setCarouselDragStart(null);
  };

  const beginCarouselDrag = (clientX: number) => setCarouselDragStart(clientX);

  const { data: clients = [] } = useQuery({
    queryKey: ["mockups", "clients"],
    queryFn: async () => {
      const { data, error } = await supabase.from("clients").select("id, name, company, logo_url").order("name");
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: available = [], isLoading } = useQuery({
    queryKey: ["mockups", "client-artworks", clientId],
    enabled: Boolean(clientId),
    queryFn: async () => {
      const [approvalResult, jobsResult] = await Promise.all([
        listApprovalItems({ client_id: clientId }),
        supabase
          .from("jobs")
          .select("id, title, job_attachments(*)")
          .eq("client_id", clientId)
          .order("created_at", { ascending: false }),
      ]);

      if (jobsResult.error) throw jobsResult.error;

      const jobArts = (jobsResult.data ?? []).flatMap((job: any) =>
        (job.job_attachments ?? []).map((attachment: any) => ({
          id: `attachment-${attachment.id}`,
          client_id: clientId,
          project_id: null,
          job_id: job.id,
          title: attachment.file_name || job.title || "Arte do job",
          description: null,
          content_type: attachment.file_type?.startsWith("video") ? "video" : "image",
          content_url: attachment.file_url,
          content_text: null,
          caption: null,
          thumbnail_url: attachment.file_url,
          status: "pending",
          feedback: null,
          format: "single",
          slides: [],
          slide_statuses: {},
          sent_for_approval_at: attachment.created_at,
          viewed_at: null,
          approved_at: null,
          rejected_at: null,
          sort_order: 0,
          created_by: attachment.user_id,
          created_at: attachment.created_at,
          updated_at: attachment.created_at,
        } as ApprovalItem)),
      );

      const seenUrls = new Set<string>();
      const merged = [...jobArts, ...approvalResult].filter((item) => {
        const key = item.content_url || item.thumbnail_url || item.id;
        if (seenUrls.has(key)) return false;
        seenUrls.add(key);
        return true;
      });

      return merged.sort(
        (a, b) => new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime(),
      );
    },
  });

  const selectedClient = clients.find((client) => client.id === clientId);
  const clientLabel = selectedClient?.company || selectedClient?.name || "Nome do cliente";
  const handle = toHandle(selectedClient?.company || selectedClient?.name);
  const activePost = posts.find((post) => post.id === selectedId);
  const openPost = posts.find((post) => post.id === openPostId);
  const openSlides = openPost?.format === "carousel" && openPost.slides?.length
    ? openPost.slides
    : openPost ? [{ id: openPost.id, url: openPost.content_url || openPost.thumbnail_url || "", kind: openPost.content_type === "video" ? "video" : "image" as const }] : [];
  const unusedItems = available.filter((item) => !posts.some((post) => post.id === item.id));

  const addPost = (item: ApprovalItem) => {
    const next = { ...item, mockupCaption: item.caption ?? "" };
    setPosts((current) => [...current, next]);
    setSelectedId(item.id);
    setCaption(next.mockupCaption);
  };

  const selectPost = (post: MockupPost) => {
    setSelectedId(post.id);
    setCaption(post.mockupCaption);
  };

  const saveCaption = () => {
    if (!selectedId) return;
    setPosts((current) => current.map((post) => post.id === selectedId ? { ...post, mockupCaption: caption } : post));
  };

  const removePost = (id: string) => {
    setPosts((current) => current.filter((post) => post.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const reorderPosts = (fromId: string, toId: string) => {
    if (fromId === toId) return;
    setPosts((current) => {
      const from = current.findIndex((post) => post.id === fromId);
      const to = current.findIndex((post) => post.id === toId);
      if (from === -1 || to === -1) return current;
      const next = [...current];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  const previewPosts = useMemo(() => posts, [posts]);

  return (
    <div className="min-h-full bg-[#f6f7f8] p-4 sm:p-6 lg:p-8">
      <header className="mb-6 flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="font-mono-kasa text-[10px] uppercase tracking-widest text-slate-500">Conteúdo · Aprovação</span>
          <h1 className="mt-1 flex items-center gap-2 font-display text-3xl font-bold tracking-tight text-slate-900"><Camera className="size-7" /> Mockup de Instagram</h1>
          <p className="mt-1 text-sm text-slate-500">Monte o perfil do cliente com peças 1080×1350 e legendas antes de enviar para aprovação.</p>
        </div>
        <Button disabled={!clientId || posts.length === 0} className="gap-2 bg-slate-900 text-white hover:bg-slate-800"><Send className="size-4" /> Enviar para aprovação</Button>
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_390px]">
        <section className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <label className="mb-2 block text-xs font-semibold text-slate-700">1. Escolha o cliente</label>
            <Select value={clientId} onValueChange={(value) => { setClientId(value); setPosts([]); setSelectedId(null); setCaption(""); }}>
              <SelectTrigger className="h-10"><SelectValue placeholder="Selecione um cliente para começar" /></SelectTrigger>
              <SelectContent>{clients.map((client) => <SelectItem key={client.id} value={client.id}>{client.company || client.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-slate-900">2. Escolha as peças</h2>
                <p className="text-xs text-slate-500">Clique em uma peça para adicionar à grade do perfil.</p>
              </div>
              <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-500">{posts.length} selecionadas</span>
            </div>
            {!clientId ? (
              <div className="flex min-h-32 items-center justify-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-400">Selecione um cliente para ver as peças.</div>
            ) : isLoading ? (
              <p className="py-10 text-center text-sm text-slate-500">Carregando peças...</p>
            ) : unusedItems.length === 0 ? (
              <div className="flex min-h-32 items-center justify-center rounded-lg border border-dashed border-slate-200 px-4 text-center text-sm text-slate-400">
                {available.length === 0 ? "Nenhuma arte encontrada para este cliente." : "Todas as peças já estão na grade."}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
                {unusedItems.map((item) => (
                  <button key={item.id} type="button" onClick={() => addPost(item)} className="group relative aspect-[4/5] overflow-hidden rounded-lg bg-slate-100 text-left ring-offset-2 transition hover:ring-2 hover:ring-slate-900">
                    <StorageImage src={item.thumbnail_url || item.content_url || ""} alt="" className="size-full object-cover" />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-2 pt-8 text-[10px] font-medium text-white">{item.title}</span>
                    <span className="absolute right-2 top-2 rounded-full bg-white/90 p-1 opacity-0 transition group-hover:opacity-100"><Plus className="size-3" /></span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {activePost && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-slate-900">3. Ajuste a legenda</h2>
                  <p className="mt-0.5 text-xs text-slate-500">{activePost.title}</p>
                </div>
                <Button type="button" variant="ghost" onClick={() => removePost(activePost.id)} className="h-8 gap-1 text-xs text-slate-500 hover:text-red-600"><X className="size-3.5" /> Tirar do perfil</Button>
              </div>
              <Textarea value={caption} onChange={(event) => setCaption(event.target.value)} placeholder="Escreva a legenda como ela aparecerá no Instagram..." className="min-h-32 resize-y" />
              <Button type="button" onClick={saveCaption} className="mt-3 gap-2 bg-slate-900 text-white"><Check className="size-4" /> Salvar legenda</Button>
            </div>
          )}
        </section>

        <aside className="xl:sticky xl:top-6 xl:self-start">
          <div className="mx-auto w-full max-w-[390px] overflow-hidden rounded-[32px] border-[8px] border-slate-900 bg-white shadow-2xl">
            {/* Barra superior */}
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <p className="text-sm font-bold text-slate-900">{handle}</p>
              <div className="flex items-center gap-3 text-slate-800">
                <Plus className="size-5" />
                <Settings className="size-4" />
              </div>
            </div>

            <div className="max-h-[640px] overflow-y-auto">
              {/* Cabeçalho do perfil */}
              <div className="px-4 pt-4">
                <div className="flex items-center gap-6">
                  <div className="relative size-[77px] shrink-0 rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#962fbf] p-[2.5px]">
                    <div className="size-full overflow-hidden rounded-full border-2 border-white bg-slate-100">
                      {selectedClient?.logo_url ? (
                        <StorageImage src={selectedClient.logo_url} alt="" className="size-full object-cover" thumbWidth={160} />
                      ) : (
                        <div className="flex size-full items-center justify-center text-lg font-bold text-slate-500">{clientLabel.slice(0, 1).toUpperCase()}</div>
                      )}
                    </div>
                  </div>
                  <div className="grid flex-1 grid-cols-3 text-center">
                    {[
                      { value: previewPosts.length, label: "publicações" },
                      { value: "—", label: "seguidores" },
                      { value: "—", label: "seguindo" },
                    ].map((stat) => (
                      <div key={stat.label}>
                        <p className="text-sm font-bold leading-tight text-slate-900">{stat.value}</p>
                        <p className="text-[11px] leading-tight text-slate-500">{stat.label}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-3 leading-snug">
                  <p className="text-[13px] font-semibold text-slate-900">{clientLabel}</p>
                  <p className="text-[12px] text-slate-600">Feed aprovado pela KASA · <span className="text-[#00376b]">@{handle}</span></p>
                  <p className="mt-1 text-[12px] text-slate-500">Planejamento de conteúdo</p>
                </div>

                <div className="mt-3 flex gap-1.5">
                  <button type="button" className="h-8 flex-1 rounded-lg bg-[#efefef] text-xs font-semibold text-slate-900">Seguir</button>
                  <button type="button" className="h-8 flex-1 rounded-lg bg-[#efefef] text-xs font-semibold text-slate-900">Mensagem</button>
                  <button type="button" className="grid h-8 w-8 place-items-center rounded-lg bg-[#efefef] text-slate-900"><MapPin className="size-4" /></button>
                </div>

                {/* Destaques */}
                <div className="mt-4 flex gap-4 pb-1">
                  {["Feed", "Stories", "Lançamentos"].map((highlight) => (
                    <div key={highlight} className="flex w-14 flex-col items-center gap-1">
                      <div className="size-14 rounded-full border border-slate-200 bg-slate-50" />
                      <span className="truncate text-[10px] text-slate-700">{highlight}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Abas */}
              <div className="mt-2 grid grid-cols-3 border-b border-slate-200">
                <div className="flex justify-center border-b-2 border-slate-900 py-2.5 text-slate-900"><Grid3x3 className="size-4" /></div>
                <div className="flex justify-center py-2.5 text-slate-400"><PlaySquare className="size-4" /></div>
                <div className="flex justify-center py-2.5 text-slate-400"><Bookmark className="size-4" /></div>
              </div>

              {/* Grade do perfil — peças 4:5 (1080×1350) */}
              {previewPosts.length === 0 ? (
                <div className="flex min-h-64 flex-col items-center justify-center px-8 py-12 text-center text-slate-400">
                  <ImagePlus className="mb-3 size-10" />
                  <p className="text-sm font-semibold text-slate-500">A grade do perfil aparecerá aqui.</p>
                  <p className="mt-1 text-xs">Selecione as peças ao lado para montar o perfil.</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-[2px] bg-white p-[2px]">
                  {previewPosts.map((post, index) => {
                    const isActive = post.id === selectedId;
                    const isDragging = post.id === dragId;
                    return (
                      <div
                        key={post.id}
                        draggable
                        onDragStart={() => setDragId(post.id)}
                        onDragEnd={() => setDragId(null)}
                        onDragOver={(event) => event.preventDefault()}
                        onDrop={() => { if (dragId) reorderPosts(dragId, post.id); setDragId(null); }}
                        onClick={() => { selectPost(post); setOpenPostId(post.id); setCarouselIndex(0); }}
                        className={`group relative aspect-[4/5] cursor-grab overflow-hidden bg-slate-100 active:cursor-grabbing ${isActive ? "outline outline-2 -outline-offset-2 outline-slate-900" : ""} ${isDragging ? "opacity-40" : ""}`}
                      >
                        <StorageImage src={post.content_url || post.thumbnail_url || ""} alt="" className="size-full object-cover" thumbWidth={420} />
                        {post.content_type === "video" && (
                          <span className="absolute right-1.5 top-1.5 text-white drop-shadow"><PlaySquare className="size-3.5 fill-white/90" /></span>
                        )}
                        <span className="absolute left-1.5 top-1.5 rounded bg-black/55 px-1 text-[9px] font-medium text-white">{index + 1}</span>
                        <button
                          type="button"
                          onClick={(event) => { event.stopPropagation(); removePost(post.id); }}
                          className="absolute bottom-1.5 right-1.5 grid size-5 place-items-center rounded-full bg-white/90 text-slate-700 opacity-0 transition group-hover:opacity-100 hover:bg-red-600 hover:text-white"
                          aria-label="Remover peça"
                        >
                          <X className="size-3" />
                        </button>
                        <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-1.5 pt-6 text-[9px] font-medium leading-tight text-white opacity-0 transition group-hover:opacity-100">
                          {post.mockupCaption ? post.mockupCaption.slice(0, 42) : "Sem legenda"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {openPost && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setOpenPostId(null)}>
                <div className="w-full max-w-[390px] overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
                  <div className="flex items-center justify-between border-b px-3 py-3">
                    <div className="flex items-center gap-2"><div className="size-7 rounded-full bg-slate-200" /><span className="text-xs font-semibold">{handle}</span></div>
                    <button type="button" onClick={() => setOpenPostId(null)} aria-label="Fechar publicação"><X className="size-5" /></button>
                  </div>
                  <div
                    className="relative aspect-[4/5] select-none bg-slate-100"
                    onPointerDown={(event) => beginCarouselDrag(event.clientX)}
                    onPointerUp={(event) => finishCarouselDrag(event.clientX)}
                    onPointerLeave={(event) => finishCarouselDrag(event.clientX)}
                  >
                    <StorageImage src={openSlides[carouselIndex]?.url || ""} alt="" className="pointer-events-none size-full object-cover" />
                    {openSlides.length > 1 && (
                      <div className="absolute inset-x-0 top-2 flex justify-center gap-1">
                        {openSlides.map((slide, index) => (
                          <span key={slide.id} className={`size-1.5 rounded-full ${index === carouselIndex ? "bg-white" : "bg-white/40"}`} />
                        ))}
                      </div>
                    )}
                    {openSlides.length > 1 && (
                      <>
                        <button type="button" onClick={() => setCarouselIndex((index) => Math.max(0, index - 1))} disabled={carouselIndex === 0} className="absolute left-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full bg-white/90 disabled:opacity-30"><ChevronLeft className="size-4" /></button>
                        <button type="button" onClick={() => setCarouselIndex((index) => Math.min(openSlides.length - 1, index + 1))} disabled={carouselIndex === openSlides.length - 1} className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full bg-white/90 disabled:opacity-30"><ChevronRight className="size-4" /></button>
                        <span className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-1 text-[10px] text-white">{carouselIndex + 1}/{openSlides.length}</span>
                      </>
                    )}
                  </div>
                  <div className="p-3">
                    <div className="mb-2 flex gap-3"><Heart className="size-5" /><MessageCircle className="size-5" /><Send className="size-5" /><Bookmark className="ml-auto size-5" /></div>
                    <p className="text-xs font-semibold">{handle}</p>
                    <p className="mt-1 max-h-28 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-slate-700">{openPost.mockupCaption || "Adicione uma legenda para esta publicação."}</p>
                    {openPost.format === "carousel" && <p className="mt-2 text-[10px] text-slate-400">Carrossel · arraste ou use as setas para ver todas as peças</p>}
                  </div>
                </div>
              </div>
            )}

            {/* Barra inferior */}
            <div className="flex items-center justify-around border-t border-slate-200 px-4 py-2.5 text-[10px] text-slate-400">
              <span>⌂ Início</span>
              <span>⌕ Explorar</span>
              <span>♡ Atividade</span>
              <span className="font-semibold text-slate-900">♙ Perfil</span>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-center gap-1 text-[10px] text-slate-400">
            <GripVertical className="size-3" /> Arraste uma peça sobre outra para trocar a ordem
          </div>
        </aside>
      </div>
    </div>
  );
}
