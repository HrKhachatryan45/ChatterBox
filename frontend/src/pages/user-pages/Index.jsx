import {useEffect, useState} from "react";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import  NavigationSidebar from "@/components/util-components/NavigationSidebar";
import  Conversations from "@/components/conversations/Conversations";
import  ChatMain from "@/components/chat/ChatMain.jsx";
import {useAuthContext} from "@/context/useAuthContext";
import WelcomeScreen from '@/components/util-components/WelcomeScreen'
import Unauthorized from '@/components/util-components/Unauthorized'
import UserSidebar from '@/components/chat/UserSidebar'
import GroupSidebar from '@/components/chat/GroupSidebar'
import {useLocation, useParams} from "react-router-dom";
import useGetConversation from "../../hooks/USER/CONVERSATION/useGetConversation.jsx";
import useGetGroup from "../../hooks/USER/GROUP/useGetGroup.jsx";
import FullScreenLoader from "../../components/ui/FullScreenLoader.jsx";
import {useSocketContext} from "../../context/useSocketContext.jsx";

const Index = () => {
  const [navSidebarOpen, setNavSidebarOpen] = useState(true);
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(false);
  const [rightSidebarOpen, setRightSidebarOpen] = useState(false);
    const {authUser} = useAuthContext()
    const location = useLocation()
    const path = location.pathname
    const isSelected = path.includes('/group') || path.includes('/conversation')
    const {convId,groupId} = useParams()
    const conversation = convId && authUser.user?.conversations?.find((conv) => conv?.id == convId)
    const group = authUser.user?.groups.find((group) => group.id === groupId)
    const isGroup = location.pathname.includes('group')

    const isPartOfConv = conversation?.participants?.find(member => member.id === authUser.user.id)
    const isPartOfGroup = group?.members?.find(member => member.id === authUser.user.id)?true:false

   const doesGroupExist = isGroup && group?true:false
    const doesConvExist = !isGroup &&  conversation?true:false

    const {onlineUsers} = useSocketContext()

   return (
    <div className="h-screen flex bg-background overflow-hidden">
      <div className={`
        ${navSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        transition-transform duration-300 ease-in-out
        ${navSidebarOpen ? 'relative' : 'fixed lg:relative'}
        z-50 lg:z-auto
        h-full
      `}>
        <NavigationSidebar leftSideBarOpen={leftSidebarOpen} setLeftSidebarOpen={setLeftSidebarOpen} />
      </div>


      {!onlineUsers || onlineUsers.length === 0 &&  <FullScreenLoader/>}


     {onlineUsers && onlineUsers.length > 0 &&  <div className={'h-full flex w-full'}>
          <div className={`
        ${leftSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        transition-transform duration-300 ease-in-out
        ${leftSidebarOpen ? 'relative' : 'fixed lg:relative'}
        z-40 lg:z-auto
        h-full
      `}>
        <Conversations setLeftSidebarOpen={setLeftSidebarOpen}  />
      </div>

      <div className="flex-1 flex flex-col min-w-0">
          { isSelected && (doesConvExist || doesGroupExist) ? ((isPartOfGroup || isPartOfConv) ?
          <ChatMain rightOpen={rightSidebarOpen} setRightSideBarOpen={setRightSidebarOpen}/> : <Unauthorized/>)   : <WelcomeScreen username={authUser?.user?.fullname}/>}
      </div>

    </div>}


      {(leftSidebarOpen || rightSidebarOpen) && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-30"
          onClick={() => {
            setLeftSidebarOpen(false);
            setRightSidebarOpen(false);
          }}
        />
      )}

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