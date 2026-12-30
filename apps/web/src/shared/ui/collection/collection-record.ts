import type { ReactNode } from "react";

/** The parts of one record, whatever it is, for a card or a row to lay out. */
export interface CollectionRecord {
  id: string;
  /** Decorative: the name is beside it. */
  picture: { card: ReactNode; row: ReactNode };
  /** A `RecordName`, which opens the record. */
  name: ReactNode;
  /** One line under the name. */
  facts: ReactNode;
  /** What kind of record it is, where a row has room for it. */
  kind?: string;
  date: ReactNode;
  /** Badges, and a word beside them. */
  status?: ReactNode;
  /** The three dots, or the one action there is. */
  actions?: ReactNode;
}
