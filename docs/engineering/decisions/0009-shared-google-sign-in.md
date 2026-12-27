# Share one Google sign-in between all portals

## Decision

Run `apps/login` at `https://login.cpsdesk.com`. It is the only address registered with Google. A portal on any domain sends people there, and gets them back with Google's code, which its server redeems at the service with its own key.

Each agency runs its own portal on its own domain. Google shows and verifies the domain an app returns to, and one Google app has a limited number of domains. Registering every agency would need each one to prove its domain to Google, and would put the Google secret on every agency's server. A Google app per agency avoids the shared secret but repeats the setup and the review for each. The owner chose one shared CpsDesk app on 27 December 2026.

The service stores nothing. Google already makes a code work once, and only with the verifier that the portal's server keeps. The service adds the portal's id to the nonce, which Google returns inside its signed answer. It refuses to redeem a code for any other portal. Without this, someone running one portal could collect a sign-in and use it to enter another.

The service is separate from the directory gateway, which holds the keys of connected AI apps. Neither can reach the other's secrets.

## Consequences

- If the service is down, Google sign-in stops on every portal that uses it. Passwords keep working.
- The names and emails of people who sign in with Google pass through this service, so the privacy policy has to say so. A portal uses the name only to fill in a newcomer's request for an account.
- Whoever controls the service could claim to be anyone with an account on a portal that uses it. Two-step sign-in still applies on the portal. Give it the same care as the portal's own server.
- Portals trust the approved list, so only the operator can add to it. There is no self-registration.

## Verification and reversal

`apps/login/test/sign-in.test.ts` covers wrong keys, reused codes and answers meant for another portal. `apps/api/test/api/auth/shared-google.test.ts` runs a portal against the real service. A portal can go back to its own Google client by swapping its settings. Revisit this if an agency needs its own name on Google's page.
