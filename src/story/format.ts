const LOCALE = "pt-BR";

export const number = (n: number) => new Intl.NumberFormat(LOCALE).format(n);
export const plural = (n: number, one: string, many: string) => `${number(n)} ${n === 1 ? one : many}`;
export const percent = (share: number) => (share < 0.01 ? "<1%" : `${Math.round(share * 100)}%`);

const at = (date: string) => new Date(`${date}T12:00:00Z`);
const format = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(LOCALE, { timeZone: "UTC", ...options });

export const dayMonth = (date: string) => {
  const d = at(date);
  const day = d.getUTCDate() === 1 ? "1º" : String(d.getUTCDate());
  return `${day} de ${format({ month: "long" }).format(d)}`;
};
export const weekday = (date: string) => format({ weekday: "long" }).format(at(date));
export const monthName = (month: number) => {
  const name = format({ month: "long" }).format(new Date(Date.UTC(2026, month, 15)));
  return name[0]!.toUpperCase() + name.slice(1);
};
export const list = (items: string[]) => new Intl.ListFormat(LOCALE).format(items);
export const hour = (h: number) => (h === 0 ? "à meia-noite" : h === 1 ? "à 1h" : `às ${h}h`);
