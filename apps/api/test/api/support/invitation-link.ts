import { hostOf, originOf, type TestApp } from "./test-app";

/** Sends someone's invitation again from Settings > Staff, and answers the link's secret. */
export async function invitationToken(
  testApp: TestApp,
  cookie: string,
  subdomain: string,
  email: string,
): Promise<string> {
  const headers = { host: hostOf(subdomain), origin: originOf(subdomain), cookie };
  const listed = await testApp.app.inject({
    url: `/api/settings/staff?search=${encodeURIComponent(email)}`,
    headers,
  });
  const { id } = listed.json().items[0];
  const url = `/api/settings/staff/${id}/invitation`;
  const sent = await testApp.app.inject({ method: "POST", url, headers });
  if (sent.statusCode !== 204) throw new Error(`Not sent: ${sent.body}`);
  await testApp.mailSettled();
  return /#token=([\w-]{43})/.exec(testApp.mail.lastTo(email)!.text)![1]!;
}
