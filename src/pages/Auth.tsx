import { useState, useEffect, forwardRef, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { Loader2, KeyRound, CheckCircle2, XCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import gradedPack from '@/assets/landing/pack-graded.webp';
import '@/components/landing/landing.css';

// Google icon SVG component
const GoogleIcon = forwardRef<SVGSVGElement, React.SVGProps<SVGSVGElement>>((props, ref) => (
  <svg ref={ref} className="h-5 w-5" viewBox="0 0 24 24" {...props}>
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
  </svg>
));
GoogleIcon.displayName = 'GoogleIcon';

// Apple icon SVG component
const AppleIcon = forwardRef<SVGSVGElement, React.SVGProps<SVGSVGElement>>((props, ref) => (
  <svg ref={ref} className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
  </svg>
));
AppleIcon.displayName = 'AppleIcon';

// Email validation
const isValidEmail = (email: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

// Password strength
type PasswordStrength = { label: string; value: number; color: string };
const getPasswordStrength = (pw: string): PasswordStrength => {
  if (!pw) return { label: '', value: 0, color: '' };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^a-zA-Z0-9]/.test(pw)) score++;

  if (score <= 2) return { label: 'Weak', value: 33, color: 'bg-destructive' };
  if (score <= 3) return { label: 'Medium', value: 66, color: 'bg-yellow-500' };
  return { label: 'Strong', value: 100, color: 'bg-emerald-700' };
};

const getAuthErrorMessage = (error: any): string => {
  const code = error?.code || error?.message || '';
  if (code.includes('invalid_credentials') || code.includes('Invalid login credentials')) return 'Invalid email or password. Please check your credentials or sign up for a new account.';
  if (code.includes('user_not_found') || code.includes('User not found')) return 'No account found with this email. Please sign up first.';
  if (code.includes('email_not_confirmed')) return 'Please confirm your email before signing in. Check your inbox for a confirmation link.';
  if (code.includes('too_many_requests') || code.includes('rate_limit')) return 'Too many attempts. Please wait a few minutes and try again.';
  if (code.includes('user_already_exists') || code.includes('User already registered')) return 'An account with this email already exists. Please sign in instead.';
  if (code.includes('weak_password')) return 'Password is too weak. Please use at least 6 characters with a mix of letters and numbers.';
  if (code.includes('invalid_email')) return 'Please enter a valid email address.';
  return error?.message || 'An unexpected error occurred. Please try again.';
};

export default function Auth() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [isResetMode, setIsResetMode] = useState(false);
  const [isUpdatePasswordMode, setIsUpdatePasswordMode] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [session, setSession] = useState<any>(null);
  const [emailTouched, setEmailTouched] = useState(false);
  const [loadingStates, setLoadingStates] = useState({ form: false, google: false, apple: false });
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  const anyLoading = Object.values(loadingStates).some(Boolean);
  const emailValid = isValidEmail(email);
  const passwordStrength = useMemo(() => getPasswordStrength(password), [password]);

  useEffect(() => {
    const checkRecoveryToken = (): boolean => {
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      return hashParams.get('type') === 'recovery';
    };

    const isRecoveryFlow = checkRecoveryToken();
    if (isRecoveryFlow) {
      setIsUpdatePasswordMode(true);
      toast({ title: 'Reset link verified', description: 'Enter your new password below.' });
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      if (event === 'PASSWORD_RECOVERY') { setIsUpdatePasswordMode(true); return; }
      if (session && !isUpdatePasswordMode && !checkRecoveryToken()) {
        const from = (location.state as { from?: Location })?.from?.pathname || '/dashboard';
        navigate(from, { replace: true });
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => setSession(session));
    return () => subscription.unsubscribe();
  }, [navigate, location, isUpdatePasswordMode]);

  const setLoading = (key: keyof typeof loadingStates, val: boolean) =>
    setLoadingStates(prev => ({ ...prev, [key]: val }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailValid) { toast({ title: 'Invalid email', description: 'Please enter a valid email address.', variant: 'destructive' }); return; }
    setLoading('form', true);

    try {
      if (isResetMode) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/auth` });
        if (error) throw error;
        toast({ title: 'Reset link sent', description: 'Check your email for a password reset link.', duration: 8000 });
        setIsResetMode(false);
      } else if (isSignUp) {
        const { error, data } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/auth` } });
        if (error) throw error;
        if (data.session) {
          toast({ title: 'Account created', description: 'Welcome to LithiumBuy. Redirecting to onboarding...' });
          sessionStorage.setItem('is_new_user', 'true');
          setTimeout(() => navigate('/onboarding', { replace: true }), 2000);
        } else {
          toast({ title: 'Check your email', description: 'We sent you a confirmation link. Please check your inbox.', duration: 8000 });
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast({ title: 'Welcome back!', description: 'You have successfully signed in.' });
      }
    } catch (error: any) {
      console.error('Auth error:', error);
      toast({ title: isResetMode ? 'Reset failed' : isSignUp ? 'Sign up failed' : 'Sign in failed', description: getAuthErrorMessage(error), variant: 'destructive' });
      if (!isSignUp && !isResetMode && (error?.code?.includes('invalid_credentials') || error?.message?.includes('Invalid login credentials'))) {
        toast({ title: 'Need an account?', description: 'Click "Sign up" below to create a new account.', duration: 6000 });
      }
    } finally {
      setLoading('form', false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) { toast({ title: 'Passwords do not match', description: 'Please ensure both password fields are identical.', variant: 'destructive' }); return; }
    if (newPassword.length < 6) { toast({ title: 'Password too short', description: 'Password must be at least 6 characters.', variant: 'destructive' }); return; }
    setLoading('form', true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      toast({ title: 'Password updated successfully!', description: 'You can now sign in with your new password.' });
      setIsUpdatePasswordMode(false); setNewPassword(''); setConfirmPassword('');
      navigate('/dashboard');
    } catch (error: any) {
      console.error('Password update error:', error);
      toast({ title: 'Password update failed', description: error.message || 'Please try again.', variant: 'destructive' });
    } finally { setLoading('form', false); }
  };

  const handleOAuth = async (provider: 'google' | 'apple') => {
    setLoading(provider, true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          ...(provider === 'google' ? { queryParams: { access_type: 'offline', prompt: 'consent' } } : {}),
        },
      });
      if (error) throw error;
    } catch (error: any) {
      toast({ title: `${provider === 'google' ? 'Google' : 'Apple'} sign in failed`, description: error.message || 'Please try again.', variant: 'destructive' });
      setLoading(provider, false);
    }
  };

  return (
    <div className="lb-public flex min-h-screen">
      <aside className="hidden flex-col justify-between bg-[hsl(var(--lb-graphite))] p-12 text-[hsl(var(--lb-paper))] lg:flex lg:w-1/2">
        <Link to="/" className="lb-display text-2xl">LithiumBuy</Link>
        <div>
          <img src={gradedPack} alt="" className="mb-10 w-full max-w-xl" width={1200} height={734} />
          <h2 className="lb-display max-w-[16ch] text-4xl">Every lot graded before it goes on sale.</h2>
          <p className="mt-4 max-w-md text-lg text-white/70">Manage your listings, bids and paperwork in one place.</p>
        </div>
      </aside>

      {/* Right Panel - Login Form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <Link to="/" className="lb-display mb-10 block text-2xl lg:hidden">LithiumBuy</Link>

          <div className="space-y-6">
            {isUpdatePasswordMode ? (
              <>
                <div className="text-center space-y-2">
                  <div className="flex items-center justify-center mb-4">
                    <div className="p-3 rounded-xl bg-primary/10"><KeyRound className="h-6 w-6 text-primary" /></div>
                  </div>
                  <h2 className="text-2xl font-bold">Set New Password</h2>
                  <p className="text-muted-foreground">Enter your new password below</p>
                </div>
                <form onSubmit={handleUpdatePassword} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="newPassword">New Password</Label>
                    <Input id="newPassword" type="password" placeholder="••••••••" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required disabled={anyLoading} minLength={6} className="h-11" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirm Password</Label>
                    <Input id="confirmPassword" type="password" placeholder="••••••••" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required disabled={anyLoading} minLength={6} className="h-11" />
                  </div>
                  <Button type="submit" disabled={anyLoading} className="w-full h-12 text-base font-semibold">
                    {loadingStates.form ? (<><Loader2 className="h-4 w-4 mr-2 animate-spin" />Updating password...</>) : 'Update Password'}
                  </Button>
                </form>
                <div className="text-center">
                  <button type="button" onClick={() => { setIsUpdatePasswordMode(false); setNewPassword(''); setConfirmPassword(''); }} className="text-sm text-primary hover:underline" disabled={anyLoading}>Cancel</button>
                </div>
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <h1 className="lb-display text-3xl">
                    {isResetMode ? 'Reset your password' : isSignUp ? 'Create an account' : 'Sign in'}
                  </h1>
                  <p className="text-muted-foreground">
                    {isResetMode ? 'Enter your email to receive a reset link' : isSignUp ? 'Enter your details to get started' : 'Good to see you again.'}
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Email with validation */}
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <div className="relative">
                      <Input
                        id="email"
                        type="email"
                        placeholder="you@company.com"
                        value={email}
                        onChange={(e) => { setEmail(e.target.value); if (!emailTouched) setEmailTouched(true); }}
                        onBlur={() => setEmailTouched(true)}
                        required
                        disabled={anyLoading}
                        className={`h-11 pr-10 ${emailTouched && email ? (emailValid ? 'border-emerald-700 focus-visible:ring-emerald-700' : 'border-destructive focus-visible:ring-destructive') : ''}`}
                      />
                      {emailTouched && email && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2">
                          {emailValid ? <CheckCircle2 className="h-4 w-4 text-emerald-700" /> : <XCircle className="h-4 w-4 text-destructive" />}
                        </div>
                      )}
                    </div>
                    {emailTouched && email && !emailValid && (
                      <p className="text-xs text-destructive">Please enter a valid email address</p>
                    )}
                  </div>

                  {/* Password with strength indicator */}
                  {!isResetMode && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="password">Password</Label>
                        {!isSignUp && (
                          <Button
                            type="button"
                            variant="link"
                            onClick={() => setIsResetMode(true)}
                            disabled={anyLoading}
                            className="h-auto p-0 text-sm text-primary font-medium"
                          >
                            <KeyRound className="h-3.5 w-3.5 mr-1" />
                            Forgot password?
                          </Button>
                        )}
                      </div>
                      <Input
                        id="password"
                        type="password"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        disabled={anyLoading}
                        minLength={6}
                        className="h-11"
                      />
                      {isSignUp && password && (
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 rounded-full bg-secondary overflow-hidden">
                              <div className={`h-full rounded-full transition-all ${passwordStrength.color}`} style={{ width: `${passwordStrength.value}%` }} />
                            </div>
                            <span className={`text-xs font-medium ${passwordStrength.value <= 33 ? 'text-destructive' : passwordStrength.value <= 66 ? 'text-amber-800' : 'text-emerald-700'}`}>
                              {passwordStrength.label}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <Button type="submit" disabled={anyLoading} className="w-full h-12 text-base font-semibold">
                    {loadingStates.form ? (
                      <><Loader2 className="h-4 w-4 mr-2 animate-spin" />{isResetMode ? 'Sending...' : isSignUp ? 'Creating account...' : 'Signing in...'}</>
                    ) : (
                      isResetMode ? 'Send reset link' : isSignUp ? 'Create account' : 'Sign in'
                    )}
                  </Button>
                </form>

                {/* OAuth */}
                {!isResetMode && (
                  <>
                    <div className="relative">
                      <div className="absolute inset-0 flex items-center"><Separator className="w-full" /></div>
                      <div className="relative flex justify-center text-sm">
                        <span className="bg-background px-2 text-muted-foreground">or</span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-3">
                      <Button type="button" variant="outline" className="w-full h-12" onClick={() => handleOAuth('google')} disabled={anyLoading}>
                        {loadingStates.google ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <GoogleIcon />}
                        <span className="ml-2">Continue with Google</span>
                      </Button>
                      <Button type="button" variant="outline" className="w-full h-12" onClick={() => handleOAuth('apple')} disabled={anyLoading}>
                        {loadingStates.apple ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <AppleIcon />}
                        <span className="ml-2">Continue with Apple</span>
                      </Button>
                    </div>
                  </>
                )}

                <div className="text-center space-y-2">
                  {isResetMode ? (
                    <button type="button" onClick={() => setIsResetMode(false)} className="text-sm text-primary hover:underline" disabled={anyLoading}>Back to sign in</button>
                  ) : (
                    <button type="button" onClick={() => setIsSignUp(!isSignUp)} className="text-sm text-primary hover:underline" disabled={anyLoading}>
                      {isSignUp ? 'Already have an account? Sign in' : "Don't have an account? Sign up"}
                    </button>
                  )}
                </div>
              </>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}
