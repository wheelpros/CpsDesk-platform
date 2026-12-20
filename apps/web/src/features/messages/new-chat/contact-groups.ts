import type { ChatContact } from "@cpsdesk/contracts";

interface Group {
  company: ChatContact["company"];
  contacts: ChatContact[];
}

/** Ids keep namesakes and even identically named companies separate. */
export function groupsFor(
  contacts: ChatContact[],
  search: string,
  role: (contact: ChatContact) => string,
) {
  const needle = search.trim().toLocaleLowerCase();
  const groups = new Map<string, Group>();
  for (const contact of contacts) {
    if (
      ![contact.name, contact.company?.name, contact.jobTitle, role(contact)].some((value) =>
        value?.toLocaleLowerCase().includes(needle),
      )
    )
      continue;
    const id = contact.company?.id ?? "staff";
    const group: Group = groups.get(id) ?? { company: contact.company, contacts: [] };
    group.contacts.push(contact);
    groups.set(id, group);
  }
  return [...groups.values()];
}
