import threading
import os
from django.core.management.base import BaseCommand
import subprocess
import signal
import logging
import sys
from chat.websockets.consumers import redis_client
from django.db import connections
from django.db.utils import OperationalError
from asgiref.sync import sync_to_async

import asyncio
class Command(BaseCommand):
    help = "Run Django and Socket.IO server together"
    def handle(self, *args, **kwargs):
        logger = logging.getLogger(__name__)
        async def check_redis_connection():
                try:
                    await redis_client.ping()
                    logger.info("✅ Redis connected successfully.")
                except Exception as e:
                    logger.error(f"❌ Failed to connect to Redis: {e}")

        @sync_to_async
        def check_sql_connection():
            try:
                # Attempt to connect to the database (without actually using it)
                connection = connections['default']
                connection.ensure_connection()
                logger.info("✅ Database connected successfully")
            except OperationalError as e:
                # If the database is not running, log the error
                logger.error("❌ Failed to connect to the database: Database is not running")

        asyncio.run(check_redis_connection())
        asyncio.run(check_sql_connection())
        try:
            def log_stream(stream):
                try:
                    for line in iter(stream.readline, b''):
                        text = line.decode().rstrip()
                        if "INFO:" in text or text.startswith("INFO") or "info" in text.lower():
                            logger.info(text)
                        elif "DEBUG:" in text or "debug" in text.lower():
                            logger.debug(text)
                        elif "WARNING:" in text or "warning" in text.lower():
                            logger.warning(text)
                        elif "ERROR:" in text or "error" in text.lower() or "Traceback" in text:
                            logger.error(text)
                        else:
                            logger.info(text)
                except ValueError:
                    # Stream was closed, exit silently
                    pass
                finally:
                    stream.close()

            # Start Django server using venv python
            django_proc = subprocess.Popen(
                [sys.executable, "manage.py", "runserver", "127.0.0.1:8000"],
                # stdout=subprocess.PIPE,
                # stderr=subprocess.PIPE
            )

            # Start Uvicorn Socket.IO server using venv python
            uvicorn_proc = subprocess.Popen(
                [sys.executable, "-m", "uvicorn", "chat_app.asgi:application", "--host", "127.0.0.1", "--port", "8001"],
                # stdout=subprocess.PIPE,
                # stderr=subprocess.PIPE
            )

            # we get the error or info and pipe them to logging of server django
            # threading.Thread(target=log_stream,args=(django_proc.stdout,),daemon=True).start()
            # threading.Thread(target=log_stream,args=(django_proc.stderr,), daemon=True).start()

            # we get the error or info and pipe them to logging of socket server io
            # threading.Thread(target=log_stream, args=(uvicorn_proc.stdout,), daemon=True).start()
            # threading.Thread(target=log_stream, args=(uvicorn_proc.stderr,), daemon=True).start()


            # self.stdout.write(self.style.SUCCESS("Servers running. Press Ctrl+C to stop."))
            logger.info("Servers running. Press Ctrl+C to stop.")
            # Wait for both processes
            django_proc.wait()
            uvicorn_proc.wait()


        except KeyboardInterrupt:
            # self.stdout.write(self.style.WARNING("\nStopping servers..."))
            logger.warning("Stopping servers...")

            # Send termination signals
            if os.name == 'nt':  # Windows
                django_proc.terminate()
                uvicorn_proc.terminate()
            else:  # Unix/Linux/Mac
                django_proc.send_signal(signal.SIGINT)
                uvicorn_proc.send_signal(signal.SIGINT)

            django_proc.wait()
            uvicorn_proc.wait()

            logger.info("Servers stopped.")
            sys.exit(0)
