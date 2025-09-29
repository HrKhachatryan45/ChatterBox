import {Input} from "@/components/ui/input.jsx";
import React, {useEffect, useState} from "react";
import {Lock, MessageCircle} from 'lucide-react'
import useResetPassword from '@/hooks/AUTH/useResetPassword'
import {AlertMessage} from "@/components/ui/alert-message.jsx";
import {Button} from "@/components/ui/button.jsx";
import {Link, useNavigate, useParams} from "react-router-dom";
import {Loader2} from "lucide-react"
const ResetPassword = () => {
    const navigate = useNavigate();
    const { uid64, token,is_2fa_enabled:x } = useParams();
    let is_2fa_enabled = x.toLowerCase() == 'true' ? true : false 
    const [changeStep,setChangeStep] = useState(1)
    const [resetForm, setResetForm] = useState({
        new_password: "",
        new_password_confirm: ""
    });


    const { resetPassword, error, success, loading ,setError} = useResetPassword();

    const handleResetPassword = async (ev) => {
        ev.preventDefault();
        await resetPassword(resetForm, uid64, token,code.join(''));
    };

    useEffect(() => {
            if (success) {
                setTimeout(() => navigate('/login'), 3000);
            }
            if(error){
                setTimeout(() => {
                    setError(null)
                },3000)
            }
    }, [success,error]);

    const handleInputChange = (field, value) => {
        setResetForm(prev => ({
            ...prev,
            [field]: value
        }));
    };
    const [code, setCode] = useState(["", "", "", "", "", ""]);
    


    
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
            <div
                className="flex-1 flex items-center justify-center p-4 lg:p-12">
                <div className="w-full max-w-md">
                    <div className="bg-card/80 backdrop-blur-sm rounded-2xl shadow-2xl border border-border/50 p-8">
                        <div className="text-center mb-8">
                            <div
                                className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-full mb-4">
                                <Lock className="h-8 w-8 text-primary"/>
                            </div>
                            <h1 className="text-2xl font-bold text-foreground mb-2">Reset Password</h1>
                            <p className="text-muted-foreground">
                                Enter your new password below
                            </p>
                        </div>
                        {changeStep == 1 && 
                        <div  className="space-y-6">
                            <div className="space-y-4">
                                <Input
                                    placeholder="New Password"
                                    value={resetForm.new_password}
                                    onChange={(e) => handleInputChange('new_password', e.target.value)}
                                />

                                <Input
                                    placeholder="Confirm New Password"
                                    value={resetForm.new_password_confirm}
                                    onChange={(e) => handleInputChange('new_password_confirm', e.target.value)}
                                />


                                {error && !is_2fa_enabled && (
                                    <AlertMessage
                                    className="mb-3 "
                                    variant="error"
                                    size="lg"
                                    message={error}
                                    />
                                )}
                
                                {success && !is_2fa_enabled && (
                                    <AlertMessage
                                    className="mb-3 "
                                    variant="success"
                                    size="lg"
                                    message={success}
                                    />
                                )}
                            </div>


                            {is_2fa_enabled ? <Button
                                type="submit"
                                className="w-full"
                                onClick={() => setChangeStep(2)}
                                disabled={ !resetForm.new_password || !resetForm.new_password_confirm}
                            >
                                Next
                            </Button>   :

                             <Button
                                onClick={handleResetPassword}
                                disabled={loading}
                                className="!w-full sm:w-auto"
                            >
                            {loading ? (
                                <Loader2 className="animate-spin mr-2 h-4 w-4" />
                            ) : (
                                "Reset Password"
                            )}
                            </Button>}

                            <div className="text-center">
                                <Link
                                    to="/"
                                    className="text-sm text-primary hover:text-primary/80 transition-colors duration-200 font-medium"
                                >
                                    Back to Sign In
                                </Link>
                            </div>
                        </div>}
                        {changeStep == 2 && (
                            <form className="space-y-6 text-center">
                            <p className="text-muted-foreground">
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
                
                                {error && (
                                    <AlertMessage
                                    className="mb-3 "
                                    variant="error"
                                    size="lg"
                                    message={error}
                                    />
                                )}
                
                                {success && (
                                    <AlertMessage
                                    className="mb-3 "
                                    variant="success"
                                    size="lg"
                                    message={success}
                                    />
                                )}

                            <div className="flex justify-end gap-3">
                                <Button
                                variant="secondary"
                                onClick={() => setChangeStep(1)}
                                className="w-full sm:w-auto"
                                >
                                Back
                                </Button>
                                <Button
                                onClick={handleResetPassword}
                                disabled={loading}
                                className="w-full sm:w-auto"
                                >
                                {loading ? (
                                    <Loader2 className="animate-spin mr-2 h-4 w-4" />
                                ) : (
                                    "Reset Password"
                                )}
                                </Button>
                            </div>
                            </form>
                            )}
                    </div>
                </div>
            </div>
        </div>
            );
            };

            export default ResetPassword;