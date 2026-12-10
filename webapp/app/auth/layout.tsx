import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Auth — Vorsha Citizen Assistant',
  description: 'Sign in or create your Vorsha citizen assistant account.',
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  // Renders over the root BackgroundGrainient WebGL backdrop
  return <div className="relative z-10 w-full min-h-[100dvh]">{children}</div>;
}
