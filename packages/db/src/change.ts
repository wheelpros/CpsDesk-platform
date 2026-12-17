import { AsyncLocalStorage } from "node:async_hooks";
import type { Db, TenantTx } from "./client";

interface Unit {
  db: Db;
  agencyId: string;
  tx: TenantTx;
  open: boolean;
  effects: (() => Promise<void>)[];
}
const current = new AsyncLocalStorage<Unit>();

/** Only the repositories called by this change may join its transaction. */
export function changeTransaction(db: Db, agencyId: string) {
  const unit = current.getStore();
  if (!unit) return;
  if (!unit.open || unit.agencyId !== agencyId || unit.db !== db)
    throw new Error("Invalid transaction scope");
  return unit.tx;
}

export async function inChange<T>(
  db: Db,
  agencyId: string,
  tx: TenantTx,
  effects: Unit["effects"],
  run: () => Promise<T>,
) {
  const unit = { db, agencyId, tx, effects, open: true };
  try {
    return await current.run(unit, run);
  } finally {
    unit.open = false;
  }
}

/** Browser writes already committed. An enclosing change must first commit its receipt. */
export async function afterCommit(effect: () => Promise<void>) {
  const unit = current.getStore();
  if (!unit) return effect();
  if (!unit.open) throw new Error("Closed transaction");
  unit.effects.push(effect);
}
