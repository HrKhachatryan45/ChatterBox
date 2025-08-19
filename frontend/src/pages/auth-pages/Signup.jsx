import {useEffect, useState} from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button.jsx";
import { Input } from "@/components/ui/input.jsx";
import { Label } from "@/components/ui/label.jsx";
import { Checkbox } from "@/components/ui/checkbox.jsx";
import {Eye, EyeOff, Mail, Lock, User, MessageCircle, Loader2} from "lucide-react";
import useRegisterGoogle from '@/hooks/AUTH/useRegisterGoogle.jsx';
import useRegister from '@/hooks/AUTH/useRegister.jsx';
import {useGoogleLogin} from "@react-oauth/google";
import {AlertMessage} from "@/components/ui/alert-message.jsx";

function Signup() {
  const [showPassword, setShowPassword] = useState(false);
  const [registerForm, setRegisterForm] = useState({ fullname: "", email: "", password: "" });
  const [isChecked,setIsChecked] = useState(false)
  const {registerGoogle, errorG, successG,loadingG} = useRegisterGoogle();
  const handleGoogleSuccess = async (credentialResponse) => {
    console.log(credentialResponse,'g')
    const token = credentialResponse.access_token;
    console.log(token,84)
    await registerGoogle(token);
  }

  const {register, error, loading, success, setError} = useRegister();
  const handleRegister = async (ev) => {
    ev.preventDefault();
    if (isChecked) await register(registerForm);
    else setError('Terms not accepted');
  }

  const  signUp = useGoogleLogin({
    onSuccess: handleGoogleSuccess,
    onError: () => console.log('Sing Up Failed'),
    // ux_mode:'redirect',
    flow: 'implicit' // This is important for the newer flow
  });



  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/20 via-background to-secondary/20 flex">
      {/* Left Side - Branding (Hidden on mobile) */}
      <div className="hidden lg:flex flex-1 items-center justify-center p-12">
        <div className="max-w-lg text-center">
          <div className="inline-flex items-center justify-center w-24 h-24 bg-primary rounded-3xl mb-8">
            <MessageCircle className="w-12 h-12 text-primary-foreground" />
          </div>
          <h1 className="text-4xl font-bold text-foreground mb-4">ChatterBox</h1>
          <p className="text-xl text-muted-foreground mb-8">Join millions of users worldwide</p>
          <div className="space-y-4 text-muted-foreground">
            <p>🌍 Global community</p>
            <p>🚀 Fast & reliable</p>
            <p>👥 Group conversations</p>
            <p>📱 Cross-platform sync</p>
          </div>
        </div>
      </div>

      {/* Right Side - Signup Form */}
      <div className="flex-1 flex items-center justify-center p-4 lg:p-12">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="text-center mb-8 lg:hidden">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-primary rounded-2xl mb-4">
              <MessageCircle className="w-8 h-8 text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">Join ChatterBox</h1>
            <p className="text-muted-foreground mt-2">Create your account to start chatting</p>
          </div>

          {/* Desktop Header */}
          <div className="text-center mb-8 hidden lg:block">
            <h2 className="text-3xl font-bold text-foreground mb-2">Create Account</h2>
            <p className="text-muted-foreground">Join the conversation today</p>
          </div>

          {/* Signup Form */}
          <div className="bg-card/80 backdrop-blur-sm rounded-2xl p-6 lg:p-8 shadow-lg border">
            <form onSubmit={handleRegister} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="fullName">Full Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="fullName"
                  type="text"
                  onChange={(ev) => setRegisterForm((prev) => ({...prev,fullname:ev.target.value }))}
                  placeholder="Enter your full name"
                  className="pl-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  onChange={(ev) => setRegisterForm((prev) => ({...prev,email:ev.target.value }))}
                  type="text"
                  placeholder="Enter your email"
                  className="pl-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  onChange={(ev) => setRegisterForm((prev) => ({...prev,password:ev.target.value }))}
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a password"
                  className="pl-10 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                  id="terms"
                  checked={isChecked} // Bind the checked state to isChecked
                  onCheckedChange={(checked) => {
                    // Ensure that we are only setting true or false, not 'indeterminate'
                    if (checked !== 'indeterminate') {
                      setIsChecked(checked);
                    }
                  }}
              />

              <Label htmlFor="terms" className="text-sm">
                I agree to{" "}
                <Link to="/terms" className="text-primary hover:underline">
                  Terms & Conditions
                </Link>{" "}
                and{" "}
                <Link to="/privacy" className="text-primary hover:underline">
                  Privacy Policy
                </Link>
              </Label>
            </div>
              {(error || errorG || success || successG) && (
                  <div className="space-y-3 animate-in slide-in-from-top-2 duration-300">
                    {success && <AlertMessage variant="success" message={success} />}
                    {error && <AlertMessage variant="error" message={error} />}
                    {errorG && <AlertMessage variant="error" message={errorG} />}
                    {successG && <AlertMessage variant="success" message={successG} />}
                  </div>
              )}

            <Button onClick={handleRegister} type={'submit'} className="w-full" size="lg">
              {loading?<><Loader2 className="animate-spin" /> Creating Account </>:'CREATE ACCOUNT'}
            </Button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">Or</span>
              </div>
            </div>

            <Button type={'button'}  onClick={(ev) => signUp()} variant="outline" className="w-full" size="lg">
              {loadingG?<Loader2 className={'animate-spin'}/>:
                  <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                    <path
                        fill="currentColor"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                        fill="currentColor"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                        fill="currentColor"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                        fill="currentColor"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>}
              Continue with Google
            </Button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-sm text-muted-foreground">
                Already have an account?{" "}
                <Link to="/login" className="text-primary hover:underline font-medium">
                  Sign In
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
export default Signup