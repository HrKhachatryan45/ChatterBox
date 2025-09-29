import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSocketContext } from "./useSocketContext.jsx";
import { useAuthContext } from "./useAuthContext.jsx";
import group from "../components/conversations/Group.jsx";

export const GroupCallContext = createContext();

export const useGroupCallContext = () => {
    return useContext(GroupCallContext);
};

export const GroupCallContextProvider = ({ children }) => {
    const navigate = useNavigate();
    const { authUser,setAuthUser } = useAuthContext();
    const { socket } = useSocketContext();
    const [callState, setCallState] = useState({
        callType: '',
        option: '',
        status: '',
        groupId: '',
        host: null,
        members: [],
        connectedUsers: []
    });
    const [localStream, setLocalStream] = useState(null);
    const [remoteStreams, setRemoteStreams] = useState({});
    const [devices, setDevices] = useState({
        videoInput: [],
        audioInput: [],
        audioOutput: []
    });
    const [selectedDevices, setSelectedDevices] = useState(null);
    const peerConnectionsRef = useRef({});
    const iceCandidatesBuffer = useRef([]);
    const localVideoRef = useRef(null);
    const [pendingOffer, setPendingOffer] = useState(null);



    const getDevices = async () => {
        try {
            const mediaDevices = await navigator.mediaDevices.enumerateDevices();
            const initialDevs = {
                videoInput: mediaDevices.filter(d => d.kind === 'videoinput'),
                audioInput: mediaDevices.filter(d => d.kind === 'audioinput'),
                audioOutput: mediaDevices.filter(d => d.kind === 'audiooutput')
            };
            setDevices(initialDevs);
            setSelectedDevices({
                video: initialDevs.videoInput[0],
                mic: initialDevs.audioInput[0],
                audio: initialDevs.audioOutput[0]
            });
        } catch (e) {
            console.error('Error getting devices:', e);
        }
    };

    const getLocalStream = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: true
            });
            await getDevices();
            setLocalStream(stream);
            return stream;
        } catch (e) {
            console.error('Error accessing media devices:', e);
            throw e;
        }
    };

    const setupPeerConnection = async (stream, participantId, groupId) => {
        if (peerConnectionsRef.current[participantId]) {
            return peerConnectionsRef.current[participantId];
        }

        const pc = new RTCPeerConnection({
            iceServers: [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:stun1.l.google.com:19302' }
            ]
        });

        peerConnectionsRef.current[participantId] = pc;

        stream.getTracks().forEach(track => {
            pc.addTrack(track, stream);
        });

        pc.onicecandidate = (event) => {
            if (event.candidate) {
                socket.send(JSON.stringify({
                    event: 'group-ice-candidate',
                    group_id: groupId,
                    sender_id: authUser.user.id,
                    receiver_id: participantId,
                    candidate: event.candidate
                }));
            }
        };

        pc.ontrack = (event) => {
            setRemoteStreams(prev => {
                const stream = prev[participantId] || new MediaStream();
                event.streams.forEach(s => {
                    s.getTracks().forEach(track => {
                        if (!stream.getTracks().some(t => t.id === track.id)) {
                            stream.addTrack(track);
                        }
                    });
                });
                return { ...prev, [participantId]: stream };
            });
        };

        return pc;
    };
    const {onlineUsers} = useSocketContext()

    const triggerOutgoingGroupCall = async (group, type) => {
        try {
            const stream = await getLocalStream();
            setCallState({
                callType: 'outgoing',
                option: type,
                status: 'Calling...',
                groupId: group.id,
                host: authUser.user,
                members: group.members,
                connectedUsers: [authUser.user]
            });


            if (group.members?.filter(mem => mem.id !== authUser.user.id).some(member => onlineUsers.includes(member.id))){
                    for (const member of group.members) {
                if (member.id !== authUser.user.id) {
                    const pc = await setupPeerConnection(stream, member.id, group.id);
                    const offer = await pc.createOffer();
                    await pc.setLocalDescription(offer);

                    socket.send(JSON.stringify({
                        event: 'initiate-group-call',
                        group_id: group.id,
                        host_id: authUser.user.id,
                        call_type: type,
                        receiver_id: member.id,
                        offer: offer,
                    }));
                }
            }
            }else {
                  setTimeout(()=>{
                      setCallState({
                        callType: 'ended',
                        option: null,
                        status: 'No Member Online',
                        groupId: group.id,
                        host: authUser.user,
                        members: group.members,
                        connectedUsers: [authUser.user]
                    });
                  },2000)

                socket.send(JSON.stringify({
                    event: 'initiate-group-call',
                    failed:true,
                    group_id: group.id,
                    host_id: authUser.user.id,
                    call_type: type,
                }));
            }
        } catch (error) {
            console.error('Failed to start group call:', error);
            setCallState(prev => ({ ...prev, callType: 'ended', status: 'Failed to start call' }));
        }
    };

    const handleIncomingGroupCall = async (data) => {
        const group = authUser.user.groups.find(g => g.id === data.group_id);
        if (!group) return;

        setCallState({
            callType: 'incoming',
            option: null,
            status: 'Incoming group call...',
            groupId: data.group_id,
            host: group.members.find(m => m.id === data.host_id),
            members: group.members,
            connectedUsers: [{id:data.host_id}]
        });

        setPendingOffer({
            participant_id: data.host_id,
            offer: data.offer
        });
    };

    const joinGroupCall = async () => {
        try {
            const stream = await getLocalStream();
            const groupId = callState.groupId;

            if (!pendingOffer) return;

            const hostPc = await setupPeerConnection(stream, pendingOffer.participant_id, groupId);
            await hostPc.setRemoteDescription(new RTCSessionDescription(pendingOffer.offer));
            const hostAnswer = await hostPc.createAnswer();
            await hostPc.setLocalDescription(hostAnswer);

            socket.send(JSON.stringify({
                event: 'group-call-answer',
                group_id: groupId,
                answerer_id: authUser.user.id,
                host_id: pendingOffer.participant_id,
                answer: hostAnswer
            }));

            const otherParticipants = callState.connectedUsers.filter(
                user => user.id !== authUser.user.id && user.id !== pendingOffer.participant_id
            );

            for (const participant of otherParticipants) {
                const pc = await setupPeerConnection(stream, participant?.id , groupId);
                const offer = await pc.createOffer();
                await pc?.setLocalDescription(offer);

                socket.send(JSON.stringify({
                    event: 'participant-offer',
                    group_id: groupId,
                    sender_id: authUser.user.id,
                    receiver_id: participant.id,
                    offer: offer
                }));
            }
            setCallState(prev => {
              const userExists = prev.connectedUsers.some(u => u.id === authUser.user.id);
              return {
                ...prev,
                callType: 'active',
                status: 'Connected',
                connectedUsers: userExists
                  ? prev.connectedUsers
                  : [...prev.connectedUsers, authUser.user]
              };
            });

        } catch (error) {
            console.error('Failed to join group call:', error);
        }
    };

    const handleGroupIceCandidate = async (data) => {
    const pc = peerConnectionsRef.current[data.sender_id];

    if (pc) {
        if (!pc.remoteDescription) {
            iceCandidatesBuffer.current.push({
                participantId: data.sender_id,
                candidate: data.candidate
            });
            return;
        }

        try {
            await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
        } catch (error) {
            console.error(`Error adding ICE candidate:`, error);
            iceCandidatesBuffer.current.push({
                participantId: data.sender_id,
                candidate: data.candidate
            });
        }
    }
};
    const terminateCallResources = async (userId,type) => {
        if (userId !== callState.host.id){
           Object.values(peerConnectionsRef.current).forEach(pc => pc.close());
            peerConnectionsRef.current = {};
            if (localStream) {
                localStream.getTracks().forEach(track => track.stop());
                setLocalStream(null);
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


            socket.send(JSON.stringify({
                'event':'participant-left-call',
                'participant_id': userId,
                'group_id': callState.groupId
            }))
        }
        else {
            Object.values(peerConnectionsRef.current).forEach(pc => pc.close());
            peerConnectionsRef.current = {};
            if (localStream) {
                localStream.getTracks().forEach(track => track.stop());
                setLocalStream(null);
            }
            setRemoteStreams({});
            const activeUsers = [...new Set(callState.connectedUsers.map(user => user.id))];
            socket.send(JSON.stringify({
                'event':'end-group-call',
                'host_id': userId,
                'group_id':callState.groupId,
                'members': activeUsers,
                'type':type,
                'duration':localStorage.getItem('callDGroup')
            }))
         setCallState({
                callType: '',
                status: '',
                groupId: "",
                host: null,
                members: [],
                connectedUsers: []
            });
            localStorage.removeItem('callDGroup')
        }
    };

    const handleSocketMessage = async (event) => {
        const message = JSON.parse(event.data);
        if (message.event === 'groupCallUpdate') {
            switch (message.action) {
                case 'incomingGroupCall':
                    handleIncomingGroupCall(message.data);
                    break;

                case 'groupCallAnswer':
                    const hostPc = peerConnectionsRef.current[message.data.answerer_id];
                    if (hostPc) {
                        await hostPc.setRemoteDescription(new RTCSessionDescription(message.data.answer));
                        setCallState(prev => ({
                            ...prev,
                            connectedUsers: [...prev.connectedUsers, {id:message.data.answerer_id}],
                            callType: "active"
                        }));
                    }
                    break;

                case 'participantOffer':
                if (callState.callType === 'active') {
                    const pc = peerConnectionsRef.current[message.data.sender_id];
                    if (!pc || pc.signalingState === 'stable') {
                        const stream = localStream || await getLocalStream();
                        const newPc = await setupPeerConnection(
                            stream,
                            message.data.sender_id,
                            callState.groupId
                        );
                        await newPc.setRemoteDescription(new RTCSessionDescription(message.data.offer));
                        const answer = await newPc.createAnswer();
                        await newPc.setLocalDescription(answer);

                        socket.send(JSON.stringify({
                            event: 'participant-answer',
                            group_id: callState.groupId,
                            sender_id: authUser.user.id,
                            receiver_id: message.data.sender_id,
                            answer: answer
                        }));
                    } else {
                        console.warn('Ignoring offer from', message.data.sender_id,
                                    'in state', pc.signalingState);
                    }
                }
                break;

                case 'participantAnswer':
                    const answerPc = peerConnectionsRef.current[message.data.sender_id];
                    if (answerPc) {
                        try {
                            if (answerPc.signalingState === 'have-local-offer') {
                                await answerPc.setRemoteDescription(new RTCSessionDescription(message.data.answer));
                                iceCandidatesBuffer.current = iceCandidatesBuffer.current.filter(item => {
                                    if (item.participantId === message.data.sender_id) {
                                        answerPc.addIceCandidate(new RTCIceCandidate(item.candidate))
                                            .catch(e => console.error('Error adding buffered candidate:', e));
                                        return false;
                                    }
                                    return true;
                                });
                            } else {
                                console.warn('Received unexpected answer from', message.data.sender_id,
                                            'in state', answerPc.signalingState);
                            }
                        } catch (error) {
                            console.error('Error setting remote answer:', error);
                        }
                    }
                    break;

                case 'participantJoined':
                    const newUser = message.data.user;
                    setCallState(prev => {
                  const userExists = prev?.connectedUsers?.some(u => u.id === newUser.id);
                      return {
                        ...prev,
                        connectedUsers: userExists
                          ? prev.connectedUsers
                          : [...prev.connectedUsers, newUser]
                          };
                    });

                    if (callState.callType === 'active' &&
                        newUser.id !== authUser.user.id &&
                        !peerConnectionsRef.current[newUser.id]) {
                        const stream = localStream || await getLocalStream();
                        const pc = await setupPeerConnection(stream, newUser.id, callState.groupId);
                        const offer = await pc.createOffer();
                        await pc.setLocalDescription(offer);

                        socket.send(JSON.stringify({
                            event: 'participant-offer',
                            group_id: callState.groupId,
                            sender_id: authUser.user.id,
                            receiver_id: newUser.id,
                            offer: offer
                        }));
                    }
                    break;

                case 'participantLeft':
                    setCallState(prev => ({
                        ...prev,
                        connectedUsers: prev.connectedUsers.filter((u) => u.id !== message.data.participant_id)
                    }));

                    setRemoteStreams(prev => {
                        const updated = { ...prev };
                        delete updated[message.data.participant_id];
                        return updated;
                    });

                    if (peerConnectionsRef.current[message.data.participant_id]) {
                        const peerConnection = peerConnectionsRef.current[message.data.participant_id];
                        peerConnection.close();
                        delete peerConnectionsRef.current[message.data.participant_id];
                    }
                    break;

                case 'groupIceCandidate':
                    await handleGroupIceCandidate(message.data);
                    break;

                case 'groupCallEnded':
                    Object.values(peerConnectionsRef.current).forEach(pc => pc.close());
                    peerConnectionsRef.current = {};
                    if (localStream) {
                        localStream.getTracks().forEach(track => track.stop());
                        setLocalStream(null);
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
                    // navigate(`/group/${message.data.group_id}`);
                    break;

                case 'callError':
                  setCallState((prev) => ({ ...prev,callType: 'ended',status: message.data.message }));
                  break;

                case 'callUpdatedForSection':
                    let newCall = message.data
                    console.log(newCall)
                    const user = JSON.parse(localStorage.getItem('user'))
                    if (!user.user.calls.some((c) => c.id === newCall.id)){
                        const updatedCalls = [...user.user.calls,newCall]
                        localStorage.setItem('user',JSON.stringify({
                            user:{
                            ...user.user,calls:updatedCalls
                            },
                            access_token:user.access_token
                        }))
                        setAuthUser((prev) => ({
                            user:{
                            ...prev.user,calls:updatedCalls
                            },
                            access_token:prev.access_token
                        }))
                    }
                default:
                    break;
            }
        }
    };


    useEffect(() => {
        if (!socket) return;
        socket.addEventListener('message', handleSocketMessage);
        return () => socket.removeEventListener('message', handleSocketMessage);
    }, [socket, callState]);


useEffect(() => {
  let intervalId;

  switch (callState.callType) {
    case "incoming": {
      const audio = document.getElementById(
        "incoming-audio-player"
      ) ;
      if (audio) {
        audio.currentTime = 0;
        audio.loop = true; // loop until stopped
        audio.play().catch((err) => console.log("Play blocked", err));
      }
      break;
    }
    case "outgoing": {
      const audioO = document.getElementById(
        "outgoing-audio-player"
      );
      if (audioO) {
        audioO.currentTime = 0;
        audioO.loop = true;
        audioO.play().catch((err) => console.log("Play blocked", err));
      }
      break;
    }
    default:
      break;
  }

  return () => {
    // cleanup: stop both audios when callType changes or effect unmounts
    const incoming = document.getElementById(
      "incoming-audio-player"
    );
    const outgoing = document.getElementById(
      "outgoing-audio-player"
    );

    if (incoming) {
      incoming.pause();
      incoming.currentTime = 0;
    }
    if (outgoing) {
      outgoing.pause();
      outgoing.currentTime = 0;
    }

    if (intervalId) clearInterval(intervalId);
  };
}, [callState.callType]);


    useEffect(() => {
        const processBufferedCandidates = async () => {
            while (iceCandidatesBuffer.current.length > 0) {
                const { participantId, candidate } = iceCandidatesBuffer.current.shift();
                const pc = peerConnectionsRef.current[participantId];
                if (pc && pc.remoteDescription) {
                    try {
                        await pc.addIceCandidate(new RTCIceCandidate(candidate));
                    } catch (error) {
                        console.error('Error adding buffered ICE candidate:', error);
                    }
                }
            }
        };
        processBufferedCandidates();
    }, [peerConnectionsRef.current]);


    useEffect(() => {
          if (callState?.status?.includes('Online') ){
            Object.values(peerConnectionsRef.current).forEach(pc => pc.close());
            peerConnectionsRef.current = {};
            if (localStream) {
                localStream.getTracks().forEach(track => track.stop());
                setLocalStream(null);
            }

            setRemoteStreams({});

          }

    }, [callState]);

const handleChangeDevice = async (type, deviceId) => {
  try {
    const configObj = {
      'video': 'videoInput',
      'audio': 'audioOutput',
      'mic': 'audioInput'
    };

    let newDevice = devices[configObj[type]].find((dev) => dev?.deviceId === deviceId);
    setSelectedDevices((prev) => ({...prev, [type]: newDevice}));

    if (type === 'video') {
      const wasCameraEnabled = localStream?.getVideoTracks()[0]?.enabled ?? false;

      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { deviceId: { exact: deviceId } },
        audio: false
      });

      const currentVideoTrack = localStream.getVideoTracks()[0];
      const newVideoTrack = newStream.getVideoTracks()[0];


      newVideoTrack.enabled = wasCameraEnabled;

      localStream.removeTrack(currentVideoTrack);
      localStream.addTrack(newVideoTrack);

      for (const pc of Object.values(peerConnectionsRef.current)) {
        const sender = pc.getSenders().find(s => s.track?.kind === 'video');
        if (sender) await sender.replaceTrack(newVideoTrack);
      }

      currentVideoTrack.stop();
      newStream.getAudioTracks().forEach(track => track.stop()); // Cleanup unused audio
    }
    else if (type === 'mic') {
      const wasMicEnabled = localStream?.getAudioTracks()[0]?.enabled ?? false;

      const newStream = await navigator.mediaDevices.getUserMedia({
        video: false,
        audio: { deviceId: { exact: deviceId } }
      });

      const currentAudioTrack = localStream.getAudioTracks()[0];
      const newAudioTrack = newStream.getAudioTracks()[0];

      newAudioTrack.enabled = wasMicEnabled;

      localStream.removeTrack(currentAudioTrack);
      localStream.addTrack(newAudioTrack);

      for (const pc of Object.values(peerConnectionsRef.current)) {
        const sender = pc.getSenders().find(s => s.track?.kind === 'audio');
        if (sender) await sender.replaceTrack(newAudioTrack);
      }

      currentAudioTrack.stop();
      newStream.getVideoTracks().forEach(track => track.stop()); // Cleanup unused video
    }
    else if (type === 'audio') {
        let arr =  document.querySelectorAll('.remote-video')
        for (const remoteVideoEl of document.querySelectorAll('.remote-video')) {
            if ('setSinkId' in HTMLAudioElement.prototype && remoteVideoEl) {
                await remoteVideoEl.setSinkId(deviceId);
            }
        }
    }



  } catch (error) {
    console.error('Device change failed:', error);
  }
};

    const contextValue = {
        callState,
        localStream,
        remoteStreams,
        localVideoRef,
        peerConnectionsRef,
        setRemoteStreams,
        joinGroupCall,
        handleRejectCall: terminateCallResources,
        handleEndCall: terminateCallResources,
        triggerOutgoingGroupCall,
        devices,
        setSelectedDevices,
        setPendingOffer,
        selectedDevices,
        setCallState,
        handleChangeDevice,
        setLocalStream
    };

    return (
        <GroupCallContext.Provider value={contextValue}>
            {children}
        </GroupCallContext.Provider>
    );
};