export const LIBRARY_FILE_MAX_BYTES = 50 * 1024 * 1024;
/** Chosen or dropped at once. */
export const LIBRARY_UPLOAD_LIMIT = 20;
export const LIBRARY_FOLDER_LIMIT = 500;
export const LIBRARY_FOLDER_NAME_MAX_LENGTH = 80;
export const LIBRARY_FILE_NAME_MAX_LENGTH = 255;
/** People or clients one file may be shared with by name. */
export const LIBRARY_AUDIENCE_LIMIT = 100;
/** How much of a text file its preview shows. */
export const LIBRARY_TEXT_PREVIEW_BYTES = 200 * 1024;

export const LIBRARY_KINDS = ["pdf", "document", "sheet", "image", "media", "archive"] as const;
/** none: only the owner. everyone: all staff with Files access. people: the ones chosen. */
export const LIBRARY_TEAM_ACCESS = ["none", "everyone", "people"] as const;
/** What a staff list can be narrowed to: their own by who sees it, or colleagues' files. */
export const LIBRARY_STATUSES = ["private", "team", "clients", "from_team"] as const;
export const LIBRARY_SORTS = ["newest", "name", "largest"] as const;

/** What the picker offers; the API reads the real type from the bytes. */
export const LIBRARY_ACCEPT: Record<string, readonly string[]> = {
  "application/pdf": [".pdf"],
  "application/msword": [".doc"],
  "application/vnd.ms-excel": [".xls"],
  "application/vnd.ms-powerpoint": [".ppt"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": [".pptx"],
  "application/vnd.oasis.opendocument.text": [".odt"],
  "application/vnd.oasis.opendocument.spreadsheet": [".ods"],
  "application/vnd.oasis.opendocument.presentation": [".odp"],
  "application/rtf": [".rtf"],
  "text/plain": [".txt", ".md"],
  "text/csv": [".csv"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
  "image/gif": [".gif"],
  "image/heic": [".heic", ".heif"],
  "image/vnd.adobe.photoshop": [".psd"],
  "application/postscript": [".ai", ".eps"],
  "video/mp4": [".mp4", ".m4v"],
  "video/quicktime": [".mov"],
  "video/webm": [".webm"],
  "video/x-msvideo": [".avi"],
  "audio/mpeg": [".mp3"],
  "audio/mp4": [".m4a"],
  "audio/wav": [".wav"],
  "audio/ogg": [".ogg", ".oga"],
  "application/zip": [".zip"],
  "application/vnd.rar": [".rar"],
  "application/x-7z-compressed": [".7z"],
};
