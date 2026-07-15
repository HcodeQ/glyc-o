// L'authentification est gérée par Supabase Auth (cookies + middleware).
// Ce provider est conservé comme simple passthrough.
export default function AuthSessionProvider({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
