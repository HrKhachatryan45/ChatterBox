import {Link, useNavigate} from "react-router-dom";
import { Button } from "@/components/ui/button";
import { MessageCircle, Users, Shield, User, Menu } from "lucide-react";
import { useState } from "react";
import {useAuthContext} from "../../context/useAuthContext.jsx";
import NavigationSidebar from "../../components/util-components/NavigationSidebar.jsx";

function Welcome() {
  const { authUser } = useAuthContext()
  const [navSidebarOpen, setNavSidebarOpen] = useState(true);

  const navigate = useNavigate()

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-primary/20 via-background to-secondary/20">
      {/* Navigation Sidebar */}
      {authUser && <section className={'h-screen relative'}>
        <div className={`
        ${navSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        transition-transform duration-300 ease-in-out
        fixed  z-50 top-0 left-0 h-full  
      `}>
        <NavigationSidebar />
      </div>
     </section>}

      {/* Overlay for mobile when sidebar is open */}
      {authUser && navSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setNavSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 min-h-screen overflow-auto">
        {/* Header */}
        <header className="p-4 lg:p-6">
          <div className="flex items-center justify-between max-w-7xl mx-auto">
            <div className="flex items-center gap-2">
              {/* Mobile menu button */}
              {authUser &&  <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                onClick={() => setNavSidebarOpen(!navSidebarOpen)}
              >
                <Menu className="w-5 h-5" />
              </Button>}
              <div className="w-8 h-8 lg:w-10 lg:h-10 bg-primary rounded-xl flex items-center justify-center">
                <MessageCircle className="w-4 h-4 lg:w-6 lg:h-6 text-primary-foreground" />
              </div>
              <h1 className="text-lg lg:text-xl font-bold">ChatterBox</h1>
            </div>
            <div className="flex items-center gap-2 lg:gap-4">
              {!authUser && (
                <>
                  <Link to="/login">
                    <Button variant="ghost" size="sm" className="hidden sm:inline-flex">Sign In</Button>
                    {authUser && <Button onClick={() =>  navigate('/profile/' + authUser.user.id)} variant="ghost" size="icon" className="sm:hidden">
                      <User className="w-4 h-4" />
                    </Button>}
                  </Link>
                  <Link to="/signup">
                    <Button size="sm" className="text-xs lg:text-sm">Get Started</Button>
                  </Link>
                </>
              )}
              {authUser && (
                <Link to={'/profile/' + authUser.user.id}>
                  <Button className="flex items-center gap-2 text-xs lg:text-sm">
                    <span className="hidden sm:inline">{authUser.user.fullname}</span>
                    <User className="w-3 h-3 lg:w-4 lg:h-4" />
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <main className="max-w-7xl mx-auto px-4 lg:px-6 py-10 lg:py-20">
          <div className="text-center mb-12 lg:mb-20">
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-7xl font-bold mb-4 lg:mb-6 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              Connect & Chat
              <br />
              Like Never Before
            </h1>
            <p className="text-base lg:text-xl text-muted-foreground mb-6 lg:mb-8 max-w-2xl mx-auto px-4">
              Experience seamless communication with our modern chat platform.
              Share messages, media, and memories with friends and family.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 lg:gap-4">
              {!authUser && (
                <>
                  <Link to="/signup" className="w-full sm:w-auto">
                    <Button size="lg" className="px-6 lg:px-8 w-full sm:w-auto">
                      Start Chatting
                    </Button>
                  </Link>
                  <Link to="/login" className="w-full sm:w-auto">
                    <Button variant="outline" size="lg" className="px-6 lg:px-8 w-full sm:w-auto">
                      Sign In
                    </Button>
                  </Link>
                </>
              )}
              {authUser && (
                <Link to="/chat" className="w-full sm:w-auto">
                  <Button variant="outline" size="lg" className="px-6 lg:px-8 w-full sm:w-auto">
                    Go To Chat
                  </Button>
                </Link>
              )}
            </div>
          </div>

          {/* Features Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 mb-12 lg:mb-20">
            <div className="bg-card/50 backdrop-blur-sm rounded-2xl p-6 lg:p-8 text-center border">
              <div className="w-12 h-12 lg:w-16 lg:h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4 lg:mb-6">
                <MessageCircle className="w-6 h-6 lg:w-8 lg:h-8 text-primary" />
              </div>
              <h3 className="text-lg lg:text-xl font-semibold mb-3 lg:mb-4">Real-time Messaging</h3>
              <p className="text-sm lg:text-base text-muted-foreground">
                Send and receive messages instantly with our lightning-fast messaging system.
              </p>
            </div>

            <div className="bg-card/50 backdrop-blur-sm rounded-2xl p-6 lg:p-8 text-center border">
              <div className="w-12 h-12 lg:w-16 lg:h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4 lg:mb-6">
                <Users className="w-6 h-6 lg:w-8 lg:h-8 text-primary" />
              </div>
              <h3 className="text-lg lg:text-xl font-semibold mb-3 lg:mb-4">Group Chats</h3>
              <p className="text-sm lg:text-base text-muted-foreground">
                Create groups and chat with multiple friends at once. Perfect for teams and families.
              </p>
            </div>

            <div className="bg-card/50 backdrop-blur-sm rounded-2xl p-6 lg:p-8 text-center border sm:col-span-2 lg:col-span-1">
              <div className="w-12 h-12 lg:w-16 lg:h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4 lg:mb-6">
                <Shield className="w-6 h-6 lg:w-8 lg:h-8 text-primary" />
              </div>
              <h3 className="text-lg lg:text-xl font-semibold mb-3 lg:mb-4">Secure & Private</h3>
              <p className="text-sm lg:text-base text-muted-foreground">
                Your conversations are protected with end-to-end encryption and advanced security.
              </p>
            </div>
          </div>

          {/* Chat Preview */}
          <div className="bg-card/30 backdrop-blur-sm rounded-3xl p-4 lg:p-8 border max-w-4xl mx-auto">
            <div className="bg-card rounded-2xl overflow-hidden shadow-lg">
              <div className="bg-primary/5 p-3 lg:p-4 border-b">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 lg:w-10 lg:h-10 bg-primary rounded-full flex items-center justify-center">
                    <Users className="w-4 h-4 lg:w-5 lg:h-5 text-primary-foreground" />
                  </div>
                  <div>
                    <h4 className="text-sm lg:text-base font-medium">Team Chat</h4>
                    <p className="text-xs lg:text-sm text-muted-foreground">5 members online</p>
                  </div>
                </div>
              </div>
              <div className="p-4 lg:p-6 space-y-3 lg:space-y-4">
                <div className="flex gap-2 lg:gap-3">
                  <div className="w-6 h-6 lg:w-8 lg:h-8 bg-secondary rounded-full flex-shrink-0" />
                  <div className="bg-muted rounded-2xl rounded-tl-md px-3 lg:px-4 py-2 max-w-xs">
                    <p className="text-xs lg:text-sm">Hey everyone! How's the project going?</p>
                  </div>
                </div>
                <div className="flex gap-2 lg:gap-3 justify-end">
                  <div className="bg-primary rounded-2xl rounded-tr-md px-3 lg:px-4 py-2 max-w-xs">
                    <p className="text-xs lg:text-sm text-primary-foreground">Making great progress! 🚀</p>
                  </div>
                  <div className="w-6 h-6 lg:w-8 lg:h-8 bg-primary rounded-full flex-shrink-0" />
                </div>
                <div className="flex gap-2 lg:gap-3">
                  <div className="w-6 h-6 lg:w-8 lg:h-8 bg-accent rounded-full flex-shrink-0" />
                  <div className="bg-muted rounded-2xl rounded-tl-md px-3 lg:px-4 py-2 max-w-xs">
                    <p className="text-xs lg:text-sm">Awesome! Let's schedule a call later.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="bg-card/30 backdrop-blur-sm border-t mt-12 lg:mt-20">
          <div className="max-w-7xl mx-auto px-4 lg:px-6 py-6 lg:py-8">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 lg:w-8 lg:h-8 bg-primary rounded-lg flex items-center justify-center">
                  <MessageCircle className="w-3 h-3 lg:w-4 lg:h-4 text-primary-foreground" />
                </div>
                <span className="text-sm lg:text-base font-semibold">ChatterBox</span>
              </div>
              <p className="text-xs lg:text-sm text-muted-foreground text-center sm:text-right">
                © 2024 ChatterBox. All rights reserved.
              </p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default Welcome;