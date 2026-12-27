export { makeDemoCopy } from "./make-copy";
export { assertDemoCopy, NotADemoCopyError, removeDemoCopy } from "./remove-copy";
export { onlyOneKeeper } from "./only-one-keeper";
export { syncDemoCopies } from "./sync-copies";
export {
  forgetDeletedLink,
  linksToClear,
  markLinkFailed,
  markLinkReady,
  nextLinkToMake,
  type DemoLinkWork,
} from "./waiting-links";
