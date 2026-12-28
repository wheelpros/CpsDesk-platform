import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { useAgency } from "@/shared/agency/agency-context";
import { isSamplePerson, roleName } from "./role-name";

/** What a demo's sample person is called instead of their name. Null for everyone else. */
export function useSampleRole(): string | null {
  const { t } = useTranslation();
  const user = useSignedInUser();
  return isSamplePerson(user, useAgency()) ? roleName(user, t) : null;
}
