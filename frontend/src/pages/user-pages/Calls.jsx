import  NavigationSidebar from "@/components/util-components/NavigationSidebar";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar.jsx";
import { Button } from "@/components/ui/button.jsx";
import { Input } from "@/components/ui/input.jsx";
import { ScrollArea } from "@/components/ui/scroll-area.jsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.jsx";
import {Search, Phone, Video, PhoneCall, PhoneIncoming, PhoneMissed, Clock, Loader2, Trash2} from "lucide-react";
import React, {useEffect, useState} from "react";
import {useAuthContext} from "../../context/useAuthContext.jsx";
import FullScreenLoader from "../../components/ui/FullScreenLoader.jsx";
import {useSocketContext} from "../../context/useSocketContext.jsx";
import {useCallContext} from "../../context/useCallContext.jsx";
import {useGroupCallContext} from "../../context/useGroupCallContext.jsx";
import useDeleteCalls from "../../hooks/USER/CALLS/useDeleteCalls.jsx";
import {Checkbox} from "../../components/ui/checkbox.jsx";


function Calls() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const {authUser} = useAuthContext()
  const [activeType,setActiveType] = useState('all')

  const [calls,setCalls] = useState(authUser?.user?.calls || [])

     const [selectedItems,setSelectedItems] = useState([])

      const handleNotToggle = (callId,obj) => {
        setSelectedItems(prev =>
            prev.some(x => x.id === callId)
                ? prev.filter(x => x.id !== callId)
                : [...prev,{id:callId,[obj.specId]:obj.id}]
        );
    };

  useEffect(() => {
    const filterAndGetCalls = async () => {
      let thisCalls = authUser.user.calls
      const filteredCalls = thisCalls.filter(call => {
        const group = authUser?.user?.groups?.find(g => g.id === call?.groupId)
        const conv = authUser?.user?.conversations?.find(c => c.id === call?.conversationId)
        const otherUserConv = conv?.participants?.find((ptc) => ptc.id !== authUser.user.id)
        const matchesQuery =group? group.name.toLowerCase().startsWith(searchQuery.toLowerCase()) :
            otherUserConv.fullname.toLowerCase().startsWith(searchQuery.toLowerCase());
        const matchesTab = activeTab === 'all' ||
        (activeTab === 'missed' && call.status === 'failure') ||
        (activeTab === 'video' && call.type === 'video') ||
        (activeTab === 'voice' && call.type === 'voice');
        let type = ( activeType ===  'group' && group ) ||
            (activeType === 'conv' && conv ) || activeType === 'all'
        return matchesQuery && matchesTab && type;
    });
      setCalls(filteredCalls)
    }
     filterAndGetCalls()
  }, [activeTab,searchQuery,authUser,activeType]);



  const getCallIcon = (call) => {
    if (call.status === 'failure') {
      return <PhoneMissed className="w-4 h-4 text-destructive" />;
    } else if (call.hostId !== authUser.user.id) {
      return <PhoneIncoming className="w-4 h-4 text-green-500" />;
    } else {
      return <PhoneCall className="w-4 h-4 text-muted-foreground" />;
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

  const getCallTypeIcon = (callType) => {
    return callType === 'video' ? <Video className="w-4 h-4" /> : <Phone className="w-4 h-4" />;
  };

    const {deleteAll,loadingNot} = useDeleteCalls()

    const handleDeleteCall = async () => {
        await deleteAll(selectedItems);
        setSelectedItems([])
    }

  const {onlineUsers} = useSocketContext()

    const {triggerOutgoingCall} = useCallContext()
    const {triggerOutgoingGroupCall} = useGroupCallContext()


   const clearSelection = () => {
     setSelectedItems([])
  }


  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <NavigationSidebar />
      {!onlineUsers || onlineUsers.length === 0 &&  <FullScreenLoader/>}

      {onlineUsers && onlineUsers.length > 0 &&  <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="border-b border-border p-6 bg-card">
          <h1 className="text-2xl font-semibold text-foreground mb-4">Calls</h1>
          
          {/* Search */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Search calls..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
           <div className={'w-full flex items-center justify-between'}>
                <div className="flex flex-wrap gap-2 justify-start">
              <Button onClick={() => setActiveType('all')} size="sm" className={`flex items-center gap-2 ${activeType === 'all' ? '' : 'bg-background text-black'}`}>
                <Phone className="w-4 h-4" />
                All Calls
              </Button>
              <Button onClick={() => setActiveType('group')} size="sm" className={`flex items-center gap-2 ${activeType === 'group' ? '' : 'bg-background text-black'}`}>
                <Phone className="w-4 h-4" />
                Group Calls
              </Button>
              <Button onClick={() => setActiveType('conv')} size="sm" variant="outline" className={`flex items-center gap-2 ${activeType === 'conv' ? 'bg-primary text-white' : ''}`}>
                <Video className="w-4 h-4" />
                Conversation Calls
              </Button>
            </div>
                <section className={'items-center justify-start xl:flex lg:flex md:flex sm:hidden hidden '}>
                     {selectedItems.length > 0 && (
                      <div className=" items-center gap-2  flex-wrap">
                       {loadingNot ?<Button variant="outline" size="sm"  className="flex-1 md:flex-none">
                          <Loader2 className="w-4 h-4 mr-1 md:mr-2 animate-spin" />
                          Deleting...
                        </Button> : <Button variant="outline" size="sm" onClick={handleDeleteCall} className="flex-1 md:flex-none mr-2">
                          <Trash2 className="w-4 h-4 mr-1 md:mr-2" />
                          Delete ({selectedItems.length})
                        </Button>}
                        <Button variant="ghost" size="sm"  onClick={clearSelection}>
                          Cancel
                        </Button>
                      </div>
                    )}
                </section>
           </div>
                <section className={'items-center justify-start xl:hidden lg:hidden md:hidden sm:flex flex mt-2 '}>
                     {selectedItems.length > 0 && (
                      <div className=" items-center gap-2  flex-wrap">
                       {loadingNot ?<Button variant="outline" size="sm"  className="flex-1 md:flex-none">
                          <Loader2 className="w-4 h-4 mr-1 md:mr-2 animate-spin" />
                          Deleting...
                        </Button> : <Button variant="outline" size="sm" onClick={handleDeleteCall} className="flex-1 md:flex-none mr-2">
                          <Trash2 className="w-4 h-4 mr-1 md:mr-2" />
                          Delete ({selectedItems.length})
                        </Button>}
                        <Button variant="ghost" size="sm"  onClick={clearSelection}>
                          Cancel
                        </Button>
                      </div>
                    )}
                </section>

        </div>



        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
          <div className="border-b border-border px-6">
            <TabsList className="grid w-full max-w-md grid-cols-4">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="missed">Missed</TabsTrigger>
              <TabsTrigger value="video">Video</TabsTrigger>
              <TabsTrigger value="voice">Voice</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value={activeTab} className="flex-1 m-0">
            <ScrollArea className="h-[calc(100vh-230px)]">
              <div className="p-6">
                {calls.length === 0 ? (
                  <div className="text-center text-muted-foreground py-12">
                    <Phone className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No calls found</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {calls.sort((a,b) => {
                      let aDate = a.created_at
                      let bDate = b.created_at

                      return new Date(bDate) - new Date(aDate)
                    }).map((call) => {
                      const isGroup = call?.groupId
                      const group = authUser?.user?.groups?.find(g => g.id === call?.groupId)
                      const conv = authUser?.user?.conversations?.find(c => c.id === call?.conversationId)
                    const otherUserConv = conv?.participants?.find((ptc) => ptc.id !== authUser.user.id)

                      return (
                           <div
                        key={call?.id}
                        className="flex items-center gap-3 p-3 rounded-lg hover:bg-accent/50 cursor-pointer transition-colors"
                      >
                        <Avatar className="w-12 h-12">
                          <AvatarImage src={isGroup?group?.image:otherUserConv?.profile_pic} />
                          <AvatarFallback>{isGroup?group?.name[0]:otherUserConv?.fullname[0]}</AvatarFallback>
                        </Avatar>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-medium text-foreground truncate">{isGroup?group?.name:otherUserConv?.fullname}</h3>
                            {getCallIcon(call)}
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            {getCallTypeIcon(call.type)}
                            <span>{formatTime(call.created_at)}</span>
                            {call.duration && (
                              <>
                                <span>•</span>
                                <Clock className="w-3 h-3" />
                                <span>{call.duration}</span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex gap-2 items-center justify-center">
                          <Button onClick={() => isGroup?triggerOutgoingGroupCall(group,'voice'):triggerOutgoingCall(otherUserConv,'voice',conv.id)} size="sm" variant="ghost" className="p-2">
                            <Phone className="w-4 h-4" />
                          </Button>
                          <Button onClick={() => isGroup?triggerOutgoingGroupCall(group,'video'):triggerOutgoingCall(otherUserConv,'video',conv.id)} size="sm" variant="ghost" className="p-2">
                            <Video className="w-4 h-4" />
                          </Button>
                        <Checkbox checked={selectedItems.some((x) => x.id == call.id)} onClick={(ev) => ev.stopPropagation()}
                         onCheckedChange={() => {
                            const toggleData = isGroup
                              ? { id: call.groupId, specId: 'groupId' }
                              : {
                                  id: authUser.user.conversations
                                    .find((c) => c.id === call.conversationId)
                                    ?.participants
                                    .find((ptc) => ptc.id !== authUser.user.id)
                                    ?.id,
                                  specId: 'receiverId'
                                };

                            handleNotToggle(call.id, toggleData);
                          }}
                        />

                        </div>
                      </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </div>}
    </div>
  );
}
export default Calls