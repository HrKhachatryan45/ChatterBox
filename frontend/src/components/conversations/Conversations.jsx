import {CircleOff, MessageCircle} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {useAuthContext} from "@/context/useAuthContext";
import SearchAndGroup from './SearchAndGroup.jsx'
import {useEffect, useState} from "react";
import Conversation from './Conversation.jsx'
import Group from "./Group.jsx";



function Conversations({onToggleNav}) {
  const {authUser} = useAuthContext()
  const [conversations,setConversations] = useState([])
  const [searchQuery,setSearchQuery] = useState('')

  useEffect(() => {
    // Ensure we safely handle undefined or null values
    const conversationsArray = [
      ...(authUser.user?.conversations || []),
      ...(authUser.user?.groups || []),

    ];
    let h = []
    const filteredConversations = conversationsArray.filter((conv) => {
      // Check if conversation or group exists before proceeding
      if (!conv) return false;

      const participantsMatch = conv?.participants?.some((ptc) =>
          ptc?.fullname.toLowerCase().startsWith(searchQuery.toLowerCase())
      );

      const groupNameMatch = conv?.name?.toLowerCase().startsWith(searchQuery.toLowerCase());

      const isNotArchived = !conv.is_archived.includes(authUser.user.id)

      return ( participantsMatch || groupNameMatch ) && isNotArchived;
    }).sort((a,b) => {
      let msg_typePrev = a.members ? 'group_messages' : 'conv_messages'
      let msg_tPrev = a.members ? 'groupId' : 'conversationId'
      let lastMessagesPrev = authUser.user[msg_typePrev].filter((msg) => msg[msg_tPrev] === a.id)
      let lastMessagePrev = lastMessagesPrev[lastMessagesPrev.length - 1]

      let msg_tNext = b.members ? 'groupId' : 'conversationId'
      let msg_typeNext = b.members ? 'group_messages' : 'conv_messages'
      let lastMessagesNext = authUser.user[msg_typeNext].filter((msg) => msg[msg_tNext] === b.id)
      let lastMessageNext = lastMessagesNext[lastMessagesNext.length - 1]

      return new Date(lastMessageNext?.created_at) - new Date(lastMessagePrev?.created_at)

    }).reduce((acc,conv) => {
      if(conv.is_pinned.includes(authUser.user.id)){
          acc.pinned.push(conv)
      }else {
        acc.other.push(conv)
      }
        return acc

    },{pinned:[],other:[]})

    setConversations([...filteredConversations.pinned,...filteredConversations.other]);
  }, [authUser?.user, searchQuery]);

  return (
    <div className="w-[340px] h-full bg-gradient-to-b from-chat-sidebar to-chat-sidebar-hover border-r border-primary/20 flex flex-col">
      {/* Header */}

      <div className="p-4 border-b border-primary/20">

        <div className="flex items-center gap-3 mb-4">
          <Button
            variant="ghost"
            onClick={onToggleNav}
            size="sm"
            className="w-10 h-10 p-0 bg-white/10 hover:bg-white/20 rounded-full"
          >
            <MessageCircle className="w-5 h-5 text-white" />
          </Button>

          <h1 className="text-white font-semibold text-lg">Messages</h1>
        </div>
        
        {/* Search */}
        <SearchAndGroup setSearchQuery={setSearchQuery} />

      </div>

      <div className="flex-1 overflow-y-auto">
        {Array.isArray(conversations) && conversations.length > 0 ? (
            conversations.map((conv, index) => (
                conv.admin ? <Group key={index} group={conv} /> : <Conversation key={index} conversation={conv} />
            ))
        ) : (
            <div className={'w-full h-fit flex justify-center'}>
              <p className={'text-white ml-5 mt-2 flex items-center'}>No conversations found.<CircleOff className={'w-3 h-3 text-white ml-3'}/>
            </p>

            </div>
        )}
      </div>
    </div>
  );
}
export default Conversations