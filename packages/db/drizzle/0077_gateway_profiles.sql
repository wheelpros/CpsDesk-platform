ALTER TABLE "oauth_clients" DROP CONSTRAINT "oauth_clients_identity";--> statement-breakpoint
ALTER TABLE "oauth_clients" DROP CONSTRAINT "oauth_clients_metadata";--> statement-breakpoint
ALTER TABLE "oauth_clients" ADD CONSTRAINT "oauth_clients_identity" CHECK (
      "oauth_clients"."client_id" not in ('cpsdesk-chatgpt', 'cpsdesk-claude', 'gateway-claude', 'gateway-chatgpt') and (
        ("oauth_clients"."method" = 'dcr' and "oauth_clients"."application_id" in ('cpsdesk-chatgpt', 'cpsdesk-claude') and "oauth_clients"."client_id" ~ '^[A-Za-z0-9_-]{1,128}$') or
        ("oauth_clients"."method" = 'cimd' and "oauth_clients"."client_id" = case "oauth_clients"."application_id"
          when 'cpsdesk-chatgpt' then 'https://chatgpt.com/oauth/client.json'
          when 'cpsdesk-claude' then 'https://claude.ai/oauth/mcp-oauth-client-metadata'
          when 'gateway-claude' then 'https://mcp.cpsdesk.com/oauth/claude.json'
          when 'gateway-chatgpt' then 'https://mcp.cpsdesk.com/oauth/chatgpt.json'
          else '' end)));--> statement-breakpoint
ALTER TABLE "oauth_clients" ADD CONSTRAINT "oauth_clients_metadata" CHECK (
      "oauth_clients"."label" = 'OAuth client' and "oauth_clients"."digest" ~ '^[0-9a-f]{64}$'
      and "oauth_clients"."application_id" in ('cpsdesk-chatgpt', 'cpsdesk-claude', 'gateway-claude', 'gateway-chatgpt')
      and jsonb_typeof("oauth_clients"."metadata"->'refresh') = 'boolean'
      and "oauth_clients"."metadata" = jsonb_build_object(
        'refresh', "oauth_clients"."metadata"->'refresh',
        'redirectUri', case "oauth_clients"."application_id"
          when 'cpsdesk-chatgpt' then 'https://chatgpt.com/connector_platform_oauth_redirect'
          when 'cpsdesk-claude' then 'https://claude.ai/api/mcp/auth_callback'
          when 'gateway-claude' then 'https://mcp.cpsdesk.com/oauth/callback/claude'
          when 'gateway-chatgpt' then 'https://mcp.cpsdesk.com/oauth/callback/chatgpt' end));