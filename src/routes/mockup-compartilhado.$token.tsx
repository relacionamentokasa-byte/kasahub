import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { InstagramMockupPublicView } from "@/components/mockups/InstagramMockupPublicView";

export const Route = createFileRoute("/mockup-compartilhado/$token")({
  ssr: false,
  head: () => ({ meta: [{ title: "Mockup para aprovação · KASA HUB" }] }),
  component: SharedMockupPage,
});

function SharedMockupPage() {
  const { token } = Route.useParams();
  const query = useQuery({ queryKey: ["public-mockup", token], queryFn: async () => {
    const response = await fetch(`/api/public/mockup-share/${encodeURIComponent(token)}`, { cache: "no-store" });
    if (!response.ok) throw new Error(response.status === 410 ? "Este link expirou." : "Não foi possível carregar o mockup.");
    return response.json();
  } });
  if (query.isLoading) return <main className="grid min-h-screen place-items-center text-sm text-slate-500">Carregando mockup…</main>;
  if (query.isError) return <main className="grid min-h-screen place-items-center p-6 text-center text-sm text-slate-600">{(query.error as Error).message}</main>;
  return <InstagramMockupPublicView profile={query.data.profile} />;
}
