import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';
import { Modal } from './ui/Modal';

export function Footer() {
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);

  return (
    <footer className="border-t border-[#DCE5F0] bg-[#0F2547] text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link to="/" className="inline-flex items-center gap-3">
              <BrandLogo className="h-9 w-9 shrink-0" />
              <span className="font-display text-lg font-bold text-white">
                Student Opportunity Roadmap
              </span>
            </Link>
            <p className="mt-3 text-sm font-medium text-blue-200">
              Plan Your Opportunities. Build Your Future.
            </p>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-300">
              Discover opportunities, understand your eligibility, and build a clear path toward
              your academic goals.
            </p>
          </div>

          <div className="md:col-span-4">
            <h2 className="text-sm font-semibold text-white">Navigation</h2>
            <ul className="mt-4 grid grid-cols-2 gap-y-2.5 gap-x-4 text-sm text-slate-300">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/opportunities" className="hover:text-white transition-colors">
                  Opportunities
                </Link>
              </li>
              <li>
                <Link to="/roadmap" className="hover:text-white transition-colors">
                  Roadmap
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  About
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h2 className="text-sm font-semibold text-white">Legal &amp; Guidance</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
              <li>
                <button
                  type="button"
                  onClick={() => setLegalModal('privacy')}
                  className="hover:text-white transition-colors text-left"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalModal('terms')}
                  className="hover:text-white transition-colors text-left"
                >
                  Terms of Use
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>© 2026 Student Opportunity Roadmap</p>
          <p>
            Eligibility results are rule-based guidance. Always verify requirements on official
            sources before applying.
          </p>
        </div>
      </div>

      <Modal
        isOpen={legalModal === 'privacy'}
        onClose={() => setLegalModal(null)}
        title="Privacy Policy"
      >
        <div className="space-y-4 text-sm leading-relaxed text-slate-700">
          <p>
            Student Opportunity Roadmap collects only the academic and demographic profile details
            you voluntarily provide (such as academic stage, stream, percentage, state, and career
            goal) to evaluate rule-based opportunity eligibility and personalize your roadmap.
          </p>
          <p>
            Authentication is handled through Supabase Auth. Account passwords are never stored in
            plain text or inside application profile tables. Row Level Security restricts profile
            access strictly to the account owner and authorized administrators.
          </p>
          <p>
            You can update your profile details at any time from the Profile page. Demo opportunities
            displayed during local preview are illustrative sample records.
          </p>
        </div>
      </Modal>

      <Modal
        isOpen={legalModal === 'terms'}
        onClose={() => setLegalModal(null)}
        title="Terms of Use"
      >
        <div className="space-y-4 text-sm leading-relaxed text-slate-700">
          <p>
            Eligibility statuses displayed by Student Opportunity Roadmap are generated using
            transparent rule-based comparisons for educational planning and guidance only. They do
            not guarantee admission, selection, or financial award.
          </p>
          <p>
            Administrative approval of a listed opportunity means the listing was reviewed against
            the provided source documentation and does not imply government endorsement. Always
            verify deadlines, documents, and rules on the official provider source before applying.
          </p>
          <p>
            Organizations submitting opportunities must provide accurate, up-to-date information and
            valid official source links.
          </p>
        </div>
      </Modal>
    </footer>
  );
}
