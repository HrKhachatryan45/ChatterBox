import  NavigationSidebar from "@/components/util-components/NavigationSidebar";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { ScrollArea } from "@/components/ui/scroll-area.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { Search, Phone, Video, PhoneCall, PhoneIncoming, PhoneMissed, Clock } from "lucide-react";
import { useState } from "react";


const mockCalls = [
  {
    id: '1',
    name: 'Sarah Wilson',
    avatar: '/placeholder.svg',
    type: 'incoming',
    callType: 'video',
    timestamp: '2 minutes ago',
    duration: '15:32'
  },
  {
    id: '2',
    name: 'John Doe',
    avatar: '/placeholder.svg',
    type: 'outgoing',
    callType: 'voice',
    timestamp: '1 hour ago',
    duration: '8:45'
  },
  {
    id: '3',
    name: 'Emma Davis',
    avatar: '/placeholder.svg',
    type: 'missed',
    callType: 'voice',
    timestamp: '3 hours ago'
  },
  {
    id: '4',
    name: 'Mike Johnson',
    avatar: '/placeholder.svg',
    type: 'outgoing',
    callType: 'video',
    timestamp: 'Yesterday',
    duration: '22:15'
  },
  {
    id: '5',
    name: 'Design Team',
    type: 'incoming',
    callType: 'video',
    timestamp: 'Yesterday',
    duration: '1:08:30'
  }
];

function Calls() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  const filteredCalls = mockCalls.filter(call => {
    const matchesQuery = call.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTab = activeTab === 'all' || 
                      (activeTab === 'missed' && call.type === 'missed') ||
                      (activeTab === 'video' && call.callType === 'video') ||
                      (activeTab === 'voice' && call.callType === 'voice');
    return matchesQuery && matchesTab;
  });

  const getCallIcon = (call) => {
    if (call.type === 'missed') {
      return <PhoneMissed className="w-4 h-4 text-destructive" />;
    } else if (call.type === 'incoming') {
      return <PhoneIncoming className="w-4 h-4 text-green-500" />;
    } else {
      return <PhoneCall className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getCallTypeIcon = (callType) => {
    return callType === 'video' ? <Video className="w-4 h-4" /> : <Phone className="w-4 h-4" />;
  };

  return (
    <div className="flex h-screen bg-background">
      <NavigationSidebar />
      
      <div className="flex-1 flex flex-col">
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

          {/* Quick Actions */}
          <div className="flex gap-2">
            <Button size="sm" className="flex items-center gap-2">
              <Phone className="w-4 h-4" />
              New Call
            </Button>
            <Button size="sm" variant="outline" className="flex items-center gap-2">
              <Video className="w-4 h-4" />
              Video Call
            </Button>
          </div>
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
            <ScrollArea className="h-full">
              <div className="p-6">
                {filteredCalls.length === 0 ? (
                  <div className="text-center text-muted-foreground py-12">
                    <Phone className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No calls found</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredCalls.map((call) => (
                      <div
                        key={call.id}
                        className="flex items-center gap-3 p-3 rounded-lg hover:bg-accent/50 cursor-pointer transition-colors"
                      >
                        <Avatar className="w-12 h-12">
                          <AvatarImage src={call.avatar} />
                          <AvatarFallback>{call.name[0]}</AvatarFallback>
                        </Avatar>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-medium text-foreground truncate">{call.name}</h3>
                            {getCallIcon(call)}
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            {getCallTypeIcon(call.callType)}
                            <span>{call.timestamp}</span>
                            {call.duration && (
                              <>
                                <span>•</span>
                                <Clock className="w-3 h-3" />
                                <span>{call.duration}</span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <Button size="sm" variant="ghost" className="p-2">
                            <Phone className="w-4 h-4" />
                          </Button>
                          <Button size="sm" variant="ghost" className="p-2">
                            <Video className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
export default Calls