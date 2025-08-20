import React, {useEffect, useState} from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "../ui/button.jsx";
import {
    Trash2, Loader2
} from "lucide-react";
import {ScrollArea} from "../ui/scroll-area.jsx";
import {useAuthContext} from "../../context/useAuthContext.jsx";
import {useParams} from "react-router-dom";
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import AddNewMembers from "./AddNewMembers.jsx";
import useRemoveMembersFromGroup from "../../hooks/USER/GROUP/useRemoveMembersFromGroup.jsx";
import UserDisplay from "./UserDisplay.jsx";
import usegetUserssByIds from "../../hooks/USER/USER_RELATED/useGetUsersByIds.jsx";
import usegetUsersByIds from "../../hooks/USER/USER_RELATED/useGetUsersByIds.jsx";
import Skeleton from "react-loading-skeleton";

function ShowFriends({userIds,isMutual}) {
    const [open, setOpen] = useState(false);
    const [friends,setFriends] = useState([])

    const {getUsers,loading} = usegetUsersByIds()

    useEffect(() => {
        const getFriends = async () => {
            if (userIds.length === 0){
                setFriends([])
                return
            }
            const fr = await getUsers(userIds)
            setFriends(fr)
        }
        getFriends()
    }, [userIds.length]);


    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>

                {isMutual?
                    <div className="bg-card rounded-lg p-6 text-center cursor-pointer">
                    <div className="text-3xl font-bold text-primary mb-2">
                      {userIds?.length}
                    </div>
                    <p className="text-muted-foreground">Mutual Friends</p>
                  </div>:
                 <div className="bg-card rounded-lg p-6 text-center cursor-pointer">
                    <div className="text-3xl font-bold text-primary mb-2">
                      {userIds?.length}
                    </div>
                    <p className="text-muted-foreground">Total Friends</p>
                  </div>}
            </DialogTrigger>
            <DialogContent className="max-w-[90%] h-[90%]">
                <VisuallyHidden>
                    <DialogHeader className={'!h-[5%]'}>
                        <DialogTitle>Friends</DialogTitle>
                    </DialogHeader>
                </VisuallyHidden>

                <ScrollArea className="flex-1  !h-[95%] ">
                    <div className="p-4 space-y-2 h-[85%] overflow-y-auto">
                        <h2 className={'text-foreground '}>Friends</h2>

                        {loading?<Skeleton count={3} style={{width:'100%',height:"100px"}}/>:(friends?.length === 0 ? (
                            <div className="text-center py-12">
                                <p className="text-muted-foreground">No Friends found</p>
                            </div>
                        ) : (
                            friends?.map((user) => (
                               <UserDisplay  key={user.id} user={user}/>
                            ))
                        ))}
                    </div>
                </ScrollArea>

            </DialogContent>
        </Dialog>
    );
}

export default ShowFriends