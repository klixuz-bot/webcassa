"""Бизнес-логика кассы. Не зависит от HTTP, поэтому легко тестируется."""
from django.db import transaction
from django.db.models import F

from .models import Product, Sale, SaleItem

# Учебные данные из задания: название, цена за штуку, остаток в начале смены.
START_PRODUCTS = [("Открытка", 300, 5), ("Значок", 500, 3), ("Закладка", 150, 4)]
MAX_QTY = 9999


def ensure_products():
    if not Product.objects.exists():
        Product.objects.bulk_create(
            Product(name=n, price=p, start_stock=s, stock=s) for n, p, s in START_PRODUCTS
        )


def _sale_dict(sale, number):
    return {
        "n": number,
        "total": sale.total,
        "cancelled": sale.cancelled,
        "lines": [
            {"name": i.product.name, "qty": i.qty, "sum": i.sum} for i in sale.items.all()
        ],
    }


def get_state():
    ensure_products()
    products = [
        {"id": p.id, "name": p.name, "price": p.price, "stock": p.stock}
        for p in Product.objects.all()
    ]
    sales = list(Sale.objects.prefetch_related("items__product").order_by("id"))
    items = [_sale_dict(s, n) for n, s in enumerate(sales, start=1)]
    revenue = sum(s.total for s in sales if not s.cancelled)
    # Отменить можно только последний чек и только если он ещё не отменён.
    last = items[-1] if items and not items[-1]["cancelled"] else None
    return {"products": products, "revenue": revenue, "last": last, "sales": items}


def _parse_items(raw):
    """Возвращает {id товара: количество > 0} или None, если данные некорректны."""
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


def confirm_sale(raw_items):
    ensure_products()
    wanted = _parse_items(raw_items)
    if wanted is None:
        return {"ok": False, "reason": "invalid"}
    if not wanted:
        return {"ok": False, "reason": "empty"}

    with transaction.atomic():
        products = {
            p.id: p for p in Product.objects.select_for_update().filter(id__in=wanted)
        }
        if len(products) != len(wanted):
            return {"ok": False, "reason": "invalid"}

        short = [
            {
                "name": products[pid].name,
                "asked": qty,
                "available": products[pid].stock,
            }
            for pid, qty in wanted.items()
            if qty > products[pid].stock
        ]
        if short:
            # Ничего не меняем: продажа отклоняется целиком.
            return {"ok": False, "reason": "short", "short": short}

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
            return {"ok": False, "reason": "nothing"}
        for item in last.items.select_related("product"):
            Product.objects.filter(pk=item.product_id).update(stock=F("stock") + item.qty)
        last.cancelled = True
        last.save(update_fields=["cancelled"])
    return {"ok": True}


def reset_shift():
    with transaction.atomic():
        Sale.objects.all().delete()
        Product.objects.update(stock=F("start_stock"))
    return {"ok": True}
