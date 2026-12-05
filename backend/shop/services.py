"""Бизнес-логика кассы. Не зависит от HTTP, поэтому легко тестируется.

Цены, итоги и остатки считаются только здесь, на сервере. Из браузера
принимаются лишь идентификаторы товаров и целые количества.
"""
from django.db import transaction
from django.db.models import F
from django.utils import timezone

from .models import Product, Sale, SaleItem

# Учебные данные из задания: название, цена за штуку, остаток в начале смены.
START_PRODUCTS = [("Открытка", 300, 5), ("Значок", 500, 3), ("Закладка", 150, 4)]
MAX_QTY = 9999

MESSAGES = {
    "empty": "Корзина пуста. Выберите хотя бы один товар.",
    "invalid": "Некорректный заказ: количество должно быть целым числом от 0.",
    "nothing": "Нет чека, который можно отменить.",
    "not_found": "Чек не найден.",
    "already_cancelled": "Этот чек уже отменён.",
}


def ensure_products():
    if not Product.objects.exists():
        Product.objects.bulk_create(
            Product(name=n, price=p, start_stock=s, stock=s) for n, p, s in START_PRODUCTS
        )


def _sale_dict(sale, number):
    return {
        "n": number,
        "time": timezone.localtime(sale.created_at).strftime("%H:%M"),
        "total": sale.total,
        "cancelled": sale.cancelled,
        "lines": [
            {"name": i.product.name, "qty": i.qty, "sum": i.sum, "image": i.product.image.url if i.product.image else None} for i in sale.items.all()
        ],
    }


def get_state():
    ensure_products()
    products = [
        {"id": p.id, "name": p.name, "price": p.price, "stock": p.stock, "image": p.image.url if p.image else None}
        for p in Product.objects.all()
    ]
    sales = list(Sale.objects.prefetch_related("items__product").order_by("id"))
    items = [_sale_dict(s, n) for n, s in enumerate(sales, start=1)]
    revenue = sum(s.total for s in sales if not s.cancelled)
    # Отменить можно только последний чек и только если он ещё не отменён.
    last = items[-1] if items and not items[-1]["cancelled"] else None
    return {"products": products, "revenue": revenue, "last": last, "sales": items}


def _parse_items(raw):
    """Возвращает {id товара: количество > 0} или None, если данные некорректны.

    Любые другие поля (цена, итог и т. п.) игнорируются или делают заказ
    некорректным: доверять им нельзя.
    """
    if not isinstance(raw, dict):
        return None
    wanted = {}
    for key, qty in raw.items():
        try:
            pid = int(key)
        except (TypeError, ValueError):
            return None
        if isinstance(qty, bool) or not isinstance(qty, int) or qty < 0 or qty > MAX_QTY:
            return None
        if qty > 0:
            wanted[pid] = qty
    return wanted


def _fail(reason, **extra):
    return {"ok": False, "reason": reason, "message": MESSAGES.get(reason, ""), **extra}


def confirm_sale(raw_items):
    ensure_products()
    wanted = _parse_items(raw_items)
    if wanted is None:
        return _fail("invalid")
    if not wanted:
        return _fail("empty")

    with transaction.atomic():
        # Блокируем строки товаров, чтобы два одновременных заказа не продали один остаток дважды.
        products = {
            p.id: p for p in Product.objects.select_for_update().filter(id__in=wanted)
        }
        if len(products) != len(wanted):
            return _fail("invalid")

        short = [
            {
                "name": products[pid].name,
                "asked": qty,
                "available": products[pid].stock,
                "message": f"Недостаточно товара «{products[pid].name}». "
                f"Доступно: {products[pid].stock} шт.",
            }
            for pid, qty in wanted.items()
            if qty > products[pid].stock
        ]
        if short:
            # Ничего не меняем: продажа отклоняется целиком.
            return _fail("short", short=short, message=" ".join(s["message"] for s in short))

        total = sum(products[pid].price * qty for pid, qty in wanted.items())
        sale = Sale.objects.create(total=total)
        for pid, qty in wanted.items():
            p = products[pid]
            SaleItem.objects.create(sale=sale, product=p, qty=qty, sum=p.price * qty)
            p.stock -= qty
            p.save(update_fields=["stock"])
    return {"ok": True}


def cancel_last():
    with transaction.atomic():
        last = Sale.objects.select_for_update().order_by("-id").first()
        if last is None or last.cancelled:
            return _fail("nothing")
        for item in last.items.select_related("product"):
            Product.objects.filter(pk=item.product_id).update(stock=F("stock") + item.qty)
        last.cancelled = True
        last.save(update_fields=["cancelled"])
    return {"ok": True}


def cancel_sale(number):
    """Cancels any active receipt once, restoring its stock atomically."""
    try:
        number = int(number)
    except (TypeError, ValueError):
        return _fail("invalid")
    if number < 1:
        return _fail("invalid")

    with transaction.atomic():
        # Receipt numbers are stable one-based positions exposed by get_state.
        sale = Sale.objects.select_for_update().order_by("id")[number - 1:number].first()
        if sale is None:
            return _fail("not_found")
        if sale.cancelled:
            return _fail("already_cancelled")
        for item in sale.items.select_related("product"):
            Product.objects.filter(pk=item.product_id).update(stock=F("stock") + item.qty)
        sale.cancelled = True
        sale.save(update_fields=["cancelled"])
    return {"ok": True}


def reset_shift():
    with transaction.atomic():
        Sale.objects.all().delete()
        Product.objects.update(stock=F("start_stock"))
    return {"ok": True}
