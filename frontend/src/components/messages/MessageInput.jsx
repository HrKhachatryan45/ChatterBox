import React, { useState, useEffect, useRef } from 'react';
import { Button } from "../ui/button.jsx";
import {Paperclip, Send, Smile, X, Mic, Pause, Trash2, Edit} from "lucide-react";
import { Input } from "../ui/input.jsx";
import { useLocation, useParams } from "react-router-dom";
import Picker from '@emoji-mart/react';
import data from '@emoji-mart/data';
import useSendMessage from '../../hooks/USER/MESSAGE/useSendMessage.jsx'
import { ReactMediaRecorder } from 'react-media-recorder';
import {useAuthContext} from "@/context/useAuthContext";
import {useSocketContext} from "@/context/useSocketContext";
import VoicemailPlayer from "react-voicemail-player";
import 'react-voicemail-player/dist/react-voicemail-player.css'
import useEditMessage from "../../hooks/USER/MESSAGE/useEditMessage.jsx";
import {toast} from "../../hooks/use-toast"

function MessageInput() {

    const [messageText, setMessageText] = useState("");
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [selectedOne, setSelectedOne] = useState(null);
    const [fileSizes, setFileSizes] = useState({});
    const [mediaChanged, setMediaChanged] = useState(0);
    const [_, forceUpdate] = useState(0);
    const [typing, setTyping] = useState(0);
    const [startedRecording, setStartedRecording] = useState(false);

    const { authUser } = useAuthContext();
    const { sendMessage, loading,error:someError } = useSendMessage();
    const { socket } = useSocketContext();
    const location = useLocation();
    const isGroup = location.pathname.includes('group');
    const { groupId, convId } = useParams();



    const photosRef = useRef([]);
    const videosRef = useRef([]);
    const audiosRef = useRef([]);
    const filesRef = useRef([]);

    const document_names = {
        'docx': 'Microsoft Word Document',
        'pptx': 'Microsoft Power Point Document',
        'xlsx': 'Microsoft Excel Document',
        'pdf': 'Microsoft Edge PDF Document',
        'mp3': 'MP3 File'
    };

    const handleEmojiPick = (emoji) => {
        setMessageText((prev) => prev + emoji.native);
        setTyping((prev) => prev + 1);
    };

    const handleSendMessage = async (ev) => {
        ev.preventDefault();
        setShowEmojiPicker(false);

        const formdata = new FormData();
        if (isGroup) {
            formdata.append('groupId', groupId || '');
        } else {
            const conv = authUser.user.conversations.find((conv) => conv.id == convId);
            const receiver = conv?.participants?.find((user) => user.id != authUser.user.id);
            if (receiver) formdata.append('receiverId', receiver.id);
        }

        photosRef.current.forEach(({file}) => formdata.append('photos', file));
        videosRef.current.forEach(({file}) => formdata.append('videos', file));
        audiosRef.current.forEach(({file}) => formdata.append('audios', file));
        filesRef.current.forEach(({file}) => formdata.append('files', file));

        formdata.append('messageText', messageText);

        await sendMessage(formdata);

        setMessageText('');
        photosRef.current = [];
        videosRef.current = [];
        audiosRef.current = [];
        filesRef.current = [];
        setSelectedOne(null);
        setStartedRecording(false);
    };

    useEffect(() => {
        if (someError){
            setTimeout(() => {
                toast({
                    title: "Error",
                    description: someError,
                    variant: "destructive",
                });
            }, 500);
        }
    },[someError])

    const handleSelectMedia = (ev) => {
        const files = ev.target.files;
        if (!files) return;

        Array.from(files).forEach((file) => {
            const type = file.type.split('/')[0];
            const url = URL.createObjectURL(file);
            const media = {file, url};

            if (type === 'image') photosRef.current.push(media);
            else if (type === 'video') videosRef.current.push(media);
            else if (type === 'audio') audiosRef.current.push(media);
            else if (type === 'application') filesRef.current.push(media);

            forceUpdate(prev => prev + 1);
            setMediaChanged(prev => prev + 1);
        });
    };

    useEffect(() => {
        const priorityList = [photosRef, videosRef, audiosRef, filesRef];
        for (let ref of priorityList) {
            if (ref.current.length > 0) {
                setSelectedOne(ref.current[0]);
                break;
            }
        }
    }, [mediaChanged]);

    useEffect(() => {
        const getSizes = async () => {
            const sizes = {};
            for (const item of [...filesRef.current, ...audiosRef.current]) {
                const size = getSizeFromFile(item.file);
                sizes[item.file.name] = size;
            }
            setFileSizes(sizes);
        };
        getSizes();
    }, [mediaChanged]);

    const getSizeFromFile = (file) => {
        try {
            const contentLength = file.size;
            if (contentLength) {
                const sizeInBytes = parseInt(contentLength.toString());
                if (sizeInBytes < 1024) return `${sizeInBytes} B`;
                else if (sizeInBytes < 1024 ** 2) return (sizeInBytes / 1024).toFixed(2) + ' KB';
                else if (sizeInBytes < 1024 ** 3) return (sizeInBytes / 1024 ** 2).toFixed(2) + ' MB';
                else return (sizeInBytes / 1024 ** 3).toFixed(2) + ' GB';
            }
            return '';
        } catch (error) {
            console.error('Failed to fetch file size:', error);
            return '';
        }
    };

    const renderSelectedPreview = () => {
        if (!selectedOne) return null;
        const ext = selectedOne.file?.name?.split('.').pop();
        if (!ext) return null;

        if (ext === 'mp4') return (
            <div className="w-full h-full flex items-center justify-center">
                <video src={selectedOne.url} controls className="max-w-full max-h-48 rounded-lg" />
            </div>
        );

        if (['jpeg','jpg','png','avif'].includes(ext)) return (
            <div className="w-full h-full flex items-center justify-center">
                <img src={selectedOne.url} className="max-w-full max-h-48 rounded-lg object-cover" />
            </div>
        );

        return (
            <div className="flex flex-col items-center text-center p-4">
                <img src={`/file_icons/${ext === 'mp3' ? 'mp3' : ext}.png`} className="w-16 h-16 mb-2" alt={ext} />
                <div className="text-sm font-medium text-foreground">{selectedOne.file.name}</div>
                <div className="text-xs text-muted-foreground">{fileSizes[selectedOne.file.name]}, {document_names[ext]}</div>
            </div>
        );
    };

    const handleRemoveFile = () => {
        if (!selectedOne) return;
        const ext = selectedOne.file.name.split('.').pop();
        if (!ext) return;

        if (['docx','pptx','xlsx','pdf'].includes(ext)){
            filesRef.current = filesRef.current.filter((file) => file.file.name !== selectedOne.file.name);
            forceUpdate((prev) => prev + 1);
            setMediaChanged((prev) => prev + 1);
        }
        if (['png','jpg','jpeg','avif'].includes(ext)){
            photosRef.current = photosRef.current.filter((file) => file.file.name !== selectedOne.file.name);
            forceUpdate((prev) => prev + 1);
            setMediaChanged((prev) => prev + 1);
        }
        if (ext === 'mp4'){
            videosRef.current = videosRef.current.filter((file) => file.file.name !== selectedOne.file.name);
            forceUpdate((prev) => prev + 1);
            setMediaChanged((prev) => prev + 1);
        }
        if (ext === 'mp3'){
            audiosRef.current = audiosRef.current.filter((file) => file.file.name !== selectedOne.file.name);
            let btn = document.getElementById('clearAudio')
            btn.click()
            forceUpdate((prev) => prev + 1);
            setMediaChanged((prev) => prev + 1);
        }
    };

    useEffect(() => {
        if ([...photosRef.current,...videosRef.current,...audiosRef.current,...filesRef.current].length === 0){
            setSelectedOne(null);
        }
    }, [mediaChanged]);

    function blobToFile(blob, filename, mimeType = 'audio/webm') {
        return new File([blob], filename, { type: mimeType });
    }

    const conversation = authUser.user.conversations.find((conv) => conv.id == convId);
    const user = conversation?.participants?.find((userX) => userX.id != authUser.user.id);
    const group = authUser?.user?.groups?.find((groupX) => groupX.id === groupId);

    useEffect(() => {
        if (socket && typing){
            if (convId){
                socket.send(JSON.stringify({event:'typing',userId:user.id,convId}));
            }
            if (groupId){
                let members = group?.members?.filter((mem) => mem.id !== authUser.user.id).map((mem) => mem.id);
                socket.send(JSON.stringify({event:'typingGroup',members,groupId}));
            }
        }
    }, [socket,typing]);

    useEffect(() => {
        setMessageText('');
        photosRef.current = [];
        videosRef.current = [];
        audiosRef.current = [];
        filesRef.current = [];
        setSelectedOne(null);
        setStartedRecording(false);
    }, [location.pathname]);



    const hasMedia = [...photosRef.current, ...videosRef.current, ...audiosRef.current, ...filesRef.current].length > 0;
    const [isEdit,setIsEdit] = useState(false)
    const [messageId,setMessageId] = useState('')
     useEffect(() => {
      // Create the event listener function
      const handleEditText = (event) => {
        // Extract the message text and update state
        setMessageText(event?.detail?.message);
        setMessageId(event?.detail?.id)
        setIsEdit(true)
      };

      // Add the event listener
      window.addEventListener('editText', handleEditText);

      // Cleanup the event listener when the component unmounts
      return () => {
        window.removeEventListener('editText', handleEditText);
      };
    }, []); // Empty de


    const {editMessage,loadingEdit,success} = useEditMessage()
    const handleEditMessage = async (ev) => {
        ev.preventDefault()
        setShowEmojiPicker(false)
        await editMessage(messageId,messageText)
    }

    useEffect(() => {
        if (success){
            setIsEdit(false)
            setMessageText('')
            setMessageId('')
        }
    }, [success]);

    return (
        <form  className="p-4 border-t border-border bg-card relative" onSubmit={(ev) => ev.preventDefault()}>
            {/* Media Preview Popup */}
            {selectedOne?.file && (
                <div className="absolute bottom-20 left-4 right-4 bg-card border border-border rounded-lg shadow-lg p-4 z-50">
                    <div className="flex justify-between items-start mb-4">
                        <h3 className="text-sm font-medium text-foreground">Selected Media</h3>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={handleRemoveFile}
                            className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                        >
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>

                    <div className="mb-4 bg-muted rounded-lg p-2">
                        {renderSelectedPreview()}
                    </div>

                    <div className="flex gap-2 overflow-x-auto pb-2">
                        {[...photosRef.current, ...videosRef.current, ...filesRef.current, ...audiosRef.current].map((file, index) => {
                            const ext = file.file.name.split('.').pop();
                            const isSelected = selectedOne.file.name === file.file.name;
                            return (
                                <div
                                    key={index}
                                    className={`p-2 cursor-pointer rounded-md border-2 transition-colors ${
                                        isSelected ? 'border-primary bg-primary/10' : 'border-transparent hover:border-muted-foreground/20'
                                    }`}
                                    onClick={() => setSelectedOne(file)}
                                >
                                    {['jpeg', 'jpg', 'png', 'avif'].includes(ext) && (
                                        <img src={file.url} className="w-12 h-12 rounded object-cover" />
                                    )}
                                    {ext === 'mp4' && (
                                        <video src={file.url} className="w-12 h-12 rounded object-cover" />
                                    )}
                                    {['docx', 'xlsx', 'pptx', 'pdf', 'mp3'].includes(ext) && (
                                        <img src={`/file_icons/${ext}.png`} className="w-12 h-12" alt={ext} />
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            <div className="flex items-center gap-2 bg-muted rounded-full px-4 py-2">
                {!startedRecording && <div className="flex items-center gap-2">
                    <input
                        type="file"
                        multiple
                        onChange={handleSelectMedia}
                        className="hidden"
                        id="file-input"
                        accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                    />
                    <Button asChild type="button" variant="ghost" size="icon" className="hover:bg-muted">
                        <label htmlFor="file-input" className="cursor-pointer">
                            <Paperclip className="w-5 h-5"/>
                        </label>
                    </Button>
                </div>
                }

                {!startedRecording ? (
                    <Input
                        onKeyPress={(ev) => ev.key == 'Enter' && (!isEdit?handleSendMessage(ev):handleEditMessage(ev))}
                        placeholder="Type a message..."
                        value={messageText}
                        onChange={(e) => {
                            if (!isEdit) {
                                setTyping((prev) => prev + 1);
                            }
                            setMessageText(e.target.value);
                        }}
                        className="flex-1 border-0 placeholder:text-[14px] bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0"
                    />
                ) : (
                    <div className="flex-1 flex items-center justify-center">
                        <ReactMediaRecorder
                            audio
                            onStop={async (mediaBlobUrl, blob) => {
                                const file = await blobToFile(blob, 'voice_' + Date.now() + '.mp3', 'audio/mp3');
                                audiosRef.current.push({file: file, url: mediaBlobUrl});
                                forceUpdate(prev => prev + 1);
                                setMediaChanged(prev => prev + 1);
                            }}
                            render={({ status, startRecording, stopRecording, mediaBlobUrl, clearBlobUrl }) => (
                                <div className="flex items-center gap-2 w-full">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => {
                                            clearBlobUrl();
                                            audiosRef.current = audiosRef.current.filter(a => a.url !== mediaBlobUrl);
                                            setMediaChanged((prev) => prev + 1 )
                                            setStartedRecording(false);
                                        }}
                                        className="hover:bg-muted "
                                        id={'clearAudio'}
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </Button>

                                    {status !== 'recording' ? (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={startRecording}
                                            className="hover:bg-muted "
                                        >
                                            <Mic className="w-4 h-4" />
                                        </Button>
                                    ) : (
                                        <div className="flex items-center gap-2">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                onClick={stopRecording}
                                                className="hover:bg-muted"
                                            >
                                                <Pause className="w-4 h-4" />
                                            </Button>
                                            <div className="flex gap-1">
                                                <div className="w-2 h-2 bg-destructive rounded-full animate-pulse"></div>
                                                <div className="w-2 h-2 bg-destructive rounded-full animate-pulse delay-75"></div>
                                                <div className="w-2 h-2 bg-destructive rounded-full animate-pulse delay-150"></div>
                                            </div>
                                        </div>
                                    )}

                                    {status !== 'recording' && mediaBlobUrl && (
                                        <div className="flex-1"  >
                                            <VoicemailPlayer  barAlignment="bottom" >
                                                {(ref) => (
                                                    <audio ref={ref} src={mediaBlobUrl} />
                                                )}
                                            </VoicemailPlayer>
                                        </div>
                                    )}
                                </div>
                            )}
                        />
                    </div>
                )}

                <div className="flex items-center gap-2 relative">
                    {!startedRecording && (
                        <Button
                            type="button"
                            onClick={() => setStartedRecording(true)}
                            variant="ghost"
                            size="icon"
                            className="hover:bg-muted"
                        >
                            <Mic className="w-5 h-5" />
                        </Button>
                    )}

                    {showEmojiPicker && (
                        <div className="absolute bottom-12 right-2 z-50">
                            <Picker theme="light" data={data} onEmojiSelect={handleEmojiPick} />
                        </div>
                    )}

                    <Button
                        type="button"
                        onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                        variant="ghost"
                        size="icon"
                        className="hover:bg-muted xl:block lg:block md:block sm:block hidden"
                    >
                        <Smile className="w-5 h-5" />
                    </Button>

                    {isEdit ?  <Button
                        onClick={handleEditMessage}
                        className="bg-primary hover:bg-primary/90 text-primary-foreground"
                        disabled={!messageText.trim()}
                    >
                        {loadingEdit ? (
                            <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                        ) : (
                            <Edit className="w-4 h-4"/>
                        )}
                    </Button> : <Button
                        onClick={handleSendMessage}
                        className="bg-primary hover:bg-primary/90 text-primary-foreground"
                        disabled={!messageText.trim() && !hasMedia}
                    >
                        {loading ? (
                            <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                        ) : (
                            <Send className="w-4 h-4"/>
                        )}
                    </Button>}
                </div>
            </div>
        </form>
    );
}

export default MessageInput;