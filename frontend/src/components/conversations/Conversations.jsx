import {CircleOff, MessageCircle} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {useAuthContext} from "@/context/useAuthContext";
import SearchAndGroup from './SearchAndGroup.jsx'
import {useEffect, useState} from "react";
import Conversation from './Conversation.jsx'
import Group from "./Group.jsx";
import {Tabs, TabsContent, TabsList, TabsTrigger} from "../ui/tabs.jsx";
import {ScrollArea, ScrollBar} from "../ui/scroll-area.jsx";
import {ScrollAreaThumb} from "@radix-ui/react-scroll-area";



function Conversations({setLeftSidebarOpen}) {
  const {authUser} = useAuthContext()
  const [conversations,setConversations] = useState([])
  const [searchQuery,setSearchQuery] = useState('')
  const [activeTab,setActiveTab] = useState('current')
  useEffect(() => {
    const conversationsArray = [
      ...(authUser.user?.conversations || []),
      ...(authUser.user?.groups || []),

    ];
    const filteredConversations = conversationsArray.filter((conv) => {
      if (!conv) return false;

      const participantsMatch = conv?.participants?.some((ptc) =>
          ptc?.fullname.toLowerCase().startsWith(searchQuery.toLowerCase())
      );

      const groupNameMatch = conv?.name?.toLowerCase().startsWith(searchQuery.toLowerCase());

      const chatTypeMatch = activeTab === 'current' && !conv.is_archived.includes(authUser.user.id) ||
       activeTab === 'archived' && conv.is_archived.includes(authUser.user.id)


      return ( participantsMatch || groupNameMatch ) && chatTypeMatch;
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
  }, [authUser?.user, searchQuery,activeTab]);

  return (
    <div className="xl:w-[340px] lg:w-[340px] md:w-[340px] sm:w-[300px] w-[320px] h-full bg-gradient-to-b from-chat-sidebar to-chat-sidebar-hover border-r border-primary/20 flex flex-col">
      <div className="p-4 border-b border-primary/20">
        <div className="flex items-center gap-3 mb-4">
          <Button
            variant="ghost"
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

      <Tabs value={activeTab} onValueChange={setActiveTab}>
         <TabsList className="flex items-center justify-between w-full bg-transparent">
            <TabsTrigger value="current" className={'w-[48%] h-[35px] data-[state=active]:bg-accent data-[state=active]:text-white text-white'}>Active</TabsTrigger>
            <TabsTrigger value="archived" className={'w-[48%] h-[35px] data-[state=active]:bg-accent data-[state=active]:text-white text-white'}>Archived</TabsTrigger>
          </TabsList>

      <div className="flex-1">
        <TabsContent value={activeTab}>
          {Array.isArray(conversations) && conversations.length > 0 ?
           <ScrollArea scrollbar={'conv_scr'} className={' h-[calc(100vh-200px)]'} >
             { conversations.map((conv, index) => (
                conv.admin ? <Group setLeftSidebarOpen={setLeftSidebarOpen} key={index} group={conv} /> : <Conversation setLeftSidebarOpen={setLeftSidebarOpen} key={index} conversation={conv} />
            ))}
           </ScrollArea>
         : (
            <div className={'w-full h-fit flex justify-center'}>
              <p className={'text-white ml-5 mt-2 flex items-center'}>No conversations found.<CircleOff className={'w-3 h-3 text-white ml-3'}/>
            </p>

            </div>
        )}
        </TabsContent>
      </div>
      </Tabs>

    </div>
  );
}
export default Conversations