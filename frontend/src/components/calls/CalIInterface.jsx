import React, {useCallback, useEffect, useRef, useState} from 'react';
import { Avatar, AvatarImage, AvatarFallback } from '../ui/avatar.jsx';
import { Button } from '../ui/button.jsx';
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Video,
  VideoOff,
  VolumeX,
  Volume2,
  MoreVertical,
  Minimize2,
  Maximize2,
  X, PhoneMissed, MonitorDown, MonitorUp, CircleCheckBig
} from 'lucide-react';
import {useAuthContext} from "../../context/useAuthContext.jsx";
import {useSocketContext} from "../../context/useSocketContext.jsx";
import {DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger} from "../ui/dropdown-menu";
import {Select, SelectContent, SelectItem, SelectLabel, SelectTrigger} from "../ui/select.jsx";
import CallDuration from "./CallDuration.jsx";

const CallInterface = ({
  caller,
  onEndCall,
  callType,
  onAnswer,
  onReject,
  localVideoRef,
  remoteVideoRef,
  localStream,
  remoteStream,
  setCallState,
  peerConnection,
  devices,
  selectedDevices,
  handleChangeDevice
}) => {
  const {authUser} = useAuthContext()
  const [isCameraOff, setIsCameraOff] = useState({
    local:true,
    remote:true
  });
  const [endDuration,setEndDuration] = useState("00:00")
  const [isMicMuted, setIsMicMuted] = useState({
  local:true,
  remote:true
  });
  const [isScreenShared, setIsScreenShared] = useState({
      local:false,
      remote:false
  });
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const {socket} = useSocketContext()

    const isMobile = () => {
      return /Mobi|Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent);
    };

  const isInitialized = useRef(null)
  useEffect(() => {
    if (callType.callType === 'ended') {
      setEndDuration(sessionStorage.getItem('callD'))
    }
  }, [callType]);


  const [dragPosition, setDragPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartPos = useRef({ x: 0, y: 0 });
  const elementStartPos = useRef({ x: 0, y: 0 });
  const dragOffset = useRef({ x: 0, y: 0 });

  const handleTouchStart = useCallback((e) => {
    if (!isMinimized) return;

    e.preventDefault();
    const touch = e.touches[0];
    dragStartPos.current = { x: touch.clientX, y: touch.clientY };
    elementStartPos.current = { ...dragPosition };
    setIsDragging(true);
  }, [isMinimized, dragPosition]);
  const handleTouchMove = useCallback((e) => {
    if (!isDragging || !isMinimized) return;

    e.preventDefault();
    const touch = e.touches[0];
    const deltaX = touch.clientX - dragStartPos.current.x;
    const deltaY = touch.clientY - dragStartPos.current.y;

    setDragPosition({
      x: elementStartPos.current.x + deltaX,
      y: elementStartPos.current.y + deltaY
    });
  }, [isDragging, isMinimized]);
  const handleTouchEnd = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleDragStart = (e) => {
  if (!isMinimized) return;

  const rect = e.currentTarget.getBoundingClientRect();
  dragOffset.current = {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
  };
  setIsDragging(true);

  const dragImage = new Image();
  dragImage.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  e.dataTransfer.setDragImage(dragImage, 0, 0);
  e.dataTransfer.effectAllowed = 'move';
};

const handleDrag = (e) => {
  if (!isDragging || !isMinimized) return;

  if (e.clientX !== 0 && e.clientY !== 0) {
    setDragPosition({
      x: e.clientX - dragOffset.current.x,
      y: e.clientY - dragOffset.current.y,
    });
  }
};

const handleDragEnd = () => {
  setIsDragging(false);
};



useEffect(() => {
  if (localStream) {
    const audioTracks = localStream.getAudioTracks();
    if (audioTracks.length > 0) {
      audioTracks[0].enabled = !isMicMuted.local;
    }
  }
  socket.send(JSON.stringify({
      event: 'call-controls',
      action: 'mic',
      value: isMicMuted.local,
      receiver_id: caller?.id
    }));

}, [localStream, isMicMuted.local]);  // Re-run

useEffect(() => {
  if (!socket || isInitialized.current){
    return
  }

  isInitialized.current = true

  if (callType?.option === 'voice' ) {
    console.log('bad')
    // setTimeout(() => {
      socket.send(JSON.stringify({
      event: 'call-controls',
      action: 'mic',
      value: false,
      receiver_id: caller?.id
    }));
    // },2000)
    setIsMicMuted((prev) => ({...prev,local: false}))
  }
  else if (callType?.option === 'video') {
    setTimeout(() => {
      socket.send(JSON.stringify({
      event: 'call-controls',
      action: 'camera',
      value: false, // Send enabled state (opposite of isCameraOff)
      receiver_id: caller?.id
    }));
    },2000)
    setIsCameraOff(prev => ({...prev, local: false}));
    if (localStream) {
      const videoTracks = localStream.getVideoTracks();
      if (videoTracks.length > 0) {
        videoTracks[0].enabled = true; // Enable for video calls
      }
    }
  }
  else if(!callType?.option) {
    console.log('fi')
      // Mute camera by default
  const videoTracks = localStream?.getVideoTracks();
  if (videoTracks?.length > 0) {
    videoTracks[0].enabled = false;
  }

  // Mute mic by default
  const audioTracks = localStream?.getAudioTracks();
  if (audioTracks?.length > 0) {
    audioTracks[0].enabled = false;
  }

  // Notify the other peer
  if (socket) {
    socket.send(JSON.stringify({
      event: 'call-controls',
      action: 'camera',
      value: true, // true means camera is off
      receiver_id: caller?.id
    }));

    socket.send(JSON.stringify({
      event: 'call-controls',
      action: 'mic',
      value: true, // true means mic is muted
      receiver_id: caller?.id
    }));
  }
  }
}, [callType, localStream]);

  useEffect(() => {
    if (localVideoRef.current){
      localVideoRef.current.srcObject = localStream
      localVideoRef.current.muted = true
    }
    if (remoteVideoRef.current){
      remoteVideoRef.current.srcObject = remoteStream
    }
  },[localStream,remoteStream,remoteVideoRef.current,localVideoRef.current])

  const handleMicToggle = () => {
  const newMicState = !isMicMuted.local;
  setIsMicMuted(prev => ({...prev, local: newMicState}));

  // Toggle local video track
  if (localStream) {
    const audioTracks = localStream.getAudioTracks();
    if (audioTracks.length > 0) {
      audioTracks[0].enabled = !newMicState; // Enable/disable based on new state
    }
  }

  // Notify other peer
  if (socket) {
    socket.send(JSON.stringify({
      event: 'call-controls',
      action: 'mic',
      value: newMicState, // Send enabled state (opposite of isCameraOff)
      receiver_id: caller?.id
    }));
  }
};

  const handleScreenShareToggle = async () => {
    try {
      if (!isScreenShared.local) {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: false
        });

        if (localStream) {
          const videoTracks = localStream.getVideoTracks();
          if (videoTracks.length > 0) {
            localStream.removeTrack(videoTracks[0]);
          }
          const screenTrack = screenStream.getVideoTracks()[0];
          localStream.addTrack(screenTrack);

          // IMPORTANT: Replace the track in the peer connection
          const senders = peerConnection.getSenders();
          const videoSender = senders.find(s => s.track && s.track.kind === 'video');
          if (videoSender) {
            await videoSender.replaceTrack(screenTrack);
          }
        }

        // Track for when user stops sharing
        screenStream.getVideoTracks()[0].onended = () => {
          handleScreenShareToggle(); // This will toggle back to camera
        };

        setIsScreenShared(prev => ({...prev, local: true}));
        setIsCameraOff((prev) => ({...prev,local: true}))

        // Notify other peer
        if (socket) {
          socket.send(JSON.stringify({
            event: 'call-controls',
            action: 'screen',
            value: true,
            receiver_id: caller?.id
          }));
          socket.send(JSON.stringify({
            event: 'call-controls',
            action: 'camera',
            value: true,
            receiver_id: caller?.id
          }));
        }
      } else {
        // Stop screen sharing and switch back to camera
        const cameraStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true
        });

        if (localStream) {
          const videoTracks = localStream.getVideoTracks();
          if (videoTracks.length > 0) {
            localStream.removeTrack(videoTracks[0]);
          }
          const cameraTrack = cameraStream.getVideoTracks()[0];
          localStream.addTrack(cameraTrack);

          // IMPORTANT: Replace the track in the peer connection
          const senders = peerConnection.getSenders();
          const videoSender = senders.find(s => s.track && s.track.kind === 'video');
          if (videoSender) {
            await videoSender.replaceTrack(cameraTrack);
          }
        }

        setIsScreenShared(prev => ({...prev, local: false}));
        setIsCameraOff((prev) => ({...prev,local: false}))

        // Notify other peer
        if (socket) {
          socket.send(JSON.stringify({
            event: 'call-controls',
            action: 'screen',
            value: false,
            receiver_id: caller?.id
          }));
           socket.send(JSON.stringify({
            event: 'call-controls',
            action: 'camera',
            value: false,
            receiver_id: caller?.id
          }));
        }
      }
    } catch (error) {
      console.error('Error toggling screen share:', error);
    }
  };

  const handleCameraToggle = async () => {
  const newCameraState = !isCameraOff.local;
  setIsCameraOff(prev => ({...prev, local: newCameraState}));

  // If screen sharing is active, stop it first
  if (isScreenShared.local) {
    try {
      // First stop the screen sharing
      const videoTracks = localStream.getVideoTracks();
      const screenTrack = videoTracks.find(t => t.label.includes('screen'));

      if (screenTrack) {
        // Stop the screen track
        screenTrack.stop();
        localStream.removeTrack(screenTrack);

        // Replace with camera track in peer connection
        const cameraStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true
        });
        const cameraTrack = cameraStream.getVideoTracks()[0];
        localStream.addTrack(cameraTrack);

        // Update peer connection
        const senders = peerConnection.getSenders();
        const videoSender = senders.find(s => s.track?.kind === 'video');
        if (videoSender) {
          await videoSender.replaceTrack(cameraTrack);
        }

        // Update states
        setIsScreenShared(prev => ({...prev, local: false}));

        // Notify other peer
        if (socket) {
          socket.send(JSON.stringify({
            event: 'call-controls',
            action: 'screen',
            value: false,
            receiver_id: caller?.id
          }));
        }
      }
    } catch (error) {
      console.error('Error stopping screen share:', error);
    }
  }

  // Toggle camera state for non-screen sharing case
  if (localStream && !isScreenShared.local) {
    const videoTracks = localStream.getVideoTracks();
    if (videoTracks.length > 0) {
      videoTracks[0].enabled = !newCameraState;
    }
  }

  // Notify other peer about camera state
  if (socket) {
    socket.send(JSON.stringify({
      event: 'call-controls',
      action: 'camera',
      value: newCameraState,
      receiver_id: caller?.id
    }));
  }
};
  const handleListenToCallControlMessages = (event) => {
    let message = JSON.parse(event.data)
    if (message.event === 'callControls'){
        switch (message.action){
          case 'camera':
            const isRemoteCameraEnabled = message.call_control.value;
            setIsCameraOff(prev => ({...prev, remote: isRemoteCameraEnabled}));
            break;

          case 'mic':
            const isRemoteMicEnabled = message.call_control.value;
            console.log(isRemoteMicEnabled,'is it')
            setIsMicMuted(prev => ({...prev, remote: isRemoteMicEnabled}));
            break;
          case 'screen':
          const isScreenSharedC = message.call_control.value;
          setIsScreenShared(prev => ({...prev, remote: isScreenSharedC}));
          break;
        }
    }
  }

  useEffect(() => {
    if (!socket) return
    socket.addEventListener('message',handleListenToCallControlMessages)
    return () => {
    socket.removeEventListener('message',handleListenToCallControlMessages)
    }
  },[socket])

  const handleAudioToggle = () => {
    const newAudioState = !isAudioMuted;
    setIsAudioMuted(newAudioState);
    if (remoteVideoRef.current) {
      remoteVideoRef.current.muted = newAudioState;
    }
  };

     if (callType.callType === 'incoming') {
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
            <div className="bg-gradient-to-br from-background to-background/95 rounded-3xl shadow-2xl border border-border/20 p-8 w-80 mx-4">
              <div className="text-center space-y-6">
                {/* Caller Avatar */}
                <div className="relative mx-auto w-32 h-32">
                  <Avatar className="w-full h-full ring-4 ring-primary/20">
                    <AvatarImage src={caller.profile_pic} alt={caller.fullname} />
                    <AvatarFallback className="text-2xl bg-gradient-to-br from-primary to-accent text-primary-foreground">
                      {caller.fullname[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2">
                    <div className="bg-green-500 rounded-full p-2 animate-pulse">
                      <Phone className="h-4 w-4 text-white" />
                    </div>
                  </div>
                </div>

                {/* Caller Info */}
                <div className="space-y-2">
                  <h3 className="text-xl font-semibold text-foreground">{caller.fullname}</h3>
                  <p className="text-sm text-muted-foreground">{callType.status}</p>
                </div>

                {/* Call Actions */}
                <div className="flex justify-center gap-8 pt-4">
                  <Button
                    onClick={onReject}
                    size="lg"
                    className="h-16 w-16 rounded-full bg-destructive hover:bg-destructive/90 text-white shadow-lg"
                  >
                    <PhoneOff className="h-6 w-6" />
                  </Button>

                  <Button
                    onClick={onAnswer}
                    size="lg"
                    className="h-16 w-16 rounded-full bg-green-500 hover:bg-green-600 text-white shadow-lg"
                  >
                    <Phone className="h-6 w-6" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        );
     }

     if (callType.callType === 'outgoing') {
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
            <div className="bg-gradient-to-br from-background to-background/95 rounded-3xl shadow-2xl border border-border/20 p-8 w-80 mx-4">
              <div className="text-center space-y-6">
                {/* Contact Avatar */}
                <div className="relative mx-auto w-32 h-32">
                 <Avatar className="w-full h-full ring-4 ring-primary/20">
                    <AvatarImage src={caller.profile_pic} alt={caller.fullname} />
                    <AvatarFallback className="text-2xl bg-gradient-to-br from-primary to-accent text-primary-foreground">
                      {caller.fullname[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2">
                    <div className="bg-primary rounded-full p-2 animate-pulse">
                      <Phone className="h-4 w-4 text-white" />
                    </div>
                  </div>
                </div>

                {/* Contact Info */}
                <div className="space-y-2">
                  <h3 className="text-xl font-semibold text-foreground">{caller.fullname}</h3>
                  <p className="text-sm text-muted-foreground">{callType.status}</p>
                </div>

                {/* Call Controls Preview */}
                <div className="flex justify-center gap-4 py-2">
                  <div onClick={handleMicToggle} className={`p-3 rounded-full  cursor-pointer ${isMicMuted.local ? 'bg-destructive/20' : 'bg-secondary'}`}>
                    {isMicMuted.local?<MicOff className="h-5 w-5 text-destructive" />:<Mic className="h-5 w-5 text-secondary-foreground" />}
                  </div>
                  <div onClick={handleCameraToggle}  className={`p-3 rounded-full cursor-pointer ${isCameraOff.local ? 'bg-destructive/20' : 'bg-secondary'}`}>
                    {isCameraOff.local ? <VideoOff className="h-5 w-5 text-destructive" /> : <Video className="h-5 w-5 text-secondary-foreground" />}
                  </div>
                </div>

                {/* End Call Action */}
                <Button
                  onClick={onEndCall}
                  size="lg"
                  className="h-16 w-16 rounded-full bg-destructive hover:bg-destructive/90 text-white shadow-lg mx-auto"
                >
                  <PhoneOff className="h-6 w-6" />
                </Button>
              </div>
            </div>
          </div>
        );
    }

      // Call Ended Interface
    if (callType.callType === 'ended') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
        <div className="bg-gradient-to-br from-background to-background/95 rounded-3xl shadow-2xl border border-border/20 p-8 w-80 mx-4">
          <div className="text-center space-y-6 relative">
            {/* Close Button */}
            <Button
              onClick={() => {
                setCallState({option:'',status:'',callType:"",duration:""})
                sessionStorage.removeItem('callD')
              }}
              variant="ghost"
              size="sm"
              className="absolute -top-6 -right-2 h-8 w-8 p-0 "
            >
              <X className="h-4 w-4" />
            </Button>

            {/* Caller Avatar */}
            <div className="relative mx-auto w-32 h-32">
              <Avatar className="w-full h-full ring-4 ring-primary/20">
                    <AvatarImage src={caller.profile_pic} alt={caller.fullname} />
                    <AvatarFallback className="text-2xl bg-gradient-to-br from-primary to-accent text-primary-foreground">
                      {caller.fullname[0]}
                    </AvatarFallback>
                  </Avatar>
            </div>

            {/* Call Info */}
            <div className="space-y-2">
              <h3 className="text-xl font-semibold text-foreground">{caller.fullname}</h3>
              <p className="text-sm text-muted-foreground">{callType.status}</p>
              {callType.status.includes('rejected') || callType.status.includes('online') || !endDuration ?
                  <div className="w-full flex items-center justify-center bg-muted/30 rounded-lg p-3 mt-4">
                  <section className={'p-5 w-fit h-fit rounded-full bg-destructive text-destructive-foreground'}>
                    <PhoneMissed className={'w-4 h-4'}/>
                  </section>
              </div>
                  :<div className="bg-muted/30 rounded-lg p-3 mt-4">
                  <p className="text-lg font-medium text-foreground">{endDuration || "undefined"}</p>
                <p className="text-xs text-muted-foreground">Call duration</p>
              </div>}
            </div>
          </div>
        </div>
      </div>
    );
  }



  return (
       <div
      className={`fixed z-[999] ${isMinimized ? '' : 'inset-0'} ${!isMinimized && 'flex items-center justify-center bg-transparent'}`}
      style={isMinimized ? {
        left: `${dragPosition.x}px`,
        top: `${dragPosition.y}px`,
      } : {}}
    >
      <div
        className={`${isMinimized ? 'w-full h-full !rounded-3xl cursor-move select-none' : 'w-full h-full md:w-[90%] md:h-[90%] lg:w-[70%] lg:h-[85%] xl:w-[60%] xl:h-[80%]'} flex flex-col bg-card rounded-none md:rounded-2xl shadow-2xl border border-border/20 overflow-hidden`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
         onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDrag={handleDrag}
      draggable={isMinimized}
        style={{ touchAction: isMinimized ? 'none' : 'auto' }}
        style={{ touchAction: isMinimized ? 'none' : 'auto' }}
      >
        {/* Header */}
        <div className={`flex items-center justify-between ${isMinimized ? 'h-[40%]' : 'h-16 md:h-[12%]'} p-4 bg-gradient-to-r from-primary/10 to-accent/10 border-b border-border/20 ${isMinimized ? 'cursor-move touch-none' : ''}`}>
          <div className="flex items-center gap-3">
            <Avatar className="w-8 h-8 md:w-10 md:h-10">
              <AvatarImage src={caller.profile_pic} alt={caller.fullname} />
              <AvatarFallback className="text-xl md:text-2xl bg-gradient-to-br from-primary to-accent text-primary-foreground">
                {caller.fullname[0]}
              </AvatarFallback>
            </Avatar>
            <div>
              <h4 className="font-medium text-foreground text-sm md:text-base">{caller.fullname.length > 15 && isMinimized ?caller.fullname.slice(0,12)+'...':caller.fullname }</h4>
              {callType.callType === "active" && <CallDuration callType={callType.callType} />}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              onClick={() => {
                setIsMinimized(!isMinimized);
                if (!isMinimized) {
                  setDragPosition({ x: 0, y: 0 });
                }
              }}
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
            >
              {isMinimized ? <Maximize2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-48 bg-background/95 backdrop-blur-sm border shadow-lg rounded-xl p-1">
                <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="cursor-pointer hover:bg-accent/10 focus:bg-accent/10 rounded-lg mx-1 my-0.5 transition-colors">
                  <Select onValueChange={(deviceId) => handleChangeDevice('video', deviceId, isCameraOff.local)}>
                    <SelectTrigger className={'border-0 relative h-fit w-[100%] !p-0 bg-transparent flex justify-start focus:outline-none !rounded-[2px]'}>
                      <Video className="mr-3 h-4 w-4 text-accent" />
                      <span className="font-medium mr-2">Change Video</span>
                    </SelectTrigger>
                    <SelectContent>
                      {devices['videoInput'].map((device) => (
                        <SelectItem className={'pl-2'} key={device.label} value={device.deviceId}>
                          <div className={'w-full flex items-center justify-start p-0'}>
                            {selectedDevices.video.deviceId === device.deviceId && <CircleCheckBig className={'w-3 h-3 mr-3'} />}{device.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="cursor-pointer hover:bg-accent/10 focus:bg-accent/10 rounded-lg mx-1 my-0.5 transition-colors">
                  <Select onValueChange={(deviceId) => handleChangeDevice('mic', deviceId, isMicMuted.local)}>
                    <SelectTrigger className={'border-0 relative h-fit w-[100%] !p-0 bg-transparent flex justify-start focus:outline-none !rounded-[2px]'}>
                      <Mic className="mr-3 h-4 w-4 text-accent" />
                      <span className="font-medium mr-2">Change Mic</span>
                    </SelectTrigger>
                    <SelectContent>
                      {devices['audioInput'].map((device) => (
                        <SelectItem key={device.label} className={'pl-2'} value={device?.deviceId}>
                          <div className={'w-full flex items-center justify-start p-0'}>
                            {selectedDevices.mic.deviceId === device.deviceId && <CircleCheckBig className={'w-3 h-3 mr-3'} />} {device.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="cursor-pointer hover:bg-accent/10 focus:bg-accent/10 rounded-lg mx-1 my-0.5 transition-colors">
                  <Select onValueChange={(deviceId) => handleChangeDevice('audio', deviceId, isAudioMuted.local)}>
                    <SelectTrigger className={'border-0 relative h-fit w-[100%] !p-0 bg-transparent flex justify-start focus:outline-none !rounded-[2px]'}>
                      <Volume2 className="mr-3 h-4 w-4 text-accent" />
                      <span className="font-medium">Change Speaker</span>
                    </SelectTrigger>
                    <SelectContent>
                      {devices['audioOutput'].map((device) => (
                        <SelectItem key={device.label} className={'pl-2'} value={device.deviceId}>
                          <div className={'w-full flex items-center justify-start p-0'}>
                            {selectedDevices.audio.deviceId === device.deviceId && <CircleCheckBig className={'w-3 h-3 mr-3'} />}{device.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Video Area */}
        {!isMinimized && (
          <div className="relative h-[70%] bg-gradient-to-br from-muted to-muted/50 flex items-center justify-center">
            {/* Remote user status indicators */}
            <div className="absolute left-0 top-0 z-10 flex items-center gap-1 p-2">
              <div className={`p-2 rounded-full ${isMicMuted.remote ? 'bg-destructive/20' : 'bg-secondary'}`}>
                {isMicMuted.remote ? <MicOff className="h-4 w-4 text-destructive" /> : <Mic className="h-4 w-4 text-secondary-foreground" />}
              </div>
              <div className={`p-2 rounded-full ${isCameraOff.remote ? 'bg-destructive/20' : 'bg-secondary'}`}>
                {isCameraOff.remote ? <VideoOff className="h-4 w-4 text-destructive" /> : <Video className="h-4 w-4 text-secondary-foreground" />}
              </div>
              <div className={`p-2 rounded-full ${!isScreenShared.remote ? 'bg-destructive/20' : 'bg-secondary'}`}>
                {!isScreenShared.remote ? <MonitorDown className="h-4 w-4 text-destructive" /> : <MonitorUp className="h-4 w-4 text-secondary-foreground" />}
              </div>
            </div>

            {/* Remote video or avatar fallback */}
            {isCameraOff.remote && !isScreenShared.remote && (
              <div className="flex flex-col items-center justify-center w-full h-full">
                <Avatar className="w-24 h-24 md:w-32 md:h-32 ring-2 ring-primary/20">
                  <AvatarImage src={caller.profile_pic} alt={caller.fullname} />
                  <AvatarFallback className="text-xl md:text-2xl bg-gradient-to-br from-primary to-accent text-primary-foreground">
                    {caller.fullname[0]}
                  </AvatarFallback>
                </Avatar>
                <p className="mt-2 text-sm text-muted-foreground">Camera is off</p>
              </div>
            ) }
              <div className={`w-full h-full ${isCameraOff.remote?'hidden':''}`}>
                <video
                  id="remoteVideo"
                  playsInline
                  className="w-full h-full object-cover"
                  autoPlay
                  ref={remoteVideoRef}
                />
              </div>


            {/* Local video preview */}
            {isCameraOff.local && !isScreenShared.local && (
              <div className="absolute bottom-2 right-2 bg-gradient-to-r from-primary/10 to-accent/10 backdrop-blur-lg w-1/4 h-1/4 rounded-lg flex flex-col items-center justify-center">
                <Avatar className="w-8 h-8 md:w-10 md:h-10 mx-auto">
                  <AvatarImage src={authUser.user.profile_pic} alt={authUser.user.fullname} />
                  <AvatarFallback className="text-sm bg-gradient-to-br from-primary to-accent text-primary-foreground">
                    {authUser.user.fullname[0]}
                  </AvatarFallback>
                </Avatar>
                <p className="text-[10px] mt-1 text-muted-foreground">You</p>
              </div>
            )}
              <div className={`absolute bottom-2 right-2 w-1/4 h-1/4 rounded-lg overflow-hidden border-2 border-border ${isCameraOff.local?'hidden':''}`}>
                <video
                  playsInline
                  id="localVideo"
                  className="w-full h-full object-cover"
                  autoPlay
                  muted={true}
                  ref={localVideoRef}
                />
              </div>
          </div>
        )}

        {/* Controls */}
        <div className={`p-4 bg-background/95 ${isMinimized ? 'h-[30%]' : 'h-[18%]'} flex items-center justify-center border-t border-border/20`}>
          <div className="flex justify-center w-full items-center gap-2 md:gap-4">
            {!isMinimized && (
              <Button
                onClick={handleAudioToggle}
                variant={isAudioMuted ? "destructive" : "secondary"}
                size="lg"
                className="h-8 w-8 md:h-10 md:w-10 rounded-full"
              >
                {isAudioMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </Button>
            )}

            <Button
              onClick={handleMicToggle}
              variant={isMicMuted.local ? "destructive" : "secondary"}
              size="lg"
              className="h-8 w-8 md:h-10 md:w-10 rounded-full"
            >
              {isMicMuted.local ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </Button>

            {!isMinimized && !isMobile() && (
              <Button
                onClick={handleScreenShareToggle}
                variant={isScreenShared.local ? "destructive" : "secondary"}
                size="lg"
                className="h-8 w-8 md:h-10 md:w-10 rounded-full"
              >
                {isScreenShared.local ? <MonitorDown className="h-4 w-4" /> : <MonitorUp className="h-4 w-4" />}
              </Button>
            )}

            <Button
              onClick={handleCameraToggle}
              variant={isCameraOff.local ? "destructive" : "secondary"}
              size="lg"
              className="h-8 w-8 md:h-10 md:w-10 rounded-full"
            >
              {isCameraOff.local ? <VideoOff className="h-4 w-4" /> : <Video className="h-4 w-4" />}
            </Button>

            <Button
              onClick={onEndCall}
              variant="destructive"
              size="lg"
              className="h-8 w-8 md:h-10 md:w-10 rounded-full bg-destructive hover:bg-destructive/90"
            >
              <PhoneOff className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );

};

export default CallInterface;