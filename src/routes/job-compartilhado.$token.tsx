import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock3,
  Download,
  FileUp,
  Loader2,
  Paperclip,
  Send,
  Upload,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { AttachmentViewer } from "@/components/AttachmentViewer";
import { FileThumbnail } from "@/components/FileThumbnail";
import {
  uploadPublicJobAttachmentWithProgress,
  type JobShareAttachment,
  type JobUploadProgress,
} from "@/lib/job-share-client";
import { sanitizeJobDescription } from "@/lib/job-description";

type PublicJob = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  due_date: string | null;
  progress_percentage: number | null;
  completed_steps: number | null;
  total_steps: number | null;
  updated_at: string;
  project_id: string | null;
  planning_month: string | null;
};

type PublicChecklistItem = {
  id: string;
  content: string;
  done: boolean;
  order_index: number;
  partner_id: string | null;
};

type PublicPartner = {
  id: string;
  name: string;
  photo_url: string | null;
} | null;

type PublicJobPayload = {
  job: PublicJob;
  partner: PublicPartner;
  checklist: PublicChecklistItem[];
  attachments: JobShareAttachment[];
  expires_at: string;
};

type UploadItem = {
  name: string;
  size: number;
  status: "pending" | "uploading" | "done" | "error";
  percent: number;
  error?: string;
};

const STATUS_LABELS: Record<string, string> = {
  not_started: "Nova demanda",
  in_progress: "Em andamento",
  review: "Em correção",
  paused: "Aguardando retorno",
  done: "Concluído",
};

export const Route = createFileRoute("/job-compartilhado/$token")({
  ssr: false,
  head: () => ({
    meta: [{ title: "Job compartilhado · KASA HUB" }],
  }),
  component: SharedJobPage,
});

function formatBytes(size: number | null | undefined) {
  if (!size) return "";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function getUploadError(error: unknown) {
  return error instanceof Error ? error.message : "Não foi possível enviar o arquivo.";
}

function SharedJobPage() {
  const { token } = Route.useParams();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [viewerConfig, setViewerConfig] = useState<{ url: string; name: string } | null>(null);
  const [uploadItems, setUploadItems] = useState<UploadItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [note, setNote] = useState("");
  const [isCompleting, setIsCompleting] = useState(false);
  const [completedAt, setCompletedAt] = useState<Date | null>(null);

  const query = useQuery<PublicJobPayload>({
    queryKey: ["public-job-share", token],
    queryFn: async () => {
      const response = await fetch(`/api/public/job-share/${encodeURIComponent(token)}`, {
        cache: "no-store",
      });
      if (!response.ok) {
        if (response.status === 410) {
          throw new Error("Este link expirou ou foi revogado.");
        }
        if (response.status === 404) {
          throw new Error("Este link não é válido.");
        }
        throw new Error("Não foi possível carregar o job compartilhado.");
      }
      return response.json() as Promise<PublicJobPayload>;
    },
    retry: false,
  });

  const isUploading = uploadItems.some((item) => item.status === "uploading");

  const updateUploadItem = (index: number, patch: Partial<UploadItem>) => {
    setUploadItems((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    );
  };

  const uploadFiles = async (files: File[]) => {
    if (!files.length || isUploading) return;

    const nextItems: UploadItem[] = files.map((file) => ({
      name: file.name,
      size: file.size,
      status: "pending",
      percent: 0,
    }));
    setUploadItems(nextItems);

    let uploadedCount = 0;
    for (const [index, file] of files.entries()) {
      updateUploadItem(index, { status: "uploading", percent: 0, error: undefined });
      try {
        await uploadPublicJobAttachmentWithProgress(
          token,
          file,
          (progress: JobUploadProgress) =>
            updateUploadItem(index, { percent: progress.percent }),
        );
        updateUploadItem(index, { status: "done", percent: 100 });
        uploadedCount += 1;
        await query.refetch();
      } catch (error) {
        updateUploadItem(index, {
          status: "error",
          error: getUploadError(error),
        });
      }
    }

    if (uploadedCount === files.length) {
      toast.success(files.length === 1 ? "Arquivo enviado." : "Arquivos enviados.");
    } else if (uploadedCount > 0) {
      toast.warning(`${uploadedCount} de ${files.length} arquivos foram enviados.`);
    } else {
      toast.error("Nenhum arquivo foi enviado.");
    }

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const completeDelivery = async () => {
    if (isCompleting) return;
    setIsCompleting(true);
    try {
      const response = await fetch(`/api/public/job-share/${encodeURIComponent(token)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(
          body?.error === "no_delivery_files"
            ? "Envie pelo menos um arquivo antes de concluir."
            : "Não foi possível concluir a entrega.",
        );
      }
      setCompletedAt(new Date());
      setNote("");
      toast.success("Entrega enviada para revisão. A equipe foi avisada.");
      await query.refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível concluir a entrega.");
    } finally {
      setIsCompleting(false);
    }
  };

  if (query.isLoading) {
    return (
      <PageFrame>
        <Loader2 className="size-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Carregando job…</p>
      </PageFrame>
    );
  }

  if (query.isError || !query.data) {
    return (
      <PageFrame>
        <XCircle className="size-12 text-destructive" />
        <h1 className="text-xl font-semibold">Link indisponível</h1>
        <p className="max-w-md text-center text-sm text-muted-foreground">
          {query.error instanceof Error
            ? query.error.message
            : "Não foi possível abrir este job."}
        </p>
        <Button variant="outline" onClick={() => void query.refetch()}>
          Tentar novamente
        </Button>
      </PageFrame>
    );
  }

  const { job, partner, checklist, attachments, expires_at: expiresAt } = query.data;
  const completedSteps = job.completed_steps ?? checklist.filter((item) => item.done).length;
  const totalSteps = job.total_steps ?? checklist.length;
  const progress = job.progress_percentage ?? (totalSteps ? Math.round((completedSteps / totalSteps) * 100) : 0);
  const description = job.description?.trim() ?? "";
  const hasFormattedDescription = /<[a-z][\s\S]*>/i.test(description);
  const sanitizedDescription = hasFormattedDescription ? sanitizeJobDescription(description) : "";
  const deliveredFiles = attachments.filter((attachment) => attachment.share_link_id !== null);

  return (
    <div className="min-h-screen bg-muted/30 px-4 py-8 text-foreground sm:px-6 lg:py-12">
      <main className="mx-auto max-w-5xl space-y-5">
        <header className="rounded-2xl border border-border/60 bg-card p-5 shadow-sm sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono-kasa uppercase tracking-wider text-muted-foreground">
                <span className="rounded-full bg-primary/10 px-2.5 py-1 text-primary">KASA HUB</span>
                <span>Job compartilhado</span>
              </div>
              <h1 className="break-words font-display text-2xl font-bold sm:text-3xl">{job.title}</h1>
              <p className="text-sm text-muted-foreground">
                {STATUS_LABELS[job.status] ?? job.status}
                {job.planning_month ? ` · ${job.planning_month}` : ""}
              </p>
            </div>
            <div className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2 text-left sm:min-w-44">
              <p className="text-[10px] font-mono-kasa uppercase tracking-wider text-muted-foreground">Link válido até</p>
              <p className="mt-1 text-sm font-medium">
                {format(new Date(expiresAt), "dd/MM/yyyy", { locale: ptBR })}
              </p>
              {partner && <p className="mt-1 truncate text-xs text-primary">Para {partner.name}</p>}
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <InfoStat label="Progresso" value={`${progress}%`} />
            <InfoStat label="Etapas" value={`${completedSteps}/${totalSteps}`} />
            <InfoStat
              label="Prazo final"
              value={job.due_date ? format(new Date(`${job.due_date}T12:00:00`), "dd/MM/yyyy") : "Sem prazo"}
            />
          </div>
        </header>

        <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="space-y-5 rounded-2xl border border-border/60 bg-card p-5 shadow-sm sm:p-7">
            <div className="space-y-2">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <Paperclip className="size-4 text-primary" /> Orientações do job
              </h2>
              {hasFormattedDescription ? (
                <div
                  className="prose prose-sm dark:prose-invert max-w-none text-sm leading-6 text-muted-foreground [&_img]:my-4 [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-lg [&_img]:border [&_img]:border-border/60 [&_li]:my-1 [&_li>p]:my-0 [&_ol]:my-2 [&_p]:my-2 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:my-2"
                  dangerouslySetInnerHTML={{ __html: sanitizedDescription }}
                />
              ) : (
                <p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                  {description || "Nenhuma orientação adicional foi enviada."}
                </p>
              )}
            </div>

            <div className="space-y-3 border-t border-border/60 pt-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold">Etapas de execução</h2>
                <span className="text-xs font-mono-kasa text-muted-foreground">{completedSteps}/{totalSteps}</span>
              </div>
              <Progress value={progress} className="h-2" />
              <div className="space-y-2">
                {checklist.length ? (
                  checklist.map((item) => (
                    <div
                      key={item.id}
                      className={`flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-sm ${
                        item.done ? "border-emerald-500/30 bg-emerald-500/5" : "border-border/60 bg-muted/10"
                      }`}
                    >
                      {item.done ? (
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                      ) : (
                        <Clock3 className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                      )}
                      <span className={item.done ? "text-muted-foreground line-through" : "text-foreground"}>
                        {item.content}
                      </span>
                      {partner && item.partner_id === partner.id && (
                        <span className="ml-auto shrink-0 text-[10px] font-medium text-primary">Sua etapa</span>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">Nenhuma etapa cadastrada.</p>
                )}
              </div>
            </div>
          </section>

          <section className="space-y-4 rounded-2xl border border-border/60 bg-card p-5 shadow-sm sm:p-7">
            <div>
              <h2 className="text-sm font-semibold">Entregar arte final</h2>
              <p className="mt-1 text-xs text-muted-foreground">Envie os arquivos do job e conclua para avisar a equipe.</p>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setIsDragging(false);
                void uploadFiles(Array.from(event.dataTransfer.files ?? []));
              }}
              disabled={isUploading}
              className={cn(
                "flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors focus-visible:outline-2 focus-visible:outline-primary",
                isDragging ? "border-primary bg-primary/10" : "border-border bg-muted/20 hover:border-primary/60 hover:bg-primary/5",
                isUploading && "cursor-wait opacity-70",
              )}
            >
              <span className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                {isUploading ? <Loader2 className="size-5 animate-spin" /> : <FileUp className="size-5" />}
              </span>
              <span className="text-sm font-medium">Arraste a arte final aqui ou clique para selecionar</span>
              <span className="text-[11px] text-muted-foreground">Você pode enviar vários arquivos de uma vez</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              disabled={isUploading}
              onChange={(event) => void uploadFiles(Array.from(event.target.files ?? []))}
            />

            {uploadItems.length > 0 && (
              <div className="space-y-2 rounded-xl border border-border/60 bg-muted/20 p-3">
                <div className="flex items-center justify-between text-[11px] font-mono-kasa text-muted-foreground">
                  <span>{isUploading ? "Enviando materiais" : "Último envio"}</span>
                  <span>{uploadItems.filter((item) => item.status === "done").length}/{uploadItems.length}</span>
                </div>
                {uploadItems.map((item, index) => (
                  <div key={`${item.name}-${index}`} className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs">
                      {item.status === "uploading" ? (
                        <Loader2 className="size-3.5 shrink-0 animate-spin text-primary" />
                      ) : item.status === "done" ? (
                        <Check className="size-3.5 shrink-0 text-emerald-600" />
                      ) : item.status === "error" ? (
                        <AlertCircle className="size-3.5 shrink-0 text-destructive" />
                      ) : (
                        <Upload className="size-3.5 shrink-0 text-muted-foreground" />
                      )}
                      <span className="min-w-0 flex-1 truncate">{item.name}</span>
                      <span className="shrink-0 font-mono-kasa text-muted-foreground">
                        {item.status === "error" ? "Erro" : `${item.percent}%`}
                      </span>
                    </div>
                    {item.status !== "error" && <Progress value={item.percent} className="h-1.5" />}
                    {item.error && <p className="pl-5 text-[11px] text-destructive">{item.error}</p>}
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2 rounded-xl border border-border/60 bg-muted/10 p-3">
              <label htmlFor="delivery-note" className="text-xs font-medium">Observação para a equipe (opcional)</label>
              <textarea
                id="delivery-note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                maxLength={1000}
                rows={2}
                className="w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm"
                placeholder="Ex.: versão final com ajustes de cor"
              />
              <Button
                type="button"
                className="w-full gap-2"
                onClick={() => void completeDelivery()}
                disabled={isCompleting || isUploading || deliveredFiles.length === 0}
              >
                {isCompleting ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                Concluir e enviar para revisão
              </Button>
              {deliveredFiles.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">Envie pelo menos um arquivo para concluir.</p>
              ) : completedAt ? (
                <p className="flex items-center gap-1 text-[11px] text-emerald-600">
                  <CheckCircle2 className="size-3.5" /> Entrega enviada às {format(completedAt, "HH:mm")}. A equipe foi avisada.
                </p>
              ) : null}
            </div>

            <h3 className="pt-1 text-xs font-semibold text-muted-foreground">Arquivos do job</h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {attachments.map((attachment) => (
                <div key={attachment.id} className="group overflow-hidden rounded-xl border border-border/60 bg-muted/10">
                  <button
                    type="button"
                    className="block w-full text-left"
                    onClick={() => setViewerConfig({ url: attachment.file_url, name: attachment.file_name })}
                  >
                    <FileThumbnail
                      url={attachment.file_url}
                      fileName={attachment.file_name}
                      fileType={attachment.file_type}
                      aspectClass="aspect-[4/3]"
                      className="rounded-none border-b border-border/60"
                    />
                    <div className="p-2">
                      <p className="truncate text-xs font-medium">{attachment.file_name}</p>
                      <p className="mt-0.5 text-[10px] text-muted-foreground">{formatBytes(attachment.file_size)}</p>
                    </div>
                  </button>
                  <div className="flex items-center justify-end border-t border-border/60 px-2 py-1.5">
                    <a
                      href={attachment.file_url}
                      target="_blank"
                      rel="noreferrer"
                      download={attachment.file_name}
                      className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
                    >
                      <Download className="size-3" /> Baixar
                    </a>
                  </div>
                </div>
              ))}
            </div>
            {attachments.length === 0 && (
              <div className="rounded-xl border border-dashed border-border/70 px-4 py-8 text-center text-sm text-muted-foreground">
                Nenhum material anexado ainda.
              </div>
            )}
          </section>
        </div>

        <footer className="flex items-center justify-center gap-2 pb-3 text-[11px] text-muted-foreground">
          <span>Este acesso é exclusivo para este job.</span>
        </footer>
      </main>

      <AttachmentViewer
        url={viewerConfig?.url || ""}
        fileName={viewerConfig?.name || ""}
        isOpen={!!viewerConfig}
        onClose={() => setViewerConfig(null)}
      />
    </div>
  );
}

function PageFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-muted/30 px-6 text-center">
      {children}
    </div>
  );
}

function InfoStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2.5">
      <p className="text-[10px] font-mono-kasa uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-semibold">{value}</p>
    </div>
  );
}
