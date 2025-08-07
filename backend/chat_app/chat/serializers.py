from rest_framework import serializers
from django.core.validators import validate_email
from django.core.exceptions import ValidationError as DjangoValidationError
from django.contrib.auth.password_validation import validate_password

class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField()
    fullname = serializers.CharField()
    def validate_fullname(self,value):
        if len(value) < 3:
            raise serializers.ValidationError('Full name must be at least 3 characters')

    def validate_email(self, value):
        try:
            validate_email(value)
        except DjangoValidationError:
            raise serializers.ValidationError("Enter a valid email address.")
        return value

    def validate_password(self, value):
        try:
            validate_password(value)
        except DjangoValidationError:
            raise serializers.ValidationError("Enter a strong password.")
        return value

class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    def validate_email(self,value):
        try:
            validate_email(value)
        except DjangoValidationError:
            raise serializers.ValidationError("Enter a valid email address.")
        return value
