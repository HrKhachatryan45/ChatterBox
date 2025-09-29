import {useEffect, useState} from "react";
import { Search, UserPlus, MessageCircle, Phone, Video, MoreVertical,Menu } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { Input } from "@/components/ui/input.jsx";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import  NavigationSidebar from "@/components/util-components/NavigationSidebar";
import { ScrollArea } from "@/components/ui/scroll-area.jsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu.jsx";
import {useAuthContext} from "../../context/useAuthContext.jsx";
import useAddFriend from "../../hooks/USER/USER_RELATED/useAddFriend.jsx";
import useRemoveFriend from "../../hooks/USER/USER_RELATED/useRemoveFriend.jsx";
import {useSocketContext} from "../../context/useSocketContext.jsx";
import UserDisplay from "../../components/util-components/UserDisplay.jsx";
import FullScreenLoader from "../../components/ui/FullScreenLoader.jsx";
import {useCallContext} from "../../context/useCallContext.jsx";




const Contacts = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState('all');
  const [userList, setUserList] = useState([]);
  const {authUser} = useAuthContext()
  const {onlineUsers} = useSocketContext()

  const isFriend = (userId) => {
      const friend = authUser.user.friends.find((frX) => frX.id === userId)
      return friend ? true : false
  }

  useEffect(() => {
    const getContact = () => {
      let friends = authUser.user.friends
      let users = authUser.user.groups.map((gc) => gc.members).flat()
      console.log(users)
      let uniqueUsers = [...friends,...users]
          .filter((user) => user.id !== authUser.user.id)
          .reduce((acc,user) => {
            let exists = acc.find((c) => c.id === user.id)
              if (!exists){
                acc.push(user)
              }
            return acc
          },[])
      setUserList(uniqueUsers)
    }
    getContact()
  }, [authUser]);



  const filteredUsers = userList.filter(user => {
    const matchesSearch = user.fullname.toLowerCase().startsWith(searchQuery.toLowerCase()) ||
                         user.email.toLowerCase().startsWith(searchQuery.toLowerCase());
    
    if (filter === 'friends') return matchesSearch && isFriend(user.id);
    if (filter === 'online') return matchesSearch && onlineUsers.includes(user.id);
    return matchesSearch;
  });



     const {addFriend} = useAddFriend()

    const handleAddFriend = async (userId) => {
        await addFriend(userId)
    }
    const {removeFriend} = useRemoveFriend()

    const handleRemoveFriend = async (userId) => {
        await removeFriend(userId)
    }




  const [navSidebarOpen, setNavSidebarOpen] = useState(false);

  return (
    
    <div className="h-screen flex  bg-background">
   {authUser && <section className={'h-screen relative'}>
          <div className={`
          ${navSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          transition-transform duration-300 ease-in-out
          xl:relative lg:relative md:fixed sm:fixed fixed  z-50 top-0 left-0 h-full  
        `}>
          <NavigationSidebar />
        </div>
        </section>}
          {authUser && navSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setNavSidebarOpen(false)}
        />
      )}
      {!onlineUsers || onlineUsers.length === 0 && <FullScreenLoader/>}
       {onlineUsers && onlineUsers.length > 0 && <div className="flex-1 flex flex-col">
      <div className="p-6 border-b border-border">
        <div className="flex items-center justify-between mb-4">
           <section className="flex items-center mb-4 ">
          {authUser &&  <Button
          variant="ghost"
          size="icon"
          className="lg:hidden mt-[4px]"
          onClick={() => setNavSidebarOpen(!navSidebarOpen)}
        >
          <Menu className="w-5 h-5" />
        </Button>}
           <h1 className="text-2xl font-bold text-foreground">Contacts</h1>

       </section>
          <Badge variant="secondary" className="text-sm">
            {filteredUsers.length} contacts
          </Badge>
        </div>
        
        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            placeholder="Search contacts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

          {/* Filter Tabs */}
          <div className="flex gap-1 p-1 bg-muted rounded-md">
            <Button 
              variant={filter === 'all' ? 'default' : 'ghost'} 
              size="sm" 
              className="flex-1"
              onClick={() => setFilter('all')}
            >
              All ({userList.length})
            </Button>
            <Button 
              variant={filter === 'friends' ? 'default' : 'ghost'} 
              size="sm" 
              className="flex-1"
              onClick={() => setFilter('friends')}
            >
              Friends ({userList.filter(u => isFriend(u.id)).length})
            </Button>
            <Button 
              variant={filter === 'online' ? 'default' : 'ghost'} 
              size="sm" 
              className="flex-1"
              onClick={() => setFilter('online')}
            >
              Online ({userList.filter(u => onlineUsers.includes(u.id)).length})
            </Button>
          </div>
        </div>

        {/* Contacts List */}
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-2">
            {filteredUsers.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">No contacts found</p>
              </div>
            ) : (
              filteredUsers.map((user) => (
               <UserDisplay user={user} key={user.id}/>
            ))
          )}
        </div>
      </ScrollArea>
      </div>}
    </div>
  );
};
export default Contacts