/** One side of a contract as it is printed. The portal's own profiles don't keep all of it. */
export interface ContractPartyDetails {
  name: string;
  legalStatus: string;
  registration: string;
  address: string;
  email: string;
  phone: string;
}

/** The wording: fields by name, the optional sections chosen, and sections the team wrote. */
export interface ContractWording {
  fields: Record<string, string>;
  sections: string[];
  own: { id: string; title: string; text: string }[];
}
