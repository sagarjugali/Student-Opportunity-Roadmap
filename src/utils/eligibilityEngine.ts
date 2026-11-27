import type {
  AcademicStage,
  EligibilityResult,
  EligibilityRuleCheck,
  Opportunity,
  UserProfile,
} from '../types';

const STAGE_RANK: Record<AcademicStage, number> = {
  'Class 10': 1,
  'Class 11': 2,
  'Class 12': 3,
  Undergraduate: 4,
  Postgraduate: 5,
};

function isOpenToAll(requirement: string | null | undefined): boolean {
  if (!requirement) return true;
  const val = requirement.trim().toLowerCase();
  return val === '' || val === 'all' || val === 'any' || val === 'none' || val === 'not applicable';
}

function listIncludesValue(requirement: string, studentValue: string): boolean {
  const allowed = requirement
    .split(/[,/|]/)
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  const target = studentValue.trim().toLowerCase();
  return allowed.some((item) => item === target || target.includes(item) || item.includes(target));
}

/**
 * Deterministic rule-based eligibility engine (no AI/ML).
 * Never assumes missing student profile fields and always returns explicit reasons.
 */
export function evaluateEligibility(
  opportunity: Opportunity,
  profile: Partial<UserProfile> | null | undefined
): EligibilityResult {
  const reasons: EligibilityRuleCheck[] = [];
  const missingFields: string[] = [];

  if (!profile) {
    return {
      status: 'More Information Needed',
      summary: 'Sign in and complete your student profile to evaluate eligibility against this opportunity.',
      reasons: [
        {
          label: 'Student Profile',
          passed: 'missing',
          explanation: 'Your academic stage, percentage, and background details are needed to check eligibility.',
        },
      ],
      missingFields: ['Academic Stage', 'Percentage', 'State'],
    };
  }

  let hasHardDisqualifier = false;
  let isFutureStage = false;

  // 1. Academic Stage check
  if (!profile.academic_stage) {
    missingFields.push('Academic Stage');
    reasons.push({
      label: 'Academic Stage',
      passed: 'missing',
      explanation: `This opportunity targets ${opportunity.academic_stage}. Add your current academic stage in your profile.`,
    });
  } else {
    const studentRank = STAGE_RANK[profile.academic_stage];
    const targetRank = STAGE_RANK[opportunity.academic_stage];

    if (studentRank === targetRank) {
      reasons.push({
        label: 'Academic Stage',
        passed: true,
        explanation: `Your current academic stage (${profile.academic_stage}) matches the target stage.`,
      });
    } else if (studentRank < targetRank) {
      isFutureStage = true;
      reasons.push({
        label: 'Academic Stage',
        passed: 'future',
        explanation: `This opportunity requires ${opportunity.academic_stage}. You are currently in ${profile.academic_stage} and can plan toward this opportunity after reaching the required academic stage.`,
      });
    } else {
      hasHardDisqualifier = true;
      reasons.push({
        label: 'Academic Stage',
        passed: false,
        explanation: `This opportunity is intended for ${opportunity.academic_stage} students, whereas your profile lists ${profile.academic_stage}.`,
      });
    }
  }

  // 2. State / Location check
  const oppState = opportunity.state?.trim() || 'India-wide';
  if (oppState.toLowerCase() !== 'india-wide' && oppState.toLowerCase() !== 'all india') {
    if (!profile.state?.trim()) {
      missingFields.push('State');
      reasons.push({
        label: 'Location / State',
        passed: 'missing',
        explanation: `This opportunity applies to ${oppState}. Add your state in your profile to verify location eligibility.`,
      });
    } else if (oppState.toLowerCase() === 'other indian states') {
      if (profile.state.trim().toLowerCase() === 'karnataka') {
        hasHardDisqualifier = true;
        reasons.push({
          label: 'Location / State',
          passed: false,
          explanation: `This regional opportunity is listed for students outside Karnataka (your profile state is Karnataka).`,
        });
      } else {
        reasons.push({
          label: 'Location / State',
          passed: true,
          explanation: `Your state (${profile.state}) qualifies under regional state criteria.`,
        });
      }
    } else if (profile.state.trim().toLowerCase() === oppState.toLowerCase()) {
      reasons.push({
        label: 'Location / State',
        passed: true,
        explanation: `Your state (${profile.state}) matches the ${oppState} residency requirement.`,
      });
    } else {
      hasHardDisqualifier = true;
      reasons.push({
        label: 'Location / State',
        passed: false,
        explanation: `This opportunity is restricted to students in ${oppState}, while your profile lists ${profile.state}.`,
      });
    }
  } else {
    reasons.push({
      label: 'Location / State',
      passed: true,
      explanation: 'Open to eligible students across India.',
    });
  }

  // 3. Minimum Percentage check
  if (opportunity.minimum_percentage !== null && opportunity.minimum_percentage !== undefined) {
    if (profile.percentage === null || profile.percentage === undefined || Number.isNaN(profile.percentage)) {
      missingFields.push('Academic Percentage');
      reasons.push({
        label: 'Academic Percentage',
        passed: 'missing',
        explanation: `Requires a minimum of ${opportunity.minimum_percentage}%. Add your percentage in your profile to check this requirement.`,
      });
    } else if (profile.percentage >= opportunity.minimum_percentage) {
      reasons.push({
        label: 'Academic Percentage',
        passed: true,
        explanation: `Your percentage (${profile.percentage}%) meets the required minimum of ${opportunity.minimum_percentage}%.`,
      });
    } else if (isFutureStage) {
      reasons.push({
        label: 'Academic Percentage',
        passed: 'future',
        explanation: `This future opportunity requires ${opportunity.minimum_percentage}%. Your current average is ${profile.percentage}%, so aim to reach ${opportunity.minimum_percentage}%+ by ${opportunity.academic_stage}.`,
      });
    } else {
      hasHardDisqualifier = true;
      reasons.push({
        label: 'Academic Percentage',
        passed: false,
        explanation: `Requires at least ${opportunity.minimum_percentage}%, while your profile currently lists ${profile.percentage}%.`,
      });
    }
  }

  // 4. Family Income Limit check
  if (opportunity.income_limit !== null && opportunity.income_limit !== undefined) {
    const formattedLimit = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(opportunity.income_limit);

    if (profile.family_income === null || profile.family_income === undefined || Number.isNaN(profile.family_income)) {
      missingFields.push('Annual Family Income');
      reasons.push({
        label: 'Family Income',
        passed: 'missing',
        explanation: `Requires annual family income up to ${formattedLimit}. Add family income in your profile to check this rule.`,
      });
    } else if (profile.family_income <= opportunity.income_limit) {
      reasons.push({
        label: 'Family Income',
        passed: true,
        explanation: `Your annual family income is within the maximum limit of ${formattedLimit}.`,
      });
    } else {
      hasHardDisqualifier = true;
      reasons.push({
        label: 'Family Income',
        passed: false,
        explanation: `Annual family income exceeds the specified limit of ${formattedLimit}.`,
      });
    }
  }

  // 5. Stream Requirement check
  if (!isOpenToAll(opportunity.stream_requirement)) {
    if (!profile.stream?.trim()) {
      if (isFutureStage) {
        reasons.push({
          label: 'Academic Stream',
          passed: 'future',
          explanation: `Requires the ${opportunity.stream_requirement} stream. Keep this in mind when selecting your future stream.`,
        });
      } else {
        missingFields.push('Academic Stream');
        reasons.push({
          label: 'Academic Stream',
          passed: 'missing',
          explanation: `Requires stream: ${opportunity.stream_requirement}. Add your stream in your profile.`,
        });
      }
    } else if (listIncludesValue(opportunity.stream_requirement, profile.stream)) {
      reasons.push({
        label: 'Academic Stream',
        passed: true,
        explanation: `Your stream (${profile.stream}) matches the required ${opportunity.stream_requirement} stream.`,
      });
    } else if (isFutureStage && profile.academic_stage === 'Class 10') {
      reasons.push({
        label: 'Academic Stream',
        passed: 'future',
        explanation: `Requires ${opportunity.stream_requirement} in higher classes. You can choose this stream after Class 10.`,
      });
    } else {
      hasHardDisqualifier = true;
      reasons.push({
        label: 'Academic Stream',
        passed: false,
        explanation: `Requires ${opportunity.stream_requirement}, while your profile lists ${profile.stream}.`,
      });
    }
  }

  // 6. Category Requirement check
  if (!isOpenToAll(opportunity.category_requirement)) {
    if (!profile.category?.trim()) {
      missingFields.push('Category');
      reasons.push({
        label: 'Category',
        passed: 'missing',
        explanation: `Restricted to ${opportunity.category_requirement}. Add your category in your profile to verify.`,
      });
    } else if (listIncludesValue(opportunity.category_requirement, profile.category)) {
      reasons.push({
        label: 'Category',
        passed: true,
        explanation: `Your category (${profile.category}) meets the ${opportunity.category_requirement} criterion.`,
      });
    } else {
      hasHardDisqualifier = true;
      reasons.push({
        label: 'Category',
        passed: false,
        explanation: `This opportunity is designated for ${opportunity.category_requirement} categories.`,
      });
    }
  }

  // 7. Gender Requirement check
  if (!isOpenToAll(opportunity.gender_requirement)) {
    if (!profile.gender?.trim()) {
      missingFields.push('Gender');
      reasons.push({
        label: 'Gender',
        passed: 'missing',
        explanation: `Specified for ${opportunity.gender_requirement} applicants. Add gender in your profile to check.`,
      });
    } else if (listIncludesValue(opportunity.gender_requirement, profile.gender)) {
      reasons.push({
        label: 'Gender',
        passed: true,
        explanation: `Matches the ${opportunity.gender_requirement} eligibility criterion.`,
      });
    } else {
      hasHardDisqualifier = true;
      reasons.push({
        label: 'Gender',
        passed: false,
        explanation: `This opportunity is specifically for ${opportunity.gender_requirement} students.`,
      });
    }
  }

  // Final deterministic classification (order of priority: hard disqualifier -> future stage -> missing info -> currently eligible)
  if (hasHardDisqualifier) {
    return {
      status: 'Currently Not Eligible',
      summary: 'One or more listed criteria do not match your current profile. Review the breakdown below and always confirm via the official source.',
      reasons,
      missingFields,
    };
  }

  if (isFutureStage) {
    return {
      status: 'Potential Future Opportunity',
      summary: `This opportunity is for ${opportunity.academic_stage} students. You can prepare toward its criteria as you advance.`,
      reasons,
      missingFields,
    };
  }

  if (missingFields.length > 0) {
    return {
      status: 'More Information Needed',
      summary: `Add ${missingFields.join(', ')} to your profile to complete this eligibility check.`,
      reasons,
      missingFields,
    };
  }

  return {
    status: 'Currently Eligible',
    summary: 'Based on your profile details, you appear to meet the listed criteria. Always verify final eligibility on the official source.',
    reasons,
    missingFields: [],
  };
}
