import React, { useEffect, useState, useRef } from 'react';
import { useSocketContext } from "../../context/useSocketContext.jsx";
import { useGroupCallContext } from "../../context/useGroupCallContext.jsx";

function CallDurationGroup({ callType }) {
    const [duration, setDuration] = useState('00:00');
    const [hasActiveCall, setHasActiveCall] = useState(false);
    const { socket } = useSocketContext();
    const { callState } = useGroupCallContext();

    const callStartTimeRef = useRef(null);
    const durationIntervalRef = useRef(null);

    const formatDuration = (milliseconds) => {
        const seconds = Math.floor(milliseconds / 1000);
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const remainingSeconds = seconds % 60;

        return (hours === 0 ? '' : `${hours.toString().padStart(2, '0')}:`) +
            `${minutes.toString().padStart(2, '0')}:` +
            `${remainingSeconds.toString().padStart(2, '0')}`;
    };

    // Fetch current call data
    useEffect(() => {
        if (!socket || !callState?.groupId) return;

        socket.send(JSON.stringify({
            'event': 'current-group-call-get',
            'group_id': callState.groupId
        }));

        return () => {
            setHasActiveCall(false);
        };
    }, [socket, callState?.groupId]);

    // Handle socket messages
    useEffect(() => {
        if (!socket) return;

        const handleListenToSocketMessages = (event) => {
            try {
                const message = JSON.parse(event.data);
                if (message.event === 'groupCallUpdate' && message.action === 'activeGroupCall') {
                    const activeCallX = message.data.activeCall;

                    if (activeCallX) {
                        // Convert the Unix timestamp (seconds) to milliseconds
                        callStartTimeRef.current = activeCallX.duration * 1000;
                        setHasActiveCall(true);
                        // Immediately update the duration display
                        const elapsed = Date.now() - callStartTimeRef.current;
                        setDuration(formatDuration(elapsed));
                    }
                }
            } catch (error) {
                console.error('Error parsing socket message:', error);
            }
        };

        socket.addEventListener('message', handleListenToSocketMessages);
        return () => {
            socket.removeEventListener('message', handleListenToSocketMessages);
        };
    }, [socket]);


    // Timer logic
    useEffect(() => {
        // Clear any existing interval
        if (durationIntervalRef.current) {
            clearInterval(durationIntervalRef.current);
        }

        if (callType === 'active' && hasActiveCall && callStartTimeRef.current) {
            // Start updating every second
            durationIntervalRef.current = setInterval(() => {
                const elapsed = Date.now() - callStartTimeRef.current;
                setDuration(formatDuration(elapsed));
            localStorage.setItem('callDGroup', formatDuration(elapsed));

            }, 1000);
        } else {
            // Save duration when call ends
        }

        return () => {
            // Cleanup on unmount
            if (durationIntervalRef.current) {
                clearInterval(durationIntervalRef.current);
                // localStorage.setItem('callDGroup', duration);
            }
        };
    }, [callType, hasActiveCall]);

    return (
        <p className="text-md font-medium text-foreground">
            {duration}
        </p>
    );
}

export default CallDurationGroup;