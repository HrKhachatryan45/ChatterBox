import  NavigationSidebar from "@/components/util-components/NavigationSidebar";
import { Button } from "@/components/ui/button.jsx";
import { Input } from "@/components/ui/input.jsx";
import { ScrollArea } from "@/components/ui/scroll-area.jsx";
import {Search, Archive as ArchiveIcon, RotateCcw, Trash2, Loader2,Menu} from "lucide-react";
import {useEffect, useState} from "react";
import {useAuthContext} from "../../context/useAuthContext.jsx";
import GroupAndChatDisplay from "../../components/util-components/GroupAndChatDisplay.jsx";
import useRestoreConversationsAndGroups from "../../hooks/USER/GROUP/useRestoreConversationsAndGroups.jsx";
import useDeleteConversationsAndGroups from "../../hooks/USER/GROUP/useDeleteConversationsAndGroups.jsx";
import FullScreenLoader from "../../components/ui/FullScreenLoader.jsx";
import {useSocketContext} from "../../context/useSocketContext.jsx";

function Archive() {
  const [searchQuery, setSearchQuery] = useState('');
  const [archivedChats,setArchivedChats] = useState([])
  const {authUser} = useAuthContext()
  const [selectedItems,setSelectedItems] = useState([])

      const handleChatToggle = (id,type) => {
        setSelectedItems(prev =>
            prev.find(chat => chat.id === id)
                ? prev.filter(chat => chat.id !== id)
                : [...prev,{id,type}]
        );
    };


  useEffect(() => {
    const getChats = () => {
      const user = JSON.parse(localStorage.getItem('user'))
      let archivedConvs = user?.user?.conversations?.filter((c) => c?.is_archived?.includes(authUser.user.id.toString()))
       const filteredChats = archivedConvs?.filter(chat => {
         let userX = chat?.participants?.find(ptc => ptc?.id?.toString() !== authUser.user.id.toString())
         return userX.fullname.toLowerCase().startsWith(searchQuery.toLowerCase())
       }) || []
      let archivedGroups = user?.user?.groups?.filter((c) => c?.is_archived?.includes(authUser.user.id.toString()))

       const filteredGroups = archivedGroups?.filter(gc => {
         return gc.name.toLowerCase().startsWith(searchQuery.toLowerCase())
       })
      setArchivedChats([...filteredChats,...filteredGroups])
    }
    getChats()
  }, [authUser,searchQuery]);

  const clearSelection = () => {
    setSelectedItems([])
  }
  const selectAll = () => {
    let items = archivedChats.map((a) => ({id:a.id,type:a.hasOwnProperty('members') ?'group':'conversation'}))
    setSelectedItems(items)
  }
  const {restoreAll,loadingRestore} = useRestoreConversationsAndGroups()
  const handleRestoreAll = async () => {
    await restoreAll(selectedItems)
    setSelectedItems([])
  }
  const  {deleteAll,loadingDelete} = useDeleteConversationsAndGroups()
    const handleDeleteAll = async () => {
    await deleteAll(selectedItems)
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
      {onlineUsers && onlineUsers.length > 0 &&  <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="border-b border-border p-6 bg-card">
          <div className="flex items-center gap-3 mb-4">
            {authUser &&  <Button
                      variant="ghost"
                      size="icon"
                      className="lg:hidden mt-[4px]"
                      onClick={() => setNavSidebarOpen(!navSidebarOpen)}
                    >
                      <Menu className="w-5 h-5" />
                    </Button>}
            <ArchiveIcon className="w-6 h-6 text-primary" />
            <h1 className="text-2xl font-semibold text-foreground">Archived Chats</h1>
          </div>


          {/* Search */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Search archived chats..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>


          <div className={'w-full h-fit flex flex-col md:flex-row md:items-center md:justify-between gap-4'}>
            <div className="flex items-center gap-2 flex-wrap">
              <Button variant="outline" size="sm" onClick={selectAll}>
                Select All
              </Button>
              <Button variant="outline" size="sm" onClick={clearSelection}>
                Clear Selection
              </Button>
            </div>
            {selectedItems.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                {loadingRestore ? <Button variant="outline" size="sm">
                  <Loader2 className="w-4 h-4 mr-1 md:mr-2 animate-spin" />
                  <span className="hidden ">Unarchiving Chats...</span>
                </Button>: <Button variant="outline" size="sm" onClick={handleRestoreAll} className="flex-1 md:flex-none">
                  <RotateCcw className="w-4 h-4 mr-1 md:mr-2" />
                  <span className="hidden sm:inline">Unarchive</span>
                  <span className="sm:hidden">Restore</span> ({selectedItems.length})
                </Button>}
                {loadingDelete ?<Button variant="outline" size="sm"  className="flex-1 md:flex-none">
                  <Loader2 className="w-4 h-4 mr-1 md:mr-2 animate-spin" />
                  Deleting Chats...
                </Button> : <Button variant="outline" size="sm" onClick={handleDeleteAll} className="flex-1 md:flex-none">
                  <Trash2 className="w-4 h-4 mr-1 md:mr-2" />
                  Delete
                </Button>}
                <Button variant="ghost" size="sm" onClick={clearSelection}>
                  Cancel
                </Button>
              </div>
            )}
          </div>

          {/* Info */}
          <p className="text-sm text-muted-foreground mt-4">
            {archivedChats.length} archived chat{archivedChats.length !== 1 ? 's' : ''}
          </p>
        </div>

        {/* Archived Chats List */}
        <ScrollArea className="flex-1">
          <div className="p-6">
            {archivedChats.length === 0 ? (
              <div className="text-center text-muted-foreground py-12">
                <ArchiveIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No archived chats found</p>
                {searchQuery && (
                  <p className="text-sm mt-2">Try adjusting your search terms</p>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {archivedChats.map((chat) => (
                  <GroupAndChatDisplay key={chat.id} handleChatToggle={handleChatToggle} selectedItems={selectedItems} group={chat.admin ? chat : null} conversation={!chat.admin ? chat:null}/>
                ))}
              </div>
            )}
          </div>
        </ScrollArea>
      </div>}
    </div>
  );
}
export default Archive