import { supabase } from "@/integrations/supabase/client";

export interface Notificacao {
  id: string;
  user_id: string;
  titulo: string;
  mensagem: string;
  tipo: string;
  lido: boolean;
  link: string | null;
  created_at: string;
}

export async function fetchNotifications(userId?: string) {
  const resolvedUserId = userId ?? (await supabase.auth.getUser()).data.user?.id;
  if (!resolvedUserId) return [];

  const { data, error } = await supabase
    .from("notificacoes")
    .select("*")
    .eq("user_id", resolvedUserId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Erro ao buscar notificações:", error);
    return [];
  }
  return data as Notificacao[];
}

export async function enviarNotificacao(
  destinatario_id: string,
  titulo: string,
  mensagem: string,
  tipo: string = "geral",
  link?: string
) {
  const { error } = await supabase
    .from("notificacoes")
    .insert({
      user_id: destinatario_id,
      titulo,
      mensagem,
      tipo,
      link: link || null
    });

  if (error) {
    console.error("Erro ao enviar notificação:", error);
    throw error;
  }
}

export async function enviarNotificacaoMultipla(
  destinatarios_ids: string[],
  titulo: string,
  mensagem: string,
  tipo: string = "geral",
  link?: string
) {
  if (destinatarios_ids.length === 0) return;
  
  const inserts = destinatarios_ids.map(id => ({
    user_id: id,
    titulo,
    mensagem,
    tipo,
    link: link || null
  }));

  const { error } = await supabase
    .from("notificacoes")
    .insert(inserts);

  if (error) {
    console.error("Erro ao enviar notificações múltiplas:", error);
    throw error;
  }
}

// CriarNotificacao agora é um alias para enviarNotificacao
export const criarNotificacao = enviarNotificacao;

// Mantendo alias para compatibilidade com código existente
export const notify = async (input: {
  userId: string;
  title: string;
  description?: string;
  type?: string;
  category?: string;
  link?: string;
  [key: string]: any;
}) => {
  let description = input.description || "";

  // Auto-prepend autor: "Fulano: <descrição>" para que todos os popups
  // do sistema sempre informem quem realizou a ação.
  try {
    const { data: { user } } = await supabase.auth.getUser();
    const currentUserId = user?.id;
    if (currentUserId && currentUserId !== input.userId) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("display_name, full_name")
        .eq("id", currentUserId)
        .maybeSingle();
      const authorName =
        profile?.display_name || profile?.full_name || user?.email || "Alguém";
      // Evita duplicar se a descrição já cita o autor
      if (!description.toLowerCase().includes(authorName.toLowerCase())) {
        description = description
          ? `${authorName}: ${description}`
          : `${authorName} realizou uma ação`;
      }
    }
  } catch {
    // se falhar a busca do autor, segue sem prefixo
  }

  return enviarNotificacao(
    input.userId,
    input.title,
    description,
    input.type || input.category || "geral",
    input.link
  );
};


export async function marcarComoLida(id: string) {
  const { error } = await supabase
    .from("notificacoes")
    .update({ lido: true })
    .eq("id", id);

  if (error) {
    console.error("Erro ao marcar como lida:", error);
    throw error;
  }
}

export async function marcarTodasComoLidas() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const { error } = await supabase
    .from("notificacoes")
    .update({ lido: true })
    .eq("user_id", user.id)
    .eq("lido", false);

  if (error) {
    console.error("Erro ao marcar todas como lidas:", error);
    throw error;
  }
}

export async function handleMentions(text: string, context: {
  title: string,
  link: string,
  originType: string,
  originId: string
}) {
  // Captura menções simples (@nome) ou compostas (@Nome Sobrenome)
  // Aceita caracteres alfanuméricos, acentos, underscores, pontos, hífens e nomes com espaço
  const mentionRegex = /@([\p{L}\p{N}_.-]+(?:\s+[\p{L}\p{N}_.-]+)*)/gu;
  const matches = Array.from(text.matchAll(mentionRegex));
  if (matches.length === 0) return;

  const rawNames = Array.from(new Set(matches.map(m => m[1].trim()))).filter(Boolean);
  if (rawNames.length === 0) return;

  const { data: { user } } = await supabase.auth.getUser();
  const currentUserId = user?.id;

  const { data: profiles, error: profileError } = await supabase
    .from("profiles")
    .select("id, display_name, full_name");

  if (profileError || !profiles || profiles.length === 0) return;

  // Correspondência precisa e flexível por full_name, display_name ou primeiro nome
  const matchedProfiles = profiles.filter((profile) => {
    const dName = (profile.display_name || "").toLowerCase().trim();
    const fName = (profile.full_name || "").toLowerCase().trim();
    const firstName = fName.split(" ")[0] || "";

    return rawNames.some((n) => {
      const target = n.toLowerCase().trim();
      return (
        (fName && (fName === target || target.startsWith(fName) || fName.startsWith(target))) ||
        (dName && (dName === target || target.startsWith(dName) || dName.startsWith(target))) ||
        (firstName && target.split(" ")[0] === firstName)
      );
    });
  });

  const { data: currentProfile } = await supabase
    .from("profiles")
    .select("display_name, full_name")
    .eq("id", currentUserId || "")
    .maybeSingle();

  const authorName = currentProfile?.display_name || currentProfile?.full_name || 'Alguém';

  const recipients = matchedProfiles
    .filter(profile => profile.id !== currentUserId)
    .map(p => p.id);

  if (recipients.length > 0) {
    await enviarNotificacaoMultipla(
      Array.from(new Set(recipients)),
      `${authorName} mencionou você`,
      `Mencionou você em: ${context.title}`,
      "mention",
      context.link
    );
  }
}
