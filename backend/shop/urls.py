from django.urls import path

from . import views

urlpatterns = [
    path("api/csrf", views.api_csrf, name="api_csrf"),
    path("api/state", views.api_state, name="api_state"),
    path("api/confirm", views.api_confirm, name="api_confirm"),
    path("api/undo", views.api_undo, name="api_undo"),
    path("api/cancel", views.api_cancel, name="api_cancel"),
    path("api/reset", views.api_reset, name="api_reset"),
    path("api/products/<int:product_id>/image", views.api_product_image, name="api_product_image"),
    path("api/products/<int:product_id>/image/remove", views.api_product_image_remove, name="api_product_image_remove"),
]
