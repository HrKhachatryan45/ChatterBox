# import os
# from redis.exceptions import ConnectionError
# from django.utils import timezone
# from asgiref.sync import sync_to_async
# from django.core.asgi import get_asgi_application
# import socketio
# from socketio.asgi import ASGIApp
# import redis.asyncio as redis
# import logging
#
# os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'chat_app.settings')
#
# django_app = get_asgi_application()
#
# redis_uri = os.getenv('REDIS_URI')
# mgr = socketio.AsyncRedisManager(redis_uri)
# front_host_url = os.getenv('FRONT_HOST_URL')
# # Create socketio server
# sio = socketio.AsyncServer(cors_allowed_origins=[f"{front_host_url}"], async_mode='asgi',client_manager=mgr)
#
# redis_client = redis.from_url("redis://localhost:6379/0", decode_responses=True)
#
#
# REDIS_USER_SID_MAP = "user_sid_map"  # hash {user_id: sid}
#
# # connected_users = {}
#
# logger = logging.getLogger(__name__)
#
# @sync_to_async
# def update_user_last_login(user_id):
#     try:
#         from chat.models import User
#         user = User.objects.get(id=user_id)
#         user.last_login = timezone.now()
#         user.save()
#     except User.DoesNotExist:
#         logger.error(f"User {user_id} does not exist.")
#
#
# async def send_online_user_list():
#     try:
#         connected_users = await redis_client.hgetall(REDIS_USER_SID_MAP)
#         users = []
#         for key in connected_users:
#             users.append(key)
#         await sio.emit("onlineUsers",users)
#     except Exception as e:
#         logger.error(f"Error while emitting online users: {e}")
#
# @sio.event
# async def connect(sid, environ, auth):
#     user_id = auth.get('user_id')
#
#
#
#     if user_id:
#         await redis_client.hset(REDIS_USER_SID_MAP, user_id, sid)
#         # connected_users[user_id] = sid
#         logger.info(f" User {user_id} connected with sid {sid}")
#         await send_online_user_list()
#     else:
#         logger.info(f" No user_id provided for sid {sid}, disconnecting")
#         await sio.disconnect(sid)
#
# @sio.event
# async def disconnect(sid):
#     print(f" {sid} disconnected")
#     all_users = await redis_client.hgetall(REDIS_USER_SID_MAP)
#     for user_id, stored_sid in list(all_users.items()):
#         if stored_sid == sid:
#             await update_user_last_login(user_id)
#             # del connected_users[user_id]
#             await redis_client.hdel(REDIS_USER_SID_MAP, user_id)
#             logger.info(f" Removed user {user_id} from connected users")
#             await send_online_user_list()
#             break
#
# async def getReceiverSocketId(user_id):
#     try:
#         if user_id:
#             user_key = str(user_id)  # convert UUID to string for lookup
#             print(user_key,859562)
#             user = await redis_client.hget(REDIS_USER_SID_MAP, user_key)
#             return user
#     except ConnectionError as e:
#         logging.error(f"Redis connection error: {e}")
#         # Reconnect logic or error handling
#     except Exception as e:
#         logging.error(f"Error fetching user: {e}")
#
# async def updateReconnectedUser(user_id):
#     try:
#         from chat.models import User
#         from chat.utils import convertToNormalObj
#         user = User.objects.get(id=user_id)
#         userJson = convertToNormalObj(user, user)
#         sid = await getReceiverSocketId(user_id)
#         if sid:
#             await sio.emit('connectedUser', data=userJson, to=sid)
#     except Exception as e:
#         logger.error(f"Error while emitting connected user: {e}")
# # Combine ASGI apps: socketio under /socket.io path, Django as fallback
#
# application = ASGIApp(sio, django_app, socketio_path="/socket.io")
#
# @sio.event
# async def typing(sid,data):
#
#     userId = data.get('userId')
#     senderTypingId = ''
#     allUserIds = await redis_client.hgetall(REDIS_USER_SID_MAP)
#     for user_id, stored_sid in list(allUserIds.items()):
#         if stored_sid == sid:
#             senderTypingId = user_id
#
#     if userId == senderTypingId:
#         return
#
#     receiverSocketId = await getReceiverSocketId(userId)
#     if receiverSocketId :
#         await sio.emit('isTyping',data=senderTypingId, to=receiverSocketId)
#
#
# @sio.event
# async def typingGroup(sid,data):
#     members = data.get('members')
#     senderTypingId = ''
#     allUserIds = await redis_client.hgetall(REDIS_USER_SID_MAP)
#     for user_id, stored_sid in list(allUserIds.items()):
#         if stored_sid == sid:
#             senderTypingId = user_id
#     for memberID in members:
#         if memberID == senderTypingId:
#             continue
#         receiverSocketId = await getReceiverSocketId(memberID)
#         if receiverSocketId:
#             await sio.emit('isTyping', data=senderTypingId, to=receiverSocketId)

#
#
import os
from django.core.asgi import get_asgi_application
from channels.routing import ProtocolTypeRouter, URLRouter
from channels.auth import AuthMiddlewareStack
from channels.security.websocket import AllowedHostsOriginValidator
from chat.websockets import routing  # Make sure to import from the right place


os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'chat_app.settings')

django_app = get_asgi_application()



application = ProtocolTypeRouter({
    "http": django_app,
    "websocket": URLRouter(routing.websocket_urlpatterns)  # WebSocket URL routing

})