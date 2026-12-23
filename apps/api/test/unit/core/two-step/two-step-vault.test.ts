import { describe, expect, it } from "vitest";
import {
  newEmailCode,
  newRecoveryCode,
  TwoStepVault,
} from "../../../../src/core/auth/two-step/codes/two-step-vault";

const owner = { agencyId: "agency-1", userId: "user-1" };
const secret = Buffer.from("twenty bytes of data");
const vault = new TwoStepVault("a".repeat(32));

describe("TwoStepVault", () => {
  it("gives a secret back to its owner only", () => {
    const sealed = vault.seal(secret, owner);
    expect(vault.open(sealed, owner)).toEqual(secret);
    expect(() => vault.open(sealed, { ...owner, userId: "user-2" })).toThrow();
    expect(() => vault.open(sealed, { ...owner, agencyId: "agency-2" })).toThrow();
  });

  it("can't be read with another server's key, or after a change", () => {
    const sealed = vault.seal(secret, owner);
    expect(() => new TwoStepVault("b".repeat(32)).open(sealed, owner)).toThrow();
    const changed = Buffer.from(sealed, "base64");
    changed[changed.length - 1]! ^= 1;
    expect(() => vault.open(changed.toString("base64"), owner)).toThrow();
  });

  it("never seals the same way twice", () => {
    expect(vault.seal(secret, owner)).not.toBe(vault.seal(secret, owner));
  });

  it("hashes a code differently for each person", () => {
    expect(vault.hashCode("123456", owner)).toBe(vault.hashCode("123456", owner));
    expect(vault.hashCode("123456", owner)).not.toBe(
      vault.hashCode("123456", { ...owner, userId: "user-2" }),
    );
  });

  it("makes codes people can read and type", () => {
    for (let i = 0; i < 200; i++) {
      expect(newEmailCode()).toMatch(/^\d{6}$/);
      expect(newRecoveryCode()).toMatch(/^[A-HJKMNP-Z2-9]{5}-[A-HJKMNP-Z2-9]{5}$/);
    }
  });
});
