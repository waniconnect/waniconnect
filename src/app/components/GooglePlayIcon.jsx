/** Official-style Google Play triangle mark (multicolor). */
export function GooglePlayIcon({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path fill="#EA4335" d="M3.6 2.2 13.2 12 3.6 21.8c-.4-.2-.6-.6-.6-1V3.2c0-.4.2-.8.6-1z" />
      <path fill="#FBBC04" d="M16.5 8.7 13.2 12l3.3 3.3 3.7-2.1c.9-.5.9-1.9 0-2.4l-3.7-2.1z" />
      <path fill="#4285F4" d="M3.6 21.8 13.2 12l3.3 3.3-11.4 6.5c-.6.3-1.3-.1-1.5-.7z" />
      <path fill="#34A853" d="M3.6 2.2c.2-.6.9-1 1.5-.7L16.5 8.7 13.2 12 3.6 2.2z" />
    </svg>
  );
}
