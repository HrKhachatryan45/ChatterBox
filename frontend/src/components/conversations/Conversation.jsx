import React, {useEffect, useState} from 'react';
import {Avatar, AvatarFallback, AvatarImage} from "../ui/avatar.jsx";
import {Badge} from "../ui/badge.jsx";
import {useNavigate} from "react-router-dom";
import {useSocketContext} from "../../context/useSocketContext.jsx";
import { useCallback } from 'react';
import {
    Archive,
    ArchiveRestore,
    ArchiveX,
    Download,
    Headphones,
    Image,
    MoreVertical, Phone,
    Pin,
    PinOff, Trash2,
    Video
} from "lucide-react";
import {useAuthContext} from "../../context/useAuthContext.jsx";
import {DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger} from "../ui/dropdown-menu.jsx";
import {Button} from "../ui/button.jsx";
import useArchiveConversation from "../../hooks/USER/CONVERSATION/useArchiveConversation.jsx";
import usePinConversation from "../../hooks/USER/CONVERSATION/usePinConversation.jsx";
import useUnPinConversation from "../../hooks/USER/CONVERSATION/useUnPinConversation.jsx";
import useDeleteConversation from "../../hooks/USER/CONVERSATION/useDeleteConversation.jsx";
import useRestoreConversation from "../../hooks/USER/CONVERSATION/useRestoreConversation.jsx";

function Conversation({conversation,setLeftSidebarOpen}) {

    const {authUser} = useAuthContext()
    const userId = authUser?.user?.id
    const user = conversation?.participants?.find(ptc => ptc?.id?.toString() !== userId?.toString())
    const {onlineUsers} = useSocketContext()

    let convMessages = authUser?.user?.conv_messages?.filter(msg => (msg?.receiver?.id === user?.id || msg?.receiver?.id === authUser?.user?.id) && (msg?.sender?.id == authUser?.user?.id || msg?.sender?.id == user?.id))

    let userLastActive ;
    const  date = new Date()
    if(onlineUsers.includes(user?.id) ) {
        userLastActive = 'Now'
    }

    if(!userLastActive){
        const timeDifference = date - new Date(user?.last_login); // Milliseconds
        const minutes = Math.floor(timeDifference / 60000); // Convert to minutes
        const hours = Math.floor(timeDifference / 3600000); // Convert to hours
        const days = Math.floor(timeDifference / 86400000); // Convert to days

        // Format time difference based on its magnitude
     
        if (days > 0) {
            userLastActive = `${days} day(s) ago`;
        } else if (hours > 0) {
            userLastActive = `${hours} hour(s) ago`;
        } else if (minutes > 0) {
            userLastActive = `${minutes} minute(s) ago`;
        } else {
            userLastActive = 'Just now'; // If less than a minute ago
        }
          
    }

     if(onlineUsers.includes(user.id) && (!(user?.settings?.lastSeen ?? true))){
            userLastActive = 'Recently'
        }

    const [lastMessage,setLastMessage] = useState("")

    useEffect(() => {
        let msg_d;
        const msg = convMessages[convMessages?.length - 1];
        const calls = authUser.user.calls.filter((call) => call.conversationId === conversation.id)
        const call = calls[calls.length - 1]
        let msgDate = new Date(msg?.created_at)
        let callDate = new Date(call?.created_at)


        const msg_media = msg?.media || [];

        const photos = msg_media.filter(med => med.media_type === "photo");
        const videos = msg_media.filter(med => med.media_type === "video");
        const audios = msg_media.filter(med => med.media_type === "audio");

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
            msg_d = msg.message.slice(0, 20);
        }

         if (msgDate - callDate < 0){
            msg_d = call.hostId === authUser.user.id ? 'Outgoing Call' + call.type : 'Incoming Call' + call.type
        }

        setLastMessage(msg_d);
    }, [authUser.user, conversation]);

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
        } else {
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
        authUser?.user?.conv_messages?.forEach((message) => {
            console.log(message.is_read,'yt')
           if(message.sender.id == user.id && message.receiver.id === user.id){
               if (message.is_read === '' || !message.is_read){
                   unread += 1
               }
               message?.media?.forEach(media => {
                   if(media.is_read === '' && !media.is_read){
                       unread += 1
                   }
               })
           }
        })
        setUnreadMessages(unread)

    }, [authUser?.user?.conv_messages]);

    const {archiveConversation} = useArchiveConversation()

    const handleArchiveConversation = async () => {
        await archiveConversation(conversation.id)
    }
    const {restoreConversation} = useRestoreConversation()

      const handleUnArchiveConversation = async () => {
        await restoreConversation(conversation.id)
    }

    const {pinConversation} = usePinConversation()

    const handlePinConversation = async () => {
        await pinConversation(conversation.id)
    }

    const {unPinConversation} = useUnPinConversation()

    const handleUnPinConversation = async () => {
        await unPinConversation(conversation.id)
    }

    const {deleteConversation} = useDeleteConversation()

    const handleDeleteConversation = async () => {
        await deleteConversation(conversation.id)
    }

    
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
        <div
            onClick={() =>{
                setLeftSidebarOpen(false)
                navigate('/conversation/' + conversation.id)
            }}
            key={conversation.id}
            className={`p-4 border-b border-white/10 hover:bg-white/10 ${conversation.is_pinned.includes(authUser.user.id) ? 'bg-white/10':''} cursor-pointer transition-colors group`}
        >
            <div className="flex items-start gap-3">
                <div className="relative">
                    <Avatar className="w-12 h-12">
                        <AvatarImage src={getShowingStatus(user)?user.profile_pic:null}/>
                        <AvatarFallback className="bg-white/20 text-white font-medium">
                            {user.fullname.charAt(0)}
                        </AvatarFallback>
                    </Avatar>
                    {onlineUsers.includes(user.id) && (user?.settings?.lastSeen ?? true) && (
                        <div
                            className="absolute -bottom-1 -right-1 w-4 h-4 bg-chat-online rounded-full border-2 border-chat-sidebar"></div>
                    )}
                    {onlineUsers.includes(user.id) && (!(user?.settings?.lastSeen ?? true)) && (
                    <div
                        className="absolute -bottom-1 -right-1 w-4 h-4 bg-muted rounded-full border-2 border-chat-sidebar"
                    ></div>
                    )}

                    {!onlineUsers.includes(user.id) && (
                        <div
                            className="absolute -bottom-1 -right-1 w-4 h-4 bg-muted rounded-full border-2 border-chat-sidebar"></div>
                    )}
                </div>

                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1 ">
                        <h3 className="text-white font-medium truncate relative flex items-center">
                            {user.fullname.length > 12 ?user.fullname.slice(0,10) + '...':user.fullname}
                            {conversation.is_pinned.includes(authUser.user.id) && <Pin className={'w-4 h-4 ml-2 rotate-45'}/>}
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
                    <div className="text-white/70 text-sm truncate ">
                        {lastMessage? renderLastMessage(lastMessage) :
                         <div className="flex items-center gap-2">No chats yet</div>}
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
                                   className="w-40 bg-background/95 backdrop-blur-sm border absolute xl:left-0 lg:left-0 md:left-0 sm:right-0 right-0  shadow-lg rounded-xl p-1"
                                   sideOffset={4}
                            >
                                {conversation.is_pinned.includes(authUser.user.id) ? <DropdownMenuItem
                                    onClick={(ev) => {
                                        ev.stopPropagation()
                                        handleUnPinConversation()
                                    }}
                                    className="cursor-pointer hover:bg-amber-500/10 focus:bg-amber-500/10 rounded-lg mx-1 my-0.5 transition-colors"
                                >
                                    <PinOff className="mr-3 h-4 w-4 text-amber-500" />
                                    <span className="font-medium">Unpin chat</span>
                                </DropdownMenuItem>:<DropdownMenuItem
                                    onClick={(ev) => {
                                        ev.stopPropagation()
                                        handlePinConversation()
                                    }}
                                    className="cursor-pointer hover:bg-accent/10 focus:bg-accent/10 rounded-lg mx-1 my-0.5 transition-colors"
                                >
                                    <Pin className="mr-3 h-4 w-4 text-amber-500 " />
                                    <span className="font-medium">Pin chat</span>
                                </DropdownMenuItem>}

                                 {!conversation.is_archived.includes(authUser.user.id) ? <DropdownMenuItem
                                     onClick={(ev) => {
                                         ev.stopPropagation()
                                         handleArchiveConversation()
                                     }}
                                    className="cursor-pointer hover:bg-blue-500/10 focus:bg-blue-500/10 rounded-lg mx-1 my-0.5 transition-colors"
                                >
                                    <Archive className="mr-3 h-4 w-4 text-blue-500" />
                                    <span className="font-medium">Archive chat</span>
                                </DropdownMenuItem>: <DropdownMenuItem
                                     onClick={(ev) => {
                                         ev.stopPropagation()
                                         handleUnArchiveConversation()
                                     }}
                                    className="cursor-pointer hover:bg-blue-500/10 focus:bg-blue-500/10 rounded-lg mx-1 my-0.5 transition-colors"
                                >
                                    <Archive className="mr-3 h-4 w-4 text-blue-500" />
                                    <span className="font-medium">Unarchive chat</span>
                                </DropdownMenuItem>}

                                <DropdownMenuItem
                                     onClick={(ev) => {
                                        ev.stopPropagation()
                                        handleDeleteConversation()
                                    }}
                                    className="cursor-pointerhover:bg-destructive/10 focus:bg-destructive/10 rounded-lg mx-1 my-0.5 transition-colors"
                                >
                                            <Trash2 className="mr-3 h-4 w-4 text-destructive" />
                                            <span className="font-medium cursor-pointer">Delete chat</span>
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                        </section>
                </div>
            </div>
        </div>
    );
}

export default Conversation;