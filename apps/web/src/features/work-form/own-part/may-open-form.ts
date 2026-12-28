interface FormRights {
  edit: boolean;
  setOwnStatus: boolean;
}

/** An editor opens the whole form of a post or a phase, a teammate their own part of it. */
export const mayOpenForm = (can: FormRights) => can.edit || can.setOwnStatus;

export const hasOnlyOwnPart = (can: FormRights) => can.setOwnStatus && !can.edit;
