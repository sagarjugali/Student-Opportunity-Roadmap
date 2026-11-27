import type { AcademicStage, CareerGoal, RoadmapStep } from '../types';

export interface RoadmapBlueprint {
  stage: AcademicStage;
  goal: CareerGoal;
  headline: string;
  summary: string;
  steps: RoadmapStep[];
  nextActions: string[];
}

const GOAL_SPECIFIC_TRACKS: Record<CareerGoal, { exam: string; collegeFocus: string; skillAction: string }> = {
  Engineering: {
    exam: 'KCET, COMEDK, and JEE Main',
    collegeFocus: 'B.E. / B.Tech admission in recognized engineering colleges',
    skillAction: 'Practice NCERT Mathematics & Physics fundamentals and build a small coding or hardware project.',
  },
  Medicine: {
    exam: 'NEET-UG',
    collegeFocus: 'MBBS / BDS / Allied Health Sciences admission',
    skillAction: 'Master NCERT Biology & Chemistry diagrams and maintain a weekly mock-test schedule.',
  },
  Law: {
    exam: 'CLAT and AILET',
    collegeFocus: '5-year integrated BA LLB / BBA LLB programs',
    skillAction: 'Read daily editorial summaries and practice legal reasoning and reading comprehension passages.',
  },
  Commerce: {
    exam: 'CA Foundation, CUET, and IPMAT',
    collegeFocus: 'B.Com (Hons), BBA, Economics, or Chartered Accountancy pathways',
    skillAction: 'Strengthen accountancy, business math, and financial literacy fundamentals.',
  },
  Arts: {
    exam: 'CUET and university humanities entrances',
    collegeFocus: 'BA in Public Policy, Psychology, Journalism, Design, or Social Sciences',
    skillAction: 'Build a writing or research portfolio and participate in debate or essay competitions.',
  },
  Science: {
    exam: 'IAT (IISER), NEST, and CUET',
    collegeFocus: 'B.Sc / BS-MS pure science and research institutes',
    skillAction: 'Participate in science olympiads and explore laboratory or summer research programs.',
  },
  'Government Services': {
    exam: 'UPSC CSE, KPSC KAS, and SSC/Banking exams',
    collegeFocus: 'Strong undergraduate foundation plus structured civil services preparation',
    skillAction: 'Build daily current affairs notes covering Karnataka and national governance topics.',
  },
  Other: {
    exam: 'Relevant domain aptitude or entrance assessments',
    collegeFocus: 'Accredited undergraduate or diploma programs aligned to your field',
    skillAction: 'Interview two mentors in your preferred field and document key admission criteria.',
  },
};

export function generateRoadmapBlueprint(
  stage: AcademicStage,
  goal: CareerGoal,
  savedStatuses: Record<string, RoadmapStep['status']> = {}
): RoadmapBlueprint {
  const track = GOAL_SPECIFIC_TRACKS[goal] || GOAL_SPECIFIC_TRACKS.Other;

  const baseSteps: Omit<RoadmapStep, 'status'>[] = [
    {
      id: 'step-stage-foundation',
      step_key: `${stage}-${goal}-foundation`,
      stage_label: 'Stage 1 · Academic Foundation',
      title:
        stage === 'Class 10'
          ? 'Build Strong Class 10 Board Scores & Choose Your Stream'
          : stage === 'Class 11' || stage === 'Class 12'
            ? `Strengthen ${stage} Core Subjects & Board Percentage`
            : `Maintain Strong ${stage} CGPA & Core Portfolio`,
      description:
        stage === 'Class 10'
          ? `Your Class 10 results unlock stream choices and pre-university scholarships aligned with ${goal}.`
          : `Most merit scholarships and entrance eligibility rules require consistent academic scores (often 70%–85%+).`,
      recommended_action:
        stage === 'Class 10'
          ? 'Target 80%+ in Class 10 boards and confirm which Class 11–12 stream aligns with your career goal.'
          : 'Audit your latest marks against minimum percentage requirements on saved opportunities.',
      sort_order: 1,
    },
    {
      id: 'step-stream-prep',
      step_key: `${stage}-${goal}-prep`,
      stage_label: 'Stage 2 · Focused Preparation',
      title: `Prepare for ${track.exam}`,
      description: `Build structured readiness for key examinations and diagnostic assessments on the path to ${goal}.`,
      recommended_action: track.skillAction,
      sort_order: 2,
    },
    {
      id: 'step-competitions-mentorship',
      step_key: `${stage}-${goal}-mentorship`,
      stage_label: 'Stage 3 · Mentorship & Competitions',
      title: 'Join Mentorship Programs, Competitions, or Internships',
      description: 'Gain practical exposure, advisor guidance, and recognized credentials alongside classroom study.',
      recommended_action: 'Shortlist at least 2 active mentorships, olympiads, or educational programs from Opportunities.',
      sort_order: 3,
    },
    {
      id: 'step-target-admission',
      step_key: `${stage}-${goal}-admission`,
      stage_label: 'Stage 4 · Target Rank & Admission',
      title: `Achieve Target Score for ${track.collegeFocus}`,
      description: 'Track registration windows, cutoff trends, counseling rounds, and required documents well in advance.',
      recommended_action: 'Create a document checklist (marks cards, domicile/income certificates if applicable, ID proofs).',
      sort_order: 4,
    },
    {
      id: 'step-scholarships',
      step_key: `${stage}-${goal}-scholarships`,
      stage_label: 'Stage 5 · Scholarship & Financial Planning',
      title: 'Apply for Eligible State & National Scholarships',
      description: 'Combine Karnataka state scholarships and India-wide merit/need-based grants to lower education costs.',
      recommended_action: 'Bookmark both Currently Eligible and Potential Future Opportunities and track deadlines monthly.',
      sort_order: 5,
    },
  ];

  const steps: RoadmapStep[] = baseSteps.map((step, index) => {
    const defaultStatus: RoadmapStep['status'] =
      index === 0 ? 'In Progress' : 'Not Started';
    return {
      ...step,
      status: savedStatuses[step.step_key] || defaultStatus,
    };
  });

  const nextActions = [
    `Keep your Student Profile updated (percentage, stream, and income) so eligibility badges stay accurate.`,
    `Review Currently Eligible opportunities for ${stage} before upcoming application deadlines.`,
    `Save at least 2 Potential Future Opportunities to stay ahead of next-stage requirements for ${goal}.`,
  ];

  return {
    stage,
    goal,
    headline: `${stage} to ${goal} Roadmap`,
    summary: `A structured academic pathway tailored for a ${stage} student working toward ${goal}, linking milestones to real-time current and future opportunities.`,
    steps,
    nextActions,
  };
}
