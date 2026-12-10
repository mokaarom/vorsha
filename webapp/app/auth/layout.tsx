import type { Metadata } from 'next';
import AuthShaderBackground from '@/components/auth/AuthShaderBackground';

export const metadata: Metadata = {
  title: 'Auth — Vorsha Citizen Assistant',
  description: 'Sign in or create your Vorsha citizen assistant account.',
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative w-full min-h-[100dvh]">
      <AuthShaderBackground />
      <div className="relative z-10 w-full min-h-[100dvh]">{children}</div>
    </div>
  );
}
