import { useState, useEffect } from 'react';
import {
  Clock,
  Zap,
  Calendar,
  Sparkles,
  CalendarDays,
  Repeat,
  Check,
} from 'lucide-react';

export type ScheduleMode = 'seconds' | 'minutes' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'custom';

interface ScheduleConfigBuilderProps {
  value: string;
  descriptionValue?: string;
  onChange: (expression: string, humanDescription: string) => void;
}

export function ScheduleConfigBuilder({
  value,
  descriptionValue: _descriptionValue,
  onChange,
}: ScheduleConfigBuilderProps) {
  // Infer initial mode from value
  const detectMode = (val: string): ScheduleMode => {
    const trimmed = (val || '').trim();
    const parts = trimmed.split(/\s+/);
    if (parts.length === 6) return 'seconds';
    if (parts[0]?.startsWith('*/')) return 'minutes';
    if (parts[1]?.startsWith('*/')) return 'hourly';
    if (parts.length === 5) {
      if (parts[4] && parts[4] !== '*') return 'weekly';
      if (parts[2] && parts[2] !== '*' && !parts[2].startsWith('*/')) return 'monthly';
      if (parts[1] && parts[1] !== '*' && parts[2] === '*') return 'daily';
    }
    return 'daily';
  };

  const [mode, setMode] = useState<ScheduleMode>(() => detectMode(value));

  // Configuration States
  const [seconds, setSeconds] = useState<number>(30);
  const [minutes, setMinutes] = useState<number>(15);
  const [hoursInterval, setHoursInterval] = useState<number>(2);
  const [dailyTime, setDailyTime] = useState<string>('08:00');
  const [dailyIntervalDays, setDailyIntervalDays] = useState<number>(1);
  const [weeklyDays, setWeeklyDays] = useState<number[]>([1, 2, 3, 4, 5]); // Mon-Fri
  const [weeklyTime, setWeeklyTime] = useState<string>('09:00');
  const [monthDay, setMonthDay] = useState<number>(1);
  const [monthTime, setMonthTime] = useState<string>('10:00');
  const [customCron, setCustomCron] = useState<string>(value || '0 8 * * *');

  const daysOfWeek = [
    { label: 'Mon', value: 1 },
    { label: 'Tue', value: 2 },
    { label: 'Wed', value: 3 },
    { label: 'Thu', value: 4 },
    { label: 'Fri', value: 5 },
    { label: 'Sat', value: 6 },
    { label: 'Sun', value: 0 },
  ];

  // Helper to parse HH:MM
  const parseTime = (timeStr: string) => {
    const [h, m] = (timeStr || '08:00').split(':').map((s) => parseInt(s, 10));
    return { hour: isNaN(h) ? 8 : h, minute: isNaN(m) ? 0 : m };
  };

  const formatTime12h = (timeStr: string) => {
    const { hour, minute } = parseTime(timeStr);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const h12 = hour % 12 || 12;
    const mStr = minute < 10 ? `0${minute}` : `${minute}`;
    return `${h12}:${mStr} ${ampm}`;
  };

  // Re-generate cron expression and human description
  useEffect(() => {
    let expr = '';
    let desc = '';

    if (mode === 'seconds') {
      const sec = Math.max(1, Math.min(59, seconds || 30));
      expr = `*/${sec} * * * * *`;
      desc = `Runs every ${sec} seconds`;
    } else if (mode === 'minutes') {
      const min = Math.max(1, Math.min(59, minutes || 15));
      expr = `*/${min} * * * *`;
      desc = `Runs every ${min} minutes`;
    } else if (mode === 'hourly') {
      const hr = Math.max(1, Math.min(23, hoursInterval || 1));
      expr = `0 */${hr} * * *`;
      desc = `Runs every ${hr} hour${hr > 1 ? 's' : ''}`;
    } else if (mode === 'daily') {
      const { hour, minute } = parseTime(dailyTime);
      const days = Math.max(1, dailyIntervalDays || 1);
      expr = days === 1 ? `${minute} ${hour} * * *` : `${minute} ${hour} */${days} * *`;
      desc = days === 1 ? `Runs daily at ${formatTime12h(dailyTime)}` : `Runs every ${days} days at ${formatTime12h(dailyTime)}`;
    } else if (mode === 'weekly') {
      const { hour, minute } = parseTime(weeklyTime);
      const sortedDays = [...weeklyDays].sort();
      const dayList = sortedDays.length > 0 ? sortedDays.join(',') : '1-5';
      expr = `${minute} ${hour} * * ${dayList}`;
      const dayNames = sortedDays.map((d) => daysOfWeek.find((x) => x.value === d)?.label).filter(Boolean);
      desc = `Runs weekly on ${dayNames.join(', ') || 'weekdays'} at ${formatTime12h(weeklyTime)}`;
    } else if (mode === 'monthly') {
      const { hour, minute } = parseTime(monthTime);
      const day = Math.max(1, Math.min(31, monthDay || 1));
      expr = `${minute} ${hour} ${day} * *`;
      const suffix = day === 1 ? 'st' : day === 2 ? 'nd' : day === 3 ? 'rd' : 'th';
      desc = `Runs on the ${day}${suffix} of every month at ${formatTime12h(monthTime)}`;
    } else if (mode === 'custom') {
      expr = customCron.trim() || '0 * * * *';
      desc = `Custom cron: ${expr}`;
    }

    onChange(expr, desc);
  }, [
    mode,
    seconds,
    minutes,
    hoursInterval,
    dailyTime,
    dailyIntervalDays,
    weeklyDays,
    weeklyTime,
    monthDay,
    monthTime,
    customCron,
  ]);

  const toggleDay = (dayVal: number) => {
    setWeeklyDays((prev) =>
      prev.includes(dayVal) ? prev.filter((d) => d !== dayVal) : [...prev, dayVal]
    );
  };

  const getHumanSummary = (): string => {
    if (mode === 'seconds') return `Runs every ${seconds} seconds`;
    if (mode === 'minutes') return `Runs every ${minutes} minutes`;
    if (mode === 'hourly') return `Runs every ${hoursInterval} hour${hoursInterval > 1 ? 's' : ''}`;
    if (mode === 'daily') {
      return dailyIntervalDays === 1
        ? `Runs every day at ${formatTime12h(dailyTime)}`
        : `Runs every ${dailyIntervalDays} days at ${formatTime12h(dailyTime)}`;
    }
    if (mode === 'weekly') {
      const dayNames = weeklyDays.map((d) => daysOfWeek.find((x) => x.value === d)?.label).filter(Boolean);
      return `Runs every ${dayNames.join(', ') || 'weekdays'} at ${formatTime12h(weeklyTime)}`;
    }
    if (mode === 'monthly') {
      const suffix = monthDay === 1 ? 'st' : monthDay === 2 ? 'nd' : monthDay === 3 ? 'rd' : 'th';
      return `Runs on the ${monthDay}${suffix} of every month at ${formatTime12h(monthTime)}`;
    }
    return `Custom cron: ${customCron}`;
  };

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs">
      {/* Top Mode Selector Tabs */}
      <div>
        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 block">
          Schedule Frequency Mode
        </label>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => setMode('seconds')}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition cursor-pointer ${
              mode === 'seconds'
                ? 'bg-[#5138FF] text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Seconds</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('minutes')}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition cursor-pointer ${
              mode === 'minutes'
                ? 'bg-[#5138FF] text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Minutes</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('hourly')}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition cursor-pointer ${
              mode === 'hourly'
                ? 'bg-[#5138FF] text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Repeat className="h-3.5 w-3.5" />
            <span>Hourly</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('daily')}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition cursor-pointer ${
              mode === 'daily'
                ? 'bg-[#5138FF] text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>Daily</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('weekly')}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition cursor-pointer ${
              mode === 'weekly'
                ? 'bg-[#5138FF] text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            <span>Weekly</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('monthly')}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition cursor-pointer ${
              mode === 'monthly'
                ? 'bg-[#5138FF] text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>Monthly</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('custom')}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition cursor-pointer ${
              mode === 'custom'
                ? 'bg-[#5138FF] text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Custom Cron</span>
          </button>
        </div>
      </div>

      {/* Mode-Specific Parameter Controls */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
        {mode === 'seconds' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800">Interval in Seconds</span>
              <span className="font-mono text-xs font-bold text-[#5138FF]">{seconds}s</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[5, 10, 15, 30, 45, 60].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSeconds(s)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold border transition cursor-pointer ${
                    seconds === s
                      ? 'border-[#5138FF] bg-violet-50 text-[#5138FF]'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {s}s
                </button>
              ))}
            </div>
            <input
              type="number"
              min={1}
              max={59}
              value={seconds}
              onChange={(e) => setSeconds(parseInt(e.target.value, 10) || 10)}
              className="mt-1 h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs focus:border-[#5138FF] focus:outline-hidden"
              placeholder="Custom seconds (e.g. 10)"
            />
          </div>
        )}

        {mode === 'minutes' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800">Interval in Minutes</span>
              <span className="font-mono text-xs font-bold text-[#5138FF]">{minutes} min</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[1, 5, 10, 15, 30, 45].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMinutes(m)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold border transition cursor-pointer ${
                    minutes === m
                      ? 'border-[#5138FF] bg-violet-50 text-[#5138FF]'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {m}m
                </button>
              ))}
            </div>
            <input
              type="number"
              min={1}
              max={59}
              value={minutes}
              onChange={(e) => setMinutes(parseInt(e.target.value, 10) || 15)}
              className="mt-1 h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs focus:border-[#5138FF] focus:outline-hidden"
              placeholder="Custom minutes (e.g. 15)"
            />
          </div>
        )}

        {mode === 'hourly' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800">Repeat Every X Hours</span>
              <span className="font-mono text-xs font-bold text-[#5138FF]">{hoursInterval} hrs</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[1, 2, 4, 6, 8, 12, 24].map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHoursInterval(h)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold border transition cursor-pointer ${
                    hoursInterval === h
                      ? 'border-[#5138FF] bg-violet-50 text-[#5138FF]'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Every {h}h
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === 'daily' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Run Time (24h)
                </label>
                <input
                  type="time"
                  value={dailyTime}
                  onChange={(e) => setDailyTime(e.target.value)}
                  className="h-8.5 w-full rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-800 focus:border-[#5138FF] focus:outline-hidden"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Interval
                </label>
                <select
                  value={dailyIntervalDays}
                  onChange={(e) => setDailyIntervalDays(parseInt(e.target.value, 10))}
                  className="h-8.5 w-full rounded-lg border border-slate-200 px-2 text-xs font-semibold text-slate-800 focus:border-[#5138FF] focus:outline-hidden bg-white"
                >
                  <option value={1}>Every day</option>
                  <option value={2}>Every 2 days</option>
                  <option value={3}>Every 3 days</option>
                  <option value={5}>Every 5 days</option>
                  <option value={7}>Every 7 days</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {['08:00', '09:00', '12:00', '18:00', '21:00'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setDailyTime(t)}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium border ${
                    dailyTime === t
                      ? 'border-[#5138FF] bg-violet-50 text-[#5138FF]'
                      : 'border-slate-200 bg-slate-50 text-slate-600'
                  }`}
                >
                  {formatTime12h(t)}
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === 'weekly' && (
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase">
                  Select Days of Week
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setWeeklyDays([1, 2, 3, 4, 5])}
                    className="text-[10px] text-[#5138FF] font-semibold hover:underline"
                  >
                    Weekdays
                  </button>
                  <span className="text-slate-300">•</span>
                  <button
                    type="button"
                    onClick={() => setWeeklyDays([0, 1, 2, 3, 4, 5, 6])}
                    className="text-[10px] text-[#5138FF] font-semibold hover:underline"
                  >
                    All Days
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1">
                {daysOfWeek.map((d) => {
                  const isChecked = weeklyDays.includes(d.value);
                  return (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => toggleDay(d.value)}
                      className={`h-8 rounded-lg text-xs font-bold transition flex items-center justify-center cursor-pointer border ${
                        isChecked
                          ? 'border-[#5138FF] bg-[#5138FF] text-white shadow-2xs'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                Time of Day
              </label>
              <input
                type="time"
                value={weeklyTime}
                onChange={(e) => setWeeklyTime(e.target.value)}
                className="h-8.5 w-full rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-800 focus:border-[#5138FF] focus:outline-hidden"
              />
            </div>
          </div>
        )}

        {mode === 'monthly' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Day of Month (1 - 31)
                </label>
                <select
                  value={monthDay}
                  onChange={(e) => setMonthDay(parseInt(e.target.value, 10))}
                  className="h-8.5 w-full rounded-lg border border-slate-200 px-2 text-xs font-semibold text-slate-800 focus:border-[#5138FF] focus:outline-hidden bg-white"
                >
                  {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d}>
                      {d}
                      {d === 1 ? 'st' : d === 2 ? 'nd' : d === 3 ? 'rd' : 'th'} of month
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Execution Time
                </label>
                <input
                  type="time"
                  value={monthTime}
                  onChange={(e) => setMonthTime(e.target.value)}
                  className="h-8.5 w-full rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-800 focus:border-[#5138FF] focus:outline-hidden"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {[1, 5, 10, 15, 20, 25, 28].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setMonthDay(d)}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium border ${
                    monthDay === d
                      ? 'border-[#5138FF] bg-violet-50 text-[#5138FF]'
                      : 'border-slate-200 bg-slate-50 text-slate-600'
                  }`}
                >
                  {d}th
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === 'custom' && (
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase block">
              Raw Cron Expression (5 or 6 fields)
            </label>
            <input
              type="text"
              value={customCron}
              onChange={(e) => setCustomCron(e.target.value)}
              className="h-8.5 w-full rounded-lg border border-slate-200 font-mono px-2.5 text-xs text-slate-900 focus:border-[#5138FF] focus:outline-hidden"
              placeholder="e.g. 0 8 * * * or */30 * * * * *"
            />
            <div className="text-[10px] text-slate-400 font-mono leading-relaxed">
              Format: [second optional] [minute] [hour] [day-of-month] [month] [day-of-week]
            </div>
          </div>
        )}
      </div>

      {/* Human-Readable Live Summary Card */}
      <div className="rounded-xl border border-violet-200/90 bg-violet-50/80 p-3 space-y-1">
        <div className="flex items-center gap-1.5 text-xs font-bold text-violet-950">
          <Clock className="h-3.5 w-3.5 text-[#5138FF]" />
          <span>Configured Schedule</span>
        </div>
        <div className="text-xs font-semibold text-violet-900 flex items-center gap-1.5">
          <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
          <span>{getHumanSummary()}</span>
        </div>
        <div className="font-mono text-[10px] text-violet-700/80 pt-0.5">
          Cron Syntax: <span className="font-bold">{value || '0 * * * *'}</span>
        </div>
      </div>
    </div>
  );
}
