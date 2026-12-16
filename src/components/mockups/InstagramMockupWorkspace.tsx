import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ImagePlus, Camera, GripVertical, Send, Plus, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { listApprovalItems, type ApprovalItem } from "@/lib/approval-items-api";
import { StorageImage } from "@/components/ui/storage-image";

type MockupPost = ApprovalItem & { mockupCaption: string };

export function InstagramMockupWorkspace() {
  const [clientId, setClientId] = useState("");
  const [posts, setPosts] = useState<MockupPost[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [caption, setCaption] = useState("");

  const { data: clients = [] } = useQuery({
    queryKey: ["mockups", "clients"],
    queryFn: async () => {
      const { data, error } = await supabase.from("clients").select("id, name, company, logo_url").order("name");
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: available = [], isLoading } = useQuery({
    queryKey: ["mockups", "approval-items", clientId],
    enabled: Boolean(clientId),
    queryFn: () => listApprovalItems({ client_id: clientId }),
  });

  const selectedClient = clients.find((client) => client.id === clientId);
  const activePost = posts.find((post) => post.id === selectedId);
  const unusedItems = available.filter((item) => !posts.some((post) => post.id === item.id));

  const addPost = (item: ApprovalItem) => {
    const next = { ...item, mockupCaption: item.caption ?? "" };
    setPosts((current) => [...current, next]);
    setSelectedId(item.id);
    setCaption(next.mockupCaption);
  };

  const saveCaption = () => {
    if (!selectedId) return;
    setPosts((current) => current.map((post) => post.id === selectedId ? { ...post, mockupCaption: caption } : post));
  };

  const removePost = (id: string) => {
    setPosts((current) => current.filter((post) => post.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const previewPosts = useMemo(() => posts, [posts]);

  return (
    <div className="min-h-full bg-[#f6f7f8] p-4 sm:p-6 lg:p-8">
      <header className="mb-6 flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="font-mono-kasa text-[10px] uppercase tracking-widest text-slate-500">Conteúdo · Aprovação</span>
          <h1 className="mt-1 flex items-center gap-2 font-display text-3xl font-bold tracking-tight text-slate-900"><Camera className="size-7" /> Mockup de Instagram</h1>
          <p className="mt-1 text-sm text-slate-500">Monte o feed do cliente com peças e legendas antes de enviar para aprovação.</p>
        </div>
        <Button disabled={!clientId || posts.length === 0} className="gap-2 bg-slate-900 text-white hover:bg-slate-800"><Send className="size-4" /> Enviar para aprovação</Button>
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_390px]">
        <section className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <label className="mb-2 block text-xs font-semibold text-slate-700">1. Escolha o cliente</label>
            <Select value={clientId} onValueChange={(value) => { setClientId(value); setPosts([]); setSelectedId(null); }}>
              <SelectTrigger className="h-10"><SelectValue placeholder="Selecione um cliente para começar" /></SelectTrigger>
              <SelectContent>{clients.map((client) => <SelectItem key={client.id} value={client.id}>{client.company || client.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between"><div><h2 className="font-semibold text-slate-900">2. Escolha as peças</h2><p className="text-xs text-slate-500">Clique em uma peça para adicionar ao mockup.</p></div><span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-500">{posts.length} selecionadas</span></div>
            {!clientId ? <div className="flex min-h-32 items-center justify-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-400">Selecione um cliente para ver as peças.</div> : isLoading ? <p className="py-10 text-center text-sm text-slate-500">Carregando peças...</p> : <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">{unusedItems.map((item) => <button key={item.id} type="button" onClick={() => addPost(item)} className="group relative aspect-[4/5] overflow-hidden rounded-lg bg-slate-100 text-left ring-offset-2 transition hover:ring-2 hover:ring-slate-900"><StorageImage src={item.thumbnail_url || item.content_url || ""} alt="" className="size-full object-cover" /><span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-2 pt-8 text-[10px] font-medium text-white">{item.title}</span><span className="absolute right-2 top-2 rounded-full bg-white/90 p-1 opacity-0 transition group-hover:opacity-100"><Plus className="size-3" /></span></button>)}</div>}
          </div>

          {activePost && <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h2 className="mb-3 font-semibold text-slate-900">3. Ajuste a legenda</h2><p className="mb-2 text-xs text-slate-500">{activePost.title}</p><Textarea value={caption} onChange={(event) => setCaption(event.target.value)} placeholder="Escreva a legenda como ela aparecerá no Instagram..." className="min-h-32 resize-y" /><Button type="button" onClick={saveCaption} className="mt-3 gap-2 bg-slate-900 text-white"><Check className="size-4" /> Salvar legenda</Button></div>}
        </section>

        <aside className="xl:sticky xl:top-6 xl:self-start"><div className="mx-auto max-w-[390px] overflow-hidden rounded-[28px] border-[8px] border-slate-900 bg-white shadow-2xl"><div className="flex items-center justify-between border-b border-slate-200 px-4 py-3"><div className="flex items-center gap-2"><div className="flex size-8 items-center justify-center rounded-full bg-slate-100 text-xs font-bold">K</div><div><p className="text-xs font-bold text-slate-900">{selectedClient?.company || selectedClient?.name || "Nome do cliente"}</p><p className="text-[10px] text-slate-400">mockup para aprovação</p></div></div><Camera className="size-5 text-slate-700" /></div><div className="max-h-[620px] overflow-y-auto bg-white">{previewPosts.length === 0 ? <div className="flex min-h-80 flex-col items-center justify-center p-8 text-center text-slate-400"><ImagePlus className="mb-3 size-10" /><p className="text-sm">Seu mockup aparecerá aqui.</p><p className="mt-1 text-xs">Selecione as peças ao lado para montar o feed.</p></div> : previewPosts.map((post, index) => <article key={post.id} className="border-b border-slate-200"><div className="flex items-center justify-between px-3 py-2"><div className="flex items-center gap-2"><div className="size-6 rounded-full bg-slate-200" /><span className="text-xs font-semibold">{selectedClient?.company || selectedClient?.name || "cliente"}</span></div><button type="button" onClick={() => removePost(post.id)} className="text-xs text-slate-400 hover:text-red-600">Remover</button></div><StorageImage src={post.content_url || post.thumbnail_url || ""} alt="" className="aspect-square w-full object-cover" /><div className="px-3 py-3"><p className="text-xs font-semibold">{index + 1} publicação</p><p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">{post.mockupCaption || "Adicione uma legenda para esta publicação."}</p></div></article>)}</div><div className="flex justify-around border-t border-slate-200 px-4 py-3 text-[10px] text-slate-400"><span>⌂ Início</span><span>⌕ Explorar</span><span>♡ Atividade</span><span>♙ Perfil</span></div></div><div className="mt-3 flex items-center justify-center gap-1 text-[10px] text-slate-400"><GripVertical className="size-3" /> Arraste futuramente para reorganizar</div></aside>
      </div>
    </div>
  );
}
