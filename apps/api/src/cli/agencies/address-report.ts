import type { AddressCheck } from "../../platform/agencies/check-address";

export const ADDRESS_REPORT: Record<AddressCheck, string> = {
  ok: "Address: answers as this agency",
  unreachable: "Address: NOT reachable yet. Check DNS, the certificate and the proxy route",
  wrong_agency: "Address: answers as ANOTHER agency. Check the proxy route before sharing it",
};
