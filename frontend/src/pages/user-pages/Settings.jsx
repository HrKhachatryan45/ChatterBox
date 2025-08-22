import React, { useState } from "react";
import  NavigationSidebar from "@/components/util-components/NavigationSidebar";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar.jsx";
import { Button } from "@/components/ui/button.jsx";
import { Input } from "@/components/ui/input.jsx";
import { Label } from "@/components/ui/label.jsx";
import { Switch } from "@/components/ui/switch.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.jsx";
import { Separator } from "@/components/ui/separator.tsx";
import { ScrollArea } from "@/components/ui/scroll-area.jsx";
import {
  Bell,
  Lock,
  Palette,
  Globe,
  Shield,
  User,
  Moon,
  Sun,
  Camera,
  HelpCircle,
  LogOut,
  ArrowUpRight
} from "lucide-react";
import FullScreenLoader from "../../components/ui/FullScreenLoader.jsx";
import {useSocketContext} from "../../context/useSocketContext.jsx";
import {useAuthContext} from "../../context/useAuthContext.jsx";

const settingsMenuItems = [
  { id: "profile", label: "Profile", icon: User },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "privacy", label: "Privacy & Security", icon: Shield },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "language", label: "Language & Region", icon: Globe },
  { id: "help", label: "Help & Support", icon: HelpCircle },
];
const formatDateOfBirth = (date) => {
   const monthObj = {
    'January': '01', 'February': '02', 'March': '03', 'April': '04',
    'May': '05', 'June': '06', 'July': '07', 'August': '08',
    'September': '09', 'October': '10', 'November': '11', 'December': '12'
  };
  let month = date.split(" ")[1]
  return `${date.split(" ")[2]}-${monthObj[month]}-${date.split(" ")[0]}`
}

 function Settings() {
  const [activeSection, setActiveSection] = useState("profile");
  const {authUser} = useAuthContext()
  const [userData,setUserData] = useState({
    fullname:authUser.user.fullname,
    email:authUser.user.email,
    mobile:authUser.user.mobile || 'N/A',
    date_of_birth:formatDateOfBirth(authUser.user.date_of_birth),
    profession:authUser.user.profession || 'N/A',
    gender:authUser.user.gender || 'N/A'
  })

   const [photo,setPhoto] = useState(null)
   const [photoPreview,setPhotoPreview] = useState(authUser.user.profile_pic)

   const handleSaveChanges = async (ev) => {
      ev.preventDefault()

     const formData = new FormData()

     if (photo){
       formData.append('profile_pic',photo)
     }
     formData.append('fullname',userData.fullname)
     formData.append('date_of_birth',userData.date_of_birth)
     formData.append('profession',userData.profession)
     formData.append('gender',userData.gender)
     formData.append('mobile',userData.mobile)

   }

     const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhoto(file);
      const reader = new FileReader();
      reader.onload = (e) => setPhotoPreview(e.target?.result);
      reader.readAsDataURL(file);
    }
  };

  const renderContent = () => {
    switch (activeSection) {
      case "profile":
        return (
          <form onSubmit={handleSaveChanges} className="space-y-6">
            <div className="flex items-center gap-4 mb-8">
              <div className="relative">
                <Avatar  className="w-20 h-20">
                  <AvatarImage src={photoPreview} />
                  <AvatarFallback className="text-lg">{authUser.user.fullname[0]}</AvatarFallback>
                </Avatar>
                 <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="hidden"
                    id="photoInput"
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    className="absolute -bottom-1 -right-1 rounded-full w-8 h-8 p-0"
                    onClick={() => document.getElementById('photoInput').click()}
                  >
                    <Camera className="w-4 h-4" />
                  </Button>
              </div>
              <div>
                <h3 className="text-lg font-medium">Profile Photo</h3>
                <p className="text-sm text-muted-foreground">Update your profile picture</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input id="fullName" value={userData.fullname} onChange={(ev) => setUserData((prev) => ({...prev,fullname:ev.target.value}))} />
              </div>
              <div className="space-y-2 relative flex flex-col justify-center">
                <Label htmlFor="email">Email</Label>
                <Input id="email" className={'cursor-not-allowed'} disabled={true} value={userData.email} onChange={(ev) => setUserData((prev) => ({...prev,email:ev.target.value}))} />
                <ArrowUpRight onClick={() => setActiveSection('privacy')} className={'w-4 h-4 cursor-pointer absolute right-2 bottom-4'}/>
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input id="phone"  value={userData.mobile} onChange={(ev) => setUserData((prev) => ({...prev,mobile:ev.target.value}))}/>
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Date Of Birth</Label>
                <Input id="phone" type={'date'}  value={userData.date_of_birth} onChange={(ev) => setUserData((prev) => ({...prev,date_of_birth:ev.target.value}))}/>
              </div>
              <div className="space-y-2">
                <Label htmlFor="bio">Bio</Label>
                <Input id="bio" placeholder="Video Editor" value={userData.profession} onChange={(ev) => setUserData((prev) => ({...prev,profession:ev.target.value}))} />
              </div>
                 <div className="space-y-2">
                <Label htmlFor="bio">Gender</Label>
                <Select
                      defaultValue={userData.gender !== 'N/A' ? userData.gender : undefined}
                    onValueChange={(value) => setUserData((prev) => ({...prev,gender:value}))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={'male'}>Male</SelectItem>
                    <SelectItem value={'female'}>Female</SelectItem>
                  </SelectContent>
                </Select>
              </div>


            </div>



            <Button className="w-full">Save Changes</Button>
          </form>
        );

      case "notifications":
        return (
          <div className="space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Push Notifications</Label>
                  <p className="text-sm text-muted-foreground">Receive notifications for new messages</p>
                </div>
                <Switch defaultChecked />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <Label>Sound Notifications</Label>
                  <p className="text-sm text-muted-foreground">Play sound for new messages</p>
                </div>
                <Switch defaultChecked />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <Label>Desktop Notifications</Label>
                  <p className="text-sm text-muted-foreground">Show notifications on desktop</p>
                </div>
                <Switch />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label>Message Preview</Label>
                  <p className="text-sm text-muted-foreground">Show message content in notifications</p>
                </div>
                <Switch defaultChecked />
              </div>
            </div>
          </div>
        );

      case "privacy":
        return (
          <div className="space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Last Seen</Label>
                  <p className="text-sm text-muted-foreground">Show when you were last online</p>
                </div>
                <Switch defaultChecked />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <Label>Read Receipts</Label>
                  <p className="text-sm text-muted-foreground">Send read receipts</p>
                </div>
                <Switch defaultChecked />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <Label>Profile Photo</Label>
                  <p className="text-sm text-muted-foreground">Who can see your profile photo</p>
                </div>
                <Select defaultValue="everyone">
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="everyone">Everyone</SelectItem>
                    <SelectItem value="contacts">Contacts</SelectItem>
                    <SelectItem value="nobody">Nobody</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label>Two-Factor Authentication</Label>
                  <p className="text-sm text-muted-foreground">Add extra security to your account</p>
                </div>
                <Button variant="outline" size="sm">Setup</Button>
              </div>

              <Separator />

              <div className="space-y-3">
                <Button variant="outline" className="w-full justify-start">
                  Change Password
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  Blocked Users
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  Export Chat History
                </Button>
              </div>
            </div>
          </div>
        );

      case "appearance":
        return (
          <div className="space-y-6">
            <div className="space-y-4">
              <div>
                <Label>Theme</Label>
                <Select defaultValue="system">
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="light">
                      <div className="flex items-center gap-2">
                        <Sun className="w-4 h-4" />
                        Light
                      </div>
                    </SelectItem>
                    <SelectItem value="dark">
                      <div className="flex items-center gap-2">
                        <Moon className="w-4 h-4" />
                        Dark
                      </div>
                    </SelectItem>
                    <SelectItem value="system">System</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label>Font Size</Label>
                <Select defaultValue="medium">
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="small">Small</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="large">Large</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Chat Wallpaper</Label>
                <div className="grid grid-cols-4 gap-2 mt-2">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="aspect-square bg-muted rounded border-2 border-transparent hover:border-primary cursor-pointer" />
                  ))}
                </div>
              </div>
            </div>
          </div>
        );

      case "language":
        return (
          <div className="space-y-6">
            <div className="space-y-4">
              <div>
                <Label>Language</Label>
                <Select defaultValue="en">
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="es">Spanish</SelectItem>
                    <SelectItem value="fr">French</SelectItem>
                    <SelectItem value="de">German</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label>Time Format</Label>
                <Select defaultValue="12">
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="12">12-hour</SelectItem>
                    <SelectItem value="24">24-hour</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Date Format</Label>
                <Select defaultValue="mm/dd/yyyy">
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mm/dd/yyyy">MM/DD/YYYY</SelectItem>
                    <SelectItem value="dd/mm/yyyy">DD/MM/YYYY</SelectItem>
                    <SelectItem value="yyyy-mm-dd">YYYY-MM-DD</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        );

      case "help":
        return (
          <div className="space-y-6">
            <div className="space-y-3">
              <Button variant="outline" className="w-full justify-start">
                Contact Support
              </Button>
              <Button variant="outline" className="w-full justify-start">
                Report a Problem
              </Button>
              <Button variant="outline" className="w-full justify-start">
                Terms & Conditions
              </Button>
              <Button variant="outline" className="w-full justify-start">
                Privacy Policy
              </Button>
              <Button variant="outline" className="w-full justify-start">
                About ChatterBox
              </Button>
              <Separator />
              <Button onClick={() => localStorage.removeItem('user')} variant="destructive" className="w-full">
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </Button>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const {onlineUsers} = useSocketContext()

  return (
    <div className="flex h-screen bg-background">
      <NavigationSidebar />
      {!onlineUsers || onlineUsers.length === 0 &&  <FullScreenLoader/>}

    {onlineUsers && onlineUsers.length > 0 &&  <div className="flex flex-1 overflow-hidden">
        {/* Settings Sidebar */}
        <div className="w-80 lg:w-80 md:w-72 sm:w-64 hidden sm:block bg-card border-r">
          <div className="p-4 lg:p-6 border-b">
            <h1 className="text-lg lg:text-xl font-semibold">Settings</h1>
          </div>
          <ScrollArea className="h-[calc(100vh-81px)]">
            <div className="p-2">
              {settingsMenuItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveSection(item.id)}
                    className={`w-full flex items-center gap-3 px-3 lg:px-4 py-2 lg:py-3 rounded-lg text-left transition-colors text-sm lg:text-base ${
                      activeSection === item.id
                        ? "bg-primary text-primary-foreground"
                        : "hover:bg-muted"
                    }`}
                  >
                    <Icon className="w-4 lg:w-5 h-4 lg:h-5" />
                    <span className="hidden md:block">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </ScrollArea>
        </div>

        {/* Mobile Settings Sidebar */}
        <div className="sm:hidden w-16 bg-card border-r">
          <div className="p-2 border-b">
            <h1 className="text-xs font-semibold text-center">⚙️</h1>
          </div>
          <ScrollArea className="h-[calc(100vh-81px)]">
            <div className="p-1">
              {settingsMenuItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveSection(item.id)}
                    className={`w-full flex items-center justify-center p-2 rounded-lg transition-colors ${
                      activeSection === item.id
                        ? "bg-primary text-primary-foreground"
                        : "hover:bg-muted"
                    }`}
                    title={item.label}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                );
              })}
            </div>
          </ScrollArea>
        </div>

        {/* Settings Content */}
        <div className="flex-1 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="p-4 lg:p-8">
              <h2 className="text-xl lg:text-2xl font-semibold mb-4 lg:mb-6">
                {settingsMenuItems.find(item => item.id === activeSection)?.label}
              </h2>
              <div className="max-w-4xl">
                {renderContent()}
              </div>
            </div>
          </ScrollArea>
        </div>
      </div>}
    </div>
  );
}
export default Settings