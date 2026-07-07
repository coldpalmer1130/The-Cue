const { useState, useEffect, useCallback, useMemo, useRef } = React;

const COLORS = {
  bg: "#0F1729",
  bgCard: "#16213D",
  bgCardHover: "#1B2748",
  border: "rgba(240, 237, 228, 0.08)",
  borderStrong: "rgba(240, 237, 228, 0.16)",
  text: "#F0EDE4",
  textMuted: "#9098B0",
  textFaint: "#5C6480",
  amber: "#E8A05C",
  amberSoft: "rgba(232, 160, 92, 0.16)",
  lavender: "#8B8FC7",
  lavenderSoft: "rgba(139, 143, 199, 0.16)",
  coral: "#D97D6B",
  coralSoft: "rgba(217, 125, 107, 0.16)",
};

const TODAY = new Date();

function dateKey(d) {
  return d.toISOString().slice(0, 10);
}

function lastNDates(n) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(TODAY);
    d.setDate(d.getDate() - i);
    out.push(dateKey(d));
  }
  return out;
}

function dayLabel(key, idx, total) {
  const d = new Date(key + "T00:00:00");
  if (idx === total - 1) return "Today";
  if (idx === total - 2) return "Yest.";
  return d.toLocaleDateString(undefined, { weekday: "short" });
}

function formatTime(h, m) {
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m.toString().padStart(2, "0")} ${period}`;
}

function cutoffTime(bedtime, hoursBefore) {
  const [bh, bm] = bedtime.split(":").map(Number);
  let mins = bh * 60 + bm - hoursBefore * 60;
  if (mins < 0) mins += 24 * 60;
  const h = Math.floor(mins / 60) % 24;
  const m = Math.round(mins % 60);
  return { h, m, label: formatTime(h, m), totalMinutes: mins };
}

function minutesUntil(targetH, targetM) {
  const now = new Date();
  const target = new Date(now);
  target.setHours(targetH, targetM, 0, 0);
  if (target <= now) target.setDate(target.getDate() + 1);
  return Math.round((target - now) / 60000);
}

const REMINDER_DEFS = [
  { key: "caffeine", hoursBefore: 8, title: "Caffeine cutoff", body: "Skip any more caffeine tonight — it can still affect sleep this close to bed." },
  { key: "meal", hoursBefore: 3, title: "Last big meal", body: "Try to wrap up dinner soon. A heavy meal too close to bedtime can disrupt sleep." },
  { key: "screens", hoursBefore: 1, title: "Screens off soon", body: "An hour to go — start easing off screens to let melatonin do its thing." },
];

function qualityColor(score) {
  if (score == null) return COLORS.textFaint;
  if (score >= 4) return "#9FD9B8";
  if (score === 3) return COLORS.amber;
  return COLORS.coral;
}

function durationColor(hours) {
  if (hours == null) return COLORS.textFaint;
  if (hours >= 7 && hours <= 9) return "#9FD9B8";
  if (hours >= 6) return COLORS.amber;
  return COLORS.coral;
}

const FACTORS = [
  { key: "caffeine", label: "Caffeine after noon", icon: "M6 3v2M10 3v2M14 3v2 M5 8h12l-1 9a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 8z" },
  { key: "screens", label: "Screen before bed", icon: "M4 5h16v11H4z M9 19h6" },
  { key: "stress", label: "Felt stressed", icon: "M12 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M12 9v3l2 2" },
  { key: "exercise", label: "Exercised today", icon: "M7 17l4-10 2 6 2-3 2 7" },
  { key: "alcohol", label: "Had alcohol", icon: "M9 3h6l-1 6-2 2v8 M8 19h8" },
];

function Icon({ d, size = 16, color = "currentColor", strokeWidth = 1.6 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

function MoonArc({ hours, size = 220 }) {
  const target = 8;
  const pct = hours == null ? 0 : Math.min(hours / target, 1.15);
  const radius = size / 2 - 14;
  const cx = size / 2;
  const cy = size / 2;
  const startAngle = -210;
  const endAngle = 30;
  const totalAngle = endAngle - startAngle;

  function pointOnArc(angleDeg) {
    const rad = (angleDeg * Math.PI) / 180;
    return [cx + radius * Math.cos(rad), cy + radius * Math.sin(rad)];
  }

  const fillAngle = startAngle + totalAngle * Math.min(pct, 1);
  const [sx, sy] = pointOnArc(startAngle);
  const [ex, ey] = pointOnArc(fillAngle);
  const [bgEx, bgEy] = pointOnArc(endAngle);
  const largeArcFlag = fillAngle - startAngle > 180 ? 1 : 0;
  const bgLargeArcFlag = endAngle - startAngle > 180 ? 1 : 0;
  const color = durationColor(hours);

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <path
        d={`M ${sx} ${sy} A ${radius} ${radius} 0 ${bgLargeArcFlag} 1 ${bgEx} ${bgEy}`}
        fill="none"
        stroke={COLORS.borderStrong}
        strokeWidth="10"
        strokeLinecap="round"
      />
      {hours != null && (
        <path
          d={`M ${sx} ${sy} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${ex} ${ey}`}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
        />
      )}
      <text x={cx} y={cy - 6} textAnchor="middle" fontSize="40" fontFamily="Fraunces, serif" fontWeight="500" fill={COLORS.text}>
        {hours != null ? hours.toFixed(1) : "—"}
      </text>
      <text x={cx} y={cy + 22} textAnchor="middle" fontSize="13" fill={COLORS.textMuted} fontFamily="Inter, sans-serif">
        {hours != null ? "hours slept" : "no log yet"}
      </text>
    </svg>
  );
}

function WeekChart({ entries, dateKeys }) {
  const w = 600;
  const h = 160;
  const padL = 28;
  const padB = 22;
  const padT = 10;
  const innerW = w - padL - 8;
  const innerH = h - padB - padT;
  const maxH = 10;
  const barW = innerW / dateKeys.length;

  return (
    <svg width="100%" viewBox={`0 0 ${w} ${h}`} style={{ display: "block" }}>
      {[0, 4, 8].map((v) => {
        const y = padT + innerH - (v / maxH) * innerH;
        return (
          <g key={v}>
            <line x1={padL} y1={y} x2={w - 8} y2={y} stroke={COLORS.border} strokeWidth="1" />
            <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="10" fill={COLORS.textFaint} fontFamily="Inter, sans-serif">
              {v}
            </text>
          </g>
        );
      })}
      {dateKeys.map((k, i) => {
        const entry = entries[k];
        const hours = entry?.hours ?? null;
        const barH = hours != null ? (Math.min(hours, maxH) / maxH) * innerH : 0;
        const x = padL + i * barW + barW * 0.18;
        const bw = barW * 0.64;
        const y = padT + innerH - barH;
        const color = durationColor(hours);
        return (
          <g key={k}>
            {hours != null && (
              <rect x={x} y={y} width={bw} height={Math.max(barH, 3)} rx="3" fill={color} opacity={i === dateKeys.length - 1 ? 1 : 0.85} />
            )}
            <text
              x={x + bw / 2}
              y={h - 4}
              textAnchor="middle"
              fontSize="10"
              fill={i === dateKeys.length - 1 ? COLORS.text : COLORS.textFaint}
              fontFamily="Inter, sans-serif"
            >
              {dayLabel(k, i, dateKeys.length)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function Toggle({ active, onClick, icon, label }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "8px 12px",
        borderRadius: 10,
        border: `1px solid ${active ? COLORS.amber : COLORS.border}`,
        background: active ? COLORS.amberSoft : "transparent",
        color: active ? COLORS.amber : COLORS.textMuted,
        fontSize: 13,
        fontFamily: "Inter, sans-serif",
        cursor: "pointer",
        transition: "all 0.15s ease",
        whiteSpace: "nowrap",
      }}
    >
      <Icon d={icon} size={15} color={active ? COLORS.amber : COLORS.textFaint} />
      {label}
    </button>
  );
}

function SleepDashboard() {
  const [entries, setEntries] = useState({});
  const [loading, setLoading] = useState(true);
  const [storageOk, setStorageOk] = useState(true);
  const [view, setView] = useState("today");

  const todayKey = dateKey(TODAY);
  const dateKeys = useMemo(() => lastNDates(7), []);
  const monthKeys = useMemo(() => lastNDates(30), []);

  const [draft, setDraft] = useState({
    bedtime: "22:30",
    waketime: "06:30",
    hours: 8,
    quality: 3,
    factors: {},
    note: "",
  });

  const [notifPermission, setNotifPermission] = useState(
    typeof Notification !== "undefined" ? Notification.permission : "unsupported"
  );
  const [remindersOn, setRemindersOn] = useState(false);
  const [firedToday, setFiredToday] = useState({});
  const timersRef = useRef([]);

  async function requestNotifPermission() {
    if (typeof Notification === "undefined") {
      setNotifPermission("unsupported");
      return;
    }
    const result = await Notification.requestPermission();
    setNotifPermission(result);
    if (result === "granted") setRemindersOn(true);
  }

  useEffect(() => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];

    if (!remindersOn || notifPermission !== "granted") return;

    REMINDER_DEFS.forEach((def) => {
      const { h, m } = cutoffTime(draft.bedtime, def.hoursBefore);
      const fireKey = `${todayKey}-${def.key}`;
      if (firedToday[fireKey]) return;
      const mins = minutesUntil(h, m);
      const ms = mins * 60000;
      const timer = setTimeout(() => {
        try {
          new Notification(def.title, { body: def.body, tag: def.key });
        } catch (e) {}
        setFiredToday((prev) => ({ ...prev, [fireKey]: true }));
      }, ms);
      timersRef.current.push(timer);
    });

    return () => {
      timersRef.current.forEach((t) => clearTimeout(t));
    };
  }, [remindersOn, notifPermission, draft.bedtime, todayKey]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("drift:entries");
      const loaded = raw ? JSON.parse(raw) : {};
      setEntries(loaded);
    } catch (e) {
      setStorageOk(false);
    } finally {
      setLoading(false);
    }
  }, []);


  useEffect(() => {
    if (entries[todayKey]) {
      const e = entries[todayKey];
      setDraft({
        bedtime: e.bedtime || "22:30",
        waketime: e.waketime || "06:30",
        hours: e.hours ?? 8,
        quality: e.quality ?? 3,
        factors: e.factors || {},
        note: e.note || "",
      });
    }
  }, [loading]);

  function computeHours(bedtime, waketime) {
    const [bh, bm] = bedtime.split(":").map(Number);
    const [wh, wm] = waketime.split(":").map(Number);
    let bedMin = bh * 60 + bm;
    let wakeMin = wh * 60 + wm;
    if (wakeMin <= bedMin) wakeMin += 24 * 60;
    return Math.round(((wakeMin - bedMin) / 60) * 10) / 10;
  }

  function updateTime(field, value) {
    const next = { ...draft, [field]: value };
    next.hours = computeHours(next.bedtime, next.waketime);
    setDraft(next);
  }

  async function saveEntry() {
    const entry = { ...draft, date: todayKey };
    const next = { ...entries, [todayKey]: entry };
    setEntries(next);
    try {
      localStorage.setItem("drift:entries", JSON.stringify(next));
    } catch (e) {
      setStorageOk(false);
    }
  }

  function toggleFactor(key) {
    setDraft((prev) => ({
      ...prev,
      factors: { ...prev.factors, [key]: !prev.factors[key] },
    }));
  }

  const weekEntries = dateKeys.map((k) => entries[k]).filter(Boolean);
  const avgHours =
    weekEntries.length > 0
      ? weekEntries.reduce((s, e) => s + (e.hours || 0), 0) / weekEntries.length
      : null;
  const avgQuality =
    weekEntries.filter((e) => e.quality != null).length > 0
      ? weekEntries.reduce((s, e) => s + (e.quality || 0), 0) /
        weekEntries.filter((e) => e.quality != null).length
      : null;

  const factorImpact = useMemo(() => {
    const monthEntries = monthKeys.map((k) => entries[k]).filter(Boolean);
    const stats = {};
    FACTORS.forEach((f) => {
      const withFactor = monthEntries.filter((e) => e.factors && e.factors[f.key]);
      const withoutFactor = monthEntries.filter((e) => !e.factors || !e.factors[f.key]);
      const avgWith =
        withFactor.length > 0
          ? withFactor.reduce((s, e) => s + (e.quality || 0), 0) / withFactor.length
          : null;
      const avgWithout =
        withoutFactor.length > 0
          ? withoutFactor.reduce((s, e) => s + (e.quality || 0), 0) / withoutFactor.length
          : null;
      stats[f.key] = {
        avgWith,
        avgWithout,
        count: withFactor.length,
        diff: avgWith != null && avgWithout != null ? avgWith - avgWithout : null,
      };
    });
    return stats;
  }, [entries, monthKeys]);

  const todayEntry = entries[todayKey];
  const heroHours = todayEntry ? todayEntry.hours : null;

  const bedHour = parseInt(draft.bedtime.split(":")[0], 10);
  let suggestion = null;
  if (todayEntry) {
    if (todayEntry.hours < 6.5) {
      suggestion = "Short night. Try winding down 30 minutes earlier tonight.";
    } else if (todayEntry.factors?.screens && todayEntry.factors?.caffeine) {
      suggestion = "Screens and late caffeine both logged — either one alone is usually easier on sleep.";
    } else if (todayEntry.quality <= 2) {
      suggestion = "Rough night logged. Check the factors below for a pattern.";
    } else if (todayEntry.hours >= 7 && todayEntry.quality >= 4) {
      suggestion = "Solid night. Whatever you did yesterday, it worked.";
    }
  }

  if (loading) {
    return (
      <div style={{ background: COLORS.bg, padding: "3rem", textAlign: "center", color: COLORS.textMuted, fontFamily: "Inter, sans-serif", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        Loading your sleep data…
      </div>
    );
  }

  return (
    <div
      style={{
        background: COLORS.bg,
        color: COLORS.text,
        fontFamily: "Inter, sans-serif",
        padding: "1.75rem 1.25rem 2.5rem",
        maxWidth: 520,
        width: "100%",
        margin: "0 auto",
        minHeight: "100vh",
      }}
    >
      <style>{`
        .sd-input { background: ${COLORS.bgCard}; border: 1px solid ${COLORS.border}; color: ${COLORS.text}; border-radius: 10px; padding: 8px 10px; font-family: Inter, sans-serif; font-size: 14px; }
        .sd-input:focus { outline: none; border-color: ${COLORS.amber}; }
        .sd-btn-primary { background: ${COLORS.amber}; color: #1A1208; border: none; border-radius: 10px; padding: 10px 18px; font-size: 14px; font-weight: 500; cursor: pointer; font-family: Inter, sans-serif; }
        .sd-btn-primary:hover { background: #EFAD6E; }
        .sd-tab { background: transparent; border: none; color: ${COLORS.textMuted}; font-size: 14px; padding: 8px 4px; cursor: pointer; font-family: Inter, sans-serif; border-bottom: 2px solid transparent; }
        .sd-tab.active { color: ${COLORS.text}; border-bottom-color: ${COLORS.amber}; }
        .sd-slider { -webkit-appearance: none; width: 100%; height: 4px; border-radius: 2px; background: ${COLORS.border}; }
        .sd-slider::-webkit-slider-thumb { -webkit-appearance: none; width: 16px; height: 16px; border-radius: 50%; background: ${COLORS.amber}; cursor: pointer; }
        .sd-slider::-moz-range-thumb { width: 16px; height: 16px; border-radius: 50%; background: ${COLORS.amber}; cursor: pointer; border: none; }
      `}</style>

      {!storageOk && (
        <div style={{ background: COLORS.coralSoft, color: COLORS.coral, padding: "10px 14px", borderRadius: 10, fontSize: 13, marginBottom: 16 }}>
          Couldn't access local storage — entries may not save. This can happen in private/incognito mode.
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 4 }}>
        <h1 style={{ fontFamily: "Fraunces, serif", fontWeight: 500, fontSize: 22, margin: 0 }}>Drift</h1>
        <span style={{ fontSize: 12, color: COLORS.textFaint }}>
          {TODAY.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}
        </span>
      </div>

      <div style={{ display: "flex", gap: 20, borderBottom: `1px solid ${COLORS.border}`, marginBottom: 20, marginTop: 16 }}>
        <button className={`sd-tab ${view === "today" ? "active" : ""}`} onClick={() => setView("today")}>
          Tonight
        </button>
        <button className={`sd-tab ${view === "patterns" ? "active" : ""}`} onClick={() => setView("patterns")}>
          Patterns
        </button>
      </div>

      {view === "today" && (
        <>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 8 }}>
            <MoonArc hours={heroHours} />
          </div>

          {suggestion && (
            <div
              style={{
                background: COLORS.amberSoft,
                color: COLORS.amber,
                padding: "10px 14px",
                borderRadius: 10,
                fontSize: 13,
                marginBottom: 20,
                textAlign: "center",
              }}
            >
              {suggestion}
            </div>
          )}

          <div style={{ background: COLORS.bgCard, borderRadius: 14, padding: "1.25rem", marginBottom: 16 }}>
            <p style={{ fontSize: 13, color: COLORS.textMuted, margin: "0 0 12px" }}>Last night</p>
            <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: 12, color: COLORS.textFaint, display: "block", marginBottom: 6 }}>Bedtime</label>
                <input
                  className="sd-input"
                  type="time"
                  value={draft.bedtime}
                  onChange={(e) => updateTime("bedtime", e.target.value)}
                  style={{ width: "100%" }}
                />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: 12, color: COLORS.textFaint, display: "block", marginBottom: 6 }}>Wake time</label>
                <input
                  className="sd-input"
                  type="time"
                  value={draft.waketime}
                  onChange={(e) => updateTime("waketime", e.target.value)}
                  style={{ width: "100%" }}
                />
              </div>
              <div style={{ flex: "0 0 80px" }}>
                <label style={{ fontSize: 12, color: COLORS.textFaint, display: "block", marginBottom: 6 }}>Hours</label>
                <div className="sd-input" style={{ textAlign: "center", color: durationColor(draft.hours) }}>
                  {draft.hours.toFixed(1)}
                </div>
              </div>
            </div>

            <label style={{ fontSize: 12, color: COLORS.textFaint, display: "block", marginBottom: 8 }}>
              Sleep quality — {["", "Rough", "Poor", "Okay", "Good", "Great"][draft.quality]}
            </label>
            <input
              className="sd-slider"
              type="range"
              min="1"
              max="5"
              step="1"
              value={draft.quality}
              onChange={(e) => setDraft((d) => ({ ...d, quality: parseInt(e.target.value, 10) }))}
              style={{ marginBottom: 18 }}
            />

            <label style={{ fontSize: 12, color: COLORS.textFaint, display: "block", marginBottom: 8 }}>What was in play today</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 18 }}>
              {FACTORS.map((f) => (
                <Toggle key={f.key} active={!!draft.factors[f.key]} onClick={() => toggleFactor(f.key)} icon={f.icon} label={f.label} />
              ))}
            </div>

            <input
              className="sd-input"
              type="text"
              placeholder="Anything else worth remembering? (optional)"
              value={draft.note}
              onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))}
              style={{ width: "100%", marginBottom: 16, boxSizing: "border-box" }}
            />

            <button className="sd-btn-primary" onClick={saveEntry} style={{ width: "100%" }}>
              {todayEntry ? "Update tonight's log" : "Save tonight's log"}
            </button>
          </div>

          <div style={{ background: COLORS.bgCard, borderRadius: 14, padding: "1.1rem 1.25rem" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Icon d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" size={16} color={COLORS.amber} />
                <p style={{ fontSize: 13, color: COLORS.textMuted, margin: 0 }}>Tonight's reminders</p>
              </div>
              {notifPermission === "granted" && (
                <button
                  onClick={() => setRemindersOn((v) => !v)}
                  style={{
                    background: remindersOn ? COLORS.amberSoft : "transparent",
                    color: remindersOn ? COLORS.amber : COLORS.textFaint,
                    border: `1px solid ${remindersOn ? COLORS.amber : COLORS.border}`,
                    borderRadius: 8,
                    fontSize: 11,
                    padding: "4px 10px",
                    cursor: "pointer",
                    fontFamily: "Inter, sans-serif",
                  }}
                >
                  {remindersOn ? "On" : "Off"}
                </button>
              )}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: notifPermission === "granted" ? 0 : 14 }}>
              {REMINDER_DEFS.map((def) => {
                const { label } = cutoffTime(draft.bedtime, def.hoursBefore);
                return (
                  <div key={def.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                    <span style={{ fontSize: 13, color: COLORS.text }}>{def.title}</span>
                    <span style={{ fontSize: 13, color: COLORS.textMuted, fontFamily: "Inter, sans-serif" }}>{label}</span>
                  </div>
                );
              })}
            </div>

            {notifPermission !== "granted" && (
              <div style={{ marginTop: 14, paddingTop: 14, borderTop: `1px solid ${COLORS.border}` }}>
                {notifPermission === "unsupported" ? (
                  <p style={{ fontSize: 12, color: COLORS.textFaint, margin: 0 }}>
                    Push notifications aren't supported in this browser. These times will still update here as you change your bedtime.
                  </p>
                ) : notifPermission === "denied" ? (
                  <p style={{ fontSize: 12, color: COLORS.textFaint, margin: 0 }}>
                    Notifications are blocked for this page. Enable them in your browser's site settings to get alerts.
                  </p>
                ) : (
                  <>
                    <p style={{ fontSize: 12, color: COLORS.textFaint, margin: "0 0 10px" }}>
                      Turn on notifications to get pinged at each cutoff. This tab needs to stay open for alerts to fire.
                    </p>
                    <button className="sd-btn-primary" onClick={requestNotifPermission} style={{ width: "100%" }}>
                      Enable notifications
                    </button>
                  </>
                )}
              </div>
            )}

            {notifPermission === "granted" && remindersOn && (
              <p style={{ fontSize: 11, color: COLORS.textFaint, margin: "14px 0 0", paddingTop: 14, borderTop: `1px solid ${COLORS.border}` }}>
                Reminders are armed for tonight. Keep this tab open in the background to receive them.
              </p>
            )}
          </div>
        </>
      )}

      {view === "patterns" && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 }}>
            <div style={{ background: COLORS.bgCard, borderRadius: 14, padding: "1rem" }}>
              <p style={{ fontSize: 12, color: COLORS.textFaint, margin: "0 0 6px" }}>7-day average</p>
              <p style={{ fontSize: 24, fontFamily: "Fraunces, serif", margin: 0, color: durationColor(avgHours) }}>
                {avgHours != null ? `${avgHours.toFixed(1)}h` : "—"}
              </p>
            </div>
            <div style={{ background: COLORS.bgCard, borderRadius: 14, padding: "1rem" }}>
              <p style={{ fontSize: 12, color: COLORS.textFaint, margin: "0 0 6px" }}>Avg quality</p>
              <p style={{ fontSize: 24, fontFamily: "Fraunces, serif", margin: 0, color: qualityColor(avgQuality ? Math.round(avgQuality) : null) }}>
                {avgQuality != null ? avgQuality.toFixed(1) : "—"}
                <span style={{ fontSize: 14, color: COLORS.textFaint }}>/5</span>
              </p>
            </div>
          </div>

          <div style={{ background: COLORS.bgCard, borderRadius: 14, padding: "1.25rem", marginBottom: 20 }}>
            <p style={{ fontSize: 13, color: COLORS.textMuted, margin: "0 0 12px" }}>Last 7 nights</p>
            {weekEntries.length === 0 ? (
              <p style={{ fontSize: 13, color: COLORS.textFaint, textAlign: "center", padding: "2rem 0" }}>
                No nights logged yet. Log tonight to start your week.
              </p>
            ) : (
              <WeekChart entries={entries} dateKeys={dateKeys} />
            )}
          </div>

          <div style={{ background: COLORS.bgCard, borderRadius: 14, padding: "1.25rem" }}>
            <p style={{ fontSize: 13, color: COLORS.textMuted, margin: "0 0 4px" }}>What's linked to better sleep</p>
            <p style={{ fontSize: 12, color: COLORS.textFaint, margin: "0 0 16px" }}>Average quality on nights with vs. without each factor, last 30 days</p>
            {monthKeys.map((k) => entries[k]).filter(Boolean).length < 3 ? (
              <p style={{ fontSize: 13, color: COLORS.textFaint, textAlign: "center", padding: "1rem 0" }}>
                Log a few more nights to see patterns emerge.
              </p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {FACTORS.map((f) => {
                  const stat = factorImpact[f.key];
                  if (stat.count === 0) return null;
                  const isBad = stat.diff != null && stat.diff < -0.3;
                  const isGood = stat.diff != null && stat.diff > 0.3;
                  return (
                    <div key={f.key} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <Icon d={f.icon} size={16} color={COLORS.textFaint} />
                      <span style={{ fontSize: 13, color: COLORS.text, flex: 1 }}>{f.label}</span>
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 500,
                          color: isBad ? COLORS.coral : isGood ? "#9FD9B8" : COLORS.textFaint,
                          background: isBad ? COLORS.coralSoft : isGood ? "rgba(159,217,184,0.16)" : "transparent",
                          padding: "3px 9px",
                          borderRadius: 8,
                        }}
                      >
                        {stat.diff != null
                          ? `${stat.diff > 0 ? "+" : ""}${stat.diff.toFixed(1)} quality`
                          : `${stat.count} night${stat.count === 1 ? "" : "s"}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      <p style={{ fontSize: 11, color: COLORS.textFaint, textAlign: "center", marginTop: 24, marginBottom: 0 }}>
        Your sleep data stays on this device — nothing is sent anywhere.
      </p>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<SleepDashboard />);

