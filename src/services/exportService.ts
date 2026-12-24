/** Any booking shape with these fields (prototype or persisted, nulls allowed). */
export interface IcsBooking {
  id: string;
  type: string;
  title: string;
  startDateTime: string;
  endDateTime?: string | null;
  provider?: string | null;
  confirmationNumber?: string | null;
  gateOrTerminal?: string | null;
  location?: string | null;
  notes?: string | null;
}

/** RFC 5545 TEXT escaping: backslash, semicolon, comma, newline. */
function escapeIcs(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/**
 * Generates an iCalendar (.ics) string for trip bookings so users can
 * import their schedule into Google Calendar or Apple Calendar.
 */
export function generateIcsCalendar(trip: { title: string }, bookings: IcsBooking[]): string {
  const formatIcsDate = (iso: string) =>
    new Date(iso).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  const events = bookings.map((b) => {
    const start = formatIcsDate(b.startDateTime);
    const end = formatIcsDate(b.endDateTime || b.startDateTime);
    const summary = escapeIcs(`${b.type.toUpperCase().replace('_', ' ')}: ${b.title}`);
    const description = [
      b.provider ? `Provider: ${b.provider}` : '',
      b.confirmationNumber ? `Confirmation: ${b.confirmationNumber}` : '',
      b.gateOrTerminal ? `Gate/Terminal: ${b.gateOrTerminal}` : '',
      b.notes ? `Notes: ${b.notes}` : '',
    ]
      .filter(Boolean)
      .map(escapeIcs)
      .join('\\n');

    return [
      'BEGIN:VEVENT',
      `UID:${b.id}@tripplanner`,
      `DTSTAMP:${formatIcsDate(new Date().toISOString())}`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:${summary}`,
      b.location ? `LOCATION:${escapeIcs(b.location)}` : '',
      description ? `DESCRIPTION:${description}` : '',
      'END:VEVENT',
    ]
      .filter(Boolean)
      .join('\r\n');
  });

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//TravelPlanner//${escapeIcs(trip.title)}//EN`,
    ...events,
    'END:VCALENDAR',
  ].join('\r\n');
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/plain') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
