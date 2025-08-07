import {useEffect, useState} from "react";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import  NavigationSidebar from "@/components/util-components/NavigationSidebar";
import  Conversations from "@/components/conversations/Conversations";
import  ChatMain from "@/components/chat/ChatMain.jsx";
import {useAuthContext} from "@/context/useAuthContext";
import WelcomeScreen from '@/components/util-components/WelcomeScreen'
import Unauthorized from '@/components/util-components/Unauthorized'
import UserSidebar from '@/components/chat/UserSidebar'
import GroupSidebar from '@/components/chat/GroupSidebar'
import {Navigate, useLocation, useNavigate, useParams} from "react-router-dom";
import useGetConversation from "../../hooks/USER/CONVERSATION/useGetConversation.jsx";
import useGetGroup from "../../hooks/USER/GROUP/useGetGroup.jsx";

const Index = () => {
  const [navSidebarOpen, setNavSidebarOpen] = useState(true);
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(true);
  const [rightSidebarOpen, setRightSidebarOpen] = useState(true);
    const {authUser} = useAuthContext()
    const location = useLocation()
    const path = location.pathname
    const isSelected = path.includes('/group') || path.includes('/conversation')
    const {convId,groupId} = useParams()
    const {getConversation,loadingConv} = useGetConversation()
    const [conversationFound,setConversationFound] = useState(null)
    const {getGroup,loadingGroup} = useGetGroup()
    const [groupFound,setGroupFound] = useState(null)
    const conversation = convId && authUser.user?.conversations.find((conv) => conv.id == convId)
    const group = authUser.user?.groups.find((group) => group.id === groupId)
    const isGroup = location.pathname.includes('group')


    //     useEffect(() => {
    //     const getConv = async () => {
    //         let conv = await getConversation(convId)
    //         setConversationFound(conv)
    //     }
    //        const getGr = async () => {
    //         let gr = await getGroup(groupId)
    //         setGroupFound(gr)
    //     }
    //     if (convId){
    //         getConv()
    //     }
    //     if (groupId){
    //         getGr()
    //     }
    // }, [groupId,convId,conversation,group]);
    const isPartOfConv = conversation?.participants?.find(member => member.id === authUser.user.id)
    const isPartOfGroup = group?.members?.find(member => member.id === authUser.user.id)?true:false

   const doesGroupExist = isGroup && group?true:false
    const doesConvExist = !isGroup &&  conversation?true:false


   return (
    <div className="h-screen flex bg-background overflow-hidden">
      {/* Navigation Sidebar */}
      <div className={`
        ${navSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        transition-transform duration-300 ease-in-out
        ${navSidebarOpen ? 'relative' : 'fixed lg:relative'}
        z-50 lg:z-auto
        h-full
      `}>
        <NavigationSidebar />
      </div>

      {/* Mobile Menu Button */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setLeftSidebarOpen(!leftSidebarOpen)}
          className="bg-background/80 backdrop-blur-sm"
        >
          {leftSidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </Button>
      </div>

      {/* Chat Sidebar - Conversations */}
      <div className={`
        ${leftSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        transition-transform duration-300 ease-in-out
        ${leftSidebarOpen ? 'relative' : 'fixed lg:relative'}
        z-40 lg:z-auto
        h-full
      `}>
        <Conversations onToggleNav={() => setNavSidebarOpen(!navSidebarOpen)} />
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
          { isSelected && (doesConvExist || doesGroupExist) ? ((isPartOfGroup || isPartOfConv) ?
          <ChatMain rightOpen={rightSidebarOpen} setRightSideBarOpen={setRightSidebarOpen}/> : <Unauthorized/>)   : <WelcomeScreen username={authUser?.user?.fullname}/>}
      </div>



      {/* Mobile Overlay */}
      {(leftSidebarOpen || rightSidebarOpen) && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-30"
          onClick={() => {
            setLeftSidebarOpen(false);
            setRightSidebarOpen(false);
          }}
        />
      )}

        {/* Right Sidebar - Profile */}
        {isSelected && (doesConvExist || doesGroupExist) && (isPartOfGroup || isPartOfConv)  && <div className={`
        ${rightSidebarOpen ? 'translate-x-0' : 'translate-x-full'}
        lg:translate-x-0
        transition-transform duration-300 ease-in-out
        fixed lg:relative
        right-0 lg:right-auto
        z-40 lg:z-auto
        h-full
        ${!rightSidebarOpen ? 'hidden' : ''}
      `}>
            {isGroup ? <GroupSidebar/> : <UserSidebar/>}
        </div>}

        {/* Mobile Right Sidebar Toggle */}
     {rightSidebarOpen ?     <div className=" fixed top-4 right-4 z-50">
            <Button
                variant="outline"
                size="sm"
                onClick={() => setRightSidebarOpen(!rightSidebarOpen)}
                className="bg-background/80 backdrop-blur-sm"
            >
               <X className="w-4 h-4"/>
            </Button>
      </div>:null}
    </div>
   )
};

export default Index;