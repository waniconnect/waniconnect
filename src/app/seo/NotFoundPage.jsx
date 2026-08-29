import { Link } from 'react-router';
import { SITE_NAME } from '../../config/seo';

const brandMaroon = '#6B1428';
const brandCream = '#F7F3EE';
const fontDisplay = "'Fraunces', Georgia, serif";

/** Real 404 for unknown public URLs — avoids soft-404 SPA shells. */
export function NotFoundPage() {
  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center px-4 text-center" style={{ backgroundColor: brandCream }}>
      <h1 className="text-3xl font-bold mb-3" style={{ fontFamily: fontDisplay, color: brandMaroon }}>
        Page not found
      </h1>
      <p className="text-[#5C4033] mb-6 max-w-md">
        This page does not exist on {SITE_NAME}. Explore Wani matrimony resources or return to the home page.
      </p>
      <div className="flex flex-wrap gap-3 justify-center">
        <Link to="/welcome" className="rounded-full px-5 py-2.5 font-semibold text-white" style={{ backgroundColor: brandMaroon }}>
          Go to Wani Connect home
        </Link>
        <Link to="/wani-matrimony" className="rounded-full px-5 py-2.5 font-semibold border border-[#6B1428] text-[#6B1428]">
          Wani matrimony
        </Link>
      </div>
    </div>
  );
}
