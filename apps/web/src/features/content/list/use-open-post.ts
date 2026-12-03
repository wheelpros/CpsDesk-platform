import { useNavigate, useSearch } from "@tanstack/react-router";

/** The post open over the list, kept in the address so a link or a reload opens it again. */
export function useOpenPost(): [string | null, (id: string | null) => void] {
  const { open } = useSearch({ from: "/app/content" });
  const navigate = useNavigate();
  const setOpen = (id: string | null) =>
    void navigate({ to: "/content", search: { open: id ?? undefined }, replace: true });
  return [open ?? null, setOpen];
}
