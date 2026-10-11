import { LoginPage } from '@/src/components/features/login/login-page'

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>
}) {
  const params = await searchParams

  return <LoginPage error={params.error} message={params.message} />
}