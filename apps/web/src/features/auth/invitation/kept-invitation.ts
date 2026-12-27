const KEY = "cps_invitation";

/**
 * The invitation link's secret while its person is away at Google. It isn't in
 * the address they come back to, so this tab keeps it, in case they return
 * without having joined.
 */
export const keptInvitation = {
  keep: (token: string) => sessionStorage.setItem(KEY, token),
  read: () => sessionStorage.getItem(KEY),
};
