# Use a shared gateway for directory connections

## Decision

Run `apps/connect` separately at `https://mcp.cpsdesk.com/mcp`. Use two OAuth exchanges and bind a connection to a single approved application, company and consent. Only the company can verify its users, authorize tools and write its activity history. A portal accepts connections one way: through the gateway where `MCP_GATEWAY` is on, or directly on its own endpoint where it is off.

The first version let a portal accept both at once. Directors then had to understand two methods and combine their approvals, for no benefit to the people connecting. That choice was removed on 24 December 2026.

A single listing must work across independently hosted portals. A URL template would require predictable domain aliases across both directories. Putting this router inside a customer API would give that deployment custody of other companies' credentials. A dedicated gateway instead centralizes availability risk and token custody. Its runtime has no access to portal databases.

## Verification and reversal

Test two separate company hosts with the same client, different grants and wrong-tenant attempts. Separate callback paths keep the registry's duplicate-callback rejection. Directors have one switch per platform, which approves only the application in use. An approval for the direct application never becomes one for the gateway. Disable enrollment to stop gateway routing. Turning the portal switch off as well makes the portal accept direct connections again, once a Director approves them. Revisit if both directories support arbitrary company domains or key custody or uptime requirements change.
