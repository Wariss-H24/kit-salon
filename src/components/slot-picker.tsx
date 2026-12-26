"use client";

import { useMemo, useState } from "react";
import { getDict } from "@/i18n";
import { bookableDays, slotsForDay } from "@/lib/availability";
import { addMonths, daysInMonth, formatTime, monthOf, weekday } from "@/lib/dates";
import { formatLongDate, formatMonth } from "@/lib/format";
import type { Availability, Lang } from "@/lib/types";
import { Icon } from "./ui";

const heading = "text-[21px] md:text-[26px]";

export function DayPicker({ lang, availability, minutes, value, onChange }: {
  lang: Lang; availability: Availability; minutes: number | null; value: string | null; onChange: (day: string) => void;
}) {
  const t = getDict(lang);
  const bookable = useMemo(() => (minutes ? bookableDays(availability, minutes) : []), [availability, minutes]);
  const [browsed, setBrowsed] = useState<string | null>(null);
  const firstMonth = monthOf(availability.today);
  const lastMonth = monthOf(bookable.at(-1) ?? availability.today);
  const month = browsed ?? monthOf(value ?? bookable[0] ?? availability.today);
  const days = daysInMonth(month);
  const arrow = "flex size-11 items-center justify-center rounded-full hover:text-accent disabled:text-edge";

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className={heading} aria-live="polite">{formatMonth(t, month)}</h2>
        <div className="flex">
          <button type="button" className={arrow} aria-label={t.book.prevMonth} disabled={month <= firstMonth} onClick={() => setBrowsed(addMonths(month, -1))}><Icon name="left" /></button>
          <button type="button" className={arrow} aria-label={t.book.nextMonth} disabled={month >= lastMonth} onClick={() => setBrowsed(addMonths(month, 1))}><Icon name="right" /></button>
        </div>
      </div>
      {!minutes && <p className="text-sm text-muted">{t.book.pickService}</p>}
      <div key={month} className="enter grid grid-cols-7 justify-items-center gap-y-0.5">
        {t.daysShort.map((d) => <span key={d} aria-hidden="true" className="pb-1 text-[13px] text-muted">{d}</span>)}
        {days.map((d, i) => {
          const on = d === value;
          return (
            <button key={d} type="button" disabled={!bookable.includes(d)} aria-pressed={on} aria-label={formatLongDate(t, d)}
              style={i === 0 ? { gridColumnStart: weekday(d) + 1 } : undefined} onClick={() => onChange(d)}
              className={`pick size-11 rounded-full font-medium enabled:active:scale-90 ${on ? "bg-accent text-white shadow-[0_8px_18px_-8px_rgb(140_29_67/0.8)]" : "enabled:hover:bg-blush disabled:text-[#8d8288]"}`}>
              {Number(d.slice(8))}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function TimePicker({ lang, availability, minutes, day, value, onChange, columns }: {
  lang: Lang; availability: Availability; minutes: number | null; day: string | null; value: number | null;
  onChange: (start: number) => void; columns: string;
}) {
  const t = getDict(lang);
  const slots = minutes && day ? slotsForDay(availability, day, minutes) : [];
  return (
    <div className="flex flex-col gap-3.5">
      <h2 className={heading}>{t.book.freeTimes}</h2>
      {!slots.length && <p className="text-muted">{t.book.pickDay}</p>}
      <div key={day} className={`enter grid gap-2 ${columns}`}>
        {slots.map((s) => (
          <button key={s.start} type="button" disabled={!s.free} aria-pressed={s.start === value} onClick={() => onChange(s.start)}
            className={`pick h-11 rounded-full border text-[15px] font-medium ${
              s.start === value ? "border-accent bg-accent text-white shadow-[0_8px_18px_-8px_rgb(140_29_67/0.8)]"
              : s.free ? "border-edge bg-white hover:border-accent hover:text-accent"
              : "border-sand bg-sand text-[#786d73] line-through"}`}>
            {formatTime(s.start)}
            {!s.free && <span className="sr-only"> ({t.book.taken})</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
