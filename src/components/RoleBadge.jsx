const ICONS = { good: '✦', bad: '✕', neutral: '◈' };
const LABELS = { good: 'Good', bad: 'Bad', neutral: 'Neutral' };

export default function RoleBadge({ alignment }) {
  return (
    <span className={`role-badge ${alignment}`}>
      {ICONS[alignment]} {LABELS[alignment]}
    </span>
  );
}
