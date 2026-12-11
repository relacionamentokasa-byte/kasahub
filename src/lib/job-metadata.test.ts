import { describe, expect, it } from "vitest";
import {
  buildJobTitle,
  getJobContentMetadata,
  getJobDisplayTitle,
  mergeJobMetadata,
} from "./job-metadata";
import { mergeLegacyEditorialPosts } from "./ops-api";

type MergeJob = Parameters<typeof mergeLegacyEditorialPosts>[0][number];

describe("job metadata", () => {
  it("builds a consistent title with an optional complement", () => {
    expect(
      buildJobTitle({
        socialNetwork: "instagram",
        contentFormat: "carousel",
        complement: "Campanha de verão",
      }),
    ).toBe("Instagram · Carrossel — Campanha de verão");

    expect(buildJobTitle({ socialNetwork: "youtube", contentFormat: "video" })).toBe(
      "YouTube · Vídeo",
    );
  });

  it("returns only the complement when no metadata was selected", () => {
    expect(buildJobTitle({ complement: "Ajustar legenda" })).toBe("Ajustar legenda");
    expect(buildJobTitle({})).toBe("");
  });

  it("ignores persisted fallback metadata when a reliable alias exists", () => {
    expect(
      getJobContentMetadata({
        custom_fields: {
          social_network: "other",
          network: "instagram",
          content_format: "other",
          format: "carousel",
        },
      }),
    ).toEqual({ socialNetwork: "instagram", contentFormat: "carousel" });
  });

  it("prefers explicit job metadata over editorial fallback", () => {
    expect(
      getJobContentMetadata({
        custom_fields: { social_network: "tiktok", content_format: "stories" },
        editorial_posts: { social_network: "instagram", content_type: "reels" },
      }),
    ).toEqual({ socialNetwork: "tiktok", contentFormat: "stories" });
  });

  it("maps editorial post metadata for jobs created before the new fields", () => {
    expect(
      getJobContentMetadata({
        custom_fields: null,
        editorial_posts: { social_network: "facebook", content_type: "static" },
      }),
    ).toEqual({ socialNetwork: "facebook", contentFormat: "feed" });
  });

  it("classifies old jobs without metadata as other", () => {
    expect(getJobContentMetadata({ custom_fields: null, editorial_posts: null })).toEqual({
      socialNetwork: "other",
      contentFormat: "other",
    });
  });

  it("recognizes legacy metadata aliases and script metadata", () => {
    expect(
      getJobContentMetadata({
        custom_fields: { network: "Instagram", format: "carrossel" },
      }),
    ).toEqual({ socialNetwork: "instagram", contentFormat: "carousel" });

    expect(
      getJobContentMetadata({
        custom_fields: null,
        scripts: { platform: "youtube", content_type: "youtube" },
      }),
    ).toEqual({ socialNetwork: "youtube", contentFormat: "video" });
  });

  it("prefixes historical titles without changing the stored title", () => {
    expect(
      getJobDisplayTitle({
        title: "Campanha de verão",
        editorial_posts: { social_network: "instagram", content_type: "carousel" },
      }),
    ).toBe("Instagram · Carrossel — Campanha de verão");

    expect(
      getJobDisplayTitle({
        title: "Instagram · Carrossel — Campanha de verão",
        editorial_posts: { social_network: "instagram", content_type: "carousel" },
      }),
    ).toBe("Instagram · Carrossel — Campanha de verão");
  });

  it("infers metadata from briefing and checklist text when links are missing", () => {
    expect(
      getJobContentMetadata({
        title: "Campanha de lançamento",
        description: "Criar carrossel para Instagram com cinco cards.",
        checklist: [{ content: "Revisar legenda do post" }],
        custom_fields: { social_network: "other", content_format: "other" },
      }),
    ).toEqual({ socialNetwork: "instagram", contentFormat: "carousel" });
  });

  it("does not guess a network when the text mentions multiple platforms", () => {
    expect(
      getJobContentMetadata({
        description: "Adaptar o vídeo para Instagram e YouTube.",
      }),
    ).toEqual({ socialNetwork: "other", contentFormat: "video" });
  });

  it("reads HTML briefings, editorial descriptions, scripts, and scenes", () => {
    expect(
      getJobContentMetadata({
        title: "Campanha de autoridade",
        description: "<p>Planejar a publicação da campanha.</p>",
        editorial_posts: {
          social_network: "other",
          content_type: "other",
          description: "Criar publicação para LinkedIn.",
        },
        scripts: {
          title: "Roteiro institucional",
          platform: "other",
          content_type: "other",
          video_concept: "Vídeo curto para apresentação",
          scenes: [{ speech: "Publicar no LinkedIn" }],
        },
      }),
    ).toEqual({ socialNetwork: "linkedin", contentFormat: "video" });
  });

  it("replaces persisted fallback metadata when briefing provides evidence", () => {
    expect(
      getJobContentMetadata({
        title: "Outra rede · Outro formato — Campanha",
        description: "<p>Produzir um carrossel para Instagram.</p>",
        custom_fields: {
          social_network: "other",
          content_format: "other",
          title_complement: "Campanha",
        },
      }),
    ).toEqual({ socialNetwork: "instagram", contentFormat: "carousel" });
  });

  it("normalizes a historical title when no metadata exists", () => {
    expect(getJobDisplayTitle({ title: "Ajustar legenda" })).toBe(
      "Outra rede · Outro formato — Ajustar legenda",
    );
  });

  it("does not duplicate a stored standardized title", () => {
    const title = "Instagram · Carrossel — Campanha de verão";
    expect(
      getJobDisplayTitle({ title, custom_fields: { title_complement: "Campanha de verão" } }),
    ).toBe(title);
  });

  it("merges metadata without dropping existing custom fields", () => {
    expect(
      mergeJobMetadata(
        { cover_url: "https://example.test/cover.png", delivery_category: "post" },
        {
          socialNetwork: "linkedin",
          contentFormat: "feed",
          titleComplement: "Bastidores",
        },
      ),
    ).toEqual({
      cover_url: "https://example.test/cover.png",
      delivery_category: "post",
      social_network: "linkedin",
      content_format: "feed",
      title_complement: "Bastidores",
    });
  });

  it("keeps a manual fallback ahead of conflicting content evidence", () => {
    const customFields = mergeJobMetadata(
      { cover_url: "https://example.test/cover.png" },
      {
        socialNetwork: "other",
        contentFormat: "other",
        titleComplement: "Campanha",
        socialNetworkManual: true,
        contentFormatManual: true,
      },
    );

    expect(
      getJobContentMetadata({
        description: "Criar um carrossel para Instagram.",
        custom_fields: customFields,
      }),
    ).toEqual({ socialNetwork: "other", contentFormat: "other" });
    expect(customFields.cover_url).toBe("https://example.test/cover.png");
    expect(
      getJobDisplayTitle({
        title: "Campanha",
        custom_fields: customFields,
        description: "Criar um carrossel para Instagram.",
      }),
    ).toBe("Outra rede · Outro formato — Campanha");
  });

  it("uses the legacy editorial post link when the job foreign key is empty", () => {
    const [job] = mergeLegacyEditorialPosts(
      [{ id: "job-1", editorial_posts: null } as MergeJob],
      [
        {
          id: "post-1",
          job_id: "job-1",
          cover_url: null,
          social_network: "instagram",
          content_type: "reels",
        },
      ],
    );

    expect(getJobContentMetadata(job)).toEqual({
      socialNetwork: "instagram",
      contentFormat: "reels",
    });
  });

  it("keeps the direct editorial link ahead of the legacy link", () => {
    const [job] = mergeLegacyEditorialPosts(
      [
        {
          id: "job-1",
          editorial_posts: {
            id: "post-direct",
            cover_url: null,
            social_network: "youtube",
            content_type: "static",
          },
        } as MergeJob,
      ],
      [
        {
          id: "post-legacy",
          job_id: "job-1",
          cover_url: null,
          social_network: "facebook",
          content_type: "carousel",
        },
      ],
    );

    expect(getJobContentMetadata(job)).toEqual({
      socialNetwork: "youtube",
      contentFormat: "feed",
    });
  });
});
