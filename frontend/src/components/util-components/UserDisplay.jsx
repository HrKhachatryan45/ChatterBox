import React from 'react';
import useRemoveFriend from "../../hooks/USER/USER_RELATED/useRemoveFriend.jsx";
import useAddFriend from "../../hooks/USER/USER_RELATED/useAddFriend.jsx";
import useRemoveMembersFromGroup from "../../hooks/USER/GROUP/useRemoveMembersFromGroup.jsx";
import {
    MessageCircle,
    MoreVertical,
    Phone,
    UserMinus,
    UserPlus,
    CheckIcon,
    Video,
    LockOpen,
    Lock
} from "lucide-react";
import {Checkbox} from "../ui/checkbox.jsx";
import {AvatarImage,AvatarFallback,Avatar} from "../ui/avatar.jsx";
import {Badge} from "../ui/badge.jsx";
import {DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger} from "../ui/dropdown-menu.jsx";
import {useSocketContext} from "../../context/useSocketContext.jsx";
import useUnBlockUser from "../../hooks/USER/USER_RELATED/useUnBlockUser.jsx";
import useBlockUser from "../../hooks/USER/USER_RELATED/useBlockUser.jsx";
import {useNavigate, useParams} from "react-router-dom";
import {useAuthContext} from "../../context/useAuthContext.jsx";
import {Button} from "../ui/button.jsx";
import {useCallContext} from "../../context/useCallContext.jsx";
import { useCallback } from 'react';

function UserDisplay({user,handleMemberToggle,selectedMembers,isFromSettings}) {
    const {onlineUsers} = useSocketContext()
    const {authUser} = useAuthContext()
    const {groupId} = useParams()
    const group = authUser.user.groups.find((gc) => gc.id == groupId)
     const {removeFriend} = useRemoveFriend()

    const handleDeleteFriend  = async (userId) => {
        await removeFriend(userId)
    }
    const {addFriend} = useAddFriend()

    const handleAddFriend  = async (userId) => {
        await addFriend(userId)
    }

    const {removeFromGroup} = useRemoveMembersFromGroup()


    const handleRemoveMember = async (memberId) => {
        await removeFromGroup([memberId],group.id)
    }

      const {unBlockUser} = useUnBlockUser()
    const handleUnBlockUser = async (userId) => {
        await unBlockUser(userId)
    }

     const {blockUser} = useBlockUser()
    const handleBlockUser = async (userId) => {
        await blockUser(userId)
    }


    const getLastActive = (user) => {
        let userLastActive;
        const  date = new Date()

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
        return userLastActive
    }

    const isFriend = (userId) => {
       const friend = authUser.user.friends.find((frX) => frX.id === userId)
        return friend ? true : false
    }

       const isUserBlocked = (userMember) => {
        return userMember?.blocked_users?.includes(authUser.user.id) || authUser.user.blocked_users.includes(userMember.id)
    }

    const {socket} = useSocketContext()

  const handleMessageUser = (userId) => {
    const conversation =  authUser?.user?.conversations?.find((conv) => conv?.participants?.some((ptc) => ptc?.id === userId) && conv?.participants?.some((ptc) => ptc?.id === authUser?.user?.id))
    if (!conversation){
        socket.send(JSON.stringify({
            'event':'create-conv',
            'receiver_id':userId
        }))
    }else {
        navigate('/conversation/'+conversation.id)
    }
  };

    const {triggerOutgoingCall} =useCallContext()


      const handleCallUser = (userX, type) => {
        const conversation =  authUser?.user?.conversations?.find((conv) => conv?.participants?.some((ptc) => ptc?.id === userX?.id) && conv?.participants?.some((ptc) => ptc?.id === authUser?.user?.id))
          if (!conversation){
            triggerOutgoingCall(userX,type,null)
              return
          }
              triggerOutgoingCall(userX,type,conversation.id)

      };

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
            key={user.id}
            className="p-4 rounded-lg border border-border hover:bg-muted/50 transition-colors group"
        >
                <div className="flex items-center gap-4">
                    <div className="relative">
                        <Avatar className="w-12 h-12 cursor-pointer" onClick={() => {
                            navigate('/profile/' + user.id)
                        }}>
                            <AvatarImage src={isUserBlocked(user) && !(isFromSettings ?? false)?'/images/notFoundUser.png':getShowingStatus(user)?user.profile_pic:null}/>
                            <AvatarFallback
                                className="bg-primary text-primary-foreground font-medium">
                                {user.fullname.charAt(0)}
                            </AvatarFallback>
                        </Avatar>
                         { (onlineUsers.includes(user.id) && ((user?.settings?.lastSeen ?? true))) && (
                            <div
                                className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-background"></div>
                          )}
                    </div>

                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-medium xl:text-md lg:text-md md:text-md sm:text-md text-sm  text-foreground truncate">
                                {user.fullname}{user.id == authUser.user.id ? ' ( You ) ':''}
                            </h3>
                            {isFriend(user.id) && (
                                <Badge variant="secondary" className="text-xs xl:ml-2 lg:ml-2 md:ml-2 sm:ml-1 -ml-2">
                                    Friend
                                </Badge>
                            )}
                            {group && user.id.toString() === group?.admin?.toString() && (
                                <Badge variant="destructive" className="text-xs xl:ml-2 lg:ml-2 md:ml-2 sm:ml-1 -ml-2">
                                    Admin
                                </Badge>
                            )}
                        </div>
                        <p className="text-sm text-muted-foreground break-all max-w-[80%] mb-1">
                            {user.email}
                        </p>
                        <div className="flex items-center gap-2">
                            {user.profession && (
                                <span className="text-xs text-muted-foreground">
                                {user.profession}
                              </span>
                            )}
                            {onlineUsers.includes(user.id) && ((user?.settings?.lastSeen ?? true)) && (
                            <span className="text-xs text-green-600 font-medium">
                            • Online
                            </span>
                            )}
                            {(!onlineUsers.includes(user.id) || (onlineUsers.includes(user.id) && (!(user?.settings?.lastSeen ?? true))) ) && (
                                <span className="text-xs text-gray-500 font-medium">
                                Last Seen: { (onlineUsers.includes(user.id) && (!(user?.settings?.lastSeen ?? true)))?'Recently':getLastActive(user)}
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Action Buttons */}
                    {authUser.user.id !== user.id &&
                        <div className="flex items-center gap-1  transition-opacity">

                            <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 hidden xl:flex lg:flex md:flex sm:flex"
                                  onClick={() => handleMessageUser(user.id)}
                                >
                                  <MessageCircle className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 hidden xl:flex lg:flex md:flex sm:flex "
                                  onClick={() => handleCallUser(user, 'voice')}
                                >
                                  <Phone className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 hidden xl:flex lg:flex md:flex sm:flex"
                                  onClick={() => handleCallUser(user, 'video')}
                                >
                                  <Video className="w-4 h-4" />
                                </Button>
                             <div className={'flex items-center '}>

                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8">
                                            <MoreVertical className="w-4 h-4"/>
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent
                                        className="w-40 bg-background/95 backdrop-blur-sm border shadow-lg rounded-xl p-1"
                                        align="end">
                                        {authUser.user.blocked_users.includes(user.id) ?
                                         <DropdownMenuItem onClick={() => handleUnBlockUser(user.id)}>
                                            <LockOpen className="w-4 h-4 mr-2"/>
                                            Unblock User
                                        </DropdownMenuItem>:
                                            <DropdownMenuItem onClick={() => handleBlockUser(user.id)}>
                                            <Lock className="w-4 h-4 mr-2"/>
                                            Block User
                                        </DropdownMenuItem>

                                        }
                                        {!isUserBlocked(user) && ( isFriend(user.id) ? (
                                            <DropdownMenuItem onClick={() => handleDeleteFriend(user.id)}>
                                                <UserMinus className="w-4 h-4 mr-2"/>
                                                Delete Friend
                                            </DropdownMenuItem>
                                        ) : (
                                            <DropdownMenuItem onClick={() => handleAddFriend(user.id)}>
                                                <UserPlus className="w-4 h-4 mr-2"/>
                                                Add Friend
                                            </DropdownMenuItem>
                                        ))}
                                        {!isUserBlocked(user) && <>
                                         <DropdownMenuItem className={'flex xl:hidden lg:hidden md:hidden sm:hidden'}>
                                            <MessageCircle className="w-4 h-4 mr-2 "/>
                                            Send Message
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            onClick={() => handleCallUser(user, 'voice')}
                                            className={'flex xl:hidden lg:hidden md:hidden sm:hidden'}>
                                            <Phone className="w-4 h-4 mr-2 "/>
                                            Voice Call
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            onClick={() => handleCallUser(user, 'video')}
                                            className={'flex xl:hidden lg:hidden md:hidden sm:hidden'}>
                                            <Video className="w-4 h-4 mr-2 "/>
                                            Video Call
                                        </DropdownMenuItem>
                                        </>}
                                        {group && group.admin === authUser.user.id && <DropdownMenuItem onClick={() => handleRemoveMember(user.id)}>
                                            <UserMinus className="w-4 h-4 mr-2"/>
                                            Remove member
                                        </DropdownMenuItem>}
                                        {group && group.admin == authUser.user.id && <DropdownMenuItem onClick={() => handleMemberToggle(user.id)}>
                                            <CheckIcon className="w-4 h-4 mr-2"/>
                                            Select Member
                                        </DropdownMenuItem>}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>

                            {selectedMembers && selectedMembers.length > 0 &&
                                <Checkbox checked={selectedMembers.includes(user.id)} onCheckedChange={() => handleMemberToggle(user.id)} />
                            }
                        </div>
                    }
                </div>
        </div>
    );
}

export default UserDisplay;