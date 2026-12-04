import json

from django.http import JsonResponse
from django.shortcuts import render
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST

from . import services


@ensure_csrf_cookie
def index(request):
    return render(request, "shop/index.html")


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
def api_reset(request):
    return _with_state(services.reset_shift())
