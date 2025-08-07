from django.contrib import admin
from .models import User, Conversation, Message, MessageMedia, Group, Notification


class UserAdmin(admin.ModelAdmin):
    list_display = ('fullname', 'email', 'profession', 'is_verified', 'created_at')
    list_filter = ('is_verified', 'gender', 'profession')
    search_fields = ('fullname', 'email', 'mobile')
    readonly_fields = ('id', 'created_at', 'last_login')
    filter_horizontal = ('blocked_users', 'friends')  # For many-to-many fields


class ConversationAdmin(admin.ModelAdmin):
    list_display = ('id', 'created_at', 'is_pinned_count','is_archived_count', 'participants_count')
    filter_horizontal = ('participants',)

    def participants_count(self, obj):
        return obj.participants.count()

    participants_count.short_description = 'Participants'

    def is_pinned_count(self, obj):
        return obj.is_pinned.count()
    is_pinned_count.short_description = 'Is pinned'

    def is_archived_count(self, obj):
        return obj.is_archived.count()

    is_archived_count.short_description = 'Is Archived'


class MessageAdmin(admin.ModelAdmin):
    list_display = ('id', 'get_sender', 'get_receiver', 'message_short', 'is_read', 'created_at')
    list_filter = ('is_read', 'is_pinned')
    search_fields = ('message', 'sender__fullname', 'receiver__fullname')

    def get_sender(self, obj):
        return obj.sender.fullname

    get_sender.short_description = 'Sender'

    def get_receiver(self, obj):
        return obj.receiver.fullname if obj.receiver else None

    get_receiver.short_description = 'Receiver'

    def message_short(self, obj):
        return obj.message[:50] + '...' if obj.message else None

    message_short.short_description = 'Message'


class MessageMediaAdmin(admin.ModelAdmin):
    list_display = ('id', 'media_type', 'media_name', 'is_read')
    list_filter = ('media_type', 'is_read', 'is_pinned')


class GroupAdmin(admin.ModelAdmin):
    list_display = ('name', 'get_admin', 'is_pinned_count','is_archived_count',  'created_at', 'members_count')
    search_fields = ('name', 'admin__fullname')

    def get_admin(self, obj):
        return obj.admin.fullname

    get_admin.short_description = 'Admin'

    def members_count(self, obj):
        return obj.members.count()

    members_count.short_description = 'Members'

    def is_pinned_count(self, obj):
        return obj.is_pinned.count()
    is_pinned_count.short_description = 'Is pinned'

    def is_archived_count(self, obj):
        return obj.is_archived.count()

    is_archived_count.short_description = 'Is Archived'


class NotificationAdmin(admin.ModelAdmin):
    list_display = ('message', 'get_sender', 'get_receiver', 'created_at')
    search_fields = ('message', 'sender__fullname', 'receiver__fullname')

    def get_sender(self, obj):
        return obj.sender.fullname

    get_sender.short_description = 'Sender'

    def get_receiver(self, obj):
        return obj.receiver.fullname

    get_receiver.short_description = 'Receiver'


# Register all models
admin.site.register(User, UserAdmin)
admin.site.register(Conversation, ConversationAdmin)
admin.site.register(Message, MessageAdmin)
admin.site.register(MessageMedia, MessageMediaAdmin)
admin.site.register(Group, GroupAdmin)
admin.site.register(Notification, NotificationAdmin)