import React, { useState, useEffect } from 'react';
import {Mic, PhoneCall, Users, Video} from "lucide-react";
import { useAuthContext } from "../../context/useAuthContext.jsx";
import { Button } from "../ui/button.jsx";
import {useGroupCallContext} from "../../context/useGroupCallContext.jsx";


function GroupCallActiveSkeleton() {
    return (
        <div className={'w-full h-fit px-3 py-2 absolute left-0 -bottom-12 bg-gradient-to-r from-primary/50 to-secondary/50 flex items-center justify-between animate-pulse'}>
            <section className={'w-fit flex items-center justify-center space-x-1'}>
                <div className="xl:h-4 xl:w-4 lg:h-4 lg:w-4 md:h-3 md:w-3 sm:w-3 sm:h-3 h-3 w-3 bg-gray-300 rounded"></div>
                <div className="h-4 w-16 bg-gray-300 rounded"></div>
            </section>

            <div className={'flex items-center justify-center space-x-1'}>
                <div className="xl:h-4 xl:w-4 lg:h-4 lg:w-4 md:h-3 md:w-3 sm:w-3 sm:h-3 h-3 w-3 bg-gray-300 rounded mr-2"></div>
                <div className="h-4 w-8 bg-gray-300 rounded"></div>
                <div className="h-4 w-16 bg-gray-300 rounded"></div>
            </div>

            <div className="h-8 w-20 bg-gray-300 rounded"></div>
        </div>
    );
}

function GroupCallActive({ call,setIsInCallAlready }) {
    const { authUser } = useAuthContext();
    const [formattedDuration, setFormattedDuration] = useState('');
    const group = authUser.user.groups.find(g => g.id === call.groupId);
    const [isLoading, setIsLoading] = useState(true);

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
                setIsLoading(false)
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


     if (isLoading || !formattedDuration || !group) {
        return <GroupCallActiveSkeleton />;
    }


    return (
        <div className={'w-full h-fit px-3 py-2 absolute left-0 -bottom-12 z-20  bg-gradient-to-r from-primary to-secondary flex items-center justify-between'}>
            <section className={'w-fit flex items-center justify-center space-x-1'}>
                {call.type === 'video' && <Video className="xl:h-4 xl:w-4 lg:h-4 lg:w-4 md:h-3 md:w-3 sm:w-3 sm:h-3 h-3 w-3 text-white" />}
                {call.type === 'voice' && <Mic className="xl:h-4 xl:w-4 lg:h-4 lg:w-4 md:h-3 md:w-3 sm:w-3 sm:h-3 h-3 w-3 text-white" />}
                <h2 className="text-white xl:text-[16px] lg:text-[16px] md:text-[14px] sm:text-[12px] text-[12px]">{formattedDuration}</h2>
            </section>

            <div className={'flex items-center justify-center xl:text-[16px] lg:text-[15px] md:text-[13px] sm:text-[12px] text-[10px] space-x-1 text-white'}>
                <Users className={'xl:h-4 xl:w-4 lg:h-4 lg:w-4 md:h-3 md:w-3 sm:w-3 sm:h-3 h-3 w-3 mr-2 '}/>
                {call.memebersLength}
                <span className={''}>Members</span>
            </div>

            <Button onClick={() => {
                localStorage.setItem('activeCall',true)
                setIsInCallAlready(true)
                joinGroupCall()
            }} variant="outline" size="lg" className="!px-2 md:px-4 sm:px-6  xl:px-6 lg:px-8  xl:text-[14px] lg:text-[14px] md:text-[12px] sm:text-[12px] text-[10px]  w-auto bg-transparent border-0">
                Join Call
                <PhoneCall className={'ml-2 xl:h-4 xl:w-4 lg:h-4 lg:w-4 md:h-3 md:w-3 sm:w-3 sm:h-3 h-3 w-3'} />
            </Button>
        </div>
    );
}

export default GroupCallActive;
