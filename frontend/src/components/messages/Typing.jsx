import React, { useEffect, useRef, useState } from 'react';
import { useSocketContext } from "../../context/useSocketContext.jsx";
import useGetUserById from "../../hooks/USER/USER_RELATED/useGetUserById.jsx";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar.jsx";
import { Ellipsis } from "lucide-react";
import { useLocation, useParams } from "react-router-dom";
import { useAuthContext } from "../../context/useAuthContext.jsx";
import { useCallback } from 'react';
function Typing() {
    const { socket } = useSocketContext();
    const { getUser } = useGetUserById();

    const [typingPeople, setTypingPeople] = useState([]);
    const [typingUsers, setTypingUsers] = useState([]);
    const timersRef = useRef({});

    const typingPeopleRef = useRef(typingPeople);
    useEffect(() => {
        typingPeopleRef.current = typingPeople;
    }, [typingPeople]);

    useEffect(() => {
        if (!socket) return;

        const handleIsTyping = (senderId, groupId, convId) => {
            if (!typingPeopleRef.current.some(person => person.senderId === senderId)) {
                setTypingPeople((prev) => [...prev, { senderId, groupId, convId }]);
            }

            if (timersRef.current[senderId]) {
                clearTimeout(timersRef.current[senderId]);
            }

            timersRef.current[senderId] = setTimeout(() => {
                const updated = typingPeopleRef.current.filter((person) => person.senderId !== senderId);
                typingPeopleRef.current = updated;
                setTypingPeople(updated);
                delete timersRef.current[senderId];
            }, 3000);
        };

        const handleListenToMessage = (event) => {
            const message = JSON.parse(event.data);

            if (message.event === 'isTyping') {
                handleIsTyping(message.senderId, message.groupId, message.convId);
            }
        };

        socket.addEventListener('message', handleListenToMessage);

        return () => {
            socket.removeEventListener('message', handleListenToMessage);
            Object.values(timersRef.current).forEach(clearTimeout);
            timersRef.current = {};
        };
    }, [socket]);

    useEffect(() => {
        const getUsers = async () => {
            let users = await Promise.all(typingPeople.map((user) => getUser(user.senderId)));
            let uniqueUsers = users.reduce((acc, user) => {
                if (!acc.some((usr) => usr.id === user.id)) {
                    acc.push(user);
                }
                return acc;
            }, []);
            setTypingUsers(uniqueUsers.filter(Boolean));
        };

        if (typingPeople.length > 0) {
            getUsers();
        } else {
            setTypingUsers([]);
        }
    }, [typingPeople]);

    const lastMessageRef = useRef();

    useEffect(() => {
        if (lastMessageRef?.current) {
            lastMessageRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [typingUsers]);

    const { groupId, convId } = useParams();
    const { authUser } = useAuthContext();

    const isGroup = location.pathname.includes('/group');
    const showTypingIndicator = (
        (isGroup && typingPeople.some((usr) => usr.groupId === groupId)) ||
        (!isGroup && typingPeople.some((usr) => usr.convId === convId))
    );


        
          const everyone_ids = useCallback(() => {
            if (!authUser?.user) return [];
          
            return [
              ...(authUser.user.friends || []),
              ...(authUser.user.conversations
                ?.map(c =>
                  c.participants?.filter(ptc => ptc?.id !== authUser.user.id)
                )
                .flat() || []),
              ...(authUser.user.groups
                ?.map(g =>
                  g.members?.filter(mem => mem?.id !== authUser.user.id)
                )
                .flat() || []),
            ]
              .map(u => u.id)                      // extract ids
              .filter(Boolean)                     // remove null/undefined
              .filter((v, i, arr) => arr.indexOf(v) === i); // deduplicate
          }, [authUser?.user]);
          
        
            const getShowingStatus = (user) => {
              const contacts = everyone_ids()
              if(!user?.settings?.profilePhotoVisibility){
                return true
              }
              switch(user?.settings?.profilePhotoVisibility){
                  case 'everyone':
                      return true
                  case 'contacts':
                    return contacts.includes(user.id) 
                  case 'nobody':
                    return false
              } 
            }
          
    
    return (
        showTypingIndicator && typingUsers.length > 0  && (
            <section ref={lastMessageRef} className="flex items-center justify-start !mt-6 px-4">
                <div className="w-fit flex items-center justify-center">
                    {typingUsers.map((typingUser) => (
                        <Avatar key={typingUser.id} className="w-8 h-8 mr-2">
                            <AvatarImage src={getShowingStatus(typingUser)?typingUser?.profile_pic:null} />
                            <AvatarFallback className="bg-accent text-accent-foreground text-xs">
                                {typingUser?.fullname?.[0] || 'U'}
                            </AvatarFallback>
                        </Avatar>
                    ))}
                </div>
                <div className={`relative rounded-xl gap-2 ml-2 px-4 py-2 text-[15px] shadow-md bg-[#F5F5F5] text-black bg-chat-message-received text-foreground rounded-bl-md mt-[-20px]`}>
                    <Ellipsis className={'animate-pulse text-black'} />
                </div>
            </section>
        )
    );
}

export default Typing;
