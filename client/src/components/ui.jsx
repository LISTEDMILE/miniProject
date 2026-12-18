import { useState } from 'react';

export function MatchBar({ percent }) {
  const color = percent >= 75 ? 'bg-good' : percent >= 40 ? 'bg-warn' : 'bg-rose';
  return (
    <div className="flex items-center gap-3" role="img" aria-label={`${percent}% skill match`}>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-raised">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${percent}%` }} />
      </div>
      <span className="w-12 text-right text-sm font-extrabold tabular-nums">{percent}%</span>
    </div>
  );
}

export function SkillChips({ matched = [], missing = [], plain = [] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {matched.map((s) => <span key={`m-${s}`} className="chip border-good/40 text-good">{s}</span>)}
      {missing.map((s) => <span key={`x-${s}`} className="chip border-rose/40 text-rose">{s} (missing)</span>)}
      {plain.map((s) => <span key={`p-${s}`} className="chip">{s}</span>)}
    </div>
  );
}

/** Type a skill, press Enter or comma to add it. */
export function SkillInput({ value, onChange, placeholder = 'Type a skill and press Enter' }) {
  const [text, setText] = useState('');
  const add = () => {
    const items = text.split(',').map((s) => s.trim()).filter(Boolean);
    const lower = new Set(value.map((v) => v.toLowerCase()));
    const next = [...value];
    for (const i of items) if (!lower.has(i.toLowerCase())) { next.push(i); lower.add(i.toLowerCase()); }
    onChange(next);
    setText('');
  };
  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-1.5">
        {value.map((s) => (
          <span key={s} className="chip gap-1.5">
            {s}
            <button type="button" aria-label={`Remove ${s}`} className="text-muted hover:text-rose" onClick={() => onChange(value.filter((v) => v !== s))}>×</button>
          </span>
        ))}
      </div>
      <input
        className="input"
        value={text}
        placeholder={placeholder}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); } }}
        onBlur={() => text.trim() && add()}
      />
    </div>
  );
}

export function Notice({ kind = 'error', children }) {
  if (!children) return null;
  const c = kind === 'error' ? 'border-rose/40 bg-rose/10 text-rose' : 'border-good/40 bg-good/10 text-good';
  return <p role="alert" className={`mb-4 rounded-lg border px-3 py-2 text-sm font-semibold ${c}`}>{children}</p>;
}

export function PageTitle({ title, sub, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>
        {sub && <p className="mt-1 max-w-2xl text-muted">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export const Empty = ({ children }) => (
  <div className="card py-10 text-center text-muted">{children}</div>
);

export const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export const STATUS_STYLE = {
  Applied: 'border-azure/40 text-azure',
  Shortlisted: 'border-warn/40 text-warn',
  Selected: 'border-good/40 text-good',
  Rejected: 'border-rose/40 text-rose',
};
export const StatusChip = ({ status }) => <span className={`chip ${STATUS_STYLE[status]}`}>{status}</span>;
