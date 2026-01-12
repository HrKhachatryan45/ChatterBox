import { createContext, useContext, useEffect, useState, useRef } from "react";
import { useAuthContext } from "./useAuthContext.jsx";
import {useNavigate} from "react-router-dom";

export const SocketContext = createContext();

export const useSocketContext = () => useContext(SocketContext);

export const SocketContextProvider = ({ children }) => {
    const { authUser, setAuthUser } = useAuthContext();
    const [onlineUsers, setOnlineUsers] = useState([]);
    const [socket,setSocket] = useState(null)
    const [isConnected, setIsConnected] = useState(false);
    const isInitializing = useRef(false);

    useEffect(() => {
        if (!authUser?.user?.id) {
            if (socket) {
                setSocket(null)
                setIsConnected(false);
            }
            return;
        }

        // Prevent multiple connections if already initializing or connected
        if (isInitializing.current || socket) {
            return;
        }

        isInitializing.current = true;

        const initializeWebSocket = () => {
            try {
                // const wsUrl = `wss://${import.meta.env.VITE_WEBSOCKET_HOST}/ws/chat/${authUser.user.id}/`; //when we deploy it on ngrok use wss for secure

                const wsUrl = `ws://${import.meta.env.VITE_WEBSOCKET_HOST}/ws/chat/${authUser.user.id}/`;
                const newSocket = new WebSocket(wsUrl);

                newSocket.onopen = () => {
                    console.log("WebSocket connected successfully");
                    setSocket(newSocket)
                    setIsConnected(true);
                    isInitializing.current = false;
                };

                newSocket.onerror = (error) => {
                    console.error("WebSocket error:", error);
                    setIsConnected(false);
                    isInitializing.current = false;
                };

                newSocket.onclose = () => {
                    console.log("WebSocket disconnected");
                    if (socket === newSocket) {
                        setSocket(null)
                        setIsConnected(false);
                    }
                    isInitializing.current = false;
                };


                newSocket.onmessage = (event) => {
                    try {
                        const message = JSON.parse(event.data);
                        console.log("WebSocket message received:", message);

                        if (message.event === 'onlineUsers') {
                            setOnlineUsers(message.onlineUsers)
                        }
                    else if (message.event === 'userUpdated' && message.action === 'isMe'){
                        setAuthUser(prev => ({user:message.user_data,access_token: prev.access_token}))
                        localStorage.setItem('user',JSON.stringify({user:message.user_data,access_token: authUser.access_token}))
                    }
                    } catch (error) {
                        console.error("Error processing WebSocket message:", error);
                    }
                };

            } catch (error) {
                console.error("WebSocket initialization error:", error);
                isInitializing.current = false;
            }
        };

        initializeWebSocket();

        return () => {
            if (socket) {
                setSocket(null)
                setIsConnected(false);
            }
        };
    }, [authUser?.user?.id]); // This effect will run when the `authUser` changes (i.e., when logged in)

    // FORR MEE NOT TO GET ANGRY AGAIN REMEMBER IF AUTHUSER DOESNT WORK USE LOCALSTORAGE THEN WE WILL FIX ITTT !!!!!!!!!!!
    const navigate = useNavigate()
    useEffect(() => {

        if (socket) {
            socket.onmessage = (event) => {
                try {
                    const message = JSON.parse(event.data);
                    console.log("WebSocket message received:", message);
                    if (message.event === 'messageUpdated') {
                        let user = JSON.parse(localStorage.getItem('user'))
                        const {message:msg_data,action} = message
                        if (action === 'created'){
                            setAuthUser((prevAuthUser) => {
                                const messageType = msg_data?.receiver?.id ? 'conv_messages' : 'group_messages';

                                const updatedMessages = [...prevAuthUser.user[messageType], msg_data];
                                const updatedUser = {
                                    ...prevAuthUser.user,
                                    [messageType]: updatedMessages,
                                };

                                if (JSON.stringify(updatedMessages) !== JSON.stringify(prevAuthUser.user[messageType])) {
                                    const fullAuth = {
                                        access_token: prevAuthUser.access_token,
                                        user: updatedUser,
                                    };

                                    localStorage.setItem('user', JSON.stringify(fullAuth));
                                    return fullAuth;
                                }

                                return prevAuthUser; // No update if nothing changed
                            });
                        }
                        else if (action === 'updated'){
                            // setTimeout(() => {
                                const msg_type = msg_data.receiver?.id? 'conv_messages':'group_messages'
                            let messages = user.user[msg_type]
                                console.log(messages,'tyul')
                            const updatedMessages = messages.map((msg) => msg.id.toString() === msg_data.id.toString()? msg_data : msg)
                                console.log(updatedMessages,'ujex')
                            const updatedUser = {...authUser.user,[msg_type]:updatedMessages}
                            localStorage.setItem('user',JSON.stringify({user:updatedUser,access_token: authUser.access_token}))
                            setAuthUser(prev => ({user:updatedUser,access_token: prev.access_token}))
                            // },3000)
                        }
                        else if (action === 'deleted'){
                            const msg_type = msg_data.receiverId? 'conv_messages':'group_messages'
                            let messages = user.user[msg_type]
                            const updatedMessages = messages.filter((msg) => msg.id != msg_data.messageId)
                            const updatedUser = {...authUser.user,[msg_type]:updatedMessages}
                            localStorage.setItem('user',JSON.stringify({user:updatedUser,access_token: authUser.access_token}))
                            setAuthUser(prev => ({user:updatedUser,access_token: prev.access_token}))
                        }
                        else if (action === 'convAdded'){
                             let userH = JSON.parse(localStorage.getItem('user'))
                              let convs = userH.user.conversations
                              convs.push(msg_data)
                              let updatedUser = {...userH.user,conversations:convs}
                              localStorage.setItem('user',JSON.stringify({user:updatedUser,access_token:userH.access_token}))
                              setAuthUser({user:updatedUser,access_token:userH.access_token})
                            navigate('/conversation/'+msg_data.id)
                        }
                        else if (action === 'deleteCall'){
                            let callId = msg_data.callId
                            let calls = user.user.calls
                            const updatedCalls = calls.filter((msg) => msg.id !== callId)
                            const updatedUser = {...authUser.user,calls:updatedCalls}
                            localStorage.setItem('user',JSON.stringify({user:updatedUser,access_token: authUser.access_token}))
                            setAuthUser(prev => ({user:updatedUser,access_token: prev.access_token}))
                        }
                        else if(action === 'sharedMessagesReceived'){
                             const user = JSON.parse(localStorage.getItem('user'))
                            let conv_messages = user.user.conv_messages
                            let group_messages = user.user.group_messages

                            console.log(msg_data.message_list,5487)

                            if (msg_data?.type === 'conv'){
                                    conv_messages = [...conv_messages,...msg_data.message_list]
                            }else {
                                    group_messages = [...group_messages,...msg_data.message_list]
                            }
                            let updatedUser = {...user.user,conv_messages:conv_messages,group_messages:group_messages}
                            localStorage.setItem('user',JSON.stringify({user:updatedUser,access_token:user.access_token}))
                            setAuthUser({user:updatedUser,access_token:user.access_token})
                        }
                    }
                    else if (message.event === 'userUpdated' && message.action !== 'isOther'){
                        console.log(message.user_data)
                        setAuthUser(prev => ({user:message.user_data,access_token: prev.access_token}))
                        localStorage.setItem('user',JSON.stringify({user:message.user_data,access_token: authUser.access_token}))
                    }
                    else if (message.event === 'onlineUsers') {
                          setOnlineUsers(message.onlineUsers)
                        }
                    else if (message.event === 'receiveNotification'){
                        console.log(message.notification)
                        setAuthUser((prevAuthUser) => {
                                
                                const updatedNotifications = [...prevAuthUser.user.notifications, message.notification.notification];
                                const updatedUser = {
                                    ...prevAuthUser.user,
                                   notifications : updatedNotifications,
                                };

                                if (prevAuthUser.user.notifications.filter(not => not.id == message.notification.id)?.length == 0) {
                                    const fullAuth = {
                                        access_token: prevAuthUser.access_token,
                                        user: updatedUser,
                                    };

                                    localStorage.setItem('user', JSON.stringify(fullAuth));
                                    return fullAuth;
                                }

                                return prevAuthUser; 
                            });
                            const user = JSON.parse(localStorage.getItem('user'))
                            console.log(message.notification.notification.type == 'message',5)
                            console.log((authUser.user?.settings?.soundNotifications ?? true),2)
                            if(message.notification?.notification?.type?.toLowerCase()?.trim() == 'message' && (user.user?.settings?.soundNotifications ?? true)){
                                    const audio = document.getElementById("global-audio-player");
                                    audio.muted = false
                                    if (audio) {
                                        audio.currentTime = 0; // rewind to start
                                        audio.play().catch(err => console.log("Play blocked", err));
                                    }
                            }
                    }
                    else if (message.event === 'updateConversation'){
                        try {
                            let user = JSON.parse(localStorage.getItem('user'))
                            const { conv_data: conv, action } = message;
                            if (action === 'deleted'){
                                if (conv.convId){
                                    let msgs = user.user.conv_messages
                                    let updatedMessages = msgs.filter((msg) => msg.conversationId !== conv.convId)
                                let convs = user.user.conversations.filter((convX) => convX.id != conv.convId)
                                  const updatedUser = {
                                    ...user.user,
                                    conv_messages:updatedMessages,
                                    conversations: convs
                                }
                                localStorage.setItem('user', JSON.stringify({
                                    user: updatedUser,
                                    access_token: authUser.access_token
                                }))
                                setAuthUser({user: updatedUser, access_token: authUser.access_token})
                                }
                            }
                            else if (action === 'updated'){
                                let convs = authUser.user.conversations
                                let updatedConvs = convs.map((convX) => convX.id === conv.id ? conv:convX)
                                const updatedUser = {
                                    ...authUser.user,
                                    conversations: updatedConvs
                                }
                                localStorage.setItem('user', JSON.stringify({
                                    user: updatedUser,
                                    access_token: authUser.access_token
                                }))
                                setAuthUser({user: updatedUser, access_token: authUser.access_token})
                            }
                            else if (action === 'created') {
                                const updatedUser = {
                                    ...user.user,
                                    conversations: [
                                        ...user.user.conversations.filter((convX) => convX.id !== conv.id), // Remove any existing conv with the same id
                                        conv, // Add the new conversation
                                    ],
                                };

                                localStorage.setItem('user', JSON.stringify({
                                    user: updatedUser,
                                    access_token: authUser.access_token,
                                }));

                                setAuthUser({ user: updatedUser, access_token: authUser.access_token });
                            }

                        }catch (e) {
                            console.log(e)
                        }
                    }
                    else if (message.event === 'groupUpdated') {
                    try {
                        const { group_data: group, action } = message;
                                let user = JSON.parse(localStorage.getItem('user'))

                        const currentUser = user?.user
                        let updatedGroups;

                        switch (action) {
                            case 'created':
                                console.log('Group created event',authUser.user.groups);
                                const groupExists = currentUser.groups.some(g => g.id.toString() === group.id.toString());
                                if (!groupExists) {
                                    updatedGroups = [...currentUser.groups, group];
                                } else {
                                    console.warn('Group already exists in user groups:', group.id);
                                    updatedGroups = currentUser.groups; // No change needed
                                }
                                break;

                            case 'updated':
                                console.log('Group updated event');
                                updatedGroups = currentUser.groups.map(groupX =>
                                    groupX.id.toString() === group.id.toString() ? group : groupX
                                );
                                break;

                            case 'deleted':
                                console.log('Group deleted event',authUser.user.groups);
                                updatedGroups = currentUser.groups.filter(
                                    groupX => groupX.id.toString() !== group.id.toString()
                                );
                                break;

                            default:
                                console.error('Unknown group action:', action);
                                return;
                        }

                        // Only proceed if groups were modified
                        if (updatedGroups) {
                            console.log('Updated groups:', updatedGroups);
                            const updatedUser = { ...currentUser, groups: updatedGroups };
                            if (action === 'deleted'){
                                let msgs = user.user.group_messages
                                let updatedMessages = msgs.filter((msg) => msg.groupId !== group.id)
                                updatedUser.group_messages =updatedMessages
                            }
                            // Update state and storage
                            const updatedAuth = {
                                user: updatedUser,
                                access_token: authUser.access_token
                            };

                            localStorage.setItem('user', JSON.stringify(updatedAuth));
                            setAuthUser(updatedAuth);
                        }

                    } catch (error) {
                        console.error('Error processing group update:', error);
                    }
                }
                    else if (message.event === 'userUpdatedBasic'){
                        let user = JSON.parse(localStorage.getItem('user'))
                        let userX = message.user_data_basic
                        let updatedUser = {...user.user,...userX}
                        setAuthUser((prev) => ({user:updatedUser,access_token:prev.access_token}))
                        localStorage.setItem(JSON.stringify({user:updatedUser,access_token:prev.access_token}))
                    }
                    else if (message.event === 'userUpdated' && message.action === 'isOther'){
                        let user = JSON.parse(localStorage.getItem('user'))
                        let updatedConvMessages = user.user.conv_messages.map((msg) => msg.sender.id === message.user_data.id ? {...msg,sender:message.user_data}:msg)
                        let updatedGroupMessages = user.user.group_messages.map((msg) => msg.sender.id === message.user_data.id ? {...msg,sender:message.user_data}:msg)
                        let updatedFriends = user.user.friends.map((friend) => friend.id === message.user_data.id ? message.user_data:friend)
                        let updatedConvs = user.user.conversations.map((conv) => {
                            const ptcs = conv.participants.map((ptc) => ptc.id === message?.user_data.id ? message.user_data : ptc)
                            return {...conv,participants:ptcs}
                        } )
                        let updatedGroups = user.user.groups.map((gc) => {
                            const mems = gc.members.map((mem) => mem.id === message?.user_data.id ? message.user_data : mem)
                            return {...gc,members:mems}
                        })
                        let updatedUserC = {...user.user,friends:updatedFriends,conversations:updatedConvs,groups:updatedGroups,conv_messages:updatedConvMessages,group_messages:updatedGroupMessages}
                        setAuthUser(prev => ({user:updatedUserC,access_token: prev.access_token}))
                        localStorage.setItem('user',JSON.stringify({user:updatedUserC,access_token: authUser.access_token}))
                    }
                } catch (error) {
                    console.error("Error processing WebSocket message:", error);
                }
            }

        }
    }, [socket]); // Trigger this useEffect every time the socket changes

    return (
        <SocketContext.Provider value={{
            socket,
            onlineUsers,
            isConnected,
        }}>
            {children}
        </SocketContext.Provider>
    );
};