import React, {useEffect, useState} from "react";
import {X, ChevronLeft, ChevronRight, Download, Share, Play, Trash2} from "lucide-react";
import { Button } from "@/components/ui/button";
import {Dialog, DialogContent, DialogTitle} from "@/components/ui/dialog";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import useDeleteMedia from "../../hooks/USER/MESSAGE/useDeleteMedia.jsx";
import {useAuthContext} from "../../context/useAuthContext.jsx";
import ShareMessage from "./ShareMessage.jsx";

function MediaCarousel({ open, onOpenChange, mediaItems, selectedIndex , onSelect }) {
  const [currentIndex, setCurrentIndex] = useState(selectedIndex);
  const [selectedItems, setSelectedItems] = useState(new Set());

  useEffect(() => {
    setCurrentIndex(selectedIndex);
  }, [selectedIndex]);


  const nextMedia = () => {
    setCurrentIndex((prev) => (prev + 1) % mediaItems.length);
  };

  const prevMedia = () => {
    setCurrentIndex((prev) => (prev - 1 + mediaItems.length) % mediaItems.length);
  };
  const currentItem = mediaItems[currentIndex]
  const handleSelectItem = (item) => {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(item.id)) {
      newSelected.delete(item.id);
    } else {
      newSelected.add(item.id);
    }
    setSelectedItems(newSelected);
    onSelect?.(item);
  };

  if (!currentItem) return null;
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



    const handleDownloadSelected = async () => {
        const selectedItemsArray = mediaItems.filter(item => selectedItems.has(item.id));
        for (const item of selectedItemsArray) {
            try {
                await handleDownloadMedia(item.media_file, item.media_name);
                await new Promise(resolve => setTimeout(resolve, 500));
            } catch (error) {
                console.error(`Failed to download ${item.media_name}:`, error);
            }
        }
        setSelectedItems(new Set());
    };


    const handleDeleteSelected = async () => {
        const selectedItemsArray = mediaItems.filter((item) => selectedItems.has(item.id));
        for (const item of selectedItemsArray) {
            try {
                await handleDeleteMedia(item.messageId, item.id);
            } catch (error) {
                console.error(`Failed to delete ${item.media_name}:`, error);
            }
        }
        setSelectedItems(new Set());
    };

    const handleDownloadMedia = async (mediaUrl, mediaName) => {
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

    const {deleteMedia} = useDeleteMedia()

    const handleDeleteMedia = async (messageId,mediaId) => {
        await deleteMedia(messageId,mediaId)
    };

    const {authUser} = useAuthContext()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] p-0 bg-black border-none">
        <DialogTitle>Media Carousel</DialogTitle>
        <div className="relative h-full">
          {/* Header */}
          <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between p-4 bg-gradient-to-b from-black/50 to-transparent">
            <div className="text-white">
              <h3 className="font-medium">{currentItem.media_name}</h3>
              <p className="text-sm text-white/70">{formatTime(currentItem.created_at)}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={() => handleDownloadMedia(currentItem.media_file,currentItem.media_name)} className="text-white hover:bg-white/10">
                <Download className="w-5 h-5" />
              </Button>
              <Button variant="ghost" size="icon" onClick={(ev) => ev.stopPropagation()} className="text-white hover:bg-white/10">
                  <ShareMessage media_ids={[currentItem.id]} message_ids={[currentItem.messageId]} variant={"carousel"}/>
              </Button>
              {currentItem.senderId === authUser.user.id && <Button  onClick={() => handleDeleteMedia(currentItem.messageId,currentItem.id)} variant="ghost" size="icon"  className="text-white hover:bg-white/10">
                <Trash2 className="w-5 h-5" />
              </Button>}
              <Button variant="ghost" size="icon" className="text-white hover:bg-white/10" onClick={() => onOpenChange(false)}>
                <X className="w-5 h-5" />
              </Button>
            </div>
          </div>

          {/* Main Media */}
          <div className="h-[60vh] flex items-center justify-center bg-black">
            {currentItem.media_type === 'photo' ? (
              <img
                src={currentItem.media_file}
                alt={currentItem.name}
                className="max-h-full max-w-full object-contain"
              />
            ) : currentItem.media_type === 'video' ? (
              <video
                src={currentItem.media_file}
                controls
                className="max-h-[60%] max-w-[80%]"
              />
            ) : (
              <div className="text-center text-white">
                <div className="w-24 h-24 mx-auto mb-4 bg-white/10 rounded-lg flex items-center justify-center">
                    <img className={'w-20 h-20'} src={'/file_icons/' + currentItem?.media_name?.split('.').pop() + '.png'}/>
                </div>
                <p className="text-lg">{currentItem.media_name}</p>
              </div>
            )}
          </div>

          {/* Navigation Arrows */}
          {mediaItems.length > 1 && (
              <>
              <Button
                variant="ghost"
                size="icon"
                className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white hover:bg-white/10 rounded-full"
                onClick={prevMedia}
              >
                <ChevronLeft className="w-6 h-6" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-4 top-1/2 transform -translate-y-1/2 text-white hover:bg-white/10 rounded-full"
                onClick={nextMedia}
              >
                <ChevronRight className="w-6 h-6" />
              </Button>
            </>
          )}

          {/* Thumbnail Strip with Selection */}
          <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/50 to-transparent">
            {selectedItems.size > 0 && (
              <div className="mb-4 p-3 bg-black/70 rounded-lg">
                <div className="flex items-center gap-2 text-white text-sm mb-2">
                  <span>Selected: {selectedItems.size} item(s)</span>
                  <div className="flex gap-2">
                    <Button
                      onClick={handleDownloadSelected}
                      size="sm"
                      className="bg-primary/20 hover:bg-primary/30 text-white border border-primary/40 transition-all duration-200 hover:scale-105"
                    >
                      <Download className="w-4 h-4 mr-1" />
                      Download All
                    </Button>
                    <Button
                      onClick={handleDeleteSelected}
                      size="sm"
                      variant="destructive"
                      className="bg-destructive/20 hover:bg-destructive/30 text-white border border-destructive/40 transition-all duration-200 hover:scale-105"
                    >
                      <Trash2 className="w-4 h-4 mr-1" />
                      Delete All
                    </Button>
                  </div>
                </div>
                <ScrollArea className="w-full">
                  <div className="flex gap-2">
                    {mediaItems
                      .filter(item => selectedItems.has(item.id))
                      .map((item) => (
                        <div key={item.id} className="relative w-12 h-12 rounded-md overflow-hidden flex-shrink-0">
                          {item.media_type === 'photo' ? (
                            <img src={item.media_file} alt={item.media_name} className="w-full h-full object-cover" />
                          ) : item.media_type === 'video' ? (
                                  <div className="w-12 h-12  flex items-center justify-center relative">
                                    <Play className="w-6 h-6 text-white absolute" />
                                    <video  className={'w-full h-full object-cover'}>
                                      <source src={item.media_file}/>
                                    </video>
                                  </div>
                          ) : <div className="w-12 h-12 bg-blue-100 rounded-md flex items-center justify-center">
                            <img className={'w-8 h-8'} src={'/file_icons/' + item?.media_name?.split('.').pop() + '.png'}/>
                          </div>}
                        </div>
                      ))}
                  </div>
                  <ScrollBar orientation="horizontal"/>
                </ScrollArea>
              </div>
                )}


            <ScrollArea className="w-full">
              <div className="flex gap-2 pb-2">
                {mediaItems.map((item, index) => (
                  <div key={item.id} className="relative">
                    <button
                      onClick={() => setCurrentIndex(index)}
                      className={`relative w-16 h-16 rounded-md overflow-hidden flex-shrink-0 border-2 transition-colors ${
                        index === currentIndex ? 'border-white' : 'border-transparent'
                      }`}
                    >
                      {item.media_type === 'photo' ? (
                        <img
                          src={item.media_file}
                          alt={item.media_name}
                          className="w-full h-full object-cover"
                        />
                      ) : item.media_type === 'video' ? (
                              <div className="w-full h-full  flex items-center justify-center relative">
                                <Play className="w-6 h-6 text-white absolute" />
                                <video  className={'w-full h-full object-cover'}>
                                  <source src={item.media_file}/>
                                </video>
                              </div>

                      ) : (
                          <div
                              className="w-full h-full bg-white/10 flex items-center justify-center text-white text-xs">
                            <img className={'w-12 h-12'}
                                 src={'/file_icons/' + item?.media_name?.split('.').pop() + '.png'}/>

                          </div>
                      )}
                    </button>

                    {/* Selection checkbox */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectItem(item);
                      }}
                      className={`absolute top-[1px] left-[1px] w-5 h-5 border-2 flex items-center justify-center border-white transition-colors ${
                        selectedItems.has(item.id) ? 'bg-primary' : 'bg-black/50'
                      }`}
                    >
                      {selectedItems.has(item.id) && (
                        <span className="text-white text-xs">✓</span>
                      )}
                    </button>
                  </div>
                ))}
              </div>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
export default MediaCarousel