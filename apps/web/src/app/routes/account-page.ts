import type { Agency } from "@cpsdesk/contracts";
import { redirect } from "@tanstack/react-router";
import { AGENCY_KEY } from "@/shared/agency/agency-context";
import type { RouterContext } from "./root-route";

export interface Opening {
  context: RouterContext;
}

export const agencyIn = ({ context }: Opening) =>
  context.queryClient.getQueryData<Agency>(AGENCY_KEY);

/** Pages about passwords and invitations. A visitor's demo has neither, so they lead to its door. */
export const accountPage = {
  beforeLoad: (opening: Opening) => {
    if (agencyIn(opening)?.demoCopy) throw redirect({ to: "/sign-in", replace: true });
  },
};

/** Asking for an account, where the agency takes new people. */
export const signUpPage = {
  beforeLoad: (opening: Opening) => {
    if (!agencyIn(opening)?.signUpOpen) throw redirect({ to: "/sign-in", replace: true });
  },
};
