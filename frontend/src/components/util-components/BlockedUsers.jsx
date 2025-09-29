import React, {useEffect, useState} from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {ScrollArea} from "../ui/scroll-area.jsx";
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import UserDisplay from "./UserDisplay.jsx";
import usegetUsersByIds from "../../hooks/USER/USER_RELATED/useGetUsersByIds.jsx";
import {Skeleton} from '@/components/ui/skeleton'
import { Button } from "../ui/button.jsx";
import {useAuthContext} from "../../context/useAuthContext.jsx";

function BlockedUsers() {
    const [open, setOpen] = useState(false);
    const {authUser} = useAuthContext()
    const userIds = authUser?.user?.blocked_users || []
    const {getUsers,loading} = usegetUsersByIds()
    const [users,setUsers] = useState([])
    useEffect(() => {
        const getFriends = async () => {
            if (userIds.length === 0){
                setUsers([])
                return
            }
            const fr = await getUsers(userIds)
            setUsers(fr)
        }
        getFriends()
    }, [userIds.length]);


    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button  variant="outline" className="w-full justify-start">
                Blocked Users
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-[100%] xl:max-w-[90%] lg:max-w-[90%] md:max-w-[90%] sm:max-w-[90%] h-[90%] p-4">
                <VisuallyHidden>
                    <DialogHeader className={'!h-[5%]'}>
                        <DialogTitle>Blocked Users</DialogTitle>
                    </DialogHeader>
                </VisuallyHidden>

                <ScrollArea className="flex-1 w-full  !h-[95%] ">
                    <div className="p-0 space-y-2 w-full h-[85%] overflow-y-auto">
                        <h2 className={'text-foreground '}>Blocked Users</h2>

                        {loading?<>
                        <Skeleton style={{width:'100%',height:"80px"}} className=""/>
                        <Skeleton style={{width:'100%',height:"80px"}} className=""/>
                        <Skeleton style={{width:'100%',height:"80px"}} className=""/>
                        </>:(users?.length === 0 ? (
                            <div className="text-center py-12">
                                <p className="text-muted-foreground">No Users found</p>
                            </div>
                        ) : (
                            users?.map((user) => (
                               <UserDisplay  key={user.id} isFromSettings={true} user={user}/>
                            ))
                        ))}
                    </div>
                </ScrollArea>

            </DialogContent>
        </Dialog>
    );
}

export default BlockedUsers