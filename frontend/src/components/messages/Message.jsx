import React, { useEffect, useRef, useState, forwardRef } from 'react';
import { Avatar, AvatarImage, AvatarFallback } from "../ui/avatar.jsx";
import { useCallback } from 'react';
import { useAuthContext } from "../../context/useAuthContext.jsx";
import VoicemailPlayer from "react-voicemail-player";
import {
    Check,
    CheckCheck,
    Clock,
    Download,
    MoreVertical,
    Copy,
    Share,
    Edit,
    Heart,
    Pin,
    Trash2,
    PinOff, CircleMinus
} from "lucide-react";
import useMarkMessageAsRead from "../../hooks/USER/MESSAGE/useMarkMessageAsRead.jsx";
import {Tooltip, TooltipContent, TooltipProvider, TooltipTrigger} from "../ui/tooltip";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator,
} from "../ui/dropdown-menu.jsx";
import {Button} from "../ui/button.jsx";
import useDeleteMessage from "../../hooks/USER/MESSAGE/useDeleteMessage.jsx";
import useDeleteMedia from "../../hooks/USER/MESSAGE/useDeleteMedia.jsx";
import usePinMessage from "../../hooks/USER/MESSAGE/usePinMessage.jsx";
import useUnPinMessage from "../../hooks/USER/MESSAGE/useUnpinMessage.jsx";
import MediaCarousel from "../util-components/MediaCarousel.jsx";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"
import useToggleReactToMessage from "../../hooks/USER/MESSAGE/useToggleReactToMessage.jsx";
import ShareMessage from "../util-components/ShareMessage.jsx";
import {Checkbox} from "../ui/checkbox.jsx";
import { useNavigate } from 'react-router-dom';

const document_names = {
  pdf: 'PDF', doc: 'Word', docx: 'Word',
  xls: 'Excel', xlsx: 'Excel', ppt: 'PowerPoint',
  pptx: 'PowerPoint', txt: 'Text', jpg: 'Image',
  jpeg: 'Image', png: 'Image', gif: 'Image',
  mp3: 'Audio', wav: 'Audio', mp4: 'Video',
  mov: 'Video', zip: 'Archive', rar: 'Archive'
};

const Message = forwardRef(({ message, isLast,media,selectedData,setSelectedData }, ref) => {
   const isMobile = () => {
    return /Mobi|Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent);
  };
  const { authUser } = useAuthContext();
  const isFromMe = message.sender.id === authUser.user.id;
  const [fileSizes, setFileSizes] = useState({});
  const { markAsRead } = useMarkMessageAsRead();
  const localRef = useRef();
  const navigate = useNavigate()
  const [mediaDropdownOpen, setMediaDropdownOpen] = useState({});
  const [messageDropdownOpen, setMessageDropdownOpen] = useState(false);

  const handleOpenMediaDropDown = (ev, mediaId) => {
    ev.preventDefault();
    setMediaDropdownOpen(prev => ({
      ...prev,
      [mediaId]: !prev[mediaId]
    }));
  };

  const handleOpenMessageDropDown = (ev) => {
    ev.preventDefault();
    setMessageDropdownOpen(!messageDropdownOpen);
  };

    const handleOpenMediaDropDownTouch = (ev, mediaId) => {
    ev.preventDefault();
    setMediaDropdownOpen(prev => ({
      ...prev,
      [mediaId]: !prev[mediaId]
    }));
  };

  const handleOpenMessageDropDownTouch = (ev) => {
    ev.preventDefault();
    setMessageDropdownOpen(!messageDropdownOpen);
  };


  const renderMessageWithLinks = () => {
  const linkRegex = /(?:https?|ftp|mailto):\/\/[^\s/$.?#].[^\s]*/g;

  const messageParts = [];
  let currentPlaceIndex = 0;

  const linksX = message.message.match(linkRegex);



  if (linksX?.length > 0) {
    for (const link of linksX) {
      const linkStartIndex = message.message.indexOf(link, currentPlaceIndex);
      if (linkStartIndex > currentPlaceIndex) {
        messageParts.push(message.message.slice(currentPlaceIndex, linkStartIndex));
      }
      messageParts.push(
        <a key={link} href={link} target="_blank" className={`underline`} rel="noopener noreferrer">
          {link}
        </a>
      );
      currentPlaceIndex = linkStartIndex + link.length;
    }
  }

  if (currentPlaceIndex < message.message.length) {
    messageParts.push(message.message.slice(currentPlaceIndex));
  }

  return <span>{messageParts}</span>;
};

  const setRefs = (node) => {
    localRef.current = node;
    if (typeof ref === 'function') {
      ref(node);
    } else if (ref) {
      ref.current = node;
    }
  };

    const formatTimeAgo = (timestamp) => {
        const now = new Date();
        const date = new Date(timestamp);
        const diffInMs = now.getTime() - date.getTime();
        const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
        const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
        const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

        if (diffInMinutes < 1) return 'Just now';
        if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
        if (diffInHours < 24) return `${diffInHours}h ago`;
        if (diffInDays < 7) return `${diffInDays}d ago`;
        return formatTime(timestamp);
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

  const getSizeFromURL = async (url) => {
    try {
      const response = await fetch(url, { method: 'HEAD' });
      const contentLength = response.headers.get('content-length');
      if (contentLength) {
        const sizeInBytes = parseInt(contentLength);
        if (sizeInBytes < 1024) return `${sizeInBytes} B`;
        if (sizeInBytes < 1024 ** 2) return `${(sizeInBytes / 1024).toFixed(1)} KB`;
        if (sizeInBytes < 1024 ** 3) return `${(sizeInBytes / 1024 ** 2).toFixed(1)} MB`;
        return `${(sizeInBytes / 1024 ** 3).toFixed(1)} GB`;
      }
    } catch (error) {
      console.error('Failed to fetch file size:', error);
      return 'Unknown size';
    }
  };

  useEffect(() => {
    const loadFileSizes = async () => {
      if (!message.media) return;

      const sizes = {};
      await Promise.all(message.media.map(async (media) => {
        if (media.media_type === 'file') {
          sizes[media.id] = await getSizeFromURL(media.media_file);
        }
      }));
      setFileSizes(sizes);
    };
    loadFileSizes();
  }, [message.media]);

    const [carouselOpen, setCarouselOpen] = useState(false);
  const [selectedMediaIndex, setSelectedMediaIndex] = useState(0);

    const openCarousel = (id) => {
     let index = media.findIndex((item) => item.id.toString() == id.toString());
     setSelectedMediaIndex(index);
     setCarouselOpen(true);
   };


  useEffect(() => {
    if (!localRef.current || isFromMe) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        const markAsReadIfNeeded = async () => {
          if (message.media?.length > 0) {
            await Promise.all(message.media
              .filter(media => !media.is_read)
              .map(media => markAsRead(message.id, media.id))
            );
          } else if (!message.is_read && (authUser.user.settings?.readReceipts ?? true)) {
            await markAsRead(message.id);
          }
        };
        markAsReadIfNeeded();
      }
    }, {
      threshold: 0.5,
      rootMargin: '0px 0px -100px 0px' // Adjust root margin for better detection
    });

    observer.observe(localRef.current);
    return () => observer.disconnect();
  }, [isFromMe, markAsRead, message]);

      // Handle message actions
    const handleCopyMessage = () => {
        if (message.message) {
            navigator.clipboard.writeText(message.message);
        }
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

    const {deleteMessage} = useDeleteMessage()
    const {deleteMedia} = useDeleteMedia()

    const handleDeleteMedia = async (mediaId) => {
        await deleteMedia(message.id,mediaId)
    };



    const handleDeleteMessage = async () => {
        await deleteMessage(message.id)
    };

    const handleEditMessage = () => {
        const event = new CustomEvent('editText', {
          detail: message, // Attach message as detail to the event
        });
        window.dispatchEvent(event)
    };

    const {toggleReactToMessage} = useToggleReactToMessage()
    const handleReaction = async (messageId,reaction,mediaId = null) => {
        await toggleReactToMessage(messageId,reaction,mediaId)
    };

    const {pinMessage} = usePinMessage()

    const handlePinMessage = async (messageId,mediaId = null) => {
        if (!mediaId){
            await pinMessage(messageId)
        }else {
            await pinMessage(messageId,mediaId)
        }
    };

    const {unPinMessage} = useUnPinMessage()


       const handleUnPinMessage = async (messageId,mediaId = null) => {
        if (!mediaId){
            await unPinMessage(messageId)
        }else {
            await unPinMessage(messageId,mediaId)
        }
    };

      const [mediaWidths, setMediaWidths] = useState([]);
  const mediaRefs = useRef([]);

  useEffect(() => {
    const widths = mediaRefs.current.map((mediaRef) => mediaRef?.clientWidth +10);
    setMediaWidths(widths);
  }, [message.media]);
  

  const handleToggleSelect = (id,type) => {
      setSelectedData((prev) => {
          if (!prev.some(x => x.id === id)){
              return [...prev,{type,id}]
          }else {
              return [...prev.filter(x => x.id !== id)]
          }
      })
  }
  
  const handleDownload = async (url, filename) => {
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    const link = document.createElement("a");
    link.href = window.URL.createObjectURL(blob);
    link.download = filename || "file";
    document.body.appendChild(link);
    link.click();
    link.remove();
  } catch (err) {
    console.error("Download failed:", err);
  }
};


  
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
   <TooltipProvider>
      <div
      ref={setRefs}
      className={`flex ${isFromMe ? 'justify-end' : 'justify-start'} mb-4 w-full  rounded-md px-4   `}
      data-message-id={message.id}
    >
      <div className={`flex items-end gap-2 w-full  ${isFromMe ? 'flex-row-reverse' : 'flex-row'}`}>
        {!isFromMe && (
          <Avatar onClick={() => navigate('/profile/'+message.sender?.id)} className="w-8 h-8 cursor-pointer ">
            <AvatarImage src={getShowingStatus(message.sender)?message.sender?.profile_pic:null} alt="Profile" />
            <AvatarFallback className="bg-accent text-accent-foreground text-xs">
              {message.sender?.fullname?.[0] || 'U'}
            </AvatarFallback>
          </Avatar>
        )}

        <div className={`flex flex-col gap-2 w-full ${isFromMe ? 'items-end' : 'items-start'} `}>
          {message.media?.map((media,index) => (
            <div
                onClick={(e) => {
            if (selectedData.length > 0) {
              handleToggleSelect(media.id, 'media');
            }
            }}
                key={media.id} className={`p-2 ${selectedData.some((u) => u.id === media.id)?'bg-primary/20 ':''} rounded-lg flex items-center w-full ${isFromMe ? 'flex-row justify-end' : '!justify-end flex-row-reverse '} group  relative`}>
            <DropdownMenu open={mediaDropdownOpen[media.id] || false}
        onOpenChange={(open) => setMediaDropdownOpen(prev => ({...prev, [media.id]: open}))}>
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
                    className="w-52 bg-background/95 backdrop-blur-sm border shadow-lg rounded-xl p-1"
                    sideOffset={8}
                >
                 <DropdownMenuItem
                    className="cursor-pointer hover:bg-accent/10 focus:bg-accent/10 rounded-lg mx-1 my-0.5 transition-colors"
                    onClick={() => handleDownloadMedia(media.media_file,media.media_name)}
                  >
                    <Download className="mr-3 h-4 w-4 text-accent" />
                    <span className="font-medium">Download</span>
                  </DropdownMenuItem>

                    <DropdownMenuItem
                        className="cursor-pointer hover:bg-blue-500/10 focus:bg-blue-500/10 rounded-lg mx-1 my-0.5 transition-colors"
                    >
                        <ShareMessage media_ids={[media.id]} message_ids={[]}/>
                    </DropdownMenuItem>



                    {media.is_pinned ?<DropdownMenuItem
                        onClick={(ev) => {
                            ev.stopPropagation()
                            handleUnPinMessage(message.id,media.id)
                        }}

                        className="cursor-pointer hover:bg-amber-500/10 focus:bg-amber-500/10 rounded-lg mx-1 my-0.5 transition-colors"
                    >
                        <PinOff className="mr-3 h-4 w-4 text-amber-500" />
                        <span className="font-medium">Unpin Message</span>
                    </DropdownMenuItem> : <DropdownMenuItem
                        onClick={(ev) => {
                            ev.stopPropagation()
                            handlePinMessage(message.id,media.id)
                        }}
                        className="cursor-pointer hover:bg-amber-500/10 focus:bg-amber-500/10 rounded-lg mx-1 my-0.5 transition-colors"
                    >
                        <Pin className="mr-3 h-4 w-4 text-amber-500" />
                        <span className="font-medium">Pin Message</span>
                    </DropdownMenuItem>}
                    
                  <DropdownMenuItem
                    onClick={(ev) => {
                        ev.stopPropagation()
                        handleToggleSelect(media.id,'media')
                    }}
                    className="cursor-pointer hover:bg-primary/10 focus:bg-primary/10 rounded-lg mx-1 my-0.5 transition-colors"
                >
                    {!selectedData.some(u => u.id === media.id)?<Check className="mr-3 h-4 w-4 text-primary" />:<CircleMinus className="mr-3 h-4 w-4 text-primary" />}
                    <span className="font-medium">{!selectedData.some(u => u.id === media.id)?'Select Media':'Deselect Media'}</span>
                </DropdownMenuItem>

                    {isFromMe && <DropdownMenuSeparator className="mx-2 my-2 border-t-2 border-gray-200" />}

                    {isFromMe && <DropdownMenuItem
                        onClick={(ev) => {
                            ev.stopPropagation()
                            handleDeleteMedia(media.id)
                        }}
                        className="cursor-pointer hover:bg-destructive/10 focus:bg-destructive/10   rounded-lg mx-1 my-0.5 transition-colors"
                    >
                        <Trash2 className="mr-3 h-4 w-4 text-destructive" />
                        <span className="font-medium ">Delete</span>
                    </DropdownMenuItem>}
                    <DropdownMenuSeparator className="mx-2 my-2 border-t-2 border-gray-200" />
                     <DropdownMenuItem
                  className="cursor-pointer hover:bg-amber-500/10 focus:bg-amber-500/10 rounded-lg mx-1 my-0.5 transition-colors"
                 >
                          <button
                            onClick={() => handleReaction(message.id,'👍',media.id)}
                            className={`flex ${media.reactions.find((rc) => rc.user_id === authUser.user.id)?.reaction_type  == '👍'?'bg-accent/20':''} items-center justify-center  rounded-lg hover:bg-accent/20 transition-colors text-xl`}
                            title="Like"
                          >
                            👍
                          </button>
                          <button
                            onClick={() => handleReaction(message.id,'❤️',media.id)}
                            className={`flex ${media.reactions.find((rc) => rc.user_id === authUser.user.id)?.reaction_type  == '❤️'?'bg-accent/20':''} items-center justify-center  rounded-lg hover:bg-accent/20 transition-colors text-xl`}
                            title="Love"
                          >
                            ❤️
                          </button>
                          <button
                            onClick={() => handleReaction(message.id,'😂',media.id)}
                            className={`flex ${media.reactions.find((rc) => rc.user_id === authUser.user.id)?.reaction_type  == '😂'?'bg-accent/20':''} items-center justify-center  rounded-lg hover:bg-accent/20 transition-colors text-xl`}
                            title="Laugh"
                          >
                            😂
                          </button>
                          <button
                            onClick={() => handleReaction(message.id,'😮',media.id)}
                            className={`flex ${media.reactions.find((rc) => rc.user_id === authUser.user.id)?.reaction_type  == '😮'} items-center justify-center  rounded-lg hover:bg-accent/20 transition-colors text-xl`}
                            title="Wow"
                          >
                            😮
                          </button>
                          <button
                            onClick={() => handleReaction(message.id,'😢',media.id)}
                            className={`flex ${media.reactions.find((rc) => rc.user_id === authUser.user.id)?.reaction_type  == '😢'?'bg-accent/20':''} items-center justify-center  rounded-lg hover:bg-accent/20 transition-colors text-xl`}
                            title="Sad"
                          >
                            😢
                          </button>
                          <button
                            onClick={() => handleReaction(message.id,'😡',media.id)}
                            className={`flex ${media.reactions.find((rc) => rc.user_id === authUser.user.id)?.reaction_type  == '😡'?'bg-accent/20':''} items-center justify-center  rounded-lg hover:bg-accent/20 transition-colors text-xl`}
                            title="Angry"
                          >
                            😡
                          </button>
                 </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
                  {selectedData.length > 0 && (
                              <div className={`absolute ${isFromMe ? 'left-[0px]' : 'right-[0px]'} top-1 transform -translate-y-1/2`}>
                                  <Checkbox className={`absolute mt-4  ${!isFromMe?'right-2':'left-2'}`} checked={selectedData.some((u) => u.id === media.id)}  onCheckedChange={(ev) =>{
                                      ev.stopPropagation()
                                       handleToggleSelect(media.id,'media')
                                  }}/>
                              </div>
                           )}
              <div              style={{ touchAction: isMobile() ? 'none' : 'auto' }}
                onContextMenu={(ev) => handleOpenMediaDropDown(ev, media.id)}
                onTouchStart={(ev) => handleOpenMediaDropDownTouch(ev, media.id)}  onClick={!['file','audio'].includes(media.media_type) ? (() => openCarousel(media.id)):null} className={`medFile rounded-2xl overflow-hidden  ${isFromMe ? 'bg-gradient-to-r from-chat-message-sent to-accent text-white rounded-br-md' : 'bg-chat-message-received text-foreground rounded-bl-md'}`}>
                {media.media_type === 'photo' && (
                  // <img
                  //   src={media.media_file}
                  //   alt="Shared content"
                  //   className="max-w-[250px] max-h-[250px] object-cover"
                  //   loading="lazy"
                  // />
                  <img
                    src={media.media_file}
                    alt="Shared content"
                    className="w-full h-auto max-w-full sm:max-w-[250px] md:max-w-[300px] lg:max-w-[400px] rounded-lg object-cover"
                    loading="lazy"
                  />
                )}
                {media.media_type === 'video' && (
                  // <video controls className="max-w-[250px] max-h-[250px]" preload="metadata">
                  //   <source src={media.media_file} type="video/mp4" />
                  // </video>
                     <video
                    controls
                    preload="metadata"
                    className="w-full h-auto max-w-full sm:max-w-[250px] md:max-w-[300px] lg:max-w-[400px] rounded-lg"
                  >
                    <source src={media.media_file} type="video/mp4" />
                  </video>
                )}
                {media.media_type === 'audio' && (
                  <div className="p-4 min-w-[200px]">
                    <VoicemailPlayer barAlignment="bottom">
                      {(playerRef) => <audio ref={playerRef} src={media.media_file} />}
                    </VoicemailPlayer>
                  </div>
                )}
                {media.media_type === 'file' && (
                  <div className="p-4 min-w-[250px] max-w-[300px]">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                        <img
                          src={`/file_icons/${media.media_name.split('.').pop()}.png`}
                          alt={document_names[media.media_name.split('.').pop()] || 'Document'}
                          className="w-6 h-6"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{media.media_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {fileSizes[media.id] && `${fileSizes[media.id]} • `}
                          {document_names[media.media_name.split('.').pop()] || 'Document'}
                        </p>
                      </div>
                    </div>
                    <a
                      onClick={() => handleDownload(media.media_file,media.media_name)}
                      className="flex cursor-pointer items-center justify-center gap-2 w-full py-2 px-4 rounded-lg bg-primary/10 hover:bg-primary/20 transition-colors text-sm font-medium"
                    >
                      <Download className="w-4 h-4" />
                      Download
                    </a>
                  </div>
                )}
              </div>
            {media.reactions && media.reactions.length > 0 && (
              <div className={`absolute ${isFromMe?'right-0':'left-0'}  bottom-[-20px] flex flex-wrap gap-1 mt-2 ${isFromMe ? 'justify-end' : 'justify-start'}`}>
                  <DropdownMenu >
                                <DropdownMenuTrigger asChild>
                      <button className="flex items-center gap-1 px-2 py-1 rounded-full bg-background/80 hover:bg-background border border-border/50 hover:border-border transition-all duration-200 hover:scale-105">
                            {media.reactions.reduce((acc, reaction) => {
                                    const { reaction_type } = reaction;
                                    if (!acc.find(r => r.reaction_type === reaction_type)) {
                                      acc.push(reaction)
                                    }
                                    return acc;
                                  }, []).map((reaction) => {
                                 let reactionCount = media.reactions.filter(r => r.reaction_type === reaction.reaction_type).length;
                                return (
                                    reactionCount > 1 ?<> <span key={reaction.user_id} className="text-sm flex items-center justify-center space-x-2">{reaction.reaction_type}</span><span>{reactionCount}</span></>:
                                        <span key={reaction.user_id} className="text-sm">{reaction.reaction_type}</span>
                                )
                            })}
                      </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent className="w-fit bg-background/95 backdrop-blur-sm border shadow-lg rounded-xl p-2">
                                  <div className="space-y-2">
                                    {media.reactions.map((reaction, idx) => {
                                        let user = message.groupId?
                                            authUser.user.groups.find((group) => group.id == message.groupId)?.members.find((mem) => mem.id == reaction.user_id)
                                            :authUser.user.conversations.find((conv) => conv.id === message.conversationId)?.participants?.find((ptc) => ptc.id === reaction.user_id)
                                      return (
                                          <div onClick={() => {
                                            if (authUser.user.id === reaction.user_id) {
                                              handleReaction(message.id, reaction.reaction_type,media.id);
                                            }
                                          }} key={idx} className="flex cursor-pointer items-center gap-3 p-2 rounded-lg hover:bg-accent/10">
                                        <Avatar className="w-6 h-6">
                                          <AvatarImage src={user?.profile_pic} alt="Profile" />
                                          <AvatarFallback className="bg-accent text-accent-foreground text-xs">
                                            {user?.fullname[0]}
                                          </AvatarFallback>
                                        </Avatar>
                                              <span className="text-sm font-medium">{user?.fullname.length > 15 ? user?.fullname.slice(0,12)+'...':user?.fullname }</span>
                                        <span className="ml-auto">{reaction?.reaction_type}</span>
                                      </div>
                                      )
                                    })}
                                  </div>
                                </DropdownMenuContent>
                              </DropdownMenu>
              </div>
            )}
            </div>
          ))}
            {message.message && (
                       <div

                           onClick={() => {
                            if (selectedData.length > 0) {
                              handleToggleSelect(message.id, 'message');
                            }
                            }}
                           className={` 
                       ${selectedData.some((u) => u.id === message.id)?'bg-primary/20':''}
                       flex gap-2 p-2 rounded-md group relative w-full items-center ${isFromMe ? 'justify-end' : '!justify-end flex-row-reverse'} `}>
                                  <DropdownMenu   open={messageDropdownOpen}
                                onOpenChange={setMessageDropdownOpen} >
                                        <DropdownMenuTrigger asChild>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className={`${isFromMe?'mr-2':'ml-2'} top-1 z-10 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity bg-background/80 backdrop-blur-sm hover:bg-muted border`}
                                            >
                                                <MoreVertical className="h-3 w-3" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent
                                            align={isFromMe ? "end" : "start"}
                                            className="w-52 bg-background/95 backdrop-blur-sm border shadow-lg rounded-xl p-1"
                                            sideOffset={8}
                                        >
                                                <DropdownMenuItem
                                                    onClick={(ev) => {
                                                        ev.stopPropagation()
                                                        handleCopyMessage()
                                                    }}
                                                    className="cursor-pointer hover:bg-primary/10 focus:bg-primary/10 rounded-lg mx-1 my-0.5 transition-colors"
                                                >
                                                    <Copy className="mr-3 h-4 w-4 text-primary" />
                                                    <span className="font-medium">Copy Message</span>
                                                </DropdownMenuItem>

                                            <DropdownMenuItem
                                                onClick={(ev) =>{
                                                     ev.stopPropagation()
                                                    ev.preventDefault()
                                                }}
                                                className="cursor-pointer hover:bg-blue-500/10 focus:bg-blue-500/10 rounded-lg mx-1 my-0.5 transition-colors"
                                            >
                                                <ShareMessage media_ids={[]} message_ids={[message.id]}/>
                                            </DropdownMenuItem>
                                                   {message.is_pinned ?<DropdownMenuItem
                                                        onClick={(ev) => {
                                                            ev.stopPropagation()
                                                            handleUnPinMessage(message.id)
                                                        }}
                                                        className="cursor-pointer hover:bg-amber-500/10 focus:bg-amber-500/10 rounded-lg mx-1 my-0.5 transition-colors"
                                                    >
                                                        <PinOff className="mr-3 h-4 w-4 text-amber-500" />
                                                        <span className="font-medium">Unpin Message</span>
                                                    </DropdownMenuItem> : <DropdownMenuItem
                                                        onClick={(ev) =>{
                                                            ev.stopPropagation()
                                                             handlePinMessage(message.id)
                                                        }}
                                                        className="cursor-pointer hover:bg-amber-500/10 focus:bg-amber-500/10 rounded-lg mx-1 my-0.5 transition-colors"
                                                    >
                                                        <Pin className="mr-3 h-4 w-4 text-amber-500" />
                                                        <span className="font-medium">Pin Message</span>
                                                    </DropdownMenuItem>}
                                                <DropdownMenuItem
                                                    onClick={(ev) => {
                                                        ev.stopPropagation()
                                                        handleToggleSelect(message.id,'message')
                                                    }}
                                                    className="cursor-pointer hover:bg-primary/10 focus:bg-primary/10 rounded-lg mx-1 my-0.5 transition-colors"
                                                >
                                                    {!selectedData.some(u => u.id === message.id)?<Check className="mr-3 h-4 w-4 text-primary" />:<CircleMinus className="mr-3 h-4 w-4 text-primary" />}
                                                    <span className="font-medium">{!selectedData.some(u => u.id === message.id)?'Select Message':'Deselect Message'}</span>
                                                </DropdownMenuItem>
                                            {isFromMe && <DropdownMenuSeparator className="mx-2 my-2 border-t-2 border-gray-200" />}

                                            {isFromMe && (
                                                <DropdownMenuItem
                                                    onClick={handleEditMessage}
                                                    className="cursor-pointer hover:bg-orange-500/10 focus:bg-orange-500/10 rounded-lg mx-1 my-0.5 transition-colors"
                                                >
                                                    <Edit className="mr-3 h-4 w-4 text-orange-500" />
                                                    <span className="font-medium">Edit</span>
                                                </DropdownMenuItem>
                                            )}

                                            {isFromMe && <DropdownMenuItem
                                                onClick={handleDeleteMessage}
                                                className="cursor-pointer hover:bg-destructive/10 focus:bg-destructive/10 focus:text-destructive rounded-lg mx-1 my-0.5 transition-colors"
                                            >
                                                    <Trash2 className="mr-3 h-4 w-4 text-destructive" />
                                                    <span className="font-medium ">Delete</span>
                                            </DropdownMenuItem>}
                                            <DropdownMenuSeparator className="mx-2 my-2 border-t-2 border-gray-200" />
                                                 <DropdownMenuItem
                                              className="cursor-pointer hover:bg-amber-500/10 focus:bg-amber-500/10 rounded-lg mx-1 my-0.5 transition-colors"
                                             >
                                                      <button
                                                        onClick={() => handleReaction(message.id,'👍')}
                                                        className={`flex ${message.reactions.find((rc) => rc.user_id == authUser.user.id )?.reaction_type == '👍' ? 'bg-accent/20':''} items-center justify-center  rounded-lg hover:bg-accent/20 transition-colors text-xl`}
                                                        title="Like"
                                                      >
                                                        👍
                                                      </button>
                                                      <button
                                                        onClick={() => handleReaction(message.id,'❤️')}
                                                        className={`flex ${message.reactions.find((rc) => rc.user_id == authUser.user.id )?.reaction_type == '️❤️' ? 'bg-accent/20':''} items-center justify-center  rounded-lg hover:bg-accent/20 transition-colors text-xl`}
                                                        title="Love"
                                                      >
                                                        ❤️
                                                      </button>
                                                      <button
                                                        onClick={() => handleReaction(message.id,'😂')}
                                                        className={`flex ${message.reactions.find((rc) => rc.user_id == authUser.user.id )?.reaction_type == '😂' ? 'bg-accent/20':''} items-center justify-center  rounded-lg hover:bg-accent/20 transition-colors text-xl`}
                                                        title="Laugh"
                                                      >
                                                        😂
                                                      </button>
                                                      <button
                                                        onClick={() => handleReaction(message.id,'😮')}
                                                        className={`flex ${message.reactions.find((rc) => rc.user_id == authUser.user.id )?.reaction_type == '😮' ? 'bg-accent/20':''} items-center justify-center  rounded-lg hover:bg-accent/20 transition-colors text-xl`}
                                                        title="Wow"
                                                      >
                                                        😮
                                                      </button>
                                                      <button
                                                        onClick={() => handleReaction(message.id,'😢')}
                                                        className={`flex ${message.reactions.find((rc) => rc.user_id == authUser.user.id )?.reaction_type == '😢' ? 'bg-accent/20':''} items-center justify-center  rounded-lg hover:bg-accent/20 transition-colors text-xl`}
                                                        title="Sad"
                                                      >
                                                        😢
                                                      </button>
                                                      <button
                                                        onClick={() => handleReaction(message.id,'😡')}
                                                        className={`flex ${message.reactions.find((rc) => rc.user_id == authUser.user.id )?.reaction_type == '😡' ? 'bg-accent/20':''} items-center justify-center  rounded-lg hover:bg-accent/20 transition-colors text-xl`}
                                                        title="Angry"
                                                      >
                                                        😡
                                                      </button>
                                             </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                              <div  style={{ touchAction: isMobile() ? 'none' : 'auto' }}
                            onContextMenu={handleOpenMessageDropDown}
                            onTouchStart={handleOpenMessageDropDownTouch} className={`px-4 py-2 w-fit relative rounded-2xl ${isFromMe ? 'bg-gradient-to-r from-chat-message-sent to-accent text-white rounded-br-md' : 'bg-chat-message-received !text-[#020817] rounded-bl-md'}`}>
                                {renderMessageWithLinks(message.message)}
                                {message.reactions && message.reactions.length > 0 && (
                                  <div className={`absolute ${isFromMe?'right-2':'left-2'}  bottom-[-20px] flex flex-wrap gap-1 mt-2 ${isFromMe ? 'justify-end' : 'justify-start'}`}>
                                      <DropdownMenu >
                                                    <DropdownMenuTrigger asChild>
                                          <button className="flex items-center gap-1 px-2 py-1 rounded-full bg-background/80 hover:bg-background border border-border/50 hover:border-border transition-all duration-200 hover:scale-105">
                                                {message.reactions.reduce((acc, reaction) => {
                                                        const { reaction_type } = reaction;
                                                        if (!acc.find(r => r.reaction_type === reaction_type)) {
                                                          acc.push(reaction)
                                                        }
                                                        return acc;
                                                      }, []).map((reaction) => {
                                                     let reactionCount = message.reactions.filter(r => r.reaction_type === reaction.reaction_type).length;
                                                    return (
                                                        reactionCount > 1 ?<> <span key={reaction.user_id} className="text-sm flex items-center justify-center space-x-2">{reaction.reaction_type}</span><span>{reactionCount}</span></>:
                                                            <span key={reaction.user_id} className="text-sm">{reaction.reaction_type}</span>
                                                    )
                                                })}
                                          </button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent className="w-fit bg-background/95 backdrop-blur-sm border shadow-lg rounded-xl p-2">
                                                      <div className="space-y-2">
                                                        {message.reactions.map((reaction, idx) => {
                                                            let user = message.groupId?
                                                                authUser.user.groups.find((group) => group.id == message.groupId)?.members.find((mem) => mem.id == reaction.user_id)
                                                                :authUser.user.conversations.find((conv) => conv.id === message.conversationId)?.participants?.find((ptc) => ptc.id === reaction.user_id)
                                                          return (
                                                              <div key={idx}  onClick={() => {
                                                                if (authUser.user.id === reaction.user_id) {
                                                                  handleReaction(message.id, reaction.reaction_type);
                                                                }
                                                              }} className="flex cursor-pointer items-center gap-3 p-2 rounded-lg hover:bg-accent/10">
                                                            <Avatar className="w-6 h-6">
                                                              <AvatarImage src={user?.profile_pic} alt="Profile" />
                                                              <AvatarFallback className="bg-accent text-accent-foreground text-xs">
                                                                {user?.fullname[0]}
                                                              </AvatarFallback>
                                                            </Avatar>
                                                            <span className="text-sm font-medium">{user?.fullname.length > 15 ? user?.fullname.slice(0,12)+'...':user?.fullname }</span>
                                                            <span className="ml-auto">{reaction?.reaction_type}</span>
                                                          </div>
                                                          )
                                                        })}
                                                      </div>
                                                    </DropdownMenuContent>
                                                  </DropdownMenu>
                                  </div>
                                )}
                              </div>
                           {selectedData.length > 0 && (
                              <div className={`absolute ${isFromMe ? 'left-[0px]' : 'right-[0px]'} top-1 transform -translate-y-1/2`}>
                                  <Checkbox className={`absolute mt-4  ${!isFromMe?'right-2':'left-2'}`} checked={selectedData.some((u) => u.id === message.id)}  onCheckedChange={(ev) =>{
                                      ev.stopPropagation()
                                       handleToggleSelect(message.id,'message')
                                  }}/>
                              </div>
                           )}
                       </div>
            )}

      <div className={`flex items-center gap-2 mt-1 ${isFromMe ? 'flex-row-reverse' : 'flex-row'}`}>
             {isFromMe && (
                                
              <Popover>
                <PopoverTrigger asChild>
                  <div className="flex items-center cursor-pointer">
                    {(message.message && message.is_read) ||
                    (message.media.length > 0 && message.media.every((item) => item.is_read)) ? (
                      <CheckCheck className="h-3 w-3 text-primary" />
                    ) : (
                      <Check className="h-3 w-3 text-muted-foreground" />
                    )}
                  </div>
                </PopoverTrigger>
                <PopoverContent  align={"end"}  side="top" className="flex items-center gap-2 w-fit px-2 py-2 text-sm">
                  <Clock className="h-3 w-3" />
                  {message.is_read
                    ? `Read ${formatTimeAgo(message.is_read || message.created_at)}`
                    : `Sent ${formatTimeAgo(message.created_at)}`}
                </PopoverContent>
              </Popover>
                )}
          <span className={`text-xs text-muted-foreground mt-1 ${isFromMe ? 'text-right' : 'text-left'}`}>
            {formatTime(message.created_at)}
          </span>

      </div>
        </div>
      </div>
    </div>
   <MediaCarousel
        open={carouselOpen}
        onOpenChange={setCarouselOpen}
        mediaItems={media}
        selectedIndex={selectedMediaIndex}
    />
   </TooltipProvider>
  );
});

Message.displayName = 'Message'; // components name in react components inspect section

export default Message;