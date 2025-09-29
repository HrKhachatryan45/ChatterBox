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

function SeeAllGroupMembers({members}) {
    const {authUser} = useAuthContext()
    const [open, setOpen] = useState(false);
    const [selectedMembers, setSelectedMembers] = useState([]);
    const {groupId} = useParams()
    const group = authUser.user.groups.find((gc) => gc.id == groupId)
    const handleMemberToggle = (userId) => {
        setSelectedMembers(prev =>
            prev.includes(userId)
                ? prev.filter(id => id !== userId)
                : [...prev, userId]
        );
    };



    const {removeFromGroup,loading} = useRemoveMembersFromGroup()

    let [success,setSuccess] = useState(false)
    const handleRemoveMembers = async () => {
        setSuccess(false)
        await removeFromGroup(selectedMembers,group.id)
        setSuccess(true)
    }


    useEffect(() => {
        if (success ){
            setSelectedMembers([]);
        }
    },[success])



    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs text-primary"
                >
                    See All
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-[100%] xl:max-w-[90%] lg:max-w-[90%] md:max-w-[90%] sm:max-w-[90%] h-[90%]">
                <VisuallyHidden>
                    <DialogHeader className={'!h-[5%]'}>
                        <DialogTitle>Group Members</DialogTitle>
                    </DialogHeader>
                </VisuallyHidden>

                <ScrollArea className="flex-1  !h-[95%] ">
                    <div className={'w-full h-fit flex items-center justify-between px-4 pt-4 '}>
                        <h2 className={'text-foreground text-[17px] font-bold'}>Group members</h2>
                        {selectedMembers.length > 0 && <h2 className={'text-[16px] text-foreground '}>{selectedMembers.length} selected members</h2>}
                    </div>
                    <div className="p-4 space-y-2 h-[85%] overflow-y-auto">
                        {members.length === 0 ? (
                            <div className="text-center py-12">
                                <p className="text-muted-foreground">No members found</p>
                            </div>
                        ) : (
                            members.map((user) => (
                               <UserDisplay selectedMembers={selectedMembers} handleMemberToggle={handleMemberToggle} key={user.id} user={user}/>
                            ))
                        )}
                    </div>
                    {group.admin == authUser.user.id &&
                        <div className={'w-full h-fit flex items-center justify-between px-4'}>
                            <AddNewMembers members={members}/>
                            {selectedMembers.length > 0 &&
                                <section className={'flex items-center h-full justify-between space-x-3'}>
                                    <Button variant={'destructive'} className={''} onClick={handleRemoveMembers}>
                                        {loading?<>
                                            <><Loader2 className="mr-2 animate-spin"/>
                                                Removing {selectedMembers.length} Member(s)...
                                            </>
                                        </>: <><Trash2 className="mr-2"/>
                                            Remove {selectedMembers.length} Member(s)
                                        </>}
                                    </Button>
                                </section>}
                        </div>}
                </ScrollArea>

            </DialogContent>
        </Dialog>
    );
}

export default SeeAllGroupMembers