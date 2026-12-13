import { SetMetadata, type ExecutionContext } from "@nestjs/common";

const protocol = Symbol("OAuth or bearer, never browser identity");
export const ProtocolRoute = () => SetMetadata(protocol, true);
export const isProtocolRoute = (context: ExecutionContext): boolean =>
  Reflect.getMetadata(protocol, context.getHandler()) === true;
