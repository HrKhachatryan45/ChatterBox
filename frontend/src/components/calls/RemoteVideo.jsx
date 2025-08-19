import { useEffect, useRef } from "react";

const RemoteVideo = ({ isLocal,stream ,isMain,muted}) => {
  const videoRef = useRef(null);

useEffect(() => {
  if (videoRef.current && stream) {
    console.log('Stream tracks:', stream.getTracks());
    console.log('Video tracks:', stream.getVideoTracks());
    console.log(isMain,85,stream)

    videoRef.current.srcObject = stream;
    videoRef.current.muted = muted
    if (isLocal){
      videoRef.current.muted = true
    }
  }
}, [stream,muted,isLocal]);
  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      className={`w-full h-full object-cover ${isMain ? '':'rounded-md '} ${!isLocal && 'remote-video'} `}
    />
  );
};

export default RemoteVideo;
