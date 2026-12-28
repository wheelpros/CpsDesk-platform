import { demoEmail, type SampleSet } from "@cpsdesk/db";
import type { ShowcaseApi, Visitor } from "./showcase-api";

type StaffRole = Parameters<typeof demoEmail>[0];

interface Page<T> {
  items: T[];
}

/**
 * Who is who, and which record is which, looked up through the API once and
 * remembered, so each step can say "as the Account Manager, on Cedar Hills".
 */
export class ShowcaseContext {
  private readonly visitors = new Map<string, Visitor>();
  private readonly ids = new Map<string, string>();

  constructor(
    readonly api: ShowcaseApi,
    private readonly password: string,
    readonly sample: SampleSet,
  ) {}

  staffEmail = (role: StaffRole) => demoEmail(role, this.sample.mailDomain);

  /** The email of the company's owner, as the sample names it. */
  ownerEmailOf(company: string): string {
    return found(this.sample.cast.clients, (client) => client.name === company, company).owner
      .email;
  }

  async as(email: string): Promise<Visitor> {
    const known = this.visitors.get(email);
    if (known) return known;
    const visitor = await this.api.signIn(email, this.password);
    this.visitors.set(email, visitor);
    return visitor;
  }

  director = () => this.as(this.staffEmail("director"));

  userId(email: string): Promise<string> {
    return this.remember(`user:${email}`, async () => {
      const me = await (await this.as(email)).get<{ id: string }>("/api/auth/me");
      return me.id;
    });
  }

  clientId(name: string): Promise<string> {
    return this.remember(`client:${name}`, async () => {
      const page = await (
        await this.director()
      ).get<Page<{ id: string; name: string }>>("/api/clients");
      return found(page.items, (client) => client.name === name, name).id;
    });
  }

  projectId(title: string): Promise<string> {
    return this.remember(`project:${title}`, async () => {
      const page = await (
        await this.director()
      ).get<Page<{ id: string; title: string }>>("/api/projects");
      return found(page.items, (project) => project.title === title, title).id;
    });
  }

  phaseId(projectTitle: string, phaseTitle: string): Promise<string> {
    return this.remember(`phase:${projectTitle}:${phaseTitle}`, async () => {
      const projectId = await this.projectId(projectTitle);
      const page = await (
        await this.director()
      ).get<Page<{ id: string; title: string }>>(`/api/projects/${projectId}/phases`);
      return found(page.items, (phase) => phase.title === phaseTitle, phaseTitle).id;
    });
  }

  private async remember(key: string, look: () => Promise<string>): Promise<string> {
    const known = this.ids.get(key);
    if (known) return known;
    const id = await look();
    this.ids.set(key, id);
    return id;
  }
}

function found<T>(items: T[], matches: (item: T) => boolean, label: string): T {
  const item = items.find(matches);
  if (!item) throw new Error(`The showcase can't find "${label}"`);
  return item;
}
