import { cn } from "@/lib/utils";

const FullScreenLoader = ({ className, ...props }) => {
  return (
    <div
      className={cn(
        " w-screen h-screen z-[9999999] fixed top-0 left-0  bg-gradient-to-br from-background via-background/98 to-background/95 backdrop-blur-sm",
        "flex flex-col items-center space-y-[30px] justify-center overflow-hidden",
        className
      )}
      {...props}
    >
      <div className={'w-fit flex items-center justify-center mb-[20px]'}>
        <img src={'/images/icon.svg'} className={'w-10 h-10 '}/>
        <h1 className="text-lg lg:text-xl font-bold ml-2">ChatterBox</h1>
      </div>

      {/* Background gradient effect */}
      <div className=" bg-gradient-to-r from-primary/5 via-accent/10 to-primary/5 opacity-50" />
      {/* Main loader container */}
      <div className="relative flex items-center justify-center">
        {/* Outer loader - largest */}
        <div className="absolute w-32 h-32 rounded-full border-4 border-primary/20 border-t-primary animate-spin"
             style={{ animationDuration: '3s' }} />

        {/* Middle loader - medium */}
        <div className="absolute w-20 h-20 rounded-full border-3 border-accent/30 border-r-accent animate-spin"
             style={{ animationDuration: '2s', animationDirection: 'reverse' }} />

        {/* Inner loader - smallest */}
        <div className="absolute w-12 h-12 rounded-full border-2 border-muted-foreground/40 border-b-muted-foreground animate-spin"
             style={{ animationDuration: '1.5s' }} />

        {/* Center pulse effect */}
        <div className="w-6 h-6 bg-gradient-to-r from-primary to-accent rounded-full animate-pulse shadow-lg" />

        {/* Floating particles */}
        <div className="absolute w-2 h-2 bg-primary rounded-full animate-bounce opacity-70"
             style={{ top: '-40px', left: '20px', animationDelay: '0s' }} />
        <div className="absolute w-1.5 h-1.5 bg-accent rounded-full animate-bounce opacity-60"
             style={{ top: '30px', right: '-30px', animationDelay: '0.5s' }} />
        <div className="absolute w-2 h-2 bg-primary/80 rounded-full animate-bounce opacity-50"
             style={{ bottom: '-35px', left: '-25px', animationDelay: '1s' }} />
        <div className="absolute w-1 h-1 bg-muted-foreground rounded-full animate-bounce opacity-40"
             style={{ top: '-20px', right: '30px', animationDelay: '1.5s' }} />
      </div>

      {/* Loading text */}
      <div className="text-center !mt-[80px]">
        <p className="text-sm text-muted-foreground opacity-80">Please wait while we prepare everything</p>
      </div>

      {/* Glow effects */}
      <div className="absolute inset-0 bg-gradient-radial from-primary/10 via-transparent to-transparent opacity-30 blur-3xl" />
    </div>
  );
};

export default FullScreenLoader;