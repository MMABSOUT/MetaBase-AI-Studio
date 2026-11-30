export function MetabaseLogo({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="2.6" fill="#509EE3" />
      <circle cx="16" cy="8" r="2.6" fill="#509EE3" opacity="0.45" />
      <circle cx="24" cy="8" r="2.6" fill="#509EE3" />
      <circle cx="8" cy="16" r="2.6" fill="#509EE3" />
      <circle cx="16" cy="16" r="2.6" fill="#509EE3" />
      <circle cx="24" cy="16" r="2.6" fill="#509EE3" />
      <circle cx="8" cy="24" r="2.6" fill="#509EE3" />
      <circle cx="16" cy="24" r="2.6" fill="#509EE3" opacity="0.45" />
      <circle cx="24" cy="24" r="2.6" fill="#509EE3" />
    </svg>
  );
}
