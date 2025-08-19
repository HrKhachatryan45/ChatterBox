import React, {useEffect, useState} from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {Loader2, Plus} from "lucide-react";
import useGetUserById from '@/hooks/USER/USER_RELATED/useGetUserById'
import {useAuthContext} from "../../context/useAuthContext.jsx";
import useAddMembersToGroup from "../../hooks/USER/GROUP/useAddMembersToGroup.jsx";
import {useParams} from "react-router-dom";
import {AvatarImage} from "../ui/avatar.jsx";


function AddNewMembers({members}) {
    const {authUser} = useAuthContext()
    const [openS, setOpenS] = useState(false);
    const [query,setQuery] = useState("")
    const [selectedMembers, setSelectedMembers] = useState([]);
    const [filteredUsers,setFilteredUsers] = useState([])
    const {getUser} = useGetUserById()
    let memIds = members.map((mem) => mem.id )
    const [loadingFetch,setLoadingFetch] = useState(false)
    useEffect(() => {
        const getUsers =async () => {
            setLoadingFetch(true)
            const friends = authUser.user.friends
            const convs = authUser.user.conversations.map(conv => conv.participants.filter((part) => part.id != authUser.user.id)).flat()
            const groups = authUser.user.groups.map(group => group.members).flat()

            let allUsers = [...convs,...friends,...groups]
            allUsers = allUsers.filter((user) => !memIds.includes(user.id))
            let uniqueUsers = allUsers.reduce((acc, user) => {
                if (!acc.some(existingUser => existingUser.id === user.id)) {
                    acc.push(user);
                }
                return acc;
            }, []);
            uniqueUsers = uniqueUsers.filter((user) => user.fullname.toString().startsWith(query.toString()))
            setFilteredUsers(uniqueUsers)
            setLoadingFetch(false)
        }
        getUsers()
    },[query,authUser.user])

    const {groupId} = useParams()


    const handleMemberToggle = (userId) => {
        setSelectedMembers(prev =>
            prev.includes(userId)
                ? prev.filter(id => id !== userId)
                : [...prev, userId]
        );
    };

    const {addMembersTo,loading,success} = useAddMembersToGroup()


    const handleAddMembers = async () => {
        await addMembersTo(selectedMembers,groupId)
    };

    useEffect(() => {
        if (success){
            setOpenS(false);
            setSelectedMembers([]);
        }
    },[success])




    return (
        <Dialog open={openS} onOpenChange={setOpenS}>
            <DialogTrigger asChild>
                <Button >
                    <Plus className="mr-2"/>
                    Add New Members
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Add New Members</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="groupName">Search For Members</Label>
                        <Input
                            id="groupName"
                            placeholder="Search for users"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label>Add Members</Label>
                        <div className="max-h-48 overflow-y-auto space-y-2">
                            {!loadingFetch?filteredUsers.map((user) => (
                                <div key={user.id} className="flex items-center space-x-3 p-2 hover:bg-muted rounded-md">
                                    <Checkbox
                                        checked={selectedMembers.includes(user.id)}
                                        onCheckedChange={() => handleMemberToggle(user.id)}
                                    />
                                    <Avatar className="h-8 w-8">
                                        <AvatarImage src={user.profile_pic}/>
                                        <AvatarFallback>{user?.fullname?.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium">{user.fullname}</p>
                                        <p className="text-xs text-muted-foreground">{user.email}</p>
                                    </div>
                                </div>
                            )):(
                              <div className="flex items-center justify-center space-x-2 p-4">
                                <div className="animate-spin border-t-2 border-primary border-solid rounded-full w-5 h-5"></div>
                                <p className="text-lg text-primary">Fetching users...</p>
                              </div>
                            )}
                        </div>
                    </div>

                    <div className="flex justify-end space-x-2">
                        <Button variant="outline" onClick={() => setOpenS(false)}>
                            Cancel
                        </Button>
                        {loading? <Button >
                            <Loader2 className="mr-2 animate-spin"/>
                            Adding New Members...
                        </Button>: <Button onClick={handleAddMembers} disabled={selectedMembers.length === 0}>
                            Add New Members
                        </Button>}

                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
export default AddNewMembers