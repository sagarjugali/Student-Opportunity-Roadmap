import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Compass,
  Flag,
  GraduationCap,
  ListChecks,
  Target,
} from 'lucide-react';
import { EligibilityBadge, MilestoneStatusBadge } from '../components/ui/Badges';
import { ErrorState, LoadingState } from '../components/ui/StateComponents';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  fetchPublishedOpportunities,
  fetchRoadmapStatuses,
  saveRoadmapStepStatus,
} from '../services/dataService';
import type { AcademicStage, CareerGoal, MilestoneStatus, Opportunity, RoadmapStep } from '../types';
import { evaluateEligibility } from '../utils/eligibilityEngine';
import { generateRoadmapBlueprint } from '../utils/roadmapGenerator';
import { formatDisplayDate } from '../utils/urlValidation';

const STAGES: AcademicStage[] = [
  'Class 10',
  'Class 11',
  'Class 12',
  'Undergraduate',
  'Postgraduate',
];

const GOALS: CareerGoal[] = [
  'Engineering',
  'Medicine',
  'Law',
  'Commerce',
  'Arts',
  'Science',
  'Government Services',
  'Other',
];

const NEXT_STATUS: Record<MilestoneStatus, MilestoneStatus> = {
  'Not Started': 'In Progress',
  'In Progress': 'Completed',
  Completed: 'Not Started',
};

export function RoadmapPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [selectedStage, setSelectedStage] = useState<AcademicStage>(
    (user?.academic_stage as AcademicStage) || 'Class 10'
  );
  const [selectedGoal, setSelectedGoal] = useState<CareerGoal>(
    (user?.career_goal as CareerGoal) || 'Engineering'
  );
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [savedStatuses, setSavedStatuses] = useState<Record<string, MilestoneStatus>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingKey, setUpdatingKey] = useState<string | null>(null);

  useEffect(() => {
    if (user?.academic_stage) {
      setSelectedStage(user.academic_stage as AcademicStage);
    }
    if (user?.career_goal) {
      setSelectedGoal(user.career_goal as CareerGoal);
    }
  }, [user?.academic_stage, user?.career_goal]);

  const loadRoadmapData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [opps, statuses] = await Promise.all([
        fetchPublishedOpportunities(),
        user ? fetchRoadmapStatuses(user.id) : Promise.resolve({}),
      ]);
      setOpportunities(opps);
      setSavedStatuses(statuses);
    } catch {
      setError('Unable to load roadmap opportunities. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadRoadmapData();
  }, [loadRoadmapData]);

  const blueprint = useMemo(
    () => generateRoadmapBlueprint(selectedStage, selectedGoal, savedStatuses),
    [selectedStage, selectedGoal, savedStatuses]
  );

  // Evaluate opportunities using active profile or selected preview stage
  const effectiveProfile = useMemo(() => {
    if (user && user.role === 'Student') {
      return {
        ...user,
        academic_stage: selectedStage,
        career_goal: selectedGoal,
      };
    }
    return {
      academic_stage: selectedStage,
      career_goal: selectedGoal,
      state: 'Karnataka',
      percentage: 80,
      family_income: 400000,
      stream:
        selectedGoal === 'Engineering' || selectedGoal === 'Medicine' || selectedGoal === 'Science'
          ? 'Science'
          : selectedGoal === 'Commerce'
            ? 'Commerce'
            : 'Arts',
      category: 'General',
      gender: 'All',
    };
  }, [user, selectedStage, selectedGoal]);

  const { currentOpportunities, futureOpportunities } = useMemo(() => {
    const current: Array<{ opp: Opportunity; status: ReturnType<typeof evaluateEligibility> }> = [];
    const future: Array<{ opp: Opportunity; status: ReturnType<typeof evaluateEligibility> }> = [];

    for (const opp of opportunities) {
      const result = evaluateEligibility(opp, effectiveProfile);
      if (result.status === 'Currently Eligible' || opp.academic_stage === selectedStage) {
        current.push({ opp, status: result });
      } else if (result.status === 'Potential Future Opportunity') {
        future.push({ opp, status: result });
      }
    }

    return {
      currentOpportunities: current.slice(0, 4),
      futureOpportunities: future.slice(0, 4),
    };
  }, [opportunities, effectiveProfile, selectedStage]);

  const completedCount = blueprint.steps.filter((s) => s.status === 'Completed').length;
  const progressPercent = Math.round((completedCount / blueprint.steps.length) * 100);

  const handleCycleStatus = async (step: RoadmapStep) => {
    const nextStatus = NEXT_STATUS[step.status];
    setSavedStatuses((prev) => ({ ...prev, [step.step_key]: nextStatus }));

    if (!user) {
      showToast(`Milestone marked "${nextStatus}" (sign in to save permanently).`, 'info');
      return;
    }

    setUpdatingKey(step.step_key);
    try {
      await saveRoadmapStepStatus(user.id, selectedStage, selectedGoal, step, nextStatus);
      showToast(`Milestone updated to "${nextStatus}".`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save milestone status.', 'error');
    } finally {
      setUpdatingKey(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header & Interactive Stage/Goal Selector */}
      <div className="rounded-2xl border border-[#DCE5F0] bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold text-[#1D4ED8]">Personalized Academic Planning</p>
            <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#0F2547]">
              {blueprint.headline}
            </h1>
            <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate-600">
              {blueprint.summary}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:min-w-[340px]">
            <div>
              <label htmlFor="roadmap-stage" className="block text-xs font-semibold text-slate-600">
                Current Stage
              </label>
              <select
                id="roadmap-stage"
                value={selectedStage}
                onChange={(e) => setSelectedStage(e.target.value as AcademicStage)}
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm font-medium text-[#0F2547]"
              >
                {STAGES.map((stage) => (
                  <option key={stage} value={stage}>
                    {stage}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="roadmap-goal" className="block text-xs font-semibold text-slate-600">
                Career Goal
              </label>
              <select
                id="roadmap-goal"
                value={selectedGoal}
                onChange={(e) => setSelectedGoal(e.target.value as CareerGoal)}
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm font-medium text-[#0F2547]"
              >
                {GOALS.map((goal) => (
                  <option key={goal} value={goal}>
                    {goal}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Visual Flow Indicator */}
        <div className="mt-7 grid gap-3 sm:grid-cols-3 border-t border-[#EDF2F8] pt-6">
          <div className="flex items-center gap-3 rounded-xl bg-[#F4F8FC] p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0F2547] text-white shrink-0">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Current Stage</p>
              <p className="font-display text-sm font-bold text-[#0F2547]">{selectedStage}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-[#F4F8FC] p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1D4ED8] text-white shrink-0">
              <Target className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Target Goal</p>
              <p className="font-display text-sm font-bold text-[#0F2547]">{selectedGoal}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-[#F4F8FC] p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-700 text-white shrink-0">
              <ListChecks className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-500">Milestone Progress</span>
                <span className="font-mono font-semibold text-[#0F2547] tabular-nums">
                  {completedCount}/{blueprint.steps.length} ({progressPercent}%)
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all duration-200"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Vertical Flow Arrow */}
      <div className="flex justify-center py-4" aria-hidden="true">
        <ArrowDown className="h-5 w-5 text-slate-400" />
      </div>

      {/* Section 1: Milestones */}
      <section aria-labelledby="milestones-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="milestones-heading" className="font-display text-2xl font-bold text-[#0F2547]">
              Milestones
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Click the status button on any milestone card to update your progress.
            </p>
          </div>
          {!user && (
            <Link to="/login" className="text-sm font-semibold text-[#1D4ED8] hover:underline">
              Sign in to save progress
            </Link>
          )}
        </div>

        <div className="mt-5 space-y-4">
          {blueprint.steps.map((step, index) => (
            <div
              key={step.step_key}
              className="rounded-2xl border border-[#DCE5F0] bg-white p-5 sm:p-6 transition-colors hover:border-[#93C5FD]"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-4">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] font-mono text-sm font-bold text-[#1D4ED8] shrink-0">
                    0{index + 1}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500">{step.stage_label}</p>
                    <h3 className="mt-0.5 font-display text-lg font-bold text-[#0F2547]">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {step.description}
                    </p>
                    <div className="mt-3 rounded-lg bg-[#F4F8FC] px-3.5 py-2.5 text-xs text-slate-700">
                      <span className="font-semibold text-[#0F2547]">Recommended Action: </span>
                      {step.recommended_action}
                    </div>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                  <MilestoneStatusBadge status={step.status} />
                  <button
                    type="button"
                    disabled={updatingKey === step.step_key}
                    onClick={() => handleCycleStatus(step)}
                    className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2547] hover:bg-[#F4F8FC] transition-colors whitespace-nowrap"
                  >
                    Mark as {NEXT_STATUS[step.status]}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="flex justify-center py-5" aria-hidden="true">
        <ArrowDown className="h-5 w-5 text-slate-400" />
      </div>

      {/* Section 2 & 3: Current & Future Opportunities */}
      {loading ? (
        <LoadingState message="Matching current and future opportunities..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadRoadmapData} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Current Opportunities */}
          <section className="rounded-2xl border border-[#DCE5F0] bg-white p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                <h2 className="font-display text-xl font-bold text-[#0F2547]">
                  Current Opportunities
                </h2>
              </div>
              <Link
                to="/opportunities"
                className="text-xs font-semibold text-[#1D4ED8] hover:underline"
              >
                View All
              </Link>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Opportunities matched to your current stage ({selectedStage}).
            </p>

            {currentOpportunities.length === 0 ? (
              <p className="mt-5 text-sm text-slate-600">
                No published opportunities currently match this stage. Explore all opportunities to
                adjust filters.
              </p>
            ) : (
              <ul className="mt-5 divide-y divide-[#EDF2F8]">
                {currentOpportunities.map(({ opp, status }) => (
                  <li key={opp.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <Link
                          to={`/opportunities/${opp.id}`}
                          className="font-display text-sm font-bold text-[#0F2547] hover:text-[#1D4ED8]"
                        >
                          {opp.title}
                        </Link>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {opp.type} · {opp.state} · Deadline {formatDisplayDate(opp.deadline)}
                        </p>
                      </div>
                      <EligibilityBadge status={status.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Future Opportunities */}
          <section className="rounded-2xl border border-[#DCE5F0] bg-white p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Compass className="h-5 w-5 text-[#1D4ED8]" aria-hidden="true" />
                <h2 className="font-display text-xl font-bold text-[#0F2547]">
                  Future Opportunities
                </h2>
              </div>
              <Link
                to="/opportunities"
                className="text-xs font-semibold text-[#1D4ED8] hover:underline"
              >
                Explore All
              </Link>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Upcoming stage opportunities you can prepare toward early.
            </p>

            {futureOpportunities.length === 0 ? (
              <p className="mt-5 text-sm text-slate-600">
                You are already at the highest listed academic stage. Review current postgraduate
                fellowships and research opportunities.
              </p>
            ) : (
              <ul className="mt-5 divide-y divide-[#EDF2F8]">
                {futureOpportunities.map(({ opp, status }) => (
                  <li key={opp.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <Link
                          to={`/opportunities/${opp.id}`}
                          className="font-display text-sm font-bold text-[#0F2547] hover:text-[#1D4ED8]"
                        >
                          {opp.title}
                        </Link>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Target: {opp.academic_stage} · {opp.type} ·{' '}
                          {opp.minimum_percentage ? `Min ${opp.minimum_percentage}%` : 'Open merit'}
                        </p>
                      </div>
                      <EligibilityBadge status={status.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      <div className="flex justify-center py-5" aria-hidden="true">
        <ArrowDown className="h-5 w-5 text-slate-400" />
      </div>

      {/* Section 4: Next Actions */}
      <section className="rounded-2xl bg-[#0F2547] p-6 sm:p-8 text-white">
        <div className="flex items-center gap-2.5">
          <Flag className="h-5 w-5 text-blue-300" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold">Next Actions</h2>
        </div>
        <ul className="mt-4 space-y-2.5 text-sm text-slate-200">
          {blueprint.nextActions.map((action) => (
            <li key={action} className="flex items-start gap-2.5">
              <ArrowRight className="h-4 w-4 text-blue-300 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{action}</span>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/profile"
            className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
          >
            Update Student Profile
          </Link>
          <Link
            to="/opportunities"
            className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
          >
            Browse Opportunities
          </Link>
        </div>
      </section>
    </div>
  );
}
