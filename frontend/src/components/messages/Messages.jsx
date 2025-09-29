import React, {useEffect, useRef, useState} from 'react';
import Message from "./Message.jsx";
import Typing from "./Typing.jsx";
import { useAuthContext } from "../../context/useAuthContext.jsx";
import PinnedMessage from "./PinnedMessage.jsx";
import {useLocation, useNavigate} from "react-router-dom";
import {Button} from "../ui/button.jsx";
import {Share, Trash2} from "lucide-react";
import ShareMessage from "../util-components/ShareMessage.jsx";
import useDeleteMessages from "../../hooks/USER/MESSAGE/useDeleteMessages.jsx";
import CallMessage from "./CallMessage.jsx";

function Messages({ messages , registerScrollHandler ,parentContainerRef }) {
  const location = useLocation()
  const { authUser } = useAuthContext();
  const messagesEndRef = useRef(null);
  const messageRefs = useRef({});
  const containerRef = useRef();
  // const [isThereCurrent,setIsThereCurrent] = useState(false)
  const {groupId,convId} = location.pathname.includes('group')?{groupId:location.pathname.split('/').at(-1),convId:null}:{groupId:null,convId:location.pathname.split('/').at(-1)}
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
        const index = messages?.findIndex((msg) => msg.id === currentMsg.id);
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
        (!msg?.is_read && msg?.media?.length == 0 && msg?.sender?.id !== authUser.user.id) ||
        (!msg?.media?.every((item) => item?.is_read) && msg?.sender?.id !== authUser.user.id)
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

  useEffect(() => {
    if (messages.length > 0 && !hasInitialized && !isThereCurrent) {
      const unreadIndex = findFirstUnreadIndex();
      const targetIndex = unreadIndex !== -1 ? unreadIndex : messages.length - 1;
      scrollToMessage(targetIndex, 'auto');
      setHasInitialized(true);
    }
  }, [messages, hasInitialized,isThereCurrent]);

  useEffect(() => {
    if (messages.length > 0 && hasInitialized && !isThereCurrent) {
      const lastMessage = messages[messages.length - 1];
      const isNearBottom = () => {
        if (!containerRef.current) return false;
        const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
        return scrollHeight - (scrollTop + clientHeight) < 200;
      };

      if (lastMessage?.sender?.id === authUser.user.id || isNearBottom() && !isThereCurrent) {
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
    let med = msg?.media

    if (med?.length > 0){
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

  console.log(sortedMessages)

  useEffect(() => {
    if (currentIndex >= pinnedMessages.length && pinnedMessages.length > 0) {
      setCurrentIndex(0)
    }
  }, [pinnedMessages.length, currentIndex])


  const getVisiblePinnedIndex = () => {
  if (!parentContainerRef.current || pinnedMessages.length === 0) return -1;

  const containerRect = parentContainerRef.current.getBoundingClientRect();

  for (let i = 0; i < pinnedMessages.length; i++) {
    const pinnedMessage = pinnedMessages[i];
    const pinnedMessageElement = messageRefs.current[pinnedMessage.id]?.current;

    if (!pinnedMessageElement) continue;

    const messageRect = pinnedMessageElement.getBoundingClientRect();

    const isVisible = (
      messageRect.bottom > containerRect.top + 50 &&
      messageRect.top < containerRect.bottom - 50
    );

    if (isVisible) {
      return i;
    }
  }

  return -1;
};


const lastScrollTop = useRef(0);

const handleScroll = () => {
  if (!parentContainerRef.current || pinnedMessages.length === 0) return;

  const container = parentContainerRef.current;
  const containerRect = container.getBoundingClientRect();
  const scrollTop = container.scrollTop;
  const scrollingDown = scrollTop > lastScrollTop.current;

  lastScrollTop.current = scrollTop;

  // find closest pinned message
  let closestIndex = 0;
  let minDistance = Infinity;

  pinnedMessages.forEach((pinned, i) => {
    const msgEl = messageRefs.current[pinned.id]?.current;
    if (!msgEl) return;

    const msgRect = msgEl.getBoundingClientRect();
    // distance from container top (can tweak offset if needed)
    const distance = scrollingDown
      ? msgRect.top - containerRect.top  // downward, next pinned
      : containerRect.bottom - msgRect.bottom; // upward, previous pinned

    if (distance >= 0 && distance < minDistance) {
      minDistance = distance;
      closestIndex = i;
    }
  });

  if (closestIndex !== currentIndex) {
    setCurrentIndex(closestIndex);
  }
};



  // register handler once on mount
  useEffect(() => {
    if (registerScrollHandler) {
      registerScrollHandler(handleScroll);
    }
  }, [messages, currentIndex]);


  const [selectedData,setSelectedData] = useState([])

  const {deleteMessages} = useDeleteMessages()

  const handleDeleteMessages = async () => {
    await deleteMessages({
      message_ids:selectedData.filter(d => d.type === 'message').map((d) => d.id),
      media_ids:selectedData.filter(d => d.type === 'media').map((d) => d.id)
    })
    setSelectedData([])

  }

  const div = isGroup? document.getElementsByClassName("group-info")[0] :  document.getElementsByClassName("user-info")[0]

 const [obj, setObj] = useState({
    top: div?.clientHeight,
    width: parentContainerRef.current?.offsetWidth,
    left: parentContainerRef.current?.getBoundingClientRect().left || 0,
  });

  useEffect(() => {
    if (!parentContainerRef.current) return;

    const update = () => {
      setObj({
        top: div?.clientHeight,
        width: parentContainerRef.current?.offsetWidth,
        left: parentContainerRef.current?.getBoundingClientRect().left || 0,
      });
    };

    update(); // run once initially

    // 👇 listen for resize changes
    const resizeObserver = new ResizeObserver(() => update());
    resizeObserver.observe(parentContainerRef.current);

    // also handle window resizes (in case parent moves)
    window.addEventListener("resize", update);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [parentContainerRef, div]);

  return (
    <div
      ref={containerRef}
      className={`overflow-y-auto  messages-${groupId?groupId:convId} flex-1 h-full  ${pinnedMessages.length > 0 || selectedData.length > 0 ?'pt-16':''}`}
    >
      {selectedData.length ===0 &&  pinnedMessages.length > 0 && (
        <div className={`w-full z-20 h-[70px] overflow-auto fixed  left-0`}
         style={{
    top: `${obj.top}px`,
    width: obj.width || '100%',
    left: obj.left
  }}
        >
          <PinnedMessage
            pinnedMessage={pinnedMessages[currentIndex]}
            onScrollToMessage={scrollToMessage}
            messages={messages}
          />
        </div>
      )}

      {selectedData.length > 0 && (
        <div className={'w-full  z-10 xl:h-[70px] lg:h-[70px] md:h-[70px] sm:h-[60px] h-[50px] bg-background px-5 overflow-auto fixed xl:text-[16px] lg:text-[16px] md:text-[14px] sm:text-[12px] text-[12px] flex items-center justify-between'}
          style={{
    top: `${obj.top}px`,
    width: obj.width || '100%',
    left: obj.left
  }}
        >
          {selectedData.length + ' selected items'}
          <div className={'flex items-center space-x-2'}>
            <ShareMessage setSelectedData={setSelectedData} variant={'all'} message_ids={selectedData.filter(d => d.type === 'message').map((d) => d.id)}
            media_ids={selectedData.filter(d => d.type === 'media').map((d) => d.id)}
            />
             <Button onClick={handleDeleteMessages} className={'xl:text-[14px] lg:text-[14px] md:text-[14px] sm:text-[11px] text-[10px] xl:gap-2 lg:gap-2 md:gap-2 sm:gap-1 gap-0 xl:px-4 lg:px-4 md:px-4 sm:px-2 px-2 xl:py-2 lg:py-2 md:py-2 sm:py-1 py-1'} variant={'destructive'}>
              <Trash2 className={'xl:h-4 xl:w-4 lg:h-4 lg:w-4 md:h-3 md:w-3 sm:w-3 sm:h-3 h-3 w-3 xl:mr-2 lg:mr-2 md:mr-2 sm:mr-1 mr-1'}/>
              Delete
            </Button>
          </div>
        </div>
      )}

      {sortedMessages.map((message) => (
          message?.type ? <CallMessage key={message?.id} call={message}/> :<Message
            selectedData={selectedData}
            setSelectedData={setSelectedData}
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