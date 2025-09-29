from django.urls import path
from ..views import auth_views as views

urlpatterns = [
    path('csrf/init',views.csrf_init,name='csrf'),
    path('register',views.register,name='register'),
    path('register/google',views.registerGoogle,name='registerGoogle'),
    path('login', views.login, name='login'),
    path('login/google', views.loginGoogle, name='loginGoogle'),
    path('logout', views.logout, name='logout'),
    path('uploadImage', views.uploadImage, name='uploadImage'),
    path('refresh/accessToken',views.refresh_access_token,name='refresh_access_token'),
    path('verify/<str:tokenV>',views.verifyAccount,name='verify_token'),
    path('sendVerificationEmail', views.sendVerificationEmail, name='sendVerificationEmail'),
    path('forgotPasswordEmail',views.forgotPasswordEmail,name='forgotPasswordEmail'),
    path('resetPassword/<str:uid64>/<str:token>', views.resetPassword, name='resetPassword'),
    path('changePassword', views.changePassword, name='changePassword'),
    path('getQRCode', views.getQRCode, name='getQRCode'),
    path('verify2FAOtp', views.verify2FAOtp, name='verify2FAOtp'),
    path('disable2Fa', views.disable2FA, name='disable2FA'),
    path('exportChat', views.exportChatHistory, name='exportChat'),
    path('verifyDevice',views.verifyTheDevice,name='verifyDevice')
]