import {Search as SearchIcon, Users, MessageSquare, Phone, Hash, User,Menu} from "lucide-react";
import  NavigationSidebar from "@/components/util-components/NavigationSidebar";
import { Input } from "@/components/ui/input.jsx";
import { Button } from "@/components/ui/button.jsx";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar.jsx";
import { ScrollArea } from "@/components/ui/scroll-area.jsx";
import {useEffect, useState} from "react";
import {useAuthContext} from "../../context/useAuthContext.jsx";
import {useNavigate} from "react-router-dom";
import useGetUsersBySearch from "../../hooks/USER/USER_RELATED/useGetUsersBySearch.jsx";
import {Skeleton} from "@/components/ui/skeleton";
import {useSocketContext} from "../../context/useSocketContext.jsx";
import FullScreenLoader from "../../components/ui/FullScreenLoader.jsx";
import { useCallback } from "react";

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
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday = date.toDateString() === yesterday.toDateString();
    const isSameYear = now.getFullYear() === date.getFullYear();

     const timeOptions =  (authUser.user.settings?.timeFormat === '12' ?? true )  ?  { hour: '2-digit', minute: '2-digit' }: { hour: '2-digit', minute: '2-digit', hour12: false } ;
    
    if (isToday) return date.toLocaleTimeString([],timeOptions);
    if (isYesterday) return `Yesterday, ${date.toLocaleTimeString([],timeOptions)}`;
    if ((now - date) / (1000 * 60 * 60 * 24) < 7) {
      return `${date.toLocaleDateString([], { weekday: 'short' })}, ${date.toLocaleTimeString([],timeOptions)}`;
    }
    if (isSameYear) {
      return `${formatDate(date,true)},${date.toLocaleTimeString([], timeOptions)}`;
    }
    return `${formatDate(date,false)}, ${date.toLocaleTimeString([], timeOptions)}`;
  };


  const formatDate = (dateString,short) => {
  const date = new Date(dateString);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  console.log(date,86);
  
  switch (authUser.user.settings?.dateFormat.toUpperCase()) {
    case "YYYY-MM-DD":
      return `${year}-${month}-${day}`;
    case "DD/MM/YYYY":
      return `${day}/${month}/${year}`;
    case "MM/DD/YYYY":
      return `${month}/${day}/${year}`;
    case 'DAY-MONTH-YEAR':
      console.log(date,86);
      
       return short ?  date.toLocaleDateString("en-US", {
        day: "2-digit",
        month: "long", // full month name (January, February…)
      }):  date.toLocaleDateString("en-US", {
        day: "2-digit",
        month: "long", // full month name (January, February…)
        year: "numeric",
      });
  }
};


  const navigate  = useNavigate()
const {onlineUsers} = useSocketContext()

  const everyone_ids = useCallback(() => {
    if (!authUser?.user) return [];
  
    return [
      ...(authUser.user.friends || []),
      ...(authUser.user.conversations
        ?.map(c =>
          c.participants?.filter(ptc => ptc?.id !== authUser.user.id)
        )
        .flat() || []),
      ...(authUser.user.groups
        ?.map(g =>
          g.members?.filter(mem => mem?.id !== authUser.user.id)
        )
        .flat() || []),
    ]
      .map(u => u.id)                      // extract ids
      .filter(Boolean)                     // remove null/undefined
      .filter((v, i, arr) => arr.indexOf(v) === i); // deduplicate
  }, [authUser?.user]);
  

    const getShowingStatus = (user) => {
      const contacts = everyone_ids()
      if(!user?.settings?.profilePhotoVisibility){
        return true
      }
      switch(user?.settings?.profilePhotoVisibility){
          case 'everyone':
              return true
          case 'contacts':
            return contacts.includes(user.id) 
          case 'nobody':
            return false
      } 
     }
    const [navSidebarOpen, setNavSidebarOpen] = useState(false);
  


  return (
    <div className="flex h-screen bg-background">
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
      {!onlineUsers || onlineUsers.length === 0 &&  <FullScreenLoader/>}

    {onlineUsers && onlineUsers.length > 0 &&    <div className="flex-1 flex flex-col">
        <div className="border-b border-border xl:p-6 lg:p-6 md:p-6 sm:p-4 p-4 bg-card">

        <section className="flex items-center mb-4">
          {/* Header */}
        {authUser &&  <Button
          variant="ghost"
          size="icon"
          className="lg:hidden mt-[4px]"
          onClick={() => setNavSidebarOpen(!navSidebarOpen)}
        >
          <Menu className="w-5 h-5" />
        </Button>}
          <h1 className="text-2xl m-0 font-semibold text-foreground ">Search</h1>

        </section>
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
                {loadingSearch? <>
                <Skeleton style={{width:'100%',height:'100px'}} className=""/>
                <Skeleton style={{width:'100%',height:'100px'}} className=""/>
                <Skeleton style={{width:'100%',height:'100px'}} className=""/>
                </> : filteredResults.map((result) => {
                  const isGroup = result.admin;
                  return (
                       <div
                           onClick={() => getUrlRedirect(result)}
                    key={result.id}
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-accent/50 cursor-pointer transition-colors"
                  >
                    <div className="relative">
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={isGroup?result.image:getShowingStatus(result)?result.profile_pic:null} />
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
