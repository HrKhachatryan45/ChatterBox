import React, {useEffect, useState} from 'react';
import {
    Video,
     Image, Headphones
} from "lucide-react";
import {useCallback} from "react";
import {AvatarImage,AvatarFallback,Avatar} from "../ui/avatar.jsx";
import {Badge} from "../ui/badge.jsx";
import {useSocketContext} from "../../context/useSocketContext.jsx";
import {useAuthContext} from "../../context/useAuthContext.jsx";
import {Checkbox} from "../ui/checkbox.jsx";
import {useNavigate} from "react-router-dom";

function GroupAndChatDisplay({group,conversation,handleChatToggle,selectedItems,isFromSettings,exportChat}) {
    const isGroup = group ? true : false
    const {authUser} = useAuthContext()

    const user =  conversation?.participants?.find(ptc => ptc?.id?.toString() !== authUser.user.id.toString())
    const {onlineUsers} = useSocketContext()

     const [lastMessage,setLastMessage] = useState("")
     let messages = isGroup ? authUser.user.group_messages?.filter((msg) => msg.groupId === group.id) : authUser.user.conv_messages?.filter((msg) => msg.conversationId === conversation.id);
    useEffect(() => {
        let msg_d;
        const msg = messages[messages?.length - 1];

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
            msg_d = msg.message.slice(0, 20); // Show the first 20 characters of the message
        }

        setLastMessage(msg_d);
    }, [authUser.user, conversation,group]);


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
        }else {
            return (
                <div className="flex items-center gap-2">
                    {lastMessage.length > 20 ?lastMessage.slice(0,20) + '...' : lastMessage}
                </div>
            );
        }

    }

    const navigate = useNavigate()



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
            onClick={() => isFromSettings ?? false ? exportChat(isGroup?{'group_id':group.id,'type':'group'}:{'conv_id':conversation.id,'type':'conv'}):navigate(isGroup?'/group/' + group.id :'/conversation/' + conversation.id)}
            key={isGroup?group.id:conversation.id}
            className="p-4 rounded-lg border border-border hover:bg-[#9ca4b433] transition-colors group cursor-pointer"
        >
                <div className="flex items-center gap-4">
                    <div className="relative">
                        <Avatar className="w-12 h-12" >
                            <AvatarImage src={isGroup?group.image:getShowingStatus(user)?user.profile_pic:null}/>
                            <AvatarFallback
                                className="bg-primary text-primary-foreground font-medium">
                                {isGroup?group.name.charAt(0):user.fullname.charAt(0)}
                            </AvatarFallback>
                        </Avatar>
                        {!isGroup && (onlineUsers.includes(user.id) && ((user?.settings?.lastSeen ?? true)))  && (
                            <div
                                className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-background"></div>
                        )}
                    </div>

                    <section className={'w-full flex items-center justify-between'}>
                        <div className="w-fit">
                        <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-medium text-foreground truncate">
                                {isGroup?group.name:user.fullname}
                            </h3>

                        </div>
                           {lastMessage? renderLastMessage(lastMessage) :
                             <div className="flex items-center gap-2 text-sm text-muted-foreground truncate mb-1">No chats yet</div>}
                            <div className={'flex items-center justify-start space-x-2 '}>
                                <Badge variant='secondary'  className="text-xs hover:bg-secondary">
                                    {messages.length} messages
                                </Badge>
                                {isGroup &&  <Badge variant="outline" className="text-xs ">
                                    Group
                                </Badge>}
                            </div>
                    </div>
                     {!(isFromSettings ?? false) && <div className="flex items-center gap-2">
                                <Checkbox onClick={(ev) => ev.stopPropagation()} checked={isGroup?selectedItems.some(chat => chat.id === group.id):selectedItems.some(chat => chat.id === conversation.id)} onCheckedChange={() => handleChatToggle(isGroup?group.id:conversation.id,isGroup?'group':'conversation')} />
                     </div>}
                    </section>
                </div>
        </div>
    );
}

export default GroupAndChatDisplay;