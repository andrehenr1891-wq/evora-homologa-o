export interface ParticipantAgendaItem {
  orderId: string;
  eventTitle: string;
  eventSlug: string;
  startsAt: string | null;
  ticketsCount: number;
}

export function groupParticipantAgenda(
  orders: ReadonlyArray<{
    id: string;
    events: { title: string; slug: string; starts_at: string | null } | null;
    tickets: ReadonlyArray<unknown>;
  }>,
  nowMs: number = Date.now(),
): { upcoming: ParticipantAgendaItem[]; past: ParticipantAgendaItem[] } {
  const upcoming: ParticipantAgendaItem[] = [];
  const past: ParticipantAgendaItem[] = [];

  for (const order of orders) {
    if (!order.events) continue;
    const item: ParticipantAgendaItem = {
      orderId: order.id,
      eventTitle: order.events.title,
      eventSlug: order.events.slug,
      startsAt: order.events.starts_at,
      ticketsCount: order.tickets.length,
    };

    const startMs = order.events.starts_at ? Date.parse(order.events.starts_at) : NaN;
    if (Number.isFinite(startMs) && startMs < nowMs) {
      past.push(item);
    } else {
      upcoming.push(item);
    }
  }

  return { upcoming, past };
}
