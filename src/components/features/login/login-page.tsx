'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import Image from 'next/image'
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

interface LoginPageProps {
    error?: string
    message?: string
}

export function LoginPage({ error, message }: LoginPageProps) {
    const [pendingAction, setPendingAction] = useState<'signIn' | 'signUp' | null>(null)
    const [isPending, startTransition] = useTransition()

    const handleAction = (action: (formData: FormData) => Promise<void>, type: 'signIn' | 'signUp') => {
        return (formData: FormData) => {
            setPendingAction(type)
            startTransition(async () => {
                try {
                    await action(formData)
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
                <Link href="/" className="flex items-center justify-center self-center transition-opacity hover:opacity-90">
                    <Image
                        src="/sonicInk-logo/main-logo.png"
                        alt="Sonic Ink"
                        width={240}
                        height={96}
                        className="h-14 w-auto object-contain"
                        priority
                    />
                </Link>
                <Card className="w-full shadow-sm">
                    <CardHeader className="text-center">
                        <CardTitle className="text-xl font-semibold tracking-tight">Welcome</CardTitle>
                        <CardDescription>Sign in to your account or create a new one</CardDescription>
                    </CardHeader>
                    <CardContent>
                    <form action={handleAction(signIn, 'signIn')} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                name="email"
                                type="email"
                                placeholder="Enter your email here"
                                required
                                disabled={isPending}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="password">Password</Label>
                            <Input
                                id="password"
                                name="password"
                                type="password"
                                placeholder="Enter your password here"
                                required
                                minLength={6}
                                disabled={isPending}
                            />
                        </div>

                        {error && <p className="text-sm text-destructive">{error}</p>}
                        {message && <p className="text-sm text-green-600">{message}</p>}

                        <div className="flex flex-col gap-2 pt-2">
                            <Button
                                formAction={handleAction(signIn, 'signIn')}
                                type="submit"
                                className="w-full"
                                disabled={isPending}
                            >
                                {isPending && pendingAction === 'signIn' ? (
                                    <>
                                        <Spinner className="mr-2 size-4" />
                                        Signing In...
                                    </>
                                ) : (
                                    'Sign In'
                                )}
                            </Button>
                            <Button
                                formAction={handleAction(signUp, 'signUp')}
                                type="submit"
                                variant="outline"
                                className="w-full"
                                disabled={isPending}
                            >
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
        </div>
    )
}