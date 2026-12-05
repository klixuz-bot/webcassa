"""Проверки ключевой логики кассы. Запуск: python manage.py test"""
from django.test import TestCase

from . import services
from .models import Product, Sale


class KassaBase(TestCase):
    def setUp(self):
        services.ensure_products()
        self.p = {p.name: p for p in Product.objects.all()}

    def items(self, card=0, pin=0, mark=0):
        return {
            str(self.p["Открытка"].id): card,
            str(self.p["Значок"].id): pin,
            str(self.p["Закладка"].id): mark,
        }

    def stock(self):
        return [Product.objects.get(pk=p.pk).stock for p in self.p.values()]

    def revenue(self):
        return services.get_state()["revenue"]


class KassaScenarios(KassaBase):
    def test_start_data(self):
        self.assertEqual(self.stock(), [5, 3, 4])
        prices = [Product.objects.get(pk=p.pk).price for p in self.p.values()]
        self.assertEqual(prices, [300, 500, 150])

    def test_1_empty_basket_changes_nothing(self):
        r = services.confirm_sale(self.items())
        self.assertFalse(r["ok"])
        self.assertEqual(r["reason"], "empty")
        self.assertEqual(self.stock(), [5, 3, 4])
        self.assertEqual(self.revenue(), 0)
        self.assertEqual(Sale.objects.count(), 0)

    def test_2_sale_creates_receipt_and_reduces_stock(self):
        r = services.confirm_sale(self.items(card=2, pin=1))
        self.assertTrue(r["ok"])
        self.assertEqual(self.stock(), [3, 2, 4])
        state = services.get_state()
        self.assertEqual(state["revenue"], 1100)
        self.assertEqual(state["last"]["total"], 1100)
        self.assertEqual(len(state["sales"]), 1)
        self.assertRegex(state["last"]["time"], r"^\d{2}:\d{2}$")

    def test_3_shortage_rejects_whole_order(self):
        services.confirm_sale(self.items(card=2, pin=1))
        r = services.confirm_sale(self.items(pin=3, mark=1))
        self.assertFalse(r["ok"])
        self.assertEqual(r["reason"], "short")
        self.assertEqual(
            r["short"],
            [{
                "name": "Значок", "asked": 3, "available": 2,
                "message": "Недостаточно товара «Значок». Доступно: 2 шт.",
            }],
        )
        self.assertEqual(self.stock(), [3, 2, 4])  # все 4 закладки на месте
        self.assertEqual(self.revenue(), 1100)
        self.assertEqual(Sale.objects.count(), 1)

    def test_4_cancel_restores_stock_and_revenue(self):
        services.confirm_sale(self.items(card=2, pin=1))
        services.confirm_sale(self.items(pin=3, mark=1))  # отклонена, ничего не меняет
        self.assertTrue(services.cancel_last()["ok"])
        self.assertEqual(self.stock(), [5, 3, 4])
        state = services.get_state()
        self.assertEqual(state["revenue"], 0)
        self.assertIsNone(state["last"])
        self.assertTrue(state["sales"][0]["cancelled"])

    def test_5_second_cancel_of_same_receipt_fails(self):
        services.confirm_sale(self.items(card=2, pin=1))
        services.cancel_last()
        r = services.cancel_last()
        self.assertFalse(r["ok"])
        self.assertEqual(self.stock(), [5, 3, 4])
        self.assertEqual(self.revenue(), 0)

    def test_6_next_sale_is_cancellable_again(self):
        services.confirm_sale(self.items(card=1))
        services.cancel_last()
        services.confirm_sale(self.items(mark=2))
        self.assertIsNotNone(services.get_state()["last"])
        self.assertTrue(services.cancel_last()["ok"])
        self.assertEqual(self.stock(), [5, 3, 4])
        self.assertFalse(services.cancel_last()["ok"])

    def test_selective_cancel_keeps_newer_sales(self):
        services.confirm_sale(self.items(card=1))
        services.confirm_sale(self.items(pin=1))
        services.confirm_sale(self.items(mark=1))
        self.assertTrue(services.cancel_sale(1)["ok"])
        self.assertEqual(self.stock(), [5, 2, 3])
        state = services.get_state()
        self.assertEqual(state["revenue"], 650)
        self.assertTrue(state["sales"][0]["cancelled"])
        self.assertFalse(state["sales"][1]["cancelled"])
        self.assertFalse(services.cancel_sale(1)["ok"])

    def test_cancel_without_sales(self):
        self.assertFalse(services.cancel_last()["ok"])

    def test_invalid_quantities(self):
        for bad in (-1, 1.5, "2", True, None):
            r = services.confirm_sale(self.items(card=bad))
            self.assertEqual(r["reason"], "invalid", bad)
        self.assertEqual(self.stock(), [5, 3, 4])
        self.assertEqual(self.revenue(), 0)

    def test_reset_shift(self):
        services.confirm_sale(self.items(card=2, pin=1))
        services.reset_shift()
        self.assertEqual(self.stock(), [5, 3, 4])
        state = services.get_state()
        self.assertEqual(state["revenue"], 0)
        self.assertEqual(state["sales"], [])


class KassaHttp(KassaBase):
    def post(self, url, data):
        return self.client.post(url, data=data, content_type="application/json")

    def test_7_price_and_total_cannot_be_forged(self):
        self.client.get("/api/csrf")
        pid = self.p["Значок"].id
        # Лишние поля с «ценой» и «итогом» игнорируются: итог считает сервер.
        r = self.post("/api/confirm", {
            "items": self.items(card=2, pin=1),
            "price": 1, "total": 1, "prices": {str(pid): 1},
        })
        data = r.json()
        self.assertTrue(data["ok"])
        self.assertEqual(data["state"]["revenue"], 1100)
        self.assertEqual(data["state"]["last"]["total"], 1100)
        # Количество в виде объекта с ценой отклоняется целиком.
        r = self.post("/api/confirm", {"items": {str(pid): {"qty": 1, "price": 1}}})
        self.assertEqual(r.json()["reason"], "invalid")
        self.assertEqual(self.stock(), [3, 2, 4])
        self.assertEqual(self.revenue(), 1100)

    def test_bad_json(self):
        r = self.client.post("/api/confirm", data="не json", content_type="application/json")
        self.assertEqual(r.status_code, 400)

    def test_csrf_and_state(self):
        r = self.client.get("/api/csrf")
        self.assertEqual(r.status_code, 200)
        self.assertIn("csrftoken", r.cookies)
        self.assertEqual(self.client.get("/").status_code, 404)
        data = self.client.get("/api/state").json()
        self.assertEqual([p["stock"] for p in data["products"]], [5, 3, 4])

    def test_http_sale_and_undo(self):
        self.client.get("/api/csrf")
        r = self.post("/api/confirm", {"items": self.items(card=2, pin=1)})
        self.assertEqual(r.json()["state"]["revenue"], 1100)
        r = self.post("/api/undo", {})
        self.assertTrue(r.json()["ok"])
        self.assertEqual(r.json()["state"]["revenue"], 0)
        r = self.post("/api/undo", {})
        self.assertFalse(r.json()["ok"])
