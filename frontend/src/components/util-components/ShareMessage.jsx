import React, {useEffect, useState} from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {Loader2, Plus, Share, Trash2} from "lucide-react";
import {useAuthContext} from "../../context/useAuthContext.jsx";
import {AvatarImage} from "../ui/avatar.jsx";
import useShareMessage from "../../hooks/USER/MESSAGE/useShareMessage.jsx";
import {ScrollArea} from "../ui/scroll-area.jsx";


function ShareMessage({message_ids,media_ids,variant = 'default',setSelectedData}) {
    const {authUser} = useAuthContext()
    const [openS, setOpenS] = useState(false);
    const [query,setQuery] = useState("")
    const [selectedMembers, setSelectedMembers] = useState([]);
    const [filteredChats,setFilteredChats] = useState([])
    const [loadingFetch,setLoadingFetch] = useState(false)
    useEffect(() => {
        const getUsers =async () => {
            setLoadingFetch(true)
            const friends = authUser.user.friends
            const convs = authUser.user.conversations.map(conv => conv.participants.filter((part) => part.id != authUser.user.id)).flat()
            const groupMembers = authUser.user.groups.map(group => group.members).filter(u => u.id !== authUser.user.id).flat()
            const groups = authUser.user.groups

            let allUsers = [...convs,...friends,...groups,...groupMembers]
            let uniqueUsers = allUsers.reduce((acc, user) => {
                if (!acc.some(existingUser => existingUser.id === user.id) && user.id !== authUser.user.id) {
                    acc.push(user);
                }
                return acc;
            }, []);
            uniqueUsers = uniqueUsers.filter((user) => {
             const isGroup = user?.members
             return isGroup && user.name?.toLowerCase().toString().startsWith(query?.toString().toLowerCase())   ||
                 !isGroup && user.fullname?.toLowerCase().toString().startsWith(query?.toString().toLowerCase())
            })
            setFilteredChats(uniqueUsers)
            setLoadingFetch(false)
        }
        getUsers()
    },[query,authUser.user])

    const handleMemberToggle = (userId,type) => {
        setSelectedMembers(prev =>
            prev.find(u => u.userId === userId)
                ? prev.filter(c => c.userId !== userId)
                : [...prev, {userId,type}]
        );
    };
    const {shareMessage,loading,success,error} = useShareMessage()
    const handleShareMessage = async () => {
        let data = {
            message_ids,
            media_ids,
            group_ids:selectedMembers.filter((m) => m.type === 'group').map((m) => m.userId),
            receiver_ids:selectedMembers.filter((m) => m.type === 'conv').map((m) => m.userId)
        }
        await shareMessage(data)
        setSelectedData([])
        setOpenS(false)
    }
    useEffect(() => {
        console.log(openS,'tracking');
        
    },[openS])


    return (
        <Dialog open={openS} onOpenChange={setOpenS}>
            <DialogTrigger asChild>
                {variant === 'all' ?<div className={'xl:text-[14px] lg:text-[14px] md:text-[14px] sm:text-[11px] text-[10px] xl:gap-2 lg:gap-2 md:gap-2 sm:gap-1 gap-0 xl:px-4 lg:px-4 md:px-4 sm:px-2 px-2 xl:py-2 lg:py-2 md:py-2 sm:py-1 py-1'} >
              <Share className={'xl:h-4 xl:w-4 lg:h-4 lg:w-4 md:h-3 md:w-3 sm:w-3 sm:h-3 h-3 w-3 xl:mr-2 lg:mr-2 md:mr-2 sm:mr-1 mr-1'}/>
              Share
            </div> :(variant == 'carousel' ? <div className={'w-full h-fit flex items-center justify-center'}>
                    <Share className="w-5 h-5 text-white" />
                </div>: <div className={'w-full h-fit flex items-center justify-start'}>
                    <Share className="mr-3 h-4 w-4 text-blue-500" />
                    <span className="font-medium">Share</span>
                </div>)}

            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Share Message To</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="groupName">Search For Chats</Label>
                        <Input
                            tabIndex={-1}
                            id="groupName"
                            placeholder="Search for users"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label>Add Members</Label>
                        <div className="max-h-48 h-48  space-y-2">
                             <ScrollArea className={'h-full'}>

                            {!loadingFetch?filteredChats.map((user) => {
                                const isGroup = user?.members
                                return (
                                <div key={user.id} className="flex items-center space-x-3 p-2 hover:bg-muted rounded-md">
                                    <Checkbox
                                        checked={selectedMembers.some((u) => u.userId === user.id)}
                                        onCheckedChange={() => handleMemberToggle(user.id,isGroup?'group':'conv')}
                                    />
                                    <Avatar className="h-8 w-8">
                                        <AvatarImage src={isGroup?user.image:user.profile_pic}/>
                                        <AvatarFallback>{isGroup?user.name.charAt(0):user?.fullname?.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium">{isGroup?user.name:user.fullname}</p>
                                        {!isGroup &&
                                        <p className="text-xs text-muted-foreground">{user.email}</p>
                                        }
                                    </div>
                                </div>
                                )
                            }):(
                              <div className="flex items-center justify-center space-x-2 p-4">
                                <div className="animate-spin border-t-2 border-primary border-solid rounded-full w-5 h-5"></div>
                                <p className="text-lg text-primary">Fetching Chats...</p>
                              </div>
                            )}
                             </ScrollArea>
                        </div>
                    </div>

                    <div className="flex justify-end space-x-2">
                        <Button variant="outline" onClick={() => setOpenS(false)}>
                            Cancel
                        </Button>
                        {loading? <Button >
                            <Loader2 className="mr-2 animate-spin"/>
                            Sharing Messages...
                        </Button>: <Button onClick={handleShareMessage} disabled={selectedMembers.length === 0}>
                             <Share className="mr-1 h-4 w-4 " />
                            Share Messages
                        </Button>}

                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
export default ShareMessage