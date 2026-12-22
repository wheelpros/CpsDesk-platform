# Use a shared gateway for directory connections

## Decision

Run `apps/connect` separately at `https://mcp.cpsdesk.com/mcp`. Use two OAuth exchanges and bind a connection to a single approved application, company and consent. Only the company can verify its users, authorize tools and write its activity history. Continue to accept direct connections on the company's own endpoint.

A single listing must work across independently hosted portals. A URL template would require predictable domain aliases across both directories. Putting this router inside a customer API would give that deployment custody of other companies' credentials. A dedicated gateway instead centralizes availability risk and token custody. Its runtime has no access to portal databases.

## Verification and reversal

Test two separate company hosts with the same client, different grants and wrong-tenant attempts. Separate callback paths keep the registry's duplicate-callback rejection. Directors manage both connection methods under one switch per platform. Disabling a platform ends both methods. Disable enrollment and turn off the portal gateway switch to stop directory routing while retaining direct connections. Revisit if both directories support arbitrary company domains or key custody or uptime requirements change.
