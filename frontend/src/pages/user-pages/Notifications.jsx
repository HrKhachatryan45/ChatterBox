import {Bell, MessageSquare, UserPlus, Loader2, Trash2, UserMinus, Shield,Menu} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar.jsx";
import { Button } from "@/components/ui/button.jsx";
import { ScrollArea } from "@/components/ui/scroll-area.jsx";
import  NavigationSidebar from "@/components/util-components/NavigationSidebar";
import React, {useEffect, useState} from "react";
import {useAuthContext} from "../../context/useAuthContext.jsx";
import {AvatarImage} from "../../components/ui/avatar.jsx";
import {Checkbox} from "../../components/ui/checkbox.jsx";
import useDeleteNotifications from "../../hooks/USER/NOTIFICATION/useDeleteNotifications.jsx";
import useMarkNotificationsRead from "../../hooks/USER/NOTIFICATION/useMarkNotificationsRead.jsx";
import FullScreenLoader from "../../components/ui/FullScreenLoader.jsx";
import {useSocketContext} from "../../context/useSocketContext.jsx";

 function Notifications() {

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


const getNotificationIcon = (type,n) => {
  switch (type) {
    case 'message':
      return <MessageSquare className="w-4 h-4 text-blue-500" />;
    case 'user':
      return n.message.includes('added') || n.message.includes('unblocked')?<UserPlus className="w-4 h-4 text-green-500" />:<UserMinus className="w-4 h-4 text-destructive" />;
    case 'system':
      return <Shield className="w-4 h-4 text-purple-500" />;
    default:
      return <Bell className="w-4 h-4 text-muted-foreground" />;
  }
};

   const {authUser} = useAuthContext()
  const [notifications,setNotifications] =useState([])
   useEffect(() => {
     const getNotifications = () => {
       let nots =authUser.user?.notifications.reduce((acc,notD) => {
      if(!notD.is_read){
          acc.notRead.push(notD)
      }else {
        acc.other.push(notD)
      }
        return acc

    },{notRead:[],other:[]})

   let merged = nots.notRead;

let sorted = merged.sort(
  (a, b) => new Date(b.created_at) - new Date(a.created_at) // newest first
);

let sortedOther = nots.other.sort((
  (a, b) => new Date(b.created_at) - new Date(a.created_at) // newest first

))

setNotifications([...sorted,...sortedOther]);

     }
     getNotifications()
   }, [authUser]);

     const [selectedItems,setSelectedItems] = useState([])

      const handleNotToggle = (notId) => {
        setSelectedItems(prev =>
            prev.find(id => id === notId)
                ? prev.filter(id => id !== notId)
                : [...prev,notId]
        );
    };

       const clearSelection = () => {
         setSelectedItems([])
      }

      const {deleteAll,loadingNot} = useDeleteNotifications()
      const handleDeleteAll = async () => {
           await deleteAll(selectedItems)
          setSelectedItems([])
      }
      const {markAll,loadingRead} = useMarkNotificationsRead()
      const handleMarkAll = async () => {
           await markAll(selectedItems)
          setSelectedItems([])
      }
      const handleMarkAllRead = async () => {
           setIsIndividual(false)
           const allOnes = notifications.map((n) => n.id)
           await markAll(allOnes)
          setSelectedItems([])
      }
      const [isIndividual,setIsIndividual] = useState(false)
      const handleMarkRead = async (not) => {
            setIsIndividual(true)
           if (!not.is_read){
               await markAll([not.id])
           }
      }

      const {onlineUsers} = useSocketContext()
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

    {onlineUsers && onlineUsers.length > 0 &&   <div className="flex-1 h-screen flex flex-col">
        <div className="py-6  max-w-full mx-auto w-full h-full">
        <div className="flex items-center justify-between mb-6 px-6">
          <div className="flex items-center gap-3">
            {authUser &&  <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                onClick={() => setNavSidebarOpen(!navSidebarOpen)}
              >
                <Menu className="w-5 h-5" />
              </Button>}
            <Bell className="w-6 h-6 text-primary" />
            <h1 className="xl:text-2xl lg:text-2xl  md:text-2xl sm:text-xl text-md font-bold text-foreground">Notifications</h1>
          </div>
           <section className={'w-fit flex items-center justify-center'}>
             {selectedItems.length > 0 && (
              <div className=" items-center gap-2 xl:flex lg:flex md:flex sm:hidden hidden flex-wrap">
                {loadingRead ? <Button variant="outline" size="sm">
                  <Loader2 className="w-4 h-4 mr-1 md:mr-2 animate-spin" />
                  <span className="hidden ">Marking As Read...</span>
                </Button>: <Button variant="outline" size="sm" onClick={handleMarkAll} className="flex-1 md:flex-none">
                  <span className="hidden sm:inline">Mark As Read</span>
                  <span className="sm:hidden">Mark As Read</span> ({selectedItems.length})
                </Button>}
                {loadingNot ?<Button variant="outline" size="sm"  className="flex-1 md:flex-none">
                  <Loader2 className="w-4 h-4 mr-1 md:mr-2 animate-spin" />
                  Deleting...
                </Button> : <Button variant="outline" size="sm" onClick={handleDeleteAll} className="flex-1 md:flex-none">
                  <Trash2 className="w-4 h-4 mr-1 md:mr-2" />
                  Delete ({selectedItems.length})
                </Button>}
                <Button variant="ghost" size="sm" onClick={clearSelection}>
                  Cancel
                </Button>
              </div>
            )}
              
              {selectedItems.length === 0 && (!isIndividual &&  loadingRead ?<Button variant="outline" className="">   <Loader2 className="w-4 h-4 mr-1 md:mr-2 animate-spin" />
              <span className="hidden ">Marking As Read...</span></Button>:<Button onClick={handleMarkAllRead} variant="outline" size="sm" className="">
            Mark all  read
          </Button> )}
           </section>
        </div>
        {selectedItems.length > 0 && (
          <div className="w-full px-2 items-center gap-2 xl:hidden lg:hidden md:hidden sm:flex flex flex-wrap">
            {loadingRead ? <Button variant="outline" size="sm">
              <Loader2 className="w-4 h-4 mr-1 md:mr-2 animate-spin" />
              <span className="hidden ">Marking As Read...</span>
            </Button>: <Button variant="outline" size="sm" onClick={handleMarkAll} className="flex-1 md:flex-none">
              <span className="hidden sm:inline">Mark As Read</span>
              <span className="sm:hidden">Mark As Read</span> ({selectedItems.length})
            </Button>}
            {loadingNot ?<Button variant="outline" size="sm"  className="flex-1 md:flex-none">
              <Loader2 className="w-4 h-4 mr-1 md:mr-2 animate-spin" />
              Deleting...
            </Button> : <Button variant="outline" size="sm" onClick={handleDeleteAll} className="flex-1 md:flex-none">
              <Trash2 className="w-4 h-4 mr-1 md:mr-2" />
              Delete ({selectedItems.length})
            </Button>}
            <Button variant="ghost" size="sm" onClick={clearSelection}>
              Cancel
            </Button>
          </div>
        )}

     {notifications.length === 0 ? (
              <div className="text-center text-muted-foreground py-12">
                <Bell className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No notifications yet</p>
                
              </div>
            ):   <ScrollArea className="h-[calc(100vh-120px)] py-3 xl:px-6 lg:px-6 md:px-4 sm:px-3 px-2">
          <div className="space-y-2">
            {notifications.map((notification) => (
              <div
                onClick={() => handleMarkRead(notification)}
                key={notification.id}
                className={`p-4 rounded-lg border transition-colors cursor-pointer hover:bg-muted/50 ${
                  !notification.is_read ? 'bg-primary/5 border-primary/20' : 'bg-card border-border'
                }`}
              >
                <div className="flex items-start xl:gap-3 lg:gap-3 md:gap-3 sm:gap-2 gap-2">
                  <div className="mt-1">
                    {getNotificationIcon(notification.type,notification)}
                  </div>
                  
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={notification?.sender?.profile_pic}></AvatarImage>
                    <AvatarFallback className="text-sm">
                      {notification?.sender?.fullname.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between ">
                      <div className="flex-1">
                        <p className="text-sm text-foreground">
                          <span className="font-medium">{notification?.sender?.fullname}</span>{" "}
                        </p>
                          <span className="text-muted-foreground  break-all text-[14px] ">{notification?.message}</span>

                        <p className="text-xs text-muted-foreground mt-1">
                          {formatTime(notification?.created_at)}
                        </p>
                      </div>
                      
                     <div className={'flex flex-col items-center justify-center'}>
                        {!notification.is_read && (
                        <div className="w-2 h-2 bg-primary rounded-full flex-shrink-0 mb-2"></div>
                      )}
                       <Checkbox checked={selectedItems.includes(notification.id)} onClick={(ev) => ev.stopPropagation()} onCheckedChange={() => handleNotToggle(notification.id)} />
                     </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>}
        </div>
      </div>}
    </div>
  );
}
export default Notifications