import {useEffect, useState} from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button.jsx";
import { Input } from "@/components/ui/input.jsx";
import { Label } from "@/components/ui/label.jsx";
import { Checkbox } from "@/components/ui/checkbox.jsx";
import {Eye, EyeOff, Mail, Lock, MessageCircle, Loader2, Cylinder} from "lucide-react";
import {useGoogleLogin} from "@react-oauth/google";
import useSendVerificationLink from '@/hooks/AUTH/useSendVerificationLink.jsx';
import  useLoginGoogle from "@/hooks/AUTH/useLoginGoogle.jsx";
import useLogin from "@/hooks/AUTH/useLogin.jsx";
import {AlertMessage} from "@/components/ui/alert-message.jsx";
import useVerifyDevice from "../../hooks/AUTH/useVerifyDevice";

function Login() {
  const [show,setShow] = useState(false)
  const [showPassword, setShowPassword] = useState(false);
  const [isChecked,setIsChecked] = useState(false)
  const [loginForm,setLoginForm] = useState({
    email: "",
    password: ""
  })

  const {loginGoogle,errorG,loadingG,successG,setErrorG,data:dataGoogle} = useLoginGoogle()

  const handleGoogleSuccess =  async (credentialResponse) => {
    const  token = credentialResponse.access_token;
    await loginGoogle(token)
  }

  const {login,error,loading,success,setError,data} = useLogin()

  const {sendLink,loadingV,success:successV,error:errorV,setSuccessV} = useSendVerificationLink()

  const handleSendV = async () => {
    await sendLink()
  }

  const handleLogin =async (ev) => {
    ev.preventDefault();
    if (isChecked){
      await login(loginForm)
    }else {
      setError('Terms not accepted')
    }
  }
  const  signIn = useGoogleLogin({
    onSuccess: handleGoogleSuccess,
    onError: () => console.log('Login Failed'),
    flow: 'implicit', // This is important for the newer flow
  });


  const {verifyDevice,error:errorDevice,loading:loadingDevice,success:successDevice,setError:setErrorDevice,setSuccess:setSuccessDevice} = useVerifyDevice()
  const [showVerify,setShowVerify] = useState(false)

  useEffect(() => {
    if (error.includes('Verified')){
      setShow(true)
      setTimeout(() => {
        setError('');
      },3000)
    }
    if (successV){
      setTimeout(() => {
        setShow(false)
        setSuccessV("")
      },3000)
    }

    if(error.includes('Unrecognized') || errorG.includes('Unrecognized')){
      setTimeout(() => {
        setShowVerify(true)
        setError('');
        setErrorG('')
      },3000)
    }
     if (errorDevice){
      setTimeout(() => {
        setErrorDevice("")
      },3000)
    }
     if (successDevice){
      setTimeout(() => {
        setShowVerify(false)
        setSuccessDevice("")
      },3000)
    }

  }, [error,successV,errorG,errorDevice,successDevice]);

  useEffect(() => {
    console.log(data,dataGoogle,58)
  },[data,dataGoogle])

   const [code, setCode] = useState(["", "", "", "", "", ""]);
  
  const handleVerifyDevice =async () => {
    const currData = JSON.stringify(data) == '{}' ?  dataGoogle:data
    console.log(currData,85)
    await verifyDevice(code.join(""),currData.userId,currData.deviceFull)
  }  

     
  const handleOtpChange = (index, value) => {
    if (value.length <= 1) {
      const newCode = [...code];
      newCode[index] = value;
      setCode(newCode);
  
      // If typed something, go forward
      if (value && index < code.length - 1) {
        const nextInput = document.getElementById(`otp-${index + 1}`);
        nextInput?.focus();
      }
    }
  };
  
  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace" && !code[index]) {
      if (index > 0) {
        const prevInput = document.getElementById(`otp-${index - 1}`);
        prevInput?.focus();
  
        // Clear previous value too
        const newCode = [...code];
        newCode[index - 1] = "";
        setCode(newCode);
      }
    }
  };
  
  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").trim();
    if (!pasted) return;
  
    const digits = pasted.split("").slice(0, code.length); // take only up to code length
    const newCode = [...code];
    digits.forEach((digit, i) => {
      newCode[i] = digit;
      const input = document.getElementById(`otp-${i}`);
      if (input) input.value = digit;
    });
  
    setCode(newCode);
  
    // focus last filled input
    const nextIndex = digits.length < code.length ? digits.length : code.length - 1;
    const nextInput = document.getElementById(`otp-${nextIndex}`);
    nextInput?.focus();
  };


  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/20 via-background to-secondary/20 flex">
      {/* Left Side - Branding (Hidden on mobile) */}
      <div className="hidden lg:flex flex-1 items-center justify-center p-12">
        <div className="max-w-lg text-center">
          <img src={'/images/icon.svg'} className={'w-16 h-16 inline-flex items-center justify-center mb-4'}/>

          <h1 className="text-4xl font-bold text-foreground mb-4">ChatterBox</h1>
          <p className="text-xl text-muted-foreground mb-8">Connect, Chat, Collaborate</p>
          <div className="space-y-4 text-muted-foreground">
            <p>✨ Real-time messaging</p>
            <p>🔒 End-to-end encryption</p>
            <p>🎥 Video & Voice calls</p>
            <p>📁 File sharing made easy</p>
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="flex-1 flex items-center justify-center p-4 lg:p-12">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="text-center mb-8 lg:hidden">
            <img src={'/images/icon.svg'} className={'w-16 h-16 inline-flex items-center justify-center mb-4'}/>
            <h1 className="text-2xl font-bold text-foreground">Welcome to ChatterBox</h1>
            <p className="text-muted-foreground mt-2">Sign in to continue conversations</p>
          </div>

          {/* Desktop Header */}
          <div className="text-center mb-8 hidden lg:block">
            <h2 className="text-3xl font-bold text-foreground mb-2">Welcome Back</h2>
            <p className="text-muted-foreground">Sign in to continue your conversations</p>
          </div>

          {/* Login Form */}
         {!showVerify ?  <div className="bg-card/80 backdrop-blur-sm rounded-2xl p-6 lg:p-8 shadow-lg border">
            <form className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground"/>
                  <Input
                      id="email"
                      type="text"
                      placeholder="Enter your email"
                      className="pl-10"
                      onChange={(ev) => setLoginForm((prev) => ({...prev, email: ev.target.value}))}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground"/>
                  <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      onChange={(ev) => setLoginForm((prev) => ({...prev, password: ev.target.value}))}
                      placeholder="Enter your password"
                      className="pl-10 pr-10"
                  />
                  <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? (
                        <EyeOff className="h-4 w-4"/>
                    ) : (
                        <Eye className="h-4 w-4"/>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Checkbox
                      id="remember"
                      checked={isChecked} // Bind the checked state to isChecked
                      onCheckedChange={(checked) => {
                        // Ensure that we are only setting true or false, not 'indeterminate'
                        if (checked !== 'indeterminate') {
                          setIsChecked(checked);
                        }
                      }}
                  />
                  <Label htmlFor="remember" className="text-sm">
                    I agree to Terms & Conditions
                  </Label>
                </div>
              </div>
              {(error || errorG || success || successG) && (
                  <div className="space-y-3 animate-in slide-in-from-top-2 duration-300">
                    {success && <AlertMessage variant="success" message={success}/>}
                    {error && <AlertMessage variant="error" message={error}/>}
                    {errorG && <AlertMessage variant="error" message={errorG}/>}
                    {successG && <AlertMessage variant="success" message={successG}/>}
                  </div>
              )}
              {show && <Button type={'button'} onClick={handleSendV} className={'w-full bg-error '} size={'lg'}>
                {loadingV ? <Loader2 className="animate-spin"/> : "Send Verification Link"}
              </Button>}

              {show && (successV || errorV) && <div className="space-y-3 animate-in slide-in-from-top-2 duration-300">
                {successV && <AlertMessage variant="success" message={successV}/>}
                {errorV && <AlertMessage variant="error" message={errorV}/>}
              </div>}

              <Button type={'submit'} onClick={handleLogin} className="w-full" size="lg">
                {loading ? <><Loader2 className="animate-spin"/> Signing In </> : 'SIGN IN'}
              </Button>

              <div className="text-center">
                <Link
                    to="/forgot-password"
                    className="text-sm text-primary hover:underline"
                >
                  Forgot Password?
                </Link>
              </div>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t"/>
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">Or</span>
                </div>
              </div>

              <Button type={'button'} onClick={(ev) => signIn()} variant="outline"
                      className="w-full" size="lg">
                {loadingG ? <Loader2 className={'animate-spin'}/> :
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
                Don't have an account yet?{" "}
                <Link to="/signup" className="text-primary hover:underline font-medium">
                  Sign Up
                </Link>
              </p>
            </div>
          </div>
          :
              <form className="bg-card/80 backdrop-blur-sm rounded-2xl p-6 lg:p-8 shadow-lg border">
                <div className="text-center mb-8">
                  <div
                      className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-full mb-4">
                      <Lock className="h-8 w-8 text-primary"/>
                  </div>
                  <h1 className="text-2xl font-bold text-foreground mb-2">Verify your device</h1>
              </div>
              <p className="text-muted-foreground mb-4">
                  Enter the <span className="font-medium">6-digit code</span> from your Authenticator app
              </p>
  
              <div className="flex gap-2 justify-between">
                  {code?.map((digit, index) => (
                  <input
                      key={index}
                      id={`otp-${index}`}
                      type="text"
                      value={digit}
                      onPaste={index === 0 ? handleOtpPaste : undefined} 
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      className="w-[50px] h-[50px] bg-background border border-foreground rounded-md text-center text-foreground font-bold"
                      maxLength={1}
                  />
                  ))}
              </div>
  
                  {errorDevice && (
                      <AlertMessage
                      className="my-3 "
                      variant="error"
                      size="lg"
                      message={errorDevice}
                      />
                  )}
  
                  {successDevice && (
                      <AlertMessage
                      className="mb-3 "
                      variant="success"
                      size="lg"
                      message={successDevice}
                      />
                  )}

              <div className="w-full ">
                  <Button
                  onClick={handleVerifyDevice}
                  disabled={loadingDevice}
                  className="w-full mt-3"
                  >
                  {loadingDevice ? (
                      <Loader2 className="animate-spin mr-2 h-4 w-4" />
                  ) : (
                      "Log In"
                  )}
                  </Button>
              </div>
              </form>
              }
        </div>
      </div>
    </div>
  );
}
export default Login