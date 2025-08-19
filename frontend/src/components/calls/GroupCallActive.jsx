import React, { useState, useEffect } from 'react';
import {Mic, PhoneCall, Users, Video} from "lucide-react";
import { useAuthContext } from "../../context/useAuthContext.jsx";
import { Button } from "../ui/button.jsx";
import {useGroupCallContext} from "../../context/useGroupCallContext.jsx";

function GroupCallActive({ call,setIsInCallAlready }) {
    const { authUser } = useAuthContext();
    const [formattedDuration, setFormattedDuration] = useState('');
    const group = authUser.user.groups.find(g => g.id === call.groupId);

    const formatDuration = (seconds) => {
        console.log(seconds)
        const hrs = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        return [
            hrs.toString().padStart(2, '0'),
            mins.toString().padStart(2, '0'),
            secs.toString().padStart(2, '0')
        ].join(':');
    };

    useEffect(() => {
        let interval;
        const initializeDuration = () => {
            if (call?.duration && !isNaN(new Date(call.duration).getTime())) {
            const startTime = call.duration * 1000;

            interval = setInterval(() => {
                const currentDuration = Math.floor((new Date().getTime() - startTime) / 1000);
                console.log(currentDuration)
                setFormattedDuration(formatDuration(currentDuration));
            }, 1000);

        }
        }
        initializeDuration()
            return () => clearInterval(interval);

    }, [call?.duration]);

    const {joinGroupCall,setCallState,setPendingOffer} = useGroupCallContext()

    useEffect(() => {
      const setUpIncoming = () => {
        setCallState({
            callType: '',
            option: null,
            groupId: call.groupId,
            host: group.members.find(m => m.id === call.hostId),
            members: group.members,
            connectedUsers: [{id:call.hostId}]
        });

        setPendingOffer({
            participant_id: call.hostId,
            offer: call.offer
        });
    }
        setUpIncoming()
    }, [group,call]);



    return (
        <div className={'w-full h-fit px-3 py-2 absolute left-0 -bottom-12 z-[200] bg-gradient-to-r from-primary to-secondary flex items-center justify-between'}>
            <section className={'w-fit flex items-center justify-center space-x-1'}>
                {call.type === 'video' && <Video className="h-4 w-4 text-white" />}
                {call.type === 'voice' && <Mic className="h-4 w-4 text-white" />}
                <h2 className="text-white text-[16px]">{formattedDuration}</h2>
            </section>

            <div className={'flex items-center justify-center space-x-1 text-white'}>
                <Users className={'w-4 h-4 mr-2 '}/>
                {call.memebersLength}
                <span className={''}>Members</span>
            </div>

            <Button onClick={() => {
                localStorage.setItem('activeCall',true)
                setIsInCallAlready(true)
                joinGroupCall()
            }} variant="outline" size="lg" className="px-6 lg:px-8 w-full sm:w-auto bg-transparent border-0">
                Join Call
                <PhoneCall className={'ml-2 w-4 h-4'} />
            </Button>
        </div>
    );
}

export default GroupCallActive;
