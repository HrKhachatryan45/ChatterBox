import React, { useEffect, useState, useRef } from 'react';
import CalInterface from './CalIInterface.jsx';
import {useCallContext} from "../../context/useCallContext.jsx";

const CallManager = () => {

  const {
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
      devices,
      selectedDevices,
      handleChangeDevice
  } = useCallContext()

  return (
    <CalInterface
      callType={callState}
      isActive={callState.callType === 'active'}
      caller={caller}
      localStream={localStream}
      remoteStream={remoteStream}
      localVideoRef={localVideoRef}
      remoteVideoRef={remoteVideoRef}
      onAnswer={handleAnswerCall}
      onReject={handleRejectCall}
      onEndCall={handleEndCall}
      setCallState={setCallState}
      peerConnection={peerConnectionRef.current}
      selectedDevices={selectedDevices}
      devices={devices}
      handleChangeDevice={handleChangeDevice}
    />
  );
};

export default CallManager;
