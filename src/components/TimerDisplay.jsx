import { formatTime } from '../hooks/useTimer.js';

export default function TimerDisplay({ remaining, total, warningAt = 30, criticalAt = 10 }) {
  const pct = total > 0 ? (remaining / total) * 100 : 0;
  const isCritical = remaining <= criticalAt && remaining > 0;
  const isWarning = remaining <= warningAt && !isCritical;
  const cls = isCritical ? 'critical' : isWarning ? 'warning' : '';

  return (
    <div className="timer-display">
      <div className={`timer-number ${cls}`}>{formatTime(remaining)}</div>
      <div className="timer-bar-wrap">
        <div className={`timer-bar ${cls}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
