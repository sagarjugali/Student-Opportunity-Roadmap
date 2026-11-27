import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  isOpen,
  onClose,
  title,
  children,
  maxWidthClass = 'max-w-2xl',
}: ModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#09172E]/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidthClass} max-h-[88vh] overflow-y-auto rounded-2xl border border-[#DCE5F0] bg-white shadow-xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[#E2EBF5] bg-white px-6 py-4">
          <h2 id="modal-title" className="text-lg font-bold text-[#0F2547]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#0F2547] transition-colors"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function SupabaseSetupModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Connect Your Supabase PostgreSQL Database">
      <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
        <p>
          Student Opportunity Roadmap is pre-wired for Supabase Authentication and PostgreSQL with
          Row Level Security. Right now, no Supabase credentials are detected in environment
          variables, so the app is running in Local Preview Mode using 12 clearly marked Demo
          Opportunities.
        </p>

        <ol className="list-decimal pl-5 space-y-2.5">
          <li>
            Create a free project at <strong className="text-[#0F2547]">supabase.com</strong>.
          </li>
          <li>
            Open <strong className="text-[#0F2547]">SQL Editor</strong> in your Supabase dashboard
            and run the SQL in <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">supabase/schema.sql</code> to create all 8 tables, triggers, and Row Level Security policies.
          </li>
          <li>
            Optionally run <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">supabase/seed.sql</code> to insert the 12 Demo Opportunities.
          </li>
          <li>
            In Project Settings → API, copy your Project URL and Public Anon Key into environment
            variables:
            <div className="mt-2 rounded-lg border border-[#DCE5F0] bg-[#F4F8FC] p-3 font-mono text-xs text-[#0F2547]">
              <div>VITE_SUPABASE_URL=&quot;https://your-project-id.supabase.co&quot;</div>
              <div>VITE_SUPABASE_ANON_KEY=&quot;your-public-anon-key&quot;</div>
            </div>
          </li>
          <li>
            To promote your first Admin account securely on the server, run in Supabase SQL Editor:
            <div className="mt-2 rounded-lg border border-[#DCE5F0] bg-[#F4F8FC] p-3 font-mono text-xs text-[#0F2547]">
              UPDATE public.profiles SET role = &apos;Admin&apos; WHERE email = &apos;your-email@example.com&apos;;
            </div>
          </li>
        </ol>

        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#0F2547] px-4 py-2 text-sm font-medium text-white hover:bg-[#173461] transition-colors"
          >
            Got It
          </button>
        </div>
      </div>
    </Modal>
  );
}
