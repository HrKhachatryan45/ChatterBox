import { cn } from "@/lib/utils.js";

interface LoaderProps {
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  variant?: "default" | "minimal" | "pulse";
}

export const Loader = ({ className, size = "lg", variant = "default" }: LoaderProps) => {
  const sizeClasses = {
    sm: "w-8 h-8",
    md: "w-12 h-12",
    lg: "w-16 h-16",
    xl: "w-24 h-24"
  };

  if (variant === "minimal") {
    return (
      <div className={cn("flex items-center justify-center", className)}>
        <div className={cn(
          "animate-spin rounded-full border-2 border-primary/20 border-t-primary",
          sizeClasses[size]
        )} />
      </div>
    );
  }

  if (variant === "pulse") {
    return (
      <div className={cn("flex items-center justify-center", className)}>
        <div className={cn(
          "bg-primary rounded-full animate-pulse",
          sizeClasses[size]
        )} />
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col items-center justify-center gap-6 p-8", className)}>
      {/* Main spinning loader */}
      <div className="relative">
        <div className={cn(
          "animate-spin rounded-full border-4 border-primary/20 border-t-primary",
          sizeClasses[size]
        )} />
        <div className={cn(
          "absolute inset-2 animate-spin rounded-full border-2 border-primary/10 border-r-primary/50",
          "animation-delay-150"
        )} style={{ animationDirection: "reverse", animationDuration: "1.5s" }} />
      </div>

      {/* Pulsing dots */}
      <div className="flex gap-2">
        <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
        <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
        <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
      </div>

      {/* Loading text */}
      <div className="text-center">
        <p className="text-foreground font-medium mb-1">Loading...</p>
        <p className="text-muted-foreground text-sm">Please wait while we prepare everything</p>
      </div>

      {/* Background glow effect */}
      <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5 rounded-full blur-xl -z-10" />
    </div>
  );
};

// Full screen loader component
export const FullScreenLoader = ({ className }: { className?: string }) => {
  return (
    <div className={cn(
      "fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50",
      className
    )}>
      <div className="bg-card border border-border rounded-lg shadow-lg p-8">
        <Loader size="xl" />
      </div>
    </div>
  );
};

// Page loader component
export const PageLoader = ({ className }: { className?: string }) => {
  return (
    <div className={cn(
      "flex-1 flex items-center justify-center min-h-[400px] bg-background",
      className
    )}>
      <Loader size="lg" />
    </div>
  );
};