import { User } from "lucide-react";

function WelcomeScreen({ username  }) {
    return (
        <div className="flex-1 flex flex-col items-center justify-center bg-background p-8">
            <div className="flex flex-col items-center text-center max-w-full mx-auto">
                {/* Chat Icon */}
                <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mb-6">
                    <div className="w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center">
                        <User className="w-6 h-6 text-primary" />
                    </div>
                </div>

                {/* Welcome Message */}
                <h2 className="text-lg sm:text-xl md:text-2xl lg:text-3xl xl:text-3xl font-semibold text-foreground mb-3">
                    Welcome to ChatterBox, {username}
                </h2>

                <p className="xl:text-lg lg:text-lg md:text-md sm:text-md text-sm text-muted-foreground">
                    Select a conversation or group to start chatting!
                </p>
            </div>
        </div>
    );
}
export default WelcomeScreen