import React, {useEffect, useState} from 'react';

function CallDuration({callType}) {
      const [callStartTime, setCallStartTime] = useState(null);
      const [durationInterval, setDurationInterval] = useState(null);
      const [duration,setDuration] = useState('00:00')


    useEffect(() => {
    let interval;

  if (callType === 'active') {
    if (!callStartTime) {
      setCallStartTime(Date.now());
    }

    interval = setInterval(() => {
      const seconds = Math.floor((Date.now() - callStartTime) / 1000);
      const dur =
        `${Math.floor(seconds / 60).toString().padStart(2, '0')}:` +
        `${(seconds % 60).toString().padStart(2, '0')}`;
      setDuration(dur)
    }, 1000);

    setDurationInterval(interval);
  }else {
      sessionStorage.setItem('callD',duration)
    clearInterval(durationInterval)

  }

  return () => {
      sessionStorage.setItem('callD',duration)

      clearInterval(interval)
  };


  }, [callStartTime,duration]);

    return (
        <p className="text-lg font-medium text-foreground">{duration}</p>
    );
}

export default CallDuration;