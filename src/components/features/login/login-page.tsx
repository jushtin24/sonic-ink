import { signIn, signUp } from '@/src/app/actions/auth'
import { Button } from '@/src/components/ui/button'
import { Input } from '@/src/components/ui/input'
import { Label } from '@/src/components/ui/label'
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/src/components/ui/card'

interface LoginPageProps {
    error?: string
    message?: string
}

export function LoginPage({ error, message }: LoginPageProps) {
    return (
        <div className="flex min-h-screen items-center justify-center bg-muted/50 px-4">
            <Card className="w-full max-w-sm">
                <CardHeader>
                    <CardTitle className="text-2xl">Sonic Ink</CardTitle>
                    <CardDescription>Sign in to your account or create a new one</CardDescription>
                </CardHeader>
                <CardContent>
                    <form className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <Input id="email" name="email" type="email" placeholder="Enter your email here" required />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="password">Password</Label>
                            <Input id="password" name="password" type="password" placeholder="Enter your password here" required minLength={6} />
                        </div>

                        {error && <p className="text-sm text-destructive">{error}</p>}
                        {message && <p className="text-sm text-green-600">{message}</p>}

                        <div className="flex flex-col gap-2 pt-2">
                            <Button formAction={signIn} type="submit" className="w-full">
                                Sign In
                            </Button>
                            <Button formAction={signUp} type="submit" variant="outline" className="w-full">
                                Sign Up
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    )
}