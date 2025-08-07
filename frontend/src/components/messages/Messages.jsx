import React, {useEffect, useRef, useState} from 'react';
import Message from "./Message.jsx";
import Typing from "./Typing.jsx";
import { useAuthContext } from "../../context/useAuthContext.jsx";
import PinnedMessage from "./PinnedMessage.jsx";
import {useLocation, useNavigate} from "react-router-dom";

function Messages({ messages }) {
  const location = useLocation()
  const { authUser } = useAuthContext();
  const messagesEndRef = useRef(null);
  const messageRefs = useRef({});
  const containerRef = useRef();
  // const [isThereCurrent,setIsThereCurrent] = useState(false)
  const [hasInitialized, setHasInitialized] = useState(false);
  const isGroup = location.pathname.includes('group')
  const media = authUser.user[isGroup?'group_messages':'conv_messages'].map((convM) =>{
    convM.media = convM.media.map((prev) => ({...prev,created_at:convM.created_at,messageId:convM.id,senderId:convM.sender.id}))
    return convM.media.length > 0 ?  convM.media : null
  }).filter((med) => med !== null).flat()

  // Register message refs
  const registerMessageRef = (messageId, ref) => {
    messageRefs.current[messageId] = { current: ref };
  };

  let isThereCurrent = false

  useEffect(() => {
    const scrollToCurrentMessage = () => {
      const currentMsg = JSON.parse(sessionStorage.getItem('currentMsg'));
      if (currentMsg?.id) {
        isThereCurrent = true;
        const index = messages.findIndex((msg) => msg.id === currentMsg.id);
        if (index !== -1) {
          scrollToMessage(index, 'auto');
        }
        sessionStorage.removeItem('currentMsg')

      }
    };
    scrollToCurrentMessage();
  }, [messages]);  // Run this when messages change


  useEffect(() => {
    setTimeout(() => {
      isThereCurrent = false
    },3000)
  }, [messages]);

  // Find first unread message index
  const findFirstUnreadIndex = () => {
    return messages.findIndex(msg =>
        (!msg.is_read && msg.media.length == 0 && msg.sender.id !== authUser.user.id) ||
        (!msg.media.every((item) => item.is_read) && msg.sender.id !== authUser.user.id)
    );
  };

  // Scroll to target message
  const scrollToMessage = (index, behavior = 'smooth') => {
    const messageId = messages[index]?.id;
    const targetRef = messageRefs.current[messageId]?.current;
    if (targetRef) {
      targetRef.scrollIntoView({
        behavior,
        block: index === messages.length - 1 ? 'end' : 'center'
      });
    }
  };

  // Initial scroll setup
  useEffect(() => {
    if (messages.length > 0 && !hasInitialized && !isThereCurrent) {
      console.log(isThereCurrent,8)
      const unreadIndex = findFirstUnreadIndex();
      const targetIndex = unreadIndex !== -1 ? unreadIndex : messages.length - 1;
      scrollToMessage(targetIndex, 'auto');
      setHasInitialized(true);
    }
  }, [messages, hasInitialized,isThereCurrent]);

  // Handle new messages
  useEffect(() => {
    if (messages.length > 0 && hasInitialized && !isThereCurrent) {
      console.log(isThereCurrent,8)
      const lastMessage = messages[messages.length - 1];
      const isNearBottom = () => {
        if (!containerRef.current) return false;
        const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
        return scrollHeight - (scrollTop + clientHeight) < 200;
      };

      if (lastMessage.sender.id === authUser.user.id || isNearBottom() && !isThereCurrent) {
        scrollToMessage(messages.length - 1);
      }
    }
  }, [messages.length,isThereCurrent]);

  const sortedMessages = messages.sort((a,b) => {
    let dateA = new  Date(a.created_at)
    let dateB =  new Date(b.created_at)
    return dateA - dateB
  })
  let pinnedMessages = messages
  .map((msg) => {
    const result = []
    let med = msg.media

    if (med.length > 0){
      for (const medElement of med) {
        if (medElement.is_pinned){
           result.push({id:msg.id,message:medElement.media_type + ' message'})
        }
      }
    }

    if (msg.is_pinned) {
      result.push({id:msg.id,message:msg.message})
    }


    return result;
  }).filter((arr) => arr.length > 0).flat().map((msg,index) => ({...msg,index}))

  let [currentIndex, setCurrentIndex] = useState(0) // Start from 0, not length-1

  // Reset currentIndex if it's out of bounds
  useEffect(() => {
    if (currentIndex >= pinnedMessages.length && pinnedMessages.length > 0) {
      setCurrentIndex(0)
    }
  }, [pinnedMessages.length, currentIndex])

  const isNearPinnedMessage = () => {
    let container = document.getElementsByClassName('hellWi')[0]
    if (!containerRef.current || pinnedMessages.length === 0) {
      return false
    }

    const currentPinnedMessage = pinnedMessages[currentIndex]
    if (!currentPinnedMessage) {
      return false
    }

    const pinnedMessageElement = messageRefs.current[currentPinnedMessage.id]?.current

    if (!pinnedMessageElement) {
      return false
    }

    const messageRect = pinnedMessageElement.getBoundingClientRect()
    const containerRect = container.getBoundingClientRect()


    // Check if message is visible in the viewport
    const isVisible = (
      messageRect.bottom > containerRect.top + 50 && // Message bottom is below container top + margin
      messageRect.top < containerRect.bottom - 50    // Message top is above container bottom - margin
    )

    return isVisible
  }

  const handleScroll = () => {
    if (pinnedMessages.length === 0) return

    const isCurrentVisible = isNearPinnedMessage()

    if (!isCurrentVisible) {
      // Current pinned message is not visible, cycle to next one
      setCurrentIndex((prevIndex) => {
        const nextIndex = (prevIndex + 1) % pinnedMessages.length
        return nextIndex
      })
    }
  }

  // Attach scroll event listener to containerRef (not className)
  useEffect(() => {
    const container = document.getElementsByClassName('hellWi')[0]// Use the ref directly

    if (container && pinnedMessages.length > 0) {
      container.addEventListener('scroll', handleScroll)

      // Do initial check
      setTimeout(() => handleScroll(), 100)

      return () => {
        container.removeEventListener('scroll', handleScroll)
      }
    }
  }, [pinnedMessages, currentIndex]) // Include currentIndex in dependencies


  return (
    <div
      ref={containerRef}
      className="overflow-y-auto flex-1 p-4 "
    >
      {pinnedMessages.length > 0 && (
        <div className={'w-full z-20 h-[70px] overflow-auto absolute top-[80px] left-0'}>
          <PinnedMessage
            pinnedMessage={pinnedMessages[currentIndex]}
            onScrollToMessage={scrollToMessage}
            messages={messages}
          />
        </div>
      )}

      {sortedMessages.map((message) => (
        <Message
          media={media}
          key={message.id}
          ref={(ref) => registerMessageRef(message.id, ref)}
          message={message}
          isLast={message.id === messages[messages.length - 1]?.id}
        />
      ))}
      <Typing />
      <div ref={messagesEndRef} />
    </div>
  );
}

export default Messages;