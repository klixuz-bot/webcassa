"""Сценарии из таблицы проверок задания. Запуск: python manage.py test"""
from django.test import TestCase

from . import services
from .models import Product


class KassaScenarios(TestCase):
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

    def test_sale_updates_stock_and_revenue(self):
        r = services.confirm_sale(self.items(card=2, pin=1))
        self.assertTrue(r["ok"])
        self.assertEqual(self.stock(), [3, 2, 4])
        state = services.get_state()
        self.assertEqual(state["revenue"], 1100)
        self.assertEqual(state["last"]["total"], 1100)

    def test_shortage_rejects_whole_basket(self):
        services.confirm_sale(self.items(card=2, pin=1))
        r = services.confirm_sale(self.items(pin=3, mark=1))
        self.assertFalse(r["ok"])
        self.assertEqual(r["reason"], "short")
        self.assertEqual(r["short"], [{"name": "Значок", "asked": 3, "available": 2}])
        self.assertEqual(self.stock(), [3, 2, 4])  # закладки тоже остались
        self.assertEqual(services.get_state()["revenue"], 1100)

    def test_cancel_last_once(self):
        services.confirm_sale(self.items(card=2, pin=1))
        services.confirm_sale(self.items(pin=3, mark=1))  # отклонена
        self.assertTrue(services.cancel_last()["ok"])
        self.assertEqual(self.stock(), [5, 3, 4])
        state = services.get_state()
        self.assertEqual(state["revenue"], 0)
        self.assertIsNone(state["last"])
        self.assertFalse(services.cancel_last()["ok"])  # повторная отмена

    def test_next_sale_becomes_cancellable(self):
        services.confirm_sale(self.items(card=1))
        services.cancel_last()
        services.confirm_sale(self.items(mark=2))
        self.assertTrue(services.cancel_last()["ok"])
        self.assertEqual(self.stock(), [5, 3, 4])

    def test_empty_and_invalid(self):
        self.assertEqual(services.confirm_sale(self.items())["reason"], "empty")
        self.assertEqual(services.confirm_sale(self.items(card=-1))["reason"], "invalid")
        self.assertEqual(services.confirm_sale(self.items(card=1.5))["reason"], "invalid")
        self.assertEqual(self.stock(), [5, 3, 4])

    def test_http_flow(self):
        self.client.get("/")
        r = self.client.post(
            "/api/confirm",
            data={"items": self.items(card=2, pin=1)},
            content_type="application/json",
        )
        self.assertTrue(r.json()["ok"])
        self.assertEqual(r.json()["state"]["revenue"], 1100)
