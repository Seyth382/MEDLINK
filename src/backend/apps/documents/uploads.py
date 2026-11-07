from django.core.files.uploadedfile import UploadedFile
from django.core.files.uploadhandler import FileUploadHandler, StopUpload

from .storage import MAX_BYTES, temporary_file


class BoundedUploadHandler(FileUploadHandler):
    chunk_size = 64 * 1024

    def __init__(self, request):
        super().__init__(request)
        self.count = 0
        self.size = 0

    def new_file(self, *args, **kwargs):
        super().new_file(*args, **kwargs)
        self.count += 1
        self.size = 0
        if self.count > 1:
            self.request.document_upload_error = "multiple"
            raise StopUpload(connection_reset=False)
        try:
            self.file = temporary_file()
        except OSError:
            self.request.document_upload_error = "storage"
            raise StopUpload(connection_reset=False) from None

    def receive_data_chunk(self, raw_data, start):
        self.size += len(raw_data)
        if self.size > MAX_BYTES:
            self.request.document_upload_error = "size"
            raise StopUpload(connection_reset=False)
        try:
            self.file.write(raw_data)
        except OSError:
            self.request.document_upload_error = "storage"
            raise StopUpload(connection_reset=False) from None

    def file_complete(self, file_size):
        try:
            self.file.flush()
            self.file.seek(0)
        except OSError:
            self.request.document_upload_error = "storage"
            raise StopUpload(connection_reset=False) from None
        return UploadedFile(self.file, self.file_name, self.content_type, file_size)

    def upload_interrupted(self):
        if getattr(self, "file", None):
            self.file.close()


class DocumentUploadMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        # Debe instalarse antes de CSRF, que puede leer el cuerpo multipart.
        if request.path == "/api/documents/" and request.method == "POST":
            request.upload_handlers = [BoundedUploadHandler(request)]
        return self.get_response(request)
