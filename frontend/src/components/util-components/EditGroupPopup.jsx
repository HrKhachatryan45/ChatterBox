import React, {useEffect, useState} from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {Edit, Upload, Image, Wallpaper, Loader2,Trash2} from "lucide-react";
import useEditGroup from "../../hooks/USER/GROUP/useEditGroup.jsx";
import {AlertMessage} from "../ui/alert-message.jsx";

function EditGroupPopup({group}) {
  const [open, setOpen] = useState(false);
  const [groupName, setGroupName] = useState(group.name ? group.name:"");
  const [groupImage, setGroupImage] = useState(null);
  const [wallpaper, setWallpaper] = useState(null);
  const [groupImagePreview, setGroupImagePreview] = useState(group.image?group.image:"");
  const [wallpaper_gradient,setWallPaperGradient] = useState(group.wallpaper_gradient?group.wallpaper_gradient:"")
  const [wallpaperPreview, setWallpaperPreview] = useState(group.wallpaper?group.wallpaper:"");
  const {editGroup,loading,error,success,setSuccess} = useEditGroup()
    const formData =new FormData()
  const handleGroupImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setGroupImage(file);
      const reader = new FileReader();
      reader.onload = (e) => setGroupImagePreview(e.target?.result);
      reader.readAsDataURL(file);
    }
  };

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

  const handleSaveChanges =async () => {
    if (groupName){
      formData.append('name',groupName)
    }
    if (groupImage){
      if (groupImage == 'remove'){
        formData.append('rem-img',"remove")
      }else {
        formData.append('image', groupImage)
      }
    }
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

      await editGroup(formData,group.id)
  };

  useEffect(() => {
    if (success){
        setSuccess('')
        setOpen(false)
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
      <Dialog open={open} onOpenChange={setOpen} >
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" className="w-full mt-2">
            <Edit className="w-4 h-4 mr-2" />
            EDIT GROUP
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-lg xl:!h-[80%] lg:!h-[80%] md:!h-[80%] sm:!h-[80%] h-[95%] overflow-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">Edit Group</DialogTitle>
          </DialogHeader>
          <div className="space-y-6 ">
            {/* Group Name */}
            <div className="space-y-2">
              <Label htmlFor="groupName" className="text-sm font-medium">Group Name</Label>
              <Input
                  id="groupName"
                  placeholder="Enter group name"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  className="w-full"
              />
            </div>

            {/* Group Image Upload */}
            <div className="space-y-3">
              <Label className="text-sm font-medium">Group Image</Label>
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-full border-2 border-dashed border-border bg-muted flex items-center justify-center overflow-hidden">
                  {groupImagePreview ? (
                      <img src={groupImagePreview} alt="Group" className="w-full h-full object-cover rounded-full" />
                  ) : (
                      <Image className="w-8 h-8 text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1">
                  <input
                      type="file"
                      accept="image/*"
                      onChange={handleGroupImageChange}
                      className="hidden"
                      id="groupImageInput"
                  />
                  <label htmlFor="groupImageInput">
                    <Button variant="outline" size="sm" className="cursor-pointer" asChild>
                    <span>
                      <Upload className="w-4 h-4 mr-2" />
                      Upload Image
                    </span>
                    </Button>
                  </label>
                  <p className="text-xs text-muted-foreground mt-1">Recommended: Square image, max 5MB</p>
                </div>
                <div className={'w-fit h-full flex items-center justify-center'}>
                  <Trash2 className={'w-5 h-5 text-red-500 cursor-pointer'} onClick={() => {
                    setGroupImagePreview("")
                    setGroupImage("remove")
                  }} />
                </div>
              </div>
            </div>

            {/* Wallpaper Upload */}
            <div className="space-y-3">
              <Label className="text-sm font-medium">Group Wallpaper</Label>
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
        </DialogContent>
      </Dialog>
  );
}

export default EditGroupPopup;