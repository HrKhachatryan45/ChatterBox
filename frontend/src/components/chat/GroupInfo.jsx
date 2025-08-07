import React from 'react';
import {Avatar, AvatarFallback, AvatarImage} from "../ui/avatar";
import {Button} from "../ui/button";
import {Info, Phone, Video} from "lucide-react";
import {useAuthContext} from "../../context/useAuthContext.jsx";
import {useSocketContext} from "../../context/useSocketContext.jsx";
import {useParams} from "react-router-dom";

function GroupInfo({setRightOpen,rightOpen}) {
    const {authUser} = useAuthContext()
    const {onlineUsers} = useSocketContext()
    const {groupId} = useParams()
    const group = authUser.user.groups.find((groupX) => groupX.id == groupId )
    let onlineGroupMembers = 0

    for (const member of group.members) {
        if (onlineUsers.includes(member.id) && member.id != authUser.user.id){
            onlineGroupMembers += 1
        }
    }
    return (
        <div className="p-4 border-b border-border bg-card">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Avatar className="w-12 h-12">
                        <AvatarImage src={group.image}/>
                        <AvatarFallback className="bg-primary text-primary-foreground">
                            {group.name.charAt(0)}
                        </AvatarFallback>
                    </Avatar>
                    <div>
                        <h2 className="font-semibold text-foreground">{group.name}</h2>
                        <div className="text-sm text-muted-foreground">{onlineGroupMembers == 0 ? <p>Offline</p>: <section className={'flex items-center'}>
                            <p>{onlineGroupMembers + ' online'}</p>
                            <section className={'w-2 h-2 ml-1 mt-[2px] rounded-full bg-green-400'}></section>
                        </section>}</div>
                    </div>

                </div>

                <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                        <Phone className="w-4 h-4"/>
                    </Button>
                    <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                        <Video className="w-4 h-4"/>
                    </Button>
                    <Button onClick={() => setRightOpen((prev) => !prev)} variant="ghost" size="sm" className={`text-muted-foreground ${rightOpen ? 'text-foreground bg-accent':''} hover:text-foreground`}>
                        <Info className="w-4 h-4"/>
                    </Button>
                </div>
            </div>
        </div>
    );
}

export default GroupInfo;