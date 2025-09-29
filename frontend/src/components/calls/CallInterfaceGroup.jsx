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
    X, PhoneMissed, MonitorDown, MonitorUp, CircleCheckBig, Users, Star, CircleMinus
} from 'lucide-react';
import {useAuthContext} from "../../context/useAuthContext.jsx";
import {useSocketContext} from "../../context/useSocketContext.jsx";
import {DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger} from "../ui/dropdown-menu.jsx";
import {Select, SelectContent, SelectItem, SelectTrigger} from "../ui/select.jsx";
import CallDurationGroup from "./CallDurationGroup.jsx";
import RemoteVideo from "./RemoteVideo.jsx";
import {useNavigate} from "react-router-dom";

const CallInterfaceGroup = ({
  callState,
  localStream,
  remoteStreams,
  joinGroupCall,
  handleRejectCall,
  handleEndCall,
  setCallState,
  peerConnectionsRef,
  devices,
  selectedDevices,
  handleChangeDevice,
  setRemoteStreams,
  setLocalStream
}) => {
  const {authUser} = useAuthContext();
    const [isCameraOff, setIsCameraOff] = useState({});
  const [endDuration, setEndDuration] = useState("00:00");
  const [isMicMuted, setIsMicMuted] = useState({});
   const [isScreenShared, setIsScreenShared] = useState({});
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isOtherSharing,setIsOtherSharing] = useState(null)
    const [userHasToggled,setUserHasToggled] = useState({})
  const {socket} = useSocketContext();
  const group = authUser.user.groups.find((gc) => gc.id === callState.groupId);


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
       setIsScreenShared((prev) => ({
          ...prev,
        ...Object.fromEntries(Object.keys(remoteStreams).map((key) => [key, false]))
        }))
  }, []);

  const isMobile = () => {
    return /Mobi|Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent);
    };


const [showEndedUI, setShowEndedUI] = useState(false);
  useEffect(() => {
    if (callState.callType === 'ended') {
      setEndDuration(localStorage.getItem('callDGroup'));
      localStorage.setItem('activeCall',false)
          setShowEndedUI(true);   // <-- trigger modal visibility
    }
    else if(callState.callType === 'incoming' || callState.callType === 'outgoing' || callState.callType === 'active'){
        localStorage.setItem('activeCall',true)
    }
  }, [callState]);

const isInitialized = useRef(false);

    useEffect(() => {
        if (callState?.option === 'voice' && callState.callType == 'outgoing'){
            setIsCameraOff((prev) => ({...prev,[authUser.user.id]:true}))
            setIsMicMuted((prev) => ({...prev,[authUser.user.id]:false}))
        }
    }, [callState.option,callState.callType]);
useEffect(() => {
  if (!socket || isInitialized.current) return;

  // Only initialize once when call becomes active
  if (callState.callType === 'active' && !isInitialized.current) {
    isInitialized.current = true;
    console.log('Initializing call settings for', callState.option);

    // Apply initial states based on call type
    const applyInitialStates = () => {
      const initialStates = {
        camera: {},
        mic: {}
      };

      // Set defaults for all participants
      Object.keys(remoteStreams).forEach(key => {
        const isHost = key === callState?.host?.id;

        if (callState?.option === 'voice') {
          initialStates.camera[key] = true; // Camera off for voice
          initialStates.mic[key] = isHost ? false : true; // Host mic on, others off
        }
        else if (callState?.option === 'video') {
          initialStates.camera[key] = isHost ? false : true; // Host camera on
          initialStates.mic[key] = isHost ? false : true; // Host mic on
        }
        else {
          // Default case
          initialStates.camera[authUser.user.id] = true;
          initialStates.mic[authUser.user.id] = true;
        }
      });

      setIsCameraOff(prev => ({
        ...prev,
        ...initialStates.camera,
        [authUser.user.id]: userHasToggled.camera
          ? prev[authUser.user.id]
          : initialStates.camera[authUser.user.id]
      }));

      setIsMicMuted(prev => ({
        ...prev,
        ...initialStates.mic,
        [authUser.user.id]: userHasToggled.mic
          ? prev[authUser.user.id]
          : initialStates.mic[authUser.user.id]
      }));

      // Configure local stream
      if (localStream) {
        const videoTracks = localStream.getVideoTracks();
        const audioTracks = localStream.getAudioTracks();

        if (videoTracks.length > 0) {
          videoTracks[0].enabled = !(userHasToggled.camera
            ? isCameraOff[authUser.user.id]
            : initialStates.camera[authUser.user.id]);
        }

        if (audioTracks.length > 0) {
          audioTracks[0].enabled = !(userHasToggled.mic
            ? isMicMuted[authUser.user.id]
            : initialStates.mic[authUser.user.id]);
        }
      }

      // Broadcast initial states
      if (socket && callState.callType === 'active') {
        for (const ptc of callState.members) {
          if (ptc.id !== authUser.user.id) {
            socket.send(JSON.stringify({
              event: 'call-controls-group',
              action: 'camera',
              value: {
                value: userHasToggled.camera
                  ? isCameraOff[authUser.user.id]
                  : initialStates.camera[authUser.user.id],
                userId: authUser.user.id
              },
              receiver_id: ptc.id
            }));

            socket.send(JSON.stringify({
              event: 'call-controls-group',
              action: 'mic',
              value: {
                value: userHasToggled.mic
                  ? isMicMuted[authUser.user.id]
                  : initialStates.mic[authUser.user.id],
                userId: authUser.user.id
              },
              receiver_id: ptc.id
            }));
          }
        }
      }
    };

    applyInitialStates();
  }

  return () => {
    if (callState.callType === 'ended') {
      isInitialized.current = false;
      setUserHasToggled({ camera: false, mic: false, screen: false });
    }
  };
}, [callState.option, callState.callType, remoteStreams]);

    useEffect(() => {
  if (localStream) {
    const audioTracks = localStream.getAudioTracks();
    if (audioTracks.length > 0) {
      audioTracks[0].enabled = !isMicMuted[authUser.user.id];
    }
  }
     for (const ptc of callState.members) {
         if (ptc.id !== authUser.user.id) {
             socket.send(JSON.stringify({
                 event: 'call-controls-group',
                 action: 'mic',
                 value: {'value':isMicMuted[authUser.user.id],'userId':authUser.user.id},
                 receiver_id: ptc?.id
             }));
         }
     }

}, [localStream, isMicMuted[authUser.user.id]]);  // Re-run

    useEffect(() => {
  if (!socket || !isInitialized.current) return;

  Object.entries(remoteStreams).forEach(([userId, stream]) => {
    if (userId === authUser.user.id) return;

    const videoTracks = stream.getVideoTracks();

    if (videoTracks.length > 0) {
      const isCameraEnabled = videoTracks[0].enabled;
       setIsCameraOff((prev) => ({...prev,[userId]:isCameraEnabled}))
    }

  });

}, []);

  const replaceTrackForAll = async (newTrack, kind) => {
      for (const [participantId, pc] of  Object.entries(peerConnectionsRef.current)) {
          if (participantId !== authUser.user.id) {
            const senders = pc.getSenders();
          const sender = senders.find(s => s.track?.kind === kind);
          if (sender) {
              try {
                  await sender.replaceTrack(newTrack);
                  console.log(`Successfully replaced ${kind} track for ${participantId}`);
              } catch (error) {
                  console.error(`Failed to replace track for ${participantId}:`, error);
              }
          }
          }
      }
  };


  const handleCameraToggle = async () => {
    try {
        setUserHasToggled(prev => ({ ...prev, camera: true }));
      const userId = authUser.user.id;
      const isCurrentlySharing = isScreenShared[userId];
      if (!isCurrentlySharing){
          const newCameraState = !isCameraOff[authUser.user.id];
          setIsCameraOff(prev => ({...prev,[authUser.user.id]:newCameraState}));
          if (!localStream) return;
          const videoTracks = localStream.getVideoTracks();
          if (videoTracks.length > 0) {
            const track = videoTracks[0];
            track.enabled = !newCameraState;

            // Update all peer connections
            if (peerConnectionsRef?.current){
              Object.values(peerConnectionsRef?.current).forEach(pc => {
                const senders = pc.getSenders();
                const videoSender = senders.find(s => s.track?.kind === 'video');
                if (videoSender) videoSender.track.enabled = !newCameraState;
              });
            }

            for (const ptc of group.members) {
               if (socket) {
              if (ptc.id !== authUser.user.id) {

                socket.send(JSON.stringify({
                  event: 'call-controls-group',
                  action: 'screen',
                  value: {'value': false, 'userId': authUser.user.id},
                  receiver_id: ptc?.id
                }));
                socket.send(JSON.stringify({
                  event: 'call-controls-group',
                  action: 'camera',
                  value: {'value': newCameraState, 'userId': authUser.user.id},
                  receiver_id: ptc?.id
                }));
              }
            }
            }
          }
      }else {
          if (authUser.user.id !== callState.host.id){
            setIsOtherSharing(null)
          }
         const newCameraState = !isCameraOff[authUser.user.id];
          setIsCameraOff(prev => ({...prev,[authUser.user.id]:newCameraState}));
          setIsScreenShared(prev => ({...prev,[authUser.user.id]:false}));


          const videoTracks = localStream.getVideoTracks();
          const screenTrack = videoTracks.find(t => t.label.includes('screen'));

          screenTrack.stop();
          localStream.removeTrack(screenTrack);

        // Replace with camera track in peer connection
        const cameraStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true
        });
        const cameraTrack = cameraStream.getVideoTracks()[0];
        localStream.addTrack(cameraTrack);

        await replaceTrackForAll(cameraTrack,'video')

        for (const ptc of group.members) {
               if (socket) {
              if (ptc.id !== authUser.user.id) {

                socket.send(JSON.stringify({
                  event: 'call-controls-group',
                  action: 'screen',
                  value: {'value': false, 'userId': authUser.user.id},
                  receiver_id: ptc?.id
                }));
                socket.send(JSON.stringify({
                  event: 'call-controls-group',
                  action: 'camera',
                  value: {'value': newCameraState, 'userId': authUser.user.id},
                  receiver_id: ptc?.id
                }));
              }
            }
            }
      }
    } catch (error) {
      console.error('Camera toggle failed:', error);
      setIsCameraOff(prev => ({...prev, [authUser.user.id]:  !isCameraOff[authUser.user.id]}));

    }
  };

  const handleMicToggle = () => {
     try {
         setUserHasToggled(prev => ({ ...prev, mic: true }));
      const newMicState = !isMicMuted[authUser.user.id];
      setIsMicMuted(prev => ({...prev,[authUser.user.id]:newMicState}));

      if (!localStream) return;

      const audioTracks = localStream.getAudioTracks();
      if (audioTracks.length > 0) {
        const track = audioTracks[0];
        track.enabled = !newMicState;

        if (peerConnectionsRef?.current){
          Object.values(peerConnectionsRef?.current).forEach(pc => {
            const senders = pc.getSenders();
            const audioSender = senders.find(s => s.track?.kind === 'audio');
            if (audioSender) audioSender.track.enabled = !newMicState;
          });
        }

        for (const ptc of group.members) {
          if (ptc.id !== authUser.user.id){
             if (socket) {
          socket.send(JSON.stringify({
            event: 'call-controls-group',
            action: 'mic',
            value: {'value':newMicState,'userId':authUser.user.id},
            receiver_id: ptc?.id
          }));
        }
          }
        }
      }
    } catch (error) {
      console.error('Mic toggle failed:', error);
      setIsMicMuted(prev => ({...prev, [authUser.user.id]:  !isMicMuted[authUser.user.id]}));
    }
  };

  const handleAudioToggle = () => {
    const newAudioState = !isAudioMuted;
    setIsAudioMuted(newAudioState);
  };

  const handleScreenShareToggle = async () => {
    try {
        const userId = authUser.user.id;
        const isCurrentlySharing = isScreenShared[userId];

        if (!isCurrentlySharing) {
            const screenStream = await navigator.mediaDevices.getDisplayMedia({
                video: true,
                audio: false
            });

            const screenTrack = screenStream.getVideoTracks()[0];
            if (!screenTrack) console.log('No screen track available')

            const videoTracks = localStream.getVideoTracks();
            if (videoTracks.length > 0) {
                localStream.removeTrack(videoTracks[0]);
                videoTracks[0].stop();
            }

            localStream.addTrack(screenTrack);

            await replaceTrackForAll(screenTrack, 'video');


            screenTrack.onended = () => handleScreenShareToggle();

            setIsScreenShared(prev => ({ ...prev, [userId]: true }));
            setIsCameraOff(prev => ({ ...prev, [userId]: true }));

            if (authUser.user.id !== callState.host.id){
                setIsOtherSharing(userId)
            }

            for (const ptc of callState.connectedUsers) {
               if (socket) {
              if (ptc.id !== authUser.user.id) {

                socket.send(JSON.stringify({
                  event: 'call-controls-group',
                  action: 'screen',
                  value:  {'value': true, 'userId': authUser.user.id},
                  receiver_id: ptc?.id
                }));
                socket.send(JSON.stringify({
                  event: 'call-controls-group',
                  action: 'camera',
                  value: {'value': true, 'userId': authUser.user.id},
                  receiver_id: ptc?.id
                }));
              }
            }
            }

        } else {
            // Switch back to camera
            const cameraStream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: true
            });

            const cameraTrack = cameraStream.getVideoTracks()[0];
            if (!cameraTrack) console.log('No screen track available')

            // Replace screen track with camera track
            const videoTracks = localStream.getVideoTracks();
            if (videoTracks.length > 0) {
                localStream.removeTrack(videoTracks[0]);
                videoTracks[0].stop();
            }
            localStream.addTrack(cameraTrack);



            // Replace track in all peer connections
            await replaceTrackForAll(cameraTrack, 'video');



            // Update states
            setIsScreenShared(prev => ({ ...prev, [userId]: false }));
            setIsCameraOff(prev => ({ ...prev, [userId]: true }));
            if (authUser.user.id !== callState.host.id){
                setIsOtherSharing(null)
            }
              for (const ptc of callState.connectedUsers) {
               if (socket) {
              if (ptc.id !== authUser.user.id) {

                socket.send(JSON.stringify({
                  event: 'call-controls-group',
                  action: 'screen',
                  value:  {'value': false, 'userId': authUser.user.id},
                  receiver_id: ptc?.id
                }));
                socket.send(JSON.stringify({
                  event: 'call-controls-group',
                  action: 'camera',
                  value: {'value': true, 'userId': authUser.user.id},
                  receiver_id: ptc?.id
                }));
              }
            }
            }
        }
    } catch (error) {
        console.error('Error toggling screen share:', error);
    }
};

  useEffect(() => {
    remoteStreams[authUser.user.id] = localStream
  }, [remoteStreams,localStream]);

  const removePtc = (remove_ptc_id) => {
        setCallState(prev => ({
                        ...prev,
                        connectedUsers: prev.connectedUsers.filter((u) => u.id !== remove_ptc_id)
        }));

        setRemoteStreams(prev => {
            const updated = { ...prev };
            delete updated[remove_ptc_id];
            return updated;
        });

        if (peerConnectionsRef.current[remove_ptc_id]) {
            const peerConnection = peerConnectionsRef.current[remove_ptc_id];
            peerConnection.close();
            delete peerConnectionsRef.current[remove_ptc_id];
        }
  }

  const navigate = useNavigate()


    const handleListenToCallControlMessages = (event) => {
    let message = JSON.parse(event.data)
    if (message.event === 'callControlsGroup'){
        switch (message.action){
          case 'camera':
            const isRemoteCameraEnabled = message.call_control.value.value;
            const userId = message.call_control.value.userId
              console.log(userId,isRemoteCameraEnabled,'received',1699)
            setIsCameraOff(prev => ({...prev, [userId]: isRemoteCameraEnabled}));
            break;
          case 'mic':
            const isRemoteMicEnabled = message.call_control.value.value;
            const userIdM = message.call_control.value.userId
            setIsMicMuted(prev => ({...prev, [userIdM]: isRemoteMicEnabled}));
            break;
          case 'screen':
            const isScreenSharedC = message.call_control.value.value;
            const userIdS = message.call_control.value.userId
              console.log(userIdS,9595+'febc',isScreenSharedC)
              if (userIdS !== callState.host.id && isScreenSharedC){
                setIsOtherSharing(userIdS)
              }else if (userIdS !== callState.host.id) {
                  setIsOtherSharing(false)
              }
            setIsScreenShared(prev => ({...prev, [userIdS]: isScreenSharedC}));
            break;
            case 'makeHost':
                let newHost_id = message.call_control.value.newHost_id
                setCallState((prev) => ({...prev,host:group.members.find((m) => m.id === newHost_id)}))
            break;
            case 'removePtc':
                let remove_ptc_id = message.call_control.value.newHost_id
                 if (remove_ptc_id === authUser.user.id){
                    Object.values(peerConnectionsRef.current).forEach(pc => pc.close());
                    peerConnectionsRef.current = {};
                    if (localStream) {
                        localStream.getTracks().forEach(track => track.stop());
                        setLocalStream(null)
                    }

                    setRemoteStreams({});
                    setCallState({
                        callType: 'ended',
                        status: '',
                        groupId: callState.groupId,
                        host: null,
                        members: [],
                        connectedUsers: []
                    });
                    navigate(`/group/${message.data.group_id}`);
                 }else {
                     removePtc(remove_ptc_id)
                 }
        }
    }
  }
  const [openSideBar,setOpenSideBar] = useState(false)

  useEffect(() => {
    if (!socket) return
    socket.addEventListener('message',handleListenToCallControlMessages)
    return () => {
    socket.removeEventListener('message',handleListenToCallControlMessages)
    }
  },[socket])
    const handleHostControl = (userId,action) => {
        switch (action){
            case "makeHost":
                const activeUsers = [...new Set(callState.connectedUsers.map(user => user.id))];
                for (const recId of activeUsers) {
                    if (recId !== authUser.user.id ) {
                          socket.send(JSON.stringify({
                            'event':'host-control',
                            'action':'makeHost',
                            'host_id':callState.host.id,
                            'candidate_id':userId,
                             'receiver_id':recId
                        }))
                    }
                }
                setCallState((prev) => ({...prev,host:group.members.find((m) => m.id === userId)}))
            break
            case "removePtc":
                 const activeUsersC = [...new Set(callState.connectedUsers.map(user => user.id))];
                for (const recId of activeUsersC) {
                    if (recId !== authUser.user.id ) {
                        socket.send(JSON.stringify({
                        'event':'host-control',
                        'action':'removePtc',
                        'host_id':callState.host.id,
                        'candidate_id':userId,
                         'receiver_id':recId
                    }))
                    }
                }
                removePtc(userId)
        }
    }

    useEffect(() => {

        return () => {
            if (!callState.callType || callState.callType == ''){
                localStorage.removeItem('callDGroup')
            }
        }
    }, []);

    useEffect(() => {
      console.log(callState)
    },[callState])

  if (callState.callType === 'incoming') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
        <div className="bg-gradient-to-br from-background to-background/95 rounded-3xl shadow-2xl border border-border/20 p-8 w-80 mx-4">
          <div className="text-center space-y-6">
            <div className="relative mx-auto w-32 h-32">
              <Avatar className="w-full h-full ring-4 ring-primary/20">
                <AvatarImage src={callState.host.profile_pic} alt={callState.host.fullname} />
                <AvatarFallback className="text-2xl bg-gradient-to-br from-primary to-accent text-primary-foreground">
                  {callState.host.fullname[0]}
                </AvatarFallback>
              </Avatar>
              <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2">
                <div className="bg-green-500 rounded-full p-2 animate-pulse">
                  <Phone className="h-4 w-4 text-white" />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-semibold text-foreground">{callState.host.fullname}</h3>
              <p className="text-sm text-muted-foreground">{callState.status}</p>
            </div>

            <div className="flex justify-center gap-8 pt-4">
              <Button
                onClick={() => handleRejectCall(authUser.user.id)}
                size="lg"
                className="h-16 w-16 rounded-full bg-destructive hover:bg-destructive/90 text-white shadow-lg"
              >
                <PhoneOff className="h-6 w-6" />
              </Button>

              <Button
                onClick={joinGroupCall}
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

  if (callState.callType === 'outgoing') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
        <div className="bg-gradient-to-br from-background to-background/95 rounded-3xl shadow-2xl border border-border/20 p-8 w-80 mx-4">
          <div className="text-center space-y-6">
            <div className="relative mx-auto w-32 h-32">
              <Avatar className="w-full h-full ring-4 ring-primary/20">
                <AvatarImage src={group.image}/>
                <AvatarFallback className="text-2xl bg-gradient-to-br from-primary to-accent text-primary-foreground">
                  {group.name[0]}
                </AvatarFallback>
              </Avatar>
              <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2">
                <div className="bg-primary rounded-full p-2 animate-pulse">
                  <Phone className="h-4 w-4 text-white" />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-semibold text-foreground">{group.name}</h3>
              <p className="text-sm text-muted-foreground">{callState.status}</p>
            </div>

            <div className="flex justify-center gap-4 py-2">
              <div onClick={handleMicToggle} className={`p-3 rounded-full cursor-pointer ${isMicMuted[authUser.user.id] ? 'bg-destructive/20' : 'bg-secondary'}`}>
                {isMicMuted[authUser.user.id]?<MicOff className="h-5 w-5 text-destructive" />:<Mic className="h-5 w-5 text-secondary-foreground" />}
              </div>
              <div onClick={handleCameraToggle} className={`p-3 rounded-full cursor-pointer ${isCameraOff[authUser.user.id] ? 'bg-destructive/20' : 'bg-secondary'}`}>
                {isCameraOff[authUser.user.id] ? <VideoOff className="h-5 w-5 text-destructive" /> : <Video className="h-5 w-5 text-secondary-foreground" />}
              </div>
            </div>

            <Button
              onClick={() => handleEndCall(authUser.user.id,'endedInOutgoingCall')}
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

  if (callState.callType === 'ended' || showEndedUI) {
    return (
      <div className="fixed z-50 inset-0  flex items-center justify-center bg-black/80 backdrop-blur-sm">
        <div className="bg-gradient-to-br from-background to-background/95 rounded-3xl shadow-2xl border border-border/20 p-8 w-80 mx-4">
          <div className="text-center space-y-6 relative">
            <Button
              onClick={() => {
                setCallState({option:'',status:'',callType:"",duration:""})
                setShowEndedUI(false)
                localStorage.removeItem('callDGroup')
              }}
              variant="ghost"
              size="sm"
              className="absolute -top-6 -right-2 h-8 w-8 p-0 "
            >
              <X className="h-4 w-4" />
            </Button>

            <div className="relative mx-auto w-32 h-32">
              <Avatar className="w-full h-full ring-4 ring-primary/20">
                <AvatarImage src={group?.image} />
                <AvatarFallback className="text-2xl bg-gradient-to-br from-primary to-accent text-primary-foreground">
                  {group?.name[0]}
                </AvatarFallback>
              </Avatar>
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-semibold text-foreground">{group?.name}</h3>
              <p className="text-sm text-muted-foreground">{callState.status}</p>
              {callState.status.includes('Online') || callState.status.includes('Host') ?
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
        style={isMinimized ? {
    left: `${dragPosition.x}px`,
    top: `${dragPosition.y}px`,
  } : {}}
       className={`fixed z-50 ${isMinimized ? 'bottom-4 right-4 w-64 h-36 lg:w-80 lg:h-48 xl:w-80 xl:h-48 md:w-80 md:h-48' : 'inset-0'} bg-gradient-to-br ${!isMinimized ? 'bg-black/80' : ''} backdrop-blur-sm ${!isMinimized && 'flex items-center justify-center bg-transparent'}`}>
  <div
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDrag={handleDrag}
      draggable={isMinimized}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{ touchAction: isMinimized ? 'none' : 'auto' }}
      className={`${isMinimized ? 'w-full h-full !rounded-3xl cursor-move' : 'w-full h-full md:w-[90%] md:h-[90%] lg:w-[50%] lg:h-[85%] xl:w-[60%] xl:h-[90%]'} flex flex-col bg-card rounded-none md:rounded-2xl shadow-2xl border border-border/20 overflow-hidden`}>
    {/* Header */}

    <div className={`flex items-center justify-between ${isMinimized ? 'h-[40%] md:h-[60%] lg:h-[60%] xl:h-[60%]' : 'h-16 md:h-[12%]'} p-4 bg-background/95 border-b border-border/20`}>
      <div className="flex items-center gap-3">
        <Avatar className="w-8 h-8 md:w-10 md:h-10">
          <AvatarImage src={group.image} alt={group.name} />
          <AvatarFallback className="text-xl md:text-2xl bg-gradient-to-br from-primary to-accent text-primary-foreground">
            {group.name[0]}
          </AvatarFallback>
        </Avatar>
        <div>
            <h4 className="font-medium text-foreground">{group.name}</h4>
          {callState.callType === "active" && <CallDurationGroup callType={callState.callType} />}
        </div>
      </div>

      <div className="flex items-center gap-2">
        {!isMinimized && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-fit px-2"
            onClick={() => setOpenSideBar(!openSideBar)}
          >
            <Users className={'w-4 h-4'} />
            <h3 className="ml-1">{callState.connectedUsers.length}</h3>
          </Button>
        )}
        <Button
          onClick={() => {
            setIsMinimized(!isMinimized)
            setOpenSideBar(false)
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
            <DropdownMenuItem
              onSelect={(e) => e.preventDefault()}
              className="cursor-pointer hover:bg-accent/10 focus:bg-accent/10 rounded-lg mx-1 my-0.5 transition-colors"
            >
              <Select onValueChange={(deviceId) => handleChangeDevice('video', deviceId, isCameraOff.local)}>
                <SelectTrigger className={'border-0 relative h-fit w-[100%] !p-0 bg-transparent flex justify-start focus:outline-none !rounded-[2px]'}>
                  <Video className="mr-3 h-4 w-4 text-accent" />
                  <span className="font-medium mr-2">Change Video</span>
                </SelectTrigger>
                <SelectContent className={''}>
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
            <DropdownMenuItem
              onSelect={(e) => e.preventDefault()}
              className="cursor-pointer hover:bg-accent/10 focus:bg-accent/10 rounded-lg mx-1 my-0.5 transition-colors"
            >
              <Select onValueChange={(deviceId) => handleChangeDevice('mic', deviceId, isMicMuted.local)}>
                <SelectTrigger className={'border-0 relative h-fit w-[100%] !p-0 bg-transparent flex justify-start focus:outline-none !rounded-[2px]'}>
                  <Mic className="mr-3 h-4 w-4 text-accent" />
                  <span className="font-medium mr-2">Change Mic</span>
                </SelectTrigger>
                <SelectContent className={''}>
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
            <DropdownMenuItem
              onSelect={(e) => e.preventDefault()}
              className="cursor-pointer hover:bg-accent/10 focus:bg-accent/10 rounded-lg mx-1 my-0.5 transition-colors"
            >
              <Select onValueChange={(deviceId) => handleChangeDevice('audio', deviceId, isAudioMuted.local)}>
                <SelectTrigger className={'border-0 relative h-fit w-[100%] !p-0 bg-transparent flex justify-start focus:outline-none !rounded-[2px]'}>
                  <Volume2 className="mr-3 h-4 w-4 text-accent" />
                  <span className="font-medium">Change Speaker</span>
                </SelectTrigger>
                <SelectContent className={''}>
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

    {/* Main Content */}
    <section className={`w-full ${isMinimized ? 'h-[60%] md:h-[40%] lg:h-[40%] xl:h-[40%] justify-center' : 'h-[88%]'} flex flex-col lg:flex-row relative`}>
      {/* Video Area */}
      <div className={`${openSideBar ? 'lg:w-[56%] !h-[75%]' : 'w-full'} ${isMinimized ? 'h-fit' : 'h-full'} flex flex-col`}>
        {/* Main Video Section - Fixed height */}
        <section className={`w-full ${isMinimized ? 'h-0' : 'h-[70%]'} overflow-hidden`}>
          {!isMinimized && (
            <>
              {!isOtherSharing ? (
                <div className="relative w-full h-full bg-gradient-to-r from-primary/10 to-accent/10 backdrop-blur-lg flex items-center justify-center">
                  <div className="absolute left-0 top-0 z-10 flex items-center gap-1 p-2">
                    <div className={`p-2 rounded-full ${isMicMuted[callState.host.id] ? 'bg-destructive/20' : 'bg-secondary'}`}>
                      {isMicMuted[callState.host.id] ? <MicOff className="h-4 w-4 text-destructive" /> : <Mic className="h-4 w-4 text-secondary-foreground" />}
                    </div>
                    <div className={`p-2 rounded-full ${isCameraOff[callState.host.id] ? 'bg-destructive/20' : 'bg-secondary'}`}>
                      {isCameraOff[callState.host.id] ? <VideoOff className="h-4 w-4 text-destructive" /> : <Video className="h-4 w-4 text-secondary-foreground" />}
                    </div>
                    <div className={`p-2 rounded-full ${!isScreenShared[callState.host.id] ? 'bg-destructive/20' : 'bg-secondary'}`}>
                      {!isScreenShared[callState.host.id] ? <MonitorDown className="h-4 w-4 text-destructive" /> : <MonitorUp className="h-4 w-4 text-secondary-foreground" />}
                    </div>
                  </div>

                  {isCameraOff[callState.host.id] && !isScreenShared[callState.host.id] && (
                    <div className="flex flex-col items-center justify-center w-full h-full">
                      <Avatar className="w-24 h-24 md:w-32 md:h-32 ring-2 ring-primary/20">
                        <AvatarImage src={callState.host.profile_pic} alt={callState.host.fullname} />
                        <AvatarFallback className="text-xl md:text-2xl bg-gradient-to-br from-primary to-accent text-primary-foreground">
                          {callState.host.fullname[0]}
                        </AvatarFallback>
                      </Avatar>
                      {authUser.user.id === callState.host.id && <span className="mt-2 text-sm text-muted-foreground">You</span>}
                      <span className={`text-xs text-muted-foreground ${authUser.user.id !== callState.host.id ? "mt-4" : ""}`}>Camera is off</span>
                    </div>
                  )}

                    <div className={`w-full h-full ${isCameraOff[callState.host.id] ? 'hidden': ''}`}>
                      <RemoteVideo muted={isAudioMuted} isLocal={callState.host.id === authUser.user.id} stream={remoteStreams[callState.host.id]} isMain={true} />
                    </div>
                </div>
              ) : (
                <div className="relative w-full h-full bg-gradient-to-r from-primary/10 to-accent/10 backdrop-blur-lg flex items-center justify-center">
                  <div className="absolute left-0 top-0 z-10 flex items-center gap-1 p-2">
                    <div className={`p-2 rounded-full ${isMicMuted[isOtherSharing] ? 'bg-destructive/20' : 'bg-secondary'}`}>
                      {isMicMuted[isOtherSharing] ? <MicOff className="h-4 w-4 text-destructive" /> : <Mic className="h-4 w-4 text-secondary-foreground" />}
                    </div>
                    <div className={`p-2 rounded-full ${isCameraOff[isOtherSharing] ? 'bg-destructive/20' : 'bg-secondary'}`}>
                      {isCameraOff[isOtherSharing] ? <VideoOff className="h-4 w-4 text-destructive" /> : <Video className="h-4 w-4 text-secondary-foreground" />}
                    </div>
                    <div className={`p-2 rounded-full ${!isScreenShared[isOtherSharing] ? 'bg-destructive/20' : 'bg-secondary'}`}>
                      {!isScreenShared[isOtherSharing] ? <MonitorDown className="h-4 w-4 text-destructive" /> : <MonitorUp className="h-4 w-4 text-secondary-foreground" />}
                    </div>
                  </div>

                  <div className="w-full h-full">
                    <RemoteVideo muted={isAudioMuted} isLocal={isOtherSharing === authUser.user.id} stream={remoteStreams[isOtherSharing]} isMain={true} />
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {/* Participant Videos - Fixed height with scroll */}
        {!isMinimized && (
          <div id="remote-videos" className="w-full h-[20%] flex items-center overflow-x-auto p-2 bg-background/50 ">
            {Object.entries(remoteStreams)
              .filter(([id]) => id !== (isOtherSharing || callState.host.id))
              .map(([participantId, stream]) => (
                <div key={participantId} className="relative flex-shrink-0 w-1/4 h-full mx-1 rounded-md overflow-hidden bg-gradient-to-r from-primary/10 to-accent/10">
                  <div className="absolute left-1 top-1 z-10 flex items-center gap-1">
                    <div className={`p-1 rounded-full ${isMicMuted[participantId] ? 'bg-destructive/20' : 'bg-secondary'}`}>
                      {isMicMuted[participantId] ? <MicOff className="h-2 w-2 text-destructive" /> : <Mic className="h-2 w-2 text-secondary-foreground" />}
                    </div>
                    <div className={`p-1 rounded-full ${isCameraOff[participantId] ? 'bg-destructive/20' : 'bg-secondary'}`}>
                      {isCameraOff[participantId] ? <VideoOff className="h-2 w-2 text-destructive" /> : <Video className="h-2 w-2 text-secondary-foreground" />}
                    </div>
                  </div>

                  {isCameraOff[participantId] && !isScreenShared[participantId] && (
                    <div className="flex flex-col items-center justify-center w-full h-full">
                      <Avatar className="w-8 h-8 mx-auto ring-1 ring-primary/20">
                        <AvatarImage src={callState.members.find((u) => u.id === participantId)?.profile_pic} alt={callState.connectedUsers.find((u) => u.id === participantId)?.fullname} />
                        <AvatarFallback className="text-xs bg-gradient-to-br from-primary to-accent text-primary-foreground">
                          {callState.members.find((u) => u.id === participantId)?.fullname[0]}
                        </AvatarFallback>
                      </Avatar>
                    </div>
                  )}

                    <div className={`w-full h-full ${isCameraOff[participantId]?'hidden':''}`}>
                      <RemoteVideo isLocal={participantId === authUser.user.id} muted={isAudioMuted} stream={stream} />
                    </div>

                </div>
              ))}
          </div>
        )}

        {/* Controls - Fixed height */}
        <div className={`p-2 md:p-4 ${isMinimized ? 'h-full  bg-background/50' : 'h-[10%] bg-background/95'} flex items-center justify-center border-t border-border/20`}>
          <div className="flex justify-center w-full items-center h-full gap-2 md:gap-4">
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
              variant={isMicMuted[authUser.user.id] ? "destructive" : "secondary"}
              size="lg"
              className="h-8 w-8 md:h-10 md:w-10 rounded-full"
            >
              {isMicMuted[authUser.user.id] ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </Button>

            {!isMinimized && !isMobile() && (
              <Button
                onClick={handleScreenShareToggle}
                variant={isScreenShared[authUser.user.id] ? "destructive" : "secondary"}
                size="lg"
                className="h-8 w-8 md:h-10 md:w-10 rounded-full"
              >
                {isScreenShared[authUser.user.id] ? <MonitorDown className="h-4 w-4" /> : <MonitorUp className="h-4 w-4" />}
              </Button>
            )}

            <Button
              onClick={handleCameraToggle}
              variant={isCameraOff[authUser.user.id] ? "destructive" : "secondary"}
              size="lg"
              className="h-8 w-8 md:h-10 md:w-10 rounded-full"
            >
              {isCameraOff[authUser.user.id] ? <VideoOff className="h-4 w-4" /> : <Video className="h-4 w-4" />}
            </Button>

            <Button
              onClick={() => handleEndCall(authUser.user.id, 'usual')}
              variant="destructive"
              size="lg"
              className="h-8 w-8 md:h-10 md:w-10 rounded-full bg-destructive hover:bg-destructive/90"
            >
              <PhoneOff className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Participants Sidebar */}
      {openSideBar && (
        <div className="w-full lg:w-[44%]  h-[30%] sm:h-[30%] md:h-[30%] lg:h-[100%] xl:h-[100%] flex flex-col items-start justify-start bg-background/50 overflow-auto p-2 border-t lg:border-t-0 lg:border-l border-border/20">
          <h1 className="my-2 text-sm md:text-base font-medium">Participants ({callState.connectedUsers.length})</h1>
          {callState.connectedUsers.map((user) => {
            const userD = group.members.find((u) => u.id === user.id)
            return (
              <section key={user.id} className={`w-full h-fit py-2 px-3 rounded-sm flex items-center justify-between ${authUser.user.id === user.id ? 'bg-gradient-to-r from-primary/10 to-accent/10' : ''}`}>
                <div className="flex items-center max-w-[70%]">
                  <Avatar className="w-6 h-6 md:w-7 md:h-7">
                    <AvatarImage src={userD?.profile_pic} alt={userD?.fullname} />
                    <AvatarFallback className="text-xs md:text-sm bg-gradient-to-br from-primary to-accent text-primary-foreground">
                      {userD?.fullname[0]}
                    </AvatarFallback>
                  </Avatar>
                  <h3 className="ml-2 text-xs md:text-sm truncate">{userD?.fullname}{authUser.user.id === user.id ? ' (You)' : ''}</h3>
                </div>
                <div className="flex items-center space-x-2 justify-between">
                  {callState.host.id === user.id && <Star className="h-3 w-3 md:h-4 md:w-4 text-[#F8EF4E]" />}
                  {isMicMuted[user.id] ? <MicOff className="h-3 w-3 md:h-4 md:w-4 text-destructive" /> : <Mic className="h-3 w-3 md:h-4 md:w-4 text-secondary-foreground" />}
                  {!isScreenShared[user.id] ? (
                    isCameraOff[user.id] ? <VideoOff className="h-3 w-3 md:h-4 md:w-4 text-destructive" /> : <Video className="h-3 w-3 md:h-4 md:w-4 text-secondary-foreground" />
                  ) : (
                    <MonitorUp className="h-3 w-3 md:h-4 md:w-4 text-primary" />
                  )}
                  {callState.host.id !== user.id && authUser.user.id === callState.host.id && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                          <MoreVertical className="h-3 w-3" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="w-40 bg-background/95 backdrop-blur-sm border shadow-lg rounded-xl p-1">
                        <DropdownMenuItem
                          onClick={() => handleHostControl(user.id, 'makeHost')}
                          className="cursor-pointer hover:bg-accent/10 focus:bg-accent/10 rounded-lg mx-1 my-0.5 transition-colors text-xs"
                        >
                          <Star className="h-3 w-3 text-[#F8EF4E] mr-2" /> Make Host
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleHostControl(user.id, 'removePtc')}
                          className="cursor-pointer hover:bg-accent/10 focus:bg-accent/10 rounded-lg mx-1 my-0.5 transition-colors text-xs"
                        >
                          <CircleMinus className="h-3 w-3 text-destructive mr-2" /> Remove Participant
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
              </section>
            )
          })}
        </div>
      )}
    </section>
  </div>
</div>
  );
};


export default CallInterfaceGroup;