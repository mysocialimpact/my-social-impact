// Adapted from The Ideas Shed (7bbecef), UK workshop. See INTEGRATION.md.
import { projectWeek, ukParts, UK_ZONE } from "./project-rules";
export function calendarDays(week: string) {
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(`${week}T12:00:00Z`);
    day.setUTCDate(day.getUTCDate() + index);
    return day.toISOString().slice(0, 10);
  });
}
export function calendarWeeks(slots: string[]) {
  return [...new Set(slots.map(projectWeek))].sort();
}
export function daySlots(slots: string[], day: string) {
  return slots.filter((slot) => ukParts(slot).date === day);
}
export function meetingLabel(slot: string, zone = UK_ZONE) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZoneName: "short",
  }).format(new Date(slot));
}
export function timeLabel(slot: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: UK_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(slot));
}
