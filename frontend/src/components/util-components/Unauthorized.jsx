import { ShieldX, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

function Unauthorized() {
    return (
        <div className="flex-1 flex flex-col items-center justify-center bg-background p-8">
            <div className="flex flex-col items-center text-center max-w-md mx-auto">
                {/* Unauthorized Icon */}
                <div className="w-24 h-24 bg-destructive/10 rounded-full flex items-center justify-center mb-6">
                    <ShieldX className="w-12 h-12 text-destructive" />
                </div>

                {/* Error Message */}
                <h2 className="text-2xl lg:text-3xl font-semibold text-foreground mb-3">
                    Access Denied
                </h2>

                <p className="text-lg text-muted-foreground mb-6">
                    You don't have permission to view this conversation or group.
                </p>

                {/* Back Button */}
                <Button
                    variant="outline"
                    className="flex items-center gap-2"
                    onClick={() => window.history.back()}
                >
                    <ArrowLeft className="w-4 h-4" />
                    Go Back
                </Button>
            </div>
        </div>
    );
}
export default Unauthorized