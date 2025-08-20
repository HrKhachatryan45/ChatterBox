import React, {useEffect, useState} from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {Loader2, Plus} from "lucide-react";
import {useAuthContext} from "@/context/useAuthContext";
import useGetUserById from '@/hooks/USER/USER_RELATED/useGetUserById'
import useCreateGroup from "../../hooks/USER/GROUP/useCreateGroup.jsx";
import {AvatarImage} from "../ui/avatar.jsx";
import {AlertMessage} from "../ui/alert-message.jsx";
import {ScrollArea} from "../ui/scroll-area.jsx";


function CreateGroupDialog() {
  const [open, setOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([]);

  const handleMemberToggle = (userId) => {
    setSelectedMembers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };
  const {authUser} = useAuthContext()

  const {createGroup,loading,success,error} = useCreateGroup()

  const handleCreateGroup = async () => {
    await createGroup(groupName,[...selectedMembers,authUser.user.id])
  };

  useEffect(() => {
      if (success){
        setOpen(false);
        setGroupName("");
        setSelectedMembers([]);
      }
  }, [success]);

  const [filteredUsers,setFilteredUsers] = useState([])
  const {getUser} = useGetUserById()
  const [loadingFetch,setLoadingFetch] = useState(false)
  useEffect(() => {

    const getUsers =async () => {
      setLoadingFetch(true)
      const friends = authUser.user.friends
      // const friendUsers = await Promise.all(
      //     friends.map((userF) => getUser(userF))
      // )
      // for (const friendId of friends) {
      //   const fr = await getUser(friendId)
      //   friendUsers.push(fr)
      // }
      // console.log(friendUsers,84)
      const convs = authUser.user.conversations.map(conv => conv.participants.filter((part) => part.id != authUser.user.id)).flat()
      const groups = authUser.user.groups.map(group => group.members).flat().filter((mem) => mem.id != authUser.user.id)

      const allUsers = [...convs,...friends,...groups]

      const uniqueUsers = allUsers.reduce((acc, user) => {
        if (!acc.some(existingUser => existingUser.id === user.id)) {
          acc.push(user);
        }
        return acc;
      }, []);
    setFilteredUsers(uniqueUsers)
    setLoadingFetch(false)
    }
    getUsers()
  },[authUser.user])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8 bg-accent text-white hover:bg-white/70 hover:text-accent">
          <Plus className="w-4 h-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create New Group</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="groupName">Group Name</Label>
            <Input
              id="groupName"
              placeholder="Enter group name"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
            />
          </div>
          
          <div className="space-y-2">
            <Label>Add Members</Label>
            <div className="max-h-48 h-48  space-y-2">
              <ScrollArea className={'h-full'}>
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
                    <p className="text-sm font-medium">{user?.fullname}</p>
                    <p className="text-xs text-muted-foreground">{user?.email}</p>
                  </div>
                </div>
              )):(
                              <div key={user.id} className="flex items-center justify-center space-x-2 p-4">
                                <div className="animate-spin border-t-2 border-primary border-solid rounded-full w-5 h-5"></div>
                                <p className="text-lg text-primary">Fetching users...</p>
                              </div>
                            )}
              </ScrollArea>

            </div>
            {error && <AlertMessage variant={'error'} size={'lg'} message={error}  />}
          </div>

          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            {loading?<Button onClick={handleCreateGroup} disabled={!groupName.trim()}>
              <Loader2 className={'w-4 h-4 animate-spin'}/>
              Creating Group
            </Button>:<Button onClick={handleCreateGroup} disabled={!groupName.trim()}>
              Create Group
            </Button>}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
export default CreateGroupDialog