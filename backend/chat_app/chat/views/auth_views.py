from django.core.exceptions import ValidationError
import pycountry
from ..utils import emitSocketMessage
from user_agents import parse
import uuid
import base64
from datetime import  datetime
from django.conf import settings
import os
from xhtml2pdf import pisa
import io
import pyotp
import qrcode
from django.template.loader import render_to_string
import tempfile, json
from django.contrib.auth.password_validation import validate_password
from django.utils import timezone
from django.views.decorators.http import require_POST
from pywebpush import webpush

from jwt import ExpiredSignatureError, InvalidTokenError
import os
import jwt
from django.contrib.auth.hashers import make_password
from django.http import JsonResponse,HttpResponse
from django.views.decorators.csrf import ensure_csrf_cookie
from ..serializers import RegisterSerializer,LoginSerializer
from django.contrib.auth.hashers import check_password
import  json
from ..models import User,Conversation,Message,MessageMedia,Group,Call,Notification,PushSubscription
from ..utils import generate_jwt, convertToNormalObj, sendEmail, decode_jwt, toJson
from ..email_templates.email_temaplates import Templates
from django.template import  loader
from django.contrib.auth.tokens import PasswordResetTokenGenerator
from django.utils.http import urlsafe_base64_encode,urlsafe_base64_decode
from django.utils.encoding import force_bytes
import requests


@ensure_csrf_cookie
def csrf_init(request):
    return JsonResponse({'message':'cookie sent'})

def register(request):
    if(request.method == 'POST'):
        data = json.loads(request.body)
        if not data.get('fullname') or not data.get('email') or not data.get('password'):
            return JsonResponse({'error':'Missing fields'},status=400)
        serializer = RegisterSerializer(data=data)
        if serializer.is_valid():
           if User.objects.filter(email=data['email']).exists():
                return JsonResponse({'error': 'Email already registered'},status=400)

           user =  User(
               fullname = data['fullname'],
               email = data['email'],
               password = make_password(data['password']),
               is_verified = False,
           )
           user.save()

           tokens = generate_jwt(str(user.id))

           user_data = convertToNormalObj(user,user)

           response = JsonResponse({'user_data':user_data,'access_token':tokens['access_token']}, status=200)
           link = os.getenv('HOST_URL') + '/auth/verify/' + tokens['access_token']
           sendEmail(user.email,Templates.EmailVerificationTemplate,user_data,link)

           response.set_cookie(
               key='jwt',
               value=tokens['refresh_token'],
               httponly=True,
               secure=False,
               samesite='Lax',
               max_age= 7 * 24 * 60 * 60
           )

           return JsonResponse({'message':'Verify your account through your email'},status=200)
        else:
            errors = serializer.errors
            if 'fullname' in errors:
                return JsonResponse({'error': errors['fullname'][0]},status=400)
            if 'email' in errors:
                return JsonResponse({'error':errors['email'][0]},status=400)
            if 'password' in errors:
                return JsonResponse({'error':errors['password'][0]},status=400)
    else:
        return JsonResponse({'error':'Invalid method'})

def registerGoogle(request):
    tokenObj = json.loads(request.body)
    access_token = tokenObj['access_token']
    if(request.method == 'POST'):
        if not access_token:
            return JsonResponse({'error':'Missing Access Token'},status=400)
        try:
            response = requests.get(url='https://www.googleapis.com/oauth2/v3/userinfo',headers={
                   'Authorization': f'Bearer {access_token}',
            })
            if response.status_code == 200:
                id_info = response.json()
            # id_info = verify_google_token_with_retry(token)
            # print(id_info, 5)
        except Exception as e:
            return JsonResponse({'error': str(e)},status=400)
        print(id_info,48)

        try:
            user = User.objects.get(email=id_info['email'])
            if(user):
                return JsonResponse({'error': "Account with this google already exists"}, status=400)
        except User.DoesNotExist:
            user = User(
                fullname=id_info['name'],
                email=id_info['email'],
                password="GOOGLE_AUTH",
                is_verified=True,
                profile_pic = id_info['picture'],
            )
            user.save()

            tokens = generate_jwt(str(user.id))

            user_data = convertToNormalObj(user,user)
            print(user_data)
            response = JsonResponse({'user':user_data,'access_token':tokens['access_token']}, status=200)
            response.set_cookie(
               key='jwt',
               value=tokens['refresh_token'],
               httponly=True,
               secure=False,
               samesite='Lax',
               max_age= 7 * 24 * 60 * 60
            )
            return response

    else:
        return JsonResponse({'error':'Invalid method'})

def loginGoogle(request):
    if request.method == 'POST':
        tokenObj = json.loads(request.body)
        access_token = tokenObj['access_token']
        try:
            if not access_token:
                return JsonResponse({'error': 'Missing Access Token'}, status=400)
            try:
                response = requests.get(url='https://www.googleapis.com/oauth2/v3/userinfo', headers={
                    'Authorization': f'Bearer {access_token}',
                })
                if response.status_code == 200:
                    id_info = response.json()
            except Exception as e:
                return JsonResponse({'error': str(e)}, status=400)
            try:
                user = User.objects.get(email=id_info['email'])
            except User.DoesNotExist:
                return JsonResponse({'error':'Register with Google first'},status=400)
            ip = tokenObj['ip']
            location = get_location_from_ip(ip)
            deviceDetails = get_device_info(tokenObj['userAgentString'],ip)

            if not any(str(d.get('deviceId')) == str(deviceDetails['deviceId']) for d in user.devices) and not user.is_2fa_enabled:
                user.devices.append({**location, **deviceDetails})
                user.save()
            elif not any(str(d.get('deviceId')) == str(deviceDetails['deviceId']) for d in user.devices) and user.is_2fa_enabled:
                return JsonResponse({'error':'Unrecognized device verify it with 2FA','userId':str(user.id),'deviceFull':json.dumps({**location,**deviceDetails})},status=400)    
            try:
                receiverObj = User.objects.get(id=user.id)
                senderObj = User.objects.get(email=os.getenv('SYSTEM_EMAIL'))
            except User.DoesNotExist:
                return JsonResponse({'error': 'Invalid sender or receiver'}, status=404)
            if receiverObj.settings.get('pushNotifications',True):
                timestamp = timezone.now().strftime("%b %d, %Y at %H:%M %Z") 

                notification_message = (
                        f"New sign-in  from {location['city']}, {location['country']} using {deviceDetails['device']} "
                        f"({deviceDetails['os']}, {deviceDetails['browser']}) on {timestamp}."
                )

                notification = Notification.objects.create(
                    message=notification_message,
                    receiver=receiverObj,
                    sender=senderObj,
                    type='system'
                )
            

                
            tokens = generate_jwt(str(user.id))
            user_data = convertToNormalObj(user,user)
            response = JsonResponse({'user': user_data, 'access_token': tokens['access_token']}, status=200)
            response.set_cookie(
                key='jwt',
                value=tokens['refresh_token'],
                httponly=True,
                secure=False,
                samesite='Lax',
                max_age=7 * 24 * 60 * 60
            )
            return response
        except ValueError as e:
            # Catch errors in token format (invalid or expired token)
            return JsonResponse({'error': f"Invalid Token: {str(e)}"}, status=400)
    else:
        return JsonResponse({'error':'Invalid method'})


def get_location_from_ip(ip):
    try:
        res = requests.get(f"https://ipinfo.io/{ip}/json")
        data = res.json()
        print(data)
        country_code = data.get("country")
        country = pycountry.countries.get(alpha_2=country_code)
        return {
            "city": data.get("city"),
            "region": data.get("region"),
            "country": country.name
        }
    except Exception:
        return {"city": None, "region": None, "country": None}


import hashlib

def generate_device_id(user_agent_str, ip=None):
    raw = f"{user_agent_str}|{ip}" 
    return hashlib.sha256(raw.encode()).hexdigest()

def get_device_info(user_agent_str,ip):
    ua = parse(user_agent_str)
    device = "Unknown Device"

    if ua.is_mobile:
        device = ua.device.family or "Mobile"
    elif ua.is_tablet:
        device = ua.device.family or "Tablet"
    elif ua.is_pc:
        device = f"{ua.os.family} PC"
    elif ua.is_bot:
        device = "Bot"

    return {
        "browser": ua.browser.family,
        "os": ua.os.family,
        "device": device,
        "deviceId":generate_device_id(user_agent_str,ip)
    }



def login(request):
    if(request.method == 'POST'):
        data = json.loads(request.body)
        if not data.get('email') or not data.get('password'):
            return JsonResponse({'error':'Missing fields'},status=400)
        serializer = LoginSerializer(data=data)
        if serializer.is_valid():
            user = User.objects.filter(email=data['email'])
            if  not user.exists():
                return JsonResponse({'error':'Incorrect email'},status=400)
            user = User.objects.get(email=data['email'])

            if user.password == "GOOGLE_AUTH":
                return JsonResponse({'error':'This is a google account email !!'},status=400)

            if not check_password(data['password'], user.password):
                return JsonResponse({'error':'Incorrect password'},status=400)

            tokens = generate_jwt(str(user.id))
            user.last_login = timezone.now()
            user.save()

            ip = data['ip']
            location = get_location_from_ip(ip)
            deviceDetails = get_device_info(data['userAgentString'],ip)

            if not any(str(d.get('deviceId')) == str(deviceDetails['deviceId']) for d in user.devices) and not user.is_2fa_enabled:
                user.devices.append({**location, **deviceDetails})
                user.save()
            elif not any(str(d.get('deviceId')) == str(deviceDetails['deviceId']) for d in user.devices) and user.is_2fa_enabled:
                return JsonResponse({'error':'Unrecognized device verify it with 2FA','userId':str(user.id),'deviceFull':json.dumps({**location,**deviceDetails})},status=400)    
            print(user.id,1345)
            try:
                receiverObj = User.objects.get(id=user.id)
                senderObj = User.objects.get(email=os.getenv('SYSTEM_EMAIL'))
            except User.DoesNotExist:
                return JsonResponse({'error': 'Invalid sender or receiver'}, status=404)
            if receiverObj.settings.get('pushNotifications',True):
                timestamp = timezone.now().strftime("%b %d, %Y at %H:%M %Z") 

                notification_message = (
                        f"New sign-in  from {location['city']}, {location['country']} using {deviceDetails['device']} "
                        f"({deviceDetails['os']}, {deviceDetails['browser']}) on {timestamp}."
                )

                notification = Notification.objects.create(
                    message=notification_message,
                    receiver=receiverObj,
                    sender=senderObj,
                    type='system'
                )
            



            user_data = convertToNormalObj(user,user)
            response = JsonResponse({'user': user_data, 'access_token': tokens['access_token']}, status=200)

            response.set_cookie(
                key='jwt',
                value=tokens['refresh_token'],
                httponly=True,
                secure=False,
                max_age=7 * 24 * 60 * 60
            )
            if not user.is_verified:
                response = JsonResponse({'error': 'Account Not Verified'}, status=400)
                response.set_cookie(
                    key='jwt',
                    value=tokens['refresh_token'],
                    httponly=True,
                    secure=False,
                    max_age=7 * 24 * 60 * 60
                )
                return response


            return response
        else:
            errors = serializer.errors
            if 'email' in errors:
                return JsonResponse({'error': errors['email'][0]},status=400)

    else:
        return JsonResponse({'error': 'Invalid method'})

def logout(request):
    if(request.method == 'POST'):
        response = JsonResponse({'message':'Logged out'})
        response.delete_cookie('jwt')
        return response
    else:
        return JsonResponse({'message':'Invalid method'})

def uploadImage(request):
    if request.method == 'POST':
        user = request.user
        print(user,user.id)
        try:
            userFromDB = User.objects.get(id=user.id)
        except User.DoesNotExist:
            return JsonResponse({'error': 'User not found'}, status=404)

        profilePic = request.FILES.get('profile_pic')

        if not profilePic:
            return JsonResponse({'message':'No Picture Provided'})
        userFromDB.profile_pic = profilePic
        userFromDB.save()
        user_data = convertToNormalObj(user,userFromDB)
        response = JsonResponse(user_data, status=200)
        return response

    else:
        return JsonResponse({'message':'Invalid method'})

def refresh_access_token(request):
    if(request.method == 'GET'):
        refresh_token = request.COOKIES.get('jwt')
        if not refresh_token:
            return JsonResponse({'error': 'Refresh token missing'}, status=401)
        user = decode_jwt(refresh_token,False)
        if not user:
            return JsonResponse({'error': 'Invalid token'}, status=401)
        tokens = generate_jwt(str(user['user_id']))
        return JsonResponse({'access_token': tokens['access_token']},status=200)
    else:
        return JsonResponse({'message':'Invalid method'})

def verifyAccount(request,tokenV):
    if(request.method == 'GET'):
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
        context = {
            'logo':logo_base64,
            'instagram':i_base64,
            'twitter':t_base64,
            'linkedin':l_base64,
            'facebook':f_base64
        }
        try:
            payload = jwt.decode(tokenV, os.getenv('ACCESS_TOKEN_SECRET'), algorithms=['HS256'])
        except ExpiredSignatureError:
            template = loader.get_template('expired.html')
            return HttpResponse(template.render(context,request))
        except InvalidTokenError:
            template = loader.get_template('invalid.html')
            return HttpResponse(template.render(context, request))
        user_id = payload['user_id']
        print(tokenV,'tokenV')
        user = User.objects.get(id=user_id)
        if user:
            template = loader.get_template('verified.html')
            try:
                user = User.objects.get(id=user_id)
            except User.DoesNotExist:
                return JsonResponse({'error': 'User not found'}, status=404)
            user.is_verified = True
            user.save()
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
            context = {
                'fullname': user.fullname,
                'HOST_URL' : os.getenv("FRONT_HOST_URL")+'/login',
                'logo':logo_base64,
                'instagram':i_base64,
                'twitter':t_base64,
                'linkedin':l_base64,
                'facebook':f_base64
            }
            return HttpResponse(template.render(context,request))
        else:
            template = loader.get_template('unverified.html')
            return HttpResponse(template.render(context, request))
    else:
        return JsonResponse({'message':'Invalid method'})

@require_POST
def sendVerificationEmail(request):
    refresh_token = request.COOKIES.get('jwt')
    if not refresh_token:
        return JsonResponse({'error': 'Refresh token missing'}, status=401)

    user_payload = decode_jwt(refresh_token,False)
    if not user_payload:
        return JsonResponse({'error': 'Invalid refresh token'}, status=401)
    try:
        user = User.objects.get(id=user_payload['user_id'])
        user_x = convertToNormalObj(user,user)
        print(user_x)
    except User.DoesNotExist:
        return JsonResponse({'error': 'User not found'}, status=404)

    tokens = generate_jwt(str(user.id))
    access_token = tokens['access_token']

    link = os.getenv('HOST_URL') + '/auth/verify/' + access_token

    sendEmail(user_x['email'], Templates.EmailVerificationTemplate, user_x, link)

    return JsonResponse({'message': 'Verification email sent'},status=200)

def forgotPasswordEmail(request):
    if request.method == 'POST':
        body = json.loads(request.body)
        email = body['email']
        try:
            user = User.objects.get(email=email)
            user_data = toJson(user,user)
        except User.DoesNotExist:
            return JsonResponse({'error': 'User with this email does not exist'}, status=404)

        if not user.is_verified:
            return JsonResponse({'error': "Verify your account first"}, status=400)

        if user.password == "GOOGLE_AUTH":
            return JsonResponse({'message': 'Email is used with Google Account !!'}, status=400)


        token_generator = PasswordResetTokenGenerator()
        token = token_generator.make_token(user)
        uid = urlsafe_base64_encode(force_bytes(user.id))  # Encoded user I
        reset_link = f"{os.getenv('FRONT_HOST_URL')}/reset-password/{uid}/{token}/{user.is_2fa_enabled}"
        sendEmail(email, Templates.PasswordResetTemplate, user_data,None,reset_link)
        return JsonResponse({'message': 'Password reset email sent'},status=200)
    else:
        return JsonResponse({'message':'Invalid method'})



def verifyTheDevice(request):
    body = json.loads(request.body)
    otp = body.get('otp','').strip()
    uid =  body.get('uid','')
    deviceStr = json.loads(body.get('deviceFull','{}'))
    if  request.method == 'POST':
        try:
            user = User.objects.get(id=uuid.UUID(uid))
        except (User.DoesNotExist):
            return JsonResponse({'error': 'Invalid user ID'}, status=400)

        if not user.is_verified:
            return JsonResponse({'error' : "Verify your account first"} ,status=400)


        if user.is_2fa_enabled:
            totp = pyotp.TOTP(user.otp_secret)
            if not totp.verify(otp):
                return JsonResponse({'error': 'Incorrect Authenticator Code'}, status=400)

        user.devices.append(deviceStr)
        tokens = generate_jwt(str(user.id))
        user.last_login = timezone.now()
        user.save()
        try:
            receiverObj = User.objects.get(id=uuid.UUID(uid))
            senderObj = User.objects.get(email=os.getenv('SYSTEM_EMAIL'))
        except User.DoesNotExist:
            return JsonResponse({'error': 'Invalid sender or receiver'}, status=404)

        if  user.settings.get('pushNotifications',True):
 
            timestamp = timezone.now().strftime("%b %d, %Y at %H:%M %Z") 
            location = deviceStr.get('location')
            notification_message = (
                    f"New sign-in  from unrecognized device {deviceStr['city']}, {deviceStr['country']} using {deviceStr['device']} "
                    f"({deviceStr['os']}, {deviceStr['browser']}) on {timestamp}."
            )

            notification = Notification.objects.create(
                message=notification_message,
                receiver=receiverObj,
                sender=senderObj,
                type='system'
            )
       


        if user.settings.get('desktopNotifications',False):
            sub = PushSubscription.objects.get(user=receiverObj)
            timestamp = timezone.now().strftime("%b %d, %Y at %H:%M %Z") 

            payload = {
                "data": {  
                    "title": f"New sign-in from uncregonzied device",
                    "body":deviceStr.get('city') + ',' + deviceStr.get('country') + ' '+ deviceStr.get('device') + ' ' + timestamp if receiverObj.settings.get('messagePreview',False) else "" ,
                    "url":os.getenv("FRONT_HOST_URL") + '/notifications'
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

      
        user_data = convertToNormalObj(user,user)
        response = JsonResponse({'user': user_data, 'access_token': tokens['access_token']}, status=200)
        response.set_cookie(
            key='jwt',
            value=tokens['refresh_token'],
            httponly=True,
            secure=False,
            max_age=7 * 24 * 60 * 60
        )
        return response
    else:
        return JsonResponse({'message':'Invalid method'})


def resetPassword(request,uid64,token):
    body = json.loads(request.body)
    otp = request.GET.get('otp','').strip()
    print(otp,5)

    if  request.method == 'POST':
        try:
            uid = urlsafe_base64_decode(uid64).decode()
            user = User.objects.get(id=uid)
        except (User.DoesNotExist, ValueError, TypeError):
            return JsonResponse({'error': 'Invalid user ID'}, status=400)

        if not user.is_verified:
            return JsonResponse({'error' : "Verify your account first"} ,status=400)

        if user.password == "GOOGLE_AUTH":
            return JsonResponse({'message': 'Email is used with Google Account !!'}, status=200)


        token_generator = PasswordResetTokenGenerator()
        if not token_generator.check_token(user, token):
            return JsonResponse({'error': 'Invalid or expired Link'}, status=400)
        new_password = body['new_password'].strip()
        new_password_confirm = body['new_password_confirm'].strip()

        if new_password == "" or new_password_confirm == "" :
            return JsonResponse({'error': 'Missing fields'}, status=400)


        if user.is_2fa_enabled:
            totp = pyotp.TOTP(user.otp_secret)
            if not totp.verify(otp):
                return JsonResponse({'error': 'Incorrect Authenticator Code'}, status=400)

        try:
            validate_password(new_password)
        except ValidationError :
            return JsonResponse({"error":"Enter a strong password"},status=400)



        if body['new_password'] != body['new_password_confirm']:
            return JsonResponse({'error': "Passwords don't match"}, status=400)

        user.password = make_password(body['new_password'])
        user.save()

        try:
            receiverObj = User.objects.get(id=user.id)
            senderObj = User.objects.get(email=os.getenv('SYSTEM_EMAIL'))
        except User.DoesNotExist:
            return JsonResponse({'error': 'Invalid sender or receiver'}, status=404)

        Notification.objects.create(
            message=f'Password Reseted Successfully',
            receiver=receiverObj,
            sender=senderObj,
            type='system'
        )
      
        return JsonResponse({"message":"Password changed successfully"}, status=200)
    else:
        return JsonResponse({'message':'Invalid method'})


def getQRCode(request):
    if request.method != 'GET':
        return JsonResponse({'error': 'Invalid method'}, status=400)

    try:
        user = User.objects.get(id=request.user.id)
    except User.DoesNotExist:
        return JsonResponse({'error': 'User not found'}, status=404)    

    secret = pyotp.random_base32()
    uri = pyotp.TOTP(secret).provisioning_uri(user.email, issuer_name="ChatterBox")

    user.otp_secret = secret
    user.qr_code_uri = uri
    user.save()

    return JsonResponse({'secret': secret, 'uri': uri}, status=200)


def verify2FAOtp(request):
    if request.method != "POST":
        return JsonResponse({'error': 'Invalid method'}, status=400)

    data = json.loads(request.body)
    otp = data.get("otp")

    try:
        user = User.objects.get(id=data['user_id'])
    except User.DoesNotExist:
        return JsonResponse({'error': 'User not found'}, status=404)

    secret = user.otp_secret  
    totp = pyotp.TOTP(secret)

    # 2. Verify the OTP code
    if totp.verify(otp):
        user.is_2fa_enabled = True
        user.save()

        try:
            receiverObj = User.objects.get(id=request.user.id)
            senderObj = User.objects.get(email=os.getenv('SYSTEM_EMAIL'))
        except User.DoesNotExist:
            return JsonResponse({'error': 'Invalid sender or receiver'}, status=404)

        notification = Notification.objects.create(
            message=f'2FA authentication enabled',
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

        emitSocketMessage(request.user.id, 'send.notification', {'notification': notificationJson})



        return JsonResponse({'success': True}, status=200)
    else:
        return JsonResponse({'success': False, 'error': 'Incorrect OTP'}, status=400)


def disable2FA(request):
    if request.method != "POST":
        return JsonResponse({'error': 'Invalid method'}, status=400)

    data = json.loads(request.body)

    try:
        user = User.objects.get(id=data['user_id'])
    except User.DoesNotExist:
        return JsonResponse({'error': 'User not found'}, status=404)

    user.is_2fa_enabled = False
    user.otp_secret = None
    user.qr_code_uri = None
    user.save()


    try:
        receiverObj = User.objects.get(id=request.user.id)
        senderObj = User.objects.get(email=os.getenv('SYSTEM_EMAIL'))
    except User.DoesNotExist:
        return JsonResponse({'error': 'Invalid sender or receiver'}, status=404)

    notification = Notification.objects.create(
        message=f'2FA authentication disabled',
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

    emitSocketMessage(request.user.id, 'send.notification', {'notification': notificationJson})


    return JsonResponse({'status': '2fa disabled' }, status=200)



def changePassword(request):
    try:
        body = json.loads(request.body)
        old_password = body.get("old_password","some")
        new_password = body.get("new_password")
        new_password_confirm = body.get("new_password_confirm")
        google_otp = body.get("google_otp","")

        if  not new_password or not new_password_confirm:
            return JsonResponse({'error': 'Missing fields'}, status=400)

        user = request.user

        if not (check_password(old_password,user.password) or  (user.password == 'GOOGLE_AUTH')):
            return JsonResponse({'error': 'Old password is incorrect'}, status=400)

        if new_password != new_password_confirm:
            return JsonResponse({'error': "Passwords don't match"}, status=400)


        try:
            validate_password(new_password)
        except ValidationError as e:
            return JsonResponse({'error': list(e.messages)[0]}, status=400)

        # 2FA Verification if enabled
        if user.is_2fa_enabled:
            if not google_otp:
                return JsonResponse({'error': 'OTP is required'}, status=400)
            totp = pyotp.TOTP(user.otp_secret)
            if not totp.verify(google_otp):
                return JsonResponse({'error': 'Incorrect Authenticator Code'}, status=400)


        # 🔄 Set new password
        user.password = make_password(new_password)
        user.save()


        try:
            receiverObj = User.objects.get(id=request.user.id)
            senderObj = User.objects.get(email=os.getenv('SYSTEM_EMAIL'))
        except User.DoesNotExist:
            return JsonResponse({'error': 'Invalid sender or receiver'}, status=404)

        notification = Notification.objects.create(
            message=f'Password changed successfully',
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

        emitSocketMessage(request.user.id, 'send.notification', {'notification': notificationJson})

        return JsonResponse({'message': 'Password updated successfully'}, status=200)

    except Exception as e:
        return JsonResponse({'error': str(e)}, status=400)

def formatCreatedAt(dateSTR):
    date_obj = datetime.fromisoformat(dateSTR)
    return date_obj.strftime('%d %B %Y %H:%M')

def exportChatHistory(request):
    if request.method != "POST":
        return JsonResponse({'error': 'Invalid method'}, status=400)

    data = json.loads(request.body)
    user  = request.user

    

    config = data.get('config',{})

    if config['type'] == 'group':
        group_id = config.get('group_id')
        if not group_id:
            return JsonResponse({'error': 'Missing group ID'}, status=400)
        group = Group.objects.filter(id=group_id).first()    
        messages = Message.objects.filter(groupId=group_id).order_by('created_at')
        group_data = {
            'name': group.name,
            'image': group.image.url if group.image else None,
        }

        group_messages = [] 
        call_list = []

     
        for msg in messages:
            sender = toJson(msg.sender, msg.sender)
            receiver = toJson(msg.receiver, msg.receiver) if msg.receiver else None
            msg_data = {
                'id': str(msg.id),
                'sender': sender,
                'receiver': receiver,
                'message': msg.message,
                'created_at': formatCreatedAt(str(msg.created_at))
            }

            media_items = MessageMedia.objects.filter(messageId=msg.id)
            media_list = [{
                'media_type': m.media_type,
                'media_file': m.media_file.url if m.media_file else None,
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
                    'created_at': formatCreatedAt(str(call.created_at))
                }
                call_list.append(call_obj)

        final_result = group_messages + call_list
        final_result.sort(key=lambda x: x['created_at'])
        icon_path = os.path.join(settings.BASE_DIR,'chat', 'templates', 'icon.svg')
        now = datetime.now()

        print(group_data,8)
        html_string = render_to_string("../templates/chat_history_pdf.html", {"messages":final_result,"user": toJson(user),"detail":group_data,"icon":icon_path,'now':now})

        # Convert to PDF
        result = io.BytesIO()
        pdf_status = pisa.CreatePDF(
            html_string,                # the HTML string
            dest=result,                # file-like object
            encoding='UTF-8'
        )
    else:
        conv_id = config.get('conv_id')
        print(conv_id,'conv_id')
        if not conv_id:
            return JsonResponse({'error': 'Missing conv ID'}, status=400)
        conv = Conversation.objects.filter(id=conv_id).first()    
        messages = Message.objects.filter(conversationId=conv_id).order_by('created_at')

        participants = [toJson(user,user) for user in conv.participants.all() if user.id != request.user.id]
               
        conv_data = {
            'name': participants[0]['fullname'],
            'image': participants[0]['profile_pic'] if participants[0].get('profile_pic') else None,
        }


        conv_messages = [] 
        call_list = []

     
        for msg in messages:
            sender = toJson(msg.sender, msg.sender)
            receiver = toJson(msg.receiver, msg.receiver) if msg.receiver else None
            msg_data = {
                'id': str(msg.id),
                'sender': sender,
                'receiver': receiver,
                'message': msg.message,
                'created_at': formatCreatedAt(str(msg.created_at))
            }

            media_items = MessageMedia.objects.filter(messageId=msg.id)
            media_list = [{
                'media_type': m.media_type,
                'media_file': m.media_file.url if m.media_file else None,
            } for m in media_items]

            msg_data['media'] = media_list
            conv_messages.append(msg_data)  # Append to group_messages
        print(conv_messages,4)
        calls = Call.objects.filter(groupId=conv_id)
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
                    'created_at': formatCreatedAt(str(call.created_at))
                }
                call_list.append(call_obj)

        final_result = conv_messages + call_list
        final_result.sort(key=lambda x: x['created_at'])
        icon_path = os.path.join(settings.BASE_DIR,'chat', 'templates', 'icon.svg')
        now = datetime.now()

        html_string = render_to_string("../templates/chat_history_pdf.html", {"messages":final_result,"user": toJson(user),"detail":conv_data,"icon":icon_path,'now':now})

        result = io.BytesIO()
        pdf_status = pisa.CreatePDF(
            html_string,                # the HTML string
            dest=result,                # file-like object
            encoding='UTF-8'
        )

    response = HttpResponse(result.getvalue(), content_type='application/pdf')
    response['Content-Disposition'] = 'attachment; filename="chat_history.pdf"'
    return response

