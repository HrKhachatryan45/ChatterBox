import os
import base64
from django.conf import settings
import jwt
import uuid
from datetime import datetime,timedelta,date
from django.forms import model_to_dict
from django.core.mail import EmailMessage
from .models import User, Conversation, Message, MessageMedia, Group, Notification,Reaction,Call
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
GOOGLE_CLIENT_ID = os.getenv('GOOGLE_CLIENT_ID')


ACCESS_TOKEN_SECRET = os.getenv('ACCESS_TOKEN_SECRET')
REFRESH_TOKEN_SECRET = os.getenv('REFRESH_TOKEN_SECRET')

ACCESS_TOKEN_EXPIRE = os.getenv('ACCESS_TOKEN_EXPIRE')
REFRESH_TOKEN_EXPIRE = os.getenv('REFRESH_TOKEN_EXPIRE')

def getUserFriendlyDate(dateSTR):
    date_obj = datetime.strptime(dateSTR, '%Y-%m-%d')
    return date_obj.strftime('%d %B %Y')

def toJson(user,userFromDB = None):
    user_data = model_to_dict(user)
    del user_data['password']
    user_data['id'] = str(user.id)
    if userFromDB:
        user_data['profile_pic'] = userFromDB.profile_pic.url if userFromDB.profile_pic else None
        user_data['created_at'] = user.created_at.isoformat()
        user_data['blocked_users'] = [str(user.id) for user in user.blocked_users.all()]
        friend_list = []
        for userF in user.friends.all():
            friend_obj = {
                'id':str(userF.id),
                'profile_pic':userF.profile_pic.url if userF.profile_pic else None,
                'fullname':userF.fullname,
                'email':userF.email,
                'blocked_users':[str(userC.id) for userC in userF.blocked_users.all()],
                'last_login': userF.last_login.isoformat() if userF.last_login else "",
                'date_of_birth' : getUserFriendlyDate(userF.date_of_birth.isoformat()) if userF.date_of_birth else "",
                'settings': userF.settings
            }
            friend_list.append(friend_obj)
        user_data['friends'] = friend_list
        user_data['last_login'] = user.last_login.isoformat() if user.last_login else ""
        user_data['qr_code_uri'] = user.qr_code_uri
        user_data['login_type'] = 'SOCIAL_AUTH' if user.password == 'GOOGLE_AUTH' else 'NORMAL'
        user_data['is_2fa_enabled'] = user.is_2fa_enabled
        dob = user.date_of_birth

        if isinstance(dob, (date, datetime)):
            user_data['date_of_birth'] = getUserFriendlyDate(dob.isoformat())
        elif isinstance(dob, str) and dob:
            user_data['date_of_birth'] = getUserFriendlyDate(dob)
        else:
            user_data['date_of_birth'] = ""

    return user_data

def generate_jwt(user_id):
    refresh_exp = datetime.utcnow() + timedelta(days=int(REFRESH_TOKEN_EXPIRE or 7))
    access_exp = datetime.utcnow() + timedelta(minutes=int(ACCESS_TOKEN_EXPIRE or 5))

    refresh_payload = {
        'user_id': user_id,
        'exp': refresh_exp,
        'iat': datetime.utcnow(),
    }

    access_payload = {
        'user_id': user_id,
        'exp':access_exp,
        'iat':datetime.utcnow(),
    }
    refresh_token = jwt.encode(refresh_payload, REFRESH_TOKEN_SECRET, algorithm='HS256')
    access_token = jwt.encode(access_payload, ACCESS_TOKEN_SECRET, algorithm='HS256')
    return {'refresh_token': refresh_token,'access_token': access_token}

def decode_jwt(token,isAccess):
    try:
        payload = jwt.decode(token, ACCESS_TOKEN_SECRET if isAccess else REFRESH_TOKEN_SECRET, algorithms=['HS256'])
        return payload
    except jwt.ExpiredSignatureError as e:
        return None
    except jwt.InvalidTokenError as e:
        return None

def convertToNormalObj(user,userFromDB):
    user_data = toJson(user,userFromDB)
    try:
        user_uuid = uuid.UUID(user_data['id'])
    except ValueError:
        return {**user_data, 'conversation': None, 'messages': [], 'error': 'Invalid UUID format'}



    groups = Group.objects.filter(members=user.id)
    group_list = []
    group_messages = []
    call_list = []

    groups = Group.objects.filter(members=user.id)
    group_list = []
    group_messages = []  # Initialize here
    call_list = []

    for group in groups:
        group_data = {
            'id': str(group.id),
            'name': group.name,
            'is_pinned': group.is_pinned,
            'is_archived': group.is_archived,
            'members': [toJson(userX, userX) for userX in group.members.all()],
            'wallpaper': group.wallpaper.url if group.wallpaper else None,
            'wallpaper_gradient': group.wallpaper_gradient,
            'image': group.image.url if group.image else None,
            'admin': str(group.admin.id),
            'created_at': group.created_at.isoformat()
        }
        group_list.append(group_data)  # Add group to group_list

        messages = Message.objects.filter(groupId=group.id)

        # Process messages for this group
        for msg in messages:
            sender = toJson(msg.sender, msg.sender)
            receiver = toJson(msg.receiver, msg.receiver) if msg.receiver else None
            msg_data = {
                'id': str(msg.id),
                'groupId': str(msg.groupId) if msg.groupId else None,  # Fixed: access groupId.id
                'sender': sender,
                'is_read': msg.is_read.isoformat() if msg.is_read else '',
                'is_pinned': msg.is_pinned,
                'receiver': receiver,
                'message': msg.message,
                'reactions': [
                    {
                        'user_id': str(reaction.user_id.id),
                        'reaction_type': reaction.reaction_type
                    }
                    for reaction in Reaction.objects.filter(message=msg)
                ],
                'created_at': msg.created_at.isoformat()
            }

            media_items = MessageMedia.objects.filter(messageId=msg.id)
            media_list = [{
                'id': str(m.id),
                'media_type': m.media_type,
                'media_name': m.media_name,
                'is_read': m.is_read.isoformat() if m.is_read else '',
                'is_pinned': m.is_pinned,
                'media_file': m.media_file.url if m.media_file else None,
                'messageId': str(m.messageId) if m.messageId else None,  # Fixed: access messageId.id
                'reactions': [
                    {
                        'user_id': str(reaction.user_id.id),
                        'reaction_type': reaction.reaction_type
                    }
                    for reaction in Reaction.objects.filter(media=m)
                ],
            } for m in media_items]

            msg_data['media'] = media_list
            group_messages.append(msg_data)  # Append to group_messages

        calls = Call.objects.filter(groupId=group.id)
        if len(calls) > 0:
            for call in calls:
                call_obj = {
                    'id': str(call.id),
                    'hostId': str(call.hostId),
                    'groupId': str(call.groupId),
                    'conversationId': str(call.conversationId),
                    'type': str(call.type),
                    'duration': str(call.duration),
                    'status': str(call.status),
                    'created_at': str(call.created_at),
                }
                call_list.append(call_obj)

    conversations = Conversation.objects.filter(
        participants=user_uuid
    )


    conv_list = []
    conv_messages = []
    if len(conversations) == 0:
        conv_messages = []
    else:
        for conv in conversations:
            participants = [toJson(user,user) for user in conv.participants.all()]
            conv_data = {
                'id': str(conv.id),
                'participants': participants,
                'is_pinned':conv.is_pinned,
                'is_archived':conv.is_archived,
                'wallpaper': conv.wallpaper.url if conv.wallpaper else None,
                'wallpaper_gradient': conv.wallpaper_gradient,
                'created_at': conv.created_at.isoformat()
            }
            conv_list.append(conv_data)
            messages = Message.objects.filter(conversationId=conv.id)

            for msg in messages:
                sender = toJson(msg.sender, msg.sender)
                receiver = toJson(msg.receiver, msg.receiver)
                msg_data = {
                    'id': str(msg.id),
                    'conversationId': str(msg.conversationId),
                    'sender': sender,
                    'receiver': receiver,
                    'is_read': msg.is_read.isoformat() if msg.is_read else '',
                    'is_pinned': msg.is_pinned,
                    'message': msg.message,
                    'reactions': [
                        {
                            'user_id': str(reaction.user_id.id),
                            'reaction_type': reaction.reaction_type
                        }
                        for reaction in Reaction.objects.filter(message=msg)
                    ],
                    'created_at': msg.created_at.isoformat()
                }

                media_items = MessageMedia.objects.filter(messageId=msg.id)

                media_list = [{
                    'id': str(m.id),
                    'media_type': m.media_type,
                    'media_name':m.media_name,
                    'is_read': m.is_read.isoformat() if m.is_read else '',
                    'is_pinned': m.is_pinned,
                    'media_file': m.media_file.url if m.media_file else None,
                    'messageId': str(m.messageId),
                    'reactions': [
                        {
                            'user_id': str(reaction.user_id.id),
                            'reaction_type': reaction.reaction_type
                        }
                        for reaction in Reaction.objects.filter(media=m)
                    ],
                } for m in media_items]

                msg_data['media'] = media_list
                conv_messages.append(msg_data)


            calls = Call.objects.filter(conversationId=conv.id)
            if len(calls) > 0:
                for call in calls:
                    call_obj = {
                        'id': str(call.id),
                        'hostId': str(call.hostId),
                        'conversationId':str(call.conversationId),
                        'groupId': str(call.groupId),
                        'type': str(call.type),
                        'duration': str(call.duration),
                        'status': str(call.status),
                        'created_at': str(call.created_at),
                    }
                    call_list.append(call_obj)

    notifications = Notification.objects.filter(receiver=user_uuid)
    notif_list = []
    if (len(notifications) > 0):
        for notification in notifications:
            sender = toJson(notification.sender, notification.sender)
            receiver = toJson(notification.receiver, notification.receiver)
            notif_data = {
                'id': str(notification.id),
                'is_read': notification.is_read,
                'type': notification.type,
                'sender': sender,
                'receiver': receiver,
                'message': notification.message,
                'created_at': notification.created_at.isoformat()
            }
            notif_list.append(notif_data)

    return {
        **user_data,
        'conversations': conv_list,
        'conv_messages': conv_messages,
        'groups': group_list,
        'group_messages': group_messages,
        'notifications': notif_list,
        'calls':call_list
    }

def sendEmail(to,templateX,user,token = None,reset_link = None):
    print(user,87)
    icon_path = os.path.join(settings.BASE_DIR, 'chat', 'templates', 'icon.png')
    instagram_path = os.path.join(settings.BASE_DIR, 'chat', 'templates', '6_instagram2x.png')
    twitter_path = os.path.join(settings.BASE_DIR, 'chat', 'templates', '5_twitter2x.png')
    facebook_path = os.path.join(settings.BASE_DIR, 'chat', 'templates', '4_facebook2x.png')
    linkedin_path = os.path.join(settings.BASE_DIR, 'chat', 'templates', '7_linkedin2x.png')
    with open(icon_path, "rb") as f:
        encoded_icon = base64.b64encode(f.read()).decode()

    with open(instagram_path, "rb") as f:
        encoded_instagram = base64.b64encode(f.read()).decode()

    with open(facebook_path, "rb") as f:
        encoded_facebook = base64.b64encode(f.read()).decode()

    with open(linkedin_path, "rb") as f:
        encoded_linkedin = base64.b64encode(f.read()).decode()

    with open(twitter_path, "rb") as f:
        encoded_twitter = base64.b64encode(f.read()).decode()

    logo_base64 = f"data:image/png;base64,{encoded_icon}"
    i_base64 = f"data:image/png;base64,{encoded_instagram}"
    t_base64 = f"data:image/png;base64,{encoded_twitter}"
    l_base64 = f"data:image/png;base64,{encoded_linkedin}"
    f_base64 = f"data:image/png;base64,{encoded_facebook}"
    subject = templateX.subject.format(fullname=user['fullname'])
    body = templateX.body.format(fullname=user['fullname'],verification_link=token,reset_link=reset_link,logo=logo_base64,instagram=i_base64,facebook=f_base64,linkedin=l_base64,twitter=t_base64)
    email = EmailMessage(
        subject=subject,
        body=body,
        from_email=os.getenv('EMAIL_HOST_USER'),
        to=[to],
    )
    email.content_subtype = "html"
    email.send()

# def verify_google_token_with_retry(token, retries=3, delay=2):
#     attempt = 0
#     while attempt < retries:
#         try:
#             # Attempt to verify the token
#             id_info = id_token.verify_oauth2_token(token, Request(), audience=GOOGLE_CLIENT_ID)
#             return id_info
#         except ValueError as e:
#             # Check if it is a "token used too early" error
#             if "Token used too early" in str(e) and attempt < retries - 1:
#                 # Wait and retry
#                 time.sleep(delay)
#                 attempt += 1
#                 continue
#             else:
#                 # If it's another error or max retries reached, break
#                 return {'error': f"Invalid token: {str(e)}"}
#
#     return {'error': 'Token verification failed after retries'}

def emitSocketMessage(receiver_id,type,data,action=None):
    channel_layer = get_channel_layer()
    if receiver_id:
        chat_group_name = f"user_{receiver_id}"
        if chat_group_name:
            # Send the message to the specific user (receiver)
            async_to_sync(channel_layer.group_send)(
                chat_group_name,
                {
                    "type": type,  # Message type, define in your consumer
                    "action":action,
                    "data": data  # The actual message data
                }
            )

import redis

redis_client = redis.Redis(host='localhost', port=6379, db=0)

REDIS_USER_SID_MAP = "user_sid_map"

def get_online_users():
    all_users = redis_client.hgetall(REDIS_USER_SID_MAP)
    # decode bytes keys to str if needed
    return [k.decode() if isinstance(k, bytes) else k for k in all_users.keys()]