import React, {useEffect, useState} from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {Edit, Upload, Image, Wallpaper, Loader2,Trash2} from "lucide-react";
import {AlertMessage} from "../ui/alert-message.jsx";
import useChangeConvWallpaper from "../../hooks/USER/CONVERSATION/useChangeConvWallpaper.jsx";
import { ScrollArea } from "@/components/ui/scroll-area";

function EditChatPopup({conv}) {
  const [open, setOpen] = useState(false);
  const [wallpaper, setWallpaper] = useState(null);
  const [wallpaper_gradient,setWallPaperGradient] = useState(conv.wallpaper_gradient?conv.wallpaper_gradient:"")
  const [wallpaperPreview, setWallpaperPreview] = useState(conv.wallpaper?conv.wallpaper:"");
    const formData =new FormData()

  const handleWallpaperChange = (e) => {
    const file = e.target.files?.[0];

    if (file) {
      setWallpaper(file);
      setWallPaperGradient(null)
      const reader = new FileReader();
      reader.onload = (e) => setWallpaperPreview(e.target?.result);
      reader.readAsDataURL(file);
    }
  };


  const {changeWallpaper,loading,success,error,setSuccess} = useChangeConvWallpaper()

  const handleSaveChanges =async () => {
    if (wallpaper){
      if (wallpaper == 'remove'){
        formData.append('rem-wall',"remove")
      }else {
        formData.append('wallpaper', wallpaper)
      }
    }
    if (wallpaper_gradient){
      if (wallpaper_gradient == 'remove'){
        formData.append('rem-wall',"remove")
      }else {
        formData.append('wallpaper_gradient', wallpaper_gradient.toString())
      }
    }

      await changeWallpaper(formData,conv.id)
  };

  useEffect(() => {
    if (success){
      // setTimeout(() => {
        setSuccess('')
        setOpen(false)
      // },3000)
    }
  }, [success]);

  const gradients = [
  { id: "linear1", gradient: "bg-gradient-to-r from-pink-500 via-yellow-500 to-purple-500" },
  { id: "linear2", gradient: "bg-gradient-to-r from-blue-500 via-green-500 to-teal-500" },
  { id: "linear3", gradient: "bg-gradient-to-r from-red-500 via-orange-500 to-yellow-500" },
  { id: "linear4", gradient: "bg-gradient-to-r from-purple-600 via-pink-600 to-red-600" },
  { id: "linear5", gradient: "bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-600" },
  { id: "linear6", gradient: "bg-gradient-to-r from-yellow-600 via-orange-600 to-red-600" },
  { id: "linear7", gradient: "bg-gradient-to-r from-teal-400 via-green-400 to-lime-400" },
  { id: "linear8", gradient: "bg-gradient-to-r from-gray-600 via-gray-500 to-gray-400" },
  { id: "linear9", gradient: "bg-gradient-to-r from-blue-800 via-blue-600 to-blue-400" },
  { id: "linear10", gradient: "bg-gradient-to-r from-green-800 via-green-500 to-green-300" },
  { id: "linear11", gradient: "bg-gradient-to-r from-cyan-500 via-teal-500 to-green-500" },
  { id: "linear12", gradient: "bg-gradient-to-r from-yellow-500 via-orange-500 to-red-500" }
];


  return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" className="w-full mt-2">
            <Edit className="w-4 h-4 mr-2" />
            EDIT CHAT
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-lg">
          <ScrollArea style={{width:'100%',height:"95%"}}>
            <DialogHeader>
            <DialogTitle className="text-xl font-semibold">Edit Chat</DialogTitle>
          </DialogHeader>
          <div className="space-y-6 overflow-auto">
            {/* Wallpaper Upload */}
            <div className="space-y-3">
              <Label className="text-sm font-medium">Chat Wallpaper</Label>
              <div className="flex items-center gap-4">
                <div
                    className="w-24 h-16 rounded-lg border-2 border-dashed border-border bg-muted flex items-center justify-center overflow-hidden">
                  {(wallpaperPreview || (wallpaper_gradient !== 'remove' && wallpaper_gradient) ) ? (
                      wallpaperPreview ? <img src={wallpaperPreview} alt="Wallpaper" className="w-full h-full object-cover rounded-lg"/>
                      :<div className={'w-full h-full object-cover rounded-lg ' + wallpaper_gradient }></div>
                  ) : (
                      <Wallpaper className="w-6 h-6 text-muted-foreground"/>
                  )}
                </div>
                <div className="flex-1">
                  <input
                      type="file"
                      accept="image/*"
                      onChange={handleWallpaperChange}
                      className="hidden"
                      id="wallpaperInput"
                  />
                  <label htmlFor="wallpaperInput">
                    <Button variant="outline" size="sm" className="cursor-pointer" asChild>
                    <span>
                      <Upload className="w-4 h-4 mr-2"/>
                      Upload Wallpaper
                    </span>
                    </Button>
                  </label>
                  <p className="text-xs text-muted-foreground mt-1">Recommended: 16:9 aspect ratio, max 10MB</p>
                </div>
                <div className={'w-fit h-full flex items-center justify-center'}>
                  <Trash2 className={'w-5 h-5 text-red-500 cursor-pointer'} onClick={() => {
                    setWallpaperPreview("")
                    setWallpaper("remove")
                    setWallPaperGradient('remove')
                  }}/>
                </div>
              </div>
            </div>

            <div className="space-y-3 space-x-3">
              <Label className="text-sm font-medium">Choose a Linear Background</Label>
              <div className="grid xl:grid-cols-4 lg:grid-cols-4 md:grid-cols-4 sm:grid-cols-3 grid-cols-3 gap-2">
                {gradients.map((gradient) => (
                     <div
                      key={gradient.id}
                      className={` h-16 rounded-lg ${gradient.gradient} cursor-pointer`}
                      onClick={() => {
                        setWallpaperPreview("")
                        setWallpaper(null)
                        setWallPaperGradient(gradient.gradient)
                      }}
                    ></div>
                ))}
              </div>
            </div>

            {(error || success) && (
                <div className="space-y-3 animate-in slide-in-from-top-2 duration-300">
                  {success && <AlertMessage variant="success" message={success}/>}
                  {error && <AlertMessage variant="error" message={error}/>}
                </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col gap-2 pt-4">
              <Button onClick={handleSaveChanges} className="w-full h-11 text-base font-medium">
                {loading?<>
                <Loader2 className={'w-4 h-4 animate-spin text-white'}/>
                  Saving changes...
                </>:'Save Changes'}
              </Button>
              <Button variant="outline" onClick={() => setOpen(false)} className="w-full">
                Cancel
              </Button>
            </div>
          </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
  );
}

export default EditChatPopup;