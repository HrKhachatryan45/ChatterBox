import {createContext, useContext, useEffect, useRef, useState} from "react";
import {useSocketContext} from "./useSocketContext.jsx";
import {useNavigate} from "react-router-dom";
import {useAuthContext} from "./useAuthContext.jsx";

export const  CallContext = createContext()

export const useCallContext = () => {
    return useContext(CallContext)
}

export const CallContextProvider = ({children}) => {
  const navigate = useNavigate()

 const [callState, setCallState] = useState({ callType: '', option: '', status: '',duration: '' });
  const [caller, setCaller] = useState(null);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const { socket } = useSocketContext();
  const peerConnectionRef = useRef(null);
  const [devices, setDevices] = useState({
    videoInput: [],
    audioInput: [],
    audioOutput: []
  });
  const [selectedDevices,setSelectedDevices] = useState(null)

  const iceCandidatesBuffer = useRef([]); // Buffer for incoming ICE candidates

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);


    const getDevices = async () => {
        try {
          const mediaDevices = await navigator.mediaDevices.enumerateDevices()
          let initialDevs = {
              videoInput: mediaDevices.filter(d => d.kind === 'videoinput'),
              audioInput: mediaDevices.filter(d => d.kind === 'audioinput'),
              audioOutput: mediaDevices.filter(d => d.kind === 'audiooutput')
            }
          setDevices(initialDevs);
          console.log(initialDevs,4859)
          setSelectedDevices({
            video: initialDevs.videoInput[0],
            mic: initialDevs.audioInput[0],
            audio: initialDevs.audioOutput[0]
          })
        }catch (e) {
          console.log(e)
        }
    }



  const getLocalStream = async (user=caller) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      await getDevices()
      setLocalStream(stream);
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      setupPeerConnection(stream,user);
    } catch (e) {
      console.error('Error with audio/video access:', e);
    }
  };

  const setupPeerConnection = (stream,user) => {
    if (!socket) {
      console.error("Socket is not available yet");
      return;
    }

    const peerConnection = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });

    peerConnectionRef.current = peerConnection;

    // Add tracks to the peer connection
    stream.getTracks().forEach(track => peerConnection.addTrack(track, stream));

    // Handle ICE candidates
    peerConnection.onicecandidate = (event) => {
      if (event.candidate && socket) {
        socket.send(JSON.stringify({
          event: 'forward-ice-candidate',
          ice_candidate: event.candidate,
          receiver_id: user?.id
        }));
      }
    };

    // Handle remote stream
    peerConnection.ontrack = (event) => {
      const remoteStream = event.streams[0];
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStream;
      }
      setRemoteStream(remoteStream);
    };
  };

  useEffect(() => {
    if (peerConnectionRef.current) {
      const pc = peerConnectionRef.current;
      console.log('PeerConnection State:', {
        signalingState: pc.signalingState,
        localDescription: pc.localDescription ? {
          type: pc.localDescription.type,
          sdp: pc.localDescription.sdp.substring(0, 50) + '...'
        } : null,
        remoteDescription: pc.remoteDescription ? {
          type: pc.remoteDescription.type,
          sdp: pc.remoteDescription.sdp.substring(0, 50) + '...'
        } : null,
        connectionState: pc.connectionState,
        iceConnectionState: pc.iceConnectionState
      });
    }

}, [peerConnectionRef.current,localStream,remoteStream]);


const handleAnswerCall = async () => {
  try {
          await getLocalStream(caller);

    const pc = peerConnectionRef.current;

    // Re-apply the offer if we're in stable state
    if (pc.signalingState === 'stable' && callState.remoteOffer) {
      console.log('Re-applying remote offer...');
      await pc.setRemoteDescription(new RTCSessionDescription(callState.remoteOffer));
    }

    // Double-check state before creating answer
    if (pc.signalingState !== 'have-remote-offer') {
      throw new Error(`Cannot create answer in state: ${pc.signalingState}`);
    }

    // Create and send answer
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    socket.send(JSON.stringify({
      event: 'answer-call',
      receiver_id: caller.id,
      answer: answer,
      conv_id:callState.conv_id
    }));

    setCallState((prev) => ({...prev, callType: 'active' }));

  } catch (error) {
    console.error('Failed to answer call:', error);
    setCallState(prev => ({ ...prev, status: 'Answer failed' }));
  }
};
  // Reject the incoming call
  const handleRejectCall = () => {
      if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null; // Clear the reference
    }

    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
      setLocalStream(null);
    }
      if (socket) {
      socket.send(JSON.stringify({
        event: 'reject-call',
        conv_id:callState.conv_id,
        caller_id: caller?.id,
        status: 'Failed: rejected'
      }));
    }



    setRemoteStream(null);
    setCallState({ callType: '', status: '',option: '' });

  };

  // End the current call
  const handleEndCall =  async () => {
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null; // Clear the reference
    }

    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
      setLocalStream(null);
      remoteStream?.getTracks()?.forEach(track => track?.stop());
      setRemoteStream(null)
    }

    const currUserC = JSON.parse(localStorage.getItem('user'))

    const conv = currUserC.user.conversations.find((c) => c.participants.some((ptc) => ptc.id === authUser.user.id ) &&  c.participants.some((ptc) => ptc.id === caller?.id ))
    navigate('/conversation/'+conv?.id)
    if (socket) {
      socket.send(JSON.stringify({
        event: 'hang-up',
        conv_id:callState.conv_id,
        receiver_id: caller?.id,
        caller_id: authUser.user?.id,
        duration:sessionStorage.getItem('callD')
      }));
    }

    setCallState({ callType: '', status: '', option: '' });
    setRemoteStream(null);
    };

  const triggerOutgoingCall = async (user,type,convId) => {
    setCallState({ callType: 'outgoing', option: type, status: 'Calling...' ,conv_id:convId });
    setCaller(user);


    await getLocalStream(user);

    const offer = await peerConnectionRef.current.createOffer();
    await peerConnectionRef.current.setLocalDescription(offer);

    socket.send(JSON.stringify({
      event: 'initiate-call',
      receiver_id: user.id,
      conv_id:convId,
      call_type:type,
      offer: { sdp: offer.sdp, type: offer.type }
    }));
  };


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


  const {authUser,setAuthUser} = useAuthContext()
  const handleSocketMessage = async (event) => {
    const message = JSON.parse(event.data);
    const { action, call_data } = message;

    if (message.event === 'callUpdated') {
      switch (action) {
        case 'incomingCall':
          const currUser = JSON.parse(localStorage.getItem('user'))
            let userC
          for (const c of currUser.user.conversations) {
               if(c.participants.some((ptc) => ptc.id === call_data.caller_id ) && c.participants.some((ptc) => ptc.id === authUser.user.id )){
                 userC = c.participants.find((ptc) => ptc.id === call_data.caller_id )
                 break
               }
             }
            setCaller(userC)
          // await getLocalStream(userC);
          setCallState({ callType: 'incoming',remoteOffer:call_data.offer,conv_id:call_data.conv_id });
          break;
        case 'rejectedCall':
          setCallState((prev) => ({ ...prev, status: call_data.status,callType: 'ended' }));
          break;
        case 'hangupCall':
          const currUserC = JSON.parse(localStorage.getItem('user'))
          const conv = currUserC.user.conversations.find((c) => c.participants.some((ptc) => ptc?.id === call_data?.receiver_id ) &&  c.participants.some((ptc) => ptc?.id ===call_data?.caller_id ))
          navigate('/conversation/'+conv?.id)
          setCallState((prev) => ({ ...prev, status: 'Call Ended',callType: 'ended' }));
          break;
        case 'answeredCall':
          const peerConnection = peerConnectionRef.current;
          if (peerConnection && call_data.answer) {
            try {
              // Apply the remote SDP answer
              await peerConnection.setRemoteDescription(new RTCSessionDescription(call_data.answer));

              // Update call state to "active"
              setCallState((prev) => ({ ...prev , callType: 'active' }));
            } catch (error) {
              console.error("Failed to set remote description:", error);
            }
          }
          break;
        case 'callError':
          setCallState({ callType: 'ended',status: call_data.message });
          break;
        case 'receive_ice_candidate':
          // Store the ICE candidate if remote description isn't set yet
          const candidate = call_data.ice_candidate;

          if (peerConnectionRef.current) {
            if (peerConnectionRef.current.remoteDescription) {
              // If the remote description is set, add the candidate
              await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
            } else {
              // Otherwise, buffer the candidate until the remote description is set
              iceCandidatesBuffer.current.push(candidate);
            }
          }
          break;
        case 'callUpdatedForSection':
          let newCall = message.call_data
          const user = JSON.parse(localStorage.getItem('user'))
          if (!user.user.calls.some((c) => c.id === newCall?.id && newCall)){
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
          break
        case 'convAdded':
          let userH = JSON.parse(localStorage.getItem('user'))
          let convs = userH.user.conversations
          convs.push(message.call_data)
            setCallState((prev) => ({...prev,conv_id:message.call_data.id}))
          let updatedUser = {...userH.user,conversations:convs}
          localStorage.setItem('user',JSON.stringify({user:updatedUser,access_token:userH.access_token}))
          setAuthUser({user:updatedUser,access_token:userH.access_token})
        default:
          break;
      }
    }
  };

const terminateCallResources = async () => {
  // 1. Close peer connection if exists
  if (peerConnectionRef.current) {
    peerConnectionRef.current.close();
    peerConnectionRef.current = null;
  }

  // 2. Stop all local media tracks
  if (localStream) {
    localStream.getTracks().forEach(track => track.stop());
    setLocalStream(null);
  }

  // 3. Clear remote stream references
  if (remoteVideoRef.current) {
    remoteVideoRef.current.srcObject = null;
  }
  setRemoteStream(null);

  // 4. Clear ICE candidates buffer
  iceCandidatesBuffer.current = [];
};
  useEffect(() => {

  if (localStream && localVideoRef.current) {
    localVideoRef.current.srcObject = localStream;
  }
  if (remoteStream && remoteVideoRef.current) {
    remoteVideoRef.current.srcObject = remoteStream;
  }

  if (callState?.status?.includes('rejected') || callState?.status?.includes('Ended') || callState?.status?.includes('online')){
    terminateCallResources()
  }

}, [localStream, remoteStream,callState]);

  useEffect(() => {
    if (!socket) return;

    socket.addEventListener('message', handleSocketMessage);
    return () => {
      socket.removeEventListener('message', handleSocketMessage);
    };
  }, [socket]);

  const handleChangeDevice = async (type,deviceId,value) => {
    const configObj = {
      'video':'videoInput',
      'audio':'audioOutput',
      'mic':'audioInput'
    }
    let newDevice = devices[configObj[type]].find((dev) => dev?.deviceId === deviceId)

    setSelectedDevices((prev) => ({...prev,[type]:newDevice}))
    if (type === 'video'){
      let newVidStream = await navigator.mediaDevices.getUserMedia({
        video:{
          deviceId:{exact:deviceId}
        },
        audio:false
      })
      let currentVideoTrack = localStream.getVideoTracks()[0]
      let newVideoTrack = newVidStream.getVideoTracks()[0]
      localStream.removeTrack(currentVideoTrack)
      localStream.addTrack(newVideoTrack)
      newVideoTrack.enabled = !value
      const videoSender = peerConnectionRef.current
      .getSenders()
      .find(s => s.track?.kind === 'video');

      if (videoSender) await videoSender.replaceTrack(newVideoTrack);

      currentVideoTrack.stop();
    }
    else if (type === 'mic'){
      let newVidStream = await navigator.mediaDevices.getUserMedia({
        video:false,
        audio:{
          deviceId:{exact:deviceId}
        },
      })
      let currentAudioTrack = localStream.getAudioTracks()[0]
      let newAudioTrack = newVidStream.getAudioTracks()[0]
      localStream.removeTrack(currentAudioTrack)
      localStream.addTrack(newAudioTrack)
      newAudioTrack.enabled = !value

      const audioSender = peerConnectionRef.current
      .getSenders()
      .find(s => s.track?.kind === 'audio');

      if (audioSender) await audioSender.replaceTrack(newAudioTrack);

      currentAudioTrack.stop();
    }
    else if (type === 'audio') {
      if ('setSinkId' in HTMLAudioElement.prototype && remoteVideoRef.current) {
        await remoteVideoRef.current.setSinkId(deviceId);
      }
    }

  }

    return <CallContext.Provider value={{
      callState,
      caller,
      localStream,
      remoteStream,
      localVideoRef,
      remoteVideoRef,
      handleAnswerCall,
      handleRejectCall,
      handleEndCall,
      setCallState,
      peerConnectionRef,
      triggerOutgoingCall,
      devices,
      selectedDevices,
      handleChangeDevice
    }}>{children}</CallContext.Provider>
}