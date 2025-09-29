import { Home, MessageSquare, Users, Settings, Phone, Search, Bell, Archive,Menu,X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate, useLocation } from "react-router-dom";
import {useAuthContext} from "../../context/useAuthContext.jsx";
import {Avatar, AvatarFallback, AvatarImage} from "../ui/avatar.jsx";
import {Badge} from "@/components/ui/badge"


const navItems = [
  { icon: Home, label: "Home", path: "/" },
  { icon: MessageSquare, label: "Messages", path: "/chat" },
  { icon: Users, label: "Contacts", path: "/contacts" },
  { icon: Phone, label: "Calls", path: "/calls" },
  { icon: Bell, label: "Notifications", path: "/notifications" },
  { icon: Archive, label: "Archive", path: "/archive" },
  { icon: Search, label: "Search", path: "/search" },
  { icon: Settings, label: "Settings", path: "/settings" }
];

function NavigationSidebar({leftSideBarOpen,setLeftSidebarOpen}) {
  const navigate = useNavigate();
  const location = useLocation();
  const {authUser} = useAuthContext()

  return (
    <div className="!w-16   h-full bg-primary border-r border-primary/20 flex flex-col items-center py-4">
      {location.pathname.includes('/group') || location.pathname.includes('/conversation') || location.pathname === '/chat'  ?
          <section><div className="lg:hidden xl:hidden md:flex sm:flex flex">
           <Button
          variant="ghost"
          size="sm"
          className={'w-10 h-10 p-0 mb-3 text-white/60 hover:text-white  bg-white/10 rounded-xl transition-all duration-200  relative'}
          onClick={() => setLeftSidebarOpen(!leftSideBarOpen)}
        >
          {leftSideBarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </Button>

      </div>
       <img src={'/images/icon-bright.svg'} className={'w-8 h-8  lg:w-10 lg:h-10 mb-6 lg:flex xl:flex md:hidden sm:hidden hidden'}/>
          </section>
           :
       <img src={'/images/icon-bright.svg'} className={'w-8 h-8  lg:w-10 lg:h-10 mb-6 '}/>
        }

      <div className="flex flex-col gap-3 flex-1">
        {navItems.map((item) => (
          <Button
            key={item.label}
            variant="ghost"
            size="sm"
            onClick={() => navigate(item.path)}
            className={`
              w-10 h-10 p-0 rounded-xl relative transition-all duration-200 group relative
              ${location.pathname === item.path 
                ? 'bg-white/20 text-white' 
                : 'text-white/60 hover:text-white hover:bg-white/10'
              }
            `}
          >
            <item.icon className="w-5 h-5 " />
            {item.label.toLowerCase() == 'notifications' && authUser.user?.notifications?.filter((not) => !not.is_read)?.length > 0 && <Badge variant="destructive" className="text-xs absolute -mr-6 -mt-4">{authUser.user.notifications?.filter((not) => !not.is_read)?.length}</Badge>}
            <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-[999]">
              {item.label}
            </div>
          </Button>
        ))}
      </div>

      {/* User Avatar at bottom */}
      <div className="mt-auto">
         <Avatar className="w-8 h-8 cursor-pointer" onClick={() => navigate('/profile/'+authUser.user.id)}>
                <AvatarImage src={authUser.user.profile_pic} />
                <AvatarFallback className="bg-accent text-accent-foreground text-xs">{authUser.user?.fullname?.[0]}</AvatarFallback>
         </Avatar>
      </div>
    </div>
  );
}
export default NavigationSidebar