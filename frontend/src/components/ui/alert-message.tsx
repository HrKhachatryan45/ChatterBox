import React from 'react';
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { CheckCircle, XCircle, AlertCircle, Info } from "lucide-react";

const alertVariants = cva(
    "relative w-full rounded-lg border px-4 py-3 text-sm flex items-center gap-3 transition-all duration-300 ease-in-out transform",
    {
        variants: {
            variant: {
                success: "bg-success-background border-success text-success-foreground shadow-success/20",
                error: "bg-error-background border-error text-error-foreground shadow-error/20",
                warning: "bg-warning-background border-warning text-warning-foreground shadow-warning/20",
                info: "bg-info-background border-info text-info-foreground shadow-info/20",
            },
            size: {
                default: "py-3 px-4",
                sm: "py-2 px-3 text-xs",
                lg: "py-4 px-5 text-base",
            }
        },
        defaultVariants: {
            variant: "info",
            size: "default",
        },
    }
);

interface AlertMessageProps extends VariantProps<typeof alertVariants> {
    message: string;
    className?: string;
    showIcon?: boolean;
}

const AlertMessage: React.FC<AlertMessageProps> = ({
                                                       variant,
                                                       size,
                                                       message,
                                                       className,
                                                       showIcon = true
                                                   }) => {
    const getIcon = () => {
        if (!showIcon) return null;

        const iconClass = "h-4 w-4 flex-shrink-0";

        switch (variant) {
            case 'success':
                return <CheckCircle className={cn(iconClass, "text-success")} />;
            case 'error':
                return <XCircle className={cn(iconClass, "text-error")} />;
            case 'warning':
                return <AlertCircle className={cn(iconClass, "text-warning")} />;
            case 'info':
            default:
                return <Info className={cn(iconClass, "text-info")} />;
        }
    };

    return (
        <div className={cn(alertVariants({ variant, size }), "shadow-lg backdrop-blur-sm", className)}>
            {getIcon()}
            <span className="flex-1 font-medium">{message}</span>
        </div>
    );
};

export { AlertMessage, alertVariants };