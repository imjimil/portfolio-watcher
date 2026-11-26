/** Plain-language status for North American markets (TSX and NYSE share hours; holidays not modelled). */
const OPEN = 9 * 60 + 30;
const CLOSE = 16 * 60;
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function eastern(now: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false })
      .formatToParts(now)
      .map((x) => [x.type, x.value]),
  );
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
  return { day, minutes: (Number(p.hour) % 24) * 60 + Number(p.minute) };
}

function span(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return [h ? `${h} h` : '', m ? `${m} m` : ''].filter(Boolean).join(' ') || 'under a minute';
}

export function marketStatus(now = new Date()): string {
  const { day, minutes } = eastern(now);
  const weekday = day >= 1 && day <= 5;
  if (weekday && minutes >= OPEN && minutes < CLOSE) return `TSX and NYSE are open. They close in ${span(CLOSE - minutes)}.`;
  if (weekday && minutes < OPEN) return `Markets open at 9:30 AM ET, in ${span(OPEN - minutes)}.`;
  let next = (day + 1) % 7;
  while (next === 0 || next === 6) next = (next + 1) % 7;
  const when = next === (day + 1) % 7 ? 'tomorrow' : DAYS[next];
  return `Markets are closed. They open ${when} at 9:30 AM ET.`;
}

export function isMarketOpen(now = new Date()): boolean {
  const { day, minutes } = eastern(now);
  return day >= 1 && day <= 5 && minutes >= OPEN && minutes < CLOSE;
}
