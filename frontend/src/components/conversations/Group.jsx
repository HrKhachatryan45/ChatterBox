import React, {useEffect, useState} from 'react';
import {Avatar, AvatarFallback, AvatarImage} from "../ui/avatar.jsx";
import {useNavigate} from "react-router-dom";
import {useSocketContext} from "../../context/useSocketContext.jsx";
import {Badge} from "../ui/badge.jsx";
import {
    Archive,
    ArchiveRestore,
    Headphones,
    Image,
    LogOut,
    MoreVertical, Phone,
    Pin,
    PinOff,
    Trash2,
    Video
} from "lucide-react";
import {useAuthContext} from "../../context/useAuthContext.jsx";
import {DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger} from "../ui/dropdown-menu.jsx";
import {Button} from "../ui/button.jsx";
import usePinGroup from "../../hooks/USER/GROUP/usePinGroup.jsx";
import useUnPinGroup from "../../hooks/USER/GROUP/useUnPinGroup.jsx";
import useArchiveConversation from "../../hooks/USER/CONVERSATION/useArchiveConversation.jsx";
import useArchiveGroup from "../../hooks/USER/GROUP/useArchiveGroup.jsx";
import useLeaveGroup from "../../hooks/USER/GROUP/useLeaveGroup.jsx";
import useRestoreGroup from "../../hooks/USER/GROUP/useRestoreGroup.jsx";

function Group({group,setLeftSidebarOpen}) {

    const {authUser} = useAuthContext()
    const {onlineUsers} = useSocketContext()
    let [userLastActive,setUserLastActive] = useState('') ;
    const  date = new Date()

    let userLastLogins = []
    let lastActive;
    useEffect(() => {
        group.membersX = group.members.filter((user) => user.id != authUser.user.id)

        for (const user of group.membersX) {
            if (onlineUsers.includes(user.id) && (!(user?.settings?.lastSeen ?? true))){
                continue
            }

            if(onlineUsers.includes(user.id) ) {
                lastActive = 'Now'
                break
            }

        }

        if (!lastActive){
            for (const user of group.membersX) {

                const timeDifference = date - new Date(user.last_login); // Milliseconds
                const minutes = Math.floor(timeDifference / 60000); // Convert to minutes
                const hours = Math.floor(timeDifference / 3600000); // Convert to hours
                const days = Math.floor(timeDifference / 86400000); // Convert to days

                // Format time difference based on its magnitude
                if (days > 0) {
                    userLastLogins.push({['day']: days})
                    lastActive = `${days} day(s) ago`;
                    break
                } else if (hours > 0) {
                    userLastLogins.push({['hour']: hours})
                    lastActive = `${hours} hour(s) ago`;
                    break
                } else if (minutes > 0) {
                    userLastLogins.push({['minute']: minutes})
                    lastActive = `${minutes} minute(s) ago`;
                    break
                } else {
                    userLastLogins.push({['now']: 0})
                    lastActive = 'Just now'; // If less than a minute ago
                    break
                }
            }
        }


        if (userLastLogins.length > 0){
            for (const userLastLogin of userLastLogins) {
                if (userLastLogin['now']){
                    lastActive = 'Just Now'
                    break;
                }
                if (userLastLogin['minute']){
                    lastActive = userLastLogin['minute'] +  ' minute(s) ago';
                    break;
                }
                if (userLastLogin['hour']){
                    lastActive = userLastLogin['hour'] +  ' hour(s) ago';
                    break;
                }
                if (userLastLogin['day']){
                    lastActive = userLastLogin['day'] +  'day(s) ago';
                    break;
                }
            }
        }
        setUserLastActive(lastActive)
    }, [group, onlineUsers, authUser.user.id,date]);


    const [lastMessage,setLastMessage] = useState("")
    let groupMessages = authUser.user.group_messages.filter(msg => msg?.groupId === group.id)

    useEffect(() => {
        let msg_d;

        const msg = groupMessages[groupMessages.length - 1];
        const calls = authUser.user.calls.filter((call) => call.conversationId === group.id)
        const call = calls[calls.length - 1]
        let msgDate = new Date(msg?.created_at)
        let callDate = new Date(call?.created_at)

        // Ensure media is always an array
        const msg_media = msg?.media || [];

        // Handle multiple photos
        const photos = msg_media.filter(med => med.media_type === "photo");
        const videos = msg_media.filter(med => med.media_type === "video");
        const audios = msg_media.filter(med => med.media_type === "audio");

        // Display message based on available media
        if (photos.length > 0) {
            if (photos.length === 1){
                msg_d = `Photo`;
            }else{
                msg_d = `${photos.length} Photos`;
            }
        } else if (videos.length > 0) {
            if (videos.length === 1){
                msg_d = `Video`;
            }else{
                msg_d = `${videos.length} Videos`;
            }
        } else if (audios.length > 0) {
            if (audios.length === 1){
                msg_d = `Audio`;
            }else{
                msg_d = `${audios.length} Audios`;
            }
        } else if (msg?.message) {
            msg_d = msg.message; // Show the first 20 characters of the message
        }

        if (msgDate - callDate < 0){
            msg_d = call.hostId === authUser.user.id ? 'Outgoing Call' + call.type : 'Incoming Call' + call.type
        }


        setLastMessage(msg_d);
    }, [authUser.user, group]);

    const navigate = useNavigate()

    const renderLastMessage = (lastMessage) => {
        if (lastMessage.includes('Photo')){
            return (
                <div className="flex items-center gap-2">
                    <Image className="text-white w-4 h-4" />
                    {lastMessage}
                </div>
            );
        }else  if (lastMessage.includes('Video')){
            return (
                <div className="flex items-center gap-2">
                    <Video className="text-white w-4 h-4" />
                    {lastMessage}
                </div>
            );
        }else if (lastMessage.includes('Audio')){
            return (
                <div className="flex items-center gap-2">
                    <Headphones className="text-white w-4 h-4" />
                    {lastMessage}
                </div>
            );
        }else if(lastMessage.includes('Call')) {
              return (
                <div className="flex items-center gap-2">
                    {lastMessage.slice(13) === 'voice' ? <Phone className={'text-white w-4 h-4'}/> : <Video className={'text-white w-4 h-4'}/> }
                    {lastMessage.slice(0,13)}
                </div>
            );
        }else {
            return (
                <div className="flex items-center gap-2">
                    {lastMessage.length > 20 ?lastMessage.slice(0,20) + '...' : lastMessage}
                </div>
            );
        }

    }
    const [unreadMessages, setUnreadMessages] = useState(0);

    useEffect(() => {
        let unread = 0;
        groupMessages.forEach((message) => {
            if(message?.groupId == group.id && message.sender.id !== authUser.user.id){
                if (!message.is_read){
                    unread += 1
                }
                message?.media?.forEach(media => {
                    if(!media.is_read){
                        unread += 1
                    }
                })
            }
        })
        setUnreadMessages(unread)
    }, [authUser?.user?.group_messages]);

    const {pinGroup} = usePinGroup()

     const handlePinGroup = async () => {
        await pinGroup(group.id)
    }
    const {unPinGroup} = useUnPinGroup()


    const handleUnPinGroup = async () => {
        await unPinGroup(group.id)
    }

    const {leaveGroup} = useLeaveGroup()

    const handleLeaveGroup = async () => {
        await leaveGroup(group.id)
    }

    const {archiveGroup} = useArchiveGroup()

    const handleArchiveGroup = async () => {
        await archiveGroup(group.id)
    }
    const {restoreGroup} = useRestoreGroup()


    const handleUnArchiveGroup = async () => {
        await restoreGroup(group.id)
    }




    return (
        <div
            onClick={() => {
                setLeftSidebarOpen(false)
                navigate('/group/' + group.id)
            }}
            key={group.id}
            className="p-4 border-b border-white/10 hover:bg-white/10 cursor-pointer transition-colors group"
        >
            <div className="flex items-start gap-3">
                <div className="relative">
                    <Avatar className="w-12 h-12">
                        <AvatarImage src={group.image}/>
                        <AvatarFallback className="bg-white/20 text-white font-medium">
                            {group.name.charAt(0)}
                        </AvatarFallback>
                    </Avatar>
                </div>

                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                          <h3 className="text-white font-medium truncate relative flex items-center">
                              {group.name.length > 17 ?group.name.slice(0,14) + '...':group.name}
                              {group.is_pinned.includes(authUser.user.id) && <Pin className={'w-4 h-4 ml-2 rotate-45'}/>}
                        </h3>
                        <div className="flex items-center gap-2">
                    <span className="text-white/60 text-xs">
                      {userLastActive}
                    </span>
                            {unreadMessages > 0 && (
                            <Badge
                                className="bg-accent text-accent-foreground text-xs px-2 py-0 h-5 min-w-5 rounded-full">
                                {unreadMessages}
                            </Badge>
                            )}
                        </div>
                    </div>
                    <section className={'w-full flex items-center justify-between relative'}>
                        <div className="text-white/70 text-sm truncate">
                            {lastMessage ? renderLastMessage(lastMessage) : 'No chats yet'}
                        </div>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className={`hover:text-blue-500 top-1 z-10 h-6 w-6 p-0 opacity-100 transition-opacity bg-transparent backdrop-blur-sm hover:bg-muted  border text-white`}
                                    >
                                        <MoreVertical className="h-3 w-3" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                       className="w-40 bg-background/95 backdrop-blur-sm border absolute xl:left-0 lg:left-0 md:left-0 sm:right-0 right-0 shadow-lg rounded-xl p-1"
                                       sideOffset={4}
                                >
                                    {group.is_pinned.includes(authUser.user.id) ? <DropdownMenuItem
                                        onClick={(ev) => {
                                            ev.stopPropagation()
                                            handleUnPinGroup()
                                        }}
                                        className="cursor-pointer hover:bg-amber-500/10 focus:bg-amber-500/10 rounded-lg mx-1 my-0.5 transition-colors"
                                    >
                                        <PinOff className="mr-3 h-4 w-4 text-amber-500" />
                                        <span className="font-medium">Unpin group</span>
                                    </DropdownMenuItem>:<DropdownMenuItem
                                        onClick={(ev) => {
                                            ev.stopPropagation()
                                            handlePinGroup()
                                        }}
                                        className="cursor-pointer hover:bg-accent/10 focus:bg-accent/10 rounded-lg mx-1 my-0.5 transition-colors"
                                    >
                                        <Pin className="mr-3 h-4 w-4 text-amber-500 " />
                                        <span className="font-medium">Pin group</span>
                                    </DropdownMenuItem>}
                                     {!group.is_archived.includes(authUser.user.id) ? <DropdownMenuItem
                                         onClick={(ev) => {
                                             ev.stopPropagation()
                                             handleArchiveGroup()
                                         }}
                                        className="cursor-pointer hover:bg-blue-500/10 focus:bg-blue-500/10 rounded-lg mx-1 my-0.5 transition-colors"
                                    >
                                        <Archive className="mr-3 h-4 w-4 text-blue-500" />
                                        <span className="font-medium">Archive group</span>
                                    </DropdownMenuItem>:<DropdownMenuItem
                                         onClick={(ev) => {
                                             ev.stopPropagation()
                                             handleUnArchiveGroup()
                                         }}
                                        className="cursor-pointer hover:bg-blue-500/10 focus:bg-blue-500/10 rounded-lg mx-1 my-0.5 transition-colors"
                                    >
                                        <ArchiveRestore className="mr-3 h-4 w-4 text-blue-500" />
                                        <span className="font-medium">Unarchive group</span>
                                    </DropdownMenuItem>}

                                    <DropdownMenuItem
                                         onClick={(ev) => {
                                            ev.stopPropagation()
                                            handleLeaveGroup()
                                        }}
                                        className="cursor-pointer hover:bg-destructive/10 focus:bg-destructive/10 rounded-lg mx-1 my-0.5 transition-colors"
                                    >
                                                <LogOut className="mr-3 h-4 w-4 text-destructive" />
                                                <span className="font-medium ">Leave group</span>
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                    </section>

                </div>
            </div>
        </div>
    );
}

export default Group;