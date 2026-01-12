import datetime
import os
import uuid
import redis.asyncio as redis
from asgiref.sync import sync_to_async
import json
import logging
from channels.generic.websocket import AsyncWebsocketConsumer
from django.utils import timezone

redis_uri = os.getenv('REDIS_URI') or "redis://localhost:6379"

redis_client = redis.from_url(redis_uri, decode_responses=True)

REDIS_USER_SID_MAP = "user_sid_map"
REDIS_ACTIVE_CALLS = 'active_calls'

logger = logging.getLogger(__name__)


@sync_to_async
def get_group_members( groupId):
    try:
        from ..models import Group
        group = Group.objects.get(id=uuid.UUID(groupId))
        return list(group.members.all())
    except Group.DoesNotExist:
        print(f'Group {groupId} does not exist')
@sync_to_async
def create_new_group_call(hostId,groupId,type):
    try:
        from ..models import Call
        call = Call.objects.create(
            hostId=hostId,
            groupId=groupId,
            type=type
        )
        return str(call.id)

    except Exception as e:
        print(e)
@sync_to_async
def create_new_p2p_call(hostId, conversationId, type):
    try:
        from ..models import Call
        call = Call.objects.create(
            hostId=hostId,
            conversationId=conversationId,
            type=type
        )
        return str(call.id)
    except Exception as e:
        print(e)
@sync_to_async
def update_group_call(callId,status,duration):
    try:
        from ..models import Call
        call = Call.objects.get(id=uuid.UUID(callId))
        if status and not duration:
            call.status = status
            call.save()
        elif not status and duration:
            call.duration = duration
            call.save()
    except  Call.DoesNotExist:
        print(f'Call {callId} does not exist')
@sync_to_async
def get_call(callId):
    try:
        from ..models import Call
        call = Call.objects.get(id=uuid.UUID(callId))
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
        return  call_obj
    except Call.DoesNotExist:
        print(f'Group {callId} does not exist')

@sync_to_async
def create_conversation(senderId,receiverId):
    try:
        from ..models import Conversation,User
        from ..utils import toJson
        try:
            sender =  User.objects.get(id=senderId)
            receiver = User.objects.get(id=receiverId)
        except User.DoesNotExist:
            print('no users')

        conv = Conversation.objects.filter(
            participants=sender
        ).filter(
            participants=receiver
        ).first()

        if not conv:
            conv = Conversation.objects.create()
            conv.participants.add(sender, receiver)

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
        return conv_data
    except Exception as e:
        print(e)

class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        redis_user = await redis_client.hget(REDIS_USER_SID_MAP,self.scope['url_route']['kwargs']['id'])
        if  redis_user:
            logging.warning("Already connected to websocket removing it")
            await redis_client.hdel(REDIS_USER_SID_MAP, self.scope['url_route']['kwargs']['id'])
        print("Connected to websocket")
        self.user_id =  self.scope['url_route']['kwargs']['id']
        self.user_group_name = f"user_{self.user_id}"

        user = await self.getUserById(self.user_id)
        if user:  # Only send update if user is valid
            await self.channel_layer.send(self.channel_name, {
                "type": "user.update",
                'action':'isMe',
                "data": user
            })
        else:
            logger.error(f"Receiver ch")

        await self.channel_layer.group_add(
            self.user_group_name,
            self.channel_name
        )

        await self.accept()
        await redis_client.hset(REDIS_USER_SID_MAP, self.user_id, self.channel_name)
        logger.info(f"User {self.user_id} connected with channel name {self.channel_name}")
        await self.update_user_last_login()
        await self.send_online_user_list()

    async def disconnect(self, close_code):
        logger.info(f"User {self.user_id} disconnected")

        await self.channel_layer.group_discard(
            self.user_group_name,
            self.channel_name
        )

        try:
            await redis_client.hdel(REDIS_USER_SID_MAP, self.user_id)
        except Exception as e:
            logger.error(f"Error deleting user {self.user_id} from Redis: {e}")

        await self.update_user_last_login()
        await self.send_online_user_list()

    @sync_to_async
    def getUserById(self,user_id):
        from ..models import User
        from ..utils import convertToNormalObj

        if not user_id:
            logger.warning('No user_id found')
            return None
        try:
            user = User.objects.get(id=user_id)
            userJson = convertToNormalObj(user, user)
            return userJson
        except User.DoesNotExist:
            logger.error(f"No user with id {user_id} found")
            return None


    @sync_to_async
    def update_user_last_login(self):
        """Updates the user's last login time"""
        from ..models import User
        try:
            user = User.objects.get(id=self.user_id)
            user.last_login = timezone.now()
            user.save()

        except User.DoesNotExist:
            logger.error(f"User {self.user_id} does not exist.")

    async def send_online_user_list(self):
        """Send online user list"""
        try:
            all_users = await redis_client.hgetall(REDIS_USER_SID_MAP)
            users = list(all_users.keys())
            await self.broadcast_online_users(users)

        except Exception as e:
            logger.error(f"Error emitting online users list: {e}")

    async def broadcast_online_users(self, users):
        """Broadcast updated user list to all connected WebSockets"""
        for userId in users:
            receiver_channel = await self.getReceiverChannelName(userId)
            if receiver_channel:
                await self.channel_layer.send(receiver_channel, {
                    "type": "online.user.update",
                    "users": users
                })

            # user = await self.getUserById(userId)
            # print(user['last_login'],'hugo ')
            # if user:  # Only send update if user is valid
            #     await self.channel_layer.send(receiver_channel, {
            #         "type": "user.update",
            #         "data": user
            #     })
            # else:
            #     logger.error(f"Receiver channel for user {userId} not found.")

    async def getReceiverChannelName(self,userId):
        try:
            if userId:
                user_key = str(userId)
                channel_name = await redis_client.hget(REDIS_USER_SID_MAP, user_key)
                return channel_name
        except ConnectionError as e:
            logging.error(f"Redis connection error: {e}")
            # Reconnect logic or error handling
        except Exception as e:
            logging.error(f"Error fetching user: {e}")

    async def receive(self, text_data=None, bytes_data=None):
        text_data_json = json.loads(text_data)
        event = text_data_json.get('event')

        if event == 'typing':
            await self.isTyping(text_data_json)
        elif event == 'typingGroup':
            await self.isTypingGroup(text_data_json)
        elif event == 'initiate-call':
            await self.initiate_call(text_data_json)
        elif event == 'answer-call':
            await self.answer_call(text_data_json)
        elif event == 'reject-call':
            await self.reject_call(text_data_json)
        elif event == 'forward-ice-candidate':
            await self.forward_ice_candidate(text_data_json)
        elif event == 'hang-up':
            await self.hang_up_call(text_data_json)
        elif event == 'call-controls':
            await self.handle_controls(text_data_json)
        elif event == 'call-controls-group':
            await self.handle_controls_group(text_data_json)
        elif event == 'host-control':
            await self.handle_host_control(text_data_json)
        elif event == 'initiate-group-call':
            await self.initiate_group_call(text_data_json)
        elif event == 'group-call-answer':
            await self.group_call_answer(text_data_json)
        elif event == 'group-ice-candidate':
            await self.group_ice_candidate(text_data_json)
        elif event == 'participant-answer':
            await self.participant_answer(text_data_json)
        elif event == 'participant-offer':
            await self.participant_offer(text_data_json)
        elif event == 'participant-left-call':
            await self.participant_left_call(text_data_json)
        elif event == 'end-group-call':
            await self.end_group_call(text_data_json)
        elif event == 'current-group-call-get':
            await self.getCurrentGroupCall(text_data_json)
        elif event == 'create-conv':
            await self.create_conv(text_data_json)


    async def isTyping(self,data):
        logger.info('sender'+self.user_id)
        userId = data.get('userId')
        convId = data.get('convId')

        logger.info('receiver user Id' + userId)

        if str(userId) == str(self.user_id):
            return

        receiver_group_name = f"user_{userId}"
        # receiver_channel = await self.getReceiverChannelName(userId)
        if receiver_group_name:
            logger.info(receiver_group_name + 'sending to it')
            await self.channel_layer.group_send(receiver_group_name, {
                'type': 'typing.notification',
                'senderId': self.user_id,
                'convId': convId,
            })
        else:
            logger.error(f"Receiver channel not found: {receiver_group_name}")

    async def isTypingGroup(self,data):
        members = data.get('members')
        groupId = data.get('groupId','')
        for memberID in members:
            if memberID == self.user_id:
                continue
            receiver_group_name = f"user_{memberID}"

            # receiver_channel = await self.getReceiverChannelName(memberID)
            if receiver_group_name:
                logger.info(receiver_group_name + 'sending to it')
                await self.channel_layer.group_send(receiver_group_name, {
                    'type': 'typing.notification',
                    'senderId': self.user_id,
                    'groupId': groupId,
                })
            else:
                logger.error(f"Receiver channel not found: {receiver_group_name}")

    async def typing_notification(self, event):
        sender_id = event['senderId']
        group_id = event.get('groupId','')
        conv_id = event.get('convId','')
        # Send the typing notification to the receiver's WebSocket
        await self.send(text_data=json.dumps({
            'event': 'isTyping',
            'senderId': sender_id,
            'groupId':group_id,
            'convId':conv_id
        }))

    async def message_update(self, event):
        message = event['data']

        await self.send(text_data=json.dumps({
            'event': 'messageUpdated',
            'action':event['action'],
            'message': message
        }))

    async def user_update(self, event):
        data = event['data']
        # Send the typing notification to the receiver's WebSocket
        await self.send(text_data=json.dumps({
            'event': 'userUpdated',
            'action':event['action'],
            'user_data': data
        }))

    async def online_user_update(self, event):
        """Handle the online user list update"""
        users = event['users']  # Get the list of online users from the event

        # Send the updated user list to the WebSocket client
        await self.send(text_data=json.dumps({
            'event': 'onlineUsers',
            'onlineUsers': users
        }))

    async def update_conversations(self,event):
        conv = event['data']
        await self.send(text_data=json.dumps({
            'event': 'updateConversation',
            'action':event['action'],
            'conv_data': conv
        }))

    async def send_notification(self, event):
        notification = event['data']

        await self.send(text_data=json.dumps({
            'event': 'receiveNotification',
            'notification': notification
        }))

    async def message_updated(self, event):
        msg = event['data']  # Get the list of online users from the event
        await self.send(text_data=json.dumps({
            'event': 'messageUpdated',
            'msg_data': msg
        }))

    async def group_updated(self, event):
            group = event['data']  # Get the list of online users from the event

            await self.send(text_data=json.dumps({
                'event': 'groupUpdated',
                'action':event['action'],
                'group_data': group
            }))

    async def user_updated_basic(self,event):
        data = event['data']
        await self.send(text_data=json.dumps({
            'event': 'userUpdatedBasic',
            'action':event['action'],
            'user_data_basic': data
        }))

    async def initiate_call(self, data):
        receiver_id = data.get('receiver_id')
        offer = data.get('offer')
        conv_id = data.get('conv_id')
        call_type = data.get('call_type')

        if not conv_id:
            conversation = await create_conversation(self.user_id,receiver_id)
            await self.channel_layer.send(self.channel_name, {
                "type": "call.send",
                'action': 'convAdded',
                'data': conversation
            })

        callId = await create_new_p2p_call(self.user_id, conv_id or conversation['id'], call_type)

        receiver_channel = await self.getReceiverChannelName(receiver_id)
        if not conv_id:
            await self.channel_layer.send(receiver_channel, {
                "type": "call.send",
                'action': 'convAdded',
                'data': conversation
            })
        if receiver_channel:
            await redis_client.hset(REDIS_ACTIVE_CALLS, conv_id or conversation['id'], json.dumps({
                'id': callId,
                'host_id': self.user_id,
                'call_type': call_type,
            }))
            offer_data = {
                'sdp': offer.get('sdp'),
                'type': offer.get('type')
            }

            await self.channel_layer.send(receiver_channel, {
                "type": "call.send",
                'action': 'incomingCall',
                'data': {'caller_id': self.user_id,'offer':offer_data,'conv_id':conv_id or conversation['id']}
            })
        else:
            await update_group_call(callId, 'failure', None)
            await redis_client.hdel(REDIS_ACTIVE_CALLS, conv_id or conversation['id'])

            await self.channel_layer.send(self.channel_name, {
                "type": "call.send",
                'action': 'callError',
                'data': {'message':  'Not online'}
            })

    async def answer_call(self, data):
        receiver_id = data.get('receiver_id')
        answer = data.get('answer')
        conv_id = data.get('conv_id')

        caller_channel = await self.getReceiverChannelName(receiver_id)

        existing_data = await redis_client.hget(REDIS_ACTIVE_CALLS, conv_id)
        existing_data = json.loads(existing_data) if existing_data else {}

        if caller_channel:

            await self.channel_layer.send(caller_channel, {
                "type": "call.send",
                'action': 'answeredCall',
                'data': {'receiver_id': self.user_id,'answer':answer}  # The user initiating the call
            })
            await update_group_call(existing_data['id'],'success',None)

        else:
            # Handle case where the caller is not online
            await self.channel_layer.send(self.channel_name, {
                "type": "call.send",
                'action': 'callError',
                'data': {'message': 'Caller is not online'}
            })
            await update_group_call(existing_data['id'],'failure',None)


    async def reject_call(self,data):
        caller_id = data.get('caller_id')
        status = data.get('status')
        conv_id = data.get('conv_id')

        caller_channel = await self.getReceiverChannelName(caller_id)
        activeCall = await redis_client.hget(REDIS_ACTIVE_CALLS, conv_id)
        activeCall = json.loads(activeCall) if activeCall else {}
        await update_group_call(activeCall.id, 'failure', None)

        callToSend = await get_call(activeCall['id'])

        await redis_client.hdel(REDIS_ACTIVE_CALLS, conv_id)

        await self.channel_layer.send(self.channel_name, {
            "type": "call.send",
            'action': 'callUpdatedForSection',
            'data': callToSend
        })
        await self.channel_layer.send(caller_channel, {
            "type": "call.send",
            'action': 'callUpdatedForSection',
            'data': callToSend
        })

        if caller_channel:
            await self.channel_layer.send(caller_channel, {
                "type": "call.send",
                'action': 'rejectedCall',
                'data':{'receiver_id':self.user_id,'status':status}
            })
        else:
            await self.channel_layer.send(self.channel_name, {
                "type": "call.send",
                'action': 'callError',
                'data': {'message': 'Caller is not online'}
            })

    async def hang_up_call(self, data):
        receiver_id = data.get('receiver_id')
        caller_id = data.get('caller_id')
        duration = data.get('duration')
        conv_id = data.get('conv_id')

        activeCall = await redis_client.hget(REDIS_ACTIVE_CALLS, conv_id)
        activeCall = json.loads(activeCall) if activeCall else {}
        receiver_channel = await self.getReceiverChannelName(receiver_id)
        await update_group_call(activeCall['id'], None, duration)
        callToSend = await get_call(activeCall['id'])

        await redis_client.hdel(REDIS_ACTIVE_CALLS, conv_id)

        await self.channel_layer.send(self.channel_name, {
            "type": "call.send",
            'action': 'callUpdatedForSection',
            'data': callToSend
        })

        await self.channel_layer.send(receiver_channel, {
            "type": "call.send",
            'action': 'callUpdatedForSection',
            'data': callToSend
        })
        if receiver_channel:

            await self.channel_layer.send(receiver_channel, {
                'type': 'call.send',
                'action':'hangupCall',
                'data':{'receiver_id': receiver_id,'caller_id': caller_id}
            })

        else:
            await self.channel_layer.send(self.channel_name, {
                "type": "call.send",
                'action': 'callError',
                'data': {'message': 'Caller is not online'}
            })

    async def call_send(self,event):
        data = event['data']

        await self.send(text_data=json.dumps({
            'event': 'callUpdated',
            'action':event['action'],
            'call_data': data
        }))

    async def forward_ice_candidate(self, event):
        ice_candidate = event.get('ice_candidate')  # Extract the ICE candidate
        receiver_id = event.get('receiver_id')  # Extract receiver's user ID

        # Fetch the receiver's channel name from Redis (or other methods)
        receiver_channel = await self.getReceiverChannelName(receiver_id)
        if receiver_channel:
            # Send the ICE candidate to the specific receiver's channel
            await self.channel_layer.send(receiver_channel, {
                "type": "call.send",  # You can change this event name as needed
                "action":"receive_ice_candidate",
                "data": {'ice_candidate':ice_candidate,'sender_id': self.user_id},  # The ID of the user sending the candidate
            })
        else:
            logger.error(f"Receiver with ID {receiver_id} is not online or connected")

    async def handle_controls(self,event):
        value = event.get('value')
        action = event.get('action')
        receiver_id = event.get('receiver_id')

        receiver_channel = await self.getReceiverChannelName(receiver_id)

        if receiver_channel:
            await self.channel_layer.send(receiver_channel, {
                "type": "call.controls.send",  # You can change this event name as needed
                "action": action,
                "data": {'value':value},
                # The ID of the user sending the candidate
            })

    async def handle_controls_group(self,event):
        value = event.get('value')
        action = event.get('action')
        receiver_id = event.get('receiver_id')

        receiver_channel = await self.getReceiverChannelName(receiver_id)

        if receiver_channel:
            await self.channel_layer.send(receiver_channel, {
                "type": "call.controls.group.send",
                "action": action,
                "data": {'value':value},
            })

    async def handle_host_control(self,event):
        action = event.get('action')
        receiver_id = event.get('receiver_id')
        host_id = event.get('host_id')
        candidate_id = event.get('candidate_id')

        receiver_channel = await self.getReceiverChannelName(receiver_id)

        if receiver_channel:
            await self.channel_layer.send(receiver_channel, {
                "type": "call.controls.group.send",
                "action": action,
                "data": {
                    'value': {
                        'newHost_id': candidate_id,
                        'oldHost_id': host_id,
                    }
                },
            })

    async def call_controls_send(self,event):
        data = event['data']

        await self.send(text_data=json.dumps({
            'event': 'callControls',
            'action':event['action'],
            'call_control': data
        }))

    async def call_controls_group_send(self, event):
        data = event['data']

        await self.send(text_data=json.dumps({
            'event': 'callControlsGroup',
            'action': event['action'],
            'call_control': data
        }))

    async def initiate_group_call(self, data):
        group_id = data.get('group_id')
        host_id = data.get('host_id')
        call_type = data.get('call_type')
        receiver_id = data.get('receiver_id')
        offer = data.get('offer')
        failed = data.get('failed')

        callId = await create_new_group_call(host_id, group_id, call_type)

        if failed:
            await update_group_call(callId,'failure',None)
            await redis_client.hdel(REDIS_ACTIVE_CALLS, group_id)




        await redis_client.hset(REDIS_ACTIVE_CALLS,group_id,json.dumps({
            'id': callId,
            'host_id': host_id,
            'call_type': call_type,
            "offer": offer
        }))


        participant_channel = await self.getReceiverChannelName(receiver_id)
        if participant_channel:
            await self.channel_layer.send(participant_channel, {
                "type": "group.call.send",
                "action": "incomingGroupCall",
                "data": {
                    "group_id": group_id,
                    "host_id": host_id,
                    "call_type": call_type,
                    "offer": offer
                }
            })


    async def group_call_answer(self, data):
        group_id = data.get('group_id')
        host_id = data.get('host_id')
        answer = data.get('answer')
        answerer_id = self.user_id
        receiver_id = data.get('receiver_id', host_id)  # Default to host if not specified


        is_host_answer = receiver_id == host_id
        action = "groupCallAnswer" if is_host_answer else "participantAnswer"

        if is_host_answer:
            existing_data = await redis_client.hget(REDIS_ACTIVE_CALLS, group_id)
            existing_data = json.loads(existing_data) if existing_data else {}

            # Update only what you need
            existing_data.update({
                'duration': datetime.datetime.now().timestamp(),
                'membersLength' : 1,
            })

            await redis_client.hset(REDIS_ACTIVE_CALLS, group_id, json.dumps(existing_data))


        receiver_channel = await self.getReceiverChannelName(receiver_id)
        status = ''
        if receiver_channel:
            await self.channel_layer.send(receiver_channel, {
                "type": "group.call.send",
                "action": action,
                "data": {
                    "group_id": group_id,
                    "answerer_id": answerer_id,
                    "host_id": host_id,
                    "receiver_id": receiver_id,  # Explicitly state who this is for
                    "answer": answer
                }
            })

        existing_data = await redis_client.hget(REDIS_ACTIVE_CALLS, group_id)
        existing_data = json.loads(existing_data) if existing_data else {}
        existing_data.update({
            'membersLength' : existing_data.get('membersLength')  + 1,
        })
        await redis_client.hset(REDIS_ACTIVE_CALLS, group_id, json.dumps(existing_data))
        group_members = await get_group_members(group_id)
        for member in group_members:
            member_id = str(member.id)
            if member_id != answerer_id:
                member_channel = await self.getReceiverChannelName(member_id)
                if member_channel:
                    status = 'success'
                    await self.channel_layer.send(member_channel, {
                        "type": "group.call.send",
                        "action": "participantJoined",
                        "data": {
                            "group_id": group_id,
                            "user": {"id": answerer_id},
                            "is_new_peer": not is_host_answer
                        }
                    })
        if status == 'success':

            await update_group_call(existing_data['id'],'success',None)

    async def group_ice_candidate(self, data):
        group_id = data.get('group_id')
        sender_id = data.get('sender_id')
        receiver_id = data.get('receiver_id')  # Specific recipient
        candidate = data.get('candidate')

        # In star topology, ICE candidates only go between host and member
        recipient_channel = await self.getReceiverChannelName(receiver_id)
        if recipient_channel:
            await self.channel_layer.send(recipient_channel, {
                "type": "group.call.send",
                "action": "groupIceCandidate",
                "data": {
                    "group_id": group_id,
                    "sender_id": sender_id,
                    "candidate": candidate
                }
            })

    async def participant_left_call(self, data):
        group_id = data.get('group_id')
        participant_id = data.get('participant_id')

        existing_data = await redis_client.hget(REDIS_ACTIVE_CALLS, group_id)
        existing_data = json.loads(existing_data) if existing_data else {}
        existing_data.update({
            'membersLength': existing_data.get('membersLength') - 1,
        })
        await redis_client.hset(REDIS_ACTIVE_CALLS, group_id, json.dumps(existing_data))
        group_members = await get_group_members(group_id)
        for member in group_members:
            member_id = str(member.id)
            if member_id != participant_id:  # Don't notify self
                member_channel = await self.getReceiverChannelName(member_id)
                if member_channel:
                    await self.channel_layer.send(member_channel, {
                        "type": "group.call.send",
                        "action": "participantLeft",
                        "data": {
                            "group_id": group_id,
                            "participant_id": participant_id
                        }
                    })

    async def end_group_call(self, data):
        group_id = data.get('group_id')
        host_id = data.get('host_id')
        type = data.get('type')
        duration = data.get('duration')

        activeCall = await redis_client.hget(REDIS_ACTIVE_CALLS, group_id)
        activeCall = json.loads(activeCall) if activeCall else {}
        await update_group_call(activeCall['id'],None,duration)

        callToSend = await get_call(activeCall['id'])


        await redis_client.hdel(REDIS_ACTIVE_CALLS, group_id)
        group_members = data.get('members',[])
        for member in group_members:
            member_channel = await self.getReceiverChannelName(str(member))
            await self.channel_layer.send(member_channel, {
                "type": "group.call.send",
                'action': 'callUpdatedForSection',
                'data': callToSend
            })
            if member != host_id:
                if member_channel:
                    if type == 'endedInOutgoingCall':
                        await self.channel_layer.send(member_channel, {
                            "type": "group.call.send",
                            'action': 'callError',
                            'data': {'message': 'Call Ended By Host'}
                        })
                    else:

                        await self.channel_layer.send(member_channel, {
                            "type": "group.call.send",
                            "action": "groupCallEnded",
                            "data": {
                                "group_id": group_id,
                                "host_id": host_id
                            }
                        })
    async def participant_offer(self, data):
        group_id = data.get('group_id')
        sender_id = data.get('sender_id')
        receiver_id = data.get('receiver_id')
        offer = data.get('offer')

        # Forward offer to the intended recipient
        recipient_channel = await self.getReceiverChannelName(receiver_id)
        if recipient_channel:
            await self.channel_layer.send(recipient_channel, {
                "type": "group.call.send",
                "action": "participantOffer",
                "data": {
                    "group_id": group_id,
                    "sender_id": sender_id,
                    "offer": offer
                }
            })

    async def participant_answer(self, data):
        print('fe')
        group_id = data.get('group_id')
        sender_id = data.get('sender_id')  # Peer who sent the answer
        receiver_id = data.get('receiver_id')  # Peer who originally sent the offer
        answer = data.get('answer')

        # Forward answer to the peer who initiated the offer
        recipient_channel = await self.getReceiverChannelName(receiver_id)
        if recipient_channel:
            await self.channel_layer.send(recipient_channel, {
                "type": "group.call.send",
                "action": "participantAnswer",
                "data": {
                    "group_id": group_id,
                    "sender_id": sender_id,
                    "answer": answer
                }
            })

    async def getCurrentGroupCall(self,data):
        group_id = data.get('group_id')
        call = await redis_client.hget(REDIS_ACTIVE_CALLS, str(group_id))
        call = json.loads(call) if call else {}
        if not call or len(call) == 0:
            await self.channel_layer.send(self.channel_name, {
                "type": "group.call.send",
                "action": "activeGroupCall",
                "data": {
                        'activeCall': None,
                }
            })
            return
        activeCall = {
            'id': call.get('id',''),
            'hostId': call.get('host_id',''),
            'groupId': group_id,
            'type': call.get('call_type',''),
            'duration': call.get('duration',''),
            'memebersLength': call.get('membersLength',''),
            "offer": call.get('offer','')
        }

        await self.channel_layer.send(self.channel_name, {
            "type": "group.call.send",
            "action": "activeGroupCall",
            "data": {
                'activeCall': activeCall
            }
        })


    async def group_call_send(self, event):
        await self.send(text_data=json.dumps({
            'event': 'groupCallUpdate',
            'action': event['action'],
            'data': event['data']
        }))

    async def create_conv(self, data):
        receiver_id = data.get('receiver_id')
        conversation = await create_conversation(self.user_id, receiver_id)
        await self.channel_layer.send(self.channel_name, {
            "type": "message.update",
            'action': 'convAdded',
            'data': conversation
        })

        receiver_channel = await self.getReceiverChannelName(receiver_id)
        if receiver_channel:
            await self.channel_layer.send(receiver_channel, {
                "type": "message.update",
                'action': 'convAdded',
                'data': conversation
            })
