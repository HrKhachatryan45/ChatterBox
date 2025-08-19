import {Input} from "@/components/ui/input.jsx";
import React, {useEffect, useState} from "react";
import {Lock, MessageCircle} from 'lucide-react'
import useResetPassword from '@/hooks/AUTH/useResetPassword'
import {AlertMessage} from "@/components/ui/alert-message.jsx";
import {Button} from "@/components/ui/button.jsx";
import {Link, useNavigate, useParams} from "react-router-dom";

const ResetPassword = () => {
    const navigate = useNavigate();
    const { uid64, token } = useParams();

    const [resetForm, setResetForm] = useState({
        new_password: "",
        new_password_confirm: ""
    });

    const { resetPassword, error, success, loading } = useResetPassword();

    const handleResetPassword = async (ev) => {
        ev.preventDefault();
        await resetPassword(resetForm, uid64, token);
    };

    useEffect(() => {
            if (success) {
                setTimeout(() => navigate('/login'), 3000);
            }
    }, [success]);

    const handleInputChange = (field, value) => {
        setResetForm(prev => ({
            ...prev,
            [field]: value
        }));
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

                        <form onSubmit={handleResetPassword} className="space-y-6">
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
                            </div>

                            {error && (
                                <AlertMessage
                                    variant="error"
                                    message={error}
                                    className="animate-in slide-in-from-top-2 duration-300"
                                />
                            )}

                            {success && (
                                <AlertMessage
                                    variant="success"
                                    message={success}
                                    className="animate-in slide-in-from-top-2 duration-300"
                                />
                            )}

                            <Button
                                type="submit"
                                className="w-full"
                                disabled={loading || !resetForm.new_password || !resetForm.new_password_confirm}
                            >
                                {loading ? "Resetting Password..." : "Reset Password"}
                            </Button>

                            <div className="text-center">
                                <Link
                                    to="/"
                                    className="text-sm text-primary hover:text-primary/80 transition-colors duration-200 font-medium"
                                >
                                    Back to Sign In
                                </Link>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
            );
            };

            export default ResetPassword;