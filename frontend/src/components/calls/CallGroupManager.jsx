import React, { useEffect, useState, useRef } from 'react';
import CalInterface from './CalIInterface.jsx';
import {useCallContext} from "../../context/useCallContext.jsx";
import {useGroupCallContext} from "../../context/useGroupCallContext.jsx";
import CallInterfaceGroup from "./CallInterfaceGroup.jsx";

const CallGroupManager = () => {

  const {
        callState,
        localStream,
        remoteStreams,
        localVideoRef,
        joinGroupCall,
        handleRejectCall,
        handleEndCall,
        setCallState,
        peerConnectionsRef,
        devices,
        selectedDevices,
        setSelectedDevices,
        handleChangeDevice,
        setRemoteStreams,
        setLocalStream
  } = useGroupCallContext()

  return (
    <CallInterfaceGroup
      setLocalStream={setLocalStream}
      setRemoteStreams={setRemoteStreams}
      callState={callState}
      localStream={localStream}
      remoteStreams={remoteStreams}
      localVideoRef={localVideoRef.current}
      joinGroupCall={joinGroupCall}
      handleRejectCall={handleRejectCall}
      handleEndCall={handleEndCall}
      setCallState={setCallState}
      peerConnectionsRef={peerConnectionsRef}
      selectedDevices={selectedDevices}
      devices={devices}
      setSelectedDevices={setSelectedDevices}
      handleChangeDevice={handleChangeDevice}
    />
  );
};

export default CallGroupManager;
