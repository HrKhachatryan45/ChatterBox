import {Search as SearchIcon, Users, MessageSquare, Phone, Hash, User} from "lucide-react";
import  NavigationSidebar from "@/components/util-components/NavigationSidebar";
import { Input } from "@/components/ui/input.jsx";
import { Button } from "@/components/ui/button.jsx";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar.jsx";
import { ScrollArea } from "@/components/ui/scroll-area.jsx";
import {useEffect, useState} from "react";
import {useAuthContext} from "../../context/useAuthContext.jsx";
import {useNavigate} from "react-router-dom";
import useGetUsersBySearch from "../../hooks/USER/USER_RELATED/useGetUsersBySearch.jsx";
import Skeleton from "react-loading-skeleton";
import {useSocketContext} from "../../context/useSocketContext.jsx";
import FullScreenLoader from "../../components/ui/FullScreenLoader.jsx";

function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}


function Search() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [filteredResults,setFilteredResults] = useState([])
  const {authUser} = useAuthContext()
  const {getUsers} = useGetUsersBySearch()
    const [loadingSearch,setLoadingSearch] = useState(false)


  const getChat = (chat,type) => {
        console.log(chat,7)
      let userC = JSON.parse(localStorage.getItem('user'))

    switch (type){
      case 'conversationId':
        let conv = userC.user.conversations.find(conv => conv.id === chat)
        return conv
      case 'groupId':
        let group = userC.user.groups.find(gc => gc.id === chat)
        return group
    }
  }

  const debouncedSearchQuery = useDebounce(searchQuery, 500);

  useEffect(() => {
    const getResults = async () => {
      setLoadingSearch(true)
      let userC = JSON.parse(localStorage.getItem('user'))

      let friends = userC.user.friends
      let users = userC.user.groups.map((gc) => gc.members).flat()
      let filteredUsers = [...friends,...users]
          .filter((user) => user.id !== userC.user.id)
          .reduce((acc,user) => {
            let exists = acc.find((c) => c.id === user.id)
              if (!exists){
                acc.push(user)
              }
            return acc
          },[])
          .map((g) => ({...g,type:'user'}))
          .filter((user) => user.fullname.toLowerCase().startsWith(debouncedSearchQuery.toLowerCase()))

            let otherUsers = await getUsers(debouncedSearchQuery)
            filteredUsers = [...filteredUsers,...otherUsers].reduce((acc,user) => {
                let exists = acc.find((c) => c.id === user.id)
                if (!exists && authUser.user.id !== user.id){
                    acc.push(user)
                }
                return acc
            },[]);

      let filteredGroups = userC.user.groups?.map((g) => ({...g,type:'group'})).filter((gc) => gc.name.toLowerCase().startsWith(debouncedSearchQuery.toLowerCase()))
      let conv_messages = await Promise.all(
          userC.user.conv_messages.map(async (msg) => {
        const conv = await getChat(msg.conversationId,'conversationId')
              let user = conv.participants.find((us) => us.id !== authUser.user.id)
        if (conv){
            delete user?.id
          return {...msg,...user}
        }

      })
      )
      let group_messages = await Promise.all(
          userC.user.group_messages.map(async (msg) => {
        const gc = await getChat(msg.groupId,'groupId')
        if (gc){
           delete gc?.id
        return {...msg,...gc}
        }
      })
      )
      let filteredMessages = [...conv_messages,...group_messages].filter((mg) => mg.message !== "").map((g) => ({...g,type:'message'})).filter((msg) => msg?.message?.toLowerCase().includes(debouncedSearchQuery.toLowerCase()))

      switch (activeFilter){
        case 'all':
            setLoadingSearch(false)
          setFilteredResults([...filteredGroups,...filteredMessages,...filteredUsers])
          break;
        case 'user':
            setLoadingSearch(false)
          setFilteredResults(filteredUsers)
          break
        case 'message':
            setLoadingSearch(false)
          setFilteredResults(filteredMessages)
          break
        case 'group':
            setLoadingSearch(false)
          setFilteredResults(filteredGroups)
          break
        default:
            setLoadingSearch(false)
          setFilteredResults([])
      }

    }
    if (debouncedSearchQuery.length >= 2){
        getResults()
    }
  }, [authUser,debouncedSearchQuery,activeFilter]);


    console.log(filteredResults,84)

  const getUrlRedirect = (chat) => {
      switch (chat.type){
        case 'user':
           navigate('/profile/'+chat.id)
          break
        case 'group':
           navigate('/group/'+chat.id)
        break
        case 'message':
          if (chat.groupId) {
             navigate('/group/'+chat.groupId)
             sessionStorage.setItem('currentMsg',JSON.stringify({id:chat.id}))
          }else {
             navigate('/conversation/' + chat.conversationId)
             sessionStorage.setItem('currentMsg',JSON.stringify({id:chat.id}))
          }
          break
          default:
              navigate('/profile/'+chat.id)
          break
      }
  }


  const getResultIcon = (type) => {
    switch (type) {
      case 'user': return <User className="w-4 h-4" />;
      case 'message': return <MessageSquare className="w-4 h-4" />;
      case 'group': return <Users className="w-4 h-4" />;
      default: return <SearchIcon className="w-4 h-4" />;
    }
  };

  const formatTime = (timestamp) => {
        const now = new Date();
        const date = new Date(timestamp);
        const isToday = now.toDateString() === date.toDateString();
        const yesterday = new Date();
        yesterday.setDate(now.getDate() - 1);
        const isYesterday = date.toDateString() === yesterday.toDateString();
        const isSameYear = now.getFullYear() === date.getFullYear();

        if (isToday) {
            return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        } else if (isYesterday) {
            return `Yesterday, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
        } else if ((now - date) / (1000 * 60 * 60 * 24) < 7) {
            return `${date.toLocaleDateString([], { weekday: 'short' })}, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
        } else if (isSameYear) {
            return `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
        } else {
            return `${date.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' })}`;
        }
    };

  const navigate  = useNavigate()
const {onlineUsers} = useSocketContext()

  return (
    <div className="flex h-screen bg-background">
      <NavigationSidebar />
      {!onlineUsers || onlineUsers.length === 0 &&  <FullScreenLoader/>}

    {onlineUsers && onlineUsers.length > 0 &&    <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="border-b border-border p-6 bg-card">
          <h1 className="text-2xl font-semibold text-foreground mb-4">Search</h1>

          {/* Search Input */}
          <div className="relative mb-4">
            <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Search messages, people, and groups..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Filter Tabs */}
          <div className="flex gap-2">
            {[
              { key: 'all', label: 'All' },
              { key: 'user', label: 'People' },
              { key: 'message', label: 'Messages' },
              { key: 'group', label: 'Groups' }
            ].map((filter) => (
              <Button
                key={filter.key}
                variant={activeFilter === filter.key ? "default" : "outline"}
                size="sm"
                onClick={() => setActiveFilter(filter.key)}
              >
                {filter.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Results */}
        <ScrollArea className="flex-1">
          <div className="p-6">
            {searchQuery.length  < 2 ? (
              <div className="text-center text-muted-foreground py-12">
                <SearchIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Start typing to search for messages, people, and groups at least 2 chars</p>
              </div>
            ) : filteredResults.length === 0 ? (
              <div className="text-center text-muted-foreground py-12">
                <SearchIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No results found for "{searchQuery}"</p>
              </div>
            ) : (
              <div className="space-y-2">
                {loadingSearch? <Skeleton count={3} style={{width:'100%',height:'100px'}}/> : filteredResults.map((result) => {
                  const isGroup = result.admin;
                  return (
                       <div
                           onClick={() => getUrlRedirect(result)}
                    key={result.id}
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-accent/50 cursor-pointer transition-colors"
                  >
                    <div className="relative">
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={isGroup?result.image:result.profile_pic} />
                        <AvatarFallback className="bg-accent text-accent-foreground text-xs">{isGroup ? (result?.name ? result.name[0] : '') : (result?.fullname ? result.fullname[0] : '')}</AvatarFallback>
                      </Avatar>
                      <div className="absolute -bottom-1 -right-1 bg-background rounded-full p-1">
                        {getResultIcon(result.type)}
                      </div>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h3 className="font-medium text-foreground truncate">{!isGroup?result.fullname:result.name}</h3>
                        {result.created_at && (
                          <span className="text-xs text-muted-foreground">{formatTime(result.created_at)}</span>
                        )}
                      </div>
                      {result.message && <p className="text-sm text-muted-foreground truncate">{result.message}</p>}
                    </div>
                  </div>
                  )
                })}
              </div>
            )}
          </div>
        </ScrollArea>
      </div>}
    </div>
  );
}
export default Search
