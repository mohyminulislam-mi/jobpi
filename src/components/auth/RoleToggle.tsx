'use client';

import { SegmentedControl } from '@/components/ui';

export type SignupRole = 'student' | 'employer';

/** Job Seeker | Employer (design 19). */
export function RoleToggle({ value, onChange }: { value: SignupRole; onChange: (role: SignupRole) => void }) {
  return (
    <SegmentedControl<SignupRole>
      aria-label="Account type"
      className="flex w-full !bg-chip p-[5px] [&>button]:py-[10px] [&>button]:text-[15px] [&>button]:font-semibold"
      options={[
        { value: 'student', label: 'Job Seeker' },
        { value: 'employer', label: 'Employer' },
      ]}
      value={value}
      onChange={onChange}
    />
  );
}

/** Form-level error / note under the fields. */
export function FormMessage({ tone, children }: { tone: 'error' | 'info'; children: React.ReactNode }) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={
        tone === 'error'
          ? 'rounded-xl bg-red-50 px-4 py-3 text-sm text-danger'
          : 'rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-700'
      }
    >
      {children}
    </p>
  );
}
