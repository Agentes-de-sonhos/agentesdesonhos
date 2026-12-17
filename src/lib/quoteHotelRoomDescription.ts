import { sanitizedDescriptionHtml } from "@/lib/richDescription";

interface HotelRoomNotes {
  notes?: unknown;
  notes_format?: unknown;
}

/** Legacy room notes were plain text. Only edits made in the rich editor opt in. */
export function isRichHotelRoomDescription(room: HotelRoomNotes): room is { notes: string; notes_format: "rich" } {
  return room.notes_format === "rich" && typeof room.notes === "string" && room.notes.length > 0;
}

export function hotelRoomDescriptionToPdfHtml(room: HotelRoomNotes): string {
  if (isRichHotelRoomDescription(room)) return sanitizedDescriptionHtml(room.notes);
  if (typeof room.notes !== "string") return "";
  return room.notes.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
