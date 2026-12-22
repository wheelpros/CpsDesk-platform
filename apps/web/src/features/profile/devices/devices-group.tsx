import type { SignedInDevice } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { SettingGroup } from "@/shared/ui/settings/setting-group";
import { DeviceRow } from "./device-row";
import { myDevicesQuery } from "./devices-api";
import { SignOutDeviceDialog } from "./sign-out-device-dialog";

/** Every browser the person is signed in on, each with its own way out. */
export function DevicesGroup() {
  const { t } = useTranslation();
  const user = useSignedInUser();
  const [page, setPage] = useState(1);
  const [leaving, setLeaving] = useState<SignedInDevice>();
  const devices = useQuery(myDevicesQuery(user.id, page));
  const data = devices.data;

  // Signing out the last device of a page leaves nothing on it.
  useEffect(() => {
    if (data && data.items.length === 0 && page > 1) setPage(page - 1);
  }, [data, page]);

  return (
    <SettingGroup title={t("profile.devices.title")} hint={t("profile.devices.hint")}>
      {devices.isPending && <LoadingRows />}
      {devices.isError && <LoadFailure error={devices.error} />}
      {data && (
        <>
          <ul className="divide-y divide-line">
            {data.items.map((device) => (
              <DeviceRow key={device.id} device={device} onSignOut={() => setLeaving(device)} />
            ))}
          </ul>
          {data.total > data.pageSize && (
            <ListPager
              page={data.page}
              pageSize={data.pageSize}
              total={data.total}
              onPage={setPage}
              label={t("profile.devices.title")}
            />
          )}
        </>
      )}
      {leaving && <SignOutDeviceDialog device={leaving} onClose={() => setLeaving(undefined)} />}
    </SettingGroup>
  );
}
