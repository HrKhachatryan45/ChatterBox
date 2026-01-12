from django.db.models.functions import Lower
import cloudinary.uploader
import asyncio
from django.conf import settings
from pywebpush import webpush
import os
from django.utils import timezone
from urllib.parse import urljoin
from bs4 import BeautifulSoup
import requests
from django.http import JsonResponse
from cloudinary.uploader import upload_large
from ..utils import convertToNormalObj,toJson,emitSocketMessage,get_online_users
from ..models import User,Conversation,Message,MessageMedia,Group,Notification,Reaction,Call,PushSubscription
import uuid
import json
import random
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync
from django.db.models import F
from django.db import transaction


def getAllUsers(request):
    if request.method == 'GET':
        users = User.objects.all()
        usersJson = [convertToNormalObj(user,user) for user in users]
        return JsonResponse(usersJson,safe=False)
    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def getUserById(request,user_id):
    if request.method == 'GET':
        try:
            user_uuid = uuid.UUID(user_id)
        except ValueError:
            return JsonResponse({'error': 'Invalid ID format'}, status=400)

        try:
            user = User.objects.get(id=user_uuid)
            userJson = convertToNormalObj(user,user)
        except User.DoesNotExist:
            return JsonResponse({'error': 'User not found'}, status=404)
        return JsonResponse(userJson,status=200)
    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def getUsersByIds(request):
    body = json.loads(request.body)
    userIds = body['userIds']
    if request.method == 'POST':
        print(userIds,86)
        if len(userIds) == 0:
            return JsonResponse({'error': 'Invalid data provided'}, status=404)
        users = User.objects.filter(id__in=userIds)

        if not users.exists():
            return JsonResponse({'error': 'Users not found'}, status=404)
        user_list = [toJson(user, user) for user in users]
        return JsonResponse(user_list, safe=False,status=200)
    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def sendMessage(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'Invalid method'}, status=400)

    receiver_id_str = request.POST.get('receiverId', '')
    group_id_str = request.POST.get('groupId', '')

    # Prevent sending message to self
    if receiver_id_str and str(request.user.id) == receiver_id_str:
        return JsonResponse({'error': 'You cannot send a message to yourself'}, status=400)

    try:
        sender = request.user
        receiver_id = uuid.UUID(receiver_id_str) if receiver_id_str else None
        group_id = uuid.UUID(group_id_str) if group_id_str else None
    except ValueError:
        return JsonResponse({'error': 'Invalid ID format'}, status=400)

    receiver = None
    group = None
    if receiver_id:
        try:
            receiver = User.objects.get(id=receiver_id)
        except User.DoesNotExist:
            return JsonResponse({'error': 'Receiver not found'}, status=404)
    elif group_id:
        try:
            group = Group.objects.get(id=group_id)
        except Group.DoesNotExist:
            return JsonResponse({'error': 'Group not found'}, status=404)
    else:
        return JsonResponse({'error': 'Receiver or Group ID required'}, status=400)

    if receiver and (receiver in sender.blocked_users.all() or sender in receiver.blocked_users.all()):
        return JsonResponse({'error': 'User not found or blocked'}, status=400)

    message_text = request.POST.get('messageText', '').strip()

    files_uploaded = any(request.FILES.getlist(media_type) for media_type in ['photos', 'videos', 'audios', 'files'])
    if not message_text and not files_uploaded:
        return JsonResponse({'error': 'Message text is empty and no media provided.'}, status=400)

    conversation = None
    if not group:
        conversation = Conversation.objects.filter(
            participants=sender
        ).filter(
            participants=receiver
        ).first()

        if not conversation:
            conversation = Conversation.objects.create()
            conversation.participants.add(sender, receiver)
    try:
        with transaction.atomic():
            message = None
            if group:
                message = Message.objects.create(
                    groupId=group.id,
                    sender=sender,
                    message=message_text
                )
            else:
                message = Message.objects.create(
                    conversationId=conversation.id,
                    sender=sender,
                    receiver=receiver,
                    message=message_text
                )

            MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB

            # Handle media uploads
            if any(request.FILES.getlist(media_type) for media_type in ['photos', 'videos', 'audios', 'files']):
                for media_type in ['photos', 'videos', 'audios', 'files']:
                    files = request.FILES.getlist(media_type)
                    for f in files:
                        if f.size > MAX_FILE_SIZE:
                            raise ValueError(f'{media_type[:-1].capitalize()} too large. Max size is 10MB.')
                        uploaded = upload_large(f, resource_type='auto')
                        MessageMedia.objects.create(
                            messageId=message.id,
                            media_type=media_type[:-1],  # singular: photo, video, audio, file
                            media_file=uploaded['secure_url'],
                            media_name=f.name,
                            cloudinary_id=uploaded['public_id']
                        )
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)
    
    sender = toJson(sender, sender)
    receiver = toJson(receiver, receiver) if receiver else None
    msg_data = {
        'id': str(message.id),
        'groupId': str(message.groupId),
        'conversationId':str(message.conversationId),
        'sender': sender,
        'is_pinned': message.is_pinned,
        'is_read': message.is_read.isoformat() if message.is_read else '',
        'receiver': receiver,
        'message': message.message,
        'reactions': [
            {
                'user_id': str(reaction.user_id.id),
                'reaction_type': reaction.reaction_type
            }
            for reaction in Reaction.objects.filter(message=message)
        ],
        'created_at': message.created_at.isoformat()
    }

    media_items = MessageMedia.objects.filter(messageId=message.id)
    media_list = [{
        'id': str(m.id),
        'media_name': m.media_name,
        'media_type': m.media_type,
        'is_pinned': m.is_pinned,
        'is_read': m.is_read.isoformat() if m.is_read else '',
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

    if receiver_id:
        try:
            receiverObj = User.objects.get(id=receiver_id)
            senderObj = User.objects.get(id=request.user.id)
        except User.DoesNotExist:
            return JsonResponse({'error': 'Invalid sender or receiver'}, status=404)
        if receiverObj.settings.get('pushNotifications',True):
            
            notification = Notification.objects.create(
                message=f'{senderObj.fullname} messaged you',
                receiver=receiverObj,
                sender=senderObj,
                type='message'
            )
            recJson = toJson(receiverObj, receiverObj)
            senJson = toJson(senderObj, senderObj)
            notificationJson = {
                'id': str(notification.id),
                'message': notification.message,
                'receiver': recJson,
                'type':notification.type,
                'is_read':notification.is_read,
                'sender': senJson,
                'created_at': notification.created_at.isoformat()
            }

            emitSocketMessage(receiver_id, 'send.notification', {'notification': notificationJson})

        if receiverObj.settings.get('desktopNotifications',False):
            users = get_online_users()    
            print(users,'+',str(receiverObj.id))
            print(str(receiverObj.id) not in users,'this')
            if  str(receiverObj.id) not in users:
                sub = PushSubscription.objects.get(user=receiverObj)
                payload = {
                    "data": {  # <- must be nested under 'data' for push event to trigger
                        "title": f"New message from {senderObj.fullname}",
                        "body":message.message[:10] or (msg_data['media'][0]['media_type'])  if receiverObj.settings.get('messagePreview',False) else "" ,
                        "url":os.getenv("FRONT_HOST_URL") + '/conversation/' + str(conversation.id)
                    }
                }
                try:
                    webpush(
                        subscription_info={
                            "endpoint": sub.endpoint,
                            "keys": {"p256dh": sub.p256dh, "auth": sub.auth},
                        },
                        data=json.dumps(payload),
                        vapid_private_key=settings.WEBPUSH_PRIVATE_KEY,
                        vapid_claims={"sub": settings.WEBPUSH_EMAIL},
                    )
                    print('dpone')
                except Exception as e:
                    print(f"Web push pailed: {e}")  

        emitSocketMessage(receiver_id, 'message.update', msg_data, 'created')
    else:
        for member in group.members.exclude(id=request.user.id):
            if str(member.id) == str(request.user.id):
                continue
            
            try:
                receiverObj = User.objects.get(id=member.id)
                senderObj = User.objects.get(id=request.user.id)
            except User.DoesNotExist:
                return JsonResponse({'error': 'Invalid sender or receiver'}, status=404)
            if not receiverObj.settings.get('pushNotifications',True):
                continue
            notification = Notification.objects.create(
                message=f'{senderObj.fullname} sent message in {group.name}',
                receiver=receiverObj,
                sender=senderObj,
                type='message'
            )
            recJson = toJson(receiverObj, receiverObj)
            senJson = toJson(senderObj, senderObj)
            notificationJson = {
                'id': str(notification.id),
                'message': notification.message,
                'receiver': recJson,
                'type':notification.type,
                'is_read':notification.is_read,
                'sender': senJson,
                'created_at': notification.created_at.isoformat()
            }

            if receiverObj.settings.get('desktopNotifications',False):
                users = get_online_users()     
                if str(receiverObj.id) not in users:
                    sub = PushSubscription.objects.get(user=receiverObj)
                    payload = {
                        "data": {  # <- must be nested under 'data' for push event to trigger
                            "title": f"New message from '{group.name}' group ",
                            "body":message.message[:10] or (msg_data['media'][0]['media_type'])  if receiverObj.settings.get('messagePreview',False) else "" ,
                            "url":os.getenv("FRONT_HOST_URL") + '/group/' + str(group.id)
                        }
                    }
                    try:
                        print('lalaa')
                        webpush(
                            subscription_info={
                                "endpoint": sub.endpoint,
                                "keys": {"p256dh": sub.p256dh, "auth": sub.auth},
                            },
                            data=json.dumps(payload),
                            vapid_private_key=settings.WEBPUSH_PRIVATE_KEY,
                            vapid_claims={"sub": settings.WEBPUSH_EMAIL},
                        )
                    except Exception as e:
                        print(f"Web push pailed: {e}")    

            emitSocketMessage(member.id, 'send.notification', {'notification': notificationJson})    
            emitSocketMessage(member.id,'message.update',msg_data,'created')

    return JsonResponse(msg_data, status=200)


def shareMessage(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'Invalid method'}, status=400)

    try:
        body = json.loads(request.body)
        receiver_ids = body.get('receiver_ids', [])
        group_ids = body.get('group_ids', [])
        message_ids = body.get('message_ids', [])
        media_ids = body.get('media_ids', [])


        if not receiver_ids and not group_ids:
            return JsonResponse({'error': 'At least one receiver or group is required'}, status=400)

        if not message_ids and not media_ids:
            return JsonResponse({'error': 'No messages or media to share'}, status=400)

        sender = request.user

        if str(sender.id) in receiver_ids:
            return JsonResponse({'error': 'You cannot send a message to yourself'}, status=400)

        receivers = []
        for receiver_id in receiver_ids:
            try:
                receiver = User.objects.get(id=uuid.UUID(receiver_id))
                if receiver in sender.blocked_users.all() or sender in receiver.blocked_users.all():
                    continue
                receivers.append(receiver)
            except (ValueError, User.DoesNotExist):
                continue

        groups = []
        for group_id in group_ids:
            try:
                group = Group.objects.get(id=uuid.UUID(group_id))
                if sender not in group.members.all():
                    continue
                groups.append(group)
            except (ValueError, Group.DoesNotExist):
                continue

        messages = Message.objects.filter(id__in=message_ids)
        medias = MessageMedia.objects.filter(id__in=media_ids)

        all_created_messages = []

        for receiver in receivers:
            conversation = Conversation.objects.filter(
                participants=sender
            ).filter(
                participants=receiver
            ).first()


            if not conversation:
                conversation = Conversation.objects.create()
                conversation.participants.add(sender, receiver)

            created_messages = []

            for message in messages:
                new_message = Message.objects.create(
                    conversationId=conversation.id,
                    sender=sender,
                    receiver=receiver,
                    message=message.message,
                )
                created_messages.append(new_message)

                original_medias = MessageMedia.objects.filter(messageId=message.id)
                for media in original_medias:
                    new_media = MessageMedia.objects.create(
                        messageId=new_message.id,
                        media_name=media.media_name,
                        media_type=media.media_type,
                        media_file=media.media_file
                    )

            for media in medias:
                if not Message.objects.filter(id=media.messageId).exists() or str(
                        media.messageId) not in message_ids:
                    new_message = Message.objects.create(
                        conversationId=conversation.id,
                        sender=sender,
                        receiver=receiver,
                        message="",
                    )
                    created_messages.append(new_message)

                    new_media = MessageMedia.objects.create(
                        messageId=new_message.id,
                        media_name=media.media_name,
                        media_type=media.media_type,
                        media_file=media.media_file
                    )

            message_list = []
            for message in created_messages:
                msg_data = prepare_message_data(message)
                message_list.append(msg_data)

            if message_list:
                print(receiver.id)
                emitSocketMessage(receiver.id, 'message.update', {
                    'message_list': message_list,
                    'type': 'conv'
                }, 'sharedMessagesReceived')

            all_created_messages.extend(created_messages)

        for group in groups:
            created_messages = []

            for message in messages:
                new_message = Message.objects.create(
                    groupId=group.id,
                    sender=sender,
                    message=message.message,
                )
                created_messages.append(new_message)
                print(message,84)
                print(new_message,84)
                original_medias = MessageMedia.objects.filter(messageId=message.id)
                for media in original_medias:
                    new_media = MessageMedia.objects.create(
                        messageId=new_message.id,
                        media_name=media.media_name,
                        media_type=media.media_type,
                        media_file=media.media_file
                    )

            # Create messages for standalone media
            for media in medias:
                if not Message.objects.filter(id=media.messageId).exists() or str(
                        media.messageId) not in message_ids:
                    new_message = Message.objects.create(
                        groupId=group.id,
                        sender=sender,
                        message="",
                    )
                    created_messages.append(new_message)

                    new_media = MessageMedia.objects.create(
                        messageId=new_message.id,
                        media_name=media.media_name,
                        media_type=media.media_type,
                        media_file=media.media_file
                    )

            # Prepare message data for socket
            message_list = []
            for message in created_messages:
                msg_data = prepare_message_data(message)
                message_list.append(msg_data)

            # Send socket notifications to group members (except sender)
            if message_list:
                for member in group.members.all():
                    if member.id != sender.id:
                        emitSocketMessage(member.id, 'message.update', {
                            'message_list': message_list,
                            'type': 'group'
                        }, 'sharedMessagesReceived')

            all_created_messages.extend(created_messages)

        response_data = []
        for message in all_created_messages:
            msg_data = prepare_message_data(message)
            response_data.append(msg_data)

        return JsonResponse({
            'messages_list': response_data
        }, status=200)

    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)



# Helper function to prepare message data
def prepare_message_data(message):
    msg_data = {
        'id': str(message.id),
        'groupId': str(message.groupId) if message.groupId else None,
        'conversationId': str(message.conversationId) if message.conversationId else None,
        'sender': toJson(message.sender, message.sender),
        'is_pinned': message.is_pinned,
        'is_read': message.is_read.isoformat() if message.is_read else '',
        'receiver': toJson(message.receiver, message.receiver) if message.receiver else None,
        'message': message.message,

        'created_at': message.created_at.isoformat()
    }

    # Get reactions
    reactions = Reaction.objects.filter(message=message)
    msg_data['reactions'] = [{
        'user_id': str(reaction.user_id.id),
        'reaction_type': reaction.reaction_type
    } for reaction in reactions]

    # Get media
    media_items = MessageMedia.objects.filter(messageId=message.id)
    msg_data['media'] = [{
        'id': str(m.id),
        'media_name': m.media_name,
        'media_type': m.media_type,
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

    return msg_data

def toggleReactToMessage(request,messageId,mediaId = None):
    user_id = request.user.id
    user = request.user
    body = json.loads(request.body)
    is_delete = False
    if request.method == 'POST':
       try:
           message = Message.objects.get(id=uuid.UUID(messageId))
           if message.groupId:
               try:
                   group = Group.objects.get(id=message.groupId)
               except Group.DoesNotExist:
                   # Proper return on failure to find group
                   return JsonResponse({'error': 'Group not found'}, status=404)
               if user not in group.members.all():
                   return JsonResponse({'error': 'You can react only to your messages'}, status=404)
           elif message.conversationId:
               try:
                   conv = Conversation.objects.get(id=message.conversationId)
               except Conversation.DoesNotExist:
                   return JsonResponse({'error': 'Conversation not found'}, status=404)
               if user not in conv.participants.all() :
                   return JsonResponse({'error': 'You can react only to your messages'}, status=400)
       except Message.DoesNotExist:
           return JsonResponse({'error': 'Message not found'}, status=404)
       if mediaId is not None and mediaId != '':
           try:
               media = MessageMedia.objects.get(id=uuid.UUID(mediaId))
           except MessageMedia.DoesNotExist:
               return JsonResponse({'error': 'Media not found'}, status=404)

           reaction = Reaction.objects.filter(media=media,user_id=user_id).first()

           if not reaction:
               Reaction.objects.create(user_id=user,reaction_type=body['reaction'],media=media)
           else:
               if reaction.reaction_type == body['reaction']:
                   is_delete = True
                   reaction.delete()
               else:
                   is_delete = False
                   reaction.reaction_type = body['reaction']
                   reaction.save()
       else:
           reaction = Reaction.objects.filter(message=message, user_id=user_id).first()
           if not reaction:
               Reaction.objects.create(user_id=user, reaction_type=body['reaction'], message=message)
           else:
               if reaction.reaction_type == body['reaction']:
                   is_delete = True
                   reaction.delete()
               else:
                   is_delete = False
                   reaction.reaction_type = body['reaction']
                   reaction.save()
       sender = toJson(message.sender, message.sender)
       receiver = toJson(message.receiver, message.receiver) if message.receiver else None

       msg_data = {
           'id': str(message.id),
           'sender': sender,
           'receiver': receiver,
           'is_read': message.is_read.isoformat() if message.is_read else '',
           'is_pinned': message.is_pinned,
           'message': message.message,
           'reactions': [
               {
                   'user_id': str(reaction.user_id.id),
                   'reaction_type': reaction.reaction_type
               }
               for reaction in Reaction.objects.filter(message=message)
           ],
           'created_at': message.created_at.isoformat(),
       }

       media_items = MessageMedia.objects.filter(messageId=message.id)
       media_list = [{
           'id': str(m.id),
           'media_name': m.media_name,
           'media_type': m.media_type,
           'is_pinned': m.is_pinned,
           'is_read': m.is_read.isoformat() if m.is_read else '',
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

       if message.conversationId:
           msg_data['conversationId'] = str(message.conversationId)
       elif message.groupId:
           msg_data['groupId'] = str(group.id)

    
       if message.conversationId:
           if message.sender.id == request.user.id:
               recID = message.receiver.id
           else:
               recID = message.sender.id

           try:
                receiverObj = User.objects.get(id=recID)
           except User.DoesNotExist:
                print('user  not found')    

           if receiverObj.settings.get('desktopNotifications',False) and not is_delete:
                users = get_online_users()     
                if str(receiverObj.id) not in users:
                    sub = PushSubscription.objects.get(user=receiverObj)
                    payload = {
                        "data": {  # <- must be nested under 'data' for push event to trigger
                            "title": f"{senderObj.fullname} reacted on your message",
                            "body":msg_data['message'][:10] or (msg_data['media'][0]['media_type'])  if receiverObj.settings.get('messagePreview',False) else "" ,
                            "url":os.getenv("FRONT_HOST_URL") + '/conversation/' + str(message.conversationId)
                        }
                    }
                    webpush(
                        subscription_info={
                            "endpoint": sub.endpoint,
                            "keys": {"p256dh": sub.p256dh, "auth": sub.auth},
                        },
                        data=json.dumps(payload),
                        vapid_private_key=settings.WEBPUSH_PRIVATE_KEY,
                        vapid_claims={"sub": settings.WEBPUSH_EMAIL},
                    )
    
           emitSocketMessage(recID, 'message.update', msg_data, 'updated')
           return JsonResponse({
               'msg_data': msg_data,
               'receiverId': str(recID)
           }, status=200)
       elif message.groupId:
           for member in group.members.all():
                if str(member.id) != str(user.id):

                    try:
                        receiverObj = User.objects.get(id=member.id)
                    except User.DoesNotExist:
                        print('user  not found')    

                    if receiverObj.settings.get('desktopNotifications',False) and not is_delete:
                        users = get_online_users()     
                        if str(receiverObj.id) not in users:
                            sub = PushSubscription.objects.get(user=receiverObj)
                            payload = {
                                "data": {  # <- must be nested under 'data' for push event to trigger
                                    "title": f"New reaction from '{group.name}' group",
                                    "body":msg_data['message'][:10] or (msg_data['media'][0]['media_type'])  if receiverObj.settings.get('messagePreview',False) else "" ,
                                    "url":os.getenv("FRONT_HOST_URL") + '/group/' + str(message.groupId)
                                }
                            }
                            webpush(
                                subscription_info={
                                    "endpoint": sub.endpoint,
                                    "keys": {"p256dh": sub.p256dh, "auth": sub.auth},
                                },
                                data=json.dumps(payload),
                                vapid_private_key=settings.WEBPUSH_PRIVATE_KEY,
                                vapid_claims={"sub": settings.WEBPUSH_EMAIL},
                            )
            
           emitSocketMessage(member.id, 'message.update', msg_data, 'updated')
           return JsonResponse({
            'msg_data': msg_data,
            'groupId': str(group.id)
           }, status=200)
          

    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def deleteMessage(request,messageId):
    senderId = request.user.id
    if request.method == 'DELETE':
        try:
            message = Message.objects.get(id=uuid.UUID(str(messageId)))
        except Message.DoesNotExist:
            return JsonResponse({'error': 'Message not found'}, status=404)
        if not message:
            return JsonResponse({'error': 'Message not found'}, status=404)
        if message.sender.id != senderId:
            return JsonResponse({'error': 'You can delete only your messages'}, status=400)

        if message.receiver and message.receiver.id:
            try:
                receiver = User.objects.get(id=uuid.UUID(str(message.receiver.id)))
            except User.DoesNotExist:
                return JsonResponse({'error': 'Receiver not found'}, status=404)

        if message.groupId:
            try:
                group = Group.objects.get(id=uuid.UUID(str(message.groupId)))
            except Group.DoesNotExist:
                return JsonResponse({'error': 'Group not found'}, status=404)
        media = MessageMedia.objects.filter(messageId=uuid.UUID(str(message.id)))

        if not media or len(media) == 0:
            if message.receiver and message.receiver.id:
                emitSocketMessage(message.receiver.id, 'message.update', {'messageId':messageId,'receiverId':str(receiver.id)}, 'deleted')
                message.delete()
                return JsonResponse({
                    'messageId': messageId,
                    'action':'deleted',
                    'receiverId': str(receiver.id)
                },status=200)
            else:
                for member in group.members.all():
                    emitSocketMessage(member.id, 'message.update', {'messageId':messageId,'groupId':str(group.id)}, 'deleted')
                    message.delete()
                    return JsonResponse({
                        'messageId': messageId,
                        'action':'deleted',
                        'groupId': str(group.id)
                    }, status=200)

        message.message = None
        message.save()


        sender = toJson(request.user, request.user)
        receiver = toJson(receiver, receiver) if receiver else None
        msg_data = {
            'id': str(message.id),
            'sender': sender,
            'is_pinned': message.is_pinned,
            'is_read': message.is_read.isoformat() if message.is_read else '',
            'receiver': receiver,
            'message': message.message,
            'reactions': [
                {
                    'user_id': str(reaction.user_id.id),
                    'reaction_type': reaction.reaction_type
                }
                for reaction in Reaction.objects.filter(message=message)
            ],
            'created_at': message.created_at.isoformat()
        }


        media_items = MessageMedia.objects.filter(messageId=uuid.UUID(str(message.id)))
        media_list = [{
            'id': str(m.id),
            'media_name': m.media_name,
            'media_type': m.media_type,
            'is_pinned': m.is_pinned,
            'is_read': m.is_read.isoformat() if m.is_read else '',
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

        if message.conversationId:
            msg_data['conversationId'] = str(message.conversationId)
        elif message.groupId:
            msg_data['groupId'] = str(group.id)

        if message.receiver.id:
            emitSocketMessage(message.receiver.id, 'message.update', msg_data, 'updated')
            return JsonResponse({
                'action': 'updated',
                'receiverId':str(message.receiver.id),
                'msg_data': msg_data
            }, status=200)
        else:
            for member in group.members.all():
                if member.id == request.user.id:
                    continue
                emitSocketMessage(member.id, 'message.update', msg_data, 'updated')
                return JsonResponse({
                        'action': 'updated',
                        'groupId': str(group.id),
                        'msg_data': msg_data
                    }, status=200)

    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def deleteMessages(request):
    if request.method != 'DELETE':
        return JsonResponse({'error': 'Invalid method'}, status=400)
    try:
        senderId = request.user.id
        body = json.loads(request.body)

        message_ids = body.get('message_ids', [])
        media_ids = body.get('media_ids', [])

        if not message_ids and not media_ids:
            return JsonResponse({'error': 'No messages or media to delete'}, status=400)

        result_messages = []

        for message_id in message_ids:
            try:
                message = Message.objects.get(id=uuid.UUID(message_id))
            except (Message.DoesNotExist, ValueError):
                continue

            print(message.sender.id,'message',senderId)

            if message.sender.id != senderId:
                continue

            all_media = MessageMedia.objects.filter(messageId=message.id)
            media_to_keep_ids = [str(media.id) for media in all_media if str(media.id) not in media_ids]

            print(all_media,'media ')
            print(media_to_keep_ids,'to keep')

            if not media_to_keep_ids:
                if message.receiver:
                    emitSocketMessage(str(message.receiver.id), 'message.update', {
                        'messageId': str(message.id),
                        'receiverId': str(message.receiver.id)
                    }, 'deleted')
                elif message.groupId:
                    try:
                        group = Group.objects.get(id=message.groupId)
                        for member in group.members.all():
                            if member.id != senderId:
                                emitSocketMessage(str(member.id), 'message.update', {
                                    'messageId': str(message.id),
                                    'groupId': str(message.groupId)
                                }, 'deleted')
                    except Group.DoesNotExist:
                        pass
                result_messages.append({
                    'id': str(message.id),
                    'action': 'deleted'
                })
                message.delete()

            else:
                message.message = None
                message.save()

                sender = toJson(request.user, request.user)
                receiver = toJson(message.receiver, message.receiver) if message.receiver else None

                msg_data = {
                    'id': str(message.id),
                    'sender': sender,
                    'is_pinned': message.is_pinned,
                    'is_read': message.is_read.isoformat() if message.is_read else '',
                    'receiver': receiver,
                    'message': message.message,
                    'reactions': [
                        {
                            'user_id': str(reaction.user_id.id),
                            'reaction_type': reaction.reaction_type
                        }
                        for reaction in Reaction.objects.filter(message=message)
                    ],
                    'created_at': message.created_at.isoformat(),
                    'action': 'updated'
                }

                remaining_media = MessageMedia.objects.filter(messageId=message.id)
                media_list = [{
                    'id': str(m.id),
                    'media_name': m.media_name,
                    'media_type': m.media_type,
                    'is_pinned': m.is_pinned,
                    'is_read': m.is_read.isoformat() if m.is_read else '',
                    'media_file': m.media_file.url if m.media_file else None,
                    'messageId': str(m.messageId),
                    'reactions': [
                        {
                            'user_id': str(reaction.user_id.id),
                            'reaction_type': reaction.reaction_type
                        }
                        for reaction in Reaction.objects.filter(media=m)
                    ],
                } for m in remaining_media]

                msg_data['media'] = media_list

                if message.conversationId:
                    msg_data['conversationId'] = str(message.conversationId)
                elif message.groupId:
                    msg_data['groupId'] = str(message.groupId)

                if message.receiver:
                    emitSocketMessage(str(message.receiver.id), 'message.update', msg_data, 'updated')
                elif message.groupId:
                    try:
                        group = Group.objects.get(id=message.groupId)
                        for member in group.members.all():
                            if member.id != senderId:
                                emitSocketMessage(str(member.id), 'message.update', msg_data, 'updated')
                    except Group.DoesNotExist:
                        pass

                result_messages.append(msg_data)

        for media_id in media_ids:
            try:
                media = MessageMedia.objects.get(id=uuid.UUID(media_id))
            except (MessageMedia.DoesNotExist, ValueError):
                continue

            try:
                message = Message.objects.get(id=media.messageId)
            except (Message.DoesNotExist, ValueError):
                print('no')
                continue

            if message.sender.id != senderId:
                continue

            media.delete()
            remaining_media_count = MessageMedia.objects.filter(messageId=message.id).count()

            if remaining_media_count == 0 and not message.message:
                if message.receiver:
                    emitSocketMessage(str(message.receiver.id), 'message.update', {
                        'messageId': str(message.id),
                        'receiverId': str(message.receiver.id)
                    }, 'deleted')
                elif message.groupId:
                    try:
                        group = Group.objects.get(id=message.groupId)
                        for member in group.members.all():
                            if member.id != senderId:
                                emitSocketMessage(str(member.id), 'message.update', {
                                    'messageId': str(message.id),
                                    'groupId': str(message.groupId)
                                }, 'deleted')
                    except Group.DoesNotExist:
                        pass

                result_messages.append({
                    'id': str(message.id),
                    'action': 'deleted'
                })
                message.delete()

            else:
                sender = toJson(request.user, request.user)
                receiver = toJson(message.receiver, message.receiver) if message.receiver else None

                msg_data = {
                    'id': str(message.id),
                    'sender': sender,
                    'is_pinned': message.is_pinned,
                    'is_read': message.is_read.isoformat() if message.is_read else '',
                    'receiver': receiver,
                    'message': message.message,
                    'reactions': [
                        {
                            'user_id': str(reaction.user_id.id),
                            'reaction_type': reaction.reaction_type
                        }
                        for reaction in Reaction.objects.filter(message=message)
                    ],
                    'created_at': message.created_at.isoformat(),
                    'action': 'updated'
                }

                remaining_media = MessageMedia.objects.filter(messageId=message.id)
                media_list = [{
                    'id': str(m.id),
                    'media_name': m.media_name,
                    'media_type': m.media_type,
                    'is_pinned': m.is_pinned,
                    'is_read': m.is_read.isoformat() if m.is_read else '',
                    'media_file': m.media_file.url if m.media_file else None,
                    'messageId': str(m.messageId),
                    'reactions': [
                        {
                            'user_id': str(reaction.user_id.id),
                            'reaction_type': reaction.reaction_type
                        }
                        for reaction in Reaction.objects.filter(media=m)
                    ],
                } for m in remaining_media]

                msg_data['media'] = media_list

                if message.conversationId:
                    msg_data['conversationId'] = str(message.conversationId)
                elif message.groupId:
                    msg_data['groupId'] = str(message.groupId)

                if message.receiver:
                    emitSocketMessage(str(message.receiver.id), 'message.update', msg_data, 'updated')
                elif message.groupId:
                    try:
                        group = Group.objects.get(id=message.groupId)
                        for member in group.members.all():
                            if member.id != senderId:
                                emitSocketMessage(str(member.id), 'message.update', msg_data, 'updated')
                    except Group.DoesNotExist:
                        pass

                existing_index = next((i for i, msg in enumerate(result_messages) if msg['id'] == str(message.id)), -1)
                if existing_index >= 0:
                    result_messages[existing_index] = msg_data
                else:
                    result_messages.append(msg_data)

        return JsonResponse({
            'messages': result_messages,
        }, status=200)

    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)

def deleteMedia(request,messageId,mediaId):
    senderId = request.user.id
    if request.method == 'DELETE':
        try:
            message = Message.objects.get(id=uuid.UUID(messageId))
        except Message.DoesNotExist:
            return JsonResponse({'error': 'Message not found'}, status=404)
        if message.sender.id != senderId:
            return JsonResponse({'error': 'You can delete only your messages'}, status=400)
        try:
            media = MessageMedia.objects.get(id=uuid.UUID(mediaId),messageId=uuid.UUID(messageId))
        except MessageMedia.DoesNotExist:
            return JsonResponse({'error': 'Media not found'}, status=404)

        resource_type = media.media_type  
        if resource_type == 'photo':
            resource_type = 'image'
        if resource_type == 'video':
            resource_type = 'video'
        elif resource_type == 'file' or resource_type == 'audio':
            resource_type = 'raw'

        if media.cloudinary_id:
            cloudinary.uploader.destroy(media.cloudinary_id, resource_type=resource_type)

        media.delete()

        if message.receiver.id:
            try:
                receiver = User.objects.get(id=uuid.UUID(str(message.receiver.id)))
            except User.DoesNotExist:
                return JsonResponse({'error': 'Receiver not found'}, status=404)

        if message.groupId:
            try:
                group = Group.objects.get(message.groupId)
            except Group.DoesNotExist:
                return JsonResponse({'error': 'Group not found'}, status=404)

        media = MessageMedia.objects.filter(messageId=uuid.UUID(str(message.id)))

        if (not media or len(media) == 0) and not message.message:
            if message.receiver.id:
                message.delete()
                emitSocketMessage(message.receiver.id, 'message.update', {'messageId': messageId,'receiverId':str(message.receiver.id)}, 'deleted')
                return JsonResponse({
                    'messageId': messageId,
                    'action': 'deleted',
                    'receiverId': str(message.receiver.id)
                }, status=200)
            else:
                for member in group.members.all():
                    message.delete()
                    emitSocketMessage(member.id, 'message.update', {'messageId': messageId,'groupId':str(group.id)}, 'deleted')
                    return JsonResponse({
                        'messageId': messageId,
                        'action': 'deleted',
                        'groupId': str(group.id)
                    }, status=200)

        sender = toJson(request.user, request.user)
        receiver = toJson(receiver, receiver) if receiver else None
        msg_data = {
            'id': str(message.id),
            'sender': sender,
            'is_pinned': message.is_pinned,
            'is_read': message.is_read.isoformat() if message.is_read else '',
            'receiver': receiver,
            'message': message.message,
            'reactions': [
                {
                    'user_id': str(reaction.user_id.id),
                    'reaction_type': reaction.reaction_type
                }
                for reaction in Reaction.objects.filter(message=message)
            ],
            'created_at': message.created_at.isoformat()
        }

        media_items = MessageMedia.objects.filter(messageId=uuid.UUID(message.id))
        media_list = [{
            'id': str(m.id),
            'media_name': m.media_name,
            'media_type': m.media_type,
            'is_pinned': m.is_pinned,
            'is_read': m.is_read.isoformat() if m.is_read else '',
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

        if message.conversationId:
            msg_data['conversationId'] = str(message.conversationId)
        elif message.groupId:
            msg_data['groupId'] = str(group.id)

        if message.receiver.id:
            emitSocketMessage(message.receiver.id, 'message.update', msg_data, 'updated')
            return JsonResponse({
                'action': 'updated',
                'msg_data': msg_data,
                'receiverId': str(message.receiver.id)
            }, status=200)
        else:
            for member in group.members.all():
                if member.id == request.user.id:
                    continue
                emitSocketMessage(member.id, 'message.update', msg_data, 'updated')
                return JsonResponse({
                'action': 'updated',
                'msg_data': msg_data,
                'groupId': str(group.id)
                 }, status=200)

    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def deleteConversation(request,convId):
    if request.method == 'DELETE':
        try:
            conversation = Conversation.objects.get(id=uuid.UUID(convId))
        except Conversation.DoesNotExist:
            return JsonResponse({'error': 'Conversation not found'}, status=404)

        if request.user not in conversation.participants.all():
            return JsonResponse({'error': 'You aren\'t part of conversation '}, status=404)
        receiver_id = [str(user.id) for user in conversation.participants.all() if str(user.id) != str(request.user.id)]
        print(receiver_id,8481)
        if receiver_id[0]:
            emitSocketMessage(receiver_id[0], 'update.conversations', {'convId': convId}, 'deleted')

        conversation.delete()

        Message.objects.filter(conversationId=convId).delete()
        return JsonResponse({
            'convId': convId
        }, status=200)



    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def archiveConversation(request,convId):
    if request.method == 'POST':
        user = request.user
        try:
            conversation = Conversation.objects.get(id=convId)
        except Conversation.DoesNotExist:
            return JsonResponse({'error': 'Conversation not found'}, status=404)
        if str(request.user.id)  in list(conversation.is_archived):
            return JsonResponse({'error': 'Conversation already archived'}, status=404)

        if request.user not in conversation.participants.all():
            return JsonResponse({'error': 'You aren\'t part of the conversation'}, status=404)

        conversation.is_archived.append(str(request.user.id))
        conversation.save()

        participants = [toJson(user, user) for user in conversation.participants.all()]

        conv_data = {
            'id': str(conversation.id),
            'participants': participants,
            'is_pinned': conversation.is_pinned,
            'is_archived': conversation.is_archived,
            'wallpaper': conversation.wallpaper.url if conversation.wallpaper else None,
            'wallpaper_gradient': conversation.wallpaper_gradient,
            'created_at': conversation.created_at.isoformat()
        }

        return JsonResponse(conv_data, status=200)
    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def restoreConversation(request,convId):
    if request.method == 'POST':
        user = request.user
        try:
            conversation = Conversation.objects.get(id=uuid.UUID(convId))
        except Conversation.DoesNotExist:
            return JsonResponse({'error': 'Conversation not found'}, status=404)

        if request.user not in conversation.participants.all():
            return JsonResponse({'error': 'You aren\'t part of the conversation'}, status=404)

        if str(request.user.id) not in list(conversation.is_archived):
            return JsonResponse({'error': 'Conversation already restored'}, status=404)

        conversation.is_archived.remove(str(request.user.id))
        conversation.save()

        participants = [toJson(user, user) for user in conversation.participants.all()]
        conv_data = {
            'id': str(conversation.id),
            'participants': participants,
            'is_pinned': conversation.is_pinned,
            'is_archived': conversation.is_archived,
            'wallpaper': conversation.wallpaper.url if conversation.wallpaper else None,
            'wallpaper_gradient': conversation.wallpaper_gradient,
            'created_at': conversation.created_at.isoformat()
        }
        return JsonResponse(conv_data, status=200)

    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def restoreConversationsAndGroups(request):
    body = json.loads(request.body)
    convIds = [chat['id'] for chat in body['chatIds'] if chat['type'] == 'conversation']
    groupIds = [chat['id'] for chat in body['chatIds'] if chat['type'] == 'group']
    if request.method == 'POST':
        try:
            user = request.user
            if len(convIds) > 0:
                conversations = Conversation.objects.filter(
                    id__in=convIds,
                    participants=user
                )

                if not conversations.exists():
                    return JsonResponse({'error': 'Some conversations not found or you are not part of them'}, status=404)

                conversations.update(is_archived=F('is_archived') - str(user.id))

            if len(groupIds) > 0:
                groups = Group.objects.filter(
                    id__in=groupIds,
                    members=user
                )
                if not groups.exists():
                    return JsonResponse({'error': 'Some Groups not found or you are not part of them'}, status=404)

                # Update all conversations at once (removing user from archived list)
                groups.update(is_archived=F('is_archived') - str(user.id))

            try:
                groups = Group.objects.filter(id__in=groupIds)
            except Group.DoesNotExist:
                return JsonResponse({'error': 'Some Groups not found'}, status=404)

            group_list = []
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

                group_list.append(group_data)
            conv_list = []

            try:
                conversations = Conversation.objects.filter(id__in=convIds)
            except Group.DoesNotExist:
                return JsonResponse({'error': 'Some Convs not found'}, status=404)

            for conv in conversations:
                participants = [toJson(user, user) for user in conv.participants.all()]
                conv_data = {
                    'id': str(conv.id),
                    'participants': participants,
                    'is_pinned': conv.is_pinned,
                    'is_archived': conv.is_archived,
                    'wallpaper': conv.wallpaper.url if conv.wallpaper else None,
                    'wallpaper_gradient': conv.wallpaper_gradient,
                    'created_at': conv.created_at.isoformat()
                }
                conv_list.append(conv_data)
            return JsonResponse({'groups':group_list,'conversations':conv_list}, status=200)

        except Exception as e:
            return JsonResponse({'error': str(e)}, status=500)

    return JsonResponse({'error': 'Invalid method'}, status=400)

def deleteConversationsAndGroups(request):
    body = json.loads(request.body)
    convIds = [chat['id'] for chat in body['chatIds'] if chat['type'] == 'conversation']
    groupIds = [chat['id'] for chat in body['chatIds'] if chat['type'] == 'group']
    if request.method == 'DELETE':
        try:
            user = request.user
            if len(convIds) > 0:
                conversations = Conversation.objects.filter(
                    id__in=convIds,
                    participants=user
                )

                if not conversations.exists():
                    return JsonResponse({'error': 'Some conversations not found or you are not part of them'}, status=404)

                conversations.delete()
                for conversation in conversations:
                    conversation.is_archived.remove(str(user.id))
                    receiver_id = [str(user.id) for user in conversation.participants.all() if
                                   str(user.id) != str(request.user.id)]
                    print(receiver_id, 8481)
                    if receiver_id[0]:
                        emitSocketMessage(receiver_id[0], 'update.conversations', {'convId': conversation.id}, 'deleted')

            if len(groupIds) > 0:
                print(groupIds,8)
                groups = Group.objects.filter(
                    id__in=groupIds,
                    members=user
                )
                if not groups.exists():
                    return JsonResponse({'error': 'Some Groups not found or you are not part of them'}, status=404)
                groups.update(is_archived=F('is_archived') - str(user.id))
                for group in groups:
                    groupId = group.id
                    list_mem = list(group.members.all())
                    if len(list_mem) == 1:
                        for member in group.members.all():
                            if str(member.id) == str(request.user.id):
                                continue
                            group_data = {
                                'id': str(group.id),
                            }
                            emitSocketMessage(member.id, 'group.updated', group_data, 'deleted')

                        group.delete()
                        return JsonResponse({'groupId': groupId}, status=200)

                    if (user.id == group.admin.id):
                        group.members.remove(user)
                        remaining_members = list(group.members.all())
                        randomMember = random.choice(remaining_members)
                        group.admin = randomMember
                        group.save()

                        for member in group.members.all():
                            if str(member.id) == str(request.user.id):
                                continue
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
                            emitSocketMessage(member.id, 'group.updated', group_data, 'updated')

                        return JsonResponse({'groupId': groupId}, status=200)

                    if group.members.filter(id=user.id).exists():
                        group.members.remove(user)
                        group.save()

                        for member in group.members.all():
                            if str(member.id) == str(request.user.id):
                                continue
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
                            emitSocketMessage(member.id, 'group.updated', group_data, 'updated')

            conversations = Conversation.objects.filter(participants = user)
            conv_list = []
            for conv in conversations:
                participants = [toJson(user, user) for user in conv.participants.all()]
                conv_data = {
                    'id': str(conv.id),
                    'participants': participants,
                    'is_pinned': conv.is_pinned,
                    'is_archived': conv.is_archived,
                    'wallpaper': conv.wallpaper.url if conv.wallpaper else None,
                    'wallpaper_gradient': conv.wallpaper_gradient,
                    'created_at': conv.created_at.isoformat()
                }
                conv_list.append(conv_data)
            group_list = []
            groups = Group.objects.filter(members=user)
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
                group_list.append(group_data)

            return JsonResponse({'conversations':conv_list,'groups':group_list} ,status=200)

        except Exception as e:
            return JsonResponse({'error': str(e)}, status=500)

    return JsonResponse({'error': 'Invalid method'}, status=400)




def pinConversation(request,convId):
    if request.method == 'POST':
        try:
            new_uuid = uuid.UUID(convId)
        except ValueError:
            return JsonResponse({'error': 'Invalid Conversation ID'}, status=404)
        try:
            conversation = Conversation.objects.get(id=new_uuid)
        except Conversation.DoesNotExist:
            return JsonResponse({'error': 'Conversation not found'}, status=404)
        if request.user not in conversation.participants.all():
            return JsonResponse({'error': 'You aren\'t part of the conversation'}, status=404)
        if str(request.user.id)  in  list(conversation.is_pinned):
            return JsonResponse({'error': 'Conversation already pinned'}, status=404)
        conversation.is_pinned.append(str(request.user.id))
        conversation.save()

        participants = [toJson(user, user) for user in conversation.participants.all()]

        conv_data = {
            'id': str(conversation.id),
            'participants': participants,
            'is_pinned': conversation.is_pinned,
            'is_archived': conversation.is_archived,
            'wallpaper': conversation.wallpaper.url if conversation.wallpaper else None,
            'wallpaper_gradient': conversation.wallpaper_gradient,
            'created_at': conversation.created_at.isoformat()
        }
        return JsonResponse(conv_data, status=200)
    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def unPinConversation(request,convId):
    if request.method == 'POST':
        try:
            new_uuid = uuid.UUID(convId)
        except ValueError:
            return JsonResponse({'error': 'Invalid Conversation ID'}, status=404)
        try:
            conversation = Conversation.objects.get(id=new_uuid)
        except Conversation.DoesNotExist:
            return JsonResponse({'error': 'Conversation not found'}, status=404)

        if request.user not in conversation.participants.all():
            return JsonResponse({'error': 'You aren\'t part of the conversation'}, status=404)

        if str(request.user.id) not in list(conversation.is_pinned):
            return JsonResponse({'error': 'Conversation already unpinned'}, status=404)

        conversation.is_pinned.remove(str(request.user.id))
        conversation.save()
        participants = [toJson(user, user) for user in conversation.participants.all()]

        conv_data = {
            'id': str(conversation.id),
            'participants': participants,
            'is_pinned': conversation.is_pinned,
            'is_archived': conversation.is_archived,
            'wallpaper': conversation.wallpaper.url if conversation.wallpaper else None,
            'wallpaper_gradient': conversation.wallpaper_gradient,
            'created_at': conversation.created_at.isoformat()
        }
        return JsonResponse(conv_data, status=200)
    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def editMessage(request,messageId):
    if request.method == 'PUT':
        body = json.loads(request.body)
        try:
            message = Message.objects.get(id=uuid.UUID(messageId))
        except Message.DoesNotExist:
            return JsonResponse({'error': 'Message not found'}, status=404)

        if message.groupId:
            try:
                group = Group.objects.get(id=message.groupId)
            except Group.DoesNotExist:
                # Proper return on failure to find group
                return JsonResponse({'error': 'Group not found'}, status=404)
            if request.user not in group.members.all():
                return JsonResponse({'error': 'You can react only to your messages'}, status=404)
        if message.conversationId:
             try:
                 conversation = Conversation.objects.get(id=message.conversationId)
             except Conversation.DoesNotExist:
                 return JsonResponse({'error': 'Conversation not found'}, status=404)
             if request.user not in conversation.participants.all():
                return JsonResponse({'error': 'You can react only to your messages'}, status=400)

        if body['message']:
            message.message = body['message']
            message.save()
            sender = toJson(message.sender, message.sender)
            receiver = toJson(message.receiver, message.receiver) if message.receiver else None

            msg_data = {
                'id': str(message.id),
                'sender': sender,
                'receiver': receiver,
                'is_read': message.is_read.isoformat() if message.is_read else '',
                'is_pinned': message.is_pinned,
                'message': message.message,
                'reactions': [
                    {
                        'user_id': str(reaction.user_id.id),
                        'reaction_type': reaction.reaction_type
                    }
                    for reaction in Reaction.objects.filter(message=message)
                ],
                'created_at': message.created_at.isoformat(),
            }

            media_items = MessageMedia.objects.filter(messageId=message.id)
            media_list = [{
                'id': str(m.id),
                'media_name': m.media_name,
                'media_type': m.media_type,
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

            # Add conversation/group context
            if message.conversationId:
                msg_data['conversationId'] = str(message.conversationId)
            elif message.groupId:
                msg_data['groupId'] = str(group.id)

            # Emit socket updates
            if message.conversationId:
                emitSocketMessage(message.receiver.id, 'message.update', msg_data, 'updated')
                return JsonResponse({
                    'msg_data': msg_data,
                    'receiverId': str(message.receiver.id)
                }, status=200)
            elif message.groupId:
                for member in group.members.all():
                    if str(member.id) != str(request.user.id):
                        emitSocketMessage(member.id, 'message.update', msg_data, 'updated')
                        return JsonResponse({
                            'msg_data': msg_data,
                            'groupId': str(group.id)
                        }, status=200)
    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def createGroup(request):
    user = request.user
    body = json.loads(request.body)
    if len(body['members']) < 3:
        return JsonResponse({'error': 'Minimum group chat members are 3'}, status=400)
    if request.method == 'POST':
        try:
            with transaction.atomic():
                group = Group.objects.create(
                    name = body['name'],
                    admin = user
                )

                if str(user.id) not in body['members']:
                    return JsonResponse({'error': 'You have to be part of group toot'}, status=401)
                for member in body['members']:
                    try:
                        uuid_member = uuid.UUID(member)
                    except ValueError:
                        raise Exception('Invalid UUID member')
                    try:
                        userX = User.objects.get(id=uuid_member)
                    except User.DoesNotExist:
                        raise Exception('User not found with id:' + member)

                    if not userX.is_verified:
                        raise Exception('User not verified')
                    group.members.add(userX)
                group.save()
        except Exception as e:
            return JsonResponse({'error': str(e)},status=400)

        for member in group.members.all():
            if str(member.id) == str(request.user.id):
                continue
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
            channel_layer = get_channel_layer()
            chat_group_name = f"user_{member.id}"
            if chat_group_name:
                # Send the message to the specific user (receiver)
                async_to_sync(channel_layer.group_send)(
                    chat_group_name,
                    {
                        "type": "group.updated",  # Message type, define in your consumer
                        "action":"created",
                        "data": group_data  # The actual message data
                    }
                )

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

        return JsonResponse({
            'group_data': group_data,
        }, status=200)

    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def addMembersToGroup(request,groupId):
    user = request.user
    body = json.loads(request.body)
    if request.method == 'PUT':
        try:
            uuid_groupId = uuid.UUID(groupId)
        except ValueError:
            return JsonResponse({'error': 'Invalid Group Id'}, status=404)
        try:
            group = Group.objects.get(id=uuid_groupId)
            print(group.admin.id,user.id)

        except Group.DoesNotExist:
            return JsonResponse({'error': 'Group not found'}, status=404)
        if group.admin.id != user.id:
            return JsonResponse({'error': 'Only admins can add members '}, status=403)
        for member in body['members']:
            try:
                uuid_member = uuid.UUID(member)
            except ValueError:
                return JsonResponse({'error': 'Invalid Member Id'}, status=404)
            try:
                userX = User.objects.get(id=uuid_member)
            except User.DoesNotExist:
                return JsonResponse({'error': 'User not found with id:' + member}, status=404)
            if userX.id not in [member.id for member in group.members.all()]:
                group.members.add(member)
            else:
                return JsonResponse({'error': 'Member already exists'}, status=400)
        group.save()

        for member in group.members.all():
            if str(member.id) == str(request.user.id):
                continue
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
            channel_layer = get_channel_layer()
            chat_group_name = f"user_{member.id}"
            if chat_group_name:
                # Send the message to the specific user (receiver)
                async_to_sync(channel_layer.group_send)(
                    chat_group_name,
                    {
                        "type": "group.updated" ,  # Message type, define in your consumer
                        "action":"created" if str(member.id) in body['members'] else "updated",
                        "data": group_data  # The actual message data
                    }
                )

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

        return JsonResponse({
            'group_data': group_data,
        }, status=200)
    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def removeMembersFromGroup(request,groupId):
    user = request.user
    body = json.loads(request.body)
    if request.method == 'PUT':
        try:
            uuid_groupId = uuid.UUID(groupId)
        except ValueError:
            return JsonResponse({'error': 'Invalid Group Id'}, status=404)
        try:
            group = Group.objects.get(id=uuid_groupId)
        except Group.DoesNotExist:
            return JsonResponse({'error': 'Group not found'}, status=404)
        if group.admin.id != user.id:
            return JsonResponse({'error': 'Only admins can remove members '}, status=403)
        for member in body['members']:
            try:
                uuid_member = uuid.UUID(member)
            except ValueError:
                return JsonResponse({'error': 'Invalid Member Id'}, status=404)
            try:
                userX = User.objects.get(id=uuid_member)
            except User.DoesNotExist:
                return JsonResponse({'error': 'User not found with id:' + member}, status=404)
            if uuid_member == group.admin.id:
                return JsonResponse({'error': 'Admins cannot delete themselves'}, status=404)
            if userX.id  in [member.id for member in group.members.all()]:
                group.members.remove(member)
            else:
                return JsonResponse({'error': 'User not in group'}, status=400)
        group.save()
        for member in group.members.all():
            if str(member.id) == str(request.user.id):
                continue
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
            channel_layer = get_channel_layer()
            chat_group_name = f"user_{member.id}"
            if chat_group_name:
                # Send the message to the specific user (receiver)
                async_to_sync(channel_layer.group_send)(
                    chat_group_name,
                    {
                        "type": "group.updated",  # Message type, define in your consumer
                        "action":"updated",
                        "data": group_data  # The actual message data
                    }
                )
        for member in body['members']:
            group_data = {
                'id': str(group.id)
            }
            channel_layer = get_channel_layer()
            chat_group_name = f"user_{member}"
            async_to_sync(channel_layer.group_send)(
                chat_group_name,
                {
                    "type": "group.updated",  # Message type, define in your consumer
                    "action": "deleted",
                    "data": group_data  # The actual message data
                }
            )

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

        return JsonResponse({
            'group_data': group_data,
        }, status=200)
    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def deleteNotifications(request):
    body = json.loads(request.body)
    notIds = body['notIds']
    if request.method == 'DELETE':
        notifications = Notification.objects.filter(id__in=notIds,receiver=request.user.id)
        if not notifications.exists():
            return JsonResponse({'error': 'Some notifications not found or not yours ot delete'}, status=404)
        notifications.delete()

        updatedNots = Notification.objects.filter(receiver=request.user.id)

        notif_list = []
        if (len(updatedNots) > 0):
            for notification in updatedNots:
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

        return JsonResponse({'notifications': notif_list}, status=200)

    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def deleteCalls(request):
    body = json.loads(request.body)
    callIdsAndTypes = body['callIdsAndTypes']

    call_ids = [item['id'] for item in callIdsAndTypes]
    print(callIdsAndTypes,54)

    if request.method == 'DELETE':
        calls = Call.objects.filter(id__in=call_ids)
        if not calls.exists():
            return JsonResponse({'error': 'Some calls not found '}, status=404)
        calls.delete()

        for call in callIdsAndTypes:
            if call.get('receiverId'):
                emitSocketMessage(call.get('receiverId'),'message.update',{'callId':call.get('id')},'deleteCall')
            elif call.get('groupId'):
                try:
                    group = Group.objects.get(id=call['groupId'])
                except Group.DoesNotExist:
                    print('Group not found')
                for member in group.members.all():
                    emitSocketMessage(member.id,'message.update',{'callId':call.get('id')},'deleteCall')

        return JsonResponse({'callsToDelete': call_ids}, status=200)

    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)


def makeNotificationsRead(request):
    body = json.loads(request.body)
    notIds = body['notIds']
    if request.method == 'PUT':
        notifications = Notification.objects.filter(id__in=notIds,receiver=request.user.id)
        if not notifications.exists():
            return JsonResponse({'error': 'Some notifications not found or not yours ot delete'}, status=404)
        notifications.update(is_read=True)

        updatedNots = Notification.objects.filter(receiver=request.user.id)

        notif_list = []
        if (len(updatedNots) > 0):
            for notification in updatedNots:
                sender = toJson(notification.sender, notification.sender)
                receiver = toJson(notification.receiver, notification.receiver)
                notif_data = {
                    'id': str(notification.id),
                    'is_read':notification.is_read,
                    'type':notification.type,
                    'sender': sender,
                    'receiver': receiver,
                    'message': notification.message,
                    'created_at': notification.created_at.isoformat()
                }
                notif_list.append(notif_data)

        return JsonResponse({'notifications': notif_list}, status=200)

    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)


def editGroup(request,groupId):
    user = request.user
    if request.method == 'POST':
        try:
            uuid_groupId = uuid.UUID(groupId)
        except ValueError:
            return JsonResponse({'error': 'Invalid Group Id'}, status=404)
        try:
            group = Group.objects.get(id=uuid_groupId)
            if not group.members.filter(id=user.id).exists():
                return JsonResponse({'error': 'Unauthorized !! Not Part Of the Group'}, status=404)
        except Group.DoesNotExist:
            return JsonResponse({'error': 'Group not found'}, status=404)
        name = request.POST.get("name")
        wallpaper = request.FILES.get("wallpaper")
        image = request.FILES.get("image")
        remWall = request.POST.get('rem-wall')
        remImg = request.POST.get('rem-img')
        wallpaper_gradient = request.POST.get('wallpaper_gradient')

        if group.name == name and not wallpaper and not image and not remWall and not remImg and not wallpaper_gradient:
            return JsonResponse({'error': 'Nothing to update'}, status=400)

        if not name and not wallpaper and not image and not remWall and not remImg and not wallpaper_gradient:
            return JsonResponse({'error': 'Missing fields'}, status=400)

        if name:
            if len(name) > 50:
                return JsonResponse({'error': 'Name too long'}, status=400)
            group.name = name

        if remWall and remWall == 'remove':
            group.wallpaper = None
            if group.cloudinary_id_wall:
                cloudinary.uploader.destroy(group.cloudinary_id_wall,resource_type='image')


        if remImg and remImg == 'remove':
            group.image = None
            if group.cloudinary_id_image:
                cloudinary.uploader.destroy(group.cloudinary_id_iamge,resource_type='image')


        if wallpaper:
            if group.cloudinary_id_wall:
                cloudinary.uploader.destroy(group.cloudinary_id_wall,resource_type='image')
            uploaded = upload_large(wallpaper,resource_type='auto')
            if (wallpaper.size / 1024 / 1024 ) > 10:
                return JsonResponse({'error': 'Wallpaper must be less than 10 MB'}, status=400)
            group.wallpaper = uploaded['secure_url']
            cloudinary_id=uploaded['public_id']
            group.cloudinary_id_wall = cloudinary_id
            group.wallpaper_gradient = ''

        if image:
            if group.cloudinary_id_image:
                cloudinary.uploader.destroy(group.cloudinary_id_iamge,resource_type='image')

            uploaded = upload_large(image,resource_type='auto')
            if (image.size / 1024 / 1024 ) > 5:
                return JsonResponse({'error': 'Image must be less than 5 MB'}, status=400)
            group.image = uploaded['secure_url']
            cloudinary_id = uploaded['public_id']
            group.cloudinary_id_image = cloudinary_id

        if wallpaper_gradient:
            group.wallpaper_gradient = wallpaper_gradient
            group.wallpaper = ''

        group.save()

        for member in group.members.all():
            if str(member.id) == str(request.user.id):
                continue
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

            emitSocketMessage(member.id,'group.updated',group_data,'updated')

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

        return JsonResponse({
            'group_data': group_data,
        }, status=200)

    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def pinGroup(request,groupId):
    user = request.user
    if request.method == 'PUT':
        try:
            uuid_groupId = uuid.UUID(groupId)
        except ValueError:
            return JsonResponse({'error': 'Invalid Group Id'}, status=404)
        try:
            group = Group.objects.get(id=uuid_groupId)
        except Group.DoesNotExist:
            return JsonResponse({'error': 'Group not found'}, status=404)
        if not group.members.filter(id=user.id).exists():
            return JsonResponse({'error': 'Unauthorized !! Not Part Of the Group'}, status=404)

        if str(request.user.id) in list(group.is_pinned):
            return JsonResponse({'error': 'Group  already pinned'}, status=409)

        group.is_pinned.append(str(request.user.id))
        group.save()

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

        return JsonResponse({
            'group_data': group_data,
        }, status=200)

    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def unPinGroup(request,groupId):
    user = request.user
    if request.method == 'PUT':
        try:
            uuid_groupId = uuid.UUID(groupId)
        except ValueError:
            return JsonResponse({'error': 'Invalid Group Id'}, status=404)
        try:
            group = Group.objects.get(id=uuid_groupId)
        except Group.DoesNotExist:
            return JsonResponse({'error': 'Group not found'}, status=404)
        if not group.members.filter(id=user.id).exists():
            return JsonResponse({'error': 'Unauthorized !! Not Part Of the Group'}, status=404)
        if str(request.user.id) not in list(group.is_pinned):
            return JsonResponse({'error': 'Group  already unpinned'}, status=409)


        group.is_pinned.remove(str(request.user.id))
        group.save()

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

        return JsonResponse({
            'group_data': group_data,
        }, status=200)

    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def archiveGroup(request,groupId):
    user = request.user
    if request.method == 'PUT':
        try:
            uuid_groupId = uuid.UUID(groupId)
        except ValueError:
            return JsonResponse({'error': 'Invalid Group Id'}, status=404)
        try:
            group = Group.objects.get(id=uuid_groupId)
        except Group.DoesNotExist:
            return JsonResponse({'error': 'Group not found'}, status=404)
        if not group.members.filter(id=user.id).exists():
            return JsonResponse({'error': 'Unauthorized !! Not Part Of the Group'}, status=404)

        if str(request.user.id) in list(group.is_archived):
            return JsonResponse({'error': 'Group  already archived'}, status=409)


        group.is_archived.append(str(request.user.id))
        group.save()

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

        return JsonResponse({
            'group_data': group_data,
        }, status=200)

    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def restoreGroup(request,groupId):
    user = request.user
    if request.method == 'PUT':
        try:
            uuid_groupId = uuid.UUID(groupId)
        except ValueError:
            return JsonResponse({'error': 'Invalid Group Id'}, status=404)
        try:
            group = Group.objects.get(id=uuid_groupId)
        except Group.DoesNotExist:
            return JsonResponse({'error': 'Group not found'}, status=404)
        if not group.members.filter(id=user.id).exists():
            return JsonResponse({'error': 'Unauthorized !! Not Part Of the Group'}, status=404)

        if str(request.user.id) not in list(group.is_archived):
            return JsonResponse({'error': 'Group  already restored'}, status=409)

        group.is_archived.remove(str(request.user.id))
        group.save()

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

        return JsonResponse({
            'group_data': group_data,
        }, status=200)

    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def changeConvWallpaper(request):
    user = request.user
    if request.method == 'POST':
        convId = request.GET.get('convId')
        print(convId)
        try:
            uuid_convId = uuid.UUID(convId)
        except ValueError:
            return JsonResponse({'error': 'Invalid Group Id'}, status=404)
        try:
            conv = Conversation.objects.get(id=uuid_convId)
            if not conv.participants.filter(id=user.id).exists():
                return JsonResponse({'error': 'Unauthorized !! Not Part Of the Conversation'}, status=404)
        except Conversation.DoesNotExist:
            return JsonResponse({'error': 'Conversation not found'}, status=404)
        wallpaper = request.FILES.get("wallpaper")
        wallpaper_gradient = request.POST.get("wallpaper_gradient")
        remWall = request.POST.get('rem-wall')

        if not wallpaper and  not remWall and not wallpaper_gradient:
            return JsonResponse({'error': 'Missing fields'}, status=400)


        if remWall and remWall == 'remove':
            if conv.cloudinary_id:
                cloudinary.uploader.destroy(conv.cloudinary_id,resource_type='image')
            conv.wallpaper = None

        if wallpaper:
            if conv.cloudinary_id:
                cloudinary.uploader.destroy(conv.cloudinary_id,resource_type='image')
            uploaded = upload_large(wallpaper,resource_type='auto')
            
            if (wallpaper.size / 1024 / 1024 ) > 10:
                return JsonResponse({'error': 'Wallpaper must be less than 10 MB'}, status=400)
            conv.wallpaper = uploaded['secure_url']
            conv.wallpaper_gradient = ''
            cloudinary_id = uploaded['public_id']
            conv.cloudinary_id = cloudinary_id
        if wallpaper_gradient:
            conv.wallpaper_gradient = wallpaper_gradient
            conv.wallpaper = ''

        conv.save()

        participants = [toJson(user, user) for user in conv.participants.all()]

        conv_data = {
            'id': str(conv.id),
            'participants': participants,
            'is_pinned': conv.is_pinned,
            'is_archived': conv.is_archived,
            'wallpaper': conv.wallpaper.url if conv.wallpaper else None,
            'wallpaper_gradient': conv.wallpaper_gradient,
            'created_at': conv.created_at.isoformat()
        }
        receiver = next((u for u in participants if u['id'] != str(user.id)))
        channel_layer = get_channel_layer()
        chat_group_name = f"user_{receiver['id']}"

        async_to_sync(channel_layer.group_send)(
            chat_group_name,
            {
                'type': 'update.conversations',
                'action': 'updated',
                'data': conv_data
            })


        return JsonResponse(conv_data, status=200)

    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def deleteGroup(request,groupId):
    user = request.user
    if request.method == 'DELETE':
        try:
            uuid_groupId = uuid.UUID(groupId)
        except ValueError:
            return JsonResponse({'error': 'Invalid Group Id'}, status=404)
        try:
            group = Group.objects.get(id=uuid_groupId)
        except Group.DoesNotExist:
            return JsonResponse({'error': 'Group not found'}, status=404)

        if group.members.filter(id=user.id).exists():
            if str(user.id) != str(group.admin.id):
                return JsonResponse({'error': 'Only Admin Can delete the group'}, status=400)

            for member in group.members.all():
                if str(member.id) == str(request.user.id):
                    continue
                group_data = {
                    'id': str(groupId),
                }
                emitSocketMessage(member.id,'group.updated',group_data,'deleted')
            group.delete()

            Message.objects.filter(groupId=groupId).delete()

            return JsonResponse({
                'groupId': str(groupId),
            }, status=200)

        else:
            return JsonResponse({'error': 'Unauthorized not part of the group'}, status=404)

    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def blockUser(request,userId):
    user = request.user
    if request.method == 'POST':
        try:
            uuid_userId = uuid.UUID(userId)
        except ValueError:
            return JsonResponse({'error': 'Invalid User Id'}, status=404)
        if user.id == uuid_userId:
            return JsonResponse({'error': "You can't block yourself"}, status=404)
        try:
            userToBlock = User.objects.get(id=uuid_userId)
        except User.DoesNotExist:
            return JsonResponse({'error': 'User not found'}, status=404)
        if user.blocked_users.filter(id=userToBlock.id):
            return JsonResponse({'error': 'User is already blocked'}, status=400)
        user.friends.remove(userToBlock.id)
        userToBlock.friends.remove(user.id)
        userToBlock.save()
        user.blocked_users.add(userToBlock.id)
        user.save()

        groups = Group.objects.filter(members__id=userToBlock.id)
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
            for member in group.members.all():

                emitSocketMessage(member.id, 'group.updated', group_data, 'updated')

        try:
            receiverObj = User.objects.get(id=userId)
            senderObj = User.objects.get(id=user.id)
        except User.DoesNotExist:
            return JsonResponse({'error': 'Invalid sender or receiver'}, status=404)

        notification = Notification.objects.create(
            message=f'{user.fullname} blocked you',
            receiver=receiverObj,
            sender=senderObj,
            type='user'
        )
        recJson = toJson(receiverObj, receiverObj)
        senJson = toJson(senderObj, senderObj)
        notificationJson = {
            'id': str(notification.id),
            'message': notification.message,
            'receiver': recJson,
            'type':notification.type,
            'is_read':notification.is_read,
            'sender': senJson,
            'created_at': notification.created_at.isoformat()
        }

        emitSocketMessage(userId, 'send.notification', {'notification': notificationJson})
        updatedUserToBlock = toJson(userToBlock,userToBlock)
        emitSocketMessage(userId,'user.updated.basic',updatedUserToBlock)
        updatedUser = toJson(user,user)
        try:
            conversation = Conversation.objects.filter(participants=userToBlock.id).filter(participants=user.id).first()
        except Conversation.DoesNotExist:
            print('Conversation not found')
        if conversation:
            convId = conversation.id
            emitSocketMessage(userId,'update.conversations',{'convId': str(convId)},'deleted')
            conversation.delete()
            return JsonResponse({'user':updatedUser,'convId':convId}, status=200)

        return JsonResponse({'user':updatedUser}, status=200)
    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def unBlockUser(request,userId):
    user = request.user
    if request.method == 'POST':
        try:
            uuid_userId = uuid.UUID(userId)
        except ValueError:
            return JsonResponse({'error': 'Invalid User Id'}, status=404)
        if user.id == uuid_userId:
            return JsonResponse({'error': "You can't unblock yourslef"}, status=404)
        try:
            userToUnBlock = User.objects.get(id=uuid_userId)
        except User.DoesNotExist:
            return JsonResponse({'error': 'User not found'}, status=404)
        if not user.blocked_users.filter(id=userToUnBlock.id):
            return JsonResponse({'error': 'User unblocked already'}, status=400)
        user.blocked_users.remove(userToUnBlock.id)
        user.save()

        groups = Group.objects.filter(members__id=userToUnBlock.id)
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
            for member in group.members.all():
                emitSocketMessage(member.id, 'group.updated', group_data, 'updated')
        try:
            receiverObj = User.objects.get(id=userId)
            senderObj = User.objects.get(id=user.id)
        except User.DoesNotExist:
            return JsonResponse({'error': 'Invalid sender or receiver'}, status=404)

        notification = Notification.objects.create(
            message=f'{user.fullname} unblocked you',
            receiver=receiverObj,
            sender=senderObj,
            type='user'
        )
        recJson = toJson(receiverObj, receiverObj)
        senJson = toJson(senderObj, senderObj)
        notificationJson = {
            'id': str(notification.id),
            'message': notification.message,
            'receiver': recJson,
            'type':notification.type,
            'is_read':notification.is_read,
            'sender': senJson,
            'created_at': notification.created_at.isoformat()
        }
        emitSocketMessage(userId, 'send.notification', {'notification': notificationJson})
        updatedUser = toJson(user,user)

        return JsonResponse(updatedUser, status=200)
    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def markMessageAsRead(request, messageId, mediaId=None):
    user = request.user
    if request.method == 'POST':
        try:
            message = Message.objects.get(id=messageId)
        except Message.DoesNotExist:
            return JsonResponse({'error': 'Message not found'}, status=404)

        if message.groupId:
            try:
                group = Group.objects.get(id=message.groupId)
            except Group.DoesNotExist:
                # Proper return on failure to find group
                return JsonResponse({'error': 'Group not found'}, status=404)
            if request.user not in group.members.all():
                return JsonResponse({'error': 'You can react only to your messages'}, status=404)
        if message.conversationId:
            try:
                conversation = Conversation.objects.get(id=message.conversationId)
            except Conversation.DoesNotExist:
                return JsonResponse({'error': 'Conversation not found'}, status=404)
            if request.user not in conversation.participants.all():
                return JsonResponse({'error': 'You can react only to your messages'}, status=400)

        if not mediaId:
            try:
                if not message.is_read:
                    message.is_read = timezone.now()
                    message.save()
            except Message.DoesNotExist:
                return JsonResponse({'error': 'Message not found'}, status=404)
        else:
            try:
                media = MessageMedia.objects.get(id=mediaId)
            except MessageMedia.DoesNotExist:
                # Proper return on failure to find media
                return JsonResponse({'error': 'Media not found'}, status=404)

            if not media.is_read:
                media.is_read = timezone.now()
                media.save()

        # Prepare response data
        sender = toJson(message.sender, message.sender)
        receiver = toJson(message.receiver, message.receiver) if message.receiver else None

        msg_data = {
            'id': str(message.id),
            'sender': sender,
            'receiver': receiver,
            'is_read': message.is_read.isoformat() if message.is_read else '',
            'is_pinned': message.is_pinned,
            'message': message.message,
            'reactions': [
                {
                    'user_id': str(reaction.user_id.id),
                    'reaction_type': reaction.reaction_type
                }
                for reaction in Reaction.objects.filter(message=message)
            ],
            'created_at': message.created_at.isoformat(),
        }

        media_items = MessageMedia.objects.filter(messageId=message.id)
        media_list = [{
            'id': str(m.id),
            'media_name': m.media_name,
            'media_type': m.media_type,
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

        # Add conversation/group context
        if message.conversationId:
            msg_data['conversationId'] = str(message.conversationId)
        elif message.groupId:
            msg_data['groupId'] = str(group.id)

        # Emit socket updates
        if message.conversationId:
            emitSocketMessage(message.sender.id, 'message.update', msg_data, 'updated')
            return JsonResponse({
                'msg_data': msg_data,
                'receiverId':str(message.receiver.id)
            }, status=200)
        elif message.groupId:
            for member in group.members.all():
                if str(member.id) != str(user.id):
                    emitSocketMessage(member.id, 'message.update', msg_data, 'updated')
                    return JsonResponse({
                        'msg_data': msg_data,
                        'groupId': str(group.id)
                    }, status=200)

        # Convert user data to normal and return

    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def pinMessage(request,messageId,mediaId = None):
    user = request.user
    if request.method == 'POST':
        message = Message.objects.get(id=messageId)
        if not message:
            return JsonResponse({'error': 'Access restricted'}, status=404)

        if message.groupId:
            try:
                group = Group.objects.get(id=message.groupId)
            except Group.DoesNotExist:
                # Proper return on failure to find group
                return JsonResponse({'error': 'Group not found'}, status=404)
            if request.user not in group.members.all():
                return JsonResponse({'error': 'You can react only to your messages'}, status=404)
        if message.conversationId:
            try:
                conversation = Conversation.objects.get(id=message.conversationId)
            except Conversation.DoesNotExist:
                return JsonResponse({'error': 'Conversation not found'}, status=404)
            if request.user not in conversation.participants.all():
                return JsonResponse({'error': 'You can react only to your messages'}, status=400)

        if not mediaId:
            try:
                message = Message.objects.get(id=messageId)
                message.is_pinned = True
                message.save()

                sender = toJson(message.sender, message.sender)
                receiver = toJson(message.receiver, message.receiver) if message.receiver else None

                msg_data = {
                    'id': str(message.id),
                    'sender': sender,
                    'receiver': receiver,
                    'is_read': message.is_read.isoformat() if message.is_read else '',
                    'is_pinned': message.is_pinned,
                    'message': message.message,
                    'reactions': [
                        {
                            'user_id': str(reaction.user_id.id),
                            'reaction_type': reaction.reaction_type
                        }
                        for reaction in Reaction.objects.filter(message=message)
                    ],
                    'created_at': message.created_at.isoformat(),
                }

                media_items = MessageMedia.objects.filter(messageId=message.id)
                media_list = [{
                    'id': str(m.id),
                    'media_name': m.media_name,
                    'media_type': m.media_type,
                    'is_pinned': m.is_pinned,
                    'is_read': m.is_read.isoformat() if m.is_read else '',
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

                if message.conversationId:
                    msg_data['conversationId'] = str(message.conversationId)
                elif message.groupId:
                    msg_data['groupId'] = str(group.id)


                    # Emit socket updates
                if message.conversationId:
                    if message.sender.id == request.user.id:
                        recID = message.receiver.id
                    else:
                        recID = message.sender.id
                    emitSocketMessage(recID, 'message.update', msg_data, 'updated')
                    return JsonResponse({
                        'msg_data': msg_data,
                        'receiverId': str(recID)
                    }, status=200)
                elif message.groupId:
                    for member in group.members.all():
                        if str(member.id) != str(user.id):
                            emitSocketMessage(member.id, 'message.update', msg_data, 'updated')
                    return JsonResponse({
                        'msg_data': msg_data,
                        'groupId': str(group.id)
                    }, status=200)

            except Message.DoesNotExist:
                return JsonResponse({'error': 'Message not found'}, status=404)
        else:
            try:
                media = MessageMedia.objects.get(id=mediaId)
                media.is_pinned = True
                media.save()

                sender = toJson(message.sender, message.sender)
                receiver = toJson(message.receiver, message.receiver) if message.receiver else None

                msg_data = {
                    'id': str(message.id),
                    'sender': sender,
                    'receiver': receiver,
                    'is_read': message.is_read.isoformat() if message.is_read else '',
                    'is_pinned': message.is_pinned,
                    'message': message.message,
                    'reactions': [
                        {
                            'user_id': str(reaction.user_id.id),
                            'reaction_type': reaction.reaction_type
                        }
                        for reaction in Reaction.objects.filter(message=message)
                    ],
                    'created_at': message.created_at.isoformat(),
                }

                media_items = MessageMedia.objects.filter(messageId=message.id)
                media_list = [{
                    'id': str(m.id),
                    'media_name': m.media_name,
                    'media_type': m.media_type,
                    'is_pinned': m.is_pinned,
                    'is_read': m.is_read.isoformat() if m.is_read else '',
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



                if message.conversationId:
                    msg_data['conversationId'] = str(message.conversationId)
                elif message.groupId:
                    msg_data['groupId'] = str(group.id)

                    # Emit socket updates
                if message.conversationId:
                    if message.sender.id == request.user.id:
                        recID = message.receiver.id
                    else:
                        recID = message.sender.id
                    emitSocketMessage(recID, 'message.update', msg_data, 'updated')
                    return JsonResponse({
                        'msg_data': msg_data,
                        'receiverId': str(recID)
                    }, status=200)
                elif message.groupId:
                    for member in group.members.all():
                        if str(member.id) != str(user.id):
                            emitSocketMessage(member.id, 'message.update', msg_data, 'updated')
                            return JsonResponse({
                                'msg_data': msg_data,
                                'groupId': str(group.id)
                            }, status=200)

            except MessageMedia.DoesNotExist:
                return JsonResponse({'error': 'Media not found'}, status=404)
    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def unPinMessage(request,messageId,mediaId = None):
    user = request.user
    if request.method == 'POST':
        message = Message.objects.get(id=messageId)
        if not message:
            return JsonResponse({'error': 'Access restricted'}, status=404)

        if message.groupId:
            try:
                group = Group.objects.get(id=message.groupId)
            except Group.DoesNotExist:
                # Proper return on failure to find group
                return JsonResponse({'error': 'Group not found'}, status=404)
            if request.user not in group.members.all():
                return JsonResponse({'error': 'You can react only to your messages'}, status=404)
        if message.conversationId:
            try:
                conversation = Conversation.objects.get(id=message.conversationId)
            except Conversation.DoesNotExist:
                return JsonResponse({'error': 'Conversation not found'}, status=404)
            if request.user not in conversation.participants.all():
                return JsonResponse({'error': 'You can react only to your messages'}, status=400)

        if not mediaId:
            try:
                message = Message.objects.get(id=messageId)
                message.is_pinned = False
                message.save()

                sender = toJson(message.sender, message.sender)
                receiver = toJson(message.receiver, message.receiver) if message.receiver else None

                msg_data = {
                    'id': str(message.id),
                    'sender': sender,
                    'receiver': receiver,
                    'is_read': message.is_read.isoformat() if message.is_read else '',
                    'is_pinned': message.is_pinned,
                    'message': message.message,
                    'reactions': [
                        {
                            'user_id': str(reaction.user_id.id),
                            'reaction_type': reaction.reaction_type
                        }
                        for reaction in Reaction.objects.filter(message=message)
                    ],
                    'created_at': message.created_at.isoformat(),
                }

                media_items = MessageMedia.objects.filter(messageId=message.id)
                media_list = [{
                    'id': str(m.id),
                    'media_name': m.media_name,
                    'media_type': m.media_type,
                    'is_pinned': m.is_pinned,
                    'is_read': m.is_read.isoformat() if m.is_read else '',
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

                if message.conversationId:
                    msg_data['conversationId'] = str(message.conversationId)
                elif message.groupId:
                    msg_data['groupId'] = str(group.id)


                    # Emit socket updates
                if message.conversationId:
                    if message.sender.id == request.user.id:
                        recID = message.receiver.id
                    else:
                        recID = message.sender.id
                    emitSocketMessage(recID, 'message.update', msg_data, 'updated')
                    return JsonResponse({
                        'msg_data': msg_data,
                        'receiverId': str(recID)
                    }, status=200)
                elif message.groupId:
                    for member in group.members.all():
                        if str(member.id) != str(user.id):
                            emitSocketMessage(member.id, 'message.update', msg_data, 'updated')
                            
                    return JsonResponse({
                        'msg_data': msg_data,
                        'groupId': str(group.id)
                    }, status=200)
            except Message.DoesNotExist:
                return JsonResponse({'error': 'Message not found'}, status=404)
        else:
            try:
                media = MessageMedia.objects.get(id=mediaId)
                media.is_pinned = False
                media.save()

                sender = toJson(message.sender, message.sender)
                receiver = toJson(message.receiver, message.receiver) if message.receiver else None

                msg_data = {
                    'id': str(message.id),
                    'sender': sender,
                    'receiver': receiver,
                    'is_read': message.is_read.isoformat() if message.is_read else '',
                    'is_pinned': message.is_pinned,
                    'message': message.message,
                    'reactions': [
                        {
                            'user_id': str(reaction.user_id.id),
                            'reaction_type': reaction.reaction_type
                        }
                        for reaction in Reaction.objects.filter(message=message)
                    ],
                    'created_at': message.created_at.isoformat(),
                }

                media_items = MessageMedia.objects.filter(messageId=message.id)
                media_list = [{
                    'id': str(m.id),
                    'media_name': m.media_name,
                    'media_type': m.media_type,
                    'is_pinned': m.is_pinned,
                    'is_read': m.is_read.isoformat() if m.is_read else '',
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



                if message.conversationId:
                    msg_data['conversationId'] = str(message.conversationId)
                elif message.groupId:
                    msg_data['groupId'] = str(group.id)

                    # Emit socket updates
                if message.conversationId:
                    if message.sender.id == request.user.id:
                        recID = message.receiver.id
                    else:
                        recID = message.sender.id
                    emitSocketMessage(recID, 'message.update', msg_data, 'updated')
                    return JsonResponse({
                        'msg_data': msg_data,
                        'receiverId': str(recID)
                    }, status=200)
                elif message.groupId:
                    for member in group.members.all():
                        if str(member.id) != str(user.id):
                            emitSocketMessage(member.id, 'message.update', msg_data, 'updated')
                            return JsonResponse({
                                'msg_data': msg_data,
                                'groupId': str(group.id)
                            }, status=200)

            except MessageMedia.DoesNotExist:
                return JsonResponse({'error': 'Media not found'}, status=404)
    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)



def leaveGroup(request,groupId):
    user = request.user
    if request.method == 'POST':
        try:
            groud_uuid = uuid.UUID(groupId)
        except ValueError:
            return JsonResponse({'error': 'Invalid Group Id'}, status=404)
        try:
            group = Group.objects.get(id=groud_uuid)
        except Group.DoesNotExist:
            return JsonResponse({'error': 'Group not found'}, status=404)
        list_mem = list(group.members.all())
        if len(list_mem)  == 1:
            for member in group.members.all():
                if str(member.id) == str(request.user.id):
                    continue
                group_data = {
                    'id': str(group.id),
                }
                emitSocketMessage(member.id,'group.updated',group_data,'deleted')

            group.delete()
            return JsonResponse({'groupId':groupId}, status=200)

        if(user.id == group.admin.id):
            group.members.remove(user)
            remaining_members = list(group.members.all())
            randomMember = random.choice(remaining_members)
            group.admin = randomMember
            group.save()

            for member in group.members.all():
                if str(member.id) == str(request.user.id):
                    continue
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
                emitSocketMessage(member.id,'group.updated',group_data,'updated')

            return JsonResponse({'groupId':groupId}, status=200)

        if group.members.filter(id=user.id).exists():
            group.members.remove(user)
            group.save()


            for member in group.members.all():
                if str(member.id) == str(request.user.id):
                    continue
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
                emitSocketMessage(member.id, 'group.updated', group_data, 'updated')

            return JsonResponse({'groupId': groupId}, status=200)
        else:
            return JsonResponse({'error': 'User  not in group'}, status=404)
    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def addFriend(request,userId):
    user = request.user
    if request.method == 'POST':
        try:
            userX = User.objects.get(id=userId)
        except User.DoesNotExist:
            return JsonResponse({'error': 'User not found'}, status=404)

        if userX in user.blocked_users.all():
            return JsonResponse({'error': 'Cannot add blocked user as friend'}, status=400)
        if user in userX.blocked_users.all():
            return JsonResponse({'error': 'Cannot add friend (User blocked you!!)'}, status=400)
        if userX in user.friends.all():
            return JsonResponse({'error':'User already added as friend'}, status=400)

        user.friends.add(userX)
        user.save()

        try:
            receiverObj = User.objects.get(id=userId)
            senderObj = User.objects.get(id=user.id)
        except User.DoesNotExist:
            return JsonResponse({'error': 'Invalid sender or receiver'}, status=404)

        conversation = Conversation.objects.filter(participants=user).filter(participants=userX).first()
        if not conversation:
            conversation = Conversation.objects.create()
            conversation.participants.add(userX, user)
            conversation.save()
            participants = [toJson(user, user) for user in conversation.participants.all()]
            conv_data = {
                'id': str(conversation.id),
                'participants': participants,
                'is_pinned': conversation.is_pinned,
                'is_archived': conversation.is_archived,
                'wallpaper': conversation.wallpaper.url if conversation.wallpaper else None,
                'wallpaper_gradient': conversation.wallpaper_gradient,
                'created_at': conversation.created_at.isoformat()
            }
            emitSocketMessage(userId, 'update.conversations', conv_data, 'created')

            notification = Notification.objects.create(
                message=f'{user.fullname} added you as friend',
                receiver=receiverObj,
                sender=senderObj,
                type='user'
            )
            recJson = toJson(receiverObj, receiverObj)
            senJson = toJson(senderObj, senderObj)
            notificationJson = {
                'id': str(notification.id),
                'message': notification.message,
                'receiver': recJson,
                'type':notification.type,
                'is_read':notification.is_read,
                'sender': senJson,
                'created_at': notification.created_at.isoformat()
            }

            if userId != request.user.id:
                emitSocketMessage(userId, 'send.notification', {'notification': notificationJson})
            updatedUser = toJson(user, user)

            return JsonResponse({'user': updatedUser, 'conv_data': conv_data},status=200)



        notification = Notification.objects.create(
            message=f'{user.fullname} added you as friend',
            receiver=receiverObj,
            sender=senderObj,
            type='user'
        )
        recJson = toJson(receiverObj, receiverObj)
        senJson = toJson(senderObj, senderObj)
        notificationJson = {
            'id': str(notification.id),
            'message': notification.message,
            'receiver': recJson,
            'type':notification.type,
            'is_read':notification.is_read,
            'sender': senJson,
            'created_at': notification.created_at.isoformat()
        }

        if userId != request.user.id:
            emitSocketMessage(userId, 'send.notification', {'notification': notificationJson})
        updatedUser = toJson(user, user)
        data =  {'user': updatedUser}
        return JsonResponse(data, status=200)
    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def removeFriend(request,userId):
    user = request.user
    if request.method == 'POST':
        try:
            userX = User.objects.get(id=userId)
        except User.DoesNotExist:
            return JsonResponse({'error': 'User not found'}, status=404)

        if  userX not in user.friends.all():
            return JsonResponse({'error':'User is not your friend to remove!!'}, status=400)

        user.friends.remove(userX)
        user.save()
        try:
            receiverObj = User.objects.get(id=userId)
            senderObj = User.objects.get(id=user.id)
        except User.DoesNotExist:
            return JsonResponse({'error': 'Invalid sender or receiver'}, status=404)

        notification = Notification.objects.create(
            message=f'{user.fullname} removed you from  friends',
            receiver=receiverObj,
            sender=senderObj,
            type='user'
        )
        recJson = toJson(receiverObj, receiverObj)
        senJson = toJson(senderObj, senderObj)
        notificationJson = {
            'id': str(notification.id),
            'message': notification.message,
            'receiver': recJson,
            'type':notification.type,
            'is_read':notification.is_read,
            'sender': senJson,
            'created_at': notification.created_at.isoformat()
        }

        if userId != request.user.id:
            emitSocketMessage(userId, 'send.notification', {'notification': notificationJson})

        updatedUser = toJson(user, user)

        return JsonResponse({'user':updatedUser}, status=200)
    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def getLinkDetails(request):
    link = request.GET.get('link')
    if request.method != 'GET':
        return JsonResponse({'error': 'Invalid method'}, status=400)
    try:
        response = requests.get(link)
        soup = BeautifulSoup(response.content, 'html.parser')

        title = soup.title.string if soup.title else 'No Title Found'

        icon = None
        icon_link = soup.find('link', rel='icon')
        if icon_link and icon_link.get('href'):
            icon = icon_link.get('href')
        elif soup.find('link', rel='shortcut icon'):
            icon = soup.find('link', rel='shortcut icon')['href']

        if icon and not icon.startswith('http'):
            icon = urljoin(link, icon)

        return JsonResponse({
            'title': title,
            'icon': icon,
            'url': link
        }, status=200)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)

def getGroupById(request,groupId):
    if request.method != 'GET':
        return JsonResponse({'error': 'Invalid method'}, status=400)
    try:
        uuid_groupId = uuid.UUID(groupId)
    except ValueError:
        return JsonResponse({'error': 'Invalid groupId'}, status=400)
    try:
        group = Group.objects.get(id=uuid_groupId)
    except Group.DoesNotExist:
        return JsonResponse({'error': 'Group not found'}, status=404)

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
    return JsonResponse(group_data,status=200)


def getConversationById(request, convId):
    if request.method != 'GET':
        return JsonResponse({'error': 'Invalid method'}, status=400)
    try:
        uuid_convId = uuid.UUID(convId)
    except ValueError:
        return JsonResponse({'error': 'Invalid groupId'}, status=400)
    try:
        conv = Conversation.objects.get(id=uuid_convId)
    except Conversation.DoesNotExist:
        return JsonResponse({'error': 'Conversation not found'}, status=404)

    participants = [toJson(user, user) for user in conv.participants.all()]
    conv_data = {
        'id': str(conv.id),
        'participants': participants,
        'is_pinned': conv.is_pinned,
        'is_archived': conv.is_archived,
        'wallpaper': conv.wallpaper.url if conv.wallpaper else None,
        'wallpaper_gradient': conv.wallpaper_gradient,
        'created_at': conv.created_at.isoformat()
    }
    return JsonResponse(conv_data, status=200)


def getUsersBySearch(request,searchQuery):
    if request.method == 'GET':
        users = User.objects.annotate(lower_fullname=Lower('fullname')).filter(lower_fullname__icontains=searchQuery.lower())
        if not users.exists():
            return JsonResponse([],safe=False, status=200)
        usersJson = [toJson(user,user) for user in users]
        return JsonResponse(usersJson, safe=False,status=200)
    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

from datetime import datetime
def normalize_field(field_name, value):
    if value in ['', 'N/A', None]:
        return None
    
    if field_name == 'date_of_birth':
        try:
            return datetime.strptime(value, "%Y-%m-%d").date()
        except (ValueError, TypeError):
            return None
    
    if field_name == 'mobile':
        # Strip spaces and dashes so formats match
        return ''.join(ch for ch in value if ch.isdigit() or ch == '+')
    
    return value

def updateUserInfo(request):
    if request.method == 'POST':
        try:
            user = User.objects.get(id=request.user.id)
        except User.DoesNotExist:
            print('user not found')
        everyone_ids = request.POST.getlist('everyone_ids')
        fullname = request.POST.get('fullname')
        date_of_birth = request.POST.get('date_of_birth')
        profession = request.POST.get('profession')
        gender = request.POST.get('gender')
        mobile = request.POST.get('mobile')
        profile_pic = request.FILES.get('profile_pic')
        profile_pic_del = request.POST.get('profile_pic')
        if profile_pic_del == 'delete': 
            user.profile_pic = None

        
        if profile_pic:
            if user.cloudinary_id:
                cloudinary.uploader.destroy(conv.cloudinary_id,resource_type='image')
            uploaded = upload_large(profile_pic,resource_type='auto')
           
            cloudinary_id = uploaded['public_id']
            user.cloudinary_id = cloudinary_id
            user.profile_pic = uploaded['secure_url']
        fullname = normalize_field('fullname', fullname)
        date_of_birth = normalize_field('date_of_birth', date_of_birth)
        profession = normalize_field('profession', profession)
        gender = normalize_field('gender', gender)
        mobile = normalize_field('mobile', mobile)
        fields_to_update = {
            "fullname": fullname,
            "date_of_birth": date_of_birth,
            "profession": profession,
            "gender": gender,
            "mobile": mobile,
        }

        changed = False
        for field, value in fields_to_update.items():
            if value is not None and getattr(user, field) != value:
                setattr(user, field, value)
                changed = True

        if not changed and not profile_pic and profile_pic_del != 'delete':
            return JsonResponse({'error': 'Nothing to update'})

        if (fullname != '' and fullname != 'N/A') and fullname :
            user.fullname = fullname

        if (date_of_birth != '' and date_of_birth != 'N/A') and date_of_birth :
            user.date_of_birth = date_of_birth

        if (profession != '' and profession != 'N/A') and profession :
            user.profession = profession

        if (gender != '' and gender != 'N/A') and gender :
            user.gender = gender

        if (mobile != '' and mobile != 'N/A') and mobile :
            user.mobile = mobile

        user.save()

        try:
            receiverObj = User.objects.get(id=request.user.id)
            senderObj = User.objects.get(email=os.getenv('SYSTEM_EMAIL'))
        except User.DoesNotExist:
            return JsonResponse({'error': 'Invalid sender or receiver'}, status=404)

        notification = Notification.objects.create(
            message=f'Profile info updated',
            receiver=receiverObj,
            sender=senderObj,
            type='system'
        )
        recJson = toJson(receiverObj, receiverObj)
        senJson = toJson(senderObj, senderObj)
        notificationJson = {
            'id': str(notification.id),
            'message': notification.message,
            'receiver': recJson,
            'type':notification.type,
            'is_read':notification.is_read,
            'sender': senJson,
            'created_at': notification.created_at.isoformat()
        }

        emitSocketMessage(request.user.id, 'send.notification', {'notification': notificationJson})

        updatedUser = toJson(user,user)

        for id in everyone_ids:
            if str(id) == str(request.user.id):
                continue

            emitSocketMessage(id,'user.update',updatedUser,'isOther')


        return JsonResponse(updatedUser,safe=False,status=200)

    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)

def updateSetting(request):
    if request.method == 'POST':
        body = json.loads(request.body)
        try:
            userDB = User.objects.get(id=request.user.id)
        except User.DoesNotExist:
            return JsonResponse({'error': 'User not found'}, status=404)
        everyone_ids = body.get('everyone_ids',[])
        settings = body.get('settings',{})

        userDB.settings = settings
        userDB.save()

        updatedUser = toJson(userDB,userDB)

        try:
            receiverObj = User.objects.get(id=request.user.id)
            senderObj = User.objects.get(email=os.getenv('SYSTEM_EMAIL'))
        except User.DoesNotExist:
            return JsonResponse({'error': 'Invalid sender or receiver'}, status=404)


        notification = Notification.objects.create(
            message=f'Settings Updated',
            receiver=receiverObj,
            sender=senderObj,
            type='system'
        )
        recJson = toJson(receiverObj, receiverObj)
        senJson = toJson(senderObj, senderObj)
        notificationJson = {
            'id': str(notification.id),
            'message': notification.message,
            'receiver': recJson,
            'type':notification.type,
            'is_read':notification.is_read,
            'sender': senJson,
            'created_at': notification.created_at.isoformat()
        }

        emitSocketMessage(request.user.id, 'send.notification', {'notification': notificationJson})

        for id in everyone_ids:
            if str(id) == str(request.user.id):
                continue
            emitSocketMessage(id,'user.update',updatedUser,'isOther')



        return JsonResponse({'settings': userDB.settings}, status=200)
    else:
        return JsonResponse({'error': 'Invalid method'}, status=400)


def save_subscription(request):
    if request.method == "POST":
        data = json.loads(request.body)
        action = data['action']
        sub = data
        print(sub)
        if action == 'add':
            PushSubscription.objects.update_or_create(
                user=request.user,
                endpoint=sub["endpoint"],
                defaults={
                    "p256dh": sub["keys"]["p256dh"],
                    "auth": sub["keys"]["auth"],
                },
            )
            return JsonResponse({"status": "saved"})
        else:
            PushSubscription.objects.get(user=request.user).delete()
            return JsonResponse({'status':'unsaved'})

