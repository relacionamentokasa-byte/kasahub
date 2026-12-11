-- Padroniza metadata e títulos de todos os jobs existentes.
-- O bloco é idempotente: reexecuções preservam os campos existentes e não duplicam prefixos.
DO $$
DECLARE
  job_record RECORD;
  fields jsonb;
  explicit_network text;
  explicit_format text;
  network text;
  content_format text;
  title_match text[];
  title_complement text;
  text_content text;
  normalized_title text;
  network_label text;
  format_label text;
  network_matches integer;
  candidate text;
BEGIN
  FOR job_record IN
    SELECT
      j.id,
      j.title,
      j.description,
      j.job_type,
      j.custom_fields,
      direct_post.id AS direct_post_id,
      direct_post.title AS direct_post_title,
      direct_post.social_network AS direct_social_network,
      direct_post.content_type AS direct_content_type,
      direct_post.description AS direct_post_description,
      legacy_post.title AS legacy_post_title,
      legacy_post.social_network AS legacy_social_network,
      legacy_post.content_type AS legacy_content_type,
      legacy_post.description AS legacy_post_description,
      script.title AS script_title,
      script.platform AS script_platform,
      script.content_type AS script_content_type,
      script.video_concept AS script_video_concept,
      checklist.checklist_text,
      scenes.scene_text
    FROM public.jobs AS j
    LEFT JOIN public.editorial_posts AS direct_post
      ON direct_post.id = j.editorial_post_id
    LEFT JOIN LATERAL (
      SELECT
        ep.title,
        ep.social_network,
        ep.content_type,
        ep.description
      FROM public.editorial_posts AS ep
      WHERE ep.job_id = j.id
      ORDER BY ep.created_at DESC NULLS LAST, ep.id DESC
      LIMIT 1
    ) AS legacy_post ON true
    LEFT JOIN public.scripts AS script
      ON script.job_id = j.id
    LEFT JOIN LATERAL (
      SELECT string_agg(jc.content, ' ' ORDER BY jc.order_index, jc.created_at) AS checklist_text
      FROM public.job_checklist AS jc
      WHERE jc.job_id = j.id
    ) AS checklist ON true
    LEFT JOIN LATERAL (
      SELECT string_agg(
        concat_ws(' ', ss.visual, ss.speech, ss.production_notes),
        ' ' ORDER BY ss.scene_number, ss.created_at
      ) AS scene_text
      FROM public.script_scenes AS ss
      WHERE ss.script_id = script.id
    ) AS scenes ON true
  LOOP
    fields := CASE
      WHEN jsonb_typeof(job_record.custom_fields) = 'object'
        THEN job_record.custom_fields
      ELSE '{}'::jsonb
    END;

    explicit_network := NULL;
    FOREACH candidate IN ARRAY ARRAY[
      fields->>'social_network',
      fields->>'socialNetwork',
      fields->>'network',
      fields->>'platform'
    ]
    LOOP
      candidate := translate(
        lower(regexp_replace(trim(coalesce(candidate, '')), '[[:space:]_-]+', '', 'g')),
        'áàãâäéèêëíìîïóòõôöúùûüç',
        'aaaaaeeeeiiiiooooouuuuc'
      );
      IF candidate IN ('instagram', 'facebook', 'youtube', 'tiktok', 'linkedin') THEN
        explicit_network := candidate;
        EXIT;
      END IF;
    END LOOP;

    explicit_format := NULL;
    FOREACH candidate IN ARRAY ARRAY[
      fields->>'content_format',
      fields->>'contentFormat',
      fields->>'format',
      fields->>'content_type',
      fields->>'contentType',
      fields->>'job_type',
      fields->>'delivery_category'
    ]
    LOOP
      candidate := translate(
        lower(regexp_replace(trim(coalesce(candidate, '')), '[[:space:]_-]+', '', 'g')),
        'áàãâäéèêëíìîïóòõôöúùûüç',
        'aaaaaeeeeiiiiooooouuuuc'
      );
      IF candidate IN (
        'feed', 'static', 'post', 'publicacao', 'publication',
        'stories', 'story', 'carousel', 'carrossel', 'reels', 'reel',
        'video', 'videos', 'youtube', 'live'
      ) THEN
        explicit_format := candidate;
        EXIT;
      END IF;
    END LOOP;

    title_match := regexp_match(
      coalesce(job_record.title, ''),
      '^\s*(Instagram|Facebook|YouTube|TikTok|LinkedIn|Outra rede)\s*(·|-|–|—|\|)\s*(Feed|Stories|Carrossel|Reels|Vídeo|Video|Live|Outro formato)\s*([—–:-])?.*$',
      'i'
    );

    text_content := translate(
      lower(
        concat_ws(
          ' ',
          job_record.title,
          job_record.description,
          fields->>'briefing',
          fields->>'description',
          fields->>'video_concept',
          fields->>'content',
          fields->>'copy',
          fields->>'caption',
          job_record.direct_post_title,
          job_record.direct_post_description,
          CASE WHEN job_record.direct_post_id IS NULL THEN job_record.legacy_post_title END,
          CASE WHEN job_record.direct_post_id IS NULL THEN job_record.legacy_post_description END,
          job_record.script_title,
          job_record.script_video_concept,
          job_record.checklist_text,
          job_record.scene_text
        )
      ),
      'áàãâäéèêëíìîïóòõôöúùûüç',
      'aaaaaeeeeiiiiooooouuuuc'
    );

    text_content := regexp_replace(text_content, '<[^>]+>', ' ', 'g');
    text_content := replace(text_content, '&nbsp;', ' ');
    text_content := replace(text_content, '&amp;', '&');
    text_content := replace(text_content, '&lt;', '<');
    text_content := replace(text_content, '&gt;', '>');
    text_content := replace(text_content, '&quot;', '"');
    text_content := replace(text_content, '&#039;', '''');
    text_content := regexp_replace(text_content, '\s+', ' ', 'g');
    text_content := trim(text_content);


    network := CASE explicit_network
      WHEN 'instagram' THEN 'instagram'
      WHEN 'facebook' THEN 'facebook'
      WHEN 'youtube' THEN 'youtube'
      WHEN 'tiktok' THEN 'tiktok'
      WHEN 'linkedin' THEN 'linkedin'
      ELSE NULL
    END;

    IF network IS NULL THEN
      network := CASE lower(trim(job_record.direct_social_network::text))
        WHEN 'instagram' THEN 'instagram'
        WHEN 'facebook' THEN 'facebook'
        WHEN 'youtube' THEN 'youtube'
        WHEN 'tiktok' THEN 'tiktok'
        WHEN 'linkedin' THEN 'linkedin'
        ELSE NULL
      END;
    END IF;

    IF network IS NULL AND job_record.direct_post_id IS NULL THEN
      network := CASE lower(trim(job_record.legacy_social_network::text))
        WHEN 'instagram' THEN 'instagram'
        WHEN 'facebook' THEN 'facebook'
        WHEN 'youtube' THEN 'youtube'
        WHEN 'tiktok' THEN 'tiktok'
        WHEN 'linkedin' THEN 'linkedin'
        ELSE NULL
      END;
    END IF;

    IF network IS NULL THEN
      network := CASE lower(trim(job_record.script_platform::text))
        WHEN 'instagram' THEN 'instagram'
        WHEN 'facebook' THEN 'facebook'
        WHEN 'youtube' THEN 'youtube'
        WHEN 'tiktok' THEN 'tiktok'
        WHEN 'linkedin' THEN 'linkedin'
        ELSE NULL
      END;
    END IF;

    IF network IS NULL AND title_match IS NOT NULL THEN
      network := CASE lower(trim(title_match[1]))
        WHEN 'instagram' THEN 'instagram'
        WHEN 'facebook' THEN 'facebook'
        WHEN 'youtube' THEN 'youtube'
        WHEN 'tiktok' THEN 'tiktok'
        WHEN 'linkedin' THEN 'linkedin'
        ELSE NULL
      END;
    END IF;

    IF network IS NULL AND text_content <> '' THEN
      network_matches :=
        CASE WHEN text_content ~ '\m(instagram|insta)\M' THEN 1 ELSE 0 END +
        CASE WHEN text_content ~ '\myoutube\M' THEN 1 ELSE 0 END +
        CASE WHEN text_content ~ '\m(tiktok|tik[[:space:]]*tok)\M' THEN 1 ELSE 0 END +
        CASE WHEN text_content ~ '\mlinkedin\M' THEN 1 ELSE 0 END +
        CASE WHEN text_content ~ '\mfacebook\M' THEN 1 ELSE 0 END;

      IF network_matches = 1 THEN
        network := CASE
          WHEN text_content ~ '\m(instagram|insta)\M' THEN 'instagram'
          WHEN text_content ~ '\myoutube\M' THEN 'youtube'
          WHEN text_content ~ '\m(tiktok|tik[[:space:]]*tok)\M' THEN 'tiktok'
          WHEN text_content ~ '\mlinkedin\M' THEN 'linkedin'
          WHEN text_content ~ '\mfacebook\M' THEN 'facebook'
          ELSE NULL
        END;
      END IF;
    END IF;

    network := coalesce(network, 'other');

    content_format := CASE explicit_format
      WHEN 'feed' THEN 'feed'
      WHEN 'static' THEN 'feed'
      WHEN 'post' THEN 'feed'
      WHEN 'publicacao' THEN 'feed'
      WHEN 'publication' THEN 'feed'
      WHEN 'stories' THEN 'stories'
      WHEN 'story' THEN 'stories'
      WHEN 'carousel' THEN 'carousel'
      WHEN 'carrossel' THEN 'carousel'
      WHEN 'reels' THEN 'reels'
      WHEN 'reel' THEN 'reels'
      WHEN 'video' THEN 'video'
      WHEN 'videos' THEN 'video'
      WHEN 'youtube' THEN 'video'
      WHEN 'live' THEN 'live'
      ELSE NULL
    END;

    IF content_format IS NULL THEN
      content_format := CASE lower(trim(job_record.direct_content_type::text))
        WHEN 'static' THEN 'feed'
        WHEN 'carousel' THEN 'carousel'
        WHEN 'reels' THEN 'reels'
        ELSE NULL
      END;
    END IF;

    IF content_format IS NULL AND job_record.direct_post_id IS NULL THEN
      content_format := CASE lower(trim(job_record.legacy_content_type::text))
        WHEN 'static' THEN 'feed'
        WHEN 'carousel' THEN 'carousel'
        WHEN 'reels' THEN 'reels'
        ELSE NULL
      END;
    END IF;

    IF content_format IS NULL THEN
      content_format := CASE lower(trim(job_record.script_content_type::text))
        WHEN 'reels' THEN 'reels'
        WHEN 'youtube' THEN 'video'
        WHEN 'story' THEN 'stories'
        WHEN 'live' THEN 'live'
        WHEN 'video' THEN 'video'
        ELSE NULL
      END;
    END IF;

    IF content_format IS NULL THEN
      content_format := CASE lower(
        regexp_replace(trim(coalesce(job_record.job_type, '')), '[[:space:]_-]+', '', 'g')
      )
        WHEN 'feed' THEN 'feed'
        WHEN 'static' THEN 'feed'
        WHEN 'post' THEN 'feed'
        WHEN 'publicacao' THEN 'feed'
        WHEN 'stories' THEN 'stories'
        WHEN 'story' THEN 'stories'
        WHEN 'carousel' THEN 'carousel'
        WHEN 'carrossel' THEN 'carousel'
        WHEN 'reels' THEN 'reels'
        WHEN 'reel' THEN 'reels'
        WHEN 'video' THEN 'video'
        WHEN 'videos' THEN 'video'
        WHEN 'youtube' THEN 'video'
        WHEN 'live' THEN 'live'
        ELSE NULL
      END;
    END IF;

    IF content_format IS NULL AND title_match IS NOT NULL THEN
      content_format := CASE lower(trim(title_match[3]))
        WHEN 'feed' THEN 'feed'
        WHEN 'stories' THEN 'stories'
        WHEN 'carrossel' THEN 'carousel'
        WHEN 'carousel' THEN 'carousel'
        WHEN 'reels' THEN 'reels'
        WHEN 'vídeo' THEN 'video'
        WHEN 'video' THEN 'video'
        WHEN 'live' THEN 'live'
        ELSE NULL
      END;
    END IF;

    IF content_format IS NULL AND text_content <> '' THEN
      IF text_content ~ '\m(carrossel|carousel|slide|slides|sequência de cards|sequencia de cards)\M' THEN
        content_format := 'carousel';
      ELSIF text_content ~ '\m(stories?|story)\M' THEN
        content_format := 'stories';
      ELSIF text_content ~ '\m(reels?|shorts?|tiktok)\M' THEN
        content_format := 'reels';
      ELSIF text_content ~ '\m(live|lives|ao vivo|transmissão|transmissao)\M' THEN
        content_format := 'live';
      ELSIF text_content ~ '\m(vídeo|video|vídeos|videos|youtube)\M' THEN
        content_format := 'video';
      ELSIF text_content ~ '\m(feed|post|publicação|publicacao|estático|estatico|imagem|arte)\M' THEN
        content_format := 'feed';
      END IF;
    END IF;

    content_format := coalesce(content_format, 'other');

    title_complement := nullif(trim(fields->>'title_complement'), '');
    IF title_complement IS NULL THEN
      title_complement := nullif(
        trim(regexp_replace(
          coalesce(job_record.title, ''),
          '^\s*(Instagram|Facebook|YouTube|TikTok|LinkedIn|Outra rede)\s*(·|-|–|—|\|)\s*(Feed|Stories|Carrossel|Reels|Vídeo|Video|Live|Outro formato)\s*([—–:-])?\s*',
          '',
          'i'
        )),
        ''
      );
    END IF;
    title_complement := coalesce(title_complement, trim(coalesce(job_record.title, '')));

    network_label := CASE network
      WHEN 'instagram' THEN 'Instagram'
      WHEN 'facebook' THEN 'Facebook'
      WHEN 'youtube' THEN 'YouTube'
      WHEN 'tiktok' THEN 'TikTok'
      WHEN 'linkedin' THEN 'LinkedIn'
      ELSE 'Outra rede'
    END;

    format_label := CASE content_format
      WHEN 'feed' THEN 'Feed'
      WHEN 'stories' THEN 'Stories'
      WHEN 'carousel' THEN 'Carrossel'
      WHEN 'reels' THEN 'Reels'
      WHEN 'video' THEN 'Vídeo'
      WHEN 'live' THEN 'Live'
      ELSE 'Outro formato'
    END;

    normalized_title := network_label || ' · ' || format_label;
    IF title_complement <> '' THEN
      normalized_title := normalized_title || ' — ' || title_complement;
    END IF;

    fields := fields || jsonb_build_object(
      'social_network', network,
      'content_format', content_format,
      'title_complement', title_complement
    );

    UPDATE public.jobs
    SET custom_fields = fields,
        title = normalized_title
    WHERE id = job_record.id
      AND (
        custom_fields IS DISTINCT FROM fields
        OR title IS DISTINCT FROM normalized_title
      );
  END LOOP;
END $$;

NOTIFY pgrst, 'reload schema';
