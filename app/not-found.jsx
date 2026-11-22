import Link from 'next/link';
import Logo from '@/components/Logo';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      <div className="px-6 py-5">
        <Link href="/" className="hover:opacity-90 transition inline-block">
          <Logo size="sm" />
        </Link>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 pb-16">
        <div className="text-center max-w-md">
          <p className="text-blue-500 text-sm font-semibold tracking-widest mb-4">404</p>
          <h1 className="text-4xl font-bold text-white mb-4">Page not found</h1>
          <p className="text-gray-400 mb-8">
            The page you're looking for doesn't exist or has been moved.
          </p>
          <div className="flex items-center justify-center gap-3">
            <Link
              href="/dashboard"
              className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-lg font-semibold transition"
            >
              Go to Dashboard
            </Link>
            <Link
              href="/"
              className="bg-gray-900 hover:bg-gray-800 border border-gray-800 text-white px-6 py-3 rounded-lg font-semibold transition"
            >
              Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}