interface MemberNameProps {
  name: string;
  /** Their role, or what stands in for it; it follows the name on the same line. */
  role: string | null;
}

/** Who someone on the team is: "Lina (Admin)". */
export function MemberName({ name, role }: MemberNameProps) {
  return (
    <p className="min-w-0 text-[13px] break-words">
      <bdi className="font-bold">{name}</bdi>
      {role && <span className="text-ink-muted"> ({role})</span>}
    </p>
  );
}
