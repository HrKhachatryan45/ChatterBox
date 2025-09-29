import React, {useEffect, useState} from "react";
import EditGroupPopup from '../util-components/EditGroupPopup.jsx'
import {
    Phone,
    Share,
    LogOut,
    FileText,
    Link,
    Video,
    Image,
    Play,
    Download,
    Users,
    MessageCircle, MoreVertical, UserPlus, UserMinus, Loader2, Trash2, CheckIcon, LockOpen, Lock
} from "lucide-react";
import SeeAllGroupMembers from '../util-components/SeeAllGroupMembers'
import { Button } from "@/components/ui/button.jsx";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar.jsx";
import { Separator } from "@/components/ui/separator.tsx";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area.jsx";
import  MediaCarousel  from "../util-components/MediaCarousel.jsx";
import {useNavigate, useParams} from "react-router-dom";
import {useAuthContext} from '@/context/useAuthContext.jsx'
import {Badge} from "../ui/badge.jsx";
import {DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger} from "../ui/dropdown-menu.jsx";
import {useSocketContext} from "../../context/useSocketContext.jsx";
import useGetLinkDetails from "../../hooks/USER/USER_RELATED/useGetLinkDetails.jsx";
import useAddFriend from "../../hooks/USER/USER_RELATED/useAddFriend.jsx";
import useRemoveFriend from "../../hooks/USER/USER_RELATED/useRemoveFriend.jsx";
import useRemoveMembersFromGroup from "../../hooks/USER/GROUP/useRemoveMembersFromGroup.jsx";
import useDeleteGroup from "../../hooks/USER/GROUP/useDeleteGroup.jsx";
import useLeaveGroup from "../../hooks/USER/GROUP/useLeaveGroup.jsx";
import useUnBlockUser from "../../hooks/USER/USER_RELATED/useUnBlockUser.jsx";
import useBlockUser from "../../hooks/USER/USER_RELATED/useBlockUser.jsx";
import {useCallContext} from "../../context/useCallContext.jsx";

function GroupSideBar() {
    const {authUser} = useAuthContext()
    const {groupId} = useParams()
    const {onlineUsers} = useSocketContext()
    const group = authUser.user.groups.find((gc) => gc.id == groupId)
        const {deleteGroup,loadingDel,successDel} = useDeleteGroup()

    const {leaveGroup,loadingLeave,successLeave} = useLeaveGroup()

    const handleLeaveGroup = async  () => {
        await leaveGroup(group.id)
    }

    const handleDeleteGroup = async () => {
        await deleteGroup(group.id)
    }
    const navigate = useNavigate()

    useEffect(() => {

        if (successDel || successLeave){
            navigate('/chat')
        }
    }, [successLeave,successDel]);

    const media = authUser.user.group_messages.map((convM) =>{
        convM.media = convM.media.map((prev) => ({...prev,created_at:convM.created_at,messageId:convM.id,senderId:convM.sender.id}))
        return convM.media.length > 0 ?  convM.media : null
    }).filter((med) => med !== null).flat()

    const [carouselOpen, setCarouselOpen] = useState(false);
    const [selectedMediaId, setSelectedMediaId] = useState(0);
    const [activeMediaType, setActiveMediaType] = useState('all');
    let documents = media.filter(med => med.media_type == 'file')
    const filteredMedia = media.filter(item => {
        if (activeMediaType === 'all') return true;
        if (activeMediaType === 'images') return item.media_type === 'photo';
        if (activeMediaType === 'videos') return item.media_type === 'video';
        return false;
    });

    const openCarousel = (id) => {
        let index = media.findIndex((item) => item.id.toString() == id.toString());
        setSelectedMediaId(index);
        setCarouselOpen(true);
    };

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


    const {getLinkD} = useGetLinkDetails()
    const [links,setLinks] = useState([])
    const [loading,setLoading] = useState(false)
    useEffect(() => {
        const getThem = async () => {
            let linksD = []
            for (const message of authUser.user.group_messages) {
                setLoading(true)
               try {
                   if (!message.message){
                       continue
                   }
                   const linkRegex = /(?:https?|ftp|mailto):\/\/[^\s/$.?#].[^\s]*/g;

                   const linksX = message.message.match(linkRegex);
                   if (linksX?.length === 0 || !linksX){
                       continue
                   }
                   for (const link of linksX) {
                       const linkDetail = await getLinkD(link);
                       linksD.push({...linkDetail,created_at:message.created_at})
                   }

               }catch (e) {
                   console.log(e)
               }finally {
                   setLoading(false)
               }
            }
            setLinks(linksD)
        }
        getThem()
    }, [authUser.user.group_messages]);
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

     const isFriend = (userId) => {
       const friend = authUser.user.friends.find((frX) => frX.id === userId)
        return friend ? true : false
    }

    const handleDownloadMedia = async (mediaUrl, mediaName) => {
            // Try to fetch without CORS restrictions
        const response = await fetch(mediaUrl, {
            method: 'GET',
            mode: 'cors', // This will fail for CORS-restricted resources
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = mediaName;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const {unBlockUser} = useUnBlockUser()
    const handleUnBlockUser = async (userId) => {
        await unBlockUser(userId)
    }

    const {blockUser} = useBlockUser()
    const handleBlockUser = async (userId) => {
        await blockUser(userId)
    }

    const isUserBlocked = (userMember) => {
        return userMember.blocked_users.includes(authUser.user.id) || authUser.user.blocked_users.includes(userMember.id)
    }

    const {triggerOutgoingCall} =useCallContext()


      const handleCall = (userX, type) => {
        const conversation =  authUser?.user?.conversations?.find((conv) => conv?.participants?.some((ptc) => ptc?.id === userX?.id) && conv?.participants?.some((ptc) => ptc?.id === authUser?.user?.id))
          if (!conversation){
            triggerOutgoingCall(userX,type,null)
              return
          }
              triggerOutgoingCall(userX,type,conversation.id)

      };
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

    return (
        <ScrollArea className="w-80  h-screen bg-card border-l border-border flex flex-col overflow-auto">
            {/* Profile Header */}
            <div className="p-6 text-center">
                <Avatar className="w-24 h-24 mx-auto mb-4">
                    <AvatarImage src={group?.image} />
                    <AvatarFallback className="bg-primary text-primary-foreground text-2xl">
                        {group?.name?.charAt(0)}
                    </AvatarFallback>
                </Avatar>

                <h2 className="text-xl font-semibold text-foreground mb-1">
                    {group?.name}
                </h2>

              <EditGroupPopup group={group}/>



            </div>

            <Separator />

            <div className={'flex-1 px-6 pt-6 space-y-5'}>
                <div className={'space-y-3'}>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-muted-foreground">
                            <Users className="w-4 h-4"/>
                            <span className="text-sm font-medium">Group Members</span>
                        </div>
                        <SeeAllGroupMembers members={group.members}/>
                    </div>
                        <div className="w-full overflow-y-hidden max-h-52 pb-3">
                            {group.members.map((member,index) => (
                                <div
                                    key={member.id}
                                    className={`py-4 px-2 rounded-lg border border-borlder hover:bg-muted/50 transition-colors group ${index !== group.members.length - 1 ? 'mb-2' : ''}`}
                                >
                                    <div className="flex items-center gap-4">
                                        <div className="relative">
                                            <Avatar className="w-12 h-12 cursor-pointer" onClick={() => {
                                                navigate('/profile/' + member.id)
                                            }}>
                                                <AvatarImage src={isUserBlocked(member)?'/images/notFoundUser.png':member.profile_pic}/>
                                                <AvatarFallback
                                                    className="bg-primary text-primary-foreground font-medium">
                                                    {member.fullname.charAt(0)}
                                                </AvatarFallback>
                                            </Avatar>
                                            { (onlineUsers.includes(member.id) && ((member?.settings?.lastSeen ?? true))) && (
                                                <div
                                                    className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-background"></div>
                                            )}
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                <h3 className="font-medium text-foreground truncate">
                                                    {member.id !== authUser.user.id && (member.fullname.length > 25 ? member.fullname.slice(0,22)+'...': member.fullname) }
                                                    {member.id == authUser.user.id &&  (member.fullname.length > 20 ? member.fullname.slice(0,17)+'...': member.fullname) + ' (You)'}
                                                </h3>
                                                {/* {member.id.toString() === group.admin.toString() && (
                                                    <Badge variant="destructive" className="text-xs xl:flex lg:flex md:flex sm:hidden hidden">
                                                        Admin
                                                    </Badge>
                                                )}
                                                {isFriend(member.id) && member.id.toString() !== group.admin.toString() && (
                                                    <Badge variant="secondary" className="text-xs xl:flex lg:flex md:flex sm:hidden hidden">
                                                        Friend
                                                    </Badge>
                                                )} */}

                                               
                                            </div>
                                            <div className="flex items-center gap-2">
                                                {onlineUsers.includes(member.id) && ((member?.settings?.lastSeen ?? true)) && (
                                                    <span className="text-xs text-green-600 font-medium">
                                                    • Online
                                                  </span>
                                                )}
                                                {(!onlineUsers.includes(member.id) || 
                                                (onlineUsers.includes(member.id) && (!(member?.settings?.lastSeen ?? true)))) && (
                                                    <span className="text-xs text-gray-500 font-medium">
                                                    Last Seen: { (onlineUsers.includes(member.id) && (!(member?.settings?.lastSeen ?? true)))?'Recently':getLastActive(member)}
                                                  </span>
                                                )}
                                            </div>
                                        </div>
                                        {authUser.user.id !== member.id && <div className={'flex items-center '}>
                                            <div className={'flex items-center '}>
                                                <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="h-8 w-8">
                                                                <MoreVertical className="w-4 h-4"/>
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end">
                                                            {authUser.user.blocked_users.includes(member.id) ?
                                                             <DropdownMenuItem onClick={() => handleUnBlockUser(member.id)}>
                                                                <LockOpen className="w-4 h-4 mr-2"/>
                                                                Unblock User
                                                            </DropdownMenuItem>:
                                                                <DropdownMenuItem onClick={() => handleBlockUser(member.id)}>
                                                                <Lock className="w-4 h-4 mr-2"/>
                                                                Block User
                                                            </DropdownMenuItem>

                                                            }
                                                            {!isUserBlocked(member) && ( isFriend(member.id) ? (
                                                                <DropdownMenuItem onClick={() => handleDeleteFriend(member.id)}>
                                                                    <UserMinus className="w-4 h-4 mr-2"/>
                                                                    Delete Friend
                                                                </DropdownMenuItem>
                                                            ) : (
                                                                <DropdownMenuItem onClick={() => handleAddFriend(member.id)}>
                                                                    <UserPlus className="w-4 h-4 mr-2"/>
                                                                    Add Friend
                                                                </DropdownMenuItem>
                                                            ))}
                                                            {!isUserBlocked(member) && <>
                                                             <DropdownMenuItem onClick={() => handleMessageUser(member.id)}>
                                                                <MessageCircle className="w-4 h-4 mr-2"/>
                                                                Send Message
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => handleCall(member,'voice')} >
                                                                <Phone className="w-4 h-4 mr-2"/>
                                                                Voice Call
                                                            </DropdownMenuItem >
                                                            <DropdownMenuItem onClick={() => handleCall(member,'video')} >
                                                                <Video className="w-4 h-4 mr-2"/>
                                                                Video Call
                                                            </DropdownMenuItem>
                                                            </>}
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>

                                            </div>


                                        </div>}

                                    </div>
                                </div>
                            ))}
                        </div>
                </div>
            </div>
            <Separator />

            {/* Profile Details */}
            <div className="flex-1 p-6 space-y-6">
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-muted-foreground">
                            <Share className="w-4 h-4"/>
                            <span className="text-sm font-medium">Shared Media</span>
                        </div>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="text-xs text-primary"
                            onClick={() => openCarousel(media[0].id)}
                        >
                            See All
                        </Button>
                    </div>

                    {/* Media Type Tabs */}
                    <div className="flex gap-1 p-1 bg-muted rounded-md">
                        <Button
                            variant={activeMediaType === 'all' ? 'default' : 'ghost'}
                            size="sm"
                            className="flex-1 h-7 text-xs"
                            onClick={() => setActiveMediaType('all')}
                        >
                            All
                        </Button>
                        <Button
                            variant={activeMediaType === 'images' ? 'default' : 'ghost'}
                            size="sm"
                            className="flex-1 h-7 text-xs"
                            onClick={() => setActiveMediaType('images')}
                        >
                            <Image className="w-3 h-3 mr-1"/>
                            Photos
                        </Button>
                        <Button
                            variant={activeMediaType === 'videos' ? 'default' : 'ghost'}
                            size="sm"
                            className="flex-1 h-7 text-xs"
                            onClick={() => setActiveMediaType('videos')}
                        >
                            <Video className="w-3 h-3 mr-1"/>
                            Videos
                        </Button>
                    </div>

                    {/* Horizontal Scrolling Media Grid */}
                    <ScrollArea className="w-full">
                        <div className="flex gap-2 pb-2">
                            {filteredMedia.slice(0, 6).map((item, index) => (
                                <button
                                    key={item.id}
                                    onClick={() => openCarousel(item.id)}
                                    className="relative w-16 h-16 rounded-md overflow-hidden flex-shrink-0 hover:scale-105 transition-transform"
                                >
                                    {item.media_type === 'photo' ? (
                                        <img
                                            src={item.media_file}
                                            alt={item.media_name}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full  flex items-center justify-center relative">
                                            <Play className="w-6 h-6 text-white absolute"/>
                                            <video className={'w-full h-full object-cover'}>
                                                <source src={item.media_file}/>
                                            </video>
                                        </div>
                                    )}
                                </button>
                            ))}
                            {filteredMedia.length > 6 && (
                                <button
                                    onClick={() => openCarousel(media[0].id)}
                                    className="w-16 h-16 rounded-md bg-muted flex items-center justify-center flex-shrink-0 hover:bg-muted/80 transition-colors"
                                >
                                    <span className="text-xs text-muted-foreground">+{filteredMedia.length - 6}</span>
                                </button>
                            )}
                        </div>
                        <ScrollBar orientation="horizontal"/>
                    </ScrollArea>

                    {/* File Categories */}
                    <div className="space-y-2">
                        <Button
                            variant="ghost"
                            size="sm"
                            className="w-full justify-start h-8 px-2 hover:bg-muted"
                            onClick={() => setActiveMediaType('documents')}
                        >
                            <div className="w-6 h-6 bg-blue-500 rounded-md flex items-center justify-center mr-2">
                            <FileText className="w-3 h-3 text-white" />
                            </div>
                            <span className="text-sm">Documents ({documents.length})</span>
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="w-full justify-start h-8 px-2 hover:bg-muted"
                            onClick={() => setActiveMediaType('links')}
                        >
                            <div className="w-6 h-6 bg-green-500 rounded-md flex items-center justify-center mr-2">
                                <Link className="w-3 h-3 text-white" />
                            </div>
                            {loading?<span>
                                Getting Links ready...
                            </span> :<span className="text-sm">Links ({links.length})</span>}
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="w-full justify-start h-8 px-2 hover:bg-muted"
                            onClick={() => setActiveMediaType('videos')}
                        >
                            <div className="w-6 h-6 bg-purple-500 rounded-md flex items-center justify-center mr-2">
                                <Video className="w-3 h-3 text-white" />
                            </div>
                            <span className="text-sm">Videos ({media.filter(item => item.media_type === 'video').length})</span>
                        </Button>
                    </div>

                    {/* Documents List */}
                    {activeMediaType === 'documents' && (
                        <div className="space-y-2 max-h-40 overflow-y-auto">
                            {documents.map((doc) => (
                                <div onClick={() => handleDownloadMedia(doc.media_file,doc.media_name)}   key={doc.id} className="flex items-center gap-3 p-2 hover:bg-muted rounded-md cursor-pointer group">
                                    <div className="w-8 h-8 bg-blue-100 rounded-md flex items-center justify-center ">
                                        <img className={'group-hover:hidden w-7 h-7'} src={'/file_icons/' + doc?.media_name?.split('.').pop() + '.png'}/>
                                        <Download className={'hidden group-hover:flex w-4 h-4'}/>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium truncate">{doc.media_name}</p>
                                        <p className="text-xs text-muted-foreground">{doc.date}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Links List */}
                    {activeMediaType === 'links' && (
                        <div className="space-y-2 max-h-40 overflow-y-auto" >
                            {links.map((link) => (
                                <a href={link.url} target={'_blank'} key={link.id} className="flex items-center gap-3 p-2 hover:bg-muted rounded-md cursor-pointer">
                                    <div className="w-8 h-8 bg-green-100 rounded-md flex items-center justify-center">
                                        {link.icon?<img src={link.icon} className={'w-4 h-4 rounded-sm'}/>:<Link className="w-4 h-4 text-green-600" />}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium truncate">{link.title}</p>
                                        <p className="text-xs text-muted-foreground truncate">{link.url}</p>
                                        <p className="text-xs text-muted-foreground">{formatTime(link.created_at)}</p>
                                    </div>
                                </a>
                            ))}
                        </div>
                    )}
                </div>

                <MediaCarousel
                    open={carouselOpen}
                    onOpenChange={setCarouselOpen}
                    mediaItems={media}
                    selectedIndex={selectedMediaId}
                />
            </div>
            <Separator />

            {authUser.user.id.toString() === group.admin.toString()   &&
                (loadingDel ?   <div className="flex items-center justify-center p-3  hover:bg-destructive/10 transition-colors cursor-pointer group">
                    <Loader2 className="w-5 h-5 mr-3 text-destructive animate-spin" />
                    <p className="text-destructive font-medium group-hover:text-destructive/90">Deleting  Group...</p>
                </div>:  <div onClick={handleDeleteGroup} className="flex items-center justify-center p-3  hover:bg-destructive/10 transition-colors cursor-pointer group">
                    <Trash2 className="w-5 h-5 mr-3 text-destructive group-hover:scale-110 transition-transform" />
                    <p className="text-destructive font-medium group-hover:text-destructive/90">Delete Group</p>
                </div>)
            }
            <Separator/>

            {/* Leave Group Section */}
            {loadingLeave?<div className="flex items-center justify-center p-3  hover:bg-destructive/10 transition-colors cursor-pointer group">
                    <Loader2 className="w-5 h-5 mr-3 text-destructive animate-spin" />
                    <p className="text-destructive font-medium group-hover:text-destructive/90">Leaving Group...</p>
                </div> :<div onClick={handleLeaveGroup} className="flex items-center justify-center p-3  hover:bg-destructive/10 transition-colors cursor-pointer group">
                    <LogOut className="w-5 h-5 mr-3 text-destructive group-hover:scale-110 transition-transform" />
                    <p className="text-destructive font-medium group-hover:text-destructive/90">Leave Group</p>
                </div>}
        </ScrollArea>
    );
}
export default GroupSideBar