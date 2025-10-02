from django.db import models
import uuid
import os
from cloudinary_storage.storage import MediaCloudinaryStorage
from django.db.models import ManyToManyField
from datetime import date


class User(models.Model):
    id = models.UUIDField(primary_key=True,default=uuid.uuid4,editable=False)
    fullname = models.CharField(max_length=50,null=False)
    email = models.CharField(max_length=50, null=True)
    password = models.CharField(max_length=100,null=True)
    profession = models.CharField(max_length=50,null=True,default='')
    mobile = models.CharField(max_length=30,null=True,default='')
    gender = models.CharField(max_length=11,null=True,default='')
    date_of_birth = models.DateField(null=True,default=date(2000, 1, 1))
    profile_pic = models.ImageField(max_length=150,null=True,upload_to='profilePics/',storage=MediaCloudinaryStorage(),default=os.getenv('USER_DEFAULT_IMAGE'))
    created_at = models.DateTimeField(auto_now_add=True)
    is_verified = models.BooleanField(default=False,null=True)
    blocked_users = models.ManyToManyField('self',symmetrical=False,blank=True,related_name='blocked_by_users')
    last_login = models.DateTimeField(blank=True, null=True)
    friends = models.ManyToManyField('self',symmetrical=False,blank=True,related_name='friends_by')
    settings = models.JSONField(default=dict, blank=True)
    otp_secret = models.CharField(max_length=100, null=True, blank=True)
    qr_code_uri = models.CharField(max_length=500, null=True, blank=True)
    devices = models.JSONField(default=list)
    is_2fa_enabled = models.BooleanField(default=False)
    cloudinary_id = models.CharField(max_length=255, null=True, blank=True)

    def get_email_field_name(self):
        return 'email'

class Conversation(models.Model):
    id = models.UUIDField(primary_key=True,default=uuid.uuid4,editable=False)
    participants = models.ManyToManyField(User,blank=True,related_name='participants')
    created_at = models.DateTimeField(auto_now_add=True)
    wallpaper = models.FileField(upload_to='conv_wallpaper/',storage=MediaCloudinaryStorage(),default='')
    wallpaper_gradient = models.CharField(max_length=100,null=True,default='')
    is_pinned = models.JSONField(default=list, blank=True)
    cloudinary_id = models.CharField(max_length=255, null=True, blank=True)
    is_archived = models.JSONField(default=list, blank=True)

class Message(models.Model):
    id = models.UUIDField(primary_key=True,default=uuid.uuid4,editable=False)
    conversationId = models.UUIDField(editable=False,null=True)
    groupId = models.UUIDField(editable=False,null=True)
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name='senderMsg')
    receiver = models.ForeignKey(User,null=True,blank=True, on_delete=models.CASCADE, related_name='receiverMsg')
    reactions = ManyToManyField(User,through='Reaction', related_name='reactMsg',blank=True)
    message = models.CharField(max_length=500, blank=True,null=True)
    is_read = models.DateTimeField(null=True,blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    is_pinned = models.BooleanField(default=False,null=False)


class MessageMedia(models.Model):
    MEDIA_TYPES = [
        ('photo', 'Photo'),
        ('video', 'Video'),
        ('audio', 'Audio'),
        ('file', 'File'),
    ]

    id = models.UUIDField(primary_key=True,default=uuid.uuid4,editable=False)
    messageId = models.UUIDField(editable=False)
    reactions = ManyToManyField(User, through='Reaction', related_name='reactMed', blank=True)
    media_type = models.CharField(max_length=10, choices=MEDIA_TYPES)
    cloudinary_id = models.CharField(max_length=255, null=True, blank=True)
    media_name = models.CharField(max_length=100, blank=True,null=True)
    is_read = models.DateTimeField(null=True,blank=True)
    media_file = models.FileField(upload_to='message_media/', storage=MediaCloudinaryStorage())
    is_pinned = models.BooleanField(default=False,null=False)

class Reaction(models.Model):
    id = models.UUIDField(primary_key=True,default=uuid.uuid4,editable=False)
    message = models.ForeignKey(Message, related_name='reactionsMs', on_delete=models.CASCADE, null=True, blank=True)
    media = models.ForeignKey(MessageMedia, related_name='reactionsMd', on_delete=models.CASCADE, null=True, blank=True)
    user_id = models.ForeignKey(User, related_name='user_reactions', on_delete=models.CASCADE)
    reaction_type = models.CharField(max_length=50)  # Store the reaction type (e.g., 'like', 'love')


class Group(models.Model):

    id = models.UUIDField(primary_key=True,default=uuid.uuid4,editable=False)
    name = models.CharField(max_length=50,null=False)
    image = models.FileField(upload_to='group_iamges/', storage=MediaCloudinaryStorage(),default='')
    wallpaper = models.FileField(upload_to='group_wallpaper/', storage=MediaCloudinaryStorage(),default='')
    wallpaper_gradient = models.CharField(max_length=100, null=True, default='')
    cloudinary_id_image = models.CharField(max_length=255, null=True, blank=True)
    cloudinary_id_wall = models.CharField(max_length=255, null=True, blank=True)
    members = models.ManyToManyField(User, related_name='groupMembers', blank=True)
    admin = models.ForeignKey(User,on_delete=models.CASCADE,related_name='groupAdmin')
    created_at = models.DateTimeField(auto_now_add=True)
    is_pinned = models.JSONField(default=list,blank=True)
    is_archived = models.JSONField(default=list,blank=True)

class Notification(models.Model):
    id = models.UUIDField(primary_key=True,default=uuid.uuid4,editable=False)
    message = models.CharField(max_length=150,null=False)
    is_read = models.BooleanField(default=False,null=False)
    type = models.CharField(max_length=50,null=False)
    receiver = models.ForeignKey(User,on_delete=models.CASCADE,related_name='notificationReceiver')
    sender = models.ForeignKey(User,on_delete=models.CASCADE,related_name='notificationSender')
    created_at = models.DateTimeField(auto_now_add=True)

class Call(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    type = models.CharField(max_length=100,null=False)
    duration = models.CharField(max_length=100,null=False)
    status = models.CharField(max_length=100,null=False)
    hostId = models.CharField(max_length=100,null=False)
    conversationId = models.CharField(max_length=100,null=False)
    groupId = models.CharField(max_length=100,null=False)
    created_at = models.DateTimeField(auto_now_add=True)


class PushSubscription(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    endpoint = models.TextField()
    p256dh = models.TextField()
    auth = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)    