import { beforeAll, describe, expect, it } from "vitest";
import { hostOf } from "../support/test-app";
import { twoAgencies } from "../support/two-agencies";

const QUESTIONS = "/api/settings/help-questions";
const agencies = twoAgencies();
const { call } = agencies;

const betas = { question: "Beta's question", answer: "<p>Beta's answer</p>", hidden: false };
let betaId: string;

beforeAll(async () => {
  betaId = (await call("POST", QUESTIONS, hostOf("beta"), betas)).json().id;
});

describe("the Help Center across agencies", () => {
  it("shows each agency only its own questions", async () => {
    for (const url of [QUESTIONS, "/api/help-center"]) {
      expect((await call("GET", url, hostOf("acme"))).json()).toEqual({ items: [] });
      expect((await call("GET", url, hostOf("beta"))).json().items).toHaveLength(1);
    }
  });

  it("never changes, removes or orders another agency's question", async () => {
    const taken = { ...betas, question: "Taken" };
    const one = `${QUESTIONS}/${betaId}`;
    expect((await call("PUT", one, hostOf("acme"), taken)).statusCode).toBe(404);
    expect((await call("DELETE", one, hostOf("acme"))).statusCode).toBe(404);
    const order = await call("PUT", `${QUESTIONS}/order`, hostOf("acme"), { ids: [betaId] });
    expect(order.statusCode).toBe(400);
    expect((await call("GET", QUESTIONS, hostOf("beta"))).json().items).toEqual([
      { id: betaId, ...betas },
    ]);
  });
});
