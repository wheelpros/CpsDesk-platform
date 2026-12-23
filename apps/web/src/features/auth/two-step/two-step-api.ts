import {
  myTwoStepSchema,
  currentUserSchema,
  recoveryCodesSchema,
  twoStepAppSchema,
  twoStepSetUpSchema,
  twoStepStateSchema,
  type MyTwoStep,
  type SetUpTwoStep,
  type VerifyTwoStep,
} from "@cpsdesk/contracts";
import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { ApiRequestError, request, send } from "@/shared/lib/api";

const nothing = z.null();

/** The second step of signing in, before anyone is signed in. */
export const twoStepApi = {
  state: () => request(twoStepStateSchema, "/auth/two-step"),
  app: () => request(twoStepAppSchema, "/auth/two-step/app", send("POST")),
  emailCode: () => request(nothing, "/auth/two-step/email", send("POST")),
  setUp: (input: SetUpTwoStep) =>
    request(twoStepSetUpSchema, "/auth/two-step/setup", send("POST", input)),
  verify: (input: VerifyTwoStep) =>
    request(currentUserSchema, "/auth/two-step/verify", send("POST", input)),
};

/** A signed-in person's own two-step sign-in, and the Director's reset. */
export const manageTwoStepApi = {
  mine: () => request(myTwoStepSchema, "/me/two-step"),
  emailCode: () => request(nothing, "/me/two-step/email", send("POST")),
  renewRecoveryCodes: (code: string) =>
    request(recoveryCodesSchema, "/me/two-step/recovery-codes", send("POST", { code })),
  startReplacing: (code: string) =>
    request(nothing, "/me/two-step/replace", send("POST", { code })),
  reset: (personId: string) => request(nothing, `/people/${personId}/two-step/reset`, send("POST")),
};

const MY_TWO_STEP = "my-two-step";

export const myTwoStepKey = (userId: string) => [MY_TWO_STEP, userId] as const;

/** Null where two-step sign-in is off. */
export const myTwoStepQuery = (userId: string) =>
  queryOptions({
    queryKey: myTwoStepKey(userId),
    queryFn: (): Promise<MyTwoStep | null> =>
      manageTwoStepApi.mine().catch((error: unknown) => {
        if (error instanceof ApiRequestError && error.status === 404) return null;
        throw error;
      }),
  });
