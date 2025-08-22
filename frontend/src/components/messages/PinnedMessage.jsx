import React from 'react';
import { Pin, X } from 'lucide-react';
import { Button } from "../ui/button.jsx";

const PinnedMessage = ({ pinnedMessage, onClose, onScrollToMessage,messages }) => {
  if (!pinnedMessage) return null;
        let index = messages.findIndex((msg) => msg.id === pinnedMessage.id)

  const handleScrollToMessage = () => {
    if (onScrollToMessage) {
      onScrollToMessage(index);
    }
  };

  return (
    <div className=" z-20 bg-gradient-to-r h-full from-primary/10 to-accent/10 backdrop-blur-sm border-b border-primary/20 animate-fade-in">
      <div className="flex items-center h-full gap-3 px-4 py-3">
        <Pin className="h-4 w-4 text-primary flex-shrink-0" />
        <div
          className="flex-1 cursor-pointer hover:bg-primary/5 rounded-lg px-2 py-1 transition-colors"
          onClick={handleScrollToMessage}
        >
          <p className="text-sm font-medium text-primary">Pinned Message #{pinnedMessage.index + 1}</p>
          <p className="text-xs text-muted-foreground truncate">
            {pinnedMessage.message || 'Media message'}
          </p>
        </div>
        {onClose && (
          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0 hover:bg-primary/10"
            onClick={onClose}
          >
            <X className="h-3 w-3" />
          </Button>
        )}
      </div>
    </div>
  );
};

export default PinnedMessage;