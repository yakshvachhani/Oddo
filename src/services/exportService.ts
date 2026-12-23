import { Booking, Trip } from '@/types/trip';

/**
 * Generates an iCalendar (.ics) string for trip bookings so users can
 * import their schedule into Google Calendar or Apple Calendar.
 */
export function generateIcsCalendar(trip: Trip, bookings: Booking[]): string {
  const formatIcsDate = (iso: string) =>
    new Date(iso).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  const events = bookings.map((b) => {
    const start = formatIcsDate(b.startDateTime);
    const end = formatIcsDate(b.endDateTime || b.startDateTime);
    const summary = `${b.type.toUpperCase()}: ${b.title}`;
    const description = [
      b.provider ? `Provider: ${b.provider}` : '',
      b.confirmationNumber ? `Confirmation: ${b.confirmationNumber}` : '',
      b.gateOrTerminal ? `Gate/Terminal: ${b.gateOrTerminal}` : '',
      b.notes ? `Notes: ${b.notes}` : '',
    ]
      .filter(Boolean)
      .join('\\n');

    return [
      'BEGIN:VEVENT',
      `UID:${b.id}@tripplanner`,
      `DTSTAMP:${formatIcsDate(new Date().toISOString())}`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:${summary}`,
      b.location ? `LOCATION:${b.location}` : '',
      description ? `DESCRIPTION:${description}` : '',
      'END:VEVENT',
    ]
      .filter(Boolean)
      .join('\r\n');
  });

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//TravelPlanner//${trip.title}//EN`,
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
