# Shared Google sign-in

`apps/login` lets every portal offer Google sign-in through one Google app. [Decision 0009](decisions/0009-shared-google-sign-in.md) explains why. It has no database. Its settings are the Google client and the list of approved portals.

| Step | Where | What happens |
|---|---|---|
| 1 | Portal, `/api/auth/google/start` | Remembers the attempt and sends the browser to `/authorize` |
| 2 | Service, `/authorize` | Checks that the portal is approved and sends the browser to Google |
| 3 | Service, `/callback` | Takes Google's code and returns the browser to the portal's own address |
| 4 | Portal's server, `POST /token` | Redeems the code with the portal's key and learns who signed in |
| 5 | Portal, `/api/auth/google/finish` | Checks the browser and the account, then two-step sign-in where it applies |

## Add a portal

1. Make its id and key. Use a short id with letters, digits and dashes. Use the address that `/api/auth/google/callback` answers on:

   ```sh
   pnpm --filter @cpsdesk/login portal acme https://portal.acme.example
   ```

2. Add the printed entry to the `LOGIN_PORTALS` list on the service and restart it.
3. On the portal's API set `GOOGLE_SHARED_URL=https://login.cpsdesk.com` and the printed `GOOGLE_SHARED_PORTAL` and `GOOGLE_SHARED_KEY`. Remove `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `GOOGLE_REDIRECT_URI`: the API refuses to start with both. Restart it.
4. Sign in with Google once on the portal.

The agency does nothing in Google. The key is shown once and only its hash is kept on the service. To replace a key, run the command again and swap both sides. Google sign-in on that portal fails between the two restarts. To remove a portal, delete its entry and restart.

## Run the service

Build from the repository root with `docker build -f apps/login/Dockerfile -t cpsdesk-login:local .`. It listens on port 3300 and answers `/health`. Put it behind HTTPS and keep the public Host header, because it refuses any other address. Run one copy: its rate limits are kept in memory.

| Setting | Value |
|---|---|
| `LOGIN_PUBLIC_URL` | `https://login.cpsdesk.com` |
| `LOGIN_GOOGLE_CLIENT_ID`, `LOGIN_GOOGLE_CLIENT_SECRET` | The CpsDesk client in Google Cloud. They belong on this service only |
| `LOGIN_PORTALS` | A JSON list of the approved portals |
| `LOGIN_TRUSTED_PROXY` | The proxy's exact address or private range. Required in production |

In Google Cloud, the client needs `https://login.cpsdesk.com/callback` as an authorized redirect URI. The app needs `cpsdesk.com` as an authorized domain.

Keep query strings out of the proxy's access logs, because they carry sign-in codes. The service writes one line per step with the portal, the step and the outcome. It never logs who signed in.

| Outcome | Meaning |
|---|---|
| `google_refused` | Google rejected the code or didn't answer. Check the client secret if every attempt fails |
| `other_portal` | A portal tried to redeem a sign-in started for another one. This shouldn't happen in normal use, so look into it |

A portal logs `Shared sign-in service answered 401` when its id or key doesn't match the list.

## Move a portal from its own Google client

Add the portal and check Google sign-in on the demo first. Then change its settings as in step 3. People keep their linked Google accounts, because a person's Google account ID is the same for every Google client. Once no portal returns to its own domain, remove those redirect URIs and domains from Google Cloud.

To go back, restore the three `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `GOOGLE_REDIRECT_URI` settings, remove the shared ones and restart.
