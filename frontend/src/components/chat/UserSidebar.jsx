import React, {useEffect, useState} from "react";
import {
    Phone,
    Mail,
    Calendar,
    User,
    Share,
    FileText,
    Link,
    Video,
    Image,
    Play,
    Download,
    Loader2, Ban, UserPlus, UserMinus, ExternalLink, Trash2
} from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar.jsx";
import { Separator } from "@/components/ui/separator.tsx";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area.jsx";
import  MediaCarousel  from "../util-components/MediaCarousel.jsx";
import {useNavigate, useParams} from "react-router-dom";
import {useAuthContext} from '@/context/useAuthContext.jsx'
import useGetLinkDetails from "../../hooks/USER/USER_RELATED/useGetLinkDetails.jsx";
import EditChatPopup from "../util-components/EditChatPopup.jsx";
import useAddFriend from "../../hooks/USER/USER_RELATED/useAddFriend.jsx";
import useRemoveFriend from "../../hooks/USER/USER_RELATED/useRemoveFriend.jsx";
import useBlockUser from "../../hooks/USER/USER_RELATED/useBlockUser.jsx";
import useDeleteConversation from "../../hooks/USER/CONVERSATION/useDeleteConversation.jsx";

 function UserSidebar() {
  const {authUser} = useAuthContext()
  const {convId} = useParams()
  const conversation = authUser.user.conversations.find((conv) => conv.id == convId )
  const user = conversation.participants.find((userX) => userX.id != authUser.user.id)
   const media = authUser.user.conv_messages.map((convM) =>{
     convM.media = convM.media.map((prev) => ({...prev,created_at:convM.created_at,messageId:convM.id,senderId:convM.sender.id}))
     return convM.media.length > 0 ?  convM.media : null
   }).filter((med) => med !== null).flat()
  const [carouselOpen, setCarouselOpen] = useState(false);
  const [selectedMediaIndex, setSelectedMediaIndex] = useState(0);
  const [activeMediaType, setActiveMediaType] = useState('all');
   let documents = media.filter(med => med.media_type == 'file')

  const filteredMedia = media.filter(item => {
    if (activeMediaType === 'all') return true;
    if (activeMediaType === 'photos') return item.media_type === 'photo';
    if (activeMediaType === 'videos') return item.media_type === 'video';
    return false;
  });

   const openCarousel = (id) => {
     let index = media.findIndex((item) => item.id.toString() == id.toString());
     setSelectedMediaIndex(index);
     setCarouselOpen(true);
   };
   const {getLinkD} = useGetLinkDetails()
   const [links,setLinks] = useState([])
   const [loading,setLoading] = useState(false)
   useEffect(() => {
     const getThem = async () => {
       let linksD = []
       for (const message of authUser.user.conv_messages) {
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
   }, [authUser.user.conv_messages]);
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
    const {blockUser,loadingBlock} = useBlockUser()
    const handleBlockUser = async () => {
        await blockUser(user.id)
    }
    const {addFriend} = useAddFriend()
    const handleAddFriend = async () => {
        await addFriend(user.id)
    }

     const {removeFriend} = useRemoveFriend()
    const handleRemoveFriend = async () => {
        await removeFriend(user.id)
    }


    const isFriend = (userId) => {
        const friend = authUser.user.friends.find((frX) => frX.id === userId)
        return friend ? true : false
    }

    const navigate = useNavigate()

      const {deleteConversation} = useDeleteConversation()

    const handleDeleteConversation = async () => {
        await deleteConversation(conversation.id)
    }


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

  return (
    <ScrollArea className="w-80 h-screen bg-card border-l border-border flex flex-col overflow-auto relative">
      {/* Profile Header */}
      <div className="p-6 text-center">
            <Avatar className="w-24 h-24 mx-auto mb-4">
              <AvatarImage src={user.profile_pic} />
              <AvatarFallback className="bg-primary text-primary-foreground text-2xl">
                {user.fullname.charAt(0)}
              </AvatarFallback>
            </Avatar>

            <h2 className="text-xl font-semibold flex items-center justify-center text-foreground mb-3 hover:underline hover:text-blue-500 hover:cursor-pointer" onClick={() => navigate('/profile/'+user.id)}>
              {user.fullname}    <ExternalLink className={'w-5 h-5 ml-2'} />
            </h2>
        {user?.profession && <p className="text-muted-foreground text-sm mb-4">
          {user?.profession}
        </p>}

       <EditChatPopup conv={conversation}/>
      </div>

      <Separator />

      {/* Profile Details */}
      <div className="flex-1 p-6 space-y-6">
        {/* Mobile */}
        {user?.mobile && <div className="space-y-2">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Phone className="w-4 h-4"/>
            <span className="text-sm font-medium">Mobile</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-foreground">{user.mobile}</span>
            <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
              <Phone className="w-3 h-3"/>
            </Button>
          </div>
        </div>}

        {/* Email */}
        {user?.email && <div className="space-y-2">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Mail className="w-4 h-4"/>
            <span className="text-sm font-medium">Email</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-foreground text-sm break-all">{user.email}</span>
            <Button variant="ghost" size="sm" className="h-6 w-6 p-0 flex-shrink-0">
              <Mail className="w-3 h-3"/>
            </Button>
          </div>
        </div>}

        {/* Date of Birth */}
        {user?.date_of_birth && <div className="space-y-2">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Calendar className="w-4 h-4"/>
            <span className="text-sm font-medium">Date Of Birth</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-foreground">{formatDate(user.date_of_birth)}</span>
            <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
              <Calendar className="w-3 h-3"/>
            </Button>
          </div>
        </div>}

        {/* Gender */}
        {user?.gender && <div className="space-y-2">
          <div className="flex items-center gap-2 text-muted-foreground">
            <User className="w-4 h-4"/>
            <span className="text-sm font-medium">Gender</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-foreground">{user.gender}</span>
            <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
              <User className="w-3 h-3"/>
            </Button>
          </div>
        </div>}

        {/* Shared Media */}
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
                onClick={() =>  openCarousel(media[0].id)}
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
              variant={activeMediaType === 'photos' ? 'default' : 'ghost'}
              size="sm"
              className="flex-1 h-7 text-xs"
              onClick={() => setActiveMediaType('photos')}
            >
              <Image className="w-3 h-3 mr-1" />
              Photos
            </Button>
            <Button
              variant={activeMediaType === 'videos' ? 'default' : 'ghost'}
              size="sm"
              className="flex-1 h-7 text-xs"
              onClick={() => setActiveMediaType('videos')}
            >
              <Video className="w-3 h-3 mr-1" />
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
                    {['photo','video'].includes(item.media_type) ? ( item.media_type === 'photo' ? (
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
                    ) ):
                      <div key={item.id}  className="w-full h-full bg-blue-100 rounded-md flex items-center justify-center ">
                        <img className={'group-hover:hidden w-10 h-10'} src={'/file_icons/' + item?.media_name?.split('.').pop() + '.png'}/>
                      </div>
                    }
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
                    <div onClick={() => handleDownloadMedia(doc.media_file,doc.media_name)}  key={doc.id} className="flex items-center gap-3 p-2 hover:bg-muted rounded-md cursor-pointer group">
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
              <div className="space-y-2 max-h-40 overflow-y-auto  " >
                {links.map((link) => (
                    <a href={link.url} target={'_blank'} key={link.id} className="w-full flex   items-center gap-3 p-2 hover:bg-muted rounded-md cursor-pointer">
                      <div className="w-8 h-8 bg-green-100 rounded-md flex items-center justify-center">
                        {link.icon?<img src={link.icon} className={'w-4 h-4 rounded-sm'}/>:<Link className="w-4 h-4 text-green-600" />}
                      </div>
                      <div className="w-[80%]">
                        <p className="text-sm font-medium truncate ">{link.title.slice(0,29)}...</p>
                        <p className="text-xs text-muted-foreground truncate  ">{link.url.slice(0,29)}...</p>
                        <p className="text-xs text-muted-foreground truncate">{formatTime(link.created_at)}</p>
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
          selectedIndex={selectedMediaIndex}
        />
      </div>

        <Separator/>

        {loadingBlock?  <div className="flex items-center justify-center p-3  hover:bg-destructive/10 transition-colors cursor-pointer group">
                <Loader2 className="w-5 h-5 mr-3 text-destructive group-hover:scale-110 transition-transform" />
                <p className="text-destructive font-medium group-hover:text-destructive/90">Blocking User...</p>
     </div> :   <div onClick={handleBlockUser} className="flex items-center justify-center p-3  hover:bg-destructive/10 transition-colors cursor-pointer group">
                <Ban className="w-5 h-5 mr-3 text-destructive group-hover:scale-110 transition-transform" />
                <p className="text-destructive font-medium group-hover:text-destructive/90">Block User</p>
     </div>}

        <Separator/>

         <div onClick={handleDeleteConversation} className="flex items-center justify-center p-3  hover:bg-destructive/10 transition-colors cursor-pointer group">
                <Trash2 className="w-5 h-5 mr-3 text-destructive group-hover:scale-110 transition-transform" />
                <p className="text-destructive font-medium group-hover:text-destructive/90">Delete Chat</p>
     </div>
        <Separator/>
           {isFriend(user.id) ?    <div onClick={handleRemoveFriend} className="flex items-center justify-center p-3  hover:bg-destructive/10 transition-colors cursor-pointer group">
                <UserMinus className="w-5 h-5 mr-3 text-destructive group-hover:scale-110 transition-transform" />
                <p className="text-destructive font-medium group-hover:text-destructive/90">Remove Friend</p>
     </div>:
        <div onClick={handleAddFriend} className="flex items-center justify-center p-3  hover:bg-primary/10 transition-colors cursor-pointer group">
                <UserPlus className="w-5 h-5 mr-3 text-primary group-hover:scale-110 transition-transform" />
                <p className="text-primary font-medium group-hover:text-primary/90">Add Friend</p>
     </div>
           }
    </ScrollArea>
  );
}
export default UserSidebar