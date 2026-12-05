from django.core.validators import FileExtensionValidator
from django.db import models


class Product(models.Model):
    name = models.CharField("Название", max_length=100)
    price = models.PositiveIntegerField("Цена, тг")
    start_stock = models.PositiveIntegerField("В начале смены")
    stock = models.PositiveIntegerField("Сейчас на столе")
    image = models.ImageField(
        "Фото", upload_to="products/", blank=True, null=True,
        validators=[FileExtensionValidator(["jpg", "jpeg", "png", "webp"])],
        help_text="JPG, PNG or WEBP; maximum 5 MB.",
    )

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.name

    def clean(self):
        super().clean()
        if self.image and self.image.size > 5 * 1024 * 1024:
            from django.core.exceptions import ValidationError
            raise ValidationError({"image": "Image must be 5 MB or smaller."})


class Sale(models.Model):
    """Один чек. Отменённый чек остаётся в истории с пометкой."""

    total = models.PositiveIntegerField("Сумма, тг")
    cancelled = models.BooleanField("Отменён", default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["id"]


class SaleItem(models.Model):
    sale = models.ForeignKey(Sale, related_name="items", on_delete=models.CASCADE)
    product = models.ForeignKey(Product, on_delete=models.PROTECT)
    qty = models.PositiveIntegerField()
    sum = models.PositiveIntegerField()
