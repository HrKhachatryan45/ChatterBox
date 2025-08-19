import React, { useState } from 'react';
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEnvelope, faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import { Link } from "react-router-dom";
import { AlertMessage } from "@/components/ui/alert-message.jsx";
import { Button } from "@/components/ui/button.jsx";
import useForgotPassword from '@/hooks/AUTH/useForgotPassword.jsx'
import {Input} from '@/components/ui/input.jsx'
import {MessageCircle} from "lucide-react";
function ForgotPassword() {
    const [email, setEmail] = useState("");
    const {forgotPassword,error,success,loading} = useForgotPassword();

    const handleSubmit = async (e) => {
        e.preventDefault();
        await forgotPassword(email);
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-primary/20 via-background to-secondary/20 flex">
            {/* Left Side - Branding (Hidden on mobile) */}
            <div className="hidden lg:flex flex-1 items-center justify-center p-12">
                <div className="max-w-lg text-center">
                    <div className="inline-flex items-center justify-center w-24 h-24 bg-primary rounded-3xl mb-8">
                        <MessageCircle className="w-12 h-12 text-primary-foreground"/>
                    </div>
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
                    <div className="bg-card/60 backdrop-blur-lg border border-border/50 rounded-2xl shadow-2xl p-8">
                        {/* Header */}
                        <div className="text-center mb-8">
                            <div
                                className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                                <FontAwesomeIcon icon={faEnvelope} className="text-2xl text-primary"/>
                            </div>
                            <h1 className="text-2xl font-bold text-foreground mb-2">Forgot Password?</h1>
                            <p className="text-muted-foreground text-sm">
                                Don't worry! Enter your email address and we'll send you a link to reset your password.
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-6">
                            {/* Email Input */}
                            <Input
                                placeholder="Enter your email address"
                                type="text"
                                value={email}
                                onChange={(ev) => setEmail(ev.target.value)}
                            />

                            {/* Success & Error Messages */}
                            {success && (
                                <AlertMessage
                                    variant="success"
                                    message={success}
                                    className="animate-in fade-in-0 slide-in-from-top-2"
                                />
                            )}
                            {error && (
                                <AlertMessage
                                    variant="error"
                                    message={error}
                                    className="animate-in fade-in-0 slide-in-from-top-2"
                                />
                            )}


                            {/* Submit Button */}
                            <Button
                                type="submit"
                                disabled={loading || !email}
                                className="w-full h-12 text-lg font-medium"
                                variant="default"
                            >
                                {loading ? (
                                    <div className="flex items-center gap-2">
                                        <div
                                            className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>
                                        Sending...
                                    </div>
                                ) : (
                                    "Send Reset Link"
                                )}
                            </Button>

                            {/* Back to Login */}
                            <div className="text-center">
                                <Link
                                    to="/login"
                                    className="inline-flex items-center gap-2 text-primary hover:text-primary/80 transition-colors duration-200 text-sm font-medium"
                                >
                                    <FontAwesomeIcon icon={faArrowLeft} className="text-xs"/>
                                    Back to Sign In
                                </Link>
                            </div>
                        </form>
                    </div>

                    {/* Additional Help */}
                    <div className="text-center mt-6">
                        <p className="text-xs text-muted-foreground">
                            Still having trouble? <a href="#" className="text-primary hover:underline">Contact
                            Support</a>
                        </p>
                    </div>
                </div>
            </div>
        </div>
            );
            }

            export default ForgotPassword;