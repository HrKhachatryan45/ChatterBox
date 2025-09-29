import os

def create_system_user(sender, **kwargs):
    from .models import User
    if not User.objects.filter(email=os.getenv('SYSTEM_EMAIL')).exists():
        User.objects.create(
            fullname="System",
            email=os.getenv('SYSTEM_EMAIL'),
            password=None,
            is_verified=False,
        )
