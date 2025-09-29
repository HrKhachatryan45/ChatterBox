import {useNavigate, useParams} from "react-router-dom";
import { useEffect, useState } from "react";
import { useCallback } from 'react';
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar.jsx";
import { Button } from "@/components/ui/button.jsx";
import { ScrollArea } from "@/components/ui/scroll-area.jsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.jsx";
import {
  LogOut,
  Phone,
  Calendar,
  Camera,
  FileText,
  MessageCircle,
  UserPlus,
  UserMinus,
  Video,
  Shield,
  Edit3, Mail, Edit, Loader2,Menu
} from "lucide-react";
import { useAuthContext } from "../../context/useAuthContext.jsx";
import { useSocketContext } from "../../context/useSocketContext.jsx";
import useGetUserById from "../../hooks/USER/USER_RELATED/useGetUserById.jsx";
import NavigationSidebar from "@/components/util-components/NavigationSidebar";
import {Skeleton} from "@/components/ui/skeleton";
import 'react-loading-skeleton/dist/skeleton.css'
import useAddFriend from "../../hooks/USER/USER_RELATED/useAddFriend.jsx";
import useRemoveFriend from "../../hooks/USER/USER_RELATED/useRemoveFriend.jsx";
import ShowFriends from "../../components/util-components/ShowFriends.jsx";
import useUnBlockUser from "../../hooks/USER/USER_RELATED/useUnBlockUser.jsx";
import useBlockUser from "../../hooks/USER/USER_RELATED/useBlockUser.jsx";
import useDeleteConversation from "../../hooks/USER/CONVERSATION/useDeleteConversation.jsx";
import FullScreenLoader from "../../components/ui/FullScreenLoader.jsx";
import {useCallContext} from "../../context/useCallContext.jsx";

function UserProfile() {
  const { userId } = useParams();
  const { authUser ,setAuthUser } = useAuthContext();
  const { getUser } = useGetUserById();
  const { onlineUsers } = useSocketContext();
  const [user, setUser] = useState({});
  const [loading, setLoading] = useState(true);
  const [mutualFriends, setMutualFriends] = useState([]);
  const [sharedMedia, setSharedMedia] = useState([]);

  useEffect(() => {
    const getUserProfile = async () => {
      if (userId === authUser?.user?.id) {
        setUser(authUser.user);
        setLoading(false);
        return;
      }
      const userX = await getUser(userId);
      setUser(userX);
      setLoading(false);
    };
    getUserProfile();
  }, [userId]);

  useEffect(() => {
    const getMutualFriends = () => {
      if (!user?.friends || !authUser?.user?.friends) return;
      const mFriends = user.friends.filter(friend =>
        authUser.user.friends.some(f => f.id === friend.id)
      );
      setMutualFriends(mFriends);
    };
    getMutualFriends();
  }, [user,authUser]);



  const isFriend = (userId) => {
    return authUser?.user?.friends?.some(friend => friend.id === userId);
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return `${date.toLocaleDateString('en-GB', { day: 'numeric',month: 'short',year:'numeric' })}`
  };

  
const formatDate = (dateString) => {
  const date = new Date(dateString);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  
  switch (authUser.user.settings?.dateFormat?.toUpperCase()) {
    case "YYYY-MM-DD":
      return `${year}-${month}-${day}`;
    case "DD/MM/YYYY":
      return `${day}/${month}/${year}`;
    case "MM/DD/YYYY":
      return `${month}/${day}/${year}`;
    case 'DAY-MONTH-YEAR':
      return dateString; // fallback
  }
};

      const {addFriend} = useAddFriend()

    const handleAddFriend = async () => {
        await addFriend(user.id)
    }
    const {removeFriend} = useRemoveFriend()

    const handleRemoveFriend = async () => {
        await removeFriend(user.id)
    }

       const {unBlockUser,loadingUnBlock} = useUnBlockUser()
    const handleUnBlockUser = async () => {
        await unBlockUser(user.id)
    }

     const {blockUser,loadingBlock} = useBlockUser()
    const handleBlockUser = async () => {
        await blockUser(user.id)
    }

    const {socket} = useSocketContext()

     const handleMessageUser = () => {
      const conversation =  authUser?.user?.conversations?.find((conv) => conv?.participants?.some((ptc) => ptc?.id === user.id) && conv?.participants?.some((ptc) => ptc?.id === authUser?.user?.id))
      if (!conversation){
          socket.send(JSON.stringify({
              'event':'create-conv',
              'receiver_id':userId
          }))
      }else {
          navigate('/conversation/'+conversation.id)
      }
    };


    const navigate = useNavigate()

  useEffect(() => {
    const getMedia = () => {
      const conversation = authUser.user.conversations.find((c) => c.participants.some(ptc => ptc.id === authUser.user.id) &&  c.participants.some(ptc => ptc.id === user.id) )
      let convMedia = authUser.user.conv_messages.filter((msg) => msg.conversationId === conversation?.id).map((msg) => msg.media).flat()
      console.log(convMedia,875)
      setSharedMedia(convMedia)
    }
    getMedia()
  }, [user]);

      const [isThereConv,setIsThereConv] = useState(false)

  useEffect(() => {
    let X = JSON.parse(localStorage.getItem('user'))
    let conv = X.user.conversations.find((c) => c.participants.find((ptc) => ptc.id == user.id))
    if (conv){
      setIsThereConv(true)
    }else{
      setIsThereConv(false)
    }
  }, [authUser.user]);
    const {deleteConversation} = useDeleteConversation()

   const handleDeleteConversation = async () => {
    let conv = authUser.user.conversations.find((c) => c.participants.find((ptc) => ptc.id == user.id))

        await deleteConversation(conv.id)
    }
      const isUserBlocked = (userMember) => {
        return userMember.blocked_users.includes(authUser.user.id) || authUser.user.blocked_users.includes(userMember.id)
    }

    const {triggerOutgoingCall} = useCallContext()

  const handleCall = () => {
    let conv = authUser.user.conversations.find((c) => c.participants.find((ptc) => ptc.id == user.id))
    if (!conv){
      triggerOutgoingCall(user,type,null)
        return
    }
    triggerOutgoingCall(user,'voice',conv.id)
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
      if(user.id === authUser.user.id) return true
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
  
  const [navSidebarOpen, setNavSidebarOpen] = useState(false);


  return (
    <div className="flex h-screen bg-background">
      {authUser && <section className={'h-screen relative'}>
          <div className={`
          ${navSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          transition-transform duration-300 ease-in-out
          xl:relative lg:relative md:fixed sm:fixed fixed  z-50 top-0 left-0 h-full  
        `}>
          <NavigationSidebar />
        </div>
        </section>}
          {authUser && navSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setNavSidebarOpen(false)}
        />
      )}
      {!onlineUsers || onlineUsers.length === 0 &&  <FullScreenLoader/>}

      {onlineUsers && onlineUsers.length > 0 && <div className="flex-1">
        <ScrollArea className="h-full">
          <div className="relative">
            {/* Cover Photo */}
            <div className="h-64 bg-gradient-to-r from-primary/20 to-secondary/20 ">
              {authUser &&  <Button
          variant="ghost"
          size="icon"
          className="lg:hidden mt-[20px] ml-[20px]"
          onClick={() => setNavSidebarOpen(!navSidebarOpen)}
        >
          <Menu className="w-5 h-5" />
        </Button>}
            </div>

            {/* Profile Header */}
            <div className="relative px-8 pb-8">
              <div className="flex flex-col  sm:flex-row items-start sm:items-end gap-6 -mt-20">
                {loading?<div className={'relative flex items-center justify-center'}>
                  <div className="relative w-32 h-32 rounded-full border-4 border-background">
                   <Skeleton
                      style={{
                        width: '100%',
                        height: '100%',
                        position: 'absolute',
                        top: 0,
                        left: 0,
                      }}
                      className="rounded-full"
                    />
                </div>
                </div> : <div className="relative">
                  <Avatar className="w-32 h-32 border-4 border-background">
                    <AvatarImage src={isUserBlocked(user)?'/images/notFoundUser.png':getShowingStatus(user)?user?.profile_pic:null} />
                    <AvatarFallback className="text-2xl">
                      {user?.fullname[0]}
                    </AvatarFallback>
                  </Avatar>
                  {(onlineUsers.includes(user.id) && ((user?.settings?.lastSeen ?? true))) && (
                    <div className="absolute bottom-2 right-2 w-6 h-6 bg-green-500 rounded-full border-2 border-background" />
                  )}
                </div>}

                <div className="flex-1 space-y-4">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      {loading ? (
                        <Skeleton width={200} height={24} />
                      ) : (
                        <h1 className="text-3xl font-bold">{user?.fullname}</h1>
                      )}
                    </div>
                    {user?.profession && <p className="text-muted-foreground">{user?.profession}</p>}
                  </div>

                  {loading?     <div className="flex flex-wrap gap-3">
                    <Skeleton style={{gap:2,width:"100px",height:"30px"}}/>
                    <Skeleton style={{gap:2,width:"100px",height:"30px"}}/>
                    <Skeleton style={{gap:2,width:"100px",height:"30px"}}/>
                  </div> :   (authUser.user.id === user.id ?  <div className="flex flex-wrap gap-3">
                    <Button onClick={() => navigate('/settings')} variant="outline" className="gap-2">
                      <Edit className="w-4 h-4" />
                      Edit Profile
                    </Button>
                    <Button onClick={() => {
                      setAuthUser(null)
                      localStorage.removeItem('user')
                    }} variant="destructive" className="gap-2">
                      <LogOut className="w-4 h-4 mr-2" />
                      Sign Out
                    </Button>
                  </div> : <div className="flex flex-wrap gap-3">
                    <Button className="gap-2" onClick={handleMessageUser}>
                      <MessageCircle className="w-4 h-4" />
                      Message
                    </Button>
                    <Button variant="outline" className="gap-2" onClick={isFriend(user?.id) ? handleRemoveFriend : handleAddFriend}>
                      {isFriend(user?.id) ? (
                        <>
                          <UserMinus className="w-4 h-4" />
                          Remove Friend
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-4 h-4" />
                          Add Friend
                        </>
                      )}
                    </Button>
                    <Button onClick={handleCall} variant="outline" className="gap-2">
                      <Phone className="w-4 h-4" />
                      Call
                    </Button>
                  </div>)}
                </div>
              </div>
            </div>

            {/* Profile Content */}
            <div className="px-8 space-y-8 " style={{marginBottom:"50px"}}>
              {/* Tabs */}
              {authUser.user.id !== user.id &&   <Tabs defaultValue="info" className="space-y-6">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="info">Info</TabsTrigger>
                  <TabsTrigger value="media" disabled={loading}>Media</TabsTrigger>
                  <TabsTrigger value="settings" disabled={loading}>Settings</TabsTrigger>
                </TabsList>

                {/* Info Tab */}
                <TabsContent value="info" className="space-y-6">
                  {/* Contact Information */}
                  {loading? <div className="bg-card rounded-lg p-6">
                    <Skeleton style={{width:'100%',height:'20px',marginBottom:'10px'}}/>
                    <Skeleton style={{width:'100%',height:'50px'}} count={3}/>
                  </div> : <div className="bg-card rounded-lg p-6">
                    <h3 className="text-lg font-medium mb-4">Contact Information</h3>
                    <div className="space-y-4">
                      {user?.mobile &&  <div className="flex items-center gap-3">
                        <Phone className="w-5 h-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">Phone</p>
                          <p className="text-muted-foreground">{user?.mobile}</p>
                        </div>
                      </div>}

                      {user?.date_of_birth &&  <div className="flex items-center gap-3">
                        <Calendar className="w-5 h-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">Date Of Birth</p>
                          <p className="text-muted-foreground">{formatDate(user.date_of_birth)}</p>
                        </div>
                      </div>}

                      <div className="flex items-center gap-3">
                        <Mail className="w-5 h-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">Email</p>
                          <p className="text-muted-foreground">{user?.email}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <Calendar className="w-5 h-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">Joined</p>
                          <p className="text-muted-foreground">{formatTime(user?.created_at)}</p>
                        </div>
                      </div>
                    </div>
                  </div>}
                </TabsContent>

                {/* Media Tab */}
                <TabsContent value="media" className="space-y-6">
                  {/* Shared Media */}
                  <div className="bg-card rounded-lg p-6">
                    <h3 className="text-lg font-medium mb-4">Shared Media</h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-accent/20">
                        <Camera className="w-8 h-8 text-primary" />
                        <div>
                          <p className="font-medium">{sharedMedia && sharedMedia?.filter((media) => media.media_type === 'photo').length}</p>
                          <p className="text-sm text-muted-foreground">Photos</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-accent/20">
                        <Video className="w-8 h-8 text-primary" />
                        <div>
                          <p className="font-medium">{sharedMedia && sharedMedia?.filter((media) => media.media_type === 'video').length}</p>
                          <p className="text-sm text-muted-foreground">Videos</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-accent/20">
                        <FileText className="w-8 h-8 text-primary" />
                        <div>
                          <p className="font-medium">{sharedMedia && sharedMedia?.filter((media) => media.media_type === 'file' || media.media_type === 'audio').length}</p>
                          <p className="text-sm text-muted-foreground">Files</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* Settings Tab */}
                <TabsContent value="settings" className="space-y-6">
                  {/* Privacy & Actions */}
                  <div className="bg-card rounded-lg p-6">
                    <h3 className="text-lg font-medium mb-4">Privacy & Actions</h3>
                    <div className="space-y-3">
                      {authUser.user.blocked_users.includes(user.id)?<Button onClick={handleUnBlockUser} variant="outline" className="w-full justify-start">
                        {loadingUnBlock? <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Unblocking User...</>:<>
                          <Shield className="w-4 h-4 mr-2"/>
                          Unblock User</>}
                      </Button>:<Button onClick={handleBlockUser} variant="outline" className="w-full justify-start">
                        {loadingBlock?<>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Blocking User...
                        </>:<>
                        <Shield className="w-4 h-4 mr-2" />
                        Block User
                        </>}
                      </Button>}
                      {isThereConv && <Button variant="outline" onClick={handleDeleteConversation} className="w-full justify-start">
                        Delete Chat
                      </Button>}
                      {isFriend(user.id) && <Button variant="destructive" onClick={handleRemoveFriend} className="w-full">
                        Delete Contact
                      </Button>}
                    </div>
                  </div>
                </TabsContent>
              </Tabs>}
              {authUser.user.id === user.id &&  <div className="bg-card rounded-lg p-6">
                    <h3 className="text-lg font-medium mb-4">Contact Information</h3>
                    <div className="space-y-4">
                      {user?.mobile &&  <div className="flex items-center gap-3">
                        <Phone className="w-5 h-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">Phone</p>
                          <p className="text-muted-foreground">{user?.mobile}</p>
                        </div>
                      </div>}

                      {user?.date_of_birth &&  <div className="flex items-center gap-3">
                        <Calendar className="w-5 h-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">Date Of Birth</p>
                          <p className="text-muted-foreground">{formatDate(user.date_of_birth)}</p>
                        </div>
                      </div>}

                      <div className="flex items-center gap-3">
                        <Mail className="w-5 h-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">Email</p>
                          <p className="text-muted-foreground">{user?.email}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <Calendar className="w-5 h-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">Joined</p>
                          <p className="text-muted-foreground">{formatTime(user?.created_at)}</p>
                        </div>
                      </div>
                    </div>
                  </div>}


                {/* Friends Stats */}
              {loading?<div className="grid md:grid-cols-2 gap-6">
                  <div className="bg-card rounded-lg p-6 text-center">
                    <Skeleton style={{width:'100%',height:'100px'}}/>
                  </div>

                  <div className="bg-card rounded-lg p-6 text-center">
                    <Skeleton style={{width:'100%',height:'100px'}}/>
                  </div>
                </div> : <div className={`grid ${authUser.user.id === user.id ? 'md:grid-cols-1':'md:grid-cols-2'} gap-6`}>
                <ShowFriends isMutual={false} userIds={user.friends.map((u) => u.id)}/>

                {authUser.user.id !== user.id && <ShowFriends isMutual={true} userIds={mutualFriends.map((u) => u.id)}/>}
                </div>}

                {/* Recent Activity */}
              {authUser.user.id !== user.id && ( loading?
                <div className={'bg-card rounded-lg p-6'}>
                   <Skeleton style={{width:'100%',height:'20px',marginBottom:'10px'}}/>
                    <Skeleton style={{width:'100%',height:'50px'}} count={3}/>
                </div>:
                <div className="bg-card rounded-lg  p-6">
                  <h2 className="text-lg font-semibold mb-6">Recent Activity</h2>
                  <div className="space-y-4">
                    <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                      <div className="w-8 h-8 bg-green-500/10 rounded-full flex items-center justify-center">
                        <MessageCircle className="w-4 h-4 text-green-500" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium">Joined the "Web Developers" group</p>
                        <p className="text-xs text-muted-foreground">2 hours ago</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                      <div className="w-8 h-8 bg-blue-500/10 rounded-full flex items-center justify-center">
                        <Camera className="w-4 h-4 text-blue-500" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium">Updated profile picture</p>
                        <p className="text-xs text-muted-foreground">1 day ago</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                      <div className="w-8 h-8 bg-purple-500/10 rounded-full flex items-center justify-center">
                        <Edit3 className="w-4 h-4 text-purple-500" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium">Updated bio information</p>
                        <p className="text-xs text-muted-foreground">3 days ago</p>
                      </div>
                    </div>
                  </div>
                </div>)
              }
            </div>
          </div>
        </ScrollArea>
      </div>}
    </div>
  );
}

export default UserProfile;
