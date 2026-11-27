export function BrandLogo({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="44" height="44" rx="11" fill="#0F2547" />
      {/* Winding academic roadmap path */}
      <path
        d="M11 33C11 27.5 16.5 27.5 22 25.5C27.5 23.5 32 22 32 17"
        stroke="#60A5FA"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeDasharray="3.5 3"
      />
      <circle cx="11" cy="33" r="2.75" fill="#93C5FD" />
      <circle cx="22" cy="25.5" r="2.5" fill="#FFFFFF" />
      {/* Graduation cap crown */}
      <path
        d="M22 8.5L34.5 14L22 19.5L9.5 14L22 8.5Z"
        fill="#FFFFFF"
      />
      <path
        d="M15 16.8V21.2C15 22.8 18.1 24.1 22 24.1C25.9 24.1 29 22.8 29 21.2V16.8"
        stroke="#BFDBFE"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Cap tassel */}
      <path
        d="M32.5 15V21"
        stroke="#60A5FA"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="32.5" cy="22" r="1.6" fill="#60A5FA" />
    </svg>
  );
}
