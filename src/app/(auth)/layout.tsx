/** Login / Register / Forgot password: full-screen split layout, no Navbar or Footer (design 19). */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <main className="flex min-h-screen flex-1 flex-col">{children}</main>;
}
