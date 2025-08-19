import  NavigationSidebar from "@/components/util-components/NavigationSidebar";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar.jsx";
import { Button } from "@/components/ui/button.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { ScrollArea } from "@/components/ui/scroll-area.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.jsx";
import { 
  ArrowLeft, 
  MessageSquare, 
  Phone, 
  Video, 
  MoreVertical, 
  MapPin, 
  Calendar, 
  Clock,
  Shield,
  Camera,
  FileText,
  Link,
  Music
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

const mockUser = {
  id: '1',
  name: 'Sarah Wilson',
  avatar: '/placeholder.svg',
  status: 'Available for chat',
  lastSeen: 'online',
  phone: '+1 (555) 123-4567',
  email: 'sarah.wilson@example.com',
  location: 'San Francisco, CA',
  joinDate: 'January 2023',
  isOnline: true,
  bio: 'Product Designer at TechCorp. Love creating beautiful and functional designs. Always up for a good coffee chat! ☕',
  sharedMedia: {
    photos: 127,
    videos: 23,
    files: 45,
    links: 89,
    audio: 12
  }
};

function Profile() {
  const navigate = useNavigate();
  const { userId } = useParams();

  return (
    <div className="flex h-screen bg-background">
      <NavigationSidebar />
      
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="border-b border-border p-6 bg-card">
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => navigate(-1)}
              className="p-2"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <h1 className="text-2xl font-semibold text-foreground">Profile</h1>
          </div>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-6">
            {/* Profile Header */}
            <div className="bg-card rounded-lg p-6 mb-6">
              <div className="flex flex-col items-center text-center mb-6">
                <div className="relative mb-4">
                  <Avatar className="w-24 h-24">
                    <AvatarImage src={mockUser.avatar} />
                    <AvatarFallback className="text-2xl">{mockUser.name[0]}</AvatarFallback>
                  </Avatar>
                  {mockUser.isOnline && (
                    <div className="absolute bottom-2 right-2 w-6 h-6 bg-green-500 border-2 border-background rounded-full"></div>
                  )}
                </div>
                
                <h2 className="text-2xl font-bold text-foreground mb-2">{mockUser.name}</h2>
                <p className="text-muted-foreground mb-2">{mockUser.status}</p>
                <Badge variant={mockUser.isOnline ? "default" : "secondary"}>
                  {mockUser.lastSeen}
                </Badge>
              </div>

              {/* Bio */}
              {mockUser.bio && (
                <div className="text-center mb-6">
                  <p className="text-foreground">{mockUser.bio}</p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3 justify-center mb-6">
                <Button className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" />
                  Message
                </Button>
                <Button variant="outline" className="flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  Call
                </Button>
                <Button variant="outline" className="flex items-center gap-2">
                  <Video className="w-4 h-4" />
                  Video
                </Button>
                <Button variant="outline" size="icon">
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Tabs */}
            <Tabs defaultValue="info" className="space-y-6">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="info">Info</TabsTrigger>
                <TabsTrigger value="media">Media</TabsTrigger>
                <TabsTrigger value="settings">Settings</TabsTrigger>
              </TabsList>

              <TabsContent value="info" className="space-y-6">
                {/* Contact Information */}
                <div className="bg-card rounded-lg p-6">
                  <h3 className="text-lg font-medium mb-4">Contact Information</h3>
                  <div className="space-y-4">
                    {mockUser.phone && (
                      <div className="flex items-center gap-3">
                        <Phone className="w-5 h-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">Phone</p>
                          <p className="text-muted-foreground">{mockUser.phone}</p>
                        </div>
                      </div>
                    )}
                    
                    {mockUser.email && (
                      <div className="flex items-center gap-3">
                        <MessageSquare className="w-5 h-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">Email</p>
                          <p className="text-muted-foreground">{mockUser.email}</p>
                        </div>
                      </div>
                    )}
                    
                    {mockUser.location && (
                      <div className="flex items-center gap-3">
                        <MapPin className="w-5 h-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">Location</p>
                          <p className="text-muted-foreground">{mockUser.location}</p>
                        </div>
                      </div>
                    )}
                    
                    <div className="flex items-center gap-3">
                      <Calendar className="w-5 h-5 text-muted-foreground" />
                      <div>
                        <p className="font-medium">Joined</p>
                        <p className="text-muted-foreground">{mockUser.joinDate}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="media" className="space-y-6">
                {/* Shared Media */}
                <div className="bg-card rounded-lg p-6">
                  <h3 className="text-lg font-medium mb-4">Shared Media</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-accent/20">
                      <Camera className="w-8 h-8 text-primary" />
                      <div>
                        <p className="font-medium">{mockUser.sharedMedia.photos}</p>
                        <p className="text-sm text-muted-foreground">Photos</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-accent/20">
                      <Video className="w-8 h-8 text-primary" />
                      <div>
                        <p className="font-medium">{mockUser.sharedMedia.videos}</p>
                        <p className="text-sm text-muted-foreground">Videos</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-accent/20">
                      <FileText className="w-8 h-8 text-primary" />
                      <div>
                        <p className="font-medium">{mockUser.sharedMedia.files}</p>
                        <p className="text-sm text-muted-foreground">Files</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-accent/20">
                      <Link className="w-8 h-8 text-primary" />
                      <div>
                        <p className="font-medium">{mockUser.sharedMedia.links}</p>
                        <p className="text-sm text-muted-foreground">Links</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-accent/20">
                      <Music className="w-8 h-8 text-primary" />
                      <div>
                        <p className="font-medium">{mockUser.sharedMedia.audio}</p>
                        <p className="text-sm text-muted-foreground">Audio</p>
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="settings" className="space-y-6">
                {/* Privacy Settings */}
                <div className="bg-card rounded-lg p-6">
                  <h3 className="text-lg font-medium mb-4">Privacy & Actions</h3>
                  <div className="space-y-3">
                    <Button variant="outline" className="w-full justify-start">
                      <Shield className="w-4 h-4 mr-2" />
                      Block User
                    </Button>
                    <Button variant="outline" className="w-full justify-start">
                      Report User
                    </Button>
                    <Button variant="outline" className="w-full justify-start">
                      Clear Chat History
                    </Button>
                    <Button variant="destructive" className="w-full">
                      Delete Contact
                    </Button>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}
export default Profile