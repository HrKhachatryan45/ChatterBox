import React, {useState} from 'react';
import {useAuthContext} from "../../context/useAuthContext.jsx";
import {DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger} from "../ui/dropdown-menu.jsx";
import {Button} from "../ui/button.jsx";
import {MoreVertical, Phone, PhoneOff,VideoOff,Video, Trash2,ArrowUpRight} from "lucide-react";
import {AvatarFallback, AvatarImage,Avatar} from "../ui/avatar.jsx";
import useDeleteCalls from "../../hooks/USER/CALLS/useDeleteCalls.jsx";
import { useNavigate } from 'react-router-dom';
import { useCallback } from 'react';

function CallMessage({call}) {
    const {authUser} = useAuthContext()
    const isFromMe = call.hostId === authUser.user.id
    const [dropdownOpen,setDropdownOpen] = useState(false)
    const navigate = useNavigate()
     const isMobile = () => {
        return /Mobi|Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent);
      };

 const formatTime = (timestamp) => {
    const now = new Date();
    const date = new Date(timestamp);
    const isToday = now.toDateString() === date.toDateString();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday = date.toDateString() === yesterday.toDateString();
    const isSameYear = now.getFullYear() === date.getFullYear();

     const timeOptions =  (authUser.user.settings?.timeFormat === '12' ?? true )  ?  { hour: '2-digit', minute: '2-digit' }: { hour: '2-digit', minute: '2-digit', hour12: false } ;
    
    if (isToday) return date.toLocaleTimeString([],timeOptions);
    if (isYesterday) return `Yesterday, ${date.toLocaleTimeString([],timeOptions)}`;
    if ((now - date) / (1000 * 60 * 60 * 24) < 7) {
      return `${date.toLocaleDateString([], { weekday: 'short' })}, ${date.toLocaleTimeString([],timeOptions)}`;
    }
    if (isSameYear) {
      return `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${date.toLocaleTimeString([], timeOptions)}`;
    }
    return `${date.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' })}`;
  };

    let user = call.groupId? authUser.user.groups.find((group) => group.id == call.groupId)?.members.find((mem) => mem.id == call.hostId)
        :authUser.user.conversations.find((conv) => conv.id === call.conversationId)?.participants?.find((ptc) => ptc.id ===call.hostId)

    const handleOpenDropDown = (ev) => {
        ev.preventDefault()
        setDropdownOpen(!dropdownOpen)
    }

      const handleOpenDropDownTouch = (ev) => {
        ev.preventDefault()
        setDropdownOpen(!dropdownOpen)
    }

    const {deleteAll,loadingNot} = useDeleteCalls()

    const handleDeleteCall = async () => {
        let specId = call?.groupId ? 'groupId' : 'conversationId';
        let receiver = specId === 'conversationId' && authUser.user.conversations
            .find((c) => c.id === call[specId])
            ?.participants.find(ptc => ptc.id !== authUser.user.id);

        await deleteAll([{
            id: call.id,
            [specId === 'groupId' ? 'groupId' : 'receiverId']: specId === 'groupId'
                ? call.groupId
                : receiver?.id
        }]);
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
        <div className={`flex ${isFromMe ? 'justify-end' : 'justify-start'} mb-4 w-full  rounded-md px-4  `}>
                <div className={`flex items-end gap-2 w-full  ${isFromMe ? 'flex-row-reverse' : 'flex-row'}`}>
        {!isFromMe && (
            <Avatar onClick={() => navigate('/profile/'+user?.id)} className="w-8 h-8 cursor-pointer ">
            <AvatarImage src={getShowingStatus(user)?user?.profile_pic:null} alt="Profile" />
            <AvatarFallback className="bg-accent text-accent-foreground text-xs">
              {user?.fullname[0] || 'U'}
            </AvatarFallback>
          </Avatar>
        )}

            <div
                 className={`rounded-lg flex flex-col  w-full ${isFromMe ? 'flex-row items-end' : 'items-start flex-row-reverse '} group  relative`}>
                       <div
                           className={`flex gap-2 p-2 rounded-md group relative w-full items-center ${isFromMe ? 'justify-end' : '!justify-end flex-row-reverse'} `}>
                      <DropdownMenu open={dropdownOpen} onOpenChange={setDropdownOpen}>
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="ghost"
                                size="sm"
                                className={`${isFromMe?'mr-2':'ml-2'}  top-1 z-10 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity bg-background/80 backdrop-blur-sm hover:bg-muted border`}
                            >
                                <MoreVertical className="h-3 w-3" />
                            </Button>
                        </DropdownMenuTrigger>
                <DropdownMenuContent
                    align={isFromMe ? "end" : "start"}
                    className="w-40 bg-background/95 backdrop-blur-sm border shadow-lg rounded-xl p-1"
                    sideOffset={8}
                >
                    { <DropdownMenuItem
                        onClick={(ev) => {
                            handleDeleteCall()
                        }}
                        className="cursor-pointer hover:bg-destructive/10 focus:bg-destructive/10  focus:text-destructive rounded-lg mx-1 my-0.5 transition-colors"
                    >
                        <Trash2 className="mr-3 h-4 w-4 text-destructive" />
                        <span className="font-medium text-foreground">Delete</span>
                    </DropdownMenuItem>}
                </DropdownMenuContent>
            </DropdownMenu>

                              <div style={{ touchAction: isMobile() ? 'none' : 'auto' }}
                onContextMenu={handleOpenDropDown}
                onTouchStart={handleOpenDropDownTouch} className={`px-4 py-2 w-fit relative flex items-center justify-start rounded-2xl ${isFromMe ? 'bg-gradient-to-r from-chat-message-sent to-accent text-white rounded-br-md' : 'bg-chat-message-received text-black rounded-bl-md'}`}>
                                  {call.status === 'success'?(call.type === 'voice'?<Phone className={'w-4 h-4 mr-2'}/>:<Video className={'w-4 h-4 mr-2'}/>):
                                      (call.type === 'voice'?<PhoneOff className={'w-4 h-4 text-destructive mr-2'}/>:<VideoOff className={'w-4 h-4 text-destructive mr-2'}/>)}
                                  <section className={'w-fit flex flex-col '}>
                                      <h2>{call.hostId === authUser.user.id ?'Outgoing Call':'Incoming Call'}</h2>
                                      {call.duration && <section className={'w-full flex items-center justify-start'}>
                                          <ArrowUpRight className={'w-3 h-3 mr-1'}/> <p className={'text-[14px]'}>{call.duration}</p>
                                      </section>}
                                      {(call.status === 'failure' || !call.status) && <p className={'text-[14px]'}>Failed</p>}
                                  </section>
                              </div>
                       </div>

      <div className={`flex items-center gap-2 mt-1 ${isFromMe ? 'flex-row-reverse' : 'flex-row'}`}>
          <span className={`text-xs text-muted-foreground mt-1 ${isFromMe ? 'text-right' : 'text-left'}`}>
            {formatTime(call.created_at)}
          </span>
      </div>
        </div>
      </div>
        </div>
    );
}

export default CallMessage;