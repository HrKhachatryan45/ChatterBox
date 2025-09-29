import MessageInput from '@/components/messages/MessageInput'
import { useRef } from 'react';
import {useAuthContext} from "@/context/useAuthContext";
import {useLocation, useParams} from "react-router-dom";
import UserInfo from './UserInfo'
import GroupInfo from './GroupInfo'
import Messages from "../messages/Messages.jsx";
import {ScrollArea} from "../ui/scroll-area.jsx";

function ChatMain({setRightSideBarOpen,rightOpen}) {
    const {authUser} = useAuthContext()
    const location = useLocation()
    const isGroup = location.pathname.includes('group')
    const {groupId, convId} = useParams()
    const group = authUser.user?.groups.find((group) => group.id === groupId)
    const conv = authUser.user.conversations.find((conv) => conv.id == convId);

    let groupMessages = [...authUser.user.group_messages.filter(msg => msg?.groupId === groupId),...authUser.user.calls.filter((call) => call.groupId === groupId)]
    let receiver = conv?.participants?.find(user => user.id !== authUser.user.id )
    let convMessages =[...authUser?.user?.conv_messages?.filter(msg => (msg?.receiver?.id === receiver?.id || msg?.receiver?.id === authUser?.user?.id) && (msg?.sender?.id == authUser?.user?.id || msg?.sender?.id == receiver?.id)),
        ...authUser.user.calls.filter((call) => call.conversationId === convId)]


    const scrollHandlerRef = useRef(null)    
    const parentContainerRef = useRef(null)
    return (
        <div className="flex-1 flex flex-col h-full relative ">
            {isGroup ? <GroupInfo setRightOpen={setRightSideBarOpen} rightOpen={rightOpen}/> : <UserInfo setRightOpen={setRightSideBarOpen} rightOpen={rightOpen}/>}
            <ScrollArea
            ref={parentContainerRef}
              onScrollCapture={(e) => {
                if (scrollHandlerRef.current) {
                scrollHandlerRef.current(e); // call child's handler
                }
             }}
                style={isGroup ? group?.wallpaper && {background: `url('${group.wallpaper}')`} : conv?.wallpaper && {background: `url('${conv.wallpaper}')`}}
                className={`w-full h-full  space-y-4 ${isGroup ? group?.wallpaper_gradient ? group?.wallpaper_gradient : '' : conv?.wallpaper_gradient ? conv?.wallpaper_gradient : ''}`}>
                {isGroup ? <Messages parentContainerRef={parentContainerRef}  registerScrollHandler={(fn) => scrollHandlerRef.current = fn} messages={groupMessages} /> : <Messages parentContainerRef={parentContainerRef}  registerScrollHandler={(fn) => scrollHandlerRef.current = fn} messages={convMessages}/> }
            </ScrollArea>
            <MessageInput/>
        </div>
    );
}

export default ChatMain