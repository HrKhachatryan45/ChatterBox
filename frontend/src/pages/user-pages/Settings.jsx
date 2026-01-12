import React, { useState,useEffect, useReducer, useCallback } from "react";
import  NavigationSidebar from "@/components/util-components/NavigationSidebar";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar.jsx";
import { Button } from "@/components/ui/button.jsx";
import useUpdateUserInfo from '../../hooks/USER/USER_RELATED/useUpdateUserInfo.jsx'
import useChangePassword from "@/hooks/AUTH/useChangePassword.jsx";
import { Input } from "@/components/ui/input.jsx";
import { Label } from "@/components/ui/label.jsx";
import {Check, Settings as SettingsIcon,Loader2,Trash2,Menu} from "lucide-react"
import { Switch } from "@/components/ui/switch.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.jsx";
import { Separator } from "@/components/ui/separator.tsx";
import useGetQrCode from "../../hooks/AUTH/useGetQRCode.jsx";
import {AlertMessage} from "@/components/ui/alert-message.jsx";
import useVerify2FAOtp from "../../hooks/AUTH/useVerifyOtp.jsx";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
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
import useUpdateSettings from "../../hooks/USER/USER_RELATED/useUpdateSettings.jsx";
import { QRCodeCanvas } from "qrcode.react";
import useDisable2Fa from "../../hooks/AUTH/useDisable2Fa.jsx";
import BlockedUsers from "../../components/util-components/BlockedUsers.jsx";
import GroupAndChatDisplay from "../../components/util-components/GroupAndChatDisplay.jsx";
import useExportChat from "../../hooks/AUTH/useExportChat.jsx";
import useSaveSubscription from "../../hooks/USER/USER_RELATED/useSaveSubscription.jsx";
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
  const [openCPass, setOpenCPass] = useState(false)
  const [activeSection, setActiveSection] = useState("profile");
  const {authUser,setAuthUser} = useAuthContext()
  const [settings, setSettings] = useState(Object.values(authUser.user.settings).length !== 0 || !authUser.user.settings ? authUser.user.settings :   {
    pushNotifications: true,
    soundNotifications: true,
    desktopNotifications: false,
    messagePreview: true,
    lastSeen: true,
    readReceipts: true,
    profilePhotoVisibility: "everyone",
    theme: "light",
    fontSize: "medium",
    language: "en",
    timeFormat: "12",
    dateFormat: "day-month-year"
  });

const everyone_ids = useCallback(() => {
  if (!authUser?.user) return [];

  return [
    ...(authUser.user.friends || []),
    ...(authUser.user.conversations
      ?.map(c =>
        c.participants?.filter(ptc => ptc?.id !== authUser.user.id)
      )
      .flat() || []),
    ...(authUser.user.groups
      ?.map(g =>
        g.members?.filter(mem => mem?.id !== authUser.user.id)
      )
      .flat() || []),
  ]
    .map(u => u.id)                      // extract ids
    .filter(Boolean)                     // remove null/undefined
    .filter((v, i, arr) => arr.indexOf(v) === i); // deduplicate
}, [authUser?.user]);


  const [userData,setUserData] = useState({
    fullname:authUser.user.fullname,
    email:authUser.user.email,
    mobile:authUser.user.mobile || 'N/A',
    date_of_birth:authUser.user.date_of_birth && authUser.user.date_of_birth !== '' ? formatDateOfBirth(authUser.user.date_of_birth) : 'N/A',
    profession:authUser.user.profession || 'N/A',
    gender:authUser.user.gender || 'N/A'
  })

   const [photo,setPhoto] = useState(null)
   const [photoPreview,setPhotoPreview] = useState(authUser.user.profile_pic === 'avatar' || authUser.user.profile_pic === 'delete' ? '/images/placeholder.svg' : authUser.user.profile_pic)

   const {updateUserInfo,loadingInfo} = useUpdateUserInfo()

   const {updateSettings,loadingSettings} = useUpdateSettings()


   const handleSaveChanges = async (ev) => {
      ev.preventDefault()
   

     const formData = new FormData()
     if (photo){
       formData.append('profile_pic',photo)
     }
     if (userData.profile_pic === 'delete'){
      formData.append('profile_pic','delete')
     }
      everyone_ids().forEach(id => formData.append("everyone_ids", id))
     formData.append('fullname',userData.fullname)
     formData.append('date_of_birth',userData.date_of_birth)
     formData.append('profession',userData.profession)
     formData.append('gender',userData.gender)
     formData.append('mobile',userData.mobile)

     await updateUserInfo(formData)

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

    const updateSettingValue = async (key, value) => {
 
      const newSettings = { ...settings, [key]: value };
      setSettings(newSettings);
      await updateSettings({settings:newSettings,everyone_ids:everyone_ids()});
    };

    useEffect(() => {
      console.log('Settings changed:', settings);
    },[settings])




     const [open2FA, setOpen2FA] = useState(false)
  const [qrStep, setQrStep] = useState(1) 
  const [changeStep, setChangeStep] = useState(1) 
  const {getQRCode} = useGetQrCode()
  const [qrCode,setQrCode] = useState('')
  const {disable2Fa,loading:loadingDisable} = useDisable2Fa()
  const {verify2FAOtp, loading: loadingVerify,error:errorAuth,success:successAuth,setError:setErrorAuth,setSuccess:setSuccessAuth} = useVerify2FAOtp()
  const handleSetup2FA = async () => {
  setOpen2FA(true)
  setQrStep(1)

  // Read the saved URI and secret from user
  const savedUri = authUser?.user?.qr_code_uri
  const savedSecret = authUser?.user?.otp_secret

  if (!savedUri || !savedSecret) {
    // Fetch new QR + secret from backend
    const { uri: newUri, secret: newSecret } = await getQRCode()
    setQrCode(newUri)
    setSecret(newSecret)
  } else {
    // Use existing saved QR + secret
    setQrCode(savedUri)
    setSecret(savedSecret)
  }
}

const handleDisable2FA = async () => {
  await disable2Fa()
}


  const handleVerifyOtp = async () => {
    await verify2FAOtp(code.join(""))
  }

  const [allChats,setAllChats] = useState([])

  useEffect(() => {
    const getChats = () => {
      const user = JSON.parse(localStorage.getItem('user'))
      let convs = user?.user?.conversations
      let groups = user?.user?.groups

      setAllChats([...convs,...groups])
    }
    getChats()
  }, [authUser]);


  
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  

      useEffect(() => {
      if (errorAuth) {
        setTimeout(() => {
          setErrorAuth(null);
        }, 3000);

      }
      if (successAuth) {
        setTimeout(() => {
          setSuccessAuth(false);
          setOpen2FA(false)
          setCode(["", "", "", "", "", ""]);
        }, 3000);
      }
    },[errorAuth,successAuth])

  const handleOtpChange = (index, value) => {
    if (value.length <= 1) {
      const newCode = [...code];
      newCode[index] = value;
      setCode(newCode);
  
      // If typed something, go forward
      if (value && index < code.length - 1) {
        const nextInput = document.getElementById(`otp-${index + 1}`);
        nextInput?.focus();
      }
    }
  };
  
  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace" && !code[index]) {
      if (index > 0) {
        const prevInput = document.getElementById(`otp-${index - 1}`);
        prevInput?.focus();
  
        // Clear previous value too
        const newCode = [...code];
        newCode[index - 1] = "";
        setCode(newCode);
      }
    }
  };
  
  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").trim();
    if (!pasted) return;
  
    const digits = pasted.split("").slice(0, code.length); // take only up to code length
    const newCode = [...code];
    digits.forEach((digit, i) => {
      newCode[i] = digit;
      const input = document.getElementById(`otp-${i}`);
      if (input) input.value = digit;
    });
  
    setCode(newCode);
  
    // focus last filled input
    const nextIndex = digits.length < code.length ? digits.length : code.length - 1;
    const nextInput = document.getElementById(`otp-${nextIndex}`);
    nextInput?.focus();
  };


  const [oldPassword,setOldPassword] = useState("")
  const [newPassword,setNewPassword] = useState("")
  const [confirmPassword,setConfirmPassword] = useState("")
  const [googleOtp,setGoogleOtp] = useState("")

  const {changePassword,error:pwdError,success:pwdSuccess,loading:pwdLoading,setError:setPwdError,setSuccess:setPwdSuccess} = useChangePassword()

    

      useEffect(() => {
      if (pwdError) {
        setTimeout(() => {
          setPwdError(null);
        }, 3000);

      }
      if (pwdSuccess) {
        setTimeout(() => {
          setPwdSuccess(false);
          setOpenCPass(false)
          setConfirmPassword("")  
          setNewPassword("")
          setOldPassword("")
          setGoogleOtp("")
          setCode(["", "", "", "", "", ""]);
        }, 3000);
      }
    },[pwdError,pwdSuccess])


  const handleChangePassword = async () => {
    await changePassword(oldPassword,newPassword,confirmPassword,code.join(""))
  } 

  const [openChatExport, setOpenChatExport] = useState(false)


  const {exportChat,error,loading,success,setError,setSuccess} = useExportChat()

const exportHistory = async (config) => {
  await exportChat(config)
};

function urlBase64ToUint8Array(base64String) {
  // Add padding if needed
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  
  // Convert URL-safe base64 to standard base64
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  // Decode base64 to binary string
  const rawData = atob(base64);
  
  // Convert binary string to Uint8Array
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  
  return outputArray;
}

const {saveSubscription} = useSaveSubscription()

// NEW: Function to re-register with fresh VAPID keys
async function reRegisterForPush() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    console.error("Push notifications not supported");
    return;
  }

  try {
    const reg = await navigator.serviceWorker.ready;

    // Step 1: Get existing subscription
    const existingSubscription = await reg.pushManager.getSubscription();
    
    // Step 2: Unsubscribe if exists (don't call saveSubscription yet)
    if (existingSubscription) {
      console.log("Unsubscribing old subscription...");
      await existingSubscription.unsubscribe();
    }

    // Step 3: Check permission
    let permission = Notification.permission;
    if (permission === "default") {
      permission = await Notification.requestPermission();
    }
    
    if (permission !== "granted") {
      console.log("Permission denied");
      return;
    }

    // Step 4: Create new subscription with current VAPID key
    const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;
    const newSubscription = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
    });

    // Step 5: Save the new subscription to backend
    await saveSubscription(newSubscription, 'add');

    console.log("✅ User re-subscribed successfully:", newSubscription);
    return newSubscription;
  } catch (error) {
    console.error("Failed to re-register for push:", error);
    throw error;
  }
}

// UPDATED: Initial registration
async function registerForPush() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    console.error("Push notifications not supported");
    return;
  }

  try {
    const reg = await navigator.serviceWorker.ready;

    // Check if already subscribed
    const existingSubscription = await reg.pushManager.getSubscription();
    if (existingSubscription) {
      console.log("Already subscribed, updating subscription...");
      // Re-register to ensure we have fresh credentials
      return await reRegisterForPush();
    }

    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      console.log("Permission denied");
      return;
    }

    const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY; 
    const subscription = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
    });

    await saveSubscription(subscription, 'add');

    console.log("User subscribed:", subscription);
    return subscription;
  } catch (error) {
    console.error("Failed to register for push:", error);
    throw error;
  }
}

// UPDATED: Unregister function
async function unRegisterForPush() {
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (reg) {
      const subscription = await reg.pushManager.getSubscription();
      if (subscription) {
        await subscription.unsubscribe();
        console.log("User unsubscribed from push notifications");
      }
    }
    await saveSubscription({}, 'remove');
    console.log("User unsubscribed successfully");
  } catch (error) {
    console.error("Failed to unregister from push:", error);
    throw error;
  }
}

// UTILITY: Check subscription status
async function checkPushSubscription() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    return { supported: false, subscribed: false };
  }

  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) {
      return { supported: true, subscribed: false };
    }

    const subscription = await reg.pushManager.getSubscription();
    return {
      supported: true,
      subscribed: !!subscription,
      subscription: subscription,
    };
  } catch (error) {
    console.error("Error checking subscription:", error);
    return { supported: true, subscribed: false, error };
  }
}




  

  const renderContent = () => {
    switch (activeSection) {
      case "profile":
        return (
          <div className="space-y-6">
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
              <div>
                  <Button variant='ghost' onClick={() =>{
                     setUserData((prev) => ({...prev,profile_pic:'delete'}))
                     setPhotoPreview('/images/placeholder.svg')
                  }}>
                      <Trash2 className={'w-5 h-5 text-destructive'}/>
                  </Button>
              </div>
            </div>

            <form onSubmit={handleSaveChanges} className="grid grid-cols-2 gap-6">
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
                <Input id="bio" placeholder="Video Editor" value={userData.profession } onChange={(ev) => setUserData((prev) => ({...prev,profession:ev.target.value}))} />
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


            </form>



           {!loadingInfo ?  <Button onClick={handleSaveChanges} className="w-full">Save Changes</Button> :
                <Button className="w-full"><Loader2 className={'mr-1 w- h- animate-spin'}/> Saving Changes...</Button>}
          </div>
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
                <Switch   
                  checked={settings['pushNotifications']}
                  onCheckedChange={(val) => updateSettingValue('pushNotifications', val)} 
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <Label>Sound Notifications</Label>
                  <p className="text-sm text-muted-foreground">Play sound for new messages</p>
                </div>
                <Switch   
                  checked={settings['soundNotifications']}
                  onCheckedChange={(val) => updateSettingValue('soundNotifications', val)} 
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <Label>Desktop Notifications</Label>
                  <p className="text-sm text-muted-foreground">Show notifications on desktop</p>
                </div>
                <Switch   
                  checked={settings['desktopNotifications']}
                  onCheckedChange={(val) => {
                    if (val) {
                        registerForPush()
                    }else{
                       unRegisterForPush()
                    }
                    updateSettingValue('desktopNotifications', val)
                  }} 
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label>Message Preview</Label>
                  <p className="text-sm text-muted-foreground">Show message content in notifications</p>
                </div>
                <Switch   
                  checked={settings['messagePreview']}
                  onCheckedChange={(val) => updateSettingValue('messagePreview', val)} 
                />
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
                <Switch   
                  checked={settings['lastSeen']}
                  onCheckedChange={(val) => updateSettingValue('lastSeen', val)} 
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <Label>Read Receipts</Label>
                  <p className="text-sm text-muted-foreground">Send read receipts</p>
                </div>
                <Switch   
                  checked={settings['readReceipts']}
                  onCheckedChange={(val) => updateSettingValue('readReceipts', val)} 
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <Label>Profile Photo</Label>
                  <p className="text-sm text-muted-foreground">Who can see your profile photo</p>
                </div>
                <Select
                  value={settings.profilePhotoVisibility}
                  onValueChange={(val) => updateSettingValue("profilePhotoVisibility", val)}
                >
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
                {authUser?.user?.is_2fa_enabled ? (
                  <Button variant="outline" size="sm" onClick={handleDisable2FA}>
                    {loadingDisable ? <Loader2 className={'w-4 h-4 mr-2 animate-spin'}/> : 'Disable'}
                  </Button>
                ):(
                  <Button variant="outline" size="sm" onClick={handleSetup2FA}>Setup</Button>
                )}
              </div>

              <Separator />

              <div className="space-y-3">
                <Button onClick={() => setOpenCPass(true)} variant="outline" className="w-full justify-start">
                  Change Password
                </Button>

                <BlockedUsers/>
                <Button variant="outline" onClick={() => setOpenChatExport(true)} className="w-full justify-start">
                  Export Chat History
                </Button>
              </div>
            </div>
          </div>
        );

      case "appearance":
        return (
          <div className="space-y-6">
            <div>
              <Label>Theme</Label>
              <Select
                value={settings.theme}
                onValueChange={(val) => updateSettingValue("theme", val)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="light"><Sun className="w-4 h-4 inline mr-2 -mt-1" /> Light</SelectItem>
                  <SelectItem value="dark"><Moon className="w-4 h-4 inline mr-2 -mt-1" /> Dark</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Font Size</Label>
              <Select
                value={settings.fontSize}
                onValueChange={(val) => updateSettingValue("fontSize", val)}
              >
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
          </div>
        );

      case "language":
          return (
            <div className="space-y-6">
              <div>
                <Label>Language</Label>
                <Select
                  value={settings.language}
                  onValueChange={(val) => updateSettingValue("language", val)}
                >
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
                <Select
                  value={settings.timeFormat}
                  onValueChange={(val) => updateSettingValue("timeFormat", val)}
                >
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
                <Select   
                  value={settings.dateFormat}
                  onValueChange={(val) => updateSettingValue("dateFormat", val)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mm/dd/yyyy">MM/DD/YYYY</SelectItem>
                    <SelectItem value="dd/mm/yyyy">DD/MM/YYYY</SelectItem>
                    <SelectItem value="yyyy-mm-dd">YYYY-MM-DD</SelectItem>
                    <SelectItem value="day-month-year">Day Month Year</SelectItem>
                  </SelectContent>
                </Select>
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
              <Button onClick={() => {
                setAuthUser(null)
                localStorage.removeItem('user')
              }} variant="destructive" className="w-full">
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

    {onlineUsers && onlineUsers.length > 0 &&  <div className="flex flex-1 overflow-hidden">
        {/* Settings Sidebar */}
        <div className="w-80 lg:w-80 md:w-72 sm:w-64 hidden sm:block bg-card border-r">
          <div className="p-4 lg:p-6 border-b flex items-center justify-start ">
                   {authUser &&  <Button
          variant="ghost"
          size="icon"
          className="lg:hidden mt-[4px]"
          onClick={() => setNavSidebarOpen(!navSidebarOpen)}
        >
          <Menu className="w-5 h-5" />
        </Button>}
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
          <div className="p-2 border-b flex items-center justify-center">
            <h1 className="text-xs font-semibold text-center">
                {authUser &&  <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                onClick={() => setNavSidebarOpen(!navSidebarOpen)}
              >
                <Menu className="w-5 h-5" />
              </Button>}
            </h1>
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
         <Dialog open={open2FA} onOpenChange={setOpen2FA}>
      <DialogContent className="max-w-md w-full rounded-2xl p-6 sm:p-8">
        <DialogHeader>
          <DialogTitle className="text-xl sm:text-2xl font-bold text-center">
            Two-Factor Authentication
          </DialogTitle>
        </DialogHeader>

        {/* Step 1: Show QR Code */}
        {qrStep === 1 && (
          <div className="space-y-6 text-center">
            <p className="text-muted-foreground">
              Scan this QR code with <span className="font-medium">Google Authenticator</span>
            </p>

            
              <div className="mx-auto w-48 h-48 p-3 bg-white rounded-xl shadow-md border flex items-center justify-center">
                <QRCodeCanvas value={authUser?.user?.qr_code_uri} size={160} />
              </div>
            

            <div className="bg-muted text-xs p-2 rounded-lg break-all font-mono">
              Secret: {authUser?.user?.otp_secret}
            </div>

            <DialogFooter className="justify-center">
              <Button size="lg" onClick={() => setQrStep(2)} className="w-full sm:w-auto">
                Next
              </Button>
            </DialogFooter>
          </div>
        )}

        {/* Step 2: Enter OTP */}
        {qrStep === 2 && (
          <div className="space-y-6 text-center">
            <p className="text-muted-foreground">
              Enter the <span className="font-medium">6-digit code</span> from your Authenticator app
            </p>

            <div className="flex gap-2 justify-between">
              {code?.map((digit, index) => (
                <input
                  key={index}
                  id={`otp-${index}`}
                  type="text"
                  value={digit}
                  onPaste={index === 0 ? handleOtpPaste : undefined} 
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(index, e)}
                  className="w-[50px] h-[50px] bg-background border border-foreground rounded-md text-center text-foreground font-bold"
                  maxLength={1}
                />
              ))}
            </div>

                {errorAuth && (
                  <AlertMessage
                    className="mb-3 "
                    variant="error"
                    size="lg"
                    message={errorAuth}
                  />
                )}

                {successAuth && (
                  <AlertMessage
                    className="mb-3"
                    variant="success"
                    size="lg"
                    message={'2FA setup successful!'}
                  />
                )}

               

             

            <DialogFooter className="flex justify-between gap-3">
              <Button
                variant="secondary"
                onClick={() => setQrStep(1)}
                className="w-full sm:w-auto"
              >
                Back
              </Button>
              <Button
                onClick={handleVerifyOtp}
                disabled={loadingVerify}
                className="w-full sm:w-auto"
              >
                {loadingVerify ? (
                  <Loader2 className="animate-spin mr-2 h-4 w-4" />
                ) : (
                  "Verify"
                )}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>

      <Dialog open={openCPass} onOpenChange={setOpenCPass}>
      <DialogContent className="max-w-md w-full rounded-2xl p-6 sm:p-8">
        <DialogHeader>
          <DialogTitle className="text-xl sm:text-2xl font-bold text-center">
            Change Password
          </DialogTitle>
        </DialogHeader>

        {/* Step 1: Show QR Code */}
        {changeStep === 1 && (
          <div className="space-y-6 text-center">
             <div className="space-y-4 max-w-xl">
                {authUser?.user?.login_type !== 'SOCIAL_AUTH' &&  <div>
                  <label className="text-foreground text-sm font-bold block mb-1 text-left">Old password</label>
                  <input 
              tabIndex={-1}  
                   type="password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} className="w-full h-[44px] bg-foreground/[0.03] border border-foreground rounded-md px-3 text-foreground" />
                </div>}
                <div>
                  <label className="text-foreground text-sm font-bold block mb-1 text-left">New password</label>
                  <input 
              tabIndex={-1}  
                   type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full h-[44px] bg-foreground/[0.03] border border-foreground rounded-md px-3 text-foreground" />
                </div>
                <div>
                  <label className="text-foreground text-sm font-bold block mb-1 text-left">Confirm new password</label>
                  <input 
              tabIndex={-1}  
                   type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full h-[44px] bg-foreground/[0.03] border border-foreground rounded-md px-3 text-foreground" />
                </div>
              </div>
            <DialogFooter className="justify-center">
              <Button size="lg" onClick={() => setChangeStep(2)} disabled={(authUser?.user?.login_type !== 'SOCIAL_AUTH' && !oldPassword) || !newPassword || !confirmPassword} className="w-full sm:w-auto">
                Next
              </Button>
            </DialogFooter>
          </div>
        )}

        {/* Step 2: Enter OTP */}
        {changeStep === 2 && (
          <div className="space-y-6 text-center">
            <p className="text-muted-foreground">
              Enter the <span className="font-medium">6-digit code</span> from your Authenticator app
            </p>

            <div className="flex gap-2 justify-between">
              {code?.map((digit, index) => (
                <input
                  key={index}
                  id={`otp-${index}`}
                  type="text"
                  value={digit}
                  onPaste={index === 0 ? handleOtpPaste : undefined} 
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(index, e)}
                  className="w-[50px] h-[50px] bg-background border border-foreground rounded-md text-center text-foreground font-bold"
                  maxLength={1}
                />
              ))}
            </div>

                {pwdError && (
                  <AlertMessage
                    className="mb-3 "
                    variant="error"
                    size="lg"
                    message={pwdError}
                  />
                )}

                {pwdSuccess && (
                  <AlertMessage
                    className="mb-3 "
                    variant="success"
                    size="lg"
                    message={'Password changed successfully!'}
                  />
                )}

               

             

            <DialogFooter className="flex justify-between gap-3">
              <Button
                variant="secondary"
                onClick={() => setChangeStep(1)}
                className="w-full sm:w-auto"
              >
                Back
              </Button>
              <Button
                onClick={handleChangePassword}
                disabled={pwdLoading}
                className="w-full sm:w-auto"
              >
                {pwdLoading ? (
                  <Loader2 className="animate-spin mr-2 h-4 w-4" />
                ) : (
                  "Change"
                )}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>

        <Dialog open={openChatExport} onOpenChange={setOpenChatExport}>
            
            <DialogContent className="max-w-[90%] h-[90%] flex flex-col">
            <DialogHeader className="h-[5%] flex-shrink-0">
              <DialogTitle>Chats and Groups</DialogTitle>
            </DialogHeader>

            <ScrollArea className="flex-1">
              <div className="p-0 xl:p-4 lg:p-4 md:p-4 sm:p-4 space-y-2">
                {allChats?.map((chat) => (
                  <GroupAndChatDisplay
                    key={chat.id}
                    exportChat={exportHistory}
                    selectedItems={[]}
                    isFromSettings={true}
                    handleChatToggle={() => {}}
                    group={chat.admin ? chat : null}
                    conversation={!chat.admin ? chat : null}
                  />
                ))}
              </div>
            </ScrollArea>
          </DialogContent>

        </Dialog>

    </div>
  );
}
export default Settings