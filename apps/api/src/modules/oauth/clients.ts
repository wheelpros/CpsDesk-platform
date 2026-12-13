export const clients = [
  {
    client_id: "cpsdesk-chatgpt",
    client_name: "ChatGPT",
    redirect_uris: ["https://chatgpt.com/connector_platform_oauth_redirect"],
  },
  {
    client_id: "cpsdesk-claude",
    client_name: "Claude",
    redirect_uris: ["https://claude.ai/api/mcp/auth_callback"],
  },
];
export const registered = (id: unknown) => clients.find((client) => client.client_id === id);
export const appName = (id: string) => registered(id)?.client_name ?? id;
