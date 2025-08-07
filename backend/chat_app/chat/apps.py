from django.apps import AppConfig
import cloudinary.uploader
import cloudinary.api
from requests.adapters import HTTPAdapter
from requests.sessions import Session


class ChatConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'chat'

    def ready(self):
        self.patch_cloudinary_requests()


    def patch_cloudinary_requests(self):
        session = Session()
        adapter = HTTPAdapter(
            pool_connections=10,
            pool_maxsize=10,
            max_retries=3,
            pool_block=True
        )
        session.mount("https://", adapter)
        session.mount("http://", adapter)

        # Patch requests.request globally in cloudinary
        cloudinary.uploader.requests = session
        cloudinary.api.requests = session

