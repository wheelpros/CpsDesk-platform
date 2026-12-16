# Retiring portal.cpsdesk.co.uk

**Closed on 16 December 2026.** The owner confirmed that nobody used this address. The first real agency was opened with `create` on `wzone.cpsdesk.com`, and the `portal` agency was suspended and then archived, with its data kept. The old domain is [no longer in use](infrastructure.md#the-earlier-domain).

The order below stays as the pattern for moving an agency to another name. Every live step needs written approval.

## Order

1. **Back up.** Copy the database and the file store off the server, restore both elsewhere and open the restored copy. Today's backups are on the same server.
2. **Release.** Bring production from `6698a97` to the approved commit. The migrations run from 0032 to 0062. Read the migration log, because a failed migration doesn't fail the Coolify deployment.
3. **Open the wildcard** as in [infrastructure.md](infrastructure.md). `portal` keeps its own route and certificate.
4. **Rehearse** on the isolated stack with a synthetic agency: rename it, open an old link, rename it back.
5. **Move.** Either way, the data stays:
   - A first real agency is ready: open it with `create`. `portal` stays as it is until it is suspended.
   - The present agency should live on: `rename --subdomain portal --to <new name>`.
6. **Check** sign-in, a file download, an emailed link, live updates and `/api/agency` on the new address, in all six languages.
7. **Retire.** After 7 days without visitors in the proxy log and with the owner's approval, suspend and then archive the old agency if it was replaced. Then remove its route and DNS record. The wildcard still answers the name with the "unknown agency" page, or leads to the new address after a rename.

The name `portal` is reserved, so no agency on the shared platform can take it afterwards.

## Going back

| Problem after | Do this                                                                                                                                                                                                     | Data                                              |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| 2. Release    | Redeploy the previous image. The new migrations remove no tables or columns, but 0043 and 0045 rewrite old Tracking records, so test the old image against it in step 4 first. Otherwise restore the backup | Writes since the backup are lost on restore       |
| 3. Wildcard   | Delete the `*` record and the labels                                                                                                                                                                        | None touched                                      |
| 5. Rename     | `rename --subdomain <new name> --to portal`. An agency may always return to a name it had                                                                                                                   | None moves: rows and files are keyed by agency id |
| 7. Retire     | `restore`, then `reactivate`, and put the route back                                                                                                                                                        | Kept. Archiving deletes nothing                   |

## What people notice after a rename

They sign in again and turn browser notifications on again. Their theme, their language choice and any unsent drafts stay behind in the old address's browser storage. Old links keep working.
