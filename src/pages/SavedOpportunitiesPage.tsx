import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { OpportunityCard } from '../components/OpportunityCard';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/StateComponents';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  fetchPublishedOpportunities,
  fetchSavedOpportunityIds,
  toggleSavedOpportunity,
} from '../services/dataService';
import type { Opportunity } from '../types';
import { evaluateEligibility } from '../utils/eligibilityEngine';

export function SavedOpportunitiesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [savedOpps, setSavedOpps] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const loadSaved = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [allOpps, savedIds] = await Promise.all([
        fetchPublishedOpportunities(),
        fetchSavedOpportunityIds(user.id),
      ]);
      setSavedOpps(allOpps.filter((opp) => savedIds.includes(opp.id)));
    } catch {
      setError('Unable to load saved opportunities. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadSaved();
  }, [loadSaved]);

  const handleUnsave = async (opportunityId: string) => {
    if (!user) return;
    setRemovingId(opportunityId);
    try {
      await toggleSavedOpportunity(user.id, opportunityId, true);
      setSavedOpps((prev) => prev.filter((opp) => opp.id !== opportunityId));
      showToast('Removed from saved opportunities.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to remove saved item.', 'error');
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <p className="text-sm font-semibold text-[#1D4ED8]">Student Bookmarks</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-[#0F2547]">
          Saved Opportunities
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Keep track of scholarships, mentorships, and programs you plan to apply for.
        </p>
      </div>

      <div className="mt-8">
        {loading ? (
          <LoadingState message="Loading your saved opportunities..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadSaved} />
        ) : savedOpps.length === 0 ? (
          <EmptyState
            title="No saved opportunities yet"
            description="Bookmark opportunities while browsing to compare deadlines and prepare documents."
            actionLabel="Explore Opportunities"
            onAction={() => navigate('/opportunities')}
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {savedOpps.map((opp) => (
              <OpportunityCard
                key={opp.id}
                opportunity={opp}
                eligibility={evaluateEligibility(opp, user)}
                isSaved={true}
                onToggleSave={handleUnsave}
                saving={removingId === opp.id}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
