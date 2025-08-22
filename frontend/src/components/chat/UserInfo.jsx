import React from 'react';
import {Avatar, AvatarFallback, AvatarImage} from "../ui/avatar.jsx";
import {Button} from "../ui/button.jsx";
import {Info, Phone, UserMinus, UserPlus, Video} from "lucide-react";
import {useAuthContext} from "../../context/useAuthContext.jsx";
import {useSocketContext} from "../../context/useSocketContext.jsx";
import {useNavigate, useParams} from "react-router-dom";
import useAddFriend from '../../hooks/USER/USER_RELATED/useAddFriend.jsx'
import useRemoveFriend from '../../hooks/USER/USER_RELATED/useRemoveFriend.jsx'
import {Badge} from "../ui/badge.jsx";
import CallManager from "../calls/CallManager.jsx";
import {useCallContext} from "../../context/useCallContext.jsx";

function UserInfo({setRightOpen,rightOpen}) {
    const {authUser} = useAuthContext()
    const {onlineUsers} = useSocketContext()
    const {convId} = useParams()
    const conversation = authUser.user.conversations.find((conv) => conv.id == convId )
    const  user = conversation.participants.find((userX) => userX.id != authUser.user.id)

    const {addFriend} = useAddFriend()

    const handleAddFriend = async () => {
        await addFriend(user.id)
    }
    const {removeFriend} = useRemoveFriend()

    const handleRemoveFriend = async () => {
        await removeFriend(user.id)
    }

    const isFriend = (userId) => {
        const friend = authUser.user.friends.find((frX) => frX.id === userId)
        return friend ? true : false
    }

    const navigate = useNavigate()

    const {triggerOutgoingCall} = useCallContext()



    return (
        <div className="p-4 border-b border-border bg-card">
            <div className="flex items-center justify-between">
                <div onClick={() => navigate('/profile/'+user.id)} className="cursor-pointer flex items-start gap-3">
                    <Avatar className="w-12 h-12">
                        <AvatarImage src={user.profile_pic}/>
                        <AvatarFallback className="bg-primary text-primary-foreground">
                            {user.fullname.charAt(0)}
                        </AvatarFallback>
                    </Avatar>
                    <div>
                        <h2 className="font-semibold text-foreground">{user.fullname}</h2>
                        <div className="text-sm text-muted-foreground">{onlineUsers.includes(user.id) ?
                            <section className={'flex items-center'}>
                                <p>Online</p>
                                <section className={'w-2 h-2 ml-1 mt-[2px] rounded-full bg-green-400'}></section>
                            </section> : <section className={'flex items-center'}>
                                <p>Offline</p>
                                <section className={'w-2 h-2 ml-1 mt-[2px] rounded-full bg-gray-400'}></section>
                            </section>}</div>
                    </div>
                    <div>
                        {isFriend(user.id) && (
                            <Badge variant="secondary" className="text-xs">
                                Friend
                            </Badge>
                        )}
                    </div>

                </div>

                <div className="flex items-center gap-2">
                    {!isFriend(user.id)? <Button onClick={() => handleAddFriend(user.id)} variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                            <UserPlus className="w-4 h-4"/>
                        </Button>:
                        <Button onClick={() => handleRemoveFriend(user.id)} variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                            <UserMinus className="w-4 h-4"/>
                        </Button>
                    }
                    <div>
                        <Button onClick={() => triggerOutgoingCall(user,'voice',convId)} variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                          <Phone className="w-4 h-4" />
                        </Button>
                        <Button onClick={() => triggerOutgoingCall(user,'video',convId)} variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                          <Video className="w-4 h-4" />
                        </Button>
                      </div>
                    <Button  onClick={() => setRightOpen((prev) => !prev)} variant="ghost" size="sm"  className={`text-muted-foreground ${rightOpen ? 'text-foreground bg-accent':''} hover:text-foreground`}>
                        <Info className="w-4 h-4"/>
                    </Button>
                </div>
            </div>

        </div>
    );
}

export default UserInfo;