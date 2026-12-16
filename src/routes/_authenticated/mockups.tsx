import { createFileRoute } from "@tanstack/react-router";
import { InstagramMockupWorkspace } from "@/components/mockups/InstagramMockupWorkspace";

export const Route = createFileRoute("/_authenticated/mockups")({
  head: () => ({ meta: [{ title: "Mockups de Instagram — Kasa Hub" }] }),
  component: InstagramMockupWorkspace,
});
