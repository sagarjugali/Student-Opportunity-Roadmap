import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { OpportunityCard } from '../components/OpportunityCard';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/StateComponents';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  fetchPublishedOpportunities,
  fetchSavedOpportunityIds,
  toggleSavedOpportunity,
} from '../services/dataService';
import type {
  AcademicStage,
  EligibilityStatus,
  LocationScope,
  Opportunity,
  OpportunityFilterState,
  OpportunityType,
} from '../types';
import { evaluateEligibility } from '../utils/eligibilityEngine';
import { normalizeLocationScope } from '../utils/urlValidation';

const OPPORTUNITY_TYPES: Array<OpportunityType | 'All'> = [
  'All',
  'Scholarship',
  'Mentorship',
  'Examination',
  'Competition',
  'Educational Program',
  'Internship',
  'Other',
];

const ACADEMIC_STAGES: Array<AcademicStage | 'All'> = [
  'All',
  'Class 10',
  'Class 11',
  'Class 12',
  'Undergraduate',
  'Postgraduate',
];

const LOCATIONS: Array<LocationScope | 'All'> = [
  'All',
  'Karnataka',
  'Other Indian States',
  'India-wide',
];

const ELIGIBILITY_OPTIONS: Array<EligibilityStatus | 'All'> = [
  'All',
  'Currently Eligible',
  'Potential Future Opportunity',
  'Currently Not Eligible',
  'More Information Needed',
];

const DEFAULT_FILTERS: OpportunityFilterState = {
  search: '',
  type: 'All',
  academicStage: 'All',
  location: 'All',
  eligibility: 'All',
  sortBy: 'deadline',
};

const ELIGIBILITY_PRIORITY: Record<EligibilityStatus, number> = {
  'Currently Eligible': 1,
  'Potential Future Opportunity': 2,
  'More Information Needed': 3,
  'Currently Not Eligible': 4,
};

export function OpportunitiesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [filters, setFilters] = useState<OpportunityFilterState>(DEFAULT_FILTERS);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [opps, saved] = await Promise.all([
        fetchPublishedOpportunities(),
        user ? fetchSavedOpportunityIds(user.id) : Promise.resolve([]),
      ]);
      setOpportunities(opps);
      setSavedIds(saved);
    } catch {
      setError('Unable to load opportunities. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const evaluatedList = useMemo(() => {
    return opportunities.map((opp) => ({
      opportunity: opp,
      eligibility: evaluateEligibility(opp, user?.role === 'Student' ? user : null),
    }));
  }, [opportunities, user]);

  const filteredAndSorted = useMemo(() => {
    const query = filters.search.trim().toLowerCase();

    const matched = evaluatedList.filter(({ opportunity, eligibility }) => {
      if (query) {
        const haystack =
          `${opportunity.title} ${opportunity.provider} ${opportunity.description} ${opportunity.type} ${opportunity.state} ${opportunity.district}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      if (filters.type !== 'All' && opportunity.type !== filters.type) return false;
      if (filters.academicStage !== 'All' && opportunity.academic_stage !== filters.academicStage) {
        return false;
      }
      if (filters.location !== 'All') {
        const scope = normalizeLocationScope(opportunity.state);
        if (scope !== filters.location) return false;
      }
      if (filters.eligibility !== 'All' && eligibility.status !== filters.eligibility) {
        return false;
      }
      return true;
    });

    return matched.sort((a, b) => {
      if (filters.sortBy === 'deadline') {
        return (
          new Date(a.opportunity.deadline).getTime() -
          new Date(b.opportunity.deadline).getTime()
        );
      }
      if (filters.sortBy === 'recent') {
        return (
          new Date(b.opportunity.created_at).getTime() -
          new Date(a.opportunity.created_at).getTime()
        );
      }
      // Relevance: prioritize Currently Eligible -> Potential Future -> More Info -> Not Eligible, then soonest deadline
      const diff =
        ELIGIBILITY_PRIORITY[a.eligibility.status] -
        ELIGIBILITY_PRIORITY[b.eligibility.status];
      if (diff !== 0) return diff;
      return (
        new Date(a.opportunity.deadline).getTime() - new Date(b.opportunity.deadline).getTime()
      );
    });
  }, [evaluatedList, filters]);

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.type !== 'All' ||
    filters.academicStage !== 'All' ||
    filters.location !== 'All' ||
    filters.eligibility !== 'All';

  const handleToggleSave = async (opportunityId: string) => {
    if (!user) {
      showToast('Sign in as a student to save opportunities.', 'info');
      navigate('/login', { state: { from: '/opportunities' } });
      return;
    }

    const currentlySaved = savedIds.includes(opportunityId);
    setSavingId(opportunityId);
    try {
      const nextSaved = await toggleSavedOpportunity(user.id, opportunityId, currentlySaved);
      setSavedIds((prev) =>
        nextSaved
          ? Array.from(new Set([...prev, opportunityId]))
          : prev.filter((id) => id !== opportunityId)
      );
      showToast(
        nextSaved ? 'Opportunity saved to your list.' : 'Removed from saved opportunities.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update saved list.', 'error');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#1D4ED8]">Reviewed Opportunity Directory</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#0F2547]">
            Explore Student Opportunities
          </h1>
          <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate-600">
            Browse approved scholarships, mentorships, examinations, competitions, internships, and
            educational programs with clear rule-based eligibility guidance.
          </p>
        </div>

        {!user && (
          <Link
            to="/login"
            className="inline-flex items-center justify-center rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-2.5 text-sm font-semibold text-[#1D4ED8] hover:bg-[#DBEAFE] transition-colors whitespace-nowrap self-start md:self-auto"
          >
            Sign in to check personal eligibility
          </Link>
        )}
      </div>

      {/* Search & Filter Panel */}
      <section
        aria-label="Search and filter opportunities"
        className="mt-8 rounded-2xl border border-[#DCE5F0] bg-white p-5 sm:p-6"
      >
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <label htmlFor="opp-search" className="block text-xs font-semibold text-slate-600">
              Search
            </label>
            <div className="relative mt-1.5">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="opp-search"
                type="search"
                value={filters.search}
                onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                placeholder="Search title, provider, state, or keyword..."
                className="w-full rounded-lg border border-[#CBD5E1] bg-white py-2.5 pl-10 pr-4 text-sm text-[#0F2547] placeholder:text-slate-400 focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          <div className="sm:grid sm:grid-cols-2 lg:col-span-7 lg:grid-cols-5 gap-3 space-y-3 sm:space-y-0">
            <div>
              <label htmlFor="filter-type" className="block text-xs font-semibold text-slate-600">
                Type
              </label>
              <select
                id="filter-type"
                value={filters.type}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    type: e.target.value as OpportunityFilterState['type'],
                  }))
                }
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2.5 text-sm text-[#0F2547]"
              >
                {OPPORTUNITY_TYPES.map((option) => (
                  <option key={option} value={option}>
                    {option === 'All' ? 'All Types' : option}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-stage" className="block text-xs font-semibold text-slate-600">
                Academic Stage
              </label>
              <select
                id="filter-stage"
                value={filters.academicStage}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    academicStage: e.target.value as OpportunityFilterState['academicStage'],
                  }))
                }
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2.5 text-sm text-[#0F2547]"
              >
                {ACADEMIC_STAGES.map((option) => (
                  <option key={option} value={option}>
                    {option === 'All' ? 'All Stages' : option}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-loc" className="block text-xs font-semibold text-slate-600">
                Location
              </label>
              <select
                id="filter-loc"
                value={filters.location}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    location: e.target.value as OpportunityFilterState['location'],
                  }))
                }
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2.5 text-sm text-[#0F2547]"
              >
                {LOCATIONS.map((option) => (
                  <option key={option} value={option}>
                    {option === 'All' ? 'All Locations' : option}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-elig" className="block text-xs font-semibold text-slate-600">
                Eligibility
              </label>
              <select
                id="filter-elig"
                value={filters.eligibility}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    eligibility: e.target.value as OpportunityFilterState['eligibility'],
                  }))
                }
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2.5 text-sm text-[#0F2547]"
              >
                {ELIGIBILITY_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option === 'All' ? 'All Statuses' : option}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-sort" className="block text-xs font-semibold text-slate-600">
                Sort By
              </label>
              <select
                id="filter-sort"
                value={filters.sortBy}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    sortBy: e.target.value as OpportunityFilterState['sortBy'],
                  }))
                }
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2.5 text-sm text-[#0F2547]"
              >
                <option value="deadline">Deadline (Soonest)</option>
                <option value="recent">Recently Added</option>
                <option value="relevance">Relevance</option>
              </select>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EDF2F8] pt-4 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span className="tabular-nums">
              Showing <strong className="text-[#0F2547]">{filteredAndSorted.length}</strong> of{' '}
              <strong className="text-[#0F2547]">{opportunities.length}</strong> approved
              opportunities
            </span>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => setFilters(DEFAULT_FILTERS)}
              className="inline-flex items-center gap-1.5 font-semibold text-[#1D4ED8] hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Clear Filters
            </button>
          )}
        </div>
      </section>

      {/* Results Area */}
      <div className="mt-8">
        {loading ? (
          <LoadingState message="Loading approved opportunities..." />
        ) : error ? (
          <ErrorState
            title="Unable to load opportunities"
            message={error}
            onRetry={loadData}
          />
        ) : filteredAndSorted.length === 0 ? (
          <EmptyState
            title="No opportunities found"
            description="No approved opportunities match your current search or filter criteria."
            actionLabel="Clear Filters"
            onAction={() => setFilters(DEFAULT_FILTERS)}
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredAndSorted.map(({ opportunity, eligibility }) => (
              <OpportunityCard
                key={opportunity.id}
                opportunity={opportunity}
                eligibility={eligibility}
                isSaved={savedIds.includes(opportunity.id)}
                onToggleSave={handleToggleSave}
                saving={savingId === opportunity.id}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
