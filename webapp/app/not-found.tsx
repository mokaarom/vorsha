import Link from 'next/link';
import Image from 'next/image';

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center px-6 text-center text-white font-sans">
      {/* Top-left Vorsha wordmark */}
      <Link href="/" className="fixed top-6 left-6 sm:top-8 sm:left-10 z-20 flex items-center" aria-label="Vorsha Home">
        <Image
          src="/assets/logo/workdmark-color.svg"
          alt="Vorsha"
          width={140}
          height={38}
          className="h-8 w-auto brightness-0 invert"
          priority
        />
      </Link>

      <h1 className="text-5xl font-bold tracking-tight text-white">404</h1>
      <p className="mt-3 text-sm text-white/80">
        This page could not be found.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-full bg-white px-5 py-2 text-xs font-semibold text-black hover:bg-neutral-200 transition-colors"
      >
        Go home
      </Link>

      {/* Bottom-right Noor logo */}
      <div className="fixed bottom-6 right-6 sm:bottom-8 sm:right-10 z-20 flex items-center">
        <Image
          src="/assets/logo/noor-logo.svg"
          alt="Noor"
          width={100}
          height={32}
          className="h-7 w-auto opacity-85 brightness-0 invert"
          priority
        />
      </div>
    </div>
  );
}
