import { ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import type { MyProfile, UpdateMyProfile } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { photoUrlOf } from "../photos/photo-url";
import { MyProfileRepository, type MyProfileRecord } from "./my-profile.repository";

/**
 * Your own details. A client's teammate changes only their own; the owner
 * also changes the company's website and description. The company name and
 * everyone's email stay with the agency.
 */
@Injectable()
export class MyProfileService {
  constructor(private readonly profiles: MyProfileRepository) {}

  async get(agencyId: string, user: UserRow): Promise<MyProfile> {
    return toContract(await this.record(agencyId, user));
  }

  async update(
    agencyId: string,
    user: UserRow,
    input: UpdateMyProfile,
    actor: Actor,
  ): Promise<MyProfile> {
    const record = await this.record(agencyId, user);
    const owns = Boolean(record.account && record.account.ownerUserId === user.id);
    if (input.company && !owns) {
      throw new ForbiddenException("Only the account owner can change the company details");
    }
    await this.profiles.update(agencyId, user.id, input, owns ? record.account!.id : null, actor);
    return this.get(agencyId, user);
  }

  private async record(agencyId: string, user: UserRow): Promise<MyProfileRecord> {
    const record = await this.profiles.find(agencyId, user.id);
    if (!record) throw new UnauthorizedException("Sign in to continue");
    return record;
  }
}

function toContract({ user, account, photoSha256 }: MyProfileRecord): MyProfile {
  return {
    name: user.name,
    email: user.email,
    phone: user.phone,
    whatsapp: user.whatsapp,
    photoUrl: photoUrlOf(user.id, photoSha256),
    company: account && {
      name: account.name,
      website: account.website,
      description: account.description,
      isOwner: account.ownerUserId === user.id,
    },
  };
}
