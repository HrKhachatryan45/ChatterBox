import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar.jsx";
import { Button } from "../ui/button.jsx";
import { Info, Phone, Video } from "lucide-react";
import { useAuthContext } from "../../context/useAuthContext.jsx";
import { useSocketContext } from "../../context/useSocketContext.jsx";
import { useParams } from "react-router-dom";
import { useGroupCallContext } from "../../context/useGroupCallContext.jsx";
import GroupCallActive from "../calls/GroupCallActive.jsx";

function GroupInfo({ setRightOpen, rightOpen }) {
    const { authUser } = useAuthContext();
    const { onlineUsers } = useSocketContext();
    const { groupId } = useParams();
    const group = authUser.user.groups.find((groupX) => groupX.id == groupId);
    const { triggerOutgoingGroupCall } = useGroupCallContext();
    const { socket } = useSocketContext();

    const [isInCallAlready, setIsInCallAlready] = useState(!!localStorage.getItem('activeCall'));
    const [activeCall, setActiveCall] = useState(null);
    const callCheckIntervalRef = useRef(null);

    let onlineGroupMembers = 0;
    for (const member of group.members) {
        if (onlineUsers.includes(member.id) && (!(member?.settings?.lastSeen ?? true))){
            continue
        }
        if (onlineUsers.includes(member.id) && member.id != authUser.user.id) {
            onlineGroupMembers += 1;
        }
    }

    const checkCurrentGroupCall = useCallback(() => {
        if (!socket || isInCallAlready) return;

        socket.send(JSON.stringify({
            'event': 'current-group-call-get',
            'group_id': groupId
        }));
    }, [socket, isInCallAlready, groupId]);

    const handleListenToSocketMessages = useCallback((event) => {
        try {
            const message = JSON.parse(event.data);
            if (message.event === 'groupCallUpdate' && message.action === 'activeGroupCall') {
                const activeCallX = message.data.activeCall;
                setActiveCall(activeCallX);
            }
        } catch (error) {
            console.error('Error parsing socket message:', error);
        }
    }, []);

    useEffect(() => {
        if (!socket) return;
        socket.addEventListener('message', handleListenToSocketMessages);
        return () => {
            socket.removeEventListener('message', handleListenToSocketMessages);
        };
    }, [socket, handleListenToSocketMessages]);

    useEffect(() => {
        const handleStorageChange = (e) => {
            if (e.key === 'activeCall') {
                const newCallState = !!e.newValue;
                setIsInCallAlready(newCallState);
                if (!newCallState && socket) {
                    checkCurrentGroupCall();
                }
            }
        };

        window.addEventListener('storage', handleStorageChange);

        const handleCustomStorageChange = (e) => {
           setTimeout(() => {
        if (e.detail.key === 'activeCall') {
                setIsInCallAlready(!!e.detail.newValue);
                if (!e.detail.newValue && socket) {
                    checkCurrentGroupCall();
                }
            }
           },3000)
        };

        window.addEventListener('customStorageChange', handleCustomStorageChange);

        return () => {
            window.removeEventListener('storage', handleStorageChange);
            window.removeEventListener('customStorageChange', handleCustomStorageChange);
        };
    }, [socket, checkCurrentGroupCall]);

    useEffect(() => {
        const originalSetItem = localStorage.setItem;

        localStorage.setItem = function(key, value) {
            const event = new CustomEvent('customStorageChange', {
                detail: { key, newValue: value, oldValue: localStorage.getItem(key) }
            });
            window.dispatchEvent(event);
            return originalSetItem.apply(this, arguments);
        };

        const originalRemoveItem = localStorage.removeItem;

        localStorage.removeItem = function(key) {
            const event = new CustomEvent('customStorageChange', {
                detail: { key, newValue: null, oldValue: localStorage.getItem(key) }
            });
            window.dispatchEvent(event);
            return originalRemoveItem.apply(this, arguments);
        };

        return () => {
            localStorage.setItem = originalSetItem;
            localStorage.removeItem = originalRemoveItem;
        };
    }, []);

    useEffect(() => {
        if (isInCallAlready) {
            if (callCheckIntervalRef.current) {
                clearInterval(callCheckIntervalRef.current);
                callCheckIntervalRef.current = null;
            }
            return;
        }

        if (socket && !callCheckIntervalRef.current) {
            checkCurrentGroupCall();

            const interval = setInterval(checkCurrentGroupCall, 5000);
            callCheckIntervalRef.current = interval;

            return () => {
                clearInterval(interval);
                callCheckIntervalRef.current = null;
            };
        }
    }, [socket, isInCallAlready, checkCurrentGroupCall]);

    useEffect(() => {
        return () => {
            if (callCheckIntervalRef.current) {
                clearInterval(callCheckIntervalRef.current);
            }
        };
    }, []);

    return (
        <div className={`p-4 border-b border-border bg-card relative group-info`}>
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Avatar className="xl:w-12 lg:w-12 md:w-12 sm:w-12 w-10  xl:h-12 lg:h-12 md:h-12 sm:h-12 h-10">
                        <AvatarImage src={group.image}/>
                        <AvatarFallback className="bg-primary text-primary-foreground">
                            {group.name.charAt(0)}
                        </AvatarFallback>
                    </Avatar>
                    <div>
                        {/* <h2 className="font-semibold text-foreground">{group.name}</h2> */}
                                   <h2 className="flex-1 min-w-0 font-semibold text-foreground hidden sm:flex md:flex lg:flex xl:flex">
                        {group.name}
                        </h2>

                         <h2 className="flex-1 min-w-0 font-semibold text-foreground xl:hidden lg:hidden md:hidden sm:hidden flex">
                                {group.name.length > 17 ? group.name.slice(0,14)+'...':group.name}
                            </h2>
                        <div className="text-sm text-muted-foreground">
                            {onlineGroupMembers == 0 ?
                                <p>Offline</p> :
                                <section className={'flex items-center'}>
                                    <p>{onlineGroupMembers + ' online'}</p>
                                    <section className={'w-2 h-2 ml-1 mt-[2px] rounded-full bg-green-400'}></section>
                                </section>
                            }
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        onClick={() =>{
                            if (activeCall) return
                            triggerOutgoingGroupCall(group, 'voice')

                        }}
                        variant="ghost"
                        size="sm"
                        className={`text-muted-foreground hover:text-foreground ${!activeCall?'':'cursor-not-allowed text-[#d3d3d3]'}`}
                    >
                        <Phone className="w-4 h-4"/>
                    </Button>
                    <Button
                        onClick={() =>{
                            if (activeCall) return
                            triggerOutgoingGroupCall(group, 'video')
                        }}
                        variant="ghost"
                        size="sm"
                        className={`text-muted-foreground hover:text-foreground ${!activeCall?'':'cursor-not-allowed text-[#d3d3d3]'}`}
                    >
                        <Video className="w-4 h-4"/>
                     </Button>
                    <Button
                        onClick={() => setRightOpen((prev) => !prev)}
                        variant="ghost"
                        size="sm"
                        className={`text-muted-foreground ${rightOpen ? 'text-foreground bg-accent' : ''} hover:text-foreground`}
                    >
                        <Info className="w-4 h-4"/>
                    </Button>
                </div>
            </div>

            {activeCall && !isInCallAlready && (
                <GroupCallActive
                    setIsInCallAlready={setIsInCallAlready}
                    call={activeCall}
                />
            )}
        </div>
    );
}

export default GroupInfo;