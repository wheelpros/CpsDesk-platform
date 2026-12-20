# Connected apps · image links

Step 7 lets a staff member give a connected app an HTTPS link to a picture. The app prepares the change and shows the confirmation summary before anything is published or attached. A preparation request contacts the image host even if the person later declines.

## Approvals

The feature defaults off. It uses the [Step 4 confirmation service](mcp-confirmed-changes.md). It does not require a new table or a separate upload endpoint. The Step 5 shared tools are outside this change.

| Approval | Who can approve | Operations |
| --- | --- | --- |
| `content_images:write` | Staff with Content access | Adds optional `imageUrl` to `create_content_draft` and `update_content_draft`. Both also need `content:write` and the existing draft rights. Each call appends one picture to the draft. |
| `branding:write` | Director with `settings.manage` | `set_logo` for light or dark mode, `add_login_slide`, `update_login_slide` for text and visibility, `reorder_login_slides` and `remove_login_slide`. |
| `profile_photo:write` | Active staff | `set_my_photo` replaces only the signed-in person's picture. |

All three areas start unticked. The Director allows them per app before the person can approve them. An existing draft approval keeps the original text-only tool inputs. With all staff reads and changes enabled, a fully approved Director sees 68 tools including `whoami`, or 88 when the Step 5 shared changes are on too.

## Image handling

- Use a public HTTPS URL on port 443 with no username or password. The downloader recognizes Google Drive file shares and Dropbox shared files. The provider must serve the actual file without signing in.
- OAuth metadata and image downloads share the public-address and HTTPS connection checks. Every DNS result must be public. The connection uses a checked address with the original hostname for TLS and the Host header. Only image downloads follow redirects. Each of at most three redirects goes through the same checks.
- A download has one 15-second deadline across DNS, TLS, redirects and body reads. A call that can fetch an image has a 20-second budget. Other calls retain the six-second budget.
- Logos and profile photos accept up to 5 MB. Slides and draft pictures accept up to 10 MB. Each page's image converter reads JPEG, PNG or WebP bytes, bounds the decoded pixel count and produces WebP without the source metadata.
- The confirmation summary identifies the source origin and SHA-256 digest of the converted picture. The source path, query string and file bytes stay out of the summary and activity ledger. Show the complete summary as untrusted text and ask before calling `confirm_change`.
- The converted picture is held as base64 in the private, agency-scoped proposal. The code is valid for 15 minutes. Claiming the proposal erases its details. Expiry jobs and a recovery sweep delete unused proposals. Confirmation checks the digest, permissions and record state again and never fetches the link a second time.
- A confirmed draft image is written to private object storage. A failed transaction removes the new object. The portal keeps its normal approval, attachment limits and publishing rules.

## Rollout and rollback

Deploy on top of Step 4 with its confirmation migrations in place. Leave `MCP_IMAGE_LINKS` off until the owner approves release. The switch requires `MCP_PILOT`, `MCP_CORE_READS` and `MCP_CONFIRMED_CHANGES`. Use consistent configuration on all replicas. Verify the three approval choices on a demo agency before any wider rollout.

To withdraw the tools, switch off `MCP_IMAGE_LINKS` on every replica and keep the expiry worker running. Pending image proposals can no longer apply. Confirmed images and slide changes stay in the portal. Keep readers that understand the new scopes while existing grants reference them.

## Verification

Run the downloader and timeout tests under `apps/api/test/unit/mcp`, the two-replica suite in `apps/api/test/api/isolation/mcp-image-links.test.ts`, the consent browser suite and the Connected Apps journeys. Automated checks use synthetic images and controlled network responses. Live provider and app checks belong to the approved demo rollout.
