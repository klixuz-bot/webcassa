from django.db import migrations, models
import django.core.validators


class Migration(migrations.Migration):
    dependencies = [("shop", "0001_initial")]
    operations = [migrations.AddField(
        model_name="product", name="image",
        field=models.ImageField(blank=True, help_text="JPG, PNG or WEBP; maximum 5 MB.", null=True, upload_to="products/", validators=[django.core.validators.FileExtensionValidator(["jpg", "jpeg", "png", "webp"])], verbose_name="Фото"),
    )]
