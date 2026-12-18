import { MatchBar, SkillChips, fmtDate } from './ui';

/** One listing. When `matchPercent` is present (students) it shows the match and the skill gap. */
export default function JobCard({ job, onApply, applying }) {
  const hasMatch = typeof job.matchPercent === 'number';
  return (
    <article className="card flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold">{job.title}</h3>
          <p className="text-sm text-muted">
            {job.company?.name} · {job.location} · {job.type}
            {job.stipend > 0 && ` · ₹${job.stipend.toLocaleString('en-IN')}/month`}
          </p>
        </div>
        <span className="chip">Apply by {fmtDate(job.deadline)}</span>
      </div>

      {job.description && <p className="text-sm text-muted">{job.description}</p>}

      {hasMatch ? (
        <>
          <MatchBar percent={job.matchPercent} />
          <SkillChips matched={job.matched} missing={job.missing} />
          {job.missing?.length > 0 && (
            <p className="text-sm text-muted">Learn next: <strong className="text-white">{job.missing.join(', ')}</strong></p>
          )}
        </>
      ) : (
        <SkillChips plain={job.requiredSkills} />
      )}

      {onApply && (
        <div className="mt-1">
          {job.applied ? (
            <span className="chip border-good/40 text-good">Applied</span>
          ) : (
            <button className="btn-primary" disabled={applying} onClick={() => onApply(job)}>
              {applying ? 'Applying…' : 'Apply now'}
            </button>
          )}
        </div>
      )}
    </article>
  );
}
