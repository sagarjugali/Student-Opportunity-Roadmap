import { Link } from 'react-router-dom';
import { ArrowRight, Bookmark, Calendar } from 'lucide-react';
import type { EligibilityResult, Opportunity } from '../types';
import { formatDisplayDate } from '../utils/urlValidation';
import { EligibilityBadge } from './ui/Badges';

interface OpportunityCardProps {
  opportunity: Opportunity;
  eligibility: EligibilityResult;
  isSaved: boolean;
  onToggleSave: (opportunityId: string) => void;
  saving?: boolean;
}

export function OpportunityCard({
  opportunity,
  eligibility,
  isSaved,
  onToggleSave,
  saving = false,
}: OpportunityCardProps) {
  const locationText = opportunity.district
    ? `${opportunity.district}, ${opportunity.state}`
    : opportunity.state;

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-[#DCE5F0] bg-white p-6 transition-all duration-150 hover:border-[#93C5FD] hover:shadow-sm">
      <div>
        {/* Clean unboxed metadata row */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-1.5 font-medium">
            <span className="text-[#1D4ED8] font-semibold">{opportunity.type}</span>
            <span aria-hidden="true">·</span>
            <span>{opportunity.academic_stage}</span>
            <span aria-hidden="true">·</span>
            <span>{locationText}</span>
          </div>
          {opportunity.is_demo && (
            <span className="text-[11px] font-medium text-slate-500">Demo Opportunity</span>
          )}
        </div>

        {/* Title & Provider */}
        <h3 className="mt-3 text-lg font-bold leading-snug text-[#0F2547]">
          <Link
            to={`/opportunities/${opportunity.id}`}
            className="hover:text-[#1D4ED8] transition-colors"
          >
            {opportunity.title}
          </Link>
        </h3>
        <p className="mt-1 text-sm font-medium text-slate-600">{opportunity.provider}</p>

        {/* Short description */}
        <p className="mt-3 text-sm leading-relaxed text-slate-600 line-clamp-3">
          {opportunity.description}
        </p>

        {/* Eligibility & Deadline */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EDF2F8] pt-4">
          <EligibilityBadge status={eligibility.status} />
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 tabular-nums">
            <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>Deadline: {formatDisplayDate(opportunity.deadline)}</span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-5 flex items-center justify-between gap-3 pt-1">
        <Link
          to={`/opportunities/${opportunity.id}`}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#0F2547] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#173461] transition-colors whitespace-nowrap"
        >
          View Details
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <button
          type="button"
          disabled={saving}
          onClick={() => onToggleSave(opportunity.id)}
          aria-pressed={isSaved}
          aria-label={isSaved ? 'Remove from saved opportunities' : 'Save opportunity'}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
            isSaved
              ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#DBEAFE]'
              : 'border-[#DCE5F0] bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
          }`}
        >
          <Bookmark
            className={`h-4 w-4 ${isSaved ? 'fill-[#1D4ED8] text-[#1D4ED8]' : ''}`}
            aria-hidden="true"
          />
          {isSaved ? 'Saved' : 'Save'}
        </button>
      </div>
    </article>
  );
}
