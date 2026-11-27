import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Compass,
  Map,
  Search,
  UserPlus,
} from 'lucide-react';
import { HeroRoadmapIllustration } from '../components/Illustrations';

const FEATURES = [
  {
    number: '01',
    icon: Search,
    title: 'Discover Opportunities',
    description:
      'Find scholarships, examinations, mentorships, competitions, internships, and educational programs organized in one place.',
  },
  {
    number: '02',
    icon: CheckCircle2,
    title: 'Check Eligibility',
    description:
      'Understand whether you currently meet opportunity requirements with transparent rule-based explanations.',
  },
  {
    number: '03',
    icon: CalendarClock,
    title: 'Plan Ahead',
    description:
      'Explore future opportunities across upcoming academic stages and see exactly what marks or streams to target.',
  },
  {
    number: '04',
    icon: Map,
    title: 'Build Your Roadmap',
    description:
      'Follow clear, trackable milestones tailored to your current stage and long-term academic goals.',
  },
];

const HOW_IT_WORKS = [
  {
    step: 'Step 1',
    icon: UserPlus,
    title: 'Create Your Profile',
    description:
      'Enter your academic stage, stream, percentage, state, and career goal once in your private profile.',
  },
  {
    step: 'Step 2',
    icon: Search,
    title: 'Discover Opportunities',
    description:
      'Search and filter approved scholarships, mentorships, entrance exams, and programs across Karnataka and India.',
  },
  {
    step: 'Step 3',
    icon: CheckCircle2,
    title: 'Check Eligibility',
    description:
      'See clear status indicators showing why you qualify now, need more details, or can prepare for the future.',
  },
  {
    step: 'Step 4',
    icon: Compass,
    title: 'Plan Your Future',
    description:
      'Track milestones on your personal roadmap and save upcoming opportunities so you never miss a deadline.',
  },
];

export function HomePage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="bg-white border-b border-[#DCE5F0]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-sm font-semibold text-[#1D4ED8]">
                Karnataka &amp; India-Wide Student Planning Platform
              </p>
              <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-[#0F2547] sm:text-5xl lg:leading-[1.12]">
                Plan Your Opportunities.
                <br />
                Build Your Future.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Discover scholarships, mentorships, examinations and educational opportunities
                based on your academic journey.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/opportunities"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
                >
                  Explore Opportunities
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/roadmap"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-6 py-3.5 text-sm font-semibold text-[#0F2547] hover:bg-[#F4F8FC] transition-colors whitespace-nowrap"
                >
                  Build Your Roadmap
                </Link>
              </div>

              <div className="mt-10 grid grid-cols-3 gap-4 border-t border-[#E2EBF5] pt-6 max-w-lg">
                <div>
                  <p className="font-mono text-xl font-bold text-[#0F2547] tabular-nums">5 Stages</p>
                  <p className="mt-0.5 text-xs text-slate-500">Class 10 to PG</p>
                </div>
                <div>
                  <p className="font-mono text-xl font-bold text-[#0F2547] tabular-nums">100%</p>
                  <p className="mt-0.5 text-xs text-slate-500">Rule-based clarity</p>
                </div>
                <div>
                  <p className="font-mono text-xl font-bold text-[#0F2547] tabular-nums">Reviewed</p>
                  <p className="mt-0.5 text-xs text-slate-500">Source-checked entries</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroRoadmapIllustration />
            </div>
          </div>
        </div>
      </section>

      {/* Why Student Opportunity Roadmap? */}
      <section className="py-16 sm:py-20 bg-[#F4F8FC]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F2547] sm:text-3xl">
              Why Student Opportunity Roadmap?
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Built to bring structure, clarity, and honest eligibility guidance to every step of a
              student&apos;s academic journey.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-[#DCE5F0] bg-white p-6 transition-all duration-150 hover:border-[#93C5FD]"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="font-mono text-xs font-semibold text-slate-400">
                      {feature.number}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-lg font-bold text-[#0F2547]">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-white py-16 sm:py-20 border-y border-[#DCE5F0]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F2547] sm:text-3xl">
              How It Works
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Go from scattered web searches to a clear, actionable academic plan in four structured
              steps.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-2xl border border-[#DCE5F0] bg-[#F4F8FC] p-6"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0F2547] text-white shrink-0">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-semibold text-[#1D4ED8]">{item.step}</span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-[#0F2547]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="py-16 sm:py-20 bg-[#F4F8FC]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-[#0F2547] px-6 py-12 sm:px-12 sm:py-16 text-center">
            <h2 className="mx-auto max-w-2xl font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Your next opportunity could be closer than you think.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm sm:text-base text-slate-300">
              Browse reviewed opportunities, check your rule-based eligibility in seconds, and start
              mapping your next academic milestone.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link
                to="/opportunities"
                className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
              >
                Explore Opportunities
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-6 py-3.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
              >
                Create Free Account
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
