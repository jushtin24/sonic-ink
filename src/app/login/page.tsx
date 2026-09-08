import { signIn, signUp } from '@/src/app/actions/auth'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>
}) {
  const params = await searchParams

  return (
    <div style={{ maxWidth: 400, margin: '4rem auto' }}>
      <h1>Sign in to Sonic Ink</h1>

      {params.error && <p style={{ color: 'red' }}>{params.error}</p>}
      {params.message && <p style={{ color: 'green' }}>{params.message}</p>}

      <form>
        <input name="email" type="email" placeholder="Email" required />
        <input name="password" type="password" placeholder="Password" required />
        <button formAction={signIn}>Sign In</button>
        <button formAction={signUp}>Sign Up</button>
      </form>
    </div>
  )
}