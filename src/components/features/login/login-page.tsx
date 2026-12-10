'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { cn } from 'cn'
import { signIn, signUp } from '@/src/app/actions/auth'
import { Button } from '@/src/components/ui/button'
import { Input } from '@/src/components/ui/input'
import { Label } from '@/src/components/ui/label'
import { Spinner } from '@/src/components/ui/spinner'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card'

type AuthTab = 'signin' | 'signup'

interface LoginPageProps {
  initialTab?: AuthTab
  error?: string
  message?: string
}

export function LoginPage({
  initialTab = 'signin',
  error,
  message,
}: LoginPageProps) {
  const [activeTab, setActiveTab] = useState<AuthTab>(initialTab)
  const [pendingAction, setPendingAction] = useState<'signIn' | 'signUp' | null>(null)
  const [isPending, startTransition] = useTransition()

  const showFeedback = activeTab === initialTab

  const handleAction = (
    action: (formData: FormData) => Promise<void>,
    type: 'signIn' | 'signUp'
  ) => {
    return (formData: FormData) => {
      setPendingAction(type)
      startTransition(async () => {
        try {
          await action(formData)
          setPendingAction(null)
        } catch (err: unknown) {
          if (
            err &&
            typeof err === 'object' &&
            'digest' in err &&
            typeof (err as { digest: unknown }).digest === 'string' &&
            ((err as { digest: string }).digest.startsWith('NEXT_REDIRECT') ||
              (err as { digest: string }).digest.startsWith('NEXT_ROUTER_PREFETCH'))
          ) {
            throw err
          }
          setPendingAction(null)
        }
      })
    }
  }

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted/40 p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Link
          href="/login"
          className="flex items-center justify-center self-center transition-opacity hover:opacity-90"
        >
          <Image
            src="/sonicInk-logo/main-logo.png"
            alt="Sonic Ink"
            width={240}
            height={96}
            className="h-14 w-auto object-contain"
            preload
          />
        </Link>

        <div className="flex w-full flex-col gap-4">
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="flex w-full items-center border-b border-border"
          >
            <Button
              type="button"
              role="tab"
              id="tab-signin"
              aria-selected={activeTab === 'signin'}
              aria-controls="panel-signin"
              variant="ghost"
              disabled={isPending}
              onClick={() => setActiveTab('signin')}
              className={cn(
                'h-10 flex-1 rounded-b-none border-0 border-b-2 -mb-px text-sm transition-colors',
                activeTab === 'signin'
                  ? 'border-b-primary font-semibold text-foreground'
                  : 'border-b-transparent font-medium text-muted-foreground hover:text-foreground'
              )}
            >
              Sign In
            </Button>
            <Button
              type="button"
              role="tab"
              id="tab-signup"
              aria-selected={activeTab === 'signup'}
              aria-controls="panel-signup"
              variant="ghost"
              disabled={isPending}
              onClick={() => setActiveTab('signup')}
              className={cn(
                'h-10 flex-1 rounded-b-none border-0 border-b-2 -mb-px text-sm transition-colors',
                activeTab === 'signup'
                  ? 'border-b-primary font-semibold text-foreground'
                  : 'border-b-transparent font-medium text-muted-foreground hover:text-foreground'
              )}
            >
              Sign Up
            </Button>
          </div>

          {activeTab === 'signin' ? (
            <div role="tabpanel" id="panel-signin" aria-labelledby="tab-signin">
              <Card className="w-full shadow-sm">
                <CardHeader className="text-center">
                  <CardTitle className="text-xl font-semibold tracking-tight">
                    Welcome back
                  </CardTitle>
                  <CardDescription>Sign in to your account</CardDescription>
                </CardHeader>
                <CardContent>
                  <form action={handleAction(signIn, 'signIn')} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="signin-email">Email</Label>
                      <Input
                        id="signin-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="Enter your email here"
                        required
                        disabled={isPending}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signin-password">Password</Label>
                      <Input
                        id="signin-password"
                        name="password"
                        type="password"
                        autoComplete="current-password"
                        placeholder="Enter your password here"
                        required
                        minLength={6}
                        disabled={isPending}
                      />
                    </div>

                    {showFeedback && error && (
                      <p className="text-sm text-destructive">{error}</p>
                    )}
                    {showFeedback && message && (
                      <p className="text-sm text-green-600">{message}</p>
                    )}

                    <div className="pt-2">
                      <Button type="submit" className="w-full" disabled={isPending}>
                        {isPending && pendingAction === 'signIn' ? (
                          <>
                            <Spinner className="mr-2 size-4" />
                            Signing In...
                          </>
                        ) : (
                          'Sign In'
                        )}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div role="tabpanel" id="panel-signup" aria-labelledby="tab-signup">
              <Card className="w-full shadow-sm">
                <CardHeader className="text-center">
                  <CardTitle className="text-xl font-semibold tracking-tight">
                    Create an account
                  </CardTitle>
                  <CardDescription>Enter your details to get started</CardDescription>
                </CardHeader>
                <CardContent>
                  <form action={handleAction(signUp, 'signUp')} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="signup-username">Username</Label>
                      <Input
                        id="signup-username"
                        name="username"
                        type="text"
                        autoComplete="username"
                        placeholder="Enter your username"
                        required
                        disabled={isPending}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-email">Email</Label>
                      <Input
                        id="signup-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="Enter your email here"
                        required
                        disabled={isPending}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-password">Password</Label>
                      <Input
                        id="signup-password"
                        name="password"
                        type="password"
                        autoComplete="new-password"
                        placeholder="Create a password"
                        required
                        minLength={6}
                        disabled={isPending}
                      />
                    </div>

                    {showFeedback && error && (
                      <p className="text-sm text-destructive">{error}</p>
                    )}
                    {showFeedback && message && (
                      <p className="text-sm text-green-600">{message}</p>
                    )}

                    <div className="pt-2">
                      <Button type="submit" className="w-full" disabled={isPending}>
                        {isPending && pendingAction === 'signUp' ? (
                          <>
                            <Spinner className="mr-2 size-4" />
                            Signing Up...
                          </>
                        ) : (
                          'Sign Up'
                        )}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
