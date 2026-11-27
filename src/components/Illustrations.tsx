export function HeroRoadmapIllustration() {
  return (
    <div className="relative w-full rounded-2xl border border-[#DCE5F0] bg-white p-5 sm:p-6 shadow-sm">
      <svg
        viewBox="0 0 540 410"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto"
        role="img"
        aria-label="Illustration of a student academic roadmap connecting Class 10, entrance preparation, scholarships, and mentorship milestones"
      >
        {/* Soft blueprint grid background */}
        <rect width="540" height="410" rx="16" fill="#F4F8FC" />
        <g stroke="#E2EBF5" strokeWidth="1">
          <line x1="0" y1="70" x2="540" y2="70" />
          <line x1="0" y1="140" x2="540" y2="140" />
          <line x1="0" y1="210" x2="540" y2="210" />
          <line x1="0" y1="280" x2="540" y2="280" />
          <line x1="0" y1="350" x2="540" y2="350" />
          <line x1="90" y1="0" x2="90" y2="410" />
          <line x1="180" y1="0" x2="180" y2="410" />
          <line x1="270" y1="0" x2="270" y2="410" />
          <line x1="360" y1="0" x2="360" y2="410" />
          <line x1="450" y1="0" x2="450" y2="410" />
        </g>

        {/* Winding roadmap path */}
        <path
          d="M72 340 C135 340, 145 268, 224 256 C300 245, 305 178, 376 160 C432 146, 456 104, 468 68"
          stroke="#CBD5E1"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M72 340 C135 340, 145 268, 224 256 C300 245, 305 178, 376 160 C432 146, 456 104, 468 68"
          stroke="#1D4ED8"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray="8 7"
        />

        {/* Node 1: Profile & Stage */}
        <g transform="translate(30, 294)">
          <rect width="176" height="82" rx="12" fill="#FFFFFF" stroke="#DCE5F0" strokeWidth="1.5" />
          <circle cx="24" cy="26" r="10" fill="#DBEAFE" />
          <path d="M20 26L23 29L29 23" stroke="#1D4ED8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <text x="44" y="24" fill="#64748B" fontSize="10" fontWeight="600" fontFamily="DM Sans, sans-serif">
            STEP 01
          </text>
          <text x="44" y="40" fill="#0F2547" fontSize="13" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Academic Profile
          </text>
          <text x="16" y="64" fill="#475569" fontSize="11" fontFamily="DM Sans, sans-serif">
            Class 11 · Science · 86%
          </text>
        </g>

        {/* Node 2: Eligibility Engine */}
        <g transform="translate(182, 196)">
          <rect width="194" height="86" rx="12" fill="#FFFFFF" stroke="#DCE5F0" strokeWidth="1.5" />
          <circle cx="24" cy="28" r="10" fill="#DCFCE7" />
          <path d="M20 28L23 31L29 25" stroke="#15803D" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <text x="44" y="25" fill="#15803D" fontSize="10" fontWeight="700" fontFamily="DM Sans, sans-serif">
            CURRENTLY ELIGIBLE
          </text>
          <text x="44" y="42" fill="#0F2547" fontSize="13" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            PUC Merit Scholarship
          </text>
          <text x="16" y="66" fill="#475569" fontSize="11" fontFamily="DM Sans, sans-serif">
            Meets 75% cutoff &amp; state criteria
          </text>
        </g>

        {/* Node 3: Future Planning */}
        <g transform="translate(310, 94)">
          <rect width="202" height="86" rx="12" fill="#0F2547" />
          <circle cx="24" cy="28" r="10" fill="#1E40AF" />
          <path d="M24 23V33M19 28H29" stroke="#BFDBFE" strokeWidth="2" strokeLinecap="round" />
          <text x="44" y="25" fill="#93C5FD" fontSize="10" fontWeight="600" fontFamily="DM Sans, sans-serif">
            FUTURE MILESTONE
          </text>
          <text x="44" y="42" fill="#FFFFFF" fontSize="13" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Entrance &amp; UG Grants
          </text>
          <text x="16" y="66" fill="#CBD5E1" fontSize="11" fontFamily="DM Sans, sans-serif">
            KCET / JEE · National Programs
          </text>
        </g>

        {/* Graduation cap summit icon */}
        <g transform="translate(442, 22)">
          <circle cx="26" cy="26" r="24" fill="#1D4ED8" />
          <path d="M26 14L40 20.5L26 27L12 20.5L26 14Z" fill="#FFFFFF" />
          <path
            d="M18.5 23.5V29C18.5 30.8 21.8 32.5 26 32.5C30.2 32.5 33.5 30.8 33.5 29V23.5"
            stroke="#BFDBFE"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path d="M38 22V30" stroke="#93C5FD" strokeWidth="2" strokeLinecap="round" />
        </g>

        {/* Bottom-right summary card */}
        <g transform="translate(324, 314)">
          <rect width="188" height="66" rx="12" fill="#FFFFFF" stroke="#DCE5F0" strokeWidth="1.5" />
          <text x="16" y="26" fill="#64748B" fontSize="10" fontWeight="600" fontFamily="DM Sans, sans-serif">
            TRANSPARENT RULES
          </text>
          <text x="16" y="46" fill="#0F2547" fontSize="12.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Clear Why · Zero Guesswork
          </text>
        </g>
      </svg>
    </div>
  );
}

export function AboutPlatformIllustration() {
  return (
    <div className="relative w-full rounded-2xl border border-[#DCE5F0] bg-white p-5 sm:p-6 shadow-sm">
      <svg
        viewBox="0 0 540 420"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto"
        role="img"
        aria-label="Illustration of a student with a laptop and books exploring a roadmap of scholarships, mentorships, and competitions"
      >
        <rect width="540" height="420" rx="16" fill="#F4F8FC" />

        {/* Subtle circular academic backdrop */}
        <circle cx="270" cy="215" r="158" fill="#E8F1FC" />
        <circle cx="270" cy="215" r="118" fill="#F4F8FC" stroke="#CFE0F5" strokeWidth="1.5" strokeDasharray="5 5" />

        {/* Roadmap connecting line to opportunity cards */}
        <path
          d="M138 118 C186 150, 210 176, 240 202"
          stroke="#1D4ED8"
          strokeWidth="2.5"
          strokeDasharray="5 4"
        />
        <path
          d="M402 108 C356 144, 326 174, 298 202"
          stroke="#1D4ED8"
          strokeWidth="2.5"
          strokeDasharray="5 4"
        />
        <path
          d="M412 288 C365 276, 336 266, 312 254"
          stroke="#1D4ED8"
          strokeWidth="2.5"
          strokeDasharray="5 4"
        />

        {/* Opportunity Card 1: Scholarship */}
        <g transform="translate(26, 36)">
          <rect width="174" height="72" rx="12" fill="#FFFFFF" stroke="#DCE5F0" strokeWidth="1.5" />
          <rect x="14" y="18" width="36" height="36" rx="9" fill="#DBEAFE" />
          <path d="M32 27L42 32L32 37L22 32L32 27Z" fill="#1D4ED8" />
          <path d="M26 34.5V39C26 40.2 28.7 41.2 32 41.2C35.3 41.2 38 40.2 38 39V34.5" stroke="#1E40AF" strokeWidth="1.8" />
          <text x="60" y="33" fill="#0F2547" fontSize="13" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Scholarships
          </text>
          <text x="60" y="50" fill="#475569" fontSize="11" fontFamily="DM Sans, sans-serif">
            State &amp; national aid
          </text>
        </g>

        {/* Opportunity Card 2: Mentorship */}
        <g transform="translate(336, 34)">
          <rect width="178" height="72" rx="12" fill="#FFFFFF" stroke="#DCE5F0" strokeWidth="1.5" />
          <rect x="14" y="18" width="36" height="36" rx="9" fill="#E0F2FE" />
          <circle cx="28" cy="31" r="4.5" fill="#0284C7" />
          <circle cx="37" cy="33" r="3.5" fill="#1D4ED8" />
          <path d="M21 43C21 39.5 24 37.5 28 37.5C32 37.5 35 39.5 35 43" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" />
          <text x="60" y="33" fill="#0F2547" fontSize="13" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Mentorship
          </text>
          <text x="60" y="50" fill="#475569" fontSize="11" fontFamily="DM Sans, sans-serif">
            Guided career advice
          </text>
        </g>

        {/* Opportunity Card 3: Competitions & Exams */}
        <g transform="translate(342, 248)">
          <rect width="174" height="72" rx="12" fill="#0F2547" />
          <rect x="14" y="18" width="36" height="36" rx="9" fill="#1E3A8A" />
          <path d="M26 26H38V34C38 37.3 35.3 40 32 40C28.7 40 26 37.3 26 34V26Z" stroke="#93C5FD" strokeWidth="2" />
          <path d="M32 40V44M28 44H36" stroke="#93C5FD" strokeWidth="2" strokeLinecap="round" />
          <text x="60" y="33" fill="#FFFFFF" fontSize="13" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Competitions
          </text>
          <text x="60" y="50" fill="#CBD5E1" fontSize="11" fontFamily="DM Sans, sans-serif">
            Olympiads &amp; exams
          </text>
        </g>

        {/* Central Student with Laptop & Books at Desk */}
        <g transform="translate(115, 162)">
          {/* Desk surface */}
          <rect x="0" y="168" width="236" height="14" rx="7" fill="#0F2547" />
          <rect x="26" y="182" width="10" height="44" rx="4" fill="#173461" />
          <rect x="200" y="182" width="10" height="44" rx="4" fill="#173461" />

          {/* Stacked Books on left of desk */}
          <rect x="14" y="148" width="56" height="20" rx="4" fill="#1D4ED8" />
          <line x1="22" y1="158" x2="62" y2="158" stroke="#93C5FD" strokeWidth="2" strokeLinecap="round" />
          <rect x="20" y="130" width="48" height="18" rx="4" fill="#0F2547" />
          <line x1="28" y1="139" x2="60" y2="139" stroke="#60A5FA" strokeWidth="2" strokeLinecap="round" />
          <rect x="26" y="114" width="40" height="16" rx="4" fill="#3B82F6" />

          {/* Student figure */}
          <circle cx="132" cy="48" r="24" fill="#173461" />
          <circle cx="132" cy="52" r="21" fill="#FDE6D2" />
          {/* Hair arc */}
          <path d="M111 49C112 34 122 27 134 27C146 27 153 35 153 47C147 41 138 39 128 39C120 39 115 43 111 49Z" fill="#0F2547" />
          {/* Torso */}
          <path d="M90 132C90 98 106 82 132 82C158 82 174 98 174 132V168H90V132Z" fill="#1D4ED8" />
          {/* Collar */}
          <path d="M120 82L132 98L144 82" fill="#FFFFFF" />

          {/* Open Laptop */}
          <rect x="86" y="116" width="96" height="52" rx="7" fill="#0F2547" stroke="#93C5FD" strokeWidth="2" />
          {/* Laptop screen roadmap mini UI */}
          <rect x="94" y="124" width="80" height="36" rx="4" fill="#EFF6FF" />
          <path d="M104 150 C116 150, 120 136, 134 136 C146 136, 150 144, 162 132" stroke="#1D4ED8" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="104" cy="150" r="3" fill="#15803D" />
          <circle cx="134" cy="136" r="3" fill="#1D4ED8" />
          <circle cx="162" cy="132" r="3" fill="#0F2547" />
        </g>

        {/* Bottom-left Roadmap Ribbon */}
        <g transform="translate(26, 336)">
          <rect width="194" height="54" rx="12" fill="#FFFFFF" stroke="#DCE5F0" strokeWidth="1.5" />
          <text x="16" y="24" fill="#1D4ED8" fontSize="10" fontWeight="700" fontFamily="DM Sans, sans-serif">
            KARNATAKA TO ALL INDIA
          </text>
          <text x="16" y="41" fill="#0F2547" fontSize="12.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            Discover · Check · Plan
          </text>
        </g>
      </svg>
    </div>
  );
}
