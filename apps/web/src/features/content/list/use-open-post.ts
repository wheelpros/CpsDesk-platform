import { useNavigate } from "@tanstack/react-router";

/** Opens a post on its own page. */
export function useOpenPost(): (id: string) => void {
  const navigate = useNavigate();
  return (id) => void navigate({ to: "/content/$id", params: { id } });
}
