import json
from pathlib import Path

from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST

from . import services
from .models import Product

IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_IMAGE_SIZE = 5 * 1024 * 1024


@require_GET
@ensure_csrf_cookie
def api_csrf(request):
    return JsonResponse({"ok": True})


@require_GET
def api_state(request):
    return JsonResponse(services.get_state())


def _with_state(result):
    result["state"] = services.get_state()
    return JsonResponse(result)


@require_POST
def api_confirm(request):
    try:
        data = json.loads(request.body or b"{}")
    except json.JSONDecodeError:
        return JsonResponse({"ok": False, "reason": "invalid"}, status=400)
    return _with_state(services.confirm_sale(data.get("items")))


@require_POST
def api_undo(request):
    return _with_state(services.cancel_last())


@require_POST
def api_cancel(request):
    try:
        data = json.loads(request.body or b"{}")
    except json.JSONDecodeError:
        return JsonResponse({"ok": False, "reason": "invalid"}, status=400)
    return _with_state(services.cancel_sale(data.get("n")))


@require_POST
def api_reset(request):
    return _with_state(services.reset_shift())


@require_POST
def api_product_image(request, product_id):
    product = get_object_or_404(Product, pk=product_id)
    image = request.FILES.get("image")
    if image is None:
        return _with_state({"ok": False, "reason": "invalid", "message": "Choose an image file."})
    if image.content_type not in IMAGE_TYPES or Path(image.name).suffix.lower() not in {".jpg", ".jpeg", ".png", ".webp"}:
        return _with_state({"ok": False, "reason": "invalid", "message": "Use a JPG, PNG, or WEBP image."})
    if image.size > MAX_IMAGE_SIZE:
        return _with_state({"ok": False, "reason": "invalid", "message": "Image must be 5 MB or smaller."})
    if product.image:
        product.image.delete(save=False)
    product.image = image
    product.full_clean()
    product.save(update_fields=["image"])
    return _with_state({"ok": True})


@require_POST
def api_product_image_remove(request, product_id):
    product = get_object_or_404(Product, pk=product_id)
    if product.image:
        product.image.delete(save=False)
        product.image = None
        product.save(update_fields=["image"])
    return _with_state({"ok": True})
