import os
import redis.asyncio as redis
from asgiref.sync import sync_to_async
import json
import logging
from channels.generic.websocket import AsyncWebsocketConsumer
from django.utils import timezone

redis_uri = os.getenv('REDIS_URI')

redis_client = redis.from_url(redis_uri, decode_responses=True)

REDIS_USER_SID_MAP = "user_sid_map"  # hash {user_id: sid}

logger = logging.getLogger(__name__)

class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        print(self.scope['url_route']['kwargs']['id'],88)
        redis_user = await redis_client.hget(REDIS_USER_SID_MAP,self.scope['url_route']['kwargs']['id'])
        print(redis_user)
        if  redis_user:
            logging.warning("Already connected to websocket removing it")
            await redis_client.hdel(REDIS_USER_SID_MAP, self.scope['url_route']['kwargs']['id'])
        print("Connected to websocket")
        self.user_id =  self.scope['url_route']['kwargs']['id']
        print(self.scope['url_route']['kwargs']['id'],8774)
        self.user_group_name = f"user_{self.user_id}"

        user = await self.getUserById(self.user_id)
        if user:  # Only send update if user is valid
            await self.channel_layer.send(self.channel_name, {
                "type": "user.update",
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
        """Handles the disconnection logic."""
        # if not hasattr(self, 'user_id'):
        #     logging.error("No user_id found, can't disconnect.")
        #     return
        logger.info(f"User {self.user_id} disconnected")

        # Ensure user entry is removed from Redis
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
            print(all_users,15)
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
                user_key = str(userId)  # convert UUID to string for lookup
                print(user_key, 859562)
                channel_name = await redis_client.hget(REDIS_USER_SID_MAP, user_key)
                return channel_name
        except ConnectionError as e:
            logging.error(f"Redis connection error: {e}")
            # Reconnect logic or error handling
        except Exception as e:
            logging.error(f"Error fetching user: {e}")

    async def receive(self, text_data=None, bytes_data=None):
        print(text_data,8748)
        text_data_json = json.loads(text_data)
        event = text_data_json.get('event')

        if event == 'typing':
            print('typing...')
            await self.isTyping(text_data_json)
        elif event == 'typingGroup':
            print('typingGroup...')
            await self.isTypingGroup(text_data_json)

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
        print('miamiau')
        print(event, 952956)
        message = event['data']

        # Log the channel name before sending the message
        print(f"Sending to channel: {self.channel_name}")

        await self.send(text_data=json.dumps({
            'event': 'messageUpdated',
            'action':event['action'],
            'message': message
        }))
        print("Message sent to the WebSocket")

    async def user_update(self, event):
        data = event['data']
        # Send the typing notification to the receiver's WebSocket
        await self.send(text_data=json.dumps({
            'event': 'userUpdated',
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
