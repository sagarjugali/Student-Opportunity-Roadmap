import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Map,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { AboutPlatformIllustration } from '../components/Illustrations';

const OFFERINGS = [
  {
    icon: Search,
    title: 'Discover Opportunities',
    description:
      'Explore scholarships, mentorships, entrance examinations, competitions, internships, and academic programs in one structured directory.',
  },
  {
    icon: CheckCircle2,
    title: 'Check Eligibility',
    description:
      'Compare your academic stage, percentage, stream, state, and income against transparent criteria with plain-language explanations.',
  },
  {
    icon: CalendarClock,
    title: 'Plan Ahead',
    description:
      'Identify future opportunities for upcoming classes or degrees early enough to prepare exams, documents, and scores.',
  },
  {
    icon: Map,
    title: 'Build Your Roadmap',
    description:
      'Follow milestone-by-milestone guidance tailored to your career goal—from Class 10 stream choices to college admissions and grants.',
  },
  {
    icon: ShieldCheck,
    title: 'Verified Information',
    description:
      'Every organization submission undergoes administrative review against provided source documentation before becoming visible to students.',
  },
];

export function AboutPage() {
  return (
    <div>
      {/* About Hero */}
      <section className="bg-white border-b border-[#DCE5F0]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-sm font-semibold text-[#1D4ED8]">
                Plan Your Opportunities. Build Your Future.
              </p>
              <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#0F2547] sm:text-4xl lg:text-5xl">
                About Student Opportunity Roadmap
              </h1>
              <p className="mt-5 text-base leading-relaxed text-slate-700">
                Student Opportunity Roadmap is a student-focused platform that brings scholarships,
                mentorships, entrance examinations, competitions and other educational opportunities
                together in one place.
              </p>
              <p className="mt-4 text-base leading-relaxed text-slate-600">
                Students often find opportunities across different websites and sources, making it
                difficult to understand what they are eligible for and what they should prepare for
                next. Our platform simplifies this process by providing relevant opportunities, clear
                eligibility information and future planning guidance.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  to="/opportunities"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors"
                >
                  Explore Opportunities
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/roadmap"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-5 py-3 text-sm font-semibold text-[#0F2547] hover:bg-[#F4F8FC] transition-colors"
                >
                  View Roadmap
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <AboutPlatformIllustration />
            </div>
          </div>
        </div>
      </section>

      {/* What We Offer */}
      <section className="py-16 sm:py-20 bg-[#F4F8FC]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F2547] sm:text-3xl">
              What We Offer
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Five practical capabilities designed around real student planning needs.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {OFFERINGS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#DCE5F0] bg-white p-6 transition-all duration-150 hover:border-[#93C5FD]"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 font-display text-lg font-bold text-[#0F2547]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Our Vision */}
      <section className="bg-white py-16 sm:py-20 border-t border-[#DCE5F0]">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F2547] sm:text-3xl">
            Our Vision
          </h2>
          <p className="mt-5 text-base leading-relaxed text-slate-700 sm:text-lg">
            We believe students should not have to search through multiple sources to understand
            their opportunities. Our goal is to make opportunity discovery simple, transparent and
            accessible.
          </p>
          <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
            Starting with students in Karnataka, we aim to gradually expand the platform to cover
            opportunities across India.
          </p>
          <div className="mt-8 inline-flex items-center rounded-xl border border-[#DBEAFE] bg-[#EFF6FF] px-6 py-3">
            <span className="font-display text-base font-bold tracking-wide text-[#0F2547]">
              Discover. Check. Plan. Achieve.
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
