import { NotFoundException } from "@nestjs/common";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUuid = (value: string) => UUID.test(value);

/**
 * The one answer for a record that isn't there, isn't this agency's, isn't
 * the viewer's to see, or whose id is malformed, so none can be told apart.
 */
export const notFound = () => new NotFoundException("Not found");
