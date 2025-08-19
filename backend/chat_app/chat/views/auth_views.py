from django.core.exceptions import ValidationError
from django.contrib.auth.password_validation import validate_password
from django.utils import timezone
from jwt import ExpiredSignatureError, InvalidTokenError
import os
import jwt
from django.contrib.auth.hashers import make_password
from django.http import JsonResponse,HttpResponse
from django.views.decorators.csrf import ensure_csrf_cookie
from ..serializers import RegisterSerializer,LoginSerializer
from django.contrib.auth.hashers import check_password
import  json
from ..models import User
from ..utils import generate_jwt, convertToNormalObj, sendEmail, decode_jwt, toJson
from ..email_templates.email_temaplates import Templates
from django.template import  loader
from django.views.decorators.http import require_POST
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
           print(user_data)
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
                # id_info = verify_google_token_with_retry(token)
                # print(id_info, 5)
            except Exception as e:
                return JsonResponse({'error': str(e)}, status=400)
            print(id_info, 48)

            try:
                user = User.objects.get(email=id_info['email'])
            except User.DoesNotExist:
                return JsonResponse({'error':'Register with Google first'},status=400)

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
        try:
            payload = jwt.decode(tokenV, os.getenv('ACCESS_TOKEN_SECRET'), algorithms=['HS256'])
        except ExpiredSignatureError:
            template = loader.get_template('expired.html')
            return HttpResponse(template.render({},request))
        except InvalidTokenError:
            template = loader.get_template('invalid.html')
            return HttpResponse(template.render({}, request))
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
            context = {
                'fullname': user.fullname,
            }
            return HttpResponse(template.render(context,request))
        else:
            template = loader.get_template('unverified.html')
            return HttpResponse(template.render({}, request))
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
        reset_link = f"{os.getenv('HOST_URL')}/auth/resetPassword/{uid}/{token}"
        sendEmail(email, Templates.PasswordResetTemplate, user_data,None,reset_link)
        return JsonResponse({'message': 'Password reset email sent'},status=200)
    else:
        return JsonResponse({'message':'Invalid method'})

def resetPassword(request,uid64,token):
    body = json.loads(request.body)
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

        try:
            validate_password(new_password)
        except ValidationError :
            return JsonResponse({"error":"Enter a strong password"},status=400)



        if body['new_password'] != body['new_password_confirm']:
            return JsonResponse({'error': "Passwords don't match"}, status=400)

        user.password = make_password(body['new_password'])
        user.save()

        return JsonResponse({"message":"Password changed successfully"}, status=200)
    else:
        return JsonResponse({'message':'Invalid method'})